import React, { useMemo, useState } from 'react';
import {
  Search,
  Target,
  Calendar,
  Activity,
  FolderOpen,
  Layers,
  Clock,
  Trash2,
} from 'lucide-react';
import { searchEngine } from '../core/searchEngine';
import { languageSystem } from '../core/languageSystem';
import { navigationSystem } from '../core/navigationSystem';
import { getRecordCategoryMeta, RECORD_CATEGORIES } from '../core/recordCategories';
import { CategoryIcon } from './CategoryBadge';
import {
  RecordType,
  ScreenRoute,
  type ActivityEntry,
  type GoalItem,
  type ImportedFile,
  type LifeRecord,
  type ScheduleItem,
} from '../types/zero';

interface SearchViewProps {
  records: LifeRecord[];
  schedules: ScheduleItem[];
  goals: GoalItem[];
  activities: ActivityEntry[];
  files: ImportedFile[];
  onJumpToHomeSection: (sectionId: string) => void;
}

type SearchCategory =
  | 'all'
  | 'records'
  | 'goal'
  | 'schedule'
  | 'activity'
  | 'file'
  | 'module';

interface UnifiedSearchHit {
  id: string;
  cat: Exclude<SearchCategory, 'all'>;
  recordType?: RecordType;
  title: string;
  subtitle: string;
  meta: string;
  onOpen: () => void;
}

export const SearchView: React.FC<SearchViewProps> = ({
  records,
  schedules,
  goals,
  activities,
  files,
  onJumpToHomeSection,
}) => {
  const isAr = languageSystem.isRTL();
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState<SearchCategory>('all');
  const [recordCategory, setRecordCategory] = useState<'all' | RecordType>('all');
  const [, setHistoryVersion] = useState(0);

  const recentQueries = searchEngine.getSuggestions('', records, schedules);

  const results = useMemo<UnifiedSearchHit[]>(() => {
    const q = query.trim().toLowerCase();
    const hasSpecificRecordCat = recordCategory !== 'all';
    if (!q && !hasSpecificRecordCat) return [];

    const hits: UnifiedSearchHit[] = [];

    if (catFilter === 'all' || catFilter === 'records') {
      for (const rec of records) {
        if (hasSpecificRecordCat && rec.type !== recordCategory) continue;
        const catMeta = getRecordCategoryMeta(rec.type);
        const matchesQuery =
          !q ||
          rec.title.toLowerCase().includes(q) ||
          (!rec.isEncrypted && rec.content.toLowerCase().includes(q)) ||
          rec.tags.some((t) => t.toLowerCase().includes(q)) ||
          catMeta.labelAr.toLowerCase().includes(q) ||
          catMeta.labelEn.toLowerCase().includes(q) ||
          catMeta.type.toLowerCase().includes(q);

        if (matchesQuery) {
          hits.push({
            id: `rec-${rec.id}`,
            cat: 'records',
            recordType: rec.type,
            title: rec.title,
            subtitle: rec.isEncrypted
              ? languageSystem.t('encrypted_badge')
              : rec.content.slice(0, 90) || languageSystem.t(`status_${rec.status}`),
            meta: isAr ? catMeta.labelAr : catMeta.labelEn,
            onOpen: () =>
              rec.type === RecordType.TASK
                ? onJumpToHomeSection('tasks_activities')
                : navigationSystem.navigate(ScreenRoute.MODULES, { moduleFilter: rec.moduleId }),
          });
        }
      }
    }

    if (q && !hasSpecificRecordCat && (catFilter === 'all' || catFilter === 'goal')) {
      for (const g of goals) {
        if (
          g.title.toLowerCase().includes(q) ||
          g.description.toLowerCase().includes(q) ||
          g.category.toLowerCase().includes(q)
        ) {
          hits.push({
            id: `gol-${g.id}`,
            cat: 'goal',
            title: g.title,
            subtitle: `${g.currentValue} / ${g.targetValue} ${g.unit}`,
            meta: `${g.cadence} · ${g.endDate}`,
            onOpen: () => onJumpToHomeSection('goals_widget'),
          });
        }
      }
    }

    if (q && !hasSpecificRecordCat && (catFilter === 'all' || catFilter === 'schedule')) {
      for (const s of schedules) {
        if (s.title.toLowerCase().includes(q) || s.notes.toLowerCase().includes(q)) {
          hits.push({
            id: `sch-${s.id}`,
            cat: 'schedule',
            title: s.title,
            subtitle: s.notes.slice(0, 80) || s.category,
            meta: `${s.date} · ${s.startTime}-${s.endTime}`,
            onOpen: () => onJumpToHomeSection('calendar_widget'),
          });
        }
      }
    }

    if (q && !hasSpecificRecordCat && (catFilter === 'all' || catFilter === 'activity')) {
      for (const act of activities) {
        if (act.title.toLowerCase().includes(q) || act.detail.toLowerCase().includes(q)) {
          hits.push({
            id: `act-${act.id}`,
            cat: 'activity',
            title: act.title,
            subtitle: act.detail || act.kind,
            meta: act.date,
            onOpen: () => onJumpToHomeSection('tasks_activities'),
          });
        }
      }
    }

    if (q && !hasSpecificRecordCat && (catFilter === 'all' || catFilter === 'file' || catFilter === 'module')) {
      const coreHits = searchEngine.search({
        query: q,
        records: [],
        schedules: [],
        files,
        kindFilter: catFilter === 'all' ? 'all' : catFilter,
      });
      for (const ch of coreHits) {
        hits.push({
          id: `core-${ch.id}`,
          cat: ch.kind === 'file' ? 'file' : 'module',
          title: ch.title,
          subtitle: ch.subtitle,
          meta: ch.category,
          onOpen: () =>
            navigationSystem.navigate(
              ch.kind === 'file' ? ScreenRoute.VAULT_FILES : ScreenRoute.MODULES
            ),
        });
      }
    }

    return hits.slice(0, 60);
  }, [query, catFilter, recordCategory, records, goals, schedules, activities, files, isAr, onJumpToHomeSection]);

  const tabs: { id: SearchCategory; label: string }[] = [
    { id: 'all', label: isAr ? 'الكل' : 'All' },
    { id: 'records', label: isAr ? 'السجلات (20 فئة)' : 'Records (20)' },
    { id: 'goal', label: isAr ? 'الأهداف' : 'Goals' },
    { id: 'schedule', label: isAr ? 'المواعيد' : 'Events' },
    { id: 'activity', label: isAr ? 'الأنشطة' : 'Activities' },
    { id: 'file', label: isAr ? 'الملفات' : 'Files' },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      searchEngine.recordSearchQuery(query);
      setHistoryVersion((v) => v + 1);
    }
  };

  const renderHitIcon = (item: UnifiedSearchHit) => {
    if (item.cat === 'records' && item.recordType) {
      const meta = getRecordCategoryMeta(item.recordType);
      return (
        <span style={{ color: meta.color }}>
          <CategoryIcon type={item.recordType} className="w-4 h-4" />
        </span>
      );
    }
    switch (item.cat) {
      case 'goal':
        return <Target className="w-4 h-4 text-amber-500" />;
      case 'schedule':
        return <Calendar className="w-4 h-4 text-sky-500" />;
      case 'activity':
        return <Activity className="w-4 h-4 text-emerald-500" />;
      case 'file':
        return <FolderOpen className="w-4 h-4 text-slate-500" />;
      default:
        return <Layers className="w-4 h-4 text-violet-500" />;
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          {languageSystem.t('nav_search')}
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          {isAr
            ? 'بحث وتصفية فورية عبر جميع الفئات الـ 20 والأهداف والمواعيد والأنشطة.'
            : 'Unified search and filtering across all 20 record categories, goals, schedules, and activities.'}
        </p>
      </div>

      {/* Search Bar */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2 flex items-center gap-2"
      >
        <Search className="w-4 h-4 text-slate-400 ms-2 shrink-0" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={languageSystem.t('search_placeholder')}
          className="flex-1 bg-transparent py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="px-2.5 py-1.5 rounded-xl text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {languageSystem.t('close')}
          </button>
        )}
      </form>

      {/* Main Scope Filter */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => {
              setCatFilter(t.id);
              if (t.id !== 'all' && t.id !== 'records') setRecordCategory('all');
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
              catFilter === t.id
                ? 'text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
            style={catFilter === t.id ? { backgroundColor: 'var(--zero-accent)' } : undefined}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 20 Record Categories Filter Strip */}
      {(catFilter === 'all' || catFilter === 'records') && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          <button
            onClick={() => setRecordCategory('all')}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold whitespace-nowrap shrink-0 border ${
              recordCategory === 'all'
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 border-transparent'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {isAr ? 'كل الفئات (20)' : 'All Categories (20)'}
          </button>
          {RECORD_CATEGORIES.map((cat) => {
            const active = recordCategory === cat.type;
            return (
              <button
                key={cat.type}
                onClick={() => {
                  setRecordCategory(active ? 'all' : cat.type);
                  setCatFilter('records');
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-medium whitespace-nowrap shrink-0 border transition-colors ${
                  active
                    ? 'text-white border-transparent'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
                style={active ? { backgroundColor: cat.color } : undefined}
              >
                <span style={{ color: active ? '#ffffff' : cat.color }}>
                  <CategoryIcon type={cat.type} className="w-3.5 h-3.5" />
                </span>
                <span>{isAr ? cat.labelAr : cat.labelEn}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Results / Recent */}
      {!query.trim() && recordCategory === 'all' ? (
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>{isAr ? 'عمليات البحث الأخيرة' : 'Recent Searches'}</span>
            </h2>
            {recentQueries.length > 0 && (
              <button
                onClick={() => {
                  searchEngine.clearHistory();
                  setHistoryVersion((v) => v + 1);
                }}
                className="text-xs text-slate-500 hover:text-red-500 inline-flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isAr ? 'مسح السجل' : 'Clear'}</span>
              </button>
            )}
          </div>

          {recentQueries.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isAr
                ? 'اكتب أي كلمة أو اختر فئة من الفئات الـ 20 للعرض الفوري.'
                : 'Type any keyword or pick one of the 20 categories above.'}
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {recentQueries.map((rq) => (
                <button
                  key={rq}
                  onClick={() => setQuery(rq)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {rq}
                </button>
              ))}
            </div>
          )}
        </section>
      ) : results.length === 0 ? (
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
          {isAr ? 'لا توجد نتائج مطابقة.' : 'No matching items found.'}
        </section>
      ) : (
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
          {results.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                if (query.trim()) searchEngine.recordSearchQuery(query);
                item.onOpen();
              }}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-start hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                  {renderHitIcon(item)}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {item.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {item.subtitle}
                  </p>
                </div>
              </div>
              <span className="text-[11px] text-slate-500 font-medium shrink-0">
                {item.meta}
              </span>
            </button>
          ))}
        </section>
      )}
    </div>
  );
};
