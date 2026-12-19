import type {
  CustomHomeWidget,
  HomeLayoutPreset,
  HomeSectionConfig,
  HomeSectionId,
  WidgetSize,
} from '../types/zero';

const LAYOUTS_KEY = 'zero_home_layouts_v1';
const ACTIVE_LAYOUT_KEY = 'zero_active_layout_v1';

export const DEFAULT_SECTIONS: HomeSectionConfig[] = [
  { id: 'daily_summary', visible: true, size: 'standard', order: 0 },
  { id: 'kpi_grid', visible: true, size: 'standard', order: 1 },
  { id: 'focus_center', visible: true, size: 'standard', order: 2 },
  { id: 'smart_insights', visible: true, size: 'standard', order: 3 },
  { id: 'calendar_widget', visible: true, size: 'standard', order: 4 },
  { id: 'analytics_widget', visible: true, size: 'standard', order: 5 },
  { id: 'goals_widget', visible: true, size: 'standard', order: 6 },
  { id: 'tasks_activities', visible: true, size: 'standard', order: 7 },
  { id: 'custom_widgets', visible: true, size: 'standard', order: 8 },
  { id: 'active_modules', visible: true, size: 'compact', order: 9 },
];

export const DEFAULT_PINNED_STATS = [
  'completion_rate',
  'tasks_completed',
  'tasks_remaining',
  'tasks_overdue',
  'active_goals',
  'activity_time',
  'focus_sessions',
  'study_time',
  'fitness_time',
];

function createDefaultLayouts(): HomeLayoutPreset[] {
  return [
    {
      id: 'command-default',
      name: 'Command Center',
      sections: DEFAULT_SECTIONS.map((s) => ({ ...s })),
      customWidgets: [],
      pinnedStats: [...DEFAULT_PINNED_STATS],
      updatedAtMs: Date.now(),
    },
    {
      id: 'deep-focus-preset',
      name: 'Deep Focus',
      sections: DEFAULT_SECTIONS.map((s) => ({
        ...s,
        visible: ['daily_summary', 'focus_center', 'tasks_activities', 'goals_widget'].includes(s.id),
      })),
      customWidgets: [],
      pinnedStats: ['completion_rate', 'focus_sessions', 'study_time', 'active_goals'],
      updatedAtMs: Date.now(),
    },
  ];
}

class HomeLayoutEngine {
  private ownerId = 'local';
  private layouts: HomeLayoutPreset[] = createDefaultLayouts();
  private activeId = 'command-default';
  private previewLayout: HomeLayoutPreset | null = null;
  private listeners = new Set<() => void>();

  public init(ownerId = 'local'): void {
    this.ownerId = ownerId;
    try {
      const raw = localStorage.getItem(`${LAYOUTS_KEY}_${ownerId}`);
      if (raw) {
        const parsed = JSON.parse(raw) as HomeLayoutPreset[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.layouts = parsed.map((l) => this.normalizePreset(l));
        } else {
          this.layouts = createDefaultLayouts();
        }
      } else {
        this.layouts = createDefaultLayouts();
      }
      const activeRaw = localStorage.getItem(`${ACTIVE_LAYOUT_KEY}_${ownerId}`);
      if (activeRaw && this.layouts.some((l) => l.id === activeRaw)) {
        this.activeId = activeRaw;
      } else {
        this.activeId = this.layouts[0].id;
      }
    } catch {
      this.layouts = createDefaultLayouts();
      this.activeId = this.layouts[0].id;
    }
    this.notify();
  }

  private normalizePreset(preset: HomeLayoutPreset): HomeLayoutPreset {
    const existingIds = new Set(preset.sections.map((s) => s.id));
    const merged = [...preset.sections];
    for (const def of DEFAULT_SECTIONS) {
      if (!existingIds.has(def.id)) {
        merged.push({ ...def, order: merged.length });
      }
    }
    return {
      ...preset,
      sections: merged.sort((a, b) => a.order - b.order),
      customWidgets: preset.customWidgets || [],
      pinnedStats: preset.pinnedStats?.length ? preset.pinnedStats : [...DEFAULT_PINNED_STATS],
    };
  }

  public getLayouts(): HomeLayoutPreset[] {
    return this.layouts;
  }

  public getActiveLayout(): HomeLayoutPreset {
    if (this.previewLayout) return this.previewLayout;
    return this.layouts.find((l) => l.id === this.activeId) || this.layouts[0];
  }

  public isPreviewing(): boolean {
    return this.previewLayout !== null;
  }

  public setPreviewLayout(draft: HomeLayoutPreset | null): void {
    this.previewLayout = draft;
    this.notify();
  }

  public switchLayout(id: string): void {
    if (!this.layouts.some((l) => l.id === id)) return;
    this.activeId = id;
    this.previewLayout = null;
    this.persist();
    this.notify();
  }

  public saveLayoutDraft(draft: HomeLayoutPreset): void {
    this.previewLayout = null;
    const normalized = this.normalizePreset({ ...draft, updatedAtMs: Date.now() });
    const exists = this.layouts.some((l) => l.id === normalized.id);
    this.layouts = exists
      ? this.layouts.map((l) => (l.id === normalized.id ? normalized : l))
      : [...this.layouts, normalized];
    this.activeId = normalized.id;
    this.persist();
    this.notify();
  }

  public createNewLayout(name: string): HomeLayoutPreset {
    const current = this.getActiveLayout();
    const created: HomeLayoutPreset = {
      id: `layout_${Date.now()}`,
      name: name.trim() || 'Custom Layout',
      sections: current.sections.map((s) => ({ ...s })),
      customWidgets: current.customWidgets.map((w) => ({ ...w })),
      pinnedStats: [...current.pinnedStats],
      updatedAtMs: Date.now(),
    };
    this.layouts = [...this.layouts, created];
    this.activeId = created.id;
    this.persist();
    this.notify();
    return created;
  }

  public toggleSectionVisibility(sectionId: HomeSectionId): void {
    const active = this.getActiveLayout();
    const nextSections = active.sections.map((s) =>
      s.id === sectionId ? { ...s, visible: !s.visible } : s
    );
    this.saveLayoutDraft({ ...active, sections: nextSections });
  }

  public updateSectionSize(sectionId: HomeSectionId, size: WidgetSize): void {
    const active = this.getActiveLayout();
    const nextSections = active.sections.map((s) => (s.id === sectionId ? { ...s, size } : s));
    this.saveLayoutDraft({ ...active, sections: nextSections });
  }

  public reorderSections(orderedIds: HomeSectionId[]): void {
    const active = this.getActiveLayout();
    const map = new Map(active.sections.map((s) => [s.id, s]));
    const nextSections: HomeSectionConfig[] = [];
    orderedIds.forEach((id, idx) => {
      const found = map.get(id);
      if (found) nextSections.push({ ...found, order: idx });
    });
    for (const s of active.sections) {
      if (!orderedIds.includes(s.id)) {
        nextSections.push({ ...s, order: nextSections.length });
      }
    }
    this.saveLayoutDraft({ ...active, sections: nextSections });
  }

  public addCustomWidget(widget: Omit<CustomHomeWidget, 'id'>): void {
    const active = this.getActiveLayout();
    const created: CustomHomeWidget = {
      ...widget,
      id: `cw_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    };
    this.saveLayoutDraft({
      ...active,
      customWidgets: [...active.customWidgets, created],
    });
  }

  public incrementCustomWidget(widgetId: string, delta: number): void {
    const active = this.getActiveLayout();
    const next = active.customWidgets.map((w) =>
      w.id === widgetId ? { ...w, value: Math.max(0, w.value + delta) } : w
    );
    this.saveLayoutDraft({ ...active, customWidgets: next });
  }

  public deleteCustomWidget(widgetId: string): void {
    const active = this.getActiveLayout();
    this.saveLayoutDraft({
      ...active,
      customWidgets: active.customWidgets.filter((w) => w.id !== widgetId),
    });
  }

  public restoreDefaultLayout(): void {
    const defaults = createDefaultLayouts();
    this.layouts = defaults;
    this.activeId = defaults[0].id;
    this.previewLayout = null;
    this.persist();
    this.notify();
  }

  private persist(): void {
    try {
      localStorage.setItem(`${LAYOUTS_KEY}_${this.ownerId}`, JSON.stringify(this.layouts));
      localStorage.setItem(`${ACTIVE_LAYOUT_KEY}_${this.ownerId}`, this.activeId);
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

export const homeLayoutEngine = new HomeLayoutEngine();
