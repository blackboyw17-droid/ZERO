import React, { useEffect, useMemo, useState } from 'react';
import {
  LayoutTemplate,
  Sparkles,
  CheckCircle2,
  Clock,
  Target,
  AlertTriangle,
  BookOpen,
  Dumbbell,
  Timer,
  Plus,
  Trash2,
  X,
  ArrowUpRight,
  ArrowUpLeft,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  WifiOff,
  ListChecks,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { analyticsEngine } from '../core/analyticsEngine';
import { activitySystem } from '../core/activitySystem';
import { connectivitySystem } from '../core/connectivitySystem';
import { homeLayoutEngine } from '../core/homeLayoutEngine';
import { languageSystem } from '../core/languageSystem';
import { navigationSystem } from '../core/navigationSystem';
import { smartRecommendationsService } from '../core/smartRecommendationsService';
import { FocusCenterWidget } from './FocusCenterWidget';
import { CalendarWidget } from './CalendarWidget';
import { AnalyticsWidget } from './AnalyticsWidget';
import { GoalsWidget } from './GoalsWidget';
import { TasksActivitiesWidget } from './TasksActivitiesWidget';
import {
  ScreenRoute,
  type ActivityEntry,
  type FocusSession,
  type GoalItem,
  type HomeSectionId,
  type LifeRecord,
  type ScheduleItem,
  type ZeroModule,
} from '../types/zero';

interface DashboardViewProps {
  ownerId: string;
  user: User | null;
  records: LifeRecord[];
  schedules: ScheduleItem[];
  modules: ZeroModule[];
  goals: GoalItem[];
  focusSessions: FocusSession[];
  activities: ActivityEntry[];
  onSyncRecord: (id: string, op: 'upsert' | 'delete') => void;
  onSyncSchedule: (id: string, op: 'upsert' | 'delete') => void;
  onOpenLayoutEditor: () => void;
  openCreateTaskFlag?: boolean;
  onConsumedCreateTaskFlag?: () => void;
  openCreateGoalFlag?: boolean;
  onConsumedCreateGoalFlag?: () => void;
}

interface StatCardItem {
  key: string;
  label: string;
  value: string;
  sub: string;
  icon: React.ReactNode;
  targetSection: string;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  ownerId,
  records,
  schedules,
  modules,
  goals,
  focusSessions,
  activities,
  onSyncRecord,
  onSyncSchedule,
  onOpenLayoutEditor,
  openCreateTaskFlag,
  onConsumedCreateTaskFlag,
  openCreateGoalFlag,
  onConsumedCreateGoalFlag,
}) => {
  const isAr = languageSystem.isRTL();
  const ArrowIcon = isAr ? ArrowUpLeft : ArrowUpRight;

  const activeLayout = homeLayoutEngine.getActiveLayout();
  const isPreviewingLayout = homeLayoutEngine.isPreviewing();
  const personalPrefs = activitySystem.getPersonalPrefs();
  const connectivity = connectivitySystem.getState();
  const aiRecState = smartRecommendationsService.getState();

  const metrics = useMemo(
    () =>
      analyticsEngine.computeDashboardMetrics(
        records,
        schedules,
        focusSessions,
        goals,
        activities
      ),
    [records, schedules, focusSessions, goals, activities]
  );

  const smartReport = useMemo(
    () =>
      analyticsEngine.generateSmartReport(
        records,
        schedules,
        focusSessions,
        goals,
        activities
      ),
    [records, schedules, focusSessions, goals, activities]
  );

  useEffect(() => {
    smartRecommendationsService.bindReconnectRefresh(() => ({
      metrics,
      report: smartReport,
      records,
    }));
  }, [metrics, smartReport, records]);

  const [selectedStatKey, setSelectedStatKey] = useState<string | null>(null);
  const [detailsExpanded, setDetailsExpanded] = useState(false);
  const [insightTab, setInsightTab] = useState<'advice' | 'daily' | 'weekly'>('advice');

  // 4 Compact Primary Indicators (no duplication)
  const primaryCards: StatCardItem[] = [
    {
      key: 'daily_completion',
      label: languageSystem.t('daily_completion_label'),
      value: `${metrics.completionRatePct}%`,
      sub: isAr
        ? `مقارنة بالأمس: ${metrics.yesterdayCompletionPct}%`
        : `vs yesterday: ${metrics.yesterdayCompletionPct}%`,
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-500" />,
      targetSection: 'analytics_widget',
    },
    {
      key: 'tasks_ratio',
      label: isAr ? 'المهام' : 'Tasks',
      value: `${metrics.completedTasksCount} / ${metrics.totalTasksCount}`,
      sub: isAr ? 'المكتملة من الإجمالي' : 'Completed / Total',
      icon: <ListChecks className="w-4 h-4 text-blue-500" />,
      targetSection: 'tasks_activities',
    },
    {
      key: 'focus_time',
      label: languageSystem.t('focus_time_label'),
      value: `${metrics.focusMinutesToday}m`,
      sub: isAr ? 'دقائق التركيز اليوم' : 'Daily focus minutes',
      icon: <Timer className="w-4 h-4 text-violet-500" />,
      targetSection: 'focus_center',
    },
    {
      key: 'activity_time',
      label: languageSystem.t('activity_time_label'),
      value: `${metrics.totalActivityMinutesToday}m`,
      sub: isAr ? 'إجمالي النشاط اليوم' : 'Daily activity minutes',
      icon: <Clock className="w-4 h-4 text-cyan-500" />,
      targetSection: 'analytics_widget',
    },
  ];

  // 7 Secondary Metrics inside expandable "Performance Details"
  const secondaryCards: StatCardItem[] = [
    {
      key: 'completed_tasks',
      label: isAr ? 'المهام المكتملة' : 'Completed Tasks',
      value: String(metrics.completedTasksCount),
      sub: isAr ? 'تم إنجازها' : 'Finished items',
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-500" />,
      targetSection: 'tasks_activities',
    },
    {
      key: 'pending_tasks',
      label: isAr ? 'المهام المعلقة' : 'Pending Tasks',
      value: String(metrics.pendingTasksCount),
      sub: isAr ? 'بانتظار التنفيذ' : 'Queued items',
      icon: <Clock className="w-4 h-4 text-sky-500" />,
      targetSection: 'tasks_activities',
    },
    {
      key: 'overdue_tasks',
      label: isAr ? 'المهام المتأخرة' : 'Overdue Tasks',
      value: String(metrics.overdueTasksCount),
      sub: isAr ? 'تجاوزت الموعد' : 'Past due date',
      icon: <AlertTriangle className="w-4 h-4 text-amber-500" />,
      targetSection: 'tasks_activities',
    },
    {
      key: 'active_goals',
      label: isAr ? 'الأهداف النشطة' : 'Active Goals',
      value: String(metrics.activeGoalsCount),
      sub: `${goals.length} ${isAr ? 'إجمالي' : 'total'}`,
      icon: <Target className="w-4 h-4 text-indigo-500" />,
      targetSection: 'goals_widget',
    },
    {
      key: 'focus_sessions',
      label: isAr ? 'جلسات التركيز' : 'Focus Sessions',
      value: String(metrics.focusSessionsToday),
      sub: isAr ? 'جلسات اليوم' : 'Today sessions',
      icon: <Timer className="w-4 h-4 text-violet-500" />,
      targetSection: 'focus_center',
    },
    {
      key: 'education_time',
      label: isAr ? 'وقت التعليم' : 'Education Time',
      value: `${metrics.studyMinutesToday}m`,
      sub: isAr ? 'الدراسة والقراءة اليوم' : 'Study & reading today',
      icon: <BookOpen className="w-4 h-4 text-cyan-500" />,
      targetSection: 'focus_center',
    },
    {
      key: 'fitness_time',
      label: isAr ? 'وقت اللياقة' : 'Fitness Time',
      value: `${metrics.fitnessMinutesToday}m`,
      sub: isAr ? 'النشاط البدني اليوم' : 'Workouts logged today',
      icon: <Dumbbell className="w-4 h-4 text-emerald-500" />,
      targetSection: 'focus_center',
    },
  ];

  const allStatCards = [...primaryCards, ...secondaryCards];

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const mergedRecommendations = useMemo(() => {
    if (smartReport.insufficientData) return [];
    const aiItems = aiRecState.cachedAi?.recommendations || [];
    if (aiItems.length > 0) {
      return [...aiItems, ...smartReport.recommendations.slice(0, 2)];
    }
    return smartReport.recommendations;
  }, [smartReport, aiRecState.cachedAi]);

  const renderSection = (sectionId: HomeSectionId, size: 'compact' | 'standard' | 'expanded') => {
    switch (sectionId) {
      case 'daily_summary': {
        const diff = metrics.completionRatePct - metrics.yesterdayCompletionPct;
        return (
          <section
            key="daily_summary"
            id="daily_summary"
            className="rounded-3xl text-white p-5 sm:p-6 shadow-md relative overflow-hidden"
            style={{ background: 'var(--zero-gradient)' }}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-white/80">
                  {languageSystem.t('today_overview')} · {metrics.todayDate}
                </p>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                  {isAr ? 'جاهز لإنجاز يومك' : 'Your Daily Command'}
                </h1>
                <p className="text-xs text-white/85 tabular-nums">
                  {isAr ? 'مقارنة بالأمس:' : 'vs yesterday:'}{' '}
                  {diff >= 0 ? `+${diff}%` : `${diff}%`} ·{' '}
                  {records.length} {isAr ? 'سجل محفوظ' : 'saved records'}
                </p>
              </div>

              <div className="flex items-center gap-4 bg-black/20 backdrop-blur-md rounded-2xl px-4 py-3 border border-white/15 shrink-0">
                <div className="relative w-14 h-14 flex items-center justify-center">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="40" stroke="rgba(255,255,255,0.2)" strokeWidth="10" fill="none" />
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      stroke="#FFFFFF"
                      strokeWidth="10"
                      strokeLinecap="round"
                      fill="none"
                      strokeDasharray={251.2}
                      strokeDashoffset={251.2 - (251.2 * metrics.activityLevelPct) / 100}
                    />
                  </svg>
                  <span className="absolute text-xs font-bold tabular-nums">
                    {metrics.activityLevelPct}%
                  </span>
                </div>
                <div>
                  <p className="text-xs font-semibold">
                    {isAr ? 'مؤشر النشاط' : 'Activity Index'}
                  </p>
                  <p className="text-[11px] text-white/80 tabular-nums">
                    {metrics.activeGoalsCount} {isAr ? 'أهداف نشطة' : 'active goals'}
                  </p>
                </div>
              </div>
            </div>
          </section>
        );
      }

      case 'kpi_grid':
        return (
          <section key="kpi_grid" id="kpi_grid" className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                {isAr ? 'مؤشرات الأداء الأساسية' : 'Primary Indicators'}
              </h2>
              <button
                onClick={onOpenLayoutEditor}
                className="text-xs font-medium inline-flex items-center gap-1 hover:underline"
                style={{ color: 'var(--zero-accent)' }}
              >
                <LayoutTemplate className="w-3.5 h-3.5" />
                <span>{languageSystem.t('customize_home')}</span>
              </button>
            </div>

            {/* 4 Compact Primary Indicators */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {primaryCards.map((card) => (
                <button
                  key={card.key}
                  onClick={() => setSelectedStatKey(card.key)}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 text-start hover:border-slate-300 dark:hover:border-slate-700 transition-colors space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-slate-500 dark:text-slate-400">
                    <span className="text-[11px] font-semibold truncate">{card.label}</span>
                    {card.icon}
                  </div>
                  <p className="text-xl sm:text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
                    {card.value}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {card.sub}
                  </p>
                </button>
              ))}
            </div>

            {/* Expandable "Performance Details" Section */}
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
              <button
                type="button"
                onClick={() => setDetailsExpanded((v) => !v)}
                aria-expanded={detailsExpanded}
                className="w-full px-4 py-3 flex items-center justify-between gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <span>{languageSystem.t('performance_details')}</span>
                  <span className="text-[11px] font-normal text-slate-400 tabular-nums">
                    ({secondaryCards.length})
                  </span>
                </div>
                {detailsExpanded ? (
                  <ChevronUp className="w-4 h-4 text-slate-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                )}
              </button>

              {detailsExpanded && (
                <div className="px-3 pb-3 pt-1 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
                  {secondaryCards.map((card) => (
                    <button
                      key={card.key}
                      onClick={() => setSelectedStatKey(card.key)}
                      className="rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-100 dark:border-slate-800 p-3 text-start hover:border-slate-300 dark:hover:border-slate-700 transition-colors space-y-1"
                    >
                      <div className="flex items-center justify-between gap-1 text-slate-500 dark:text-slate-400">
                        <span className="text-[11px] font-medium truncate">{card.label}</span>
                        {card.icon}
                      </div>
                      <p className="text-base font-bold tabular-nums text-slate-900 dark:text-slate-100">
                        {card.value}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {card.sub}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>
        );

      case 'focus_center':
        return (
          <FocusCenterWidget
            key="focus_center"
            records={records}
            goals={goals}
            compact={size === 'compact'}
          />
        );

      case 'smart_insights':
        if (!personalPrefs.recommendationsEnabled) return null;
        return (
          <section
            key="smart_insights"
            id="smart_insights"
            className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4" style={{ color: 'var(--zero-accent)' }} />
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {languageSystem.t('smart_recommendations')}
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {!connectivity.online
                      ? isAr
                        ? 'تحليل محلي بدون إنترنت (محرك القواعد)'
                        : 'Offline rule-based assistant'
                      : aiRecState.cachedAi
                      ? isAr
                        ? 'محسّن بالذكاء الاصطناعي + بياناتك الفعلية'
                        : 'AI-synced + live rule analysis'
                      : isAr
                      ? 'تحليل فوري مبني على بياناتك الفعلية'
                      : 'Data-driven local rule assistant'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {!connectivity.online && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-[11px] font-medium">
                    <WifiOff className="w-3 h-3" />
                    <span>{languageSystem.t('sync_offline')}</span>
                  </span>
                )}
                {!smartReport.insufficientData && (
                  <button
                    type="button"
                    disabled={aiRecState.loading || !connectivity.online}
                    onClick={() =>
                      void smartRecommendationsService.refreshFromServer(
                        metrics,
                        smartReport,
                        records,
                        false
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 disabled:opacity-50 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${aiRecState.loading ? 'animate-spin' : ''}`} />
                    <span>{aiRecState.loading ? (isAr ? 'جاري التحليل...' : 'Analyzing...') : isAr ? 'تحديث' : 'Refresh'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Sub-tabs: Recommendations | Daily Summary | Weekly Report */}
            <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl w-fit">
              {([
                { id: 'advice', ar: 'التوصيات', en: 'Actionable Advice' },
                { id: 'daily', ar: 'الملخص اليومي', en: 'Daily Summary' },
                { id: 'weekly', ar: 'التقرير الأسبوعي', en: 'Weekly Report' },
              ] as const).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setInsightTab(t.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    insightTab === t.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {isAr ? t.ar : t.en}
                </button>
              ))}
            </div>

            {aiRecState.lastError && aiRecState.lastError !== 'offline' && (
              <div className="px-3.5 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-[11px] text-amber-800 dark:text-amber-300">
                {isAr
                  ? 'تعذر الاتصال بخدمة التحليل السحابية؛ يتم عرض التوصيات المحلية الدقيقة.'
                  : 'Cloud insight sync unavailable; showing verified local analysis.'}
              </div>
            )}

            {insightTab === 'advice' && (
              <>
                {smartReport.insufficientData ? (
                  <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800 p-4 text-center space-y-2">
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {isAr
                        ? 'البيانات الحالية غير كافية لتوليد توصيات دقيقة'
                        : 'Not enough activity data yet for pattern insights'}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-md mx-auto">
                      {isAr
                        ? 'أضف مهمتين أو سجل جلسة تركيز أو هدفًا حتى يبدأ المساعد الذكي بتحليل أنماط إنتاجيتك دون أي استنتاجات وهمية.'
                        : 'Add at least two tasks, schedules, goals, or focus sessions so ZERO can generate honest, data-backed recommendations.'}
                    </p>
                  </div>
                ) : mergedRecommendations.length === 0 ? (
                  <div className="rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-900/40 p-4 text-xs text-emerald-800 dark:text-emerald-300">
                    {isAr
                      ? 'إيقاع عملك اليوم متوازن ولا توجد مهام متأخرة أو اختناقات حالية.'
                      : 'Your workflow is balanced today with no overdue bottlenecks detected.'}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {mergedRecommendations.map((ins) => (
                      <div
                        key={ins.id}
                        className="rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800 p-3.5 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 ${
                                ins.priority === 'high'
                                  ? 'bg-red-500'
                                  : ins.priority === 'medium'
                                  ? 'bg-amber-500'
                                  : 'bg-emerald-500'
                              }`}
                            />
                            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {isAr ? ins.titleAr : ins.titleEn}
                            </p>
                            {ins.source === 'ai' && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 font-semibold">
                                AI
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            {isAr ? ins.bodyAr : ins.bodyEn}
                          </p>
                        </div>
                        {ins.actionRoute && (
                          <button
                            onClick={() => {
                              if (ins.actionRoute === 'modules') {
                                navigationSystem.navigate(ScreenRoute.MODULES);
                                return;
                              }
                              const targetMap: Record<string, string> = {
                                schedule: 'calendar_widget',
                                focus: 'focus_center',
                                goals: 'goals_widget',
                                tasks: 'tasks_activities',
                              };
                              scrollToSection(targetMap[ins.actionRoute!]);
                            }}
                            aria-label="Open section"
                            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-white dark:hover:bg-slate-900 shrink-0"
                          >
                            <ArrowIcon className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {insightTab === 'daily' && (
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800 p-4 space-y-3">
                <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                  {isAr
                    ? aiRecState.cachedAi?.dailySummaryAr || smartReport.dailySummary.ar
                    : aiRecState.cachedAi?.dailySummaryEn || smartReport.dailySummary.en}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                    <p className="text-[10px] text-slate-400">{isAr ? 'منجز اليوم' : 'Done Today'}</p>
                    <p className="font-bold tabular-nums">{smartReport.dailySummary.tasksDoneToday}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                    <p className="text-[10px] text-slate-400">{isAr ? 'التركيز' : 'Focus'}</p>
                    <p className="font-bold tabular-nums">{smartReport.dailySummary.focusMinutesToday}m</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                    <p className="text-[10px] text-slate-400">{isAr ? 'النشاط' : 'Activity'}</p>
                    <p className="font-bold tabular-nums">{smartReport.dailySummary.activityMinutesToday}m</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                    <p className="text-[10px] text-slate-400">{isAr ? 'المتأخرة' : 'Overdue'}</p>
                    <p className="font-bold tabular-nums text-amber-600">{smartReport.dailySummary.overdueCount}</p>
                  </div>
                </div>
              </div>
            )}

            {insightTab === 'weekly' && (
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800 p-4 space-y-3">
                <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                  {isAr
                    ? aiRecState.cachedAi?.weeklyReportAr || smartReport.weeklyReport.ar
                    : aiRecState.cachedAi?.weeklyReportEn || smartReport.weeklyReport.en}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                    <p className="text-[10px] text-slate-400">{isAr ? 'مهام الأسبوع' : 'Week Tasks'}</p>
                    <p className="font-bold tabular-nums">{smartReport.weeklyReport.tasksDoneWeek}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                    <p className="text-[10px] text-slate-400">{isAr ? 'تركيز الأسبوع' : 'Week Focus'}</p>
                    <p className="font-bold tabular-nums">{smartReport.weeklyReport.focusMinutesWeek}m</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                    <p className="text-[10px] text-slate-400">{isAr ? 'متوسط الأهداف' : 'Goals Avg'}</p>
                    <p className="font-bold tabular-nums">{smartReport.weeklyReport.avgGoalProgressPct}%</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                    <p className="text-[10px] text-slate-400">{isAr ? 'ساعة الذروة' : 'Peak Hour'}</p>
                    <p className="font-bold tabular-nums">{smartReport.weeklyReport.peakHourLabel || '—'}</p>
                  </div>
                </div>
              </div>
            )}
          </section>
        );

      case 'calendar_widget':
        return (
          <CalendarWidget
            key="calendar_widget"
            ownerId={ownerId}
            schedules={schedules}
            onSyncSchedule={onSyncSchedule}
          />
        );

      case 'analytics_widget':
        return (
          <AnalyticsWidget
            key="analytics_widget"
            records={records}
            schedules={schedules}
            focusSessions={focusSessions}
            goals={goals}
            activities={activities}
          />
        );

      case 'goals_widget':
        return (
          <GoalsWidget
            key="goals_widget"
            goals={goals}
            records={records}
            openCreateInitially={openCreateGoalFlag}
            onConsumedCreate={onConsumedCreateGoalFlag}
          />
        );

      case 'tasks_activities':
        return (
          <TasksActivitiesWidget
            key="tasks_activities"
            ownerId={ownerId}
            records={records}
            goals={goals}
            activities={activities}
            onSyncRecord={onSyncRecord}
            openCreateInitially={openCreateTaskFlag}
            onConsumedCreate={onConsumedCreateTaskFlag}
          />
        );

      case 'custom_widgets':
        if (activeLayout.customWidgets.length === 0) return null;
        return (
          <section key="custom_widgets" id="custom_widgets" className="space-y-3">
            <h2 className="text-sm font-bold text-slate-800 dark:text-slate-200">
              {isAr ? 'الويدجات المخصصة' : 'Custom Widgets'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {activeLayout.customWidgets.map((cw) => {
                const pct = Math.min(100, Math.round((cw.value / cw.target) * 100));
                return (
                  <div
                    key={cw.id}
                    className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold truncate">{cw.title}</p>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => homeLayoutEngine.incrementCustomWidget(cw.id, 1)}
                          className="p-1.5 rounded-lg text-white"
                          style={{ backgroundColor: 'var(--zero-accent)' }}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => homeLayoutEngine.deleteCustomWidget(cw.id)}
                          className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-lg font-bold tabular-nums">
                      {cw.value} / {cw.target} {cw.unit}
                    </p>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, background: 'var(--zero-gradient)' }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );

      case 'active_modules':
        return (
          <section key="active_modules" id="active_modules" className="space-y-3">
            <h2 className="text-sm font-bold text-slate-800 dark:text-slate-200">
              {languageSystem.t('active_modules')}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {modules.map((mod) => (
                <button
                  key={mod.id}
                  onClick={() =>
                    navigationSystem.navigate(ScreenRoute.MODULES, { moduleFilter: mod.id })
                  }
                  className="text-start rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                >
                  <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {mod.name}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    {mod.enabled ? (isAr ? 'نشط' : 'Active') : isAr ? 'متوقف' : 'Paused'} · v{mod.version}
                  </p>
                </button>
              ))}
            </div>
          </section>
        );

      default:
        return null;
    }
  };

  const selectedStatObj = allStatCards.find((s) => s.key === selectedStatKey);

  return (
    <div className="space-y-5">
      {isPreviewingLayout && (
        <div className="rounded-2xl bg-amber-500 text-slate-950 px-4 py-3 flex flex-wrap items-center justify-between gap-2 shadow-md">
          <span className="text-xs font-bold">
            {isAr
              ? `معاينة تخطيط الشاشة الرئيسية: ${activeLayout.name}`
              : `Previewing Layout: ${activeLayout.name}`}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => homeLayoutEngine.saveLayoutDraft(activeLayout)}
              className="px-3.5 py-1.5 rounded-xl bg-slate-950 text-white text-xs font-semibold"
            >
              {isAr ? 'حفظ التخطيط' : 'Save Layout'}
            </button>
            <button
              onClick={() => homeLayoutEngine.setPreviewLayout(null)}
              className="px-3 py-1.5 rounded-xl bg-white/60 text-slate-950 text-xs font-medium"
            >
              {languageSystem.t('cancel')}
            </button>
          </div>
        </div>
      )}

      {activeLayout.sections
        .filter((s) => s.visible)
        .sort((a, b) => a.order - b.order)
        .map((sec) => renderSection(sec.id, sec.size))}

      {selectedStatObj && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedStatKey(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {selectedStatObj.icon}
                <h3 className="text-sm font-bold">{selectedStatObj.label}</h3>
              </div>
              <button
                onClick={() => setSelectedStatKey(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-950 p-4 text-center space-y-1">
              <p className="text-3xl font-bold tabular-nums">{selectedStatObj.value}</p>
              <p className="text-xs text-slate-500">{selectedStatObj.sub}</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  const target = selectedStatObj.targetSection;
                  setSelectedStatKey(null);
                  scrollToSection(target);
                }}
                className="flex-1 py-2.5 rounded-xl text-white text-xs font-semibold"
                style={{ background: 'var(--zero-gradient)' }}
              >
                {isAr ? 'الانتقال للقسم المرتبط' : 'Open Related Section'}
              </button>
              <button
                onClick={() => setSelectedStatKey(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium"
              >
                {languageSystem.t('close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
