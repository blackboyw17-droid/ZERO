import type { LogLevel, SystemLogEntry } from '../types/zero';

const LOG_STORAGE_KEY = 'zero_system_logs_v1';
const MAX_LOG_ENTRIES = 250;

const SENSITIVE_PATTERNS: RegExp[] = [
  /bearer\s+[a-zA-Z0-9._-]+/gi,
  /(password|secret|token|apikey|api_key|passphrase)\s*[:=]\s*[^\s,;]+/gi,
  /AIza[0-9A-Za-z-_]{20,}/g,
];

function redactSensitive(text: string): string {
  let clean = text;
  for (const pattern of SENSITIVE_PATTERNS) {
    clean = clean.replace(pattern, '[REDACTED]');
  }
  return clean;
}

class LoggingSystem {
  private logs: SystemLogEntry[] = [];
  private listeners = new Set<() => void>();
  private retentionDays = 30;

  constructor() {
    this.load();
  }

  private load(): void {
    try {
      const raw = localStorage.getItem(LOG_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SystemLogEntry[];
        if (Array.isArray(parsed)) {
          this.logs = parsed;
        }
      }
    } catch {
      this.logs = [];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(this.logs.slice(0, MAX_LOG_ENTRIES)));
    } catch {
      // Ignore storage quota errors during logging
    }
  }

  public setRetentionDays(days: number): void {
    this.retentionDays = Math.max(1, Math.min(365, Math.floor(days)));
    this.pruneExpired();
  }

  public log(level: LogLevel, system: string, message: string): void {
    const entry: SystemLogEntry = {
      id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      level,
      system,
      message: redactSensitive(message).slice(0, 500),
    };
    this.logs = [entry, ...this.logs].slice(0, MAX_LOG_ENTRIES);
    this.persist();
    this.notify();
  }

  public pruneExpired(): number {
    const cutoffMs = Date.now() - this.retentionDays * 24 * 60 * 60 * 1000;
    const before = this.logs.length;
    this.logs = this.logs.filter((entry) => {
      const t = Date.parse(entry.timestamp);
      return Number.isNaN(t) || t >= cutoffMs;
    });
    const removed = before - this.logs.length;
    if (removed > 0) {
      this.persist();
      this.notify();
    }
    return removed;
  }

  public clearAll(): void {
    this.logs = [];
    this.persist();
    this.notify();
  }

  public getLogs(filter?: { level?: LogLevel | 'all'; system?: string }): SystemLogEntry[] {
    return this.logs.filter((entry) => {
      if (filter?.level && filter.level !== 'all' && entry.level !== filter.level) return false;
      if (filter?.system && filter.system !== 'all' && entry.system !== filter.system) return false;
      return true;
    });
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

export const loggingSystem = new LoggingSystem();
