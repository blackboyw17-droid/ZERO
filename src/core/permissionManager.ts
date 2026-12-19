import { loggingSystem } from './loggingSystem';
import type { PermissionGrantStatus, PermissionKey } from '../types/zero';

const PERM_STORAGE_KEY = 'zero_permissions_v1';

export interface PermissionMeta {
  key: PermissionKey;
  titleAr: string;
  titleEn: string;
  rationaleAr: string;
  rationaleEn: string;
  fallbackAr: string;
  fallbackEn: string;
  allowedModules: string[];
}

export const PERMISSION_CATALOG: PermissionMeta[] = [
  {
    key: 'notifications',
    titleAr: 'إشعارات النظام والتذكيرات',
    titleEn: 'System Notifications & Reminders',
    rationaleAr: 'تُستخدم لتنبيهك بالمواعيد والمهام المجدولة في وقتها المحدد.',
    rationaleEn: 'Used to alert you about scheduled appointments and tasks on time.',
    fallbackAr: 'تستمر التذكيرات في الظهور داخل مركز إشعارات ZERO دون إشعارات النظام.',
    fallbackEn: 'Reminders remain visible inside the ZERO Notification Center without OS popups.',
    allowedModules: ['schedule', 'productivity', 'wellness'],
  },
  {
    key: 'storage_read',
    titleAr: 'قراءة الملفات المحلية (للقراءة فقط)',
    titleEn: 'Read-Only Local File Access',
    rationaleAr: 'تُستخدم لاستيراد نسخة داخلية من PDF أو النصوص أو الصور دون تعديل الملف الأصلي.',
    rationaleEn: 'Used to import an internal copy of PDFs, text files, or images without altering originals.',
    fallbackAr: 'يمكنك إنشاء الملاحظات والمستندات مباشرة داخل ZERO بدون استيراد ملفات.',
    fallbackEn: 'You can create notes and documents directly inside ZERO without file import.',
    allowedModules: ['notes', 'knowledge'],
  },
  {
    key: 'network_sync',
    titleAr: 'المزامنة السحابية عبر الشبكة',
    titleEn: 'Cloud Network Synchronization',
    rationaleAr: 'تُستخدم لمزامنة بياناتك المشفرة بأمان بين جهازك وخادم Firebase السحابي.',
    rationaleEn: 'Used to sync your data securely between this device and Firebase Cloud.',
    fallbackAr: 'يعمل ZERO بالكامل محليًا في وضع عدم الاتصال مع حفظ التعديلات.',
    fallbackEn: 'ZERO operates fully locally in offline mode while preserving changes.',
    allowedModules: ['system', 'sync'],
  },
  {
    key: 'vault_crypto',
    titleAr: 'خزنة التشفير وحماية البيانات الحساسة',
    titleEn: 'Encrypted Vault Protection',
    rationaleAr: 'تُستخدم لتشفير الملاحظات والبيانات المالية الحساسة محليًا قبل الحفظ.',
    rationaleEn: 'Used to encrypt sensitive notes and financial records locally before saving.',
    fallbackAr: 'يتم حفظ السجلات كبيانات قياسية محمية بحسابك الشخصي.',
    fallbackEn: 'Records are saved as standard account-protected entries.',
    allowedModules: ['notes', 'finance', 'security'],
  },
];

class PermissionManager {
  private grants: Record<PermissionKey, PermissionGrantStatus> = {
    notifications: 'prompt',
    storage_read: 'granted',
    network_sync: 'granted',
    vault_crypto: 'granted',
  };
  private listeners = new Set<() => void>();

  public init(): void {
    try {
      const raw = localStorage.getItem(PERM_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Record<PermissionKey, PermissionGrantStatus>>;
        this.grants = { ...this.grants, ...parsed };
      }
      if (typeof Notification !== 'undefined') {
        if (Notification.permission === 'granted') this.grants.notifications = 'granted';
        else if (Notification.permission === 'denied') this.grants.notifications = 'denied';
      }
    } catch {
      // Keep defaults
    }
  }

  public getStatus(key: PermissionKey): PermissionGrantStatus {
    return this.grants[key] || 'prompt';
  }

  public getAllStatuses(): Record<PermissionKey, PermissionGrantStatus> {
    return { ...this.grants };
  }

  public isModuleAllowed(moduleId: string, key: PermissionKey): boolean {
    const meta = PERMISSION_CATALOG.find((p) => p.key === key);
    if (!meta) return false;
    return meta.allowedModules.includes(moduleId) || moduleId === 'system';
  }

  public async requestPermission(key: PermissionKey): Promise<PermissionGrantStatus> {
    if (key === 'notifications' && typeof Notification !== 'undefined') {
      try {
        const res = await Notification.requestPermission();
        const mapped: PermissionGrantStatus =
          res === 'granted' ? 'granted' : res === 'denied' ? 'denied' : 'prompt';
        this.grants.notifications = mapped;
        this.persist();
        loggingSystem.log('info', 'PermissionManager', `Permission ${key}: ${mapped}`);
        this.notify();
        return mapped;
      } catch {
        this.grants.notifications = 'denied';
        this.persist();
        this.notify();
        return 'denied';
      }
    }
    this.grants[key] = 'granted';
    this.persist();
    loggingSystem.log('info', 'PermissionManager', `Permission ${key}: granted`);
    this.notify();
    return 'granted';
  }

  public setPermission(key: PermissionKey, status: PermissionGrantStatus): void {
    this.grants[key] = status;
    this.persist();
    loggingSystem.log('info', 'PermissionManager', `User updated ${key} -> ${status}`);
    this.notify();
  }

  private persist(): void {
    try {
      localStorage.setItem(PERM_STORAGE_KEY, JSON.stringify(this.grants));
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

export const permissionManager = new PermissionManager();
