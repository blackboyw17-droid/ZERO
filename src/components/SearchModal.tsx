import React, { useMemo, useState } from 'react';
import { Search, X, FileText, Calendar, CheckSquare, Layers } from 'lucide-react';
import { searchEngine, type SearchResultItem } from '../core/searchEngine';
import { languageSystem } from '../core/languageSystem';
import { ScreenRoute, type ImportedFile, type LifeRecord, type ScheduleItem } from '../types/zero';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  records: LifeRecord[];
  schedules: ScheduleItem[];
  files: ImportedFile[];
  onNavigate: (route: ScreenRoute, moduleFilter?: string) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  open,
  onClose,
  records,
  schedules,
  files,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | 'record' | 'schedule' | 'file' | 'module'>('all');
  const [dateFilter, setDateFilter] = useState('');
  const isAr = languageSystem.isRTL();

  const results = useMemo(
    () =>
      searchEngine.search({
        query,
        records,
        schedules,
        files,
        kindFilter,
        dateFilter: dateFilter || undefined,
      }),
    [query, records, schedules, files, kindFilter, dateFilter]
  );

  const suggestions = useMemo(
    () => searchEngine.getSuggestions(query, records, schedules),
    [query, records, schedules]
  );

  if (!open) return null;

  const handleSelect = (item: SearchResultItem) => {
    searchEngine.recordSearchQuery(query);
    if (item.kind === 'schedule') onNavigate(ScreenRoute.SCHEDULE);
    else if (item.kind === 'file') onNavigate(ScreenRoute.VAULT_FILES);
    else if (item.kind === 'module') onNavigate(ScreenRoute.MODULES, item.id);
    else onNavigate(ScreenRoute.MODULES);
    onClose();
  };

  const renderIcon = (kind: SearchResultItem['kind']) => {
    if (kind === 'schedule') return <Calendar className="w-4 h-4 text-blue-600 dark:text-blue-400" />;
    if (kind === 'file') return <FileText className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
    if (kind === 'module') return <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />;
    return <CheckSquare className="w-4 h-4 text-slate-600 dark:text-slate-300" />;
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-start justify-center p-4 pt-12 md:pt-20"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-5 h-5 text-slate-400 shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={languageSystem.t('search_placeholder')}
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            onClick={onClose}
            aria-label={languageSystem.t('close')}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-50 dark:bg-slate-950/50 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-1 overflow-x-auto">
            {(['all', 'record', 'schedule', 'file', 'module'] as const).map((k) => (
              <button
                key={k}
                onClick={() => setKindFilter(k)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                  kindFilter === k
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                }`}
              >
                {k === 'all'
                  ? isAr ? 'الكل' : 'All'
                  : k === 'record'
                  ? isAr ? 'السجلات' : 'Records'
                  : k === 'schedule'
                  ? isAr ? 'الجدول' : 'Schedule'
                  : k === 'file'
                  ? isAr ? 'الملفات' : 'Files'
                  : isAr ? 'الأقسام' : 'Modules'}
              </button>
            ))}
          </div>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label={isAr ? 'تصفية بالتاريخ' : 'Filter by date'}
            className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300"
          />
        </div>

        <div className="max-h-[60vh] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {!query.trim() && suggestions.length > 0 && (
            <div className="p-4 space-y-2">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {isAr ? 'عمليات بحث مقترحة' : 'Suggested queries'}
              </p>
              <div className="flex flex-wrap gap-2">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    onClick={() => setQuery(s)}
                    className="px-3 py-1.5 rounded-lg text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {query.trim() && results.length === 0 && (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              {isAr ? 'لم يتم العثور على نتائج مطابقة.' : 'No matching results found.'}
            </div>
          )}

          {results.map((item) => (
            <button
              key={`${item.kind}_${item.id}`}
              onClick={() => handleSelect(item)}
              className="w-full flex items-center gap-3 px-4 py-3 text-start hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
            >
              <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                {renderIcon(item.kind)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                  {item.title}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {item.category} · {item.subtitle}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
