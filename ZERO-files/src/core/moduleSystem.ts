import { loggingSystem } from './loggingSystem';
import type { ModuleCategory, ModuleStatus, ZeroModule } from '../types/zero';

const MODULES_STORAGE_KEY = 'zero_modules_registry_v1';

export interface ModuleBusEvent {
  sourceModule: string;
  event: string;
  payload: unknown;
  timestamp: string;
}

export function getDefaultModules(ownerId = 'local'): ZeroModule[] {
  return [
    {
      id: 'productivity',
      ownerId,
      name: 'Tasks & Goals',
      category: 'productivity',
      enabled: true,
      status: 'active',
      version: '1.2.0',
      permissions: ['notifications'],
    },
    {
      id: 'notes',
      ownerId,
      name: 'Knowledge & Vault',
      category: 'knowledge',
      enabled: true,
      status: 'active',
      version: '1.2.0',
      permissions: ['storage_read', 'vault_crypto'],
    },
    {
      id: 'habits',
      ownerId,
      name: 'Daily Habits',
      category: 'wellness',
      enabled: true,
      status: 'active',
      version: '1.2.0',
      permissions: ['notifications'],
    },
    {
      id: 'finance',
      ownerId,
      name: 'Personal Finance',
      category: 'finance',
      enabled: true,
      status: 'active',
      version: '1.2.0',
      permissions: ['vault_crypto'],
    },
    {
      id: 'wellness',
      ownerId,
      name: 'Health & Energy',
      category: 'wellness',
      enabled: true,
      status: 'active',
      version: '1.2.0',
      permissions: ['notifications'],
    },
  ];
}

class ModuleSystem {
  private modules: ZeroModule[] = [];
  private activeLocks = new Set<string>();
  private busListeners = new Set<(evt: ModuleBusEvent) => void>();
  private listeners = new Set<() => void>();

  public init(ownerId = 'local'): void {
    const key = `${MODULES_STORAGE_KEY}_${ownerId}`;
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw) as ZeroModule[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.modules = parsed.map((m) => ({ ...m, ownerId }));
          loggingSystem.log('info', 'ModuleSystem', `Loaded ${this.modules.length} registered modules`);
          return;
        }
      }
    } catch {
      // Fallback to defaults
    }
    this.modules = getDefaultModules(ownerId);
    this.persist(ownerId);
    loggingSystem.log('info', 'ModuleSystem', 'Initialized default ZERO modules');
  }

  public replaceFromCloud(cloudModules: ZeroModule[], ownerId: string): void {
    if (cloudModules.length === 0) return;
    const merged = new Map<string, ZeroModule>();
    for (const def of getDefaultModules(ownerId)) merged.set(def.id, def);
    for (const m of cloudModules) merged.set(m.id, m);
    this.modules = Array.from(merged.values());
    this.persist(ownerId);
    this.notify();
  }

  public getModules(): ZeroModule[] {
    return this.modules;
  }

  public getModule(moduleId: string): ZeroModule | undefined {
    return this.modules.find((m) => m.id === moduleId);
  }

  public isModuleEnabled(moduleId: string): boolean {
    const mod = this.getModule(moduleId);
    return Boolean(mod && mod.enabled && mod.status !== 'error');
  }

  public registerModule(params: {
    id: string;
    ownerId: string;
    name: string;
    category: ModuleCategory;
  }): { ok: boolean; module?: ZeroModule; error?: string } {
    const cleanId = params.id.toLowerCase().replace(/[^a-z0-9_-]/g, '');
    if (!cleanId || cleanId.length > 64) {
      return { ok: false, error: 'Invalid module identifier' };
    }
    if (this.modules.some((m) => m.id === cleanId)) {
      return { ok: false, error: 'Module already registered' };
    }
    const created: ZeroModule = {
      id: cleanId,
      ownerId: params.ownerId,
      name: params.name.trim().slice(0, 80),
      category: params.category,
      enabled: true,
      status: 'active',
      version: '1.0.0',
      permissions: [],
    };
    this.modules = [...this.modules, created];
    this.persist(params.ownerId);
    loggingSystem.log('info', 'ModuleSystem', `Registered new module: ${created.id}`);
    this.notify();
    return { ok: true, module: created };
  }

  public toggleModule(moduleId: string, ownerId: string): ZeroModule | null {
    const target = this.getModule(moduleId);
    if (!target) return null;
    if (this.activeLocks.has(moduleId)) {
      loggingSystem.log('warn', 'ModuleSystem', `Prevented conflicting concurrent operation on ${moduleId}`);
      return null;
    }
    this.activeLocks.add(moduleId);
    try {
      const nextEnabled = !target.enabled;
      const nextStatus: ModuleStatus = nextEnabled ? 'active' : 'paused';
      const updated: ZeroModule = { ...target, enabled: nextEnabled, status: nextStatus };
      this.modules = this.modules.map((m) => (m.id === moduleId ? updated : m));
      this.persist(ownerId);
      loggingSystem.log('info', 'ModuleSystem', `Module ${moduleId} -> ${nextStatus}`);
      this.emitBusEvent(moduleId, 'module_state_changed', { enabled: nextEnabled });
      this.notify();
      return updated;
    } finally {
      this.activeLocks.delete(moduleId);
    }
  }

  public acquireLock(moduleId: string): boolean {
    if (this.activeLocks.has(moduleId)) return false;
    this.activeLocks.add(moduleId);
    return true;
  }

  public releaseLock(moduleId: string): void {
    this.activeLocks.delete(moduleId);
  }

  public emitBusEvent(sourceModule: string, event: string, payload: unknown): void {
    const evt: ModuleBusEvent = {
      sourceModule,
      event,
      payload,
      timestamp: new Date().toISOString(),
    };
    this.busListeners.forEach((cb) => cb(evt));
  }

  public onBusEvent(cb: (evt: ModuleBusEvent) => void): () => void {
    this.busListeners.add(cb);
    return () => {
      this.busListeners.delete(cb);
    };
  }

  private persist(ownerId: string): void {
    try {
      localStorage.setItem(`${MODULES_STORAGE_KEY}_${ownerId}`, JSON.stringify(this.modules));
    } catch {
      // Ignore quota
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

export const moduleSystem = new ModuleSystem();
