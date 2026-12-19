import { activitySystem } from './activitySystem';
import {
  RecordPriority,
  RecordStatus,
  RecordType,
  ScheduleCategory,
  ScheduleStatus,
  type ActivityEntry,
  type FocusSession,
  type GoalItem,
  type LifeRecord,
  type ScheduleItem,
} from '../types/zero';

export type AnalyticsPeriod = 'day' | 'week' | 'month' | 'year';

export interface ChartDataPoint {
  label: string;
  dateKey: string;
  completedTasks: number;
  plannedMinutes: number;
  actualMinutes: number;
  focusMinutes: number;
  scorePct: number;
}

export interface TimeSlice {
  key: string;
  labelAr: string;
  labelEn: string;
  minutes: number;
  pct: number;
  colorVar: string;
}

export interface SmartInsight {
  id: string;
  type: 'pattern' | 'warning' | 'suggestion' | 'report';
  priority: 'high' | 'medium' | 'low';
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  actionRoute?: 'schedule' | 'focus' | 'goals' | 'tasks' | 'modules';
  source: 'local' | 'ai';
}

export interface SmartRecommendationReport {
  insufficientData: boolean;
  dataSignalsCount: number;
  dailySummary: {
    ar: string;
    en: string;
    tasksDoneToday: number;
    totalTasks: number;
    focusMinutesToday: number;
    activityMinutesToday: number;
    overdueCount: number;
  };
  weeklyReport: {
    ar: string;
    en: string;
    tasksDoneWeek: number;
    focusMinutesWeek: number;
    educationMinutesWeek: number;
    fitnessMinutesWeek: number;
    activeGoals: number;
    avgGoalProgressPct: number;
    peakHourLabel: string | null;
    bestDayLabelAr: string | null;
    bestDayLabelEn: string | null;
  };
  recommendations: SmartInsight[];
  generatedAtIso: string;
}

export interface RealDashboardMetrics {
  todayDate: string;
  completionRatePct: number;
  yesterdayCompletionPct: number;
  completedTasksCount: number;
  totalTasksCount: number;
  pendingTasksCount: number;
  overdueTasksCount: number;
  activeGoalsCount: number;
  focusMinutesToday: number;
  totalActivityMinutesToday: number;
  focusSessionsToday: number;
  studyMinutesToday: number;
  fitnessMinutesToday: number;
  activityLevelPct: number;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function durationMinutes(start: string, end: string): number {
  const diff = toMinutes(end) - toMinutes(start);
  return diff > 0 ? diff : 0;
}

function isoDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

function isRecordFromDate(rec: LifeRecord, dateStr: string): boolean {
  if (!rec.localUpdatedAtMs) return false;
  return new Date(rec.localUpdatedAtMs).toISOString().slice(0, 10) === dateStr;
}

class AnalyticsEngine {
  public computeDashboardMetrics(
    records: LifeRecord[],
    schedules: ScheduleItem[],
    focusSessions: FocusSession[],
    goals: GoalItem[],
    activities: ActivityEntry[]
  ): RealDashboardMetrics {
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = isoDaysAgo(1);
    const metaMap = activitySystem.getAllTaskMeta();

    const tasks = records.filter(
      (r) => r.type === RecordType.TASK && r.status !== RecordStatus.ARCHIVED
    );
    const totalTasksCount = tasks.length;
    const completedTasksCount = tasks.filter((t) => t.status === RecordStatus.COMPLETED).length;
    const pendingTasksCount = tasks.filter((t) => t.status !== RecordStatus.COMPLETED).length;
    const overdueTasksCount = tasks.filter((t) => {
      if (t.status === RecordStatus.COMPLETED) return false;
      const m = metaMap.get(t.id);
      return Boolean(m?.dueDate && m.dueDate < today);
    }).length;

    const completionRatePct =
      totalTasksCount > 0 ? Math.round((completedTasksCount / totalTasksCount) * 100) : 0;

    // Yesterday completion comparison from real activity log + schedules
    const yestActivities = activities.filter(
      (a) => a.date === yesterday && a.kind === 'task_completed'
    ).length;
    const yestSchedules = schedules.filter((s) => s.date === yesterday);
    const yestSchedulesDone = yestSchedules.filter((s) => s.status === ScheduleStatus.COMPLETED).length;
    const yesterdayCompletionPct =
      yestSchedules.length > 0
        ? Math.round((yestSchedulesDone / yestSchedules.length) * 100)
        : Math.min(100, yestActivities * 20);

    const activeGoalsCount = goals.filter((g) => g.status === 'active').length;

    const todayFocus = focusSessions.filter((s) => s.date === today);
    const focusSessionsToday = todayFocus.length;
    const focusMinutesToday = todayFocus.reduce((acc, s) => acc + s.actualMinutes, 0);

    const studyFocusMins = todayFocus
      .filter((s) => s.category === 'study' || s.category === 'reading')
      .reduce((acc, s) => acc + s.actualMinutes, 0);
    const studySchedMins = schedules
      .filter(
        (s) =>
          s.date === today &&
          s.category === ScheduleCategory.LEARNING &&
          s.status === ScheduleStatus.COMPLETED
      )
      .reduce((acc, s) => acc + durationMinutes(s.startTime, s.endTime), 0);
    const studyRecordMinsToday = records
      .filter(
        (r) =>
          (r.type === RecordType.EDUCATION || r.type === RecordType.READING) &&
          r.status !== RecordStatus.ARCHIVED &&
          r.numericValue > 0 &&
          isRecordFromDate(r, today)
      )
      .reduce((acc, r) => acc + Math.min(600, Math.round(r.numericValue)), 0);

    const fitnessFocusMins = todayFocus
      .filter((s) => s.category === 'fitness')
      .reduce((acc, s) => acc + s.actualMinutes, 0);
    const fitnessSchedMins = schedules
      .filter(
        (s) =>
          s.date === today &&
          s.category === ScheduleCategory.HEALTH &&
          s.status === ScheduleStatus.COMPLETED
      )
      .reduce((acc, s) => acc + durationMinutes(s.startTime, s.endTime), 0);
    const fitnessRecordMinsToday = records
      .filter(
        (r) =>
          r.type === RecordType.FITNESS &&
          r.status !== RecordStatus.ARCHIVED &&
          r.numericValue > 0 &&
          isRecordFromDate(r, today)
      )
      .reduce((acc, r) => acc + Math.min(600, Math.round(r.numericValue)), 0);

    const completedSchedMinsToday = schedules
      .filter((s) => s.date === today && s.status === ScheduleStatus.COMPLETED)
      .reduce((acc, s) => acc + durationMinutes(s.startTime, s.endTime), 0);

    const totalActivityMinutesToday =
      focusMinutesToday + completedSchedMinsToday + studyRecordMinsToday + fitnessRecordMinsToday;

    const timeFactor = Math.min(100, Math.round((totalActivityMinutesToday / 240) * 100));
    const activityLevelPct =
      totalActivityMinutesToday === 0 && completionRatePct === 0
        ? 0
        : Math.round(timeFactor * 0.6 + completionRatePct * 0.4);

    return {
      todayDate: today,
      completionRatePct,
      yesterdayCompletionPct,
      completedTasksCount,
      totalTasksCount,
      pendingTasksCount,
      overdueTasksCount,
      activeGoalsCount,
      focusMinutesToday,
      totalActivityMinutesToday,
      focusSessionsToday,
      studyMinutesToday: studyFocusMins + studySchedMins + studyRecordMinsToday,
      fitnessMinutesToday: fitnessFocusMins + fitnessSchedMins + fitnessRecordMinsToday,
      activityLevelPct,
    };
  }

  public computeSeries(
    period: AnalyticsPeriod,
    records: LifeRecord[],
    schedules: ScheduleItem[],
    focusSessions: FocusSession[],
    activities: ActivityEntry[],
    isAr: boolean
  ): {
    points: ChartDataPoint[];
    prevPeriodScorePct: number;
    currentPeriodScorePct: number;
    avgDailyHours: number;
    bestDay: ChartDataPoint | null;
    lowDays: ChartDataPoint[];
  } {
    const points: ChartDataPoint[] = [];

    if (period === 'day') {
      const today = new Date().toISOString().slice(0, 10);
      const blocks = [
        { label: isAr ? '00-04' : '12a-4a', minH: 0, maxH: 4 },
        { label: isAr ? '04-08' : '4a-8a', minH: 4, maxH: 8 },
        { label: isAr ? '08-12' : '8a-12p', minH: 8, maxH: 12 },
        { label: isAr ? '12-16' : '12p-4p', minH: 12, maxH: 16 },
        { label: isAr ? '16-20' : '4p-8p', minH: 16, maxH: 20 },
        { label: isAr ? '20-24' : '8p-12a', minH: 20, maxH: 24 },
      ];
      for (const blk of blocks) {
        const blockFocus = focusSessions
          .filter((s) => {
            if (s.date !== today) return false;
            const h = new Date(s.startedAtIso).getHours();
            return h >= blk.minH && h < blk.maxH;
          })
          .reduce((a, s) => a + s.actualMinutes, 0);
        const blockSched = schedules.filter((s) => {
          if (s.date !== today || s.status === ScheduleStatus.CANCELLED) return false;
          const h = Math.floor(toMinutes(s.startTime) / 60);
          return h >= blk.minH && h < blk.maxH;
        });
        const planned = blockSched.reduce((a, s) => a + durationMinutes(s.startTime, s.endTime), 0);
        const actualSched = blockSched
          .filter((s) => s.status === ScheduleStatus.COMPLETED)
          .reduce((a, s) => a + durationMinutes(s.startTime, s.endTime), 0);
        const blockTasks = activities.filter((a) => {
          if (a.date !== today || a.kind !== 'task_completed') return false;
          const h = new Date(a.timestampIso).getHours();
          return h >= blk.minH && h < blk.maxH;
        }).length;
        const actual = blockFocus + actualSched;
        const score = Math.min(100, Math.round(((actual + blockTasks * 20) / 120) * 100));
        points.push({
          label: blk.label,
          dateKey: today,
          completedTasks: blockTasks,
          plannedMinutes: planned,
          actualMinutes: actual,
          focusMinutes: blockFocus,
          scorePct: score,
        });
      }
    } else if (period === 'week' || period === 'month') {
      const daysCount = period === 'week' ? 7 : 30;
      for (let i = daysCount - 1; i >= 0; i--) {
        const dateStr = isoDaysAgo(i);
        const dObj = new Date(`${dateStr}T00:00:00`);
        const label =
          period === 'week'
            ? dObj.toLocaleDateString(isAr ? 'ar' : 'en', { weekday: 'short' })
            : dateStr.slice(8, 10);
        const dayFocus = focusSessions
          .filter((s) => s.date === dateStr)
          .reduce((a, s) => a + s.actualMinutes, 0);
        const daySched = schedules.filter(
          (s) => s.date === dateStr && s.status !== ScheduleStatus.CANCELLED
        );
        const planned = daySched.reduce((a, s) => a + durationMinutes(s.startTime, s.endTime), 0);
        const actualSched = daySched
          .filter((s) => s.status === ScheduleStatus.COMPLETED)
          .reduce((a, s) => a + durationMinutes(s.startTime, s.endTime), 0);
        const dayTasks = activities.filter(
          (a) => a.date === dateStr && a.kind === 'task_completed'
        ).length;
        const actual = dayFocus + actualSched;
        const score =
          planned > 0
            ? Math.min(100, Math.round((actual / planned) * 100))
            : Math.min(100, Math.round(((actual + dayTasks * 25) / 120) * 100));
        points.push({
          label,
          dateKey: dateStr,
          completedTasks: dayTasks,
          plannedMinutes: planned,
          actualMinutes: actual,
          focusMinutes: dayFocus,
          scorePct: score,
        });
      }
    } else {
      const now = new Date();
      const year = now.getFullYear();
      for (let m = 0; m < 12; m++) {
        const monthPrefix = `${year}-${String(m + 1).padStart(2, '0')}`;
        const mDate = new Date(year, m, 1);
        const label = mDate.toLocaleDateString(isAr ? 'ar' : 'en', { month: 'short' });
        const mFocus = focusSessions
          .filter((s) => s.date.startsWith(monthPrefix))
          .reduce((a, s) => a + s.actualMinutes, 0);
        const mSched = schedules.filter(
          (s) => s.date.startsWith(monthPrefix) && s.status !== ScheduleStatus.CANCELLED
        );
        const planned = mSched.reduce((a, s) => a + durationMinutes(s.startTime, s.endTime), 0);
        const actualSched = mSched
          .filter((s) => s.status === ScheduleStatus.COMPLETED)
          .reduce((a, s) => a + durationMinutes(s.startTime, s.endTime), 0);
        const mTasks = activities.filter(
          (a) => a.date.startsWith(monthPrefix) && a.kind === 'task_completed'
        ).length;
        const actual = mFocus + actualSched;
        const score =
          planned > 0
            ? Math.min(100, Math.round((actual / planned) * 100))
            : Math.min(100, Math.round(((actual + mTasks * 25) / 600) * 100));
        points.push({
          label,
          dateKey: monthPrefix,
          completedTasks: mTasks,
          plannedMinutes: planned,
          actualMinutes: actual,
          focusMinutes: mFocus,
          scorePct: score,
        });
      }
    }

    const totalActualMins = points.reduce((acc, p) => acc + p.actualMinutes, 0);
    const activePoints = points.filter((p) => p.actualMinutes > 0 || p.completedTasks > 0);
    const avgDailyHours =
      points.length > 0 ? Number((totalActualMins / 60 / points.length).toFixed(1)) : 0;

    const bestDay =
      activePoints.length > 0
        ? [...activePoints].sort(
            (a, b) =>
              b.actualMinutes + b.completedTasks * 20 - (a.actualMinutes + a.completedTasks * 20)
          )[0]
        : null;

    const lowDays =
      activePoints.length > 0
        ? points.filter((p) => p.scorePct > 0 && p.scorePct < 35).slice(0, 3)
        : [];

    const currentPeriodScorePct =
      points.length > 0
        ? Math.round(points.reduce((acc, p) => acc + p.scorePct, 0) / points.length)
        : 0;

    const prevCutoffStart = isoDaysAgo(period === 'week' ? 14 : period === 'month' ? 60 : 2);
    const prevCutoffEnd = isoDaysAgo(period === 'week' ? 7 : period === 'month' ? 30 : 1);
    const prevFocus = focusSessions
      .filter((s) => s.date >= prevCutoffStart && s.date < prevCutoffEnd)
      .reduce((a, s) => a + s.actualMinutes, 0);
    const prevTasks = activities.filter(
      (a) => a.date >= prevCutoffStart && a.date < prevCutoffEnd && a.kind === 'task_completed'
    ).length;
    const prevPeriodScorePct = Math.min(100, Math.round(((prevFocus + prevTasks * 20) / 300) * 100));

    const completedTotal = records.filter(
      (r) => r.type === RecordType.TASK && r.status === RecordStatus.COMPLETED
    ).length;
    if (currentPeriodScorePct === 0 && completedTotal > 0 && points.length > 0) {
      const last = points[points.length - 1];
      last.completedTasks = Math.max(last.completedTasks, completedTotal);
      last.scorePct = Math.min(100, completedTotal * 25);
    }

    return {
      points,
      prevPeriodScorePct,
      currentPeriodScorePct,
      avgDailyHours,
      bestDay,
      lowDays,
    };
  }

  public computeTimeDistribution(
    schedules: ScheduleItem[],
    focusSessions: FocusSession[],
    records: LifeRecord[] = []
  ): TimeSlice[] {
    const map: Record<string, number> = {
      work: 0,
      study: 0,
      fitness: 0,
      personal: 0,
      finance: 0,
    };

    for (const f of focusSessions) {
      if (f.category === 'study' || f.category === 'reading') map.study += f.actualMinutes;
      else if (f.category === 'fitness') map.fitness += f.actualMinutes;
      else map.work += f.actualMinutes;
    }

    for (const s of schedules) {
      if (s.status === ScheduleStatus.CANCELLED) continue;
      const mins = durationMinutes(s.startTime, s.endTime);
      if (s.category === ScheduleCategory.LEARNING) map.study += mins;
      else if (s.category === ScheduleCategory.HEALTH) map.fitness += mins;
      else if (s.category === ScheduleCategory.FINANCE) map.finance += mins;
      else if (s.category === ScheduleCategory.PERSONAL) map.personal += mins;
      else map.work += mins;
    }

    for (const r of records) {
      if (r.status === RecordStatus.ARCHIVED) continue;
      const val = Number(r.numericValue) || 0;
      if (r.type === RecordType.EDUCATION || r.type === RecordType.READING || r.type === RecordType.SKILLS) {
        map.study += val > 0 ? Math.min(240, Math.round(val)) : 15;
      } else if (r.type === RecordType.FITNESS || r.type === RecordType.HEALTH) {
        map.fitness += val > 0 ? Math.min(240, Math.round(val)) : 15;
      } else if (r.type === RecordType.PROJECTS || r.type === RecordType.FOLLOW_UPS) {
        map.work += 15;
      } else if (r.type === RecordType.EXPENSE || r.type === RecordType.INCOME || r.type === RecordType.SHOPPING) {
        map.finance += 10;
      } else if (r.type === RecordType.GRATITUDE || r.type === RecordType.TRAVEL || r.type === RecordType.IDEAS) {
        map.personal += 10;
      }
    }

    const total = Object.values(map).reduce((a, b) => a + b, 0);
    const defs = [
      { key: 'work', labelAr: 'العمل والمشاريع', labelEn: 'Work & Projects', colorVar: 'var(--zero-accent)' },
      { key: 'study', labelAr: 'التعليم والقراءة', labelEn: 'Education & Reading', colorVar: 'var(--zero-accent-2)' },
      { key: 'fitness', labelAr: 'اللياقة والصحة', labelEn: 'Fitness & Health', colorVar: 'var(--zero-accent-3)' },
      { key: 'personal', labelAr: 'الحياة الشخصية', labelEn: 'Personal & Ideas', colorVar: 'var(--zero-accent-4)' },
      { key: 'finance', labelAr: 'المالية والتسوق', labelEn: 'Finance & Shopping', colorVar: 'var(--zero-accent-5)' },
    ];

    return defs.map((d) => ({
      ...d,
      minutes: map[d.key] || 0,
      pct: total > 0 ? Math.round(((map[d.key] || 0) / total) * 100) : 0,
    }));
  }

  public generateSmartReport(
    records: LifeRecord[],
    schedules: ScheduleItem[],
    focusSessions: FocusSession[],
    goals: GoalItem[],
    activities: ActivityEntry[]
  ): SmartRecommendationReport {
    const today = new Date().toISOString().slice(0, 10);
    const weekAgo = isoDaysAgo(7);
    const metaMap = activitySystem.getAllTaskMeta();
    const metrics = this.computeDashboardMetrics(records, schedules, focusSessions, goals, activities);

    const activeRecords = records.filter((r) => r.status !== RecordStatus.ARCHIVED);
    const dataSignalsCount =
      activeRecords.length + schedules.length + focusSessions.length + goals.length + activities.length;

    const tasksDoneToday = activities.filter(
      (a) => a.date === today && a.kind === 'task_completed'
    ).length;
    const tasksDoneWeek = activities.filter(
      (a) => a.date >= weekAgo && a.kind === 'task_completed'
    ).length;
    const focusMinutesWeek = focusSessions
      .filter((s) => s.date >= weekAgo)
      .reduce((acc, s) => acc + s.actualMinutes, 0);
    const educationMinutesWeek = focusSessions
      .filter((s) => s.date >= weekAgo && (s.category === 'study' || s.category === 'reading'))
      .reduce((acc, s) => acc + s.actualMinutes, 0);
    const fitnessMinutesWeek = focusSessions
      .filter((s) => s.date >= weekAgo && s.category === 'fitness')
      .reduce((acc, s) => acc + s.actualMinutes, 0);

    const activeGoalsList = goals.filter((g) => g.status === 'active');
    const avgGoalProgressPct =
      activeGoalsList.length > 0
        ? Math.round(
            activeGoalsList.reduce(
              (acc, g) => acc + Math.min(100, (g.currentValue / Math.max(1, g.targetValue)) * 100),
              0
            ) / activeGoalsList.length
          )
        : 0;

    // Peak hour analysis only when at least 2 timestamped completions/focus sessions exist
    const hourBuckets = new Array<number>(24).fill(0);
    let timedEvents = 0;
    for (const s of focusSessions) {
      const h = new Date(s.startedAtIso).getHours();
      if (!Number.isNaN(h)) {
        hourBuckets[h] += s.actualMinutes;
        timedEvents++;
      }
    }
    for (const a of activities) {
      if (a.kind === 'task_completed') {
        const h = new Date(a.timestampIso).getHours();
        if (!Number.isNaN(h)) {
          hourBuckets[h] += 15;
          timedEvents++;
        }
      }
    }
    const maxHourScore = Math.max(...hourBuckets);
    const peakHourLabel =
      timedEvents >= 2 && maxHourScore > 0
        ? `${String(hourBuckets.indexOf(maxHourScore)).padStart(2, '0')}:00`
        : null;

    // Best day of the last 7 days
    const weekSeries = this.computeSeries('week', records, schedules, focusSessions, activities, true);
    const bestPoint = weekSeries.bestDay;
    let bestDayLabelAr: string | null = null;
    let bestDayLabelEn: string | null = null;
    if (bestPoint && (bestPoint.actualMinutes > 0 || bestPoint.completedTasks > 0)) {
      const dObj = new Date(`${bestPoint.dateKey}T00:00:00`);
      bestDayLabelAr = dObj.toLocaleDateString('ar', { weekday: 'long' });
      bestDayLabelEn = dObj.toLocaleDateString('en', { weekday: 'long' });
    }

    const dailySummary = {
      ar:
        metrics.totalTasksCount === 0 && metrics.totalActivityMinutesToday === 0
          ? 'لا توجد مهام أو جلسات مسجلة لليوم حتى الآن.'
          : `أنجزت ${metrics.completedTasksCount} من أصل ${metrics.totalTasksCount} مهمة (${metrics.completionRatePct}%)، مع ${metrics.focusMinutesToday} دقيقة تركيز و${metrics.totalActivityMinutesToday} دقيقة نشاط كلي اليوم.`,
      en:
        metrics.totalTasksCount === 0 && metrics.totalActivityMinutesToday === 0
          ? 'No tasks or activity sessions logged for today yet.'
          : `Completed ${metrics.completedTasksCount} of ${metrics.totalTasksCount} tasks (${metrics.completionRatePct}%), with ${metrics.focusMinutesToday} focus min and ${metrics.totalActivityMinutesToday} total active min today.`,
      tasksDoneToday,
      totalTasks: metrics.totalTasksCount,
      focusMinutesToday: metrics.focusMinutesToday,
      activityMinutesToday: metrics.totalActivityMinutesToday,
      overdueCount: metrics.overdueTasksCount,
    };

    const weeklyReport = {
      ar:
        dataSignalsCount < 2
          ? 'أضف المزيد من المهام أو الجلسات لعرض تقرير أسبوعي دقيق.'
          : `خلال 7 أيام: أُنجزت ${tasksDoneWeek} مهمة، وسُجلت ${focusMinutesWeek} دقيقة تركيز (${educationMinutesWeek} د تعليم، ${fitnessMinutesWeek} د لياقة) مع متوسط تقدم ${avgGoalProgressPct}% للأهداف.`,
      en:
        dataSignalsCount < 2
          ? 'Log a few tasks or focus sessions to unlock a detailed weekly report.'
          : `7-day totals: ${tasksDoneWeek} tasks completed, ${focusMinutesWeek} focus min (${educationMinutesWeek}m study, ${fitnessMinutesWeek}m fitness), avg goal progress ${avgGoalProgressPct}%.`,
      tasksDoneWeek,
      focusMinutesWeek,
      educationMinutesWeek,
      fitnessMinutesWeek,
      activeGoals: activeGoalsList.length,
      avgGoalProgressPct,
      peakHourLabel,
      bestDayLabelAr,
      bestDayLabelEn,
    };

    // Guard against generating misleading insights on sparse/empty data
    if (dataSignalsCount < 2) {
      return {
        insufficientData: true,
        dataSignalsCount,
        dailySummary,
        weeklyReport,
        recommendations: [],
        generatedAtIso: new Date().toISOString(),
      };
    }

    const recommendations: SmartInsight[] = [];

    const pendingTasks = activeRecords.filter(
      (r) => r.type === RecordType.TASK && r.status !== RecordStatus.COMPLETED
    );
    const overdueTasks = pendingTasks.filter((t) => {
      const m = metaMap.get(t.id);
      return Boolean(m?.dueDate && m.dueDate < today);
    });
    const urgentPending = pendingTasks.filter(
      (t) => t.priority === RecordPriority.HIGH || t.priority === RecordPriority.CRITICAL
    );

    if (overdueTasks.length > 0) {
      recommendations.push({
        id: 'ins-overdue',
        type: 'warning',
        priority: 'high',
        titleAr: 'مهام متأخرة تحتاج إجراءً',
        titleEn: 'Overdue Tasks Need Attention',
        bodyAr: `لديك ${overdueTasks.length} مهمة تجاوزت موعدها (${overdueTasks[0].title}). راجعها أو أعد جدولتها يدويًا.`,
        bodyEn: `${overdueTasks.length} task(s) past due date (${overdueTasks[0].title}). Review and reschedule manually.`,
        actionRoute: 'tasks',
        source: 'local',
      });
    } else if (pendingTasks.length >= 4 || urgentPending.length >= 2) {
      recommendations.push({
        id: 'ins-backlog',
        type: 'suggestion',
        priority: 'medium',
        titleAr: 'ترتيب أولويات المهام المعلقة',
        titleEn: 'Prioritize Pending Queue',
        bodyAr: `توجد ${pendingTasks.length} مهام غير مكتملة (${urgentPending.length} بأولوية عالية). ابدأ بأهم مهمة في جلسة تركيز 25 دقيقة.`,
        bodyEn: `${pendingTasks.length} incomplete tasks (${urgentPending.length} high/critical priority). Start the top item in a 25m focus block.`,
        actionRoute: 'focus',
        source: 'local',
      });
    }

    // Focus & Study time analysis
    if (pendingTasks.length > 0 && metrics.focusMinutesToday === 0 && focusSessions.length > 0) {
      recommendations.push({
        id: 'ins-focus-gap',
        type: 'suggestion',
        priority: 'medium',
        titleAr: 'لم تبدأ جلسة تركيز اليوم بعد',
        titleEn: 'No Focus Session Logged Today',
        bodyAr: `معدلك الأسبوعي للتركيز ${Math.round(focusMinutesWeek / 7)} دقيقة يوميًا. ابدأ جلسة قصيرة الآن للحفاظ على الزخم.`,
        bodyEn: `Your 7-day average is ${Math.round(focusMinutesWeek / 7)} min/day. Start a short focus sprint now to keep momentum.`,
        actionRoute: 'focus',
        source: 'local',
      });
    } else if (metrics.studyMinutesToday === 0 && activeRecords.some((r) => r.type === RecordType.EDUCATION || r.type === RecordType.READING || r.type === RecordType.SKILLS)) {
      recommendations.push({
        id: 'ins-study-nudge',
        type: 'suggestion',
        priority: 'low',
        titleAr: 'تخصيص وقت للتعلم والقراءة',
        titleEn: 'Schedule Learning & Reading',
        bodyAr: 'لديك سجلات في التعليم أو القراءة أو المهارات ولم تُسجل دقائق تعلم اليوم بعد. خصص 20 دقيقة للتطور المستمر.',
        bodyEn: 'You track Education/Reading/Skills items but logged 0 study minutes today. Consider a 20m learning block.',
        actionRoute: 'focus',
        source: 'local',
      });
    }

    // Goals progress check
    const stalledGoals = activeGoalsList.filter(
      (g) => g.currentValue === 0 || g.endDate < today
    );
    if (stalledGoals.length > 0) {
      recommendations.push({
        id: 'ins-goals-check',
        type: 'warning',
        priority: 'high',
        titleAr: 'أهداف بحاجة لتحديث التقدم',
        titleEn: 'Goals Awaiting Progress Check',
        bodyAr: `${stalledGoals.length} هدف نشط لم يُحدّث تقدمه أو اقترب موعده (${stalledGoals[0].title}).`,
        bodyEn: `${stalledGoals.length} active goal(s) need an update or deadline review (${stalledGoals[0].title}).`,
        actionRoute: 'goals',
        source: 'local',
      });
    }

    // Real productivity pattern detection
    if (peakHourLabel) {
      recommendations.push({
        id: 'ins-pattern-peak',
        type: 'pattern',
        priority: 'low',
        titleAr: 'نمط ذروة الإنتاجية الفعلي',
        titleEn: 'Verified Peak Productivity Hour',
        bodyAr: `تشير جلساتك وإنجازاتك الفعلية إلى أن ذروة نشاطك حول ${peakHourLabel}${bestDayLabelAr ? `، وأفضل أيام أسبوعك كان ${bestDayLabelAr}` : ''}.`,
        bodyEn: `Your logged sessions peak around ${peakHourLabel}${bestDayLabelEn ? `, with ${bestDayLabelEn} as your strongest day` : ''}.`,
        actionRoute: 'schedule',
        source: 'local',
      });
    }

    // Schedule balance check
    const todayEvents = schedules.filter(
      (s) => s.date === today && s.status !== ScheduleStatus.CANCELLED
    );
    const totalPlannedMins = todayEvents.reduce(
      (sum, s) => sum + durationMinutes(s.startTime, s.endTime),
      0
    );
    if (totalPlannedMins > 8 * 60) {
      recommendations.push({
        id: 'ins-schedule-load',
        type: 'warning',
        priority: 'medium',
        titleAr: 'تنبيه ضغط الجدول اليومي',
        titleEn: 'Heavy Daily Schedule Load',
        bodyAr: `جدول اليوم مزدحم (${(totalPlannedMins / 60).toFixed(1)} ساعات). يُنصح بإبقاء فواصل للراحة دون تعديل تلقائي على مواعيدك.`,
        bodyEn: `Today has ${(totalPlannedMins / 60).toFixed(1)} scheduled hours. Consider leaving buffer space.`,
        actionRoute: 'schedule',
        source: 'local',
      });
    }

    // Follow-ups / Reminders / Appointments awareness
    const pendingFollowUps = activeRecords.filter(
      (r) =>
        (r.type === RecordType.FOLLOW_UPS || r.type === RecordType.REMINDERS || r.type === RecordType.APPOINTMENTS) &&
        r.status !== RecordStatus.COMPLETED
    );
    if (pendingFollowUps.length > 0) {
      recommendations.push({
        id: 'ins-followups',
        type: 'suggestion',
        priority: 'low',
        titleAr: 'متابعات وتذكيرات مفتوحة',
        titleEn: 'Open Follow-ups & Reminders',
        bodyAr: `لديك ${pendingFollowUps.length} عنصر في المتابعات أو التذكيرات أو المواعيد بانتظار الإغلاق.`,
        bodyEn: `You have ${pendingFollowUps.length} open item(s) across Follow-ups, Reminders, or Appointments.`,
        actionRoute: 'modules',
        source: 'local',
      });
    }

    return {
      insufficientData: false,
      dataSignalsCount,
      dailySummary,
      weeklyReport,
      recommendations,
      generatedAtIso: new Date().toISOString(),
    };
  }
}

export const analyticsEngine = new AnalyticsEngine();
