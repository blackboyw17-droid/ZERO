import React, { useEffect } from 'react';
import {
  CheckSquare,
  CalendarClock,
  CalendarRange,
  Target,
  FileText,
  Globe,
  LayoutTemplate,
  X,
} from 'lucide-react';
import { languageSystem } from '../core/languageSystem';

export type QuickAddAction =
  | 'task'
  | 'event'
  | 'schedule'
  | 'goal'
  | 'note'
  | 'browser'
  | 'edit_layout';

interface QuickAddSheetProps {
  open: boolean;
  onClose: () => void;
  onSelectAction: (action: QuickAddAction) => void;
}

export const QuickAddSheet: React.FC<QuickAddSheetProps> = ({
  open,
  onClose,
  onSelectAction,
}) => {
  const isAr = languageSystem.isRTL();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const actions: {
    id: QuickAddAction;
    label: string;
    desc: string;
    icon: React.ReactNode;
    accent: string;
  }[] = [
    {
      id: 'task',
      label: languageSystem.t('quick_add_task'),
      desc: isAr ? 'مهمة مع أولوية وتاريخ' : 'Task with priority & deadline',
      icon: <CheckSquare className="w-5 h-5" />,
      accent: 'var(--zero-accent)',
    },
    {
      id: 'event',
      label: languageSystem.t('quick_add_event'),
      desc: isAr ? 'موعد محدد بالساعة والتذكير' : 'Time block with reminder',
      icon: <CalendarClock className="w-5 h-5" />,
      accent: 'var(--zero-accent-2)',
    },
    {
      id: 'schedule',
      label: languageSystem.t('quick_add_schedule'),
      desc: isAr ? 'فتح منشئ الجدول والتكرار' : 'Open schedule & recurrence planner',
      icon: <CalendarRange className="w-5 h-5" />,
      accent: 'var(--zero-accent-3)',
    },
    {
      id: 'goal',
      label: languageSystem.t('quick_add_goal'),
      desc: isAr ? 'هدف يومي أو أسبوعي أو سنوي' : 'Daily, weekly, monthly, or yearly goal',
      icon: <Target className="w-5 h-5" />,
      accent: 'var(--zero-accent-5)',
    },
    {
      id: 'note',
      label: languageSystem.t('quick_add_note'),
      desc: isAr ? 'ملاحظة سريعة أو مشفرة بالخزنة' : 'Quick note or encrypted vault entry',
      icon: <FileText className="w-5 h-5" />,
      accent: 'var(--zero-accent-4)',
    },
    {
      id: 'browser',
      label: languageSystem.t('quick_add_browser'),
      desc: isAr ? 'تصفح الروابط والمراجع داخل ZERO' : 'Browse web links inside ZERO',
      icon: <Globe className="w-5 h-5" />,
      accent: '#0EA5E9',
    },
    {
      id: 'edit_layout',
      label: languageSystem.t('quick_add_layout'),
      desc: isAr ? 'ترتيب البطاقات وإضافة Widgets' : 'Reorder widgets & switch layouts',
      icon: <LayoutTemplate className="w-5 h-5" />,
      accent: '#D97706',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4"
      onClick={onClose}
    >
      <div
        className="w-full md:max-w-lg rounded-t-3xl md:rounded-3xl bg-white dark:bg-slate-900 border-t md:border border-slate-200 dark:border-slate-800 shadow-2xl pb-safe max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sheet Drag Handle */}
        <div className="pt-3 pb-1 flex justify-center md:hidden">
          <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {languageSystem.t('quick_add_title')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isAr ? 'اختر الإجراء المطلوب فورًا' : 'Choose an instant command'}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label={languageSystem.t('close')}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {actions.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                onClose();
                onSelectAction(item.id);
              }}
              className="min-h-[58px] flex items-center gap-3 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-start transition-colors active:scale-[0.99]"
            >
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                style={{ backgroundColor: item.accent }}
              >
                {item.icon}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {item.label}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {item.desc}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
