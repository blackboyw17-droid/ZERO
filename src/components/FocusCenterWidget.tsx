import React, { useState } from 'react';
import {
  Play,
  Pause,
  Square,
  Maximize2,
  Minimize2,
  Clock,
  CheckCircle2,
  X,
} from 'lucide-react';
import { focusSystem } from '../core/focusSystem';
import { languageSystem } from '../core/languageSystem';
import {
  RecordStatus,
  RecordType,
  type FocusCategory,
  type GoalItem,
  type LifeRecord,
} from '../types/zero';

interface FocusCenterWidgetProps {
  records: LifeRecord[];
  goals: GoalItem[];
  compact?: boolean;
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const FocusCenterWidget: React.FC<FocusCenterWidgetProps> = ({
  records,
  goals,
  compact = false,
}) => {
  const isAr = languageSystem.isRTL();
  const timer = focusSystem.getTimer();
  const sessions = focusSystem.getSessions();
  const todayStats = focusSystem.getTodayStats();
  const lastSummary = focusSystem.getLastFinishedSummary();

  const activeTasks = records.filter(
    (r) => r.type === RecordType.TASK && r.status !== RecordStatus.COMPLETED && r.status !== RecordStatus.ARCHIVED
  );
  const activeGoals = goals.filter((g) => g.status === 'active');

  const [titleInput, setTitleInput] = useState(timer.title || '');
  const [customMins, setCustomMins] = useState(String(timer.plannedMinutes));
  const [showLog, setShowLog] = useState(false);

  const categories: { id: FocusCategory; labelAr: string; labelEn: string }[] = [
    { id: 'work', labelAr: 'عمل وتركيز', labelEn: 'Work' },
    { id: 'study', labelAr: 'دراسة وتعلم', labelEn: 'Study' },
    { id: 'fitness', labelAr: 'لياقة بدنية', labelEn: 'Fitness' },
    { id: 'reading', labelAr: 'قراءة', labelEn: 'Reading' },
    { id: 'deep', labelAr: 'تركيز عميق', labelEn: 'Deep' },
  ];

  const totalSec = timer.plannedMinutes * 60;
  const progressPct = totalSec > 0 ? Math.min(100, Math.round(((totalSec - timer.remainingSeconds) / totalSec) * 100)) : 0;

  // Distraction-Free Fullscreen Overlay
  if (timer.running && timer.distractionFree) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-950 text-white flex flex-col items-center justify-center p-6">
        <button
          onClick={() => focusSystem.setDistractionFree(false)}
          className="absolute top-5 end-5 min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium inline-flex items-center gap-2"
        >
          <Minimize2 className="w-4 h-4" />
          <span>{isAr ? 'إنهاء وضع عدم التشتيت' : 'Exit Focus Mode'}</span>
        </button>

        <div className="text-center space-y-6 max-w-sm w-full">
          <p className="text-xs uppercase tracking-widest text-slate-400">
            {isAr ? 'وضع التركيز الخالي من التشتيت' : 'Distraction-Free Focus'}
          </p>
          <h2 className="text-xl font-bold truncate">
            {timer.title || (isAr ? 'جلسة تركيز نشطة' : 'Active Focus Session')}
          </h2>

          <div className="relative w-56 h-56 mx-auto flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="52" stroke="rgba(255,255,255,0.12)" strokeWidth="6" fill="none" />
              <circle
                cx="60"
                cy="60"
                r="52"
                stroke="var(--zero-accent)"
                strokeWidth="6"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={326.7}
                strokeDashoffset={326.7 - (326.7 * progressPct) / 100}
              />
            </svg>
            <div className="absolute text-center">
              <p className="font-mono-tabular text-4xl font-bold">{formatTimer(timer.remainingSeconds)}</p>
              <p className="text-xs text-slate-400 mt-1 tabular-nums">{progressPct}%</p>
            </div>
          </div>

          <div className="flex items-center justify-center gap-3">
            <button
              onClick={() => focusSystem.togglePause()}
              className="min-h-[48px] px-6 rounded-2xl font-medium text-sm text-white inline-flex items-center gap-2"
              style={{ background: 'var(--zero-gradient)' }}
            >
              {timer.paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              <span>{timer.paused ? (isAr ? 'استئناف' : 'Resume') : isAr ? 'إيقاف مؤقت' : 'Pause'}</span>
            </button>
            <button
              onClick={() => focusSystem.finishSession(true)}
              className="min-h-[48px] px-5 rounded-2xl bg-white/10 hover:bg-white/20 text-sm font-medium inline-flex items-center gap-2"
            >
              <Square className="w-4 h-4" />
              <span>{isAr ? 'إنهاء وحفظ' : 'Finish & Save'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <section
      id="focus_center"
      className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {languageSystem.t('focus_center')}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {todayStats.sessionsToday} {isAr ? 'جلسات اليوم' : 'sessions today'} ·{' '}
            {todayStats.focusMinutesToday} {isAr ? 'دقيقة تركيز' : 'focus min'} ·{' '}
            {todayStats.studyMinutesToday} {isAr ? 'د تعلم' : 'm study'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {timer.running && (
            <button
              onClick={() => focusSystem.setDistractionFree(true)}
              className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isAr ? 'عدم التشتيت' : 'Distraction-Free'}</span>
            </button>
          )}
          <button
            onClick={() => setShowLog((v) => !v)}
            className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{isAr ? `السجل (${sessions.length})` : `Log (${sessions.length})`}</span>
          </button>
        </div>
      </div>

      {lastSummary && (
        <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 p-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-emerald-900 dark:text-emerald-200 truncate">
                {isAr ? `اكتملت جلسة: ${lastSummary.title}` : `Session completed: ${lastSummary.title}`}
              </p>
              <p className="text-[11px] text-emerald-700 dark:text-emerald-400 tabular-nums">
                {lastSummary.actualMinutes} {isAr ? 'دقيقة مسجلة في تحليلاتك' : 'minutes logged to analytics'}
              </p>
            </div>
          </div>
          <button
            onClick={() => focusSystem.clearLastSummary()}
            className="p-1.5 rounded-lg text-emerald-700 dark:text-emerald-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className={`grid grid-cols-1 ${compact ? '' : 'lg:grid-cols-12'} gap-4 items-center`}>
        {/* Timer Dial & Actions */}
        <div className={`${compact ? '' : 'lg:col-span-5'} flex items-center gap-4 bg-slate-50 dark:bg-slate-950/70 rounded-2xl p-4 border border-slate-100 dark:border-slate-800`}>
          <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r="42"
                className="stroke-slate-200 dark:stroke-slate-800"
                strokeWidth="7"
                fill="none"
              />
              <circle
                cx="50"
                cy="50"
                r="42"
                stroke="var(--zero-accent)"
                strokeWidth="7"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={263.8}
                strokeDashoffset={263.8 - (263.8 * progressPct) / 100}
              />
            </svg>
            <span className="absolute font-mono-tabular text-lg font-bold text-slate-900 dark:text-slate-100">
              {formatTimer(timer.remainingSeconds)}
            </span>
          </div>

          <div className="flex-1 min-w-0 space-y-2.5">
            <div>
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                {timer.title || (isAr ? 'اختر مهمة أو ابدأ التركيز' : 'Pick a task or start focus')}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {timer.running
                  ? timer.paused
                    ? isAr
                      ? 'متوقف مؤقتًا'
                      : 'Paused'
                    : isAr
                    ? 'جلسة جارية'
                    : 'Running'
                  : `${timer.plannedMinutes} ${isAr ? 'دقيقة مخططة' : 'min planned'}`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!timer.running ? (
                <button
                  onClick={() =>
                    focusSystem.start({
                      title: titleInput || timer.title || (isAr ? 'جلسة تركيز' : 'Focus Session'),
                      plannedMinutes: Number(customMins) || timer.plannedMinutes,
                    })
                  }
                  className="min-h-[40px] px-4 rounded-xl text-xs font-semibold text-white inline-flex items-center gap-1.5 shadow-sm"
                  style={{ background: 'var(--zero-gradient)' }}
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>{isAr ? 'ابدأ الآن' : 'Start Focus'}</span>
                </button>
              ) : (
                <>
                  <button
                    onClick={() => focusSystem.togglePause()}
                    className="min-h-[40px] px-3.5 rounded-xl text-xs font-semibold text-white inline-flex items-center gap-1.5"
                    style={{ background: 'var(--zero-gradient)' }}
                  >
                    {timer.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                    <span>{timer.paused ? (isAr ? 'استئناف' : 'Resume') : isAr ? 'إيقاف' : 'Pause'}</span>
                  </button>
                  <button
                    onClick={() => focusSystem.finishSession(true)}
                    className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    {isAr ? 'إنهاء وحفظ' : 'Save'}
                  </button>
                  <button
                    onClick={() => focusSystem.cancelSession()}
                    className="min-h-[40px] px-2.5 rounded-xl text-xs text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
                  >
                    {languageSystem.t('cancel')}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Configuration Controls */}
        <div className={`${compact ? '' : 'lg:col-span-7'} space-y-3`}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={titleInput}
              onChange={(e) => {
                setTitleInput(e.target.value);
                focusSystem.configureSession({ title: e.target.value });
              }}
              placeholder={isAr ? 'المهمة أو المادة الحالية...' : 'Current task or subject...'}
              className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
            />
            <div className="flex items-center gap-1.5">
              {[15, 25, 45, 60].map((m) => (
                <button
                  key={m}
                  onClick={() => {
                    setCustomMins(String(m));
                    focusSystem.configureSession({ plannedMinutes: m });
                  }}
                  className={`flex-1 min-h-[38px] rounded-xl text-xs font-semibold border transition-colors tabular-nums ${
                    timer.plannedMinutes === m
                      ? 'text-white border-transparent'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                  style={
                    timer.plannedMinutes === m ? { backgroundColor: 'var(--zero-accent)' } : undefined
                  }
                >
                  {m}m
                </button>
              ))}
              <input
                type="number"
                min={1}
                max={180}
                value={customMins}
                onChange={(e) => {
                  setCustomMins(e.target.value);
                  const val = Number(e.target.value);
                  if (val > 0) focusSystem.configureSession({ plannedMinutes: val });
                }}
                aria-label="Custom minutes"
                className="w-14 min-h-[38px] px-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-center tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select
              value={timer.category}
              onChange={(e) => focusSystem.configureSession({ category: e.target.value as FocusCategory })}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {isAr ? c.labelAr : c.labelEn}
                </option>
              ))}
            </select>

            <select
              value={timer.linkedTaskId || ''}
              onChange={(e) => {
                const task = activeTasks.find((t) => t.id === e.target.value);
                focusSystem.configureSession({
                  linkedTaskId: e.target.value || undefined,
                  title: task ? task.title : titleInput,
                });
                if (task) setTitleInput(task.title);
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
            >
              <option value="">{isAr ? 'ربط بمهمة (اختياري)' : 'Link task (optional)'}</option>
              {activeTasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>

            <select
              value={timer.linkedGoalId || ''}
              onChange={(e) =>
                focusSystem.configureSession({ linkedGoalId: e.target.value || undefined })
              }
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
            >
              <option value="">{isAr ? 'ربط بهدف (اختياري)' : 'Link goal (optional)'}</option>
              {activeGoals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {showLog && (
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            {isAr ? 'سجل جلسات التركيز' : 'Focus Session History'}
          </p>
          {sessions.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isAr ? 'لم تُسجّل جلسات تركيز بعد.' : 'No focus sessions recorded yet.'}
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-48 overflow-y-auto">
              {sessions.slice(0, 12).map((s) => (
                <div key={s.id} className="py-2 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 dark:text-slate-100 truncate">{s.title}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {s.date} · {s.category}
                    </p>
                  </div>
                  <span className="font-mono-tabular font-semibold text-slate-700 dark:text-slate-200 shrink-0">
                    {s.actualMinutes}m
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
