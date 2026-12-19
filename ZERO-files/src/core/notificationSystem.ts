import { loggingSystem } from './loggingSystem';
import { configurationSystem } from './configurationSystem';
import { permissionManager } from './permissionManager';
import {
  BLUEPRINT_LIMITS,
  NotificationChannel,
  NotificationSeverity,
  type NotificationItem,
} from '../types/zero';

const NOTIF_STORAGE_KEY = 'zero_notifications_v1';
const NOTIF_PREFS_KEY = 'zero_notif_prefs_v1';

class NotificationSystem {
  private items: NotificationItem[] = [];
  private enabledTypes: Record<NotificationSeverity, boolean> = {
    [NotificationSeverity.INFO]: true,
    [NotificationSeverity.REMINDER]: true,
    [NotificationSeverity.IMPORTANT]: true,
    [NotificationSeverity.URGENT]: true,
  };
  private listeners = new Set<() => void>();
  private ownerId = 'local';

  public init(ownerId = 'local'): void {
    this.ownerId = ownerId;
    try {
      const raw = localStorage.getItem(`${NOTIF_STORAGE_KEY}_${ownerId}`);
      this.items = raw ? (JSON.parse(raw) as NotificationItem[]) : [];
      const prefRaw = localStorage.getItem(NOTIF_PREFS_KEY);
      if (prefRaw) {
        this.enabledTypes = { ...this.enabledTypes, ...JSON.parse(prefRaw) };
      }
    } catch {
      this.items = [];
    }
    this.notify();
  }

  public isQuietHoursNow(): boolean {
    const cfg = configurationSystem.getConfig();
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const start = cfg.quietHoursStart;
    const end = cfg.quietHoursEnd;
    if (start === end) return false;
    if (start < end) {
      return hhmm >= start && hhmm <= end;
    }
    // Overnight window e.g. 23:00 to 07:00
    return hhmm >= start || hhmm <= end;
  }

  public dispatch(params: {
    sourceModule: string;
    title: string;
    body: string;
    severity?: NotificationSeverity;
    channel?: NotificationChannel;
    eventKey: string;
    scheduledFor?: string;
    ownerId?: string;
  }): NotificationItem | null {
    const severity = params.severity || NotificationSeverity.INFO;
    if (!this.enabledTypes[severity]) {
      return null;
    }

    // Deduplicate by eventKey
    if (this.items.some((n) => n.eventKey === params.eventKey)) {
      return null;
    }

    const item: NotificationItem = {
      id: `ntf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      ownerId: params.ownerId || this.ownerId,
      sourceModule: params.sourceModule.slice(0, BLUEPRINT_LIMITS.MODULE_ID_MAX),
      title: params.title.slice(0, BLUEPRINT_LIMITS.NOTIF_TITLE_MAX),
      body: params.body.slice(0, BLUEPRINT_LIMITS.NOTIF_BODY_MAX),
      severity,
      channel: params.channel || NotificationChannel.LOCAL,
      eventKey: params.eventKey.slice(0, BLUEPRINT_LIMITS.ID_MAX),
      read: false,
      scheduledFor: params.scheduledFor || new Date().toISOString(),
    };

    this.items = [item, ...this.items].slice(0, 100);
    this.persist();
    loggingSystem.log('info', 'NotificationSystem', `Notification queued: ${item.title}`);

    const quiet = this.isQuietHoursNow();
    if (
      !quiet &&
      item.channel === NotificationChannel.LOCAL &&
      permissionManager.getStatus('notifications') === 'granted' &&
      typeof Notification !== 'undefined' &&
      Notification.permission === 'granted'
    ) {
      try {
        new Notification(item.title, { body: item.body, icon: '/pwa-192x192.png' });
      } catch {
        // Ignore browser notification exceptions in restricted frames
      }
    }

    this.notify();
    return item;
  }

  public markRead(id: string): void {
    this.items = this.items.map((n) => (n.id === id ? { ...n, read: true } : n));
    this.persist();
    this.notify();
  }

  public markAllRead(): void {
    this.items = this.items.map((n) => ({ ...n, read: true }));
    this.persist();
    this.notify();
  }

  public setTypeEnabled(severity: NotificationSeverity, enabled: boolean): void {
    this.enabledTypes = { ...this.enabledTypes, [severity]: enabled };
    try {
      localStorage.setItem(NOTIF_PREFS_KEY, JSON.stringify(this.enabledTypes));
    } catch {
      // Ignore
    }
    this.notify();
  }

  public getEnabledTypes(): Record<NotificationSeverity, boolean> {
    return this.enabledTypes;
  }

  public getNotifications(): NotificationItem[] {
    return this.items;
  }

  public getUnreadCount(): number {
    return this.items.filter((n) => !n.read).length;
  }

  public replaceFromCloud(cloudNotifs: NotificationItem[], ownerId: string): void {
    this.ownerId = ownerId;
    this.items = cloudNotifs;
    this.persist();
    this.notify();
  }

  private persist(): void {
    try {
      localStorage.setItem(`${NOTIF_STORAGE_KEY}_${this.ownerId}`, JSON.stringify(this.items));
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

export const notificationSystem = new NotificationSystem();
