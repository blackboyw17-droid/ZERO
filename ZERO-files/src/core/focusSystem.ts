import { loggingSystem } from './loggingSystem';
import { activitySystem } from './activitySystem';
import { notificationSystem } from './notificationSystem';
import { goalsSystem } from './goalsSystem';
import { NotificationSeverity, type FocusCategory, type FocusSession } from '../types/zero';

const FOCUS_SESSIONS_KEY = 'zero_focus_sessions_v1';

export interface ActiveTimerState {
  running: boolean;
  paused: boolean;
  title: string;
  category: FocusCategory;
  plannedMinutes: number;
  remainingSeconds: number;
  elapsedSeconds: number;
  linkedTaskId?: string;
  linkedGoalId?: string;
  startedAtIso: string | null;
  distractionFree: boolean;
}

class FocusSystem {
  private ownerId = 'local';
  private sessions: FocusSession[] = [];
  private timer: ActiveTimerState = {
    running: false,
    paused: false,
    title: '',
    category: 'work',
    plannedMinutes: 25,
    remainingSeconds: 25 * 60,
    elapsedSeconds: 0,
    startedAtIso: null,
    distractionFree: false,
  };
  private lastFinishedSummary: FocusSession | null = null;
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private listeners = new Set<() => void>();

  public init(ownerId = 'local'): void {
    this.ownerId = ownerId;
    try {
      const raw = localStorage.getItem(`${FOCUS_SESSIONS_KEY}_${ownerId}`);
      this.sessions = raw ? (JSON.parse(raw) as FocusSession[]) : [];
    } catch {
      this.sessions = [];
    }
    this.notify();
  }

  public getTimer(): ActiveTimerState {
    return this.timer;
  }

  public getSessions(): FocusSession[] {
    return this.sessions;
  }

  public getLastFinishedSummary(): FocusSession | null {
    return this.lastFinishedSummary;
  }

  public clearLastSummary(): void {
    this.lastFinishedSummary = null;
    this.notify();
  }

  public configureSession(params: {
    title?: string;
    category?: FocusCategory;
    plannedMinutes?: number;
    linkedTaskId?: string;
    linkedGoalId?: string;
  }): void {
    const mins = params.plannedMinutes ?? this.timer.plannedMinutes;
    this.timer = {
      ...this.timer,
      title: params.title !== undefined ? params.title : this.timer.title,
      category: params.category ?? this.timer.category,
      plannedMinutes: Math.max(1, Math.min(180, mins)),
      remainingSeconds: this.timer.running
        ? this.timer.remainingSeconds
        : Math.max(1, Math.min(180, mins)) * 60,
      linkedTaskId: params.linkedTaskId !== undefined ? params.linkedTaskId : this.timer.linkedTaskId,
      linkedGoalId: params.linkedGoalId !== undefined ? params.linkedGoalId : this.timer.linkedGoalId,
    };
    this.notify();
  }

  public start(override?: {
    title?: string;
    category?: FocusCategory;
    plannedMinutes?: number;
    linkedTaskId?: string;
    linkedGoalId?: string;
    distractionFree?: boolean;
  }): void {
    if (override) {
      this.configureSession(override);
    }
    const mins = override?.plannedMinutes ?? this.timer.plannedMinutes;
    this.lastFinishedSummary = null;
    this.timer = {
      ...this.timer,
      running: true,
      paused: false,
      plannedMinutes: mins,
      remainingSeconds: mins * 60,
      elapsedSeconds: 0,
      startedAtIso: new Date().toISOString(),
      distractionFree: override?.distractionFree ?? this.timer.distractionFree,
    };
    this.startTicker();
    loggingSystem.log('info', 'FocusSystem', `Started focus session (${mins}m)`);
    this.notify();
  }

  public togglePause(): void {
    if (!this.timer.running) return;
    if (this.timer.paused) {
      this.timer = { ...this.timer, paused: false };
      this.startTicker();
    } else {
      this.timer = { ...this.timer, paused: true };
      this.stopTicker();
    }
    this.notify();
  }

  public setDistractionFree(val: boolean): void {
    this.timer = { ...this.timer, distractionFree: val };
    this.notify();
  }

  public finishSession(completedNaturally = true): FocusSession | null {
    if (!this.timer.running && this.timer.elapsedSeconds === 0) return null;
    this.stopTicker();
    const now = new Date();
    const actualMins = Math.max(1, Math.round(this.timer.elapsedSeconds / 60));
    const title = this.timer.title.trim() || 'Deep Focus';

    const session: FocusSession = {
      id: `foc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      ownerId: this.ownerId,
      title,
      category: this.timer.category,
      plannedMinutes: this.timer.plannedMinutes,
      actualMinutes: actualMins,
      linkedTaskId: this.timer.linkedTaskId,
      linkedGoalId: this.timer.linkedGoalId,
      startedAtIso: this.timer.startedAtIso || now.toISOString(),
      endedAtIso: now.toISOString(),
      date: now.toISOString().slice(0, 10),
      completed: completedNaturally,
    };

    this.sessions = [session, ...this.sessions].slice(0, 250);
    this.persist();
    this.lastFinishedSummary = session;

    activitySystem.logActivity({
      kind:
        session.category === 'study'
          ? 'study_logged'
          : session.category === 'fitness'
          ? 'fitness_logged'
          : 'focus_completed',
      title: session.title,
      detail: `${actualMins} min · ${session.category}`,
      minutes: actualMins,
      date: session.date,
    });

    if (session.linkedGoalId) {
      goalsSystem.logProgress(session.linkedGoalId, 1, `Focus: ${session.title} (${actualMins}m)`);
    }

    if (completedNaturally) {
      notificationSystem.dispatch({
        ownerId: this.ownerId,
        sourceModule: 'focus',
        title: `Focus Complete: ${title}`,
        body: `${actualMins}m recorded in your Focus Center.`,
        severity: NotificationSeverity.IMPORTANT,
        eventKey: `focus_${session.id}`,
      });
    }

    this.timer = {
      ...this.timer,
      running: false,
      paused: false,
      remainingSeconds: this.timer.plannedMinutes * 60,
      elapsedSeconds: 0,
      startedAtIso: null,
      distractionFree: false,
    };
    this.notify();
    return session;
  }

  public cancelSession(): void {
    this.stopTicker();
    this.timer = {
      ...this.timer,
      running: false,
      paused: false,
      remainingSeconds: this.timer.plannedMinutes * 60,
      elapsedSeconds: 0,
      startedAtIso: null,
      distractionFree: false,
    };
    this.notify();
  }

  public getTodayStats(): {
    sessionsToday: number;
    focusMinutesToday: number;
    studyMinutesToday: number;
    fitnessMinutesToday: number;
  } {
    const today = new Date().toISOString().slice(0, 10);
    const todayList = this.sessions.filter((s) => s.date === today);
    return {
      sessionsToday: todayList.length,
      focusMinutesToday: todayList.reduce((sum, s) => sum + s.actualMinutes, 0),
      studyMinutesToday: todayList
        .filter((s) => s.category === 'study' || s.category === 'reading')
        .reduce((sum, s) => sum + s.actualMinutes, 0),
      fitnessMinutesToday: todayList
        .filter((s) => s.category === 'fitness')
        .reduce((sum, s) => sum + s.actualMinutes, 0),
    };
  }

  private startTicker(): void {
    this.stopTicker();
    this.intervalId = setInterval(() => {
      if (!this.timer.running || this.timer.paused) return;
      const nextRem = Math.max(0, this.timer.remainingSeconds - 1);
      const nextEl = this.timer.elapsedSeconds + 1;
      this.timer = {
        ...this.timer,
        remainingSeconds: nextRem,
        elapsedSeconds: nextEl,
      };
      if (nextRem <= 0) {
        this.finishSession(true);
      } else {
        this.notify();
      }
    }, 1000);
  }

  private stopTicker(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(`${FOCUS_SESSIONS_KEY}_${this.ownerId}`, JSON.stringify(this.sessions));
    } catch {
      // Ignore
    }
  }

  public subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  private notify(): void {
    this.listeners.forEach((cb) => cb());
  }
}

export const focusSystem = new FocusSystem();
