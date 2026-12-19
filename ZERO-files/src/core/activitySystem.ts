import { loggingSystem } from './loggingSystem';
import type { ActivityEntry, ActivityKind, TaskMeta } from '../types/zero';

const ACTIVITY_KEY = 'zero_activity_log_v1';
const TASK_META_KEY = 'zero_task_meta_v1';
const PERSONAL_PREFS_KEY = 'zero_personal_prefs_v1';

export interface PersonalPreferences {
  customGreetingAr: string;
  customGreetingEn: string;
  recommendationsEnabled: boolean;
}

const DEFAULT_PERSONAL_PREFS: PersonalPreferences = {
  customGreetingAr: '',
  customGreetingEn: '',
  recommendationsEnabled: true,
};

class ActivityAndTaskMetaSystem {
  private ownerId = 'local';
  private activities: ActivityEntry[] = [];
  private taskMetaMap = new Map<string, TaskMeta>();
  private personalPrefs: PersonalPreferences = { ...DEFAULT_PERSONAL_PREFS };
  private listeners = new Set<() => void>();

  public init(ownerId = 'local'): void {
    this.ownerId = ownerId;
    try {
      const aRaw = localStorage.getItem(`${ACTIVITY_KEY}_${ownerId}`);
      this.activities = aRaw ? (JSON.parse(aRaw) as ActivityEntry[]) : [];
    } catch {
      this.activities = [];
    }
    try {
      const mRaw = localStorage.getItem(`${TASK_META_KEY}_${ownerId}`);
      const mArr = mRaw ? (JSON.parse(mRaw) as TaskMeta[]) : [];
      this.taskMetaMap = new Map(mArr.map((m) => [m.recordId, m]));
    } catch {
      this.taskMetaMap = new Map();
    }
    try {
      const pRaw = localStorage.getItem(`${PERSONAL_PREFS_KEY}_${ownerId}`);
      this.personalPrefs = pRaw
        ? { ...DEFAULT_PERSONAL_PREFS, ...(JSON.parse(pRaw) as Partial<PersonalPreferences>) }
        : { ...DEFAULT_PERSONAL_PREFS };
    } catch {
      this.personalPrefs = { ...DEFAULT_PERSONAL_PREFS };
    }
    this.notify();
  }

  public logActivity(params: {
    kind: ActivityKind;
    title: string;
    detail?: string;
    minutes?: number;
    date?: string;
  }): ActivityEntry {
    const now = new Date();
    const entry: ActivityEntry = {
      id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      ownerId: this.ownerId,
      kind: params.kind,
      title: params.title.trim().slice(0, 180),
      detail: (params.detail || '').slice(0, 300),
      minutes: params.minutes,
      timestampIso: now.toISOString(),
      date: params.date || now.toISOString().slice(0, 10),
    };
    this.activities = [entry, ...this.activities].slice(0, 300);
    this.persistActivities();
    loggingSystem.log('info', 'ActivitySystem', `${params.kind}: ${entry.title}`);
    this.notify();
    return entry;
  }

  public getActivities(limitCount = 50): ActivityEntry[] {
    return this.activities.slice(0, limitCount);
  }

  public getAllActivities(): ActivityEntry[] {
    return this.activities;
  }

  public clearActivities(): void {
    this.activities = [];
    this.persistActivities();
    this.notify();
  }

  public setTaskMeta(recordId: string, patch: Partial<TaskMeta>): void {
    const prev = this.taskMetaMap.get(recordId) || { recordId };
    this.taskMetaMap.set(recordId, { ...prev, ...patch, recordId });
    this.persistTaskMeta();
    this.notify();
  }

  public getTaskMeta(recordId: string): TaskMeta | undefined {
    return this.taskMetaMap.get(recordId);
  }

  public getAllTaskMeta(): Map<string, TaskMeta> {
    return this.taskMetaMap;
  }

  public reorderTasks(orderedIds: string[]): void {
    orderedIds.forEach((id, idx) => {
      const prev = this.taskMetaMap.get(id) || { recordId: id };
      this.taskMetaMap.set(id, { ...prev, orderIndex: idx, recordId: id });
    });
    this.persistTaskMeta();
    this.notify();
  }

  public getPersonalPrefs(): PersonalPreferences {
    return this.personalPrefs;
  }

  public updatePersonalPrefs(patch: Partial<PersonalPreferences>): void {
    this.personalPrefs = { ...this.personalPrefs, ...patch };
    try {
      localStorage.setItem(`${PERSONAL_PREFS_KEY}_${this.ownerId}`, JSON.stringify(this.personalPrefs));
    } catch {
      // Ignore
    }
    this.notify();
  }

  private persistActivities(): void {
    try {
      localStorage.setItem(`${ACTIVITY_KEY}_${this.ownerId}`, JSON.stringify(this.activities));
    } catch {
      // Ignore
    }
  }

  private persistTaskMeta(): void {
    try {
      localStorage.setItem(
        `${TASK_META_KEY}_${this.ownerId}`,
        JSON.stringify(Array.from(this.taskMetaMap.values()))
      );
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

export const activitySystem = new ActivityAndTaskMetaSystem();
