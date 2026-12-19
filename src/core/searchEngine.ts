import { configurationSystem } from './configurationSystem';
import { moduleSystem } from './moduleSystem';
import type { ImportedFile, LifeRecord, ScheduleItem } from '../types/zero';

const SEARCH_HISTORY_KEY = 'zero_search_history_v1';

export interface SearchResultItem {
  id: string;
  kind: 'record' | 'schedule' | 'file' | 'module';
  title: string;
  subtitle: string;
  date?: string;
  category: string;
}

class SearchEngine {
  private history: string[] = [];

  public init(): void {
    try {
      const raw = localStorage.getItem(SEARCH_HISTORY_KEY);
      this.history = raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      this.history = [];
    }
  }

  public search(params: {
    query: string;
    records: LifeRecord[];
    schedules: ScheduleItem[];
    files: ImportedFile[];
    kindFilter?: 'all' | 'record' | 'schedule' | 'file' | 'module';
    dateFilter?: string;
  }): SearchResultItem[] {
    const q = params.query.trim().toLowerCase();
    if (!q) return [];

    const results: SearchResultItem[] = [];
    const kind = params.kindFilter || 'all';

    if (kind === 'all' || kind === 'module') {
      for (const mod of moduleSystem.getModules()) {
        if (!mod.enabled) continue;
        if (mod.name.toLowerCase().includes(q) || mod.id.toLowerCase().includes(q)) {
          results.push({
            id: mod.id,
            kind: 'module',
            title: mod.name,
            subtitle: mod.category,
            category: mod.category,
          });
        }
      }
    }

    if (kind === 'all' || kind === 'record') {
      for (const rec of params.records) {
        if (!moduleSystem.isModuleEnabled(rec.moduleId)) continue;
        const hit =
          rec.title.toLowerCase().includes(q) ||
          (!rec.isEncrypted && rec.content.toLowerCase().includes(q)) ||
          rec.tags.some((t) => t.toLowerCase().includes(q));
        if (hit) {
          results.push({
            id: rec.id,
            kind: 'record',
            title: rec.title,
            subtitle: rec.isEncrypted ? 'Encrypted Vault' : rec.content.slice(0, 80) || rec.type,
            category: rec.type,
          });
        }
      }
    }

    if (kind === 'all' || kind === 'schedule') {
      for (const sch of params.schedules) {
        if (params.dateFilter && sch.date !== params.dateFilter) continue;
        if (sch.title.toLowerCase().includes(q) || sch.notes.toLowerCase().includes(q)) {
          results.push({
            id: sch.id,
            kind: 'schedule',
            title: sch.title,
            subtitle: `${sch.date} · ${sch.startTime} - ${sch.endTime}`,
            date: sch.date,
            category: sch.category,
          });
        }
      }
    }

    if (kind === 'all' || kind === 'file') {
      for (const file of params.files) {
        if (file.fileName.toLowerCase().includes(q) || file.previewText.toLowerCase().includes(q)) {
          results.push({
            id: file.id,
            kind: 'file',
            title: file.fileName,
            subtitle: file.mimeType,
            category: 'file',
          });
        }
      }
    }

    return results.slice(0, 40);
  }

  public getSuggestions(prefix: string, records: LifeRecord[], schedules: ScheduleItem[]): string[] {
    const p = prefix.trim().toLowerCase();
    if (!p) return this.history.slice(0, 5);
    const pool = new Set<string>();
    for (const h of this.history) {
      if (h.toLowerCase().includes(p)) pool.add(h);
    }
    for (const r of records) {
      if (r.title.toLowerCase().includes(p)) pool.add(r.title);
    }
    for (const s of schedules) {
      if (s.title.toLowerCase().includes(p)) pool.add(s.title);
    }
    return Array.from(pool).slice(0, 6);
  }

  public recordSearchQuery(q: string): void {
    const clean = q.trim();
    if (!clean || !configurationSystem.getConfig().saveSearchHistory) return;
    this.history = [clean, ...this.history.filter((x) => x !== clean)].slice(0, 12);
    try {
      localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(this.history));
    } catch {
      // Ignore
    }
  }

  public clearHistory(): void {
    this.history = [];
    localStorage.removeItem(SEARCH_HISTORY_KEY);
  }
}

export const searchEngine = new SearchEngine();
