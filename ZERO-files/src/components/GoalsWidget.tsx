import React, { useMemo, useState } from 'react';
import { Plus, Pause, Play, Trash2, Edit3, CheckCircle2, History } from 'lucide-react';
import { goalsSystem } from '../core/goalsSystem';
import { languageSystem } from '../core/languageSystem';
import type { GoalCadence, GoalItem, GoalStatus, LifeRecord } from '../types/zero';

interface GoalsWidgetProps {
  goals: GoalItem[];
  records: LifeRecord[];
  openCreateInitially?: boolean;
  onConsumedCreate?: () => void;
}

export const GoalsWidget: React.FC<GoalsWidgetProps> = ({
  goals,
  records,
  openCreateInitially = false,
  onConsumedCreate,
}) => {
  const isAr = languageSystem.isRTL();
  const today = new Date().toISOString().slice(0, 10);

  const [statusFilter, setStatusFilter] = useState<'all' | GoalStatus>('all');
  const [cadenceFilter, setCadenceFilter] = useState<'all' | GoalCadence>('all');
  const [formOpen, setFormOpen] = useState(openCreateInitially);
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [historyGoalId, setHistoryGoalId] = useState<string | null>(null);

  // Form fields
  const [title, setTitle] = useState('');
  const [cadence, setCadence] = useState<GoalCadence>('weekly');
  const [category, setCategory] = useState<GoalItem['category']>('work');
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [targetValue, setTargetValue] = useState('10');
  const [unit, setUnit] = useState(isAr ? 'جلسة' : 'sessions');

  React.useEffect(() => {
    if (openCreateInitially) {
      setFormOpen(true);
      onConsumedCreate?.();
    }
  }, [openCreateInitially, onConsumedCreate]);

  const filteredGoals = useMemo(() => {
    return goals.filter((g) => {
      if (statusFilter !== 'all' && g.status !== statusFilter) return false;
      if (cadenceFilter !== 'all' && g.cadence !== cadenceFilter) return false;
      return true;
    });
  }, [goals, statusFilter, cadenceFilter]);

  const adherence = useMemo(() => goalsSystem.computeAdherenceAndSuggestions(isAr), [goals, isAr]);

  const openEdit = (g: GoalItem) => {
    setEditingGoalId(g.id);
    setTitle(g.title);
    setCadence(g.cadence);
    setCategory(g.category);
    setStartDate(g.startDate);
    setEndDate(g.endDate);
    setTargetValue(String(g.targetValue));
    setUnit(g.unit);
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (editingGoalId) {
      goalsSystem.updateGoal(editingGoalId, {
        title: title.trim(),
        cadence,
        category,
        startDate,
        endDate,
        targetValue: Math.max(1, Number(targetValue) || 1),
        unit,
      });
    } else {
      goalsSystem.createGoal({
        title,
        cadence,
        category,
        startDate,
        endDate,
        targetValue: Number(targetValue) || 10,
        unit,
      });
    }
    setEditingGoalId(null);
    setTitle('');
    setFormOpen(false);
  };

  const statusLabels: Record<'all' | GoalStatus, string> = {
    all: isAr ? 'الكل' : 'All',
    active: isAr ? 'نشطة' : 'Active',
    completed: isAr ? 'مكتملة' : 'Completed',
    overdue: isAr ? 'متأخرة' : 'Overdue',
    paused: isAr ? 'متوقفة' : 'Paused',
  };

  return (
    <section
      id="goals_widget"
      className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {languageSystem.t('goals_center')}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {isAr ? 'مؤشر الالتزام:' : 'Adherence:'} {adherence.adherencePct}% · {goals.length}{' '}
            {isAr ? 'أهداف مسجلة' : 'total goals'}
          </p>
        </div>

        <button
          onClick={() => {
            setEditingGoalId(null);
            setTitle('');
            setFormOpen((v) => !v);
          }}
          className="min-h-[38px] px-3.5 rounded-xl text-xs font-semibold text-white inline-flex items-center gap-1.5"
          style={{ background: 'var(--zero-gradient)' }}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{languageSystem.t('quick_add_goal')}</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {(['all', 'active', 'completed', 'overdue', 'paused'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
                statusFilter === st
                  ? 'text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
              style={statusFilter === st ? { backgroundColor: 'var(--zero-accent)' } : undefined}
            >
              {statusLabels[st]}
            </button>
          ))}
        </div>

        <select
          value={cadenceFilter}
          onChange={(e) => setCadenceFilter(e.target.value as 'all' | GoalCadence)}
          className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
        >
          <option value="all">{isAr ? 'كل الفترات' : 'All Cadences'}</option>
          <option value="daily">{isAr ? 'يومي' : 'Daily'}</option>
          <option value="weekly">{isAr ? 'أسبوعي' : 'Weekly'}</option>
          <option value="monthly">{isAr ? 'شهري' : 'Monthly'}</option>
          <option value="yearly">{isAr ? 'سنوي' : 'Yearly'}</option>
        </select>
      </div>

      {/* Goal Editor Form */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 p-4 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={isAr ? 'عنوان الهدف (مثال: إنهاء دورة البرمجة)' : 'Goal title'}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={cadence}
                onChange={(e) => setCadence(e.target.value as GoalCadence)}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              >
                <option value="daily">{isAr ? 'يومي' : 'Daily'}</option>
                <option value="weekly">{isAr ? 'أسبوعي' : 'Weekly'}</option>
                <option value="monthly">{isAr ? 'شهري' : 'Monthly'}</option>
                <option value="yearly">{isAr ? 'سنوي' : 'Yearly'}</option>
              </select>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as GoalItem['category'])}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              >
                <option value="work">{isAr ? 'عمل' : 'Work'}</option>
                <option value="study">{isAr ? 'تعلم' : 'Study'}</option>
                <option value="fitness">{isAr ? 'لياقة' : 'Fitness'}</option>
                <option value="personal">{isAr ? 'شخصي' : 'Personal'}</option>
                <option value="finance">{isAr ? 'مالي' : 'Finance'}</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              />
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={1}
                value={targetValue}
                onChange={(e) => setTargetValue(e.target.value)}
                placeholder="10"
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs tabular-nums"
              />
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder={isAr ? 'الوحدة (ساعات/صفحات)' : 'Unit'}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--zero-accent)' }}
            >
              {languageSystem.t('save')}
            </button>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-700"
            >
              {languageSystem.t('cancel')}
            </button>
          </div>
        </form>
      )}

      {/* Goals List */}
      {filteredGoals.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
          {isAr
            ? 'لا توجد أهداف في هذا التصنيف. أنشئ هدفًا واربطه بمهامك وجلسات تركيزك.'
            : 'No goals match this filter. Create a goal and link tasks or focus sessions.'}
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredGoals.map((goal) => {
            const pct = goalsSystem.getProgressPct(goal);
            const linkedCount = goalsSystem.getLinkedTasksCount(goal.id, records);
            return (
              <div
                key={goal.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {goal.title}
                      </h3>
                      {goal.status === 'completed' && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                      {goal.cadence} · {goal.startDate} → {goal.endDate} · {linkedCount}{' '}
                      {isAr ? 'مهام مرتبطة' : 'linked tasks'}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => goalsSystem.logProgress(goal.id, 1, 'Quick increment')}
                      className="px-2.5 py-1 rounded-lg text-xs font-bold text-white"
                      style={{ backgroundColor: 'var(--zero-accent)' }}
                    >
                      +1
                    </button>
                    <button
                      onClick={() => goalsSystem.togglePause(goal.id)}
                      aria-label={goal.status === 'paused' ? 'Resume' : 'Pause'}
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                    >
                      {goal.status === 'paused' ? (
                        <Play className="w-3.5 h-3.5" />
                      ) : (
                        <Pause className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      onClick={() => openEdit(goal)}
                      aria-label={languageSystem.t('edit')}
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setHistoryGoalId(historyGoalId === goal.id ? null : goal.id)}
                      aria-label="History"
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                    >
                      <History className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => goalsSystem.deleteGoal(goal.id)}
                      aria-label={languageSystem.t('delete')}
                      className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs tabular-nums">
                    <span className="text-slate-600 dark:text-slate-300">
                      {goal.currentValue} / {goal.targetValue} {goal.unit}
                    </span>
                    <span className="font-bold">{pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${pct}%`,
                        background:
                          goal.status === 'overdue' ? '#EF4444' : 'var(--zero-gradient)',
                      }}
                    />
                  </div>
                </div>

                {historyGoalId === goal.id && (
                  <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 space-y-1 max-h-28 overflow-y-auto text-[11px]">
                    {goal.history.length === 0 ? (
                      <p className="text-slate-400">
                        {isAr ? 'لا يوجد سجل تقدم بعد.' : 'No progress history yet.'}
                      </p>
                    ) : (
                      goal.history.map((h) => (
                        <div key={h.id} className="flex justify-between text-slate-600 dark:text-slate-300">
                          <span>
                            {h.date} · +{h.delta}
                          </span>
                          <span className="tabular-nums">
                            {h.newValue} {goal.unit}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Progress Suggestions Footer */}
      <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800 px-3.5 py-2.5 text-xs text-slate-600 dark:text-slate-300">
        {adherence.suggestions[0]}
      </div>
    </section>
  );
};
