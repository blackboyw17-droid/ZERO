import { loggingSystem } from './loggingSystem';
import { activitySystem } from './activitySystem';
import type { GoalCadence, GoalItem, GoalStatus, LifeRecord } from '../types/zero';

const GOALS_STORAGE_KEY = 'zero_goals_v1';

class GoalsSystem {
  private ownerId = 'local';
  private goals: GoalItem[] = [];
  private listeners = new Set<() => void>();

  public init(ownerId = 'local'): void {
    this.ownerId = ownerId;
    try {
      const raw = localStorage.getItem(`${GOALS_STORAGE_KEY}_${ownerId}`);
      this.goals = raw ? (JSON.parse(raw) as GoalItem[]) : [];
    } catch {
      this.goals = [];
    }
    this.recomputeStatuses();
    this.notify();
  }

  private recomputeStatuses(): void {
    const today = new Date().toISOString().slice(0, 10);
    let changed = false;
    this.goals = this.goals.map((g) => {
      if (g.status === 'paused') return g;
      if (g.currentValue >= g.targetValue && g.targetValue > 0) {
        if (g.status !== 'completed') {
          changed = true;
          return { ...g, status: 'completed' };
        }
        return g;
      }
      if (g.endDate && g.endDate < today && g.status === 'active') {
        changed = true;
        return { ...g, status: 'overdue' };
      }
      return g;
    });
    if (changed) this.persist();
  }

  public getGoals(): GoalItem[] {
    this.recomputeStatuses();
    return this.goals;
  }

  public createGoal(params: {
    title: string;
    description?: string;
    cadence: GoalCadence;
    category: GoalItem['category'];
    startDate: string;
    endDate: string;
    targetValue: number;
    unit: string;
  }): GoalItem | null {
    const cleanTitle = params.title.trim().slice(0, 180);
    if (!cleanTitle) return null;
    const now = Date.now();
    const goal: GoalItem = {
      id: `goal_${now}_${Math.random().toString(36).slice(2, 6)}`,
      ownerId: this.ownerId,
      title: cleanTitle,
      description: (params.description || '').slice(0, 500),
      cadence: params.cadence,
      category: params.category,
      startDate: params.startDate,
      endDate: params.endDate >= params.startDate ? params.endDate : params.startDate,
      targetValue: Math.max(1, Number(params.targetValue) || 1),
      currentValue: 0,
      unit: (params.unit || '%').slice(0, 24),
      status: 'active',
      history: [],
      createdAtMs: now,
      updatedAtMs: now,
    };
    this.goals = [goal, ...this.goals];
    this.persist();
    activitySystem.logActivity({
      kind: 'goal_updated',
      title: goal.title,
      detail: `${goal.cadence} · 0 / ${goal.targetValue} ${goal.unit}`,
    });
    loggingSystem.log('info', 'GoalsSystem', `Created goal "${goal.title}"`);
    this.notify();
    return goal;
  }

  public updateGoal(id: string, patch: Partial<GoalItem>): GoalItem | null {
    const existing = this.goals.find((g) => g.id === id);
    if (!existing) return null;
    const updated: GoalItem = {
      ...existing,
      ...patch,
      updatedAtMs: Date.now(),
    };
    if (updated.currentValue >= updated.targetValue && updated.status !== 'paused') {
      updated.status = 'completed';
    }
    this.goals = this.goals.map((g) => (g.id === id ? updated : g));
    this.persist();
    this.notify();
    return updated;
  }

  public logProgress(id: string, delta: number, note = ''): GoalItem | null {
    const existing = this.goals.find((g) => g.id === id);
    if (!existing) return null;
    const nextVal = Math.max(0, Number((existing.currentValue + delta).toFixed(2)));
    const now = new Date();
    const entry = {
      id: `gh_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      date: now.toISOString().slice(0, 10),
      delta,
      newValue: nextVal,
      note: note.slice(0, 200),
    };
    const nextStatus: GoalStatus =
      nextVal >= existing.targetValue
        ? 'completed'
        : existing.status === 'paused'
        ? 'paused'
        : 'active';

    const updated: GoalItem = {
      ...existing,
      currentValue: nextVal,
      status: nextStatus,
      history: [entry, ...existing.history].slice(0, 80),
      updatedAtMs: now.getTime(),
    };
    this.goals = this.goals.map((g) => (g.id === id ? updated : g));
    this.persist();
    activitySystem.logActivity({
      kind: nextStatus === 'completed' ? 'goal_completed' : 'goal_updated',
      title: updated.title,
      detail: `${nextVal} / ${updated.targetValue} ${updated.unit}`,
    });
    this.notify();
    return updated;
  }

  public togglePause(id: string): void {
    const g = this.goals.find((x) => x.id === id);
    if (!g || g.status === 'completed') return;
    const next: GoalStatus = g.status === 'paused' ? 'active' : 'paused';
    this.updateGoal(id, { status: next });
  }

  public deleteGoal(id: string): void {
    this.goals = this.goals.filter((g) => g.id !== id);
    this.persist();
    this.notify();
  }

  public getProgressPct(goal: GoalItem): number {
    if (!goal.targetValue || goal.targetValue <= 0) return 0;
    return Math.min(100, Math.round((goal.currentValue / goal.targetValue) * 100));
  }

  public getLinkedTasksCount(goalId: string, records: LifeRecord[]): number {
    const meta = activitySystem.getAllTaskMeta();
    let count = 0;
    for (const r of records) {
      const m = meta.get(r.id);
      if (m?.goalId === goalId) count++;
    }
    return count;
  }

  public computeAdherenceAndSuggestions(isAr: boolean): {
    adherencePct: number;
    suggestions: string[];
  } {
    const all = this.getGoals();
    if (all.length === 0) {
      return {
        adherencePct: 0,
        suggestions: [
          isAr
            ? 'أضف أول هدف يومي أو أسبوعي لمتابعة التزامك وتطورك التلقائي.'
            : 'Create your first daily or weekly goal to start measuring adherence.',
        ],
      };
    }

    const activeOrDone = all.filter((g) => g.status !== 'paused');
    const avgProgress =
      activeOrDone.length > 0
        ? Math.round(
            activeOrDone.reduce((acc, g) => acc + this.getProgressPct(g), 0) / activeOrDone.length
          )
        : 0;

    const overdue = all.filter((g) => g.status === 'overdue');
    const stalled = all.filter(
      (g) => g.status === 'active' && g.history.length === 0 && Date.now() - g.createdAtMs > 86400000
    );

    const suggestions: string[] = [];
    if (overdue.length > 0) {
      suggestions.push(
        isAr
          ? `لديك ${overdue.length} هدف متأخر (${overdue[0].title}) — فكّر بتمديد الموعد النهائي أو تقسيمه لمهام يومية أصغر.`
          : `You have ${overdue.length} overdue goal (${overdue[0].title}) — consider extending its deadline or breaking it into daily tasks.`
      );
    }
    if (stalled.length > 0) {
      suggestions.push(
        isAr
          ? `الهدف "${stalled[0].title}" لم يُسجّل له تقدم بعد؛ ابدأ بجلسة تركيز لمدة 25 دقيقة لتحريكه.`
          : `Goal "${stalled[0].title}" has no logged progress yet; start a 25-minute focus session to build momentum.`
      );
    }
    if (suggestions.length === 0 && avgProgress >= 75) {
      suggestions.push(
        isAr
          ? `التزام ممتاز (${avgProgress}%)! يمكنك رفع الهدف التالي أو ربط مهام جديدة بالأهداف النشطة.`
          : `Strong adherence (${avgProgress}%)! Consider raising your next target or linking fresh tasks.`
      );
    } else if (suggestions.length === 0) {
      suggestions.push(
        isAr
          ? 'خصّص 15 دقيقة يوميًا لتحديث التقدم في أهدافك النشطة لضمان الاستمرارية.'
          : 'Schedule 15 minutes daily to log incremental progress on active goals.'
      );
    }

    return { adherencePct: avgProgress, suggestions };
  }

  private persist(): void {
    try {
      localStorage.setItem(`${GOALS_STORAGE_KEY}_${this.ownerId}`, JSON.stringify(this.goals));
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

export const goalsSystem = new GoalsSystem();
