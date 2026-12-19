import React, { useMemo, useState } from 'react';
import { analyticsEngine, type AnalyticsPeriod, type ChartDataPoint } from '../core/analyticsEngine';
import { goalsSystem } from '../core/goalsSystem';
import { languageSystem } from '../core/languageSystem';
import type {
  ActivityEntry,
  FocusSession,
  GoalItem,
  LifeRecord,
  ScheduleItem,
} from '../types/zero';

interface AnalyticsWidgetProps {
  records: LifeRecord[];
  schedules: ScheduleItem[];
  focusSessions: FocusSession[];
  goals: GoalItem[];
  activities: ActivityEntry[];
}

export const AnalyticsWidget: React.FC<AnalyticsWidgetProps> = ({
  records,
  schedules,
  focusSessions,
  goals,
  activities,
}) => {
  const isAr = languageSystem.isRTL();
  const [period, setPeriod] = useState<AnalyticsPeriod>('week');
  const [selectedPoint, setSelectedPoint] = useState<ChartDataPoint | null>(null);

  const series = useMemo(
    () =>
      analyticsEngine.computeSeries(period, records, schedules, focusSessions, activities, isAr),
    [period, records, schedules, focusSessions, activities, isAr]
  );

  const slices = useMemo(
    () => analyticsEngine.computeTimeDistribution(schedules, focusSessions, records),
    [schedules, focusSessions, records]
  );

  const totalSliceMinutes = slices.reduce((acc, s) => acc + s.minutes, 0);
  const deltaPeriod = series.currentPeriodScorePct - series.prevPeriodScorePct;

  // Build SVG Donut arcs
  const donutSegments = useMemo(() => {
    let cum = 0;
    const radius = 38;
    const circumference = 2 * Math.PI * radius;
    return slices
      .filter((s) => s.minutes > 0)
      .map((s) => {
        const frac = totalSliceMinutes > 0 ? s.minutes / totalSliceMinutes : 0;
        const dash = frac * circumference;
        const offset = -cum * circumference;
        cum += frac;
        return { ...s, dash, offset, circumference };
      });
  }, [slices, totalSliceMinutes]);

  const maxMinutes = Math.max(
    60,
    ...series.points.map((p) => Math.max(p.plannedMinutes, p.actualMinutes))
  );

  return (
    <section
      id="analytics_widget"
      className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-5"
    >
      {/* Header + Period Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {languageSystem.t('analytics_center')}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {isAr ? 'متوسط النشاط:' : 'Avg active:'} {series.avgDailyHours}h ·{' '}
            {isAr ? 'مقارنة بالفترة السابقة:' : 'vs prior:'}{' '}
            <span className={deltaPeriod >= 0 ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-amber-600 font-semibold'}>
              {deltaPeriod >= 0 ? `+${deltaPeriod}%` : `${deltaPeriod}%`}
            </span>
          </p>
        </div>

        <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
          {(['day', 'week', 'month', 'year'] as const).map((p) => (
            <button
              key={p}
              onClick={() => {
                setPeriod(p);
                setSelectedPoint(null);
              }}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                period === p
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {languageSystem.t(`view_${p}`)}
            </button>
          ))}
        </div>
      </div>

      {/* Main Charts Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Planned vs Actual + Productivity Bar Chart */}
        <div className="lg:col-span-7 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {isAr ? 'الوقت المخطط مقابل الفعلي والإنتاجية' : 'Planned vs Actual Time & Output'}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {isAr ? 'اضغط على عمود للتفاصيل' : 'Tap any bar for details'}
            </span>
          </div>

          <div className="flex items-end gap-1.5 h-36 pt-2 overflow-x-auto no-scrollbar">
            {series.points.map((pt) => {
              const plannedH = Math.max(4, Math.round((pt.plannedMinutes / maxMinutes) * 100));
              const actualH = Math.max(
                pt.completedTasks > 0 ? 12 : 4,
                Math.round((pt.actualMinutes / maxMinutes) * 100)
              );
              const isSelected = selectedPoint?.dateKey === pt.dateKey && selectedPoint?.label === pt.label;
              return (
                <button
                  key={`${pt.dateKey}-${pt.label}`}
                  onClick={() => setSelectedPoint(pt)}
                  className={`flex-1 min-w-[22px] h-full flex flex-col justify-end items-center gap-1 rounded-lg px-0.5 py-1 transition-colors ${
                    isSelected ? 'bg-slate-200/70 dark:bg-slate-800/80' : 'hover:bg-slate-100 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="w-full flex items-end justify-center gap-0.5 flex-1">
                    <div
                      className="w-2 rounded-t bg-slate-300 dark:bg-slate-700 transition-all"
                      style={{ height: `${plannedH}%` }}
                      title={`Planned: ${pt.plannedMinutes}m`}
                    />
                    <div
                      className="w-2.5 rounded-t transition-all"
                      style={{ height: `${actualH}%`, backgroundColor: 'var(--zero-accent)' }}
                      title={`Actual: ${pt.actualMinutes}m`}
                    />
                  </div>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-full">
                    {pt.label}
                  </span>
                </button>
              );
            })}
          </div>

          {selectedPoint && (
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2 tabular-nums">
              <span className="font-semibold">
                {selectedPoint.label} ({selectedPoint.dateKey})
              </span>
              <span className="text-slate-600 dark:text-slate-300">
                {isAr ? 'مخطط' : 'Planned'}: {selectedPoint.plannedMinutes}m ·{' '}
                {isAr ? 'فعلي' : 'Actual'}: {selectedPoint.actualMinutes}m ·{' '}
                {isAr ? 'تركيز' : 'Focus'}: {selectedPoint.focusMinutes}m ·{' '}
                {isAr ? 'مهام' : 'Tasks'}: {selectedPoint.completedTasks}
              </span>
            </div>
          )}

          {/* Real Performance Highlights */}
          <div className="grid grid-cols-2 gap-2.5 pt-1 text-xs">
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-2.5">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isAr ? 'أفضل فترة إنتاجية' : 'Peak Productivity'}
              </p>
              <p className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5 truncate tabular-nums">
                {series.bestDay
                  ? `${series.bestDay.label} (${series.bestDay.actualMinutes}m)`
                  : isAr
                  ? 'لا توجد بيانات بعد'
                  : 'No activity yet'}
              </p>
            </div>
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-2.5">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isAr ? 'أيام انخفاض النشاط' : 'Low-Activity Days'}
              </p>
              <p className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5 truncate tabular-nums">
                {series.lowDays.length > 0
                  ? series.lowDays.map((d) => d.label).join(' · ')
                  : isAr
                  ? 'متوازن / لا يوجد'
                  : 'Balanced / None'}
              </p>
            </div>
          </div>
        </div>

        {/* Time Distribution Pie / Donut + Goal Progression */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800 p-4 space-y-3">
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              {isAr ? 'توزيع الوقت حسب النشاط' : 'Time Distribution'}
            </p>
            <div className="flex items-center gap-4">
              <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    className="stroke-slate-200 dark:stroke-slate-800"
                    strokeWidth="12"
                    fill="none"
                  />
                  {donutSegments.map((seg) => (
                    <circle
                      key={seg.key}
                      cx="50"
                      cy="50"
                      r="38"
                      stroke={seg.colorVar}
                      strokeWidth="12"
                      fill="none"
                      strokeDasharray={`${seg.dash} ${seg.circumference}`}
                      strokeDashoffset={seg.offset}
                    />
                  ))}
                </svg>
                <span className="absolute text-xs font-bold tabular-nums">
                  {Math.round(totalSliceMinutes / 60)}h
                </span>
              </div>

              <div className="flex-1 space-y-1.5 min-w-0">
                {slices.map((s) => (
                  <div key={s.key} className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: s.colorVar }}
                      />
                      <span className="truncate text-slate-600 dark:text-slate-300">
                        {isAr ? s.labelAr : s.labelEn}
                      </span>
                    </div>
                    <span className="font-mono-tabular font-semibold shrink-0">{s.pct}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Goal Evolution Summary */}
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800 p-4 space-y-2.5">
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              {isAr ? 'تطور الأهداف النشطة' : 'Goal Progress Overview'}
            </p>
            {goals.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isAr
                  ? 'أضف أهدافك لمتابعة تطورها بالرسم البياني.'
                  : 'Create goals to track progression curves.'}
              </p>
            ) : (
              goals.slice(0, 3).map((g) => {
                const pct = goalsSystem.getProgressPct(g);
                return (
                  <div key={g.id} className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="font-medium truncate">{g.title}</span>
                      <span className="font-mono-tabular">{pct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, background: 'var(--zero-gradient)' }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
