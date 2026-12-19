import { loggingSystem } from './loggingSystem';
import {
  FontScale,
  ThemeMode,
  type FontFamilyChoice,
  type FontWeightChoice,
} from '../types/zero';

const THEME_STORAGE_KEY = 'zero_theme_prefs_v2';
const FAVORITE_THEMES_KEY = 'zero_favorite_themes_v1';
const CUSTOM_THEMES_KEY = 'zero_custom_themes_v1';

export type ThemeCategory =
  | 'minimal'
  | 'executive'
  | 'ocean'
  | 'forest'
  | 'sunset'
  | 'nocturne'
  | 'royal'
  | 'nordic'
  | 'custom';

export interface MultiColorTheme {
  id: string;
  nameAr: string;
  nameEn: string;
  category: ThemeCategory;
  colors: string[]; // 2, 3, 4, or 5 hex colors
  useGradientDefault: boolean;
  recommendedMode: 'light' | 'dark';
  isCustom?: boolean;
}

export interface ThemePreset {
  id: string;
  labelAr: string;
  labelEn: string;
  accentHex: string;
  hoverHex: string;
  softRgba: string;
}

export const ACCENT_PRESETS: ThemePreset[] = [
  {
    id: 'cobalt',
    labelAr: 'أزرق كوبالت',
    labelEn: 'Cobalt Blue',
    accentHex: '#2563EB',
    hoverHex: '#1D4ED8',
    softRgba: 'rgba(37, 99, 235, 0.12)',
  },
  {
    id: 'emerald',
    labelAr: 'أخضر زمردي',
    labelEn: 'Emerald',
    accentHex: '#059669',
    hoverHex: '#047857',
    softRgba: 'rgba(5, 150, 105, 0.12)',
  },
  {
    id: 'indigo',
    labelAr: 'نيلي عميق',
    labelEn: 'Deep Indigo',
    accentHex: '#4F46E5',
    hoverHex: '#4338CA',
    softRgba: 'rgba(79, 70, 229, 0.12)',
  },
  {
    id: 'amber',
    labelAr: 'كهرماني ذهبي',
    labelEn: 'Warm Gold',
    accentHex: '#D97706',
    hoverHex: '#B45309',
    softRgba: 'rgba(217, 119, 6, 0.12)',
  },
  {
    id: 'slate',
    labelAr: 'رمادي معدني',
    labelEn: 'Graphite Slate',
    accentHex: '#334155',
    hoverHex: '#1E293B',
    softRgba: 'rgba(51, 65, 85, 0.14)',
  },
];

function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(100, s)) / 100;
  const light = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = light - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hue < 60) {
    r = c;
    g = x;
  } else if (hue < 120) {
    r = x;
    g = c;
  } else if (hue < 180) {
    g = c;
    b = x;
  } else if (hue < 240) {
    g = x;
    b = c;
  } else if (hue < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }
  const toHex = (v: number) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(37, 99, 235, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const CATEGORY_SPEC: Record<
  Exclude<ThemeCategory, 'custom'>,
  {
    nameAr: string;
    nameEn: string;
    hueRanges: [number, number][];
    satRange: [number, number];
    lightRange: [number, number];
    mode: 'light' | 'dark';
    prefixesAr: string[];
    prefixesEn: string[];
  }
> = {
  minimal: {
    nameAr: 'بسيط وهادئ',
    nameEn: 'Minimal',
    hueRanges: [
      [205, 235],
      [175, 200],
    ],
    satRange: [38, 62],
    lightRange: [38, 52],
    mode: 'light',
    prefixesAr: ['نقاء', 'سكون', 'أفق', 'مدار', 'صفاء'],
    prefixesEn: ['Pure', 'Calm', 'Axis', 'Clear', 'Soft'],
  },
  executive: {
    nameAr: 'قيادي احترافي',
    nameEn: 'Executive',
    hueRanges: [
      [210, 245],
      [34, 48],
    ],
    satRange: [55, 82],
    lightRange: [36, 50],
    mode: 'dark',
    prefixesAr: ['قيادة', 'تنفيذي', 'نخبة', 'رصانة', 'إنجاز'],
    prefixesEn: ['Prime', 'Apex', 'Summit', 'Atlas', 'Vanguard'],
  },
  ocean: {
    nameAr: 'محيطي وأزرق',
    nameEn: 'Ocean',
    hueRanges: [[180, 225]],
    satRange: [65, 90],
    lightRange: [40, 56],
    mode: 'light',
    prefixesAr: ['موج', 'مرجان', 'بحر', 'خليج', 'أعماق'],
    prefixesEn: ['Tide', 'Coral', 'Marine', 'Lagoon', 'Deep'],
  },
  forest: {
    nameAr: 'طبيعي وأخضر',
    nameEn: 'Forest',
    hueRanges: [[125, 168]],
    satRange: [52, 82],
    lightRange: [34, 50],
    mode: 'light',
    prefixesAr: ['واحة', 'غابة', 'زمرد', 'نخيل', 'ندى'],
    prefixesEn: ['Oasis', 'Cedar', 'Emerald', 'Moss', 'Canopy'],
  },
  sunset: {
    nameAr: 'دافئ وذهبي',
    nameEn: 'Warm Sunset',
    hueRanges: [
      [14, 48],
      [340, 358],
    ],
    satRange: [68, 92],
    lightRange: [44, 56],
    mode: 'light',
    prefixesAr: ['شفق', 'كهرمان', 'شمس', 'ياقوت', 'رمال'],
    prefixesEn: ['Dusk', 'Amber', 'Solar', 'Canyon', 'Horizon'],
  },
  nocturne: {
    nameAr: 'ليلي عميق',
    nameEn: 'Nocturne',
    hueRanges: [
      [230, 275],
      [165, 195],
    ],
    satRange: [65, 88],
    lightRange: [46, 60],
    mode: 'dark',
    prefixesAr: ['ليل', 'شهاب', 'نيزك', 'أوبسيديان', 'سديم'],
    prefixesEn: ['Obsidian', 'Nocturne', 'Eclipse', 'Shadow', 'Midnight'],
  },
  royal: {
    nameAr: 'ملكي وأنيق',
    nameEn: 'Royal',
    hueRanges: [
      [255, 305],
      [38, 48],
    ],
    satRange: [58, 86],
    lightRange: [42, 56],
    mode: 'dark',
    prefixesAr: ['ملكي', 'تاج', 'أرجوان', 'فخامة', 'عقيق'],
    prefixesEn: ['Regal', 'Crown', 'Velvet', 'Sovereign', 'Amethyst'],
  },
  nordic: {
    nameAr: 'شمالي متوازن',
    nameEn: 'Nordic',
    hueRanges: [[190, 220]],
    satRange: [30, 56],
    lightRange: [42, 54],
    mode: 'light',
    prefixesAr: ['جليد', 'شمال', 'ضباب', 'نسيم', 'فجر'],
    prefixesEn: ['Frost', 'Nord', 'Fjord', 'Mist', 'Aurora'],
  },
};

const CURATED_THEMES: MultiColorTheme[] = [
  {
    id: 'zero-cobalt-command',
    nameAr: 'قيادة كوبالت القياسي',
    nameEn: 'ZERO Cobalt Command',
    category: 'executive',
    colors: ['#2563EB', '#0EA5E9', '#10B981'],
    useGradientDefault: false,
    recommendedMode: 'light',
  },
  {
    id: 'zero-obsidian-emerald',
    nameAr: 'أوبسيديان زمردي',
    nameEn: 'Obsidian Emerald',
    category: 'nocturne',
    colors: ['#10B981', '#06B6D4', '#0F172A', '#34D399'],
    useGradientDefault: true,
    recommendedMode: 'dark',
  },
  {
    id: 'zero-imperial-gold',
    nameAr: 'الذهب التنفيذي',
    nameEn: 'Executive Gold',
    category: 'executive',
    colors: ['#D97706', '#F59E0B', '#1E293B', '#B45309', '#FBBF24'],
    useGradientDefault: true,
    recommendedMode: 'dark',
  },
  {
    id: 'zero-nordic-slate',
    nameAr: 'الشمال المعدني',
    nameEn: 'Nordic Slate',
    category: 'nordic',
    colors: ['#0284C7', '#334155'],
    useGradientDefault: false,
    recommendedMode: 'light',
  },
];

function buildProceduralThemes(targetCount = 1080): MultiColorTheme[] {
  const list: MultiColorTheme[] = [...CURATED_THEMES];
  const categories = Object.keys(CATEGORY_SPEC) as Exclude<ThemeCategory, 'custom'>[];
  const colorCounts: (2 | 3 | 4 | 5)[] = [2, 3, 4, 5];

  let idx = 0;
  while (list.length < targetCount) {
    const cat = categories[idx % categories.length];
    const spec = CATEGORY_SPEC[cat];
    const paletteCount = colorCounts[Math.floor(idx / categories.length) % colorCounts.length];
    const range = spec.hueRanges[idx % spec.hueRanges.length];

    const stepFrac = ((idx * 37) % 100) / 100;
    const baseHue = range[0] + stepFrac * (range[1] - range[0]);
    const sat = spec.satRange[0] + (((idx * 19) % 100) / 100) * (spec.satRange[1] - spec.satRange[0]);
    const light =
      spec.lightRange[0] + (((idx * 29) % 100) / 100) * (spec.lightRange[1] - spec.lightRange[0]);

    const offsets =
      paletteCount === 2
        ? [0, 32]
        : paletteCount === 3
        ? [0, 34, 150]
        : paletteCount === 4
        ? [0, 28, 138, 210]
        : [0, 24, 95, 165, 225];

    const colors = offsets.map((off, ci) =>
      hslToHex(
        baseHue + off,
        Math.max(25, Math.min(92, sat - ci * 4)),
        Math.max(30, Math.min(62, light + (ci % 2 === 0 ? 0 : 6)))
      )
    );

    const pIdx = idx % spec.prefixesAr.length;
    const num = Math.floor(idx / categories.length) + 1;

    list.push({
      id: `thm-${cat}-${paletteCount}c-${num}`,
      nameAr: `${spec.prefixesAr[pIdx]} ${spec.nameAr} ${num}`,
      nameEn: `${spec.prefixesEn[pIdx]} ${spec.nameEn} ${num}`,
      category: cat,
      colors,
      useGradientDefault: idx % 3 === 0,
      recommendedMode: spec.mode,
    });
    idx++;
  }
  return list;
}

export interface ThemePreferences {
  mode: ThemeMode;
  activeThemeId: string;
  accentColor: string;
  paletteColors: string[];
  useGradient: boolean;
  fontScale: FontScale;
  fontFamily: FontFamilyChoice;
  fontWeight: FontWeightChoice;
}

const FONT_FAMILY_CSS: Record<FontFamilyChoice, string> = {
  ibm: '"IBM Plex Sans Arabic", "Plus Jakarta Sans", system-ui, sans-serif',
  cairo: '"Cairo", "Plus Jakarta Sans", system-ui, sans-serif',
  tajawal: '"Tajawal", "DM Sans", system-ui, sans-serif',
  jakarta: '"Plus Jakarta Sans", "IBM Plex Sans Arabic", system-ui, sans-serif',
  dmsans: '"DM Sans", "Cairo", system-ui, sans-serif',
};

class ThemeEngine {
  private prefs: ThemePreferences = {
    mode: ThemeMode.LIGHT,
    activeThemeId: 'zero-cobalt-command',
    accentColor: '#2563EB',
    paletteColors: ['#2563EB', '#0EA5E9', '#10B981'],
    useGradient: false,
    fontScale: FontScale.MD,
    fontFamily: 'ibm',
    fontWeight: '400',
  };
  private allThemes: MultiColorTheme[] = buildProceduralThemes(1080);
  private customThemes: MultiColorTheme[] = [];
  private favoriteIds = new Set<string>(['zero-cobalt-command', 'zero-obsidian-emerald', 'zero-imperial-gold']);
  private previewTheme: MultiColorTheme | null = null;
  private customPresets: ThemePreset[] = [...ACCENT_PRESETS];
  private listeners = new Set<() => void>();

  public init(override?: Partial<ThemePreferences>): void {
    try {
      const raw = localStorage.getItem(THEME_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ThemePreferences>;
        this.prefs = { ...this.prefs, ...parsed };
      }
      const favRaw = localStorage.getItem(FAVORITE_THEMES_KEY);
      if (favRaw) {
        const favArr = JSON.parse(favRaw) as string[];
        if (Array.isArray(favArr)) {
          this.favoriteIds = new Set(favArr);
        }
      }
      const custRaw = localStorage.getItem(CUSTOM_THEMES_KEY);
      if (custRaw) {
        const custArr = JSON.parse(custRaw) as MultiColorTheme[];
        if (Array.isArray(custArr)) {
          this.customThemes = custArr;
        }
      }
      if (override) {
        this.prefs = { ...this.prefs, ...override };
      }
    } catch {
      // Keep default
    }
    this.applyToDom();
    if (typeof window !== 'undefined' && window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
        if (this.prefs.mode === ThemeMode.SYSTEM) {
          this.applyToDom();
          this.notify();
        }
      });
    }
  }

  public getAllThemes(): MultiColorTheme[] {
    return [...this.customThemes, ...this.allThemes];
  }

  public getThemeById(id: string): MultiColorTheme | undefined {
    return this.customThemes.find((t) => t.id === id) || this.allThemes.find((t) => t.id === id);
  }

  public getFavoriteIds(): Set<string> {
    return this.favoriteIds;
  }

  public isFavorite(id: string): boolean {
    return this.favoriteIds.has(id);
  }

  public toggleFavorite(id: string): void {
    if (this.favoriteIds.has(id)) {
      this.favoriteIds.delete(id);
    } else {
      this.favoriteIds.add(id);
    }
    try {
      localStorage.setItem(FAVORITE_THEMES_KEY, JSON.stringify(Array.from(this.favoriteIds)));
    } catch {
      // Ignore
    }
    this.notify();
  }

  public setPreviewTheme(theme: MultiColorTheme | null): void {
    this.previewTheme = theme;
    this.applyToDom();
    this.notify();
  }

  public getPreviewTheme(): MultiColorTheme | null {
    return this.previewTheme;
  }

  public applyMultiColorTheme(theme: MultiColorTheme, applyMode = false): void {
    this.previewTheme = null;
    this.prefs = {
      ...this.prefs,
      activeThemeId: theme.id,
      accentColor: theme.colors[0] || '#2563EB',
      paletteColors: theme.colors,
      useGradient: theme.useGradientDefault,
      mode: applyMode
        ? theme.recommendedMode === 'dark'
          ? ThemeMode.DARK
          : ThemeMode.LIGHT
        : this.prefs.mode,
    };
    this.persist();
    this.applyToDom();
    loggingSystem.log('info', 'ThemeEngine', `Applied multi-color theme ${theme.id}`);
    this.notify();
  }

  public createCustomTheme(params: {
    name: string;
    colors: string[];
    useGradient: boolean;
    recommendedMode: 'light' | 'dark';
  }): MultiColorTheme {
    const cleanColors = params.colors.slice(0, 5);
    while (cleanColors.length < 2) {
      cleanColors.push('#0EA5E9');
    }
    const created: MultiColorTheme = {
      id: `custom-${Date.now()}`,
      nameAr: params.name.trim() || 'ثيم مخصص',
      nameEn: params.name.trim() || 'Custom Theme',
      category: 'custom',
      colors: cleanColors,
      useGradientDefault: params.useGradient,
      recommendedMode: params.recommendedMode,
      isCustom: true,
    };
    this.customThemes = [created, ...this.customThemes];
    try {
      localStorage.setItem(CUSTOM_THEMES_KEY, JSON.stringify(this.customThemes));
    } catch {
      // Ignore
    }
    this.applyMultiColorTheme(created, true);
    return created;
  }

  public deleteCustomTheme(id: string): void {
    this.customThemes = this.customThemes.filter((t) => t.id !== id);
    try {
      localStorage.setItem(CUSTOM_THEMES_KEY, JSON.stringify(this.customThemes));
    } catch {
      // Ignore
    }
    this.notify();
  }

  public registerThemePreset(preset: ThemePreset): void {
    if (!this.customPresets.some((p) => p.id === preset.id)) {
      this.customPresets.push(preset);
      this.notify();
    }
  }

  public getPresets(): ThemePreset[] {
    return this.customPresets;
  }

  public getPreferences(): ThemePreferences {
    return this.prefs;
  }

  public setThemeMode(mode: ThemeMode): void {
    this.prefs = { ...this.prefs, mode };
    this.persist();
    this.applyToDom();
    loggingSystem.log('info', 'ThemeEngine', `Theme mode changed to ${mode}`);
    this.notify();
  }

  public setAccentColor(accentHex: string): void {
    this.prefs = {
      ...this.prefs,
      accentColor: accentHex,
      paletteColors: [accentHex, ...this.prefs.paletteColors.slice(1)],
    };
    this.persist();
    this.applyToDom();
    loggingSystem.log('info', 'ThemeEngine', `Accent color updated to ${accentHex}`);
    this.notify();
  }

  public setUseGradient(useGradient: boolean): void {
    this.prefs = { ...this.prefs, useGradient };
    this.persist();
    this.applyToDom();
    this.notify();
  }

  public setFontScale(fontScale: FontScale): void {
    this.prefs = { ...this.prefs, fontScale };
    this.persist();
    this.applyToDom();
    this.notify();
  }

  public setFontFamily(fontFamily: FontFamilyChoice): void {
    this.prefs = { ...this.prefs, fontFamily };
    this.persist();
    this.applyToDom();
    this.notify();
  }

  public setFontWeight(fontWeight: FontWeightChoice): void {
    this.prefs = { ...this.prefs, fontWeight };
    this.persist();
    this.applyToDom();
    this.notify();
  }

  public isResolvedDark(): boolean {
    if (this.previewTheme) {
      return this.previewTheme.recommendedMode === 'dark';
    }
    if (this.prefs.mode === ThemeMode.DARK) return true;
    if (this.prefs.mode === ThemeMode.LIGHT) return false;
    return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  }

  public getActivePalette(): string[] {
    return this.previewTheme ? this.previewTheme.colors : this.prefs.paletteColors;
  }

  private applyToDom(): void {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const dark = this.isResolvedDark();
    root.classList.toggle('dark', dark);

    const activeColors = this.previewTheme ? this.previewTheme.colors : this.prefs.paletteColors;
    const primary = activeColors[0] || this.prefs.accentColor || '#2563EB';
    const c2 = activeColors[1] || primary;
    const c3 = activeColors[2] || c2;
    const c4 = activeColors[3] || c3;
    const c5 = activeColors[4] || c4;

    const preset = this.customPresets.find((p) => p.accentHex === primary);
    root.style.setProperty('--zero-accent', primary);
    root.style.setProperty('--zero-accent-2', c2);
    root.style.setProperty('--zero-accent-3', c3);
    root.style.setProperty('--zero-accent-4', c4);
    root.style.setProperty('--zero-accent-5', c5);
    root.style.setProperty('--zero-accent-hover', preset?.hoverHex || primary);
    root.style.setProperty('--zero-accent-soft', hexToRgba(primary, 0.14));

    const gradActive = this.previewTheme ? this.previewTheme.useGradientDefault : this.prefs.useGradient;
    root.style.setProperty(
      '--zero-gradient',
      gradActive ? `linear-gradient(135deg, ${primary}, ${c2})` : primary
    );

    const scaleMap: Record<FontScale, string> = {
      [FontScale.SM]: '0.92',
      [FontScale.MD]: '1',
      [FontScale.LG]: '1.1',
    };
    root.style.setProperty('--zero-font-scale', scaleMap[this.prefs.fontScale] || '1');
    root.style.setProperty('--zero-font-family', FONT_FAMILY_CSS[this.prefs.fontFamily] || FONT_FAMILY_CSS.ibm);
    root.style.setProperty('--zero-font-weight', this.prefs.fontWeight || '400');

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', dark ? '#0B1120' : '#F8FAFC');
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(this.prefs));
    } catch {
      // Ignore
    }
  }

  public subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  private notify(): void {
    this.listeners.forEach((cb) => cb());
  }
}

export const themeEngine = new ThemeEngine();
