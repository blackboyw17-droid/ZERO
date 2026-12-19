import React, { useMemo, useState } from 'react';
import {
  Search,
  Heart,
  Eye,
  Check,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  themeEngine,
  type MultiColorTheme,
  type ThemeCategory,
} from '../core/themeEngine';
import { languageSystem } from '../core/languageSystem';
import {
  FontScale,
  ThemeMode,
  type FontFamilyChoice,
  type FontWeightChoice,
} from '../types/zero';

interface ThemeStudioViewProps {
  onSyncPrefs?: () => void;
}

export const ThemeStudioView: React.FC<ThemeStudioViewProps> = ({ onSyncPrefs }) => {
  const isAr = languageSystem.isRTL();
  const allThemes = themeEngine.getAllThemes();
  const prefs = themeEngine.getPreferences();
  const favIds = themeEngine.getFavoriteIds();
  const previewTheme = themeEngine.getPreviewTheme();

  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState<'all' | 'favorites' | ThemeCategory>('all');
  const [colorCountFilter, setColorCountFilter] = useState<0 | 2 | 3 | 4 | 5>(0);
  const [visibleLimit, setVisibleLimit] = useState(36);

  // Custom theme builder state
  const [builderOpen, setBuilderOpen] = useState(false);
  const [cName, setCName] = useState('');
  const [cCount, setCCount] = useState<2 | 3 | 4 | 5>(3);
  const [cColors, setCColors] = useState<string[]>(['#2563EB', '#0EA5E9', '#10B981', '#F59E0B', '#6366F1']);
  const [cGradient, setCGradient] = useState(true);
  const [cMode, setCMode] = useState<'light' | 'dark'>('dark');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allThemes.filter((t) => {
      if (catFilter === 'favorites' && !favIds.has(t.id)) return false;
      if (catFilter !== 'all' && catFilter !== 'favorites' && t.category !== catFilter) return false;
      if (colorCountFilter !== 0 && t.colors.length !== colorCountFilter) return false;
      if (q) {
        const hit =
          t.nameAr.toLowerCase().includes(q) ||
          t.nameEn.toLowerCase().includes(q) ||
          t.colors.some((c) => c.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [allThemes, catFilter, colorCountFilter, query, favIds]);

  const displayed = filtered.slice(0, visibleLimit);

  const handleApplyTheme = (theme: MultiColorTheme) => {
    themeEngine.applyMultiColorTheme(theme, false);
    onSyncPrefs?.();
  };

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    themeEngine.createCustomTheme({
      name: cName || (isAr ? 'ثيم مخصص' : 'Custom Palette'),
      colors: cColors.slice(0, cCount),
      useGradient: cGradient,
      recommendedMode: cMode,
    });
    onSyncPrefs?.();
    setBuilderOpen(false);
    setCName('');
  };

  return (
    <div className="space-y-5">
      {/* Live Preview Banner */}
      {previewTheme && (
        <div className="rounded-2xl p-3.5 text-white flex flex-wrap items-center justify-between gap-3 shadow-lg" style={{ background: 'var(--zero-gradient)' }}>
          <div className="text-xs font-semibold">
            {isAr
              ? `معاينة مباشرة: ${previewTheme.nameAr}`
              : `Live Preview: ${previewTheme.nameEn}`}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleApplyTheme(previewTheme)}
              className="px-3.5 py-1.5 rounded-xl bg-white text-slate-900 text-xs font-bold"
            >
              {isAr ? 'تطبيق الثيم' : 'Apply Theme'}
            </button>
            <button
              onClick={() => themeEngine.setPreviewTheme(null)}
              className="px-3 py-1.5 rounded-xl bg-black/25 text-white text-xs font-medium"
            >
              {languageSystem.t('cancel')}
            </button>
          </div>
        </div>
      )}

      {/* Mode, Gradient & Typography Controls */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {languageSystem.t('theme_studio')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {allThemes.length.toLocaleString()} {isAr ? 'ثيم متاح (من 2 إلى 5 ألوان)' : 'themes available (2–5 color palettes)'}
            </p>
          </div>

          <button
            onClick={() => setBuilderOpen((v) => !v)}
            className="min-h-[38px] px-3.5 rounded-xl text-xs font-semibold text-white inline-flex items-center gap-1.5"
            style={{ background: 'var(--zero-gradient)' }}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isAr ? 'إنشاء ثيم مخصص' : 'Create Custom Theme'}</span>
          </button>
        </div>

        {/* Custom Theme Creator */}
        {builderOpen && (
          <form
            onSubmit={handleCreateCustom}
            className="rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 p-4 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                required
                value={cName}
                onChange={(e) => setCName(e.target.value)}
                placeholder={isAr ? 'اسم الثيم المخصص' : 'Custom theme name'}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              />
              <select
                value={cCount}
                onChange={(e) => setCCount(Number(e.target.value) as 2 | 3 | 4 | 5)}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              >
                <option value={2}>{isAr ? 'لونان (2 ألوان)' : '2 Colors'}</option>
                <option value={3}>{isAr ? '3 ألوان' : '3 Colors'}</option>
                <option value={4}>{isAr ? '4 ألوان' : '4 Colors'}</option>
                <option value={5}>{isAr ? '5 ألوان' : '5 Colors'}</option>
              </select>
              <select
                value={cMode}
                onChange={(e) => setCMode(e.target.value as 'light' | 'dark')}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              >
                <option value="light">{languageSystem.t('theme_light')}</option>
                <option value="dark">{languageSystem.t('theme_dark')}</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {Array.from({ length: cCount }).map((_, idx) => (
                <label key={idx} className="flex items-center gap-2 text-xs">
                  <input
                    type="color"
                    value={cColors[idx]}
                    onChange={(e) => {
                      const next = [...cColors];
                      next[idx] = e.target.value;
                      setCColors(next);
                    }}
                    className="w-8 h-8 rounded-lg cursor-pointer border-0 bg-transparent"
                  />
                  <span className="font-mono-tabular text-[11px]">{cColors[idx]}</span>
                </label>
              ))}

              <label className="flex items-center gap-2 text-xs ms-auto">
                <input
                  type="checkbox"
                  checked={cGradient}
                  onChange={(e) => setCGradient(e.target.checked)}
                />
                <span>{isAr ? 'تفعيل التدرج اللوني' : 'Enable Gradient'}</span>
              </label>
            </div>

            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white"
              style={{ backgroundColor: cColors[0] }}
            >
              {isAr ? 'حفظ وتطبيق الثيم' : 'Save & Apply Theme'}
            </button>
          </form>
        )}

        {/* Mode, Gradient & Typography Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div className="space-y-1.5">
            <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {languageSystem.t('theme_mode')}
            </label>
            <div className="grid grid-cols-3 gap-1">
              {([ThemeMode.LIGHT, ThemeMode.DARK, ThemeMode.SYSTEM] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => {
                    themeEngine.setThemeMode(m);
                    onSyncPrefs?.();
                  }}
                  className={`py-2 rounded-xl text-xs font-medium border ${
                    prefs.mode === m
                      ? 'text-white border-transparent'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                  style={prefs.mode === m ? { backgroundColor: 'var(--zero-accent)' } : undefined}
                >
                  {languageSystem.t(`theme_${m}`)}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {isAr ? 'نوع الخط' : 'Font Family'}
            </label>
            <select
              value={prefs.fontFamily}
              onChange={(e) => themeEngine.setFontFamily(e.target.value as FontFamilyChoice)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
            >
              <option value="ibm">IBM Plex Sans Arabic</option>
              <option value="cairo">Cairo</option>
              <option value="tajawal">Tajawal</option>
              <option value="jakarta">Plus Jakarta Sans</option>
              <option value="dmsans">DM Sans</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {languageSystem.t('font_size')} · {isAr ? 'الوزن' : 'Weight'}
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              <select
                value={prefs.fontScale}
                onChange={(e) => {
                  themeEngine.setFontScale(e.target.value as FontScale);
                  onSyncPrefs?.();
                }}
                className="px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              >
                <option value={FontScale.SM}>SM</option>
                <option value={FontScale.MD}>MD</option>
                <option value={FontScale.LG}>LG</option>
              </select>
              <select
                value={prefs.fontWeight}
                onChange={(e) => themeEngine.setFontWeight(e.target.value as FontWeightChoice)}
                className="px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              >
                <option value="400">400</option>
                <option value="500">500</option>
                <option value="600">600</option>
                <option value="700">700</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {isAr ? 'التدرج اللوني الاختياري' : 'Optional Gradients'}
            </label>
            <button
              onClick={() => themeEngine.setUseGradient(!prefs.useGradient)}
              className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium flex items-center justify-between"
            >
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--zero-accent)' }} />
                <span>{prefs.useGradient ? (isAr ? 'مفعّل' : 'Enabled') : isAr ? 'مسطح' : 'Solid'}</span>
              </span>
              <span
                className="w-8 h-3 rounded-full"
                style={{ background: 'var(--zero-gradient)' }}
              />
            </button>
          </div>
        </div>
      </section>

      {/* Search & Filters for 1,080+ Themes */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleLimit(36);
              }}
              placeholder={isAr ? 'ابحث باسم الثيم أو كود اللون (#)...' : 'Search theme name or hex (#)...'}
              className="w-full ps-9 pe-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {([0, 2, 3, 4, 5] as const).map((cnt) => (
              <button
                key={cnt}
                onClick={() => setColorCountFilter(cnt)}
                className={`px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap ${
                  colorCountFilter === cnt
                    ? 'text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
                style={colorCountFilter === cnt ? { backgroundColor: 'var(--zero-accent)' } : undefined}
              >
                {cnt === 0 ? (isAr ? 'كل الألوان' : 'Any') : `${cnt} ${isAr ? 'ألوان' : 'colors'}`}
              </button>
            ))}
          </div>
        </div>

        {/* Categories */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {[
            { id: 'all' as const, label: isAr ? `الكل (${allThemes.length})` : `All (${allThemes.length})` },
            { id: 'favorites' as const, label: isAr ? `المفضلة (${favIds.size})` : `Favorites (${favIds.size})` },
            { id: 'executive' as const, label: isAr ? 'قيادي' : 'Executive' },
            { id: 'minimal' as const, label: isAr ? 'بسيط' : 'Minimal' },
            { id: 'ocean' as const, label: isAr ? 'محيطي' : 'Ocean' },
            { id: 'forest' as const, label: isAr ? 'طبيعي' : 'Forest' },
            { id: 'sunset' as const, label: isAr ? 'دافئ' : 'Sunset' },
            { id: 'nocturne' as const, label: isAr ? 'ليلي' : 'Nocturne' },
            { id: 'royal' as const, label: isAr ? 'ملكي' : 'Royal' },
            { id: 'nordic' as const, label: isAr ? 'شمالي' : 'Nordic' },
            { id: 'custom' as const, label: isAr ? 'مخصص' : 'Custom' },
          ].map((c) => (
            <button
              key={c.id}
              onClick={() => {
                setCatFilter(c.id);
                setVisibleLimit(36);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
                catFilter === c.id
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* Themes Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {displayed.map((theme) => {
            const isActive = prefs.activeThemeId === theme.id;
            const isFav = favIds.has(theme.id);
            return (
              <div
                key={theme.id}
                className={`rounded-2xl border p-3.5 space-y-2.5 transition-colors ${
                  isActive
                    ? 'border-2 bg-slate-50 dark:bg-slate-800/40'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/50'
                }`}
                style={isActive ? { borderColor: theme.colors[0] } : undefined}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {isAr ? theme.nameAr : theme.nameEn}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {theme.colors.length} {isAr ? 'ألوان' : 'colors'} · {theme.category}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => themeEngine.toggleFavorite(theme.id)}
                      aria-label="Favorite"
                      className={`p-1.5 rounded-lg ${
                        isFav ? 'text-rose-500' : 'text-slate-400 hover:text-slate-600'
                      }`}
                    >
                      <Heart className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} />
                    </button>
                    {theme.isCustom && (
                      <button
                        onClick={() => themeEngine.deleteCustomTheme(theme.id)}
                        aria-label="Delete"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Multi-Color Swatches Strip */}
                <div className="flex h-6 rounded-xl overflow-hidden border border-slate-200/70 dark:border-slate-700/70">
                  {theme.colors.map((hex, i) => (
                    <div
                      key={`${theme.id}-${i}`}
                      className="flex-1 h-full"
                      style={{ backgroundColor: hex }}
                      title={hex}
                    />
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => themeEngine.setPreviewTheme(theme)}
                    className="flex-1 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center justify-center gap-1 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{isAr ? 'معاينة' : 'Preview'}</span>
                  </button>
                  <button
                    onClick={() => handleApplyTheme(theme)}
                    className="flex-1 py-1.5 rounded-xl text-white text-xs font-semibold inline-flex items-center justify-center gap-1"
                    style={{ backgroundColor: theme.colors[0] }}
                  >
                    {isActive && <Check className="w-3.5 h-3.5" />}
                    <span>{isActive ? (isAr ? 'مفعّل' : 'Active') : isAr ? 'تطبيق' : 'Apply'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {filtered.length > visibleLimit && (
          <div className="text-center pt-2">
            <button
              onClick={() => setVisibleLimit((v) => v + 36)}
              className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {isAr
                ? `عرض المزيد (${filtered.length - visibleLimit} ثيم متبقي)`
                : `Load More (${filtered.length - visibleLimit} remaining)`}
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
