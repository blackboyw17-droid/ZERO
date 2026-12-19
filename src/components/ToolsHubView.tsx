import React from 'react';
import {
  Layers,
  Calendar,
  FolderOpen,
  Globe,
  Timer,
  Target,
  BarChart3,
  LayoutTemplate,
  Palette,
  ArrowUpLeft,
  ArrowUpRight,
} from 'lucide-react';
import { languageSystem } from '../core/languageSystem';
import { navigationSystem } from '../core/navigationSystem';
import { ScreenRoute } from '../types/zero';

interface ToolsHubViewProps {
  onOpenBrowser: () => void;
  onOpenLayoutEditor: () => void;
  onOpenThemeStudio: () => void;
  onJumpToHomeWidget: (section: string) => void;
}

export const ToolsHubView: React.FC<ToolsHubViewProps> = ({
  onOpenBrowser,
  onOpenLayoutEditor,
  onOpenThemeStudio,
  onJumpToHomeWidget,
}) => {
  const isAr = languageSystem.isRTL();
  const ArrowIcon = isAr ? ArrowUpLeft : ArrowUpRight;

  const tools = [
    {
      id: 'modules',
      title: languageSystem.t('nav_modules'),
      desc: isAr ? 'إدارة المهام، الملاحظات، العادات، والملفات المرتبطة بالأقسام.' : 'Manage tasks, notes, habits, and modular units.',
      icon: <Layers className="w-5 h-5" />,
      color: 'var(--zero-accent)',
      onClick: () => navigationSystem.navigate(ScreenRoute.MODULES),
    },
    {
      id: 'schedule',
      title: languageSystem.t('nav_schedule'),
      desc: isAr ? 'التقويم الشهري والأسبوعي واليومي وكشف تعارض المواعيد.' : 'Month, week, and day calendar with conflict checks.',
      icon: <Calendar className="w-5 h-5" />,
      color: 'var(--zero-accent-2)',
      onClick: () => navigationSystem.navigate(ScreenRoute.SCHEDULE),
    },
    {
      id: 'files',
      title: languageSystem.t('nav_files'),
      desc: isAr ? 'استعراض الملفات والمستندات المستوردة للقراءة فقط.' : 'Browse imported read-only documents and vault previews.',
      icon: <FolderOpen className="w-5 h-5" />,
      color: 'var(--zero-accent-3)',
      onClick: () => navigationSystem.navigate(ScreenRoute.VAULT_FILES),
    },
    {
      id: 'focus',
      title: languageSystem.t('focus_center'),
      desc: isAr ? 'مؤقت التركيز، وضع عدم التشتيت، وسجل الجلسات الفعلي.' : 'Focus timer, distraction-free mode, and session log.',
      icon: <Timer className="w-5 h-5" />,
      color: 'var(--zero-accent-4)',
      onClick: () => onJumpToHomeWidget('focus_center'),
    },
    {
      id: 'goals',
      title: languageSystem.t('goals_center'),
      desc: isAr ? 'الأهداف اليومية والأسبوعية والشهرية ومؤشر الالتزام.' : 'Daily, weekly, monthly goals and adherence tracking.',
      icon: <Target className="w-5 h-5" />,
      color: 'var(--zero-accent-5)',
      onClick: () => onJumpToHomeWidget('goals_widget'),
    },
    {
      id: 'analytics',
      title: languageSystem.t('analytics_center'),
      desc: isAr ? 'رسوم الإنتاجية، توزيع الوقت، ومقارنة الفترات.' : 'Productivity charts, time distribution, and trends.',
      icon: <BarChart3 className="w-5 h-5" />,
      color: '#0EA5E9',
      onClick: () => onJumpToHomeWidget('analytics_widget'),
    },
    {
      id: 'themes',
      title: languageSystem.t('theme_studio'),
      desc: isAr ? 'أكثر من 1,080 ثيم متعدد الألوان مع معاينة وإنشاء مخصص.' : '1,080+ multi-color themes with preview & custom builder.',
      icon: <Palette className="w-5 h-5" />,
      color: '#8B5CF6',
      onClick: onOpenThemeStudio,
    },
    {
      id: 'layout',
      title: languageSystem.t('customize_home'),
      desc: isAr ? 'إعادة ترتيب البطاقات، إخفاء الأقسام، وتعدد التخطيطات.' : 'Reorder cards, toggle sections, and switch layouts.',
      icon: <LayoutTemplate className="w-5 h-5" />,
      color: '#D97706',
      onClick: onOpenLayoutEditor,
    },
    {
      id: 'browser',
      title: languageSystem.t('quick_add_browser'),
      desc: isAr ? 'تصفح المواقع التعليمية والمراجع مع حفظ الإشارات.' : 'Built-in browser with bookmarks for study and research.',
      icon: <Globe className="w-5 h-5" />,
      color: '#059669',
      onClick: onOpenBrowser,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          {languageSystem.t('nav_tools')}
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          {isAr
            ? 'جميع أدوات وأنظمة ZERO الإنتاجية والتخصيص في مكان واحد.'
            : 'All ZERO productivity, calendar, focus, and customization tools in one grid.'}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {tools.map((tool) => (
          <button
            key={tool.id}
            onClick={tool.onClick}
            className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 text-start hover:border-slate-300 dark:hover:border-slate-700 transition-colors flex items-start gap-3.5 group"
          >
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center text-white shrink-0"
              style={{ backgroundColor: tool.color }}
            >
              {tool.icon}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {tool.title}
                </h2>
                <ArrowIcon className="w-4 h-4 text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200 shrink-0" />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                {tool.desc}
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
