import React, { useState } from 'react';
import {
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  RotateCcw,
  Plus,
  GripVertical,
  X,
} from 'lucide-react';
import { homeLayoutEngine } from '../core/homeLayoutEngine';
import { languageSystem } from '../core/languageSystem';
import type {
  CustomHomeWidget,
  HomeLayoutPreset,
  HomeSectionId,
  WidgetSize,
} from '../types/zero';

interface HomeLayoutEditorModalProps {
  open: boolean;
  onClose: () => void;
}

const SECTION_NAMES: Record<HomeSectionId, { ar: string; en: string }> = {
  daily_summary: { ar: 'ملخص اليوم ومستوى النشاط', en: 'Daily Summary & Activity Level' },
  kpi_grid: { ar: 'بطاقات الإحصائيات المخصصة', en: 'Customizable KPI Cards' },
  focus_center: { ar: 'مركز التركيز والمؤقت', en: 'Focus Center & Timer' },
  smart_insights: { ar: 'التوصيات الذكية', en: 'Smart Recommendations' },
  calendar_widget: { ar: 'التقويم التفاعلي', en: 'Interactive Calendar' },
  analytics_widget: { ar: 'الرسوم البيانية والتحليلات', en: 'Productivity Analytics' },
  goals_widget: { ar: 'نظام الأهداف', en: 'Goals System' },
  tasks_activities: { ar: 'إدارة المهام والأنشطة', en: 'Tasks & Activity Feed' },
  custom_widgets: { ar: 'الويدجات الإضافية', en: 'Custom Widgets' },
  active_modules: { ar: 'الأقسام النشطة', en: 'Active Modules Strip' },
};

export const HomeLayoutEditorModal: React.FC<HomeLayoutEditorModalProps> = ({ open, onClose }) => {
  const isAr = languageSystem.isRTL();
  const layouts = homeLayoutEngine.getLayouts();
  const active = homeLayoutEngine.getActiveLayout();

  const [draft, setDraft] = useState<HomeLayoutPreset>(() => JSON.parse(JSON.stringify(active)));
  const [newLayoutName, setNewLayoutName] = useState('');
  const [draggedId, setDraggedId] = useState<HomeSectionId | null>(null);

  // New custom widget state
  const [wTitle, setWTitle] = useState('');
  const [wUnit, setWUnit] = useState(isAr ? 'دقيقة' : 'min');
  const [wTarget, setWTarget] = useState('60');
  const [wCat, setWCat] = useState<CustomHomeWidget['category']>('study');

  React.useEffect(() => {
    if (open) {
      setDraft(JSON.parse(JSON.stringify(homeLayoutEngine.getActiveLayout())));
    }
  }, [open]);

  if (!open) return null;

  const moveSection = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= draft.sections.length) return;
    const copy = [...draft.sections];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    const next = copy.map((s, i) => ({ ...s, order: i }));
    const nextDraft = { ...draft, sections: next };
    setDraft(nextDraft);
  };

  const handleDropSection = (targetId: HomeSectionId) => {
    if (!draggedId || draggedId === targetId) return;
    const idxFrom = draft.sections.findIndex((s) => s.id === draggedId);
    const idxTo = draft.sections.findIndex((s) => s.id === targetId);
    if (idxFrom < 0 || idxTo < 0) return;
    const copy = [...draft.sections];
    const [removed] = copy.splice(idxFrom, 1);
    copy.splice(idxTo, 0, removed);
    setDraft({ ...draft, sections: copy.map((s, i) => ({ ...s, order: i })) });
    setDraggedId(null);
  };

  const handleAddWidget = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wTitle.trim()) return;
    const created: CustomHomeWidget = {
      id: `cw_${Date.now()}`,
      title: wTitle.trim(),
      metricLabel: wTitle.trim(),
      value: 0,
      unit: wUnit || 'pts',
      target: Math.max(1, Number(wTarget) || 10),
      category: wCat,
    };
    setDraft({
      ...draft,
      customWidgets: [...draft.customWidgets, created],
    });
    setWTitle('');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4"
      onClick={() => {
        homeLayoutEngine.setPreviewLayout(null);
        onClose();
      }}
    >
      <div
        className="w-full md:max-w-2xl rounded-t-3xl md:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 max-h-[88vh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {languageSystem.t('customize_home')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isAr
                ? 'رتّب الأقسام، غيّر الأحجام، أضف ويدجات، أو بدّل بين التخطيطات.'
                : 'Reorder sections, resize cards, add widgets, and manage saved layouts.'}
            </p>
          </div>
          <button
            onClick={() => {
              homeLayoutEngine.setPreviewLayout(null);
              onClose();
            }}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Switch or Create Saved Layouts */}
          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {isAr ? 'التخطيطات المحفوظة' : 'Saved Layouts'}
            </p>
            <div className="flex flex-wrap gap-2">
              {layouts.map((l) => (
                <button
                  key={l.id}
                  onClick={() => {
                    homeLayoutEngine.switchLayout(l.id);
                    setDraft(JSON.parse(JSON.stringify(l)));
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors ${
                    draft.id === l.id
                      ? 'text-white border-transparent'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                  style={draft.id === l.id ? { backgroundColor: 'var(--zero-accent)' } : undefined}
                >
                  {l.name}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newLayoutName}
                onChange={(e) => setNewLayoutName(e.target.value)}
                placeholder={isAr ? 'اسم تخطيط جديد...' : 'New layout name...'}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newLayoutName.trim()) return;
                  const created = homeLayoutEngine.createNewLayout(newLayoutName);
                  setDraft(JSON.parse(JSON.stringify(created)));
                  setNewLayoutName('');
                }}
                className="px-3.5 py-2 rounded-xl bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 text-xs font-medium inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isAr ? 'تخطيط جديد' : 'New Layout'}</span>
              </button>
            </div>
          </div>

          {/* Section Order, Visibility & Size */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {isAr ? 'أقسام الشاشة الرئيسية (اسحب أو رتّب)' : 'Home Sections (Drag or Reorder)'}
            </p>
            <div className="space-y-2">
              {draft.sections.map((sec, idx) => (
                <div
                  key={sec.id}
                  draggable
                  onDragStart={() => setDraggedId(sec.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropSection(sec.id)}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <GripVertical className="w-4 h-4 text-slate-400 cursor-grab shrink-0" />
                    <span className="text-xs font-semibold truncate">
                      {isAr ? SECTION_NAMES[sec.id].ar : SECTION_NAMES[sec.id].en}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <select
                      value={sec.size}
                      onChange={(e) => {
                        const sz = e.target.value as WidgetSize;
                        setDraft({
                          ...draft,
                          sections: draft.sections.map((s) =>
                            s.id === sec.id ? { ...s, size: sz } : s
                          ),
                        });
                      }}
                      className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]"
                    >
                      <option value="compact">{isAr ? 'مضغوط' : 'Compact'}</option>
                      <option value="standard">{isAr ? 'قياسي' : 'Standard'}</option>
                      <option value="expanded">{isAr ? 'موسّع' : 'Expanded'}</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => moveSection(idx, -1)}
                      disabled={idx === 0}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-30"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSection(idx, 1)}
                      disabled={idx === draft.sections.length - 1}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-30"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          sections: draft.sections.map((s) =>
                            s.id === sec.id ? { ...s, visible: !s.visible } : s
                          ),
                        })
                      }
                      className={`p-1.5 rounded-lg border ${
                        sec.visible
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-900'
                          : 'border-slate-200 dark:border-slate-700 text-slate-400'
                      }`}
                    >
                      {sec.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Add Custom In-App Widget */}
          <form onSubmit={handleAddWidget} className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {isAr ? 'إضافة Widget مخصص للشاشة الرئيسية' : 'Add Custom Home Widget'}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <input
                type="text"
                value={wTitle}
                onChange={(e) => setWTitle(e.target.value)}
                placeholder={isAr ? 'اسم الويدجت (قراءة/رياضة)' : 'Widget name'}
                className="col-span-2 sm:col-span-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              />
              <select
                value={wCat}
                onChange={(e) => setWCat(e.target.value as CustomHomeWidget['category'])}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              >
                <option value="study">{isAr ? 'تعلم' : 'Study'}</option>
                <option value="fitness">{isAr ? 'لياقة' : 'Fitness'}</option>
                <option value="habit">{isAr ? 'عادة' : 'Habit'}</option>
                <option value="custom">{isAr ? 'مخصص' : 'Custom'}</option>
              </select>
              <input
                type="number"
                min={1}
                value={wTarget}
                onChange={(e) => setWTarget(e.target.value)}
                placeholder="Target"
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              />
              <button
                type="submit"
                className="px-3 py-2 rounded-xl text-white text-xs font-semibold"
                style={{ backgroundColor: 'var(--zero-accent)' }}
              >
                {isAr ? 'إضافة Widget' : 'Add Widget'}
              </button>
            </div>
          </form>
        </div>

        {/* Footer Actions: Preview, Restore Default, Save */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50 dark:bg-slate-950">
          <button
            type="button"
            onClick={() => {
              homeLayoutEngine.restoreDefaultLayout();
              setDraft(JSON.parse(JSON.stringify(homeLayoutEngine.getActiveLayout())));
            }}
            className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{languageSystem.t('restore_defaults')}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                homeLayoutEngine.setPreviewLayout(draft);
                onClose();
              }}
              className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{isAr ? 'معاينة أولاً' : 'Preview'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                homeLayoutEngine.saveLayoutDraft(draft);
                onClose();
              }}
              className="min-h-[40px] px-5 rounded-xl text-white text-xs font-semibold"
              style={{ background: 'var(--zero-gradient)' }}
            >
              {languageSystem.t('save')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
