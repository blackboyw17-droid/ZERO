import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType, serverTimestamp } from '../firebase';
import { loggingSystem } from './loggingSystem';
import { errorHandling } from './errorHandling';
import { connectivitySystem } from './connectivitySystem';
import { configurationSystem } from './configurationSystem';
import { dataManagement } from './dataManagement';
import { scheduleEngine } from './scheduleEngine';
import { moduleSystem, getDefaultModules } from './moduleSystem';
import { notificationSystem } from './notificationSystem';
import { fileAccessSystem } from './fileAccessSystem';
import { backupRestore } from './backupRestore';
import { themeEngine } from './themeEngine';
import { languageSystem } from './languageSystem';
import {
  BLUEPRINT_LIMITS,
  type BackupRecord,
  type ImportedFile,
  type LifeRecord,
  type NotificationItem,
  type ScheduleItem,
  type SyncQueueItem,
  type SyncStatusState,
  type SystemConfig,
  type UserProfile,
  type ZeroModule,
} from '../types/zero';

const QUEUE_KEY = 'zero_sync_queue_v1';

class SyncSystem {
  private queue: SyncQueueItem[] = [];
  private status: SyncStatusState = {
    state: 'idle',
    pendingCount: 0,
    lastSyncedAt: null,
    lastError: null,
  };
  private unsubscribers: Unsubscribe[] = [];
  private activeUid: string | null = null;
  private listeners = new Set<() => void>();
  private flushing = false;
  private knownCloudDocIds = new Set<string>();

  public initReconnectHook(): void {
    connectivitySystem.onReconnect(() => {
      const cfg = configurationSystem.getConfig();
      if (this.activeUid && cfg.autoSync && connectivitySystem.canSync(cfg.wifiOnlySync)) {
        void this.flushQueue();
      }
    });
  }

  public async bindUser(user: User): Promise<void> {
    this.unbind();
    this.activeUid = user.uid;
    this.loadQueue(user.uid);

    // Ensure profile exists cleanly without writing inside onSnapshot
    await this.ensureUserProfile(user);
    await this.ensureDefaultModules(user.uid);
    await this.ensureDefaultConfig(user.uid);

    // Attach real-time bounded listeners for live multi-device sync
    const attach = <T>(
      colName: string,
      onData: (docs: T[]) => void
    ) => {
      const path = `users/${user.uid}/${colName}`;
      const q = query(
        collection(db, path),
        where('ownerId', '==', user.uid),
        limit(50)
      );
      const unsub = onSnapshot(
        q,
        (snap) => {
          const items: T[] = [];
          snap.forEach((d) => {
            this.knownCloudDocIds.add(`${colName}:${d.id}`);
            items.push(d.data() as T);
          });
          onData(items);
          this.status = {
            ...this.status,
            state: connectivitySystem.getState().online ? 'synced' : 'offline',
            lastSyncedAt: new Date().toISOString(),
          };
          this.notify();
        },
        (error) => {
          handleFirestoreError(error, OperationType.LIST, path);
        }
      );
      this.unsubscribers.push(unsub);
    };

    attach<ZeroModule>('modules', (docs) => {
      moduleSystem.replaceFromCloud(docs, user.uid);
    });
    attach<LifeRecord>('records', (docs) => {
      dataManagement.replaceFromCloud(docs, user.uid);
    });
    attach<ScheduleItem>('schedules', (docs) => {
      scheduleEngine.replaceFromCloud(docs, user.uid);
    });
    attach<NotificationItem>('notifications', (docs) => {
      notificationSystem.replaceFromCloud(docs, user.uid);
    });
    attach<ImportedFile>('files', (docs) => {
      fileAccessSystem.replaceFromCloud(docs, user.uid);
    });
    attach<BackupRecord>('backups', (docs) => {
      backupRestore.replaceFromCloud(docs, user.uid);
    });

    if (this.queue.length > 0 && connectivitySystem.canSync(configurationSystem.getConfig().wifiOnlySync)) {
      void this.flushQueue();
    }
  }

  public unbind(): void {
    for (const u of this.unsubscribers) {
      u();
    }
    this.unsubscribers = [];
    this.activeUid = null;
    this.knownCloudDocIds.clear();
    this.status = {
      state: 'idle',
      pendingCount: 0,
      lastSyncedAt: null,
      lastError: null,
    };
    this.notify();
  }

  private async ensureUserProfile(user: User): Promise<void> {
    const path = `users/${user.uid}/profile/main`;
    try {
      const ref = doc(db, 'users', user.uid, 'profile', 'main');
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        const theme = themeEngine.getPreferences();
        const profile: UserProfile = {
          uid: user.uid,
          email: (user.email || 'user@zero.app').slice(0, BLUEPRINT_LIMITS.EMAIL_MAX),
          displayName: (user.displayName || 'ZERO User').slice(0, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX),
          photoURL: (user.photoURL || '').slice(0, BLUEPRINT_LIMITS.PHOTO_URL_MAX),
          language: languageSystem.getLanguage(),
          themeMode: theme.mode,
          accentColor: theme.accentColor,
          fontScale: theme.fontScale,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(ref, profile);
        loggingSystem.log('info', 'SyncSystem', 'Created cloud UserProfile');
      } else {
        const data = snap.data() as UserProfile;
        if (data.language) languageSystem.setLanguage(data.language);
        if (data.themeMode) themeEngine.setThemeMode(data.themeMode);
        if (data.accentColor) themeEngine.setAccentColor(data.accentColor);
        if (data.fontScale) themeEngine.setFontScale(data.fontScale);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  private async ensureDefaultModules(uid: string): Promise<void> {
    const path = `users/${uid}/modules`;
    try {
      const q = query(collection(db, path), where('ownerId', '==', uid), limit(10));
      const snap = await getDocs(q);
      if (snap.empty) {
        const defaults = getDefaultModules(uid);
        for (const mod of defaults) {
          await setDoc(doc(db, path, mod.id), {
            id: mod.id,
            ownerId: uid,
            name: mod.name,
            category: mod.category,
            enabled: mod.enabled,
            status: mod.status,
            version: mod.version,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  private async ensureDefaultConfig(uid: string): Promise<void> {
    const path = `users/${uid}/config/default`;
    try {
      const ref = doc(db, 'users', uid, 'config', 'default');
      const snap = await getDoc(ref);
      const cfg = configurationSystem.getConfig();
      if (!snap.exists()) {
        await setDoc(ref, {
          id: 'default',
          ownerId: uid,
          environment: cfg.environment,
          autoSync: cfg.autoSync,
          wifiOnlySync: cfg.wifiOnlySync,
          quietHoursStart: cfg.quietHoursStart,
          quietHoursEnd: cfg.quietHoursEnd,
          autoBackupInterval: cfg.autoBackupInterval,
          logRetentionDays: cfg.logRetentionDays,
          saveSearchHistory: cfg.saveSearchHistory,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  public async syncProfilePreferences(): Promise<void> {
    if (!this.activeUid) return;
    const theme = themeEngine.getPreferences();
    const path = `users/${this.activeUid}/profile/main`;
    try {
      await updateDoc(doc(db, 'users', this.activeUid, 'profile', 'main'), {
        language: languageSystem.getLanguage(),
        themeMode: theme.mode,
        accentColor: theme.accentColor,
        fontScale: theme.fontScale,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  public async enqueueAndSync(
    col: SyncQueueItem['collection'],
    docId: string,
    operation: 'upsert' | 'delete'
  ): Promise<void> {
    if (!this.activeUid) return;
    // Deduplicate pending item for the same document
    const filtered = this.queue.filter((item) => !(item.collection === col && item.docId === docId));
    const entry: SyncQueueItem = {
      id: `sq_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      collection: col,
      docId,
      operation,
      timestamp: Date.now(),
      retries: 0,
    };
    this.queue = [...filtered, entry];
    this.persistQueue();

    const cfg = configurationSystem.getConfig();
    if (cfg.autoSync && connectivitySystem.canSync(cfg.wifiOnlySync)) {
      await this.flushQueue();
    } else {
      this.status = {
        ...this.status,
        state: 'offline',
        pendingCount: this.queue.length,
      };
      this.notify();
    }
  }

  public async flushQueue(): Promise<void> {
    if (!this.activeUid || this.flushing) return;
    const uid = this.activeUid;
    if (!connectivitySystem.getState().online) {
      this.status = { ...this.status, state: 'offline', pendingCount: this.queue.length };
      this.notify();
      return;
    }

    this.flushing = true;
    this.status = { ...this.status, state: 'syncing', pendingCount: this.queue.length, lastError: null };
    this.notify();

    const remaining: SyncQueueItem[] = [];
    for (const item of this.queue) {
      try {
        await this.executeSyncItem(uid, item);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (item.retries < 3) {
          remaining.push({ ...item, retries: item.retries + 1 });
        }
        errorHandling.report({
          type: 'network',
          severity: 'medium',
          source: 'SyncSystem',
          rawError: msg,
          userMessageAr: 'تعذر مزامنة أحد التعديلات مؤقتًا؛ تم حفظه محليًا لإعادة المحاولة.',
          userMessageEn: 'Temporary sync failure for an item; saved locally for retry.',
        });
      }
    }

    this.queue = remaining;
    this.persistQueue();
    this.flushing = false;
    this.status = {
      state: remaining.length > 0 ? 'error' : 'synced',
      pendingCount: remaining.length,
      lastSyncedAt: new Date().toISOString(),
      lastError: remaining.length > 0 ? 'Some items pending retry' : null,
    };
    this.notify();
  }

  private async executeSyncItem(uid: string, item: SyncQueueItem): Promise<void> {
    const path = `users/${uid}/${item.collection}/${item.docId}`;
    const ref = doc(db, 'users', uid, item.collection, item.docId);

    if (item.operation === 'delete') {
      try {
        await deleteDoc(ref);
        this.knownCloudDocIds.delete(`${item.collection}:${item.docId}`);
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
      return;
    }

    const existsInCloud = this.knownCloudDocIds.has(`${item.collection}:${item.docId}`);

    if (item.collection === 'records') {
      const rec = dataManagement.getRecords().find((r) => r.id === item.docId);
      if (!rec) return;
      try {
        if (existsInCloud) {
          await updateDoc(ref, {
            moduleId: rec.moduleId,
            type: rec.type,
            title: rec.title,
            content: rec.content,
            status: rec.status,
            priority: rec.priority,
            tags: rec.tags,
            dedupeKey: rec.dedupeKey,
            checksum: rec.checksum,
            numericValue: rec.numericValue,
            encryptedPayload: rec.encryptedPayload,
            isEncrypted: rec.isEncrypted,
            syncVersion: rec.syncVersion,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            id: rec.id,
            ownerId: uid,
            moduleId: rec.moduleId,
            type: rec.type,
            title: rec.title,
            content: rec.content,
            status: rec.status,
            priority: rec.priority,
            tags: rec.tags,
            dedupeKey: rec.dedupeKey,
            checksum: rec.checksum,
            numericValue: rec.numericValue,
            encryptedPayload: rec.encryptedPayload,
            isEncrypted: rec.isEncrypted,
            syncVersion: rec.syncVersion,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          this.knownCloudDocIds.add(`records:${rec.id}`);
        }
      } catch (error) {
        handleFirestoreError(error, existsInCloud ? OperationType.UPDATE : OperationType.CREATE, path);
      }
    } else if (item.collection === 'schedules') {
      const sch = scheduleEngine.getAllEvents().find((s) => s.id === item.docId);
      if (!sch) return;
      try {
        if (existsInCloud) {
          await updateDoc(ref, {
            title: sch.title,
            category: sch.category,
            date: sch.date,
            startTime: sch.startTime,
            endTime: sch.endTime,
            recurrence: sch.recurrence,
            reminderMinutes: sch.reminderMinutes,
            notes: sch.notes,
            status: sch.status,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            id: sch.id,
            ownerId: uid,
            title: sch.title,
            category: sch.category,
            date: sch.date,
            startTime: sch.startTime,
            endTime: sch.endTime,
            recurrence: sch.recurrence,
            reminderMinutes: sch.reminderMinutes,
            status: sch.status,
            notes: sch.notes,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          this.knownCloudDocIds.add(`schedules:${sch.id}`);
        }
      } catch (error) {
        handleFirestoreError(error, existsInCloud ? OperationType.UPDATE : OperationType.CREATE, path);
      }
    } else if (item.collection === 'modules') {
      const mod = moduleSystem.getModules().find((m) => m.id === item.docId);
      if (!mod) return;
      try {
        if (existsInCloud) {
          await updateDoc(ref, {
            enabled: mod.enabled,
            status: mod.status,
            name: mod.name,
            version: mod.version,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            id: mod.id,
            ownerId: uid,
            name: mod.name,
            category: mod.category,
            enabled: mod.enabled,
            status: mod.status,
            version: mod.version,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          this.knownCloudDocIds.add(`modules:${mod.id}`);
        }
      } catch (error) {
        handleFirestoreError(error, existsInCloud ? OperationType.UPDATE : OperationType.CREATE, path);
      }
    } else if (item.collection === 'notifications') {
      const ntf = notificationSystem.getNotifications().find((n) => n.id === item.docId);
      if (!ntf) return;
      try {
        if (existsInCloud) {
          await updateDoc(ref, { read: ntf.read, updatedAt: serverTimestamp() });
        } else {
          await setDoc(ref, {
            id: ntf.id,
            ownerId: uid,
            sourceModule: ntf.sourceModule,
            title: ntf.title,
            body: ntf.body,
            severity: ntf.severity,
            channel: ntf.channel,
            eventKey: ntf.eventKey,
            read: ntf.read,
            scheduledFor: ntf.scheduledFor,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          this.knownCloudDocIds.add(`notifications:${ntf.id}`);
        }
      } catch (error) {
        handleFirestoreError(error, existsInCloud ? OperationType.UPDATE : OperationType.CREATE, path);
      }
    } else if (item.collection === 'files') {
      const f = fileAccessSystem.getFiles().find((x) => x.id === item.docId);
      if (!f) return;
      try {
        await setDoc(ref, {
          id: f.id,
          ownerId: uid,
          fileName: f.fileName,
          mimeType: f.mimeType,
          sizeBytes: f.sizeBytes,
          previewText: f.previewText,
          checksum: f.checksum,
          createdAt: serverTimestamp(),
        });
        this.knownCloudDocIds.add(`files:${f.id}`);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    } else if (item.collection === 'backups') {
      const b = backupRestore.getHistory().find((x) => x.id === item.docId);
      if (!b) return;
      try {
        await setDoc(ref, {
          id: b.id,
          ownerId: uid,
          label: b.label,
          includedModules: b.includedModules,
          recordCount: b.recordCount,
          sizeBytes: b.sizeBytes,
          checksum: b.checksum,
          status: b.status,
          createdAt: serverTimestamp(),
        });
        this.knownCloudDocIds.add(`backups:${b.id}`);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    } else if (item.collection === 'config') {
      const cfg: SystemConfig = configurationSystem.getConfig();
      try {
        await updateDoc(ref, {
          environment: cfg.environment,
          autoSync: cfg.autoSync,
          wifiOnlySync: cfg.wifiOnlySync,
          quietHoursStart: cfg.quietHoursStart,
          quietHoursEnd: cfg.quietHoursEnd,
          autoBackupInterval: cfg.autoBackupInterval,
          logRetentionDays: cfg.logRetentionDays,
          saveSearchHistory: cfg.saveSearchHistory,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }
  }

  public getStatus(): SyncStatusState {
    return this.status;
  }

  private loadQueue(uid: string): void {
    try {
      const raw = localStorage.getItem(`${QUEUE_KEY}_${uid}`);
      this.queue = raw ? (JSON.parse(raw) as SyncQueueItem[]) : [];
    } catch {
      this.queue = [];
    }
    this.status = { ...this.status, pendingCount: this.queue.length };
  }

  private persistQueue(): void {
    if (!this.activeUid) return;
    try {
      localStorage.setItem(`${QUEUE_KEY}_${this.activeUid}`, JSON.stringify(this.queue));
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

export const syncSystem = new SyncSystem();
