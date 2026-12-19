import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Plus,
  Search,
  Edit3,
  Trash2,
  GripVertical,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { dataManagement } from '../core/dataManagement';
import { activitySystem } from '../core/activitySystem';
import { languageSystem } from '../core/languageSystem';
import {
  RecurrenceRule,
  RecordPriority,
  RecordStatus,
  RecordType,
  type ActivityEntry,
  type GoalItem,
  type LifeRecord,
  type TaskMeta,
} from '../types/zero';

interface TasksActivitiesWidgetProps {
  ownerId: string;
  records: LifeRecord[];
  goals: GoalItem[];
  activities: ActivityEntry[];
  onSyncRecord: (id: string, op: 'upsert' | 'delete') => void;
  openCreateInitially?: boolean;
  onConsumedCreate?: () => void;
}

export const TasksActivitiesWidget: React.FC<TasksActivitiesWidgetProps> = ({
  ownerId,
  records,
  goals,
  activities,
  onSyncRecord,
  openCreateInitially = false,
  onConsumedCreate,
}) => {
  const isAr = languageSystem.isRTL();
  const today = new Date().toISOString().slice(0, 10);
  const metaMap = activitySystem.getAllTaskMeta();

  const [tab, setTab] = useState<'current' | 'upcoming' | 'completed' | 'activity'>('current');
  const [searchQuery, setSearchQuery] = useState('');
  const [formOpen, setFormOpen] = useState(openCreateInitially);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  // Form fields
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState<RecordPriority>(RecordPriority.MEDIUM);
  const [category, setCategory] = useState<NonNullable<TaskMeta['category']>>('work');
  const [startDate, setStartDate] = useState(today);
  const [dueDate, setDueDate] = useState(today);
  const [recurrence, setRecurrence] = useState<RecurrenceRule>(RecurrenceRule.NONE);
  const [goalId, setGoalId] = useState('');

  React.useEffect(() => {
    if (openCreateInitially) {
      setFormOpen(true);
      onConsumedCreate?.();
    }
  }, [openCreateInitially, onConsumedCreate]);

  const tasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records
      .filter((r) => r.type === RecordType.TASK && r.status !== RecordStatus.ARCHIVED)
      .filter((r) => {
        if (!q) return true;
        return r.title.toLowerCase().includes(q) || r.content.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        const oa = metaMap.get(a.id)?.orderIndex ?? 9999;
        const ob = metaMap.get(b.id)?.orderIndex ?? 9999;
        if (oa !== ob) return oa - ob;
        return (b.localUpdatedAtMs || 0) - (a.localUpdatedAtMs || 0);
      });
  }, [records, searchQuery, metaMap]);

  const visibleTasks = useMemo(() => {
    if (tab === 'completed') {
      return tasks.filter((t) => t.status === RecordStatus.COMPLETED);
    }
    if (tab === 'upcoming') {
      return tasks.filter((t) => {
        if (t.status === RecordStatus.COMPLETED) return false;
        const m = metaMap.get(t.id);
        return Boolean(m?.startDate && m.startDate > today) || Boolean(m?.dueDate && m.dueDate > today);
      });
    }
    // Current: active/pending
    return tasks.filter((t) => t.status !== RecordStatus.COMPLETED);
  }, [tasks, tab, metaMap, today]);

  const filteredActivities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return activities;
    return activities.filter(
      (a) => a.title.toLowerCase().includes(q) || a.detail.toLowerCase().includes(q)
    );
  }, [activities, searchQuery]);

  const handleToggleComplete = async (rec: LifeRecord) => {
    const nextStatus =
      rec.status === RecordStatus.COMPLETED ? RecordStatus.PENDING : RecordStatus.COMPLETED;
    const res = await dataManagement.updateRecord(rec.id, { status: nextStatus }, ownerId);
    if (res.ok) {
      if (nextStatus === RecordStatus.COMPLETED) {
        activitySystem.logActivity({
          kind: 'task_completed',
          title: rec.title,
          detail: languageSystem.t(`priority_${rec.priority}`),
        });
      }
      onSyncRecord(rec.id, 'upsert');
    }
  };

  const openEdit = (rec: LifeRecord) => {
    const m = metaMap.get(rec.id);
    setEditingId(rec.id);
    setTitle(rec.title);
    setNotes(rec.content);
    setPriority(rec.priority);
    setCategory(m?.category || 'work');
    setStartDate(m?.startDate || today);
    setDueDate(m?.dueDate || today);
    setRecurrence(m?.recurrence || RecurrenceRule.NONE);
    setGoalId(m?.goalId || '');
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (editingId) {
      const res = await dataManagement.updateRecord(
        editingId,
        { title, plainContent: notes, priority },
        ownerId
      );
      if (res.ok && res.record) {
        activitySystem.setTaskMeta(res.record.id, {
          category,
          startDate,
          dueDate,
          recurrence,
          goalId: goalId || undefined,
        });
        onSyncRecord(res.record.id, 'upsert');
      }
    } else {
      const res = await dataManagement.createRecord(
        {
          moduleId: 'productivity',
          type: RecordType.TASK,
          title,
          content: notes,
          priority,
          status: RecordStatus.IN_PROGRESS,
          tags: [category],
        },
        ownerId
      );
      if (res.ok && res.record) {
        activitySystem.setTaskMeta(res.record.id, {
          category,
          startDate,
          dueDate,
          recurrence,
          goalId: goalId || undefined,
          orderIndex: 0,
        });
        activitySystem.logActivity({
          kind: 'task_created',
          title: res.record.title,
          detail: `${category} · ${dueDate}`,
        });
        onSyncRecord(res.record.id, 'upsert');
      }
    }
    setEditingId(null);
    setTitle('');
    setNotes('');
    setFormOpen(false);
  };

  const moveOrder = (id: string, dir: -1 | 1) => {
    const ids = visibleTasks.map((t) => t.id);
    const idx = ids.indexOf(id);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= ids.length) return;
    const copy = [...ids];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    activitySystem.reorderTasks(copy);
  };

  const handleDropReorder = (targetId: string) => {
    if (!draggedId || draggedId === targetId) return;
    const ids = visibleTasks.map((t) => t.id);
    const fromIdx = ids.indexOf(draggedId);
    const toIdx = ids.indexOf(targetId);
    if (fromIdx < 0 || toIdx < 0) return;
    const copy = [...ids];
    const [removed] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, removed);
    activitySystem.reorderTasks(copy);
    setDraggedId(null);
  };

  return (
    <section
      id="tasks_activities"
      className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {languageSystem.t('tasks_center')}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {tasks.filter((t) => t.status !== RecordStatus.COMPLETED).length}{' '}
            {isAr ? 'مهام حالية' : 'active'} · {activities.length}{' '}
            {isAr ? 'أنشطة مسجلة' : 'logged activities'}
          </p>
        </div>

        <button
          onClick={() => {
            setEditingId(null);
            setTitle('');
            setNotes('');
            setFormOpen((v) => !v);
          }}
          className="min-h-[38px] px-3.5 rounded-xl text-xs font-semibold text-white inline-flex items-center gap-1.5"
          style={{ background: 'var(--zero-gradient)' }}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{languageSystem.t('quick_add_task')}</span>
        </button>
      </div>

      {/* Tabs & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {[
            { id: 'current' as const, label: isAr ? 'الحالية' : 'Current' },
            { id: 'upcoming' as const, label: isAr ? 'القادمة' : 'Upcoming' },
            { id: 'completed' as const, label: isAr ? 'المكتملة' : 'Completed' },
            { id: 'activity' as const, label: isAr ? 'سجل الأنشطة' : 'Activity Log' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
                tab === t.id
                  ? 'text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
              style={tab === t.id ? { backgroundColor: 'var(--zero-accent)' } : undefined}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative flex-1 sm:max-w-xs">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isAr ? 'بحث في المهام والأنشطة...' : 'Search tasks & activities...'}
            className="w-full ps-8 pe-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs"
          />
        </div>
      </div>

      {/* Add / Edit Task Form */}
      {formOpen && (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 p-4 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={isAr ? 'عنوان المهمة' : 'Task title'}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as RecordPriority)}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              >
                <option value={RecordPriority.LOW}>{languageSystem.t('priority_low')}</option>
                <option value={RecordPriority.MEDIUM}>{languageSystem.t('priority_medium')}</option>
                <option value={RecordPriority.HIGH}>{languageSystem.t('priority_high')}</option>
                <option value={RecordPriority.CRITICAL}>{languageSystem.t('priority_critical')}</option>
              </select>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as NonNullable<TaskMeta['category']>)}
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
                aria-label="Start date"
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              />
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                aria-label="Due date"
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value as RecurrenceRule)}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              >
                <option value={RecurrenceRule.NONE}>{isAr ? 'غير متكررة' : 'One-time'}</option>
                <option value={RecurrenceRule.DAILY}>{isAr ? 'يوميًا' : 'Daily'}</option>
                <option value={RecurrenceRule.WEEKLY}>{isAr ? 'أسبوعيًا' : 'Weekly'}</option>
                <option value={RecurrenceRule.MONTHLY}>{isAr ? 'شهريًا' : 'Monthly'}</option>
              </select>
              <select
                value={goalId}
                onChange={(e) => setGoalId(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              >
                <option value="">{isAr ? 'ربط بهدف (اختياري)' : 'Link goal (optional)'}</option>
                {goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            placeholder={isAr ? 'وصف أو ملاحظات المهمة...' : 'Description or notes...'}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
          />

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

      {/* Tasks List or Activity Log */}
      {tab === 'activity' ? (
        filteredActivities.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
            {isAr ? 'لا توجد أنشطة مسجلة بعد.' : 'No recorded activity yet.'}
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-72 overflow-y-auto">
            {filteredActivities.slice(0, 40).map((act) => (
              <div key={act.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                    {act.title}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {act.kind.replace('_', ' ')} · {act.detail}
                  </p>
                </div>
                <span className="font-mono-tabular text-[11px] text-slate-400 shrink-0">
                  {act.date} · {act.timestampIso.slice(11, 16)}
                </span>
              </div>
            ))}
          </div>
        )
      ) : visibleTasks.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
          {languageSystem.t('empty_records')}
        </p>
      ) : (
        <div className="space-y-2">
          {visibleTasks.map((rec, idx) => {
            const done = rec.status === RecordStatus.COMPLETED;
            const meta = metaMap.get(rec.id);
            const isOverdue = !done && Boolean(meta?.dueDate && meta.dueDate < today);
            return (
              <div
                key={rec.id}
                draggable
                onDragStart={() => setDraggedId(rec.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropReorder(rec.id)}
                className="rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3 flex items-center gap-2.5"
              >
                <span className="text-slate-400 cursor-grab hidden sm:inline shrink-0">
                  <GripVertical className="w-4 h-4" />
                </span>
                <button
                  onClick={() => void handleToggleComplete(rec)}
                  aria-label={rec.title}
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-200/60 dark:hover:bg-slate-800 shrink-0"
                >
                  {done ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  ) : (
                    <Circle className="w-5 h-5" />
                  )}
                </button>

                <div className="min-w-0 flex-1">
                  <p
                    className={`text-xs sm:text-sm font-semibold truncate ${
                      done ? 'line-through text-slate-400' : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {rec.title}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {languageSystem.t(`priority_${rec.priority}`)}
                    {meta?.category ? ` · ${meta.category}` : ''}
                    {meta?.dueDate ? ` · ${meta.dueDate}` : ''}
                    {isOverdue ? (isAr ? ' · متأخرة' : ' · Overdue') : ''}
                  </p>
                </div>

                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    onClick={() => moveOrder(rec.id, -1)}
                    disabled={idx === 0}
                    aria-label="Move up"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 disabled:opacity-30"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => moveOrder(rec.id, 1)}
                    disabled={idx === visibleTasks.length - 1}
                    aria-label="Move down"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 disabled:opacity-30"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => openEdit(rec)}
                    aria-label={languageSystem.t('edit')}
                    className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => {
                      if (dataManagement.deleteRecord(rec.id, ownerId)) {
                        onSyncRecord(rec.id, 'delete');
                      }
                    }}
                    aria-label={languageSystem.t('delete')}
                    className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
