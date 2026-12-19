import { connectivitySystem } from './connectivitySystem';
import { errorHandling } from './errorHandling';
import { loggingSystem } from './loggingSystem';
import type {
  RealDashboardMetrics,
  SmartInsight,
  SmartRecommendationReport,
} from './analyticsEngine';
import type { LifeRecord } from '../types/zero';

const AI_CACHE_KEY = 'zero_ai_recommendations_cache_v1';

export interface AiRecommendationSnapshot {
  dailySummaryAr?: string;
  dailySummaryEn?: string;
  weeklyReportAr?: string;
  weeklyReportEn?: string;
  recommendations: SmartInsight[];
  syncedAtIso: string;
}

class SmartRecommendationsService {
  private ownerId = 'local';
  private loading = false;
  private lastError: string | null = null;
  private aiConfigured: boolean | null = null;
  private cachedAi: AiRecommendationSnapshot | null = null;
  private listeners = new Set<() => void>();
  private reconnectBound = false;
  private lastPayloadSignature = '';

  public init(ownerId = 'local'): void {
    this.ownerId = ownerId;
    this.lastError = null;
    try {
      const raw = localStorage.getItem(`${AI_CACHE_KEY}_${ownerId}`);
      this.cachedAi = raw ? (JSON.parse(raw) as AiRecommendationSnapshot) : null;
    } catch {
      this.cachedAi = null;
    }
    this.notify();
  }

  public bindReconnectRefresh(getLatestInput: () => {
    metrics: RealDashboardMetrics;
    report: SmartRecommendationReport;
    records: LifeRecord[];
  }): void {
    if (this.reconnectBound) return;
    this.reconnectBound = true;
    connectivitySystem.onReconnect(() => {
      const { metrics, report, records } = getLatestInput();
      if (!report.insufficientData) {
        void this.refreshFromServer(metrics, report, records, true);
      }
    });
  }

  public async refreshFromServer(
    metrics: RealDashboardMetrics,
    localReport: SmartRecommendationReport,
    records: LifeRecord[],
    silent = false
  ): Promise<void> {
    if (localReport.insufficientData) {
      return;
    }
    if (!connectivitySystem.getState().online) {
      if (!silent) {
        this.lastError = 'offline';
        this.notify();
      }
      return;
    }

    const sig = `${metrics.todayDate}:${metrics.completedTasksCount}:${metrics.totalTasksCount}:${metrics.focusMinutesToday}:${localReport.weeklyReport.tasksDoneWeek}:${localReport.weeklyReport.activeGoals}`;
    if (silent && sig === this.lastPayloadSignature && this.cachedAi) {
      return;
    }

    this.loading = true;
    this.lastError = null;
    this.notify();

    try {
      const categoryCounts: Record<string, number> = {};
      for (const r of records) {
        categoryCounts[r.type] = (categoryCounts[r.type] || 0) + 1;
      }

      const res = await fetch('/api/recommendations/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          metrics,
          weeklyStats: {
            tasksDoneWeek: localReport.weeklyReport.tasksDoneWeek,
            focusMinutesWeek: localReport.weeklyReport.focusMinutesWeek,
            educationMinutesWeek: localReport.weeklyReport.educationMinutesWeek,
            fitnessMinutesWeek: localReport.weeklyReport.fitnessMinutesWeek,
            avgGoalProgressPct: localReport.weeklyReport.avgGoalProgressPct,
            peakHourLabel: localReport.weeklyReport.peakHourLabel,
            bestDayLabelEn: localReport.weeklyReport.bestDayLabelEn,
          },
          categoryCounts,
        }),
      });

      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errData.error || `HTTP ${res.status}`);
      }

      const data = (await res.json()) as {
        configured: boolean;
        dailySummaryAr?: string;
        dailySummaryEn?: string;
        weeklyReportAr?: string;
        weeklyReportEn?: string;
        recommendations?: Array<{
          type?: string;
          priority?: string;
          titleAr?: string;
          titleEn?: string;
          bodyAr?: string;
          bodyEn?: string;
          actionRoute?: string;
        }>;
      };

      this.aiConfigured = Boolean(data.configured);
      if (!data.configured) {
        this.loading = false;
        this.notify();
        return;
      }

      const validTypes = new Set(['pattern', 'warning', 'suggestion', 'report']);
      const validPriorities = new Set(['high', 'medium', 'low']);
      const validRoutes = new Set(['schedule', 'focus', 'goals', 'tasks', 'modules']);

      const recs: SmartInsight[] = (data.recommendations || []).map((item, idx) => ({
        id: `ai-ins-${Date.now()}-${idx}`,
        type: (validTypes.has(item.type || '') ? item.type : 'suggestion') as SmartInsight['type'],
        priority: (validPriorities.has(item.priority || '') ? item.priority : 'medium') as SmartInsight['priority'],
        titleAr: (item.titleAr || '').slice(0, 140),
        titleEn: (item.titleEn || '').slice(0, 140),
        bodyAr: (item.bodyAr || '').slice(0, 400),
        bodyEn: (item.bodyEn || '').slice(0, 400),
        actionRoute: (validRoutes.has(item.actionRoute || '')
          ? item.actionRoute
          : 'tasks') as SmartInsight['actionRoute'],
        source: 'ai',
      }));

      this.cachedAi = {
        dailySummaryAr: data.dailySummaryAr,
        dailySummaryEn: data.dailySummaryEn,
        weeklyReportAr: data.weeklyReportAr,
        weeklyReportEn: data.weeklyReportEn,
        recommendations: recs.filter((r) => r.titleAr && r.titleEn),
        syncedAtIso: new Date().toISOString(),
      };
      this.lastPayloadSignature = sig;
      this.persist();
      loggingSystem.log('info', 'SmartRecommendations', `Synced ${this.cachedAi.recommendations.length} AI insights`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.lastError = msg;
      if (!silent) {
        errorHandling.report({
          type: 'network',
          severity: 'low',
          source: 'SmartRecommendations',
          rawError: msg,
          userMessageAr: 'تعذر تحديث التوصيات السحابية؛ تم عرض التحليل المحلي بنجاح.',
          userMessageEn: 'Could not refresh cloud insights; displaying offline rule-based analysis.',
        });
      }
    } finally {
      this.loading = false;
      this.notify();
    }
  }

  public getState(): {
    loading: boolean;
    lastError: string | null;
    aiConfigured: boolean | null;
    cachedAi: AiRecommendationSnapshot | null;
  } {
    return {
      loading: this.loading,
      lastError: this.lastError,
      aiConfigured: this.aiConfigured,
      cachedAi: this.cachedAi,
    };
  }

  private persist(): void {
    try {
      if (this.cachedAi) {
        localStorage.setItem(`${AI_CACHE_KEY}_${this.ownerId}`, JSON.stringify(this.cachedAi));
      }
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

export const smartRecommendationsService = new SmartRecommendationsService();
