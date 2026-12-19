import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  CheckCircle2,
  Trash2,
  Edit3,
  ArrowRightLeft,
  Clock,
} from 'lucide-react';
import { scheduleEngine } from '../core/scheduleEngine';
import { activitySystem } from '../core/activitySystem';
import { languageSystem } from '../core/languageSystem';
import {
  RecurrenceRule,
  ScheduleCategory,
  ScheduleStatus,
  type ScheduleItem,
} from '../types/zero';

interface CalendarWidgetProps {
  ownerId: string;
  schedules: ScheduleItem[];
  onSyncSchedule: (id: string, op: 'upsert' | 'delete') => void;
}

const CATEGORY_COLORS: Record<ScheduleCategory, string> = {
  [ScheduleCategory.WORK]: '#2563EB',
  [ScheduleCategory.LEARNING]: '#0EA5E9',
  [ScheduleCategory.HEALTH]: '#10B981',
  [ScheduleCategory.PERSONAL]: '#8B5CF6',
  [ScheduleCategory.FINANCE]: '#D97706',
};

function addDaysIso(iso: string, delta: number): string {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + delta);
  return d.toISOString().slice(0, 10);
}

export const CalendarWidget: React.FC<CalendarWidgetProps> = ({
  ownerId,
  schedules,
  onSyncSchedule,
}) => {
  const isAr = languageSystem.isRTL();
  const today = new Date().toISOString().slice(0, 10);

  const [viewMode, setViewMode] = useState<'month' | 'week' | 'day'>('month');
  const [selectedDate, setSelectedDate] = useState(today);
  const [cursorMonth, setCursorMonth] = useState(() => today.slice(0, 7)); // YYYY-MM
  const [searchQuery, setSearchQuery] = useState('');

  // Quick inline add / edit form state
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ScheduleCategory>(ScheduleCategory.WORK);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [recurrence, setRecurrence] = useState<RecurrenceRule>(RecurrenceRule.NONE);
  const [reminderMinutes, setReminderMinutes] = useState(15);
  const [notes, setNotes] = useState('');
  const [movingId, setMovingId] = useState<string | null>(null);
  const [moveTargetDate, setMoveTargetDate] = useState(today);

  const monthDays = useMemo(() => {
    const [y, m] = cursorMonth.split('-').map(Number);
    const first = new Date(y, m - 1, 1);
    const totalDays = new Date(y, m, 0).getDate();
    const startOffset = first.getDay();
    const cells: (string | null)[] = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= totalDays; d++) {
      cells.push(`${cursorMonth}-${String(d).padStart(2, '0')}`);
    }
    return cells;
  }, [cursorMonth]);

  const weekDays = useMemo(() => {
    const base = new Date(`${selectedDate}T00:00:00`);
    const dayOfWeek = base.getDay();
    const list: string[] = [];
    for (let i = 0; i < 7; i++) {
      list.push(addDaysIso(selectedDate, i - dayOfWeek));
    }
    return list;
  }, [selectedDate]);

  const filteredDayEvents = useMemo(() => {
    const base = scheduleEngine.getEventsForDate(selectedDate);
    if (!searchQuery.trim()) return base;
    const q = searchQuery.toLowerCase();
    return base.filter((e) => e.title.toLowerCase().includes(q) || e.notes.toLowerCase().includes(q));
  }, [selectedDate, schedules, searchQuery]);

  const upcomingEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return schedules
      .filter((s) => s.date >= today && s.status === ScheduleStatus.SCHEDULED)
      .filter((s) => !q || s.title.toLowerCase().includes(q) || s.notes.toLowerCase().includes(q))
      .sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`))
      .slice(0, 5);
  }, [schedules, today, searchQuery]);

  const shiftMonth = (delta: number) => {
    const [y, m] = cursorMonth.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    setCursorMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };

  const openCreateForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory(ScheduleCategory.WORK);
    setStartTime('09:00');
    setEndTime('10:00');
    setRecurrence(RecurrenceRule.NONE);
    setReminderMinutes(15);
    setNotes('');
    setFormOpen(true);
  };

  const openEditForm = (item: ScheduleItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setCategory(item.category);
    setStartTime(item.startTime);
    setEndTime(item.endTime);
    setRecurrence(item.recurrence);
    setReminderMinutes(item.reminderMinutes);
    setNotes(item.notes);
    setSelectedDate(item.date);
    setFormOpen(true);
  };

  const handleSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (editingId) {
      const res = scheduleEngine.updateEvent(editingId, {
        title,
        category,
        date: selectedDate,
        startTime,
        endTime,
        recurrence,
        reminderMinutes,
        notes,
      });
      if (res.ok && res.item) {
        onSyncSchedule(res.item.id, 'upsert');
        setFormOpen(false);
      }
    } else {
      const res = scheduleEngine.createEvent({
        title,
        category,
        date: selectedDate,
        startTime,
        endTime,
        recurrence,
        reminderMinutes,
        notes,
        ownerId,
      });
      if (res.ok && res.item) {
        activitySystem.logActivity({
          kind: 'schedule_added',
          title: res.item.title,
          detail: `${res.item.date} · ${res.item.startTime}-${res.item.endTime}`,
        });
        onSyncSchedule(res.item.id, 'upsert');
        setFormOpen(false);
      }
    }
  };

  const monthLabel = useMemo(() => {
    const [y, m] = cursorMonth.split('-').map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString(isAr ? 'ar-SA' : 'en-US', {
      month: 'long',
      year: 'numeric',
    });
  }, [cursorMonth, isAr]);

  return (
    <section
      id="calendar_widget"
      className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4"
    >
      {/* Header + View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {languageSystem.t('calendar_center')}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {monthLabel}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            {(['month', 'week', 'day'] as const).map((vm) => (
              <button
                key={vm}
                onClick={() => setViewMode(vm)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  viewMode === vm
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {languageSystem.t(`view_${vm}`)}
              </button>
            ))}
          </div>

          <button
            onClick={openCreateForm}
            className="min-h-[38px] px-3 rounded-xl text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap"
            style={{ background: 'var(--zero-gradient)' }}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{languageSystem.t('add_schedule')}</span>
          </button>
        </div>
      </div>

      {/* Month Navigator & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => shiftMonth(isAr ? 1 : -1)}
            aria-label="Previous month"
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              setSelectedDate(today);
              setCursorMonth(today.slice(0, 7));
            }}
            className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            {isAr ? 'اليوم' : 'Today'}
          </button>
          <button
            onClick={() => shiftMonth(isAr ? -1 : 1)}
            aria-label="Next month"
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="relative flex-1 sm:max-w-xs">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isAr ? 'بحث في أحداث التقويم...' : 'Search calendar events...'}
            className="w-full ps-8 pe-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs"
          />
        </div>
      </div>

      {/* Month View */}
      {viewMode === 'month' && (
        <div className="grid grid-cols-7 gap-1 text-center">
          {(isAr
            ? ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س']
            : ['S', 'M', 'T', 'W', 'T', 'F', 'S']
          ).map((d, i) => (
            <div key={i} className="py-1 text-[11px] font-medium text-slate-400">
              {d}
            </div>
          ))}
          {monthDays.map((dateStr, idx) => {
            if (!dateStr) return <div key={`empty-${idx}`} className="h-11" />;
            const dayEvents = scheduleEngine.getEventsForDate(dateStr);
            const isSelected = dateStr === selectedDate;
            const isToday = dateStr === today;
            return (
              <button
                key={dateStr}
                onClick={() => setSelectedDate(dateStr)}
                className={`h-11 rounded-xl flex flex-col items-center justify-center gap-0.5 text-xs transition-colors ${
                  isSelected
                    ? 'text-white font-bold shadow-sm'
                    : isToday
                    ? 'border border-amber-400 dark:border-amber-500 font-bold text-slate-900 dark:text-slate-100'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
                style={isSelected ? { backgroundColor: 'var(--zero-accent)' } : undefined}
              >
                <span className="tabular-nums">{Number(dateStr.slice(8, 10))}</span>
                {dayEvents.length > 0 && (
                  <div className="flex items-center gap-0.5">
                    {dayEvents.slice(0, 3).map((ev) => (
                      <span
                        key={ev.id}
                        className="w-1.5 h-1.5 rounded-full"
                        style={{
                          backgroundColor: isSelected ? '#FFFFFF' : CATEGORY_COLORS[ev.category],
                        }}
                      />
                    ))}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Week Strip View */}
      {viewMode === 'week' && (
        <div className="grid grid-cols-7 gap-1.5">
          {weekDays.map((dStr) => {
            const dObj = new Date(`${dStr}T00:00:00`);
            const dayEvents = scheduleEngine.getEventsForDate(dStr);
            const isSelected = dStr === selectedDate;
            return (
              <button
                key={dStr}
                onClick={() => setSelectedDate(dStr)}
                className={`py-2.5 px-1 rounded-2xl border flex flex-col items-center gap-1 transition-colors ${
                  isSelected
                    ? 'text-white border-transparent'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
                style={isSelected ? { backgroundColor: 'var(--zero-accent)' } : undefined}
              >
                <span className="text-[10px] opacity-80">
                  {dObj.toLocaleDateString(isAr ? 'ar-SA' : 'en-US', { weekday: 'short' })}
                </span>
                <span className="text-sm font-bold tabular-nums">{dObj.getDate()}</span>
                <span className="text-[10px] opacity-80 tabular-nums">{dayEvents.length}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Inline Add / Edit Event Form */}
      {formOpen && (
        <form
          onSubmit={handleSaveEvent}
          className="rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
              {editingId
                ? isAr
                  ? 'تعديل الموعد'
                  : 'Edit Event'
                : isAr
                ? `إضافة موعد ليوم ${selectedDate}`
                : `New Event on ${selectedDate}`}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="text-xs text-slate-500 hover:underline"
            >
              {languageSystem.t('cancel')}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={isAr ? 'عنوان الموعد أو النشاط' : 'Event title'}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ScheduleCategory)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
            >
              <option value={ScheduleCategory.WORK}>{isAr ? 'عمل' : 'Work'}</option>
              <option value={ScheduleCategory.LEARNING}>{isAr ? 'تعلم ودراسة' : 'Learning'}</option>
              <option value={ScheduleCategory.HEALTH}>{isAr ? 'لياقة وصحة' : 'Fitness & Health'}</option>
              <option value={ScheduleCategory.PERSONAL}>{isAr ? 'شخصي' : 'Personal'}</option>
              <option value={ScheduleCategory.FINANCE}>{isAr ? 'مالي' : 'Finance'}</option>
            </select>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
            />
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
            />
            <select
              value={recurrence}
              onChange={(e) => setRecurrence(e.target.value as RecurrenceRule)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
            >
              <option value={RecurrenceRule.NONE}>{isAr ? 'بدون تكرار' : 'No Repeat'}</option>
              <option value={RecurrenceRule.DAILY}>{isAr ? 'تكرار يومي' : 'Daily'}</option>
              <option value={RecurrenceRule.WEEKLY}>{isAr ? 'تكرار أسبوعي' : 'Weekly'}</option>
              <option value={RecurrenceRule.MONTHLY}>{isAr ? 'تكرار شهري' : 'Monthly'}</option>
            </select>
            <select
              value={reminderMinutes}
              onChange={(e) => setReminderMinutes(Number(e.target.value))}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
            >
              <option value={0}>{isAr ? 'بدون تذكير' : 'No reminder'}</option>
              <option value={15}>{isAr ? 'تذكير قبل 15 دقيقة' : '15 min before'}</option>
              <option value={30}>{isAr ? 'تذكير قبل 30 دقيقة' : '30 min before'}</option>
              <option value={60}>{isAr ? 'تذكير قبل ساعة' : '1 hour before'}</option>
            </select>
          </div>
          <button
            type="submit"
            className="w-full sm:w-auto px-5 py-2 rounded-xl text-xs font-semibold text-white"
            style={{ backgroundColor: 'var(--zero-accent)' }}
          >
            {languageSystem.t('save')}
          </button>
        </form>
      )}

      {/* Selected Day Events + Upcoming List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200">
              {isAr ? `تفاصيل يوم ${selectedDate}` : `Events on ${selectedDate}`}
            </h3>
            <span className="text-[11px] text-slate-500 tabular-nums">
              {filteredDayEvents.length}
            </span>
          </div>

          {filteredDayEvents.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
              {languageSystem.t('empty_schedule')}
            </p>
          ) : (
            <div className="space-y-2">
              {filteredDayEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="p-3 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full mt-1 shrink-0"
                        style={{ backgroundColor: CATEGORY_COLORS[ev.category] }}
                      />
                      <div className="min-w-0">
                        <p
                          className={`text-xs font-semibold truncate ${
                            ev.status === ScheduleStatus.COMPLETED
                              ? 'line-through text-slate-400'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {ev.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular">
                          {ev.startTime}–{ev.endTime} · {ev.category}
                          {ev.recurrence !== RecurrenceRule.NONE ? ` · ${ev.recurrence}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => {
                          const next =
                            ev.status === ScheduleStatus.COMPLETED
                              ? ScheduleStatus.SCHEDULED
                              : ScheduleStatus.COMPLETED;
                          scheduleEngine.updateStatus(ev.id, next);
                          onSyncSchedule(ev.id, 'upsert');
                        }}
                        title={isAr ? 'إكمال' : 'Complete'}
                        className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => openEditForm(ev)}
                        title={languageSystem.t('edit')}
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          setMovingId(movingId === ev.id ? null : ev.id);
                          setMoveTargetDate(ev.date);
                        }}
                        title={isAr ? 'نقل لتاريخ آخر' : 'Move date'}
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          scheduleEngine.deleteEvent(ev.id);
                          onSyncSchedule(ev.id, 'delete');
                        }}
                        title={languageSystem.t('delete')}
                        className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {movingId === ev.id && (
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="date"
                        value={moveTargetDate}
                        onChange={(e) => setMoveTargetDate(e.target.value)}
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                      />
                      <button
                        onClick={() => {
                          scheduleEngine.moveEventToDate(ev.id, moveTargetDate);
                          onSyncSchedule(ev.id, 'upsert');
                          setMovingId(null);
                          setSelectedDate(moveTargetDate);
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium text-white"
                        style={{ backgroundColor: 'var(--zero-accent)' }}
                      >
                        {isAr ? 'نقل' : 'Move'}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2.5">
          <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>{languageSystem.t('upcoming_schedule')}</span>
          </h3>
          {upcomingEvents.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
              {isAr ? 'لا توجد مواعيد قادمة مجدولة.' : 'No upcoming events scheduled.'}
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {upcomingEvents.map((ev) => (
                <button
                  key={ev.id}
                  onClick={() => setSelectedDate(ev.date)}
                  className="w-full py-2.5 flex items-center justify-between gap-3 text-start hover:bg-slate-50 dark:hover:bg-slate-800/40 rounded-lg px-1"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: CATEGORY_COLORS[ev.category] }}
                    />
                    <span className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                      {ev.title}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500 font-mono-tabular shrink-0">
                    {ev.date} · {ev.startTime}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
