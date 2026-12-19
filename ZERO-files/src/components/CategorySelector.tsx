import React, { useMemo, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { getRecordCategoryMeta, RECORD_CATEGORIES } from '../core/recordCategories';
import { languageSystem } from '../core/languageSystem';
import { CategoryIcon } from './CategoryBadge';
import type { RecordType } from '../types/zero';

interface CategorySelectorProps {
  value: RecordType;
  onChange: (next: RecordType) => void;
  onSuggestModule?: (moduleId: string) => void;
}

export const CategorySelector: React.FC<CategorySelectorProps> = ({
  value,
  onChange,
  onSuggestModule,
}) => {
  const isAr = languageSystem.isRTL();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selectedMeta = getRecordCategoryMeta(value);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return RECORD_CATEGORIES;
    return RECORD_CATEGORIES.filter(
      (c) =>
        c.labelAr.toLowerCase().includes(q) ||
        c.labelEn.toLowerCase().includes(q) ||
        c.type.toLowerCase().includes(q) ||
        c.keywords.some((k) => k.toLowerCase().includes(q))
    );
  }, [query]);

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 flex items-center justify-between gap-2 text-start transition-colors hover:border-slate-300 dark:hover:border-slate-600"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
            style={{ backgroundColor: `${selectedMeta.color}1C`, color: selectedMeta.color }}
          >
            <CategoryIcon type={selectedMeta.type} className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
              {isAr ? selectedMeta.labelAr : selectedMeta.labelEn}
            </p>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
              {isAr ? selectedMeta.descAr : selectedMeta.descEn}
            </p>
          </div>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-2.5 space-y-2.5">
          <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={languageSystem.t('search_categories')}
              className="flex-1 bg-transparent text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {filtered.length === 0 ? (
            <p className="text-center text-xs text-slate-500 py-4">
              {isAr ? 'لا توجد فئة مطابقة' : 'No matching category'}
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-56 overflow-y-auto pr-0.5">
              {filtered.map((cat) => {
                const active = cat.type === value;
                return (
                  <button
                    key={cat.type}
                    type="button"
                    onClick={() => {
                      onChange(cat.type);
                      onSuggestModule?.(cat.defaultModuleId);
                      setOpen(false);
                    }}
                    className={`p-2 rounded-xl border text-start flex items-center gap-2 transition-colors ${
                      active
                        ? 'bg-white dark:bg-slate-900 border-slate-900 dark:border-slate-200 shadow-sm'
                        : 'bg-white/70 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:bg-white dark:hover:bg-slate-900'
                    }`}
                  >
                    <span
                      className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${cat.color}1C`, color: cat.color }}
                    >
                      <CategoryIcon type={cat.type} className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-200 truncate flex-1">
                      {isAr ? cat.labelAr : cat.labelEn}
                    </span>
                    {active && <Check className="w-3 h-3 text-slate-700 dark:text-slate-200 shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
