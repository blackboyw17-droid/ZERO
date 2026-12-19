import { loggingSystem } from './loggingSystem';
import {
  AutoBackupInterval,
  BLUEPRINT_LIMITS,
  SystemEnvironment,
  type SystemConfig,
} from '../types/zero';

const CONFIG_STORAGE_KEY = 'zero_system_config_v1';

export function getDefaultSystemConfig(ownerId = 'local'): SystemConfig {
  return {
    id: 'default',
    ownerId,
    environment: SystemEnvironment.PRODUCTION,
    autoSync: true,
    wifiOnlySync: false,
    quietHoursStart: '23:00',
    quietHoursEnd: '07:00',
    autoBackupInterval: AutoBackupInterval.WEEKLY,
    logRetentionDays: 30,
    saveSearchHistory: true,
  };
}

class ConfigurationSystem {
  private config: SystemConfig = getDefaultSystemConfig();
  private listeners = new Set<() => void>();

  public init(ownerId = 'local'): void {
    try {
      const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SystemConfig>;
        const merged = { ...getDefaultSystemConfig(ownerId), ...parsed, ownerId };
        const validated = this.validate(merged);
        if (validated.ok) {
          this.config = merged;
        }
      } else {
        this.config = getDefaultSystemConfig(ownerId);
        this.persist();
      }
      loggingSystem.setRetentionDays(this.config.logRetentionDays);
      loggingSystem.log('info', 'ConfigurationSystem', `Initialized in ${this.config.environment} mode`);
    } catch {
      this.config = getDefaultSystemConfig(ownerId);
    }
  }

  public validate(candidate: SystemConfig): { ok: boolean; reason?: string } {
    if (!Object.values(SystemEnvironment).includes(candidate.environment)) {
      return { ok: false, reason: 'Invalid environment profile' };
    }
    if (!Object.values(AutoBackupInterval).includes(candidate.autoBackupInterval)) {
      return { ok: false, reason: 'Invalid auto-backup interval' };
    }
    if (
      candidate.logRetentionDays < BLUEPRINT_LIMITS.LOG_RETENTION_MIN ||
      candidate.logRetentionDays > BLUEPRINT_LIMITS.LOG_RETENTION_MAX
    ) {
      return { ok: false, reason: 'Log retention days must be between 1 and 365' };
    }
    const timeRegex = /^\d{2}:\d{2}$/;
    if (!timeRegex.test(candidate.quietHoursStart) || !timeRegex.test(candidate.quietHoursEnd)) {
      return { ok: false, reason: 'Quiet hours must use HH:MM format' };
    }
    if (!candidate.autoSync && candidate.wifiOnlySync) {
      return { ok: false, reason: 'Wi-Fi-only sync requires Auto-Sync to be enabled' };
    }
    return { ok: true };
  }

  public getConfig(): SystemConfig {
    return this.config;
  }

  public updateConfig(patch: Partial<SystemConfig>): { ok: boolean; error?: string } {
    const next: SystemConfig = { ...this.config, ...patch };
    if (patch.autoSync === false) {
      next.wifiOnlySync = false;
    }
    const check = this.validate(next);
    if (!check.ok) {
      return { ok: false, error: check.reason };
    }
    this.config = next;
    loggingSystem.setRetentionDays(next.logRetentionDays);
    this.persist();
    loggingSystem.log('info', 'ConfigurationSystem', 'Updated operational settings');
    this.notify();
    return { ok: true };
  }

  public resetDefaults(ownerId?: string): SystemConfig {
    this.config = getDefaultSystemConfig(ownerId || this.config.ownerId);
    loggingSystem.setRetentionDays(this.config.logRetentionDays);
    this.persist();
    loggingSystem.log('info', 'ConfigurationSystem', 'Restored default configuration');
    this.notify();
    return this.config;
  }

  private persist(): void {
    try {
      localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(this.config));
    } catch {
      // Ignore quota errors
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

export const configurationSystem = new ConfigurationSystem();
