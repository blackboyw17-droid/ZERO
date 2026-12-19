import React, { useMemo, useState } from 'react';
import {
  CalendarPlus,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  CalendarDays,
  History,
  X,
} from 'lucide-react';
import { scheduleEngine } from '../core/scheduleEngine';
import { dataProcessing } from '../core/dataProcessing';
import { notificationSystem } from '../core/notificationSystem';
import { languageSystem } from '../core/languageSystem';
import {
  NotificationChannel,
  NotificationSeverity,
  RecurrenceRule,
  ScheduleCategory,
  ScheduleStatus,
  type ScheduleItem,
} from '../types/zero';

interface ScheduleViewProps {
  ownerId: string;
  schedules: ScheduleItem[];
  onSyncSchedule: (id: string, op: 'upsert' | 'delete') => void;
  openCreateInitially?: boolean;
  onConsumedCreateTrigger?: () => void;
}

export const ScheduleView: React.FC<ScheduleViewProps> = ({
  ownerId,
  schedules,
  onSyncSchedule,
  openCreateInitially,
  onConsumedCreateTrigger,
}) => {
  const isAr = languageSystem.isRTL();
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [viewMode, setViewMode] = useState<'day' | 'week' | 'month'>('day');
  const [showCreateModal, setShowCreateModal] = useState(Boolean(openCreateInitially));
  const [showHistory, setShowHistory] = useState(false);

  // Create form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ScheduleCategory>(ScheduleCategory.WORK);
  const [date, setDate] = useState(selectedDate);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [recurrence, setRecurrence] = useState<RecurrenceRule>(RecurrenceRule.NONE);
  const [reminderMinutes, setReminderMinutes] = useState(15);
  const [notes, setNotes] = useState('');
  const [moveTargetId, setMoveTargetId] = useState<string | null>(null);
  const [moveTargetDate, setMoveTargetDate] = useState(selectedDate);

  React.useEffect(() => {
    if (openCreateInitially) {
      setShowCreateModal(true);
      onConsumedCreateTrigger?.();
    }
  }, [openCreateInitially, onConsumedCreateTrigger]);

  const liveConflicts = useMemo(
    () => scheduleEngine.detectConflicts(date, startTime, endTime),
    [date, startTime, endTime, schedules]
  );

  const dayEvents = useMemo(
    () => scheduleEngine.getEventsForDate(selectedDate),
    [selectedDate, schedules]
  );

  const weekDates = useMemo(() => {
    const base = new Date(`${selectedDate}T00:00:00`);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(base);
      d.setDate(base.getDate() - base.getDay() + i);
      return d.toISOString().slice(0, 10);
    });
  }, [selectedDate]);

  const monthDates = useMemo(() => {
    const [yr, mo] = selectedDate.split('-').map(Number);
    const daysInMonth = new Date(yr, mo, 0).getDate();
    return Array.from({ length: daysInMonth }, (_, i) => {
      const day = String(i + 1).padStart(2, '0');
      return `${yr}-${String(mo).padStart(2, '0')}-${day}`;
    });
  }, [selectedDate]);

  const summary = useMemo(
    () => dataProcessing.computeSummary([], schedules, selectedDate),
    [schedules, selectedDate]
  );

  const history = scheduleEngine.getHistory();

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const res = scheduleEngine.createEvent({
      title,
      category,
      date,
      startTime,
      endTime,
      recurrence,
      reminderMinutes,
      notes,
      ownerId,
    });
    if (!res.ok || !res.item) return;

    onSyncSchedule(res.item.id, 'upsert');
    if (reminderMinutes > 0) {
      notificationSystem.dispatch({
        sourceModule: 'schedule',
        title: `${isAr ? 'تذكير موعد:' : 'Upcoming Event:'} ${res.item.title}`,
        body: `${res.item.date} · ${res.item.startTime}–${res.item.endTime}`,
        severity: NotificationSeverity.REMINDER,
        channel: NotificationChannel.LOCAL,
        eventKey: `sch_${res.item.id}_${res.item.date}`,
        scheduledFor: `${res.item.date}T${res.item.startTime}:00`,
        ownerId,
      });
    }
    setTitle('');
    setNotes('');
    setSelectedDate(date);
    setShowCreateModal(false);
  };

  const handleComplete = (id: string) => {
    const updated = scheduleEngine.updateStatus(id, ScheduleStatus.COMPLETED);
    if (updated) onSyncSchedule(id, 'upsert');
  };

  const handleDelete = (id: string) => {
    if (scheduleEngine.deleteEvent(id)) {
      onSyncSchedule(id, 'delete');
    }
  };

  const handleMoveConfirm = (id: string) => {
    const updated = scheduleEngine.moveEventToDate(id, moveTargetDate);
    if (updated) onSyncSchedule(id, 'upsert');
    setMoveTargetId(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {languageSystem.t('nav_schedule')}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {selectedDate} · {languageSystem.t('scheduled_hours')}: {summary.scheduledHoursToday}h ·{' '}
            {languageSystem.t('available_hours')}: {summary.availableHoursToday}h
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setShowHistory((v) => !v)}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
          >
            <History className="w-4 h-4" />
            <span>{isAr ? 'سجل التعديلات' : 'History'}</span>
          </button>
          <button
            onClick={() => {
              setDate(selectedDate);
              setShowCreateModal(true);
            }}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white whitespace-nowrap"
            style={{ backgroundColor: 'var(--zero-accent)' }}
          >
            <CalendarPlus className="w-4 h-4" />
            <span>{languageSystem.t('add_schedule')}</span>
          </button>
        </div>
      </div>

      {/* View Switcher & Date Picker */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          {(['day', 'week', 'month'] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                viewMode === mode
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {languageSystem.t(`view_${mode}`)}
            </button>
          ))}
        </div>

        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="px-3 py-2 rounded-xl text-xs font-mono-tabular border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
        />
      </div>

      {/* Horizontal Week Strip */}
      {viewMode !== 'month' && (
        <div className="grid grid-cols-7 gap-2">
          {weekDates.map((d) => {
            const count = scheduleEngine.getEventsForDate(d).length;
            const active = d === selectedDate;
            return (
              <button
                key={d}
                onClick={() => setSelectedDate(d)}
                className={`py-2.5 px-1 rounded-xl text-center transition-colors border ${
                  active
                    ? 'text-white border-transparent'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
                style={active ? { backgroundColor: 'var(--zero-accent)' } : undefined}
              >
                <div className="text-[11px] opacity-80 font-mono-tabular">{d.slice(5)}</div>
                <div className="text-xs font-semibold tabular-nums mt-0.5">
                  {count > 0 ? `${count}` : '—'}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Month Overview Grid */}
      {viewMode === 'month' && (
        <div className="grid grid-cols-7 gap-1.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3">
          {monthDates.map((d) => {
            const count = scheduleEngine.getEventsForDate(d).length;
            const active = d === selectedDate;
            return (
              <button
                key={d}
                onClick={() => {
                  setSelectedDate(d);
                  setViewMode('day');
                }}
                className={`p-2 rounded-xl text-center text-xs font-mono-tabular transition-colors ${
                  active
                    ? 'text-white'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
                style={active ? { backgroundColor: 'var(--zero-accent)' } : undefined}
              >
                <div>{d.slice(8)}</div>
                {count > 0 && <div className="text-[10px] opacity-75">{count}</div>}
              </button>
            );
          })}
        </div>
      )}

      {/* Day Events List */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
        {dayEvents.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            {languageSystem.t('empty_schedule')}
          </div>
        ) : (
          dayEvents.map((ev) => {
            const conflicts = scheduleEngine.detectConflicts(selectedDate, ev.startTime, ev.endTime, ev.id);
            const done = ev.status === ScheduleStatus.COMPLETED;
            return (
              <div key={ev.id} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tabular text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {ev.startTime}–{ev.endTime}
                      </span>
                      <h3
                        className={`text-sm font-semibold ${
                          done ? 'line-through text-slate-400' : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {ev.title}
                      </h3>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {ev.category} · {ev.recurrence} · {ev.status}
                    </p>
                    {ev.notes && (
                      <p className="text-xs text-slate-600 dark:text-slate-300">{ev.notes}</p>
                    )}
                    {conflicts.length > 0 && (
                      <p className="inline-flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-400">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>{languageSystem.t('conflict_detected')}</span>
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {!done && (
                      <button
                        onClick={() => handleComplete(ev.id)}
                        title={isAr ? 'إتمام' : 'Complete'}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setMoveTargetId(ev.id);
                        setMoveTargetDate(ev.date);
                      }}
                      title={isAr ? 'نقل ليوم آخر' : 'Move day'}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <CalendarDays className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(ev.id)}
                      title={languageSystem.t('delete')}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {moveTargetId === ev.id && (
                  <div className="flex items-center gap-2 pt-2">
                    <input
                      type="date"
                      value={moveTargetDate}
                      onChange={(e) => setMoveTargetDate(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <button
                      onClick={() => handleMoveConfirm(ev.id)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium text-white"
                      style={{ backgroundColor: 'var(--zero-accent)' }}
                    >
                      {languageSystem.t('confirm')}
                    </button>
                    <button
                      onClick={() => setMoveTargetId(null)}
                      className="px-3 py-1.5 rounded-lg text-xs text-slate-500"
                    >
                      {languageSystem.t('cancel')}
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Modification History */}
      {showHistory && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-2">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {isAr ? 'سجل تعديلات الجدول' : 'Schedule Modification History'}
          </h3>
          {history.length === 0 ? (
            <p className="text-xs text-slate-500">{isAr ? 'لا توجد تعديلات مسجلة بعد.' : 'No modifications logged yet.'}</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-56 overflow-y-auto">
              {history.slice(0, 15).map((h) => (
                <div key={h.id} className="py-2 flex items-center justify-between gap-3 text-xs">
                  <span className="text-slate-700 dark:text-slate-300 truncate">
                    {h.title} · {h.action} ({h.detail})
                  </span>
                  <span className="font-mono-tabular text-slate-400 shrink-0">
                    {h.timestamp.slice(0, 16).replace('T', ' ')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Create Event Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowCreateModal(false)}
        >
          <form
            onSubmit={handleCreate}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {languageSystem.t('add_schedule')}
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {liveConflicts.length > 0 && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 text-xs">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  {languageSystem.t('conflict_detected')}: {liveConflicts.map((c) => c.title).join(', ')}
                </span>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {isAr ? 'عنوان النشاط' : 'Activity Title'}
              </label>
              <input
                required
                maxLength={200}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {isAr ? 'التاريخ' : 'Date'}
                </label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {isAr ? 'التصنيف' : 'Category'}
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ScheduleCategory)}
                  className="w-full px-3 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {Object.values(ScheduleCategory).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {isAr ? 'من' : 'Start Time'}
                </label>
                <input
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {isAr ? 'إلى' : 'End Time'}
                </label>
                <input
                  type="time"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-tabular"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {isAr ? 'التكرار' : 'Recurrence'}
                </label>
                <select
                  value={recurrence}
                  onChange={(e) => setRecurrence(e.target.value as RecurrenceRule)}
                  className="w-full px-3 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {Object.values(RecurrenceRule).map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {isAr ? 'تذكير (دقائق)' : 'Reminder (min)'}
                </label>
                <input
                  type="number"
                  min={0}
                  max={1440}
                  value={reminderMinutes}
                  onChange={(e) => setReminderMinutes(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-tabular"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {isAr ? 'ملاحظات' : 'Notes'}
              </label>
              <input
                maxLength={1000}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 rounded-xl text-sm text-slate-600 dark:text-slate-300"
              >
                {languageSystem.t('cancel')}
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl text-sm font-medium text-white"
                style={{ backgroundColor: 'var(--zero-accent)' }}
              >
                {languageSystem.t('save')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
