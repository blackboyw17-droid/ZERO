import { errorHandling } from './errorHandling';
import {
  RecordStatus,
  RecordType,
  ScheduleStatus,
  type LifeRecord,
  type ScheduleItem,
} from '../types/zero';

export interface LifeAnalyticsSummary {
  totalRecords: number;
  completedTasks: number;
  totalTasks: number;
  completionRatePct: number;
  activeHabits: number;
  totalExpenses: number;
  totalIncome: number;
  notesCount: number;
  scheduledHoursToday: number;
  availableHoursToday: number;
  categoryBreakdown: { category: string; count: number }[];
}

class DataProcessingEngine {
  public computeSummary(
    records: LifeRecord[],
    schedules: ScheduleItem[],
    targetDate: string
  ): LifeAnalyticsSummary {
    try {
      const tasks = records.filter((r) => r.type === RecordType.TASK && r.status !== RecordStatus.ARCHIVED);
      const completedTasks = tasks.filter((r) => r.status === RecordStatus.COMPLETED).length;
      const completionRatePct = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

      const activeHabits = records.filter(
        (r) => r.type === RecordType.HABIT && r.status !== RecordStatus.ARCHIVED
      ).length;

      const totalExpenses = records
        .filter((r) => r.type === RecordType.EXPENSE && r.status !== RecordStatus.ARCHIVED)
        .reduce((acc, item) => acc + (Number(item.numericValue) || 0), 0);

      const totalIncome = records
        .filter((r) => r.type === RecordType.INCOME && r.status !== RecordStatus.ARCHIVED)
        .reduce((acc, item) => acc + (Number(item.numericValue) || 0), 0);

      const notesCount = records.filter((r) => r.type === RecordType.NOTE).length;

      const daySchedules = schedules.filter(
        (s) => s.date === targetDate && s.status !== ScheduleStatus.CANCELLED
      );
      let occupiedMinutes = 0;
      for (const s of daySchedules) {
        const start = this.toMinutes(s.startTime);
        const end = this.toMinutes(s.endTime);
        if (end > start) occupiedMinutes += end - start;
      }

      const awakeMinutes = 16 * 60;
      const scheduledHoursToday = Number((occupiedMinutes / 60).toFixed(1));
      const availableHoursToday = Number(Math.max(0, (awakeMinutes - occupiedMinutes) / 60).toFixed(1));

      const catMap = new Map<string, number>();
      for (const rec of records) {
        catMap.set(rec.type, (catMap.get(rec.type) || 0) + 1);
      }

      return {
        totalRecords: records.length,
        completedTasks,
        totalTasks: tasks.length,
        completionRatePct,
        activeHabits,
        totalExpenses: Number(totalExpenses.toFixed(2)),
        totalIncome: Number(totalIncome.toFixed(2)),
        notesCount,
        scheduledHoursToday,
        availableHoursToday,
        categoryBreakdown: Array.from(catMap.entries()).map(([category, count]) => ({
          category,
          count,
        })),
      };
    } catch (err) {
      errorHandling.report({
        type: 'runtime',
        severity: 'low',
        source: 'DataProcessing',
        rawError: err,
        userMessageAr: 'تعذر حساب بعض الإحصائيات مع الحفاظ على جميع بياناتك.',
        userMessageEn: 'Could not compute analytics summary; original data preserved.',
      });
      return {
        totalRecords: records.length,
        completedTasks: 0,
        totalTasks: 0,
        completionRatePct: 0,
        activeHabits: 0,
        totalExpenses: 0,
        totalIncome: 0,
        notesCount: 0,
        scheduledHoursToday: 0,
        availableHoursToday: 16,
        categoryBreakdown: [],
      };
    }
  }

  public sortRecords(records: LifeRecord[], by: 'newest' | 'priority' | 'title'): LifeRecord[] {
    const copy = [...records];
    const priorityRank: Record<string, number> = {
      critical: 4,
      high: 3,
      medium: 2,
      low: 1,
    };
    if (by === 'priority') {
      return copy.sort((a, b) => (priorityRank[b.priority] || 0) - (priorityRank[a.priority] || 0));
    }
    if (by === 'title') {
      return copy.sort((a, b) => a.title.localeCompare(b.title));
    }
    return copy.sort((a, b) => (b.localUpdatedAtMs || 0) - (a.localUpdatedAtMs || 0));
  }

  private toMinutes(hhmm: string): number {
    const [h, m] = hhmm.split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  }
}

export const dataProcessing = new DataProcessingEngine();
