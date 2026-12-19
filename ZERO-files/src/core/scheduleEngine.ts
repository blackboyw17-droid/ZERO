import { loggingSystem } from './loggingSystem';
import {
  BLUEPRINT_LIMITS,
  RecurrenceRule,
  ScheduleCategory,
  ScheduleStatus,
  type ScheduleHistoryEntry,
  type ScheduleItem,
} from '../types/zero';

const SCHEDULE_KEY = 'zero_schedules_v1';
const HISTORY_KEY = 'zero_schedule_history_v1';

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

class ScheduleEngine {
  private items: ScheduleItem[] = [];
  private history: ScheduleHistoryEntry[] = [];
  private listeners = new Set<() => void>();
  private ownerId = 'local';

  public init(ownerId = 'local'): void {
    this.ownerId = ownerId;
    try {
      const raw = localStorage.getItem(`${SCHEDULE_KEY}_${ownerId}`);
      this.items = raw ? (JSON.parse(raw) as ScheduleItem[]) : [];
      const hRaw = localStorage.getItem(`${HISTORY_KEY}_${ownerId}`);
      this.history = hRaw ? (JSON.parse(hRaw) as ScheduleHistoryEntry[]) : [];
    } catch {
      this.items = [];
      this.history = [];
    }
    this.notify();
  }

  public detectConflicts(
    date: string,
    startTime: string,
    endTime: string,
    excludeId?: string
  ): ScheduleItem[] {
    const start = toMinutes(startTime);
    const end = toMinutes(endTime);
    if (end <= start) return [];

    return this.items.filter((item) => {
      if (item.id === excludeId) return false;
      if (item.status === ScheduleStatus.CANCELLED) return false;
      if (!this.occursOnDate(item, date)) return false;
      const iStart = toMinutes(item.startTime);
      const iEnd = toMinutes(item.endTime);
      return start < iEnd && end > iStart;
    });
  }

  public occursOnDate(item: ScheduleItem, targetDate: string): boolean {
    if (item.date === targetDate) return true;
    if (item.recurrence === RecurrenceRule.NONE) return false;
    if (targetDate < item.date) return false;

    const base = new Date(`${item.date}T00:00:00`);
    const target = new Date(`${targetDate}T00:00:00`);
    if (item.recurrence === RecurrenceRule.DAILY) return true;
    if (item.recurrence === RecurrenceRule.WEEKLY) {
      return base.getDay() === target.getDay();
    }
    if (item.recurrence === RecurrenceRule.MONTHLY) {
      return base.getDate() === target.getDate();
    }
    return false;
  }

  public createEvent(params: {
    title: string;
    category: ScheduleCategory;
    date: string;
    startTime: string;
    endTime: string;
    recurrence: RecurrenceRule;
    reminderMinutes: number;
    notes?: string;
    ownerId: string;
  }): { ok: boolean; item?: ScheduleItem; conflicts: ScheduleItem[]; error?: string } {
    if (!params.title.trim()) return { ok: false, conflicts: [], error: 'Title is required' };
    if (toMinutes(params.endTime) <= toMinutes(params.startTime)) {
      return { ok: false, conflicts: [], error: 'End time must be after start time' };
    }

    const conflicts = this.detectConflicts(params.date, params.startTime, params.endTime);
    const item: ScheduleItem = {
      id: `sch_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      ownerId: params.ownerId,
      title: params.title.trim().slice(0, BLUEPRINT_LIMITS.TITLE_MAX),
      category: params.category,
      date: params.date,
      startTime: params.startTime,
      endTime: params.endTime,
      recurrence: params.recurrence,
      reminderMinutes: Math.max(0, Math.min(10080, Math.floor(params.reminderMinutes))),
      status: ScheduleStatus.SCHEDULED,
      notes: (params.notes || '').slice(0, BLUEPRINT_LIMITS.NOTES_MAX),
      localUpdatedAtMs: Date.now(),
    };

    this.items = [item, ...this.items].sort((a, b) => a.startTime.localeCompare(b.startTime));
    this.pushHistory(item.id, item.title, 'created', `${item.date} ${item.startTime}-${item.endTime}`);
    this.persist();
    loggingSystem.log('info', 'ScheduleEngine', `Scheduled "${item.title}" on ${item.date}`);
    this.notify();
    return { ok: true, item, conflicts };
  }

  public updateEvent(
    id: string,
    patch: Partial<
      Pick<
        ScheduleItem,
        'title' | 'category' | 'date' | 'startTime' | 'endTime' | 'recurrence' | 'reminderMinutes' | 'notes'
      >
    >
  ): { ok: boolean; item?: ScheduleItem; conflicts: ScheduleItem[]; error?: string } {
    const existing = this.items.find((i) => i.id === id);
    if (!existing) return { ok: false, conflicts: [], error: 'Event not found' };
    const nextStart = patch.startTime ?? existing.startTime;
    const nextEnd = patch.endTime ?? existing.endTime;
    const nextDate = patch.date ?? existing.date;
    if (toMinutes(nextEnd) <= toMinutes(nextStart)) {
      return { ok: false, conflicts: [], error: 'End time must be after start time' };
    }
    const conflicts = this.detectConflicts(nextDate, nextStart, nextEnd, id);
    const updated: ScheduleItem = {
      ...existing,
      ...patch,
      title: (patch.title ?? existing.title).trim().slice(0, BLUEPRINT_LIMITS.TITLE_MAX),
      notes: (patch.notes ?? existing.notes).slice(0, BLUEPRINT_LIMITS.NOTES_MAX),
      localUpdatedAtMs: Date.now(),
    };
    this.items = this.items
      .map((i) => (i.id === id ? updated : i))
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
    this.pushHistory(id, updated.title, 'updated', `${updated.date} ${updated.startTime}-${updated.endTime}`);
    this.persist();
    loggingSystem.log('info', 'ScheduleEngine', `Updated "${updated.title}"`);
    this.notify();
    return { ok: true, item: updated, conflicts };
  }

  public moveEventToDate(id: string, newDate: string): ScheduleItem | null {
    const existing = this.items.find((i) => i.id === id);
    if (!existing) return null;
    const updated: ScheduleItem = {
      ...existing,
      date: newDate,
      localUpdatedAtMs: Date.now(),
    };
    this.items = this.items.map((i) => (i.id === id ? updated : i));
    this.pushHistory(id, existing.title, 'moved', `${existing.date} -> ${newDate}`);
    this.persist();
    this.notify();
    return updated;
  }

  public updateStatus(id: string, status: ScheduleStatus): ScheduleItem | null {
    const existing = this.items.find((i) => i.id === id);
    if (!existing) return null;
    const updated: ScheduleItem = {
      ...existing,
      status,
      localUpdatedAtMs: Date.now(),
    };
    this.items = this.items.map((i) => (i.id === id ? updated : i));
    this.pushHistory(id, existing.title, status === ScheduleStatus.COMPLETED ? 'completed' : 'cancelled', status);
    this.persist();
    this.notify();
    return updated;
  }

  public deleteEvent(id: string): boolean {
    const existing = this.items.find((i) => i.id === id);
    if (!existing) return false;
    this.items = this.items.filter((i) => i.id !== id);
    this.pushHistory(id, existing.title, 'deleted', existing.date);
    this.persist();
    this.notify();
    return true;
  }

  public getEventsForDate(date: string): ScheduleItem[] {
    return this.items
      .filter((item) => this.occursOnDate(item, date))
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }

  public getAllEvents(): ScheduleItem[] {
    return this.items;
  }

  public getHistory(): ScheduleHistoryEntry[] {
    return this.history;
  }

  public replaceFromCloud(cloudItems: ScheduleItem[], ownerId: string): void {
    this.ownerId = ownerId;
    this.items = cloudItems;
    this.persist();
    this.notify();
  }

  public restoreSchedules(items: ScheduleItem[], ownerId: string): void {
    this.ownerId = ownerId;
    this.items = items;
    this.persist();
    this.notify();
  }

  private pushHistory(
    scheduleId: string,
    title: string,
    action: ScheduleHistoryEntry['action'],
    detail: string
  ): void {
    const entry: ScheduleHistoryEntry = {
      id: `sh_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      scheduleId,
      title,
      action,
      timestamp: new Date().toISOString(),
      detail,
    };
    this.history = [entry, ...this.history].slice(0, 60);
  }

  private persist(): void {
    try {
      localStorage.setItem(`${SCHEDULE_KEY}_${this.ownerId}`, JSON.stringify(this.items));
      localStorage.setItem(`${HISTORY_KEY}_${this.ownerId}`, JSON.stringify(this.history));
    } catch {
      // Ignore quota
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

export const scheduleEngine = new ScheduleEngine();
