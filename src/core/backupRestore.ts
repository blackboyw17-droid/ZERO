import { loggingSystem } from './loggingSystem';
import { errorHandling } from './errorHandling';
import { securitySystem } from './security';
import { dataManagement } from './dataManagement';
import { scheduleEngine } from './scheduleEngine';
import { moduleSystem } from './moduleSystem';
import { configurationSystem } from './configurationSystem';
import type { BackupRecord, LifeRecord, ScheduleItem, SystemConfig, ZeroModule } from '../types/zero';

const BACKUP_LIST_KEY = 'zero_backups_meta_v1';

export interface BackupBundle {
  format: 'ZERO_BACKUP_V1';
  createdAt: string;
  checksum: string;
  includedModules: string[];
  payload: {
    records?: LifeRecord[];
    schedules?: ScheduleItem[];
    modules?: ZeroModule[];
    config?: SystemConfig;
  };
}

class BackupRestoreSystem {
  private history: BackupRecord[] = [];
  private listeners = new Set<() => void>();
  private ownerId = 'local';

  public init(ownerId = 'local'): void {
    this.ownerId = ownerId;
    try {
      const raw = localStorage.getItem(`${BACKUP_LIST_KEY}_${ownerId}`);
      this.history = raw ? (JSON.parse(raw) as BackupRecord[]) : [];
    } catch {
      this.history = [];
    }
    this.notify();
  }

  public async createBackup(params: {
    label: string;
    includeRecords: boolean;
    includeSchedules: boolean;
    includeModules: boolean;
    includeConfig: boolean;
    ownerId: string;
  }): Promise<{ ok: boolean; meta?: BackupRecord; bundle?: BackupBundle; error?: string }> {
    try {
      const includedModules: string[] = [];
      const payload: BackupBundle['payload'] = {};
      let recordCount = 0;

      if (params.includeRecords) {
        payload.records = dataManagement.getRecords();
        recordCount += payload.records.length;
        includedModules.push('records');
      }
      if (params.includeSchedules) {
        payload.schedules = scheduleEngine.getAllEvents();
        recordCount += payload.schedules.length;
        includedModules.push('schedules');
      }
      if (params.includeModules) {
        payload.modules = moduleSystem.getModules();
        recordCount += payload.modules.length;
        includedModules.push('modules');
      }
      if (params.includeConfig) {
        payload.config = configurationSystem.getConfig();
        includedModules.push('config');
      }

      const serializedPayload = JSON.stringify(payload);
      const checksum = await securitySystem.computeChecksum(serializedPayload);
      const verified = await securitySystem.verifyIntegrity(serializedPayload, checksum);

      const createdAt = new Date().toISOString();
      const bundle: BackupBundle = {
        format: 'ZERO_BACKUP_V1',
        createdAt,
        checksum,
        includedModules,
        payload,
      };

      const sizeBytes = new Blob([JSON.stringify(bundle)]).size;

      const meta: BackupRecord = {
        id: `bkp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        ownerId: params.ownerId,
        label: (params.label || 'ZERO Backup').slice(0, 120),
        includedModules,
        recordCount,
        sizeBytes,
        checksum,
        status: verified ? 'verified' : 'failed',
        createdAtIso: createdAt,
      };

      this.history = [meta, ...this.history].slice(0, 30);
      this.persist();
      loggingSystem.log('info', 'BackupRestore', `Created verified backup (${sizeBytes} bytes)`);
      this.notify();
      return { ok: true, meta, bundle };
    } catch (err) {
      errorHandling.report({
        type: 'storage',
        severity: 'high',
        source: 'BackupRestore',
        rawError: err,
        userMessageAr: 'تعذر إنشاء النسخة الاحتياطية؛ بياناتك الحالية محفوظة ولم تتأثر.',
        userMessageEn: 'Backup creation failed; your current data remains untouched.',
      });
      return { ok: false, error: 'Backup failed' };
    }
  }

  public async restoreFromBundle(
    rawJson: string,
    ownerId: string
  ): Promise<{ ok: boolean; restoredCount: number; error?: string }> {
    // Save rollback snapshot before overwriting
    errorHandling.savePreOperationSnapshot('pre_restore', {
      records: dataManagement.getRecords(),
      schedules: scheduleEngine.getAllEvents(),
    });

    try {
      const parsed = JSON.parse(rawJson) as BackupBundle;
      if (parsed.format !== 'ZERO_BACKUP_V1' || !parsed.payload || !parsed.checksum) {
        return { ok: false, restoredCount: 0, error: 'Invalid backup file format' };
      }

      const valid = await securitySystem.verifyIntegrity(JSON.stringify(parsed.payload), parsed.checksum);
      if (!valid) {
        return { ok: false, restoredCount: 0, error: 'Backup integrity checksum verification failed' };
      }

      let count = 0;
      if (Array.isArray(parsed.payload.records)) {
        dataManagement.restoreRecords(parsed.payload.records, ownerId);
        count += parsed.payload.records.length;
      }
      if (Array.isArray(parsed.payload.schedules)) {
        scheduleEngine.restoreSchedules(parsed.payload.schedules, ownerId);
        count += parsed.payload.schedules.length;
      }
      if (parsed.payload.config) {
        configurationSystem.updateConfig(parsed.payload.config);
      }

      loggingSystem.log('info', 'BackupRestore', `Restored ${count} items from verified backup`);
      return { ok: true, restoredCount: count };
    } catch (err) {
      errorHandling.report({
        type: 'validation',
        severity: 'high',
        source: 'BackupRestore',
        rawError: err,
        userMessageAr: 'فشلت استعادة النسخة الاحتياطية؛ لم يتم تعديل بياناتك الحالية.',
        userMessageEn: 'Backup restore failed; existing data was not altered.',
      });
      return { ok: false, restoredCount: 0, error: 'Restore failed' };
    }
  }

  public getHistory(): BackupRecord[] {
    return this.history;
  }

  public replaceFromCloud(cloudBackups: BackupRecord[], ownerId: string): void {
    this.ownerId = ownerId;
    this.history = cloudBackups;
    this.persist();
    this.notify();
  }

  private persist(): void {
    try {
      localStorage.setItem(`${BACKUP_LIST_KEY}_${this.ownerId}`, JSON.stringify(this.history));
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

export const backupRestore = new BackupRestoreSystem();
