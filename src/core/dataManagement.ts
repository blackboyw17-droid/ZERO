import { loggingSystem } from './loggingSystem';
import { errorHandling } from './errorHandling';
import { moduleSystem } from './moduleSystem';
import { securitySystem } from './security';
import { getRecordCategoryMeta, normalizeRecordType } from './recordCategories';
import {
  BLUEPRINT_LIMITS,
  RecordPriority,
  RecordStatus,
  RecordType,
  type LifeRecord,
} from '../types/zero';

const RECORDS_STORAGE_KEY = 'zero_life_records_v1';

export interface RecordInput {
  moduleId: string;
  type: RecordType;
  title: string;
  content?: string;
  status?: RecordStatus;
  priority?: RecordPriority;
  tags?: string[];
  numericValue?: number;
  encrypt?: boolean;
}

class DataManagementSystem {
  private records: LifeRecord[] = [];
  private listeners = new Set<() => void>();
  private currentOwner = 'local';

  public init(ownerId = 'local'): void {
    this.currentOwner = ownerId;
    try {
      const raw = localStorage.getItem(`${RECORDS_STORAGE_KEY}_${ownerId}`);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<LifeRecord>[];
        if (Array.isArray(parsed)) {
          this.records = parsed.map((r) => this.repairIncompleteRecord(r, ownerId));
          loggingSystem.log('info', 'DataManagement', `Hydrated ${this.records.length} validated records`);
          this.notify();
          return;
        }
      }
    } catch (err) {
      errorHandling.report({
        type: 'storage',
        severity: 'medium',
        source: 'DataManagement',
        rawError: err,
        userMessageAr: 'تمت استعادة مخزن البيانات المحلي بعد تعذر قراءة السجل السابق.',
        userMessageEn: 'Recovered local data store after unreadable cache.',
      });
    }
    this.records = [];
    this.notify();
  }

  public repairIncompleteRecord(partial: Partial<LifeRecord>, ownerId: string): LifeRecord {
    const normalizedType = normalizeRecordType(partial.type);
    const defaultMod = getRecordCategoryMeta(normalizedType).defaultModuleId;
    return {
      id:
        partial.id && BLUEPRINT_LIMITS.ID_PATTERN.test(partial.id)
          ? partial.id.slice(0, BLUEPRINT_LIMITS.ID_MAX)
          : `rec_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      ownerId,
      moduleId: (partial.moduleId || defaultMod).slice(0, BLUEPRINT_LIMITS.MODULE_ID_MAX),
      type: normalizedType,
      title: (partial.title || 'Untitled').trim().slice(0, BLUEPRINT_LIMITS.TITLE_MAX),
      content: (partial.content || '').slice(0, BLUEPRINT_LIMITS.CONTENT_MAX),
      status: Object.values(RecordStatus).includes(partial.status as RecordStatus)
        ? (partial.status as RecordStatus)
        : RecordStatus.PENDING,
      priority: Object.values(RecordPriority).includes(partial.priority as RecordPriority)
        ? (partial.priority as RecordPriority)
        : RecordPriority.MEDIUM,
      tags: Array.isArray(partial.tags)
        ? partial.tags.filter((t) => typeof t === 'string').slice(0, BLUEPRINT_LIMITS.TAGS_MAX)
        : [],
      dedupeKey: (partial.dedupeKey || `dk_${Date.now()}`).slice(0, BLUEPRINT_LIMITS.ID_MAX),
      checksum: (partial.checksum || 'pending').slice(0, BLUEPRINT_LIMITS.CHECKSUM_MAX),
      numericValue: typeof partial.numericValue === 'number' && !Number.isNaN(partial.numericValue) ? partial.numericValue : 0,
      encryptedPayload: (partial.encryptedPayload || '').slice(0, BLUEPRINT_LIMITS.ENCRYPTED_PAYLOAD_MAX),
      isEncrypted: Boolean(partial.isEncrypted),
      syncVersion: typeof partial.syncVersion === 'number' && partial.syncVersion >= 1 ? partial.syncVersion : 1,
      createdAt: partial.createdAt,
      updatedAt: partial.updatedAt,
      localUpdatedAtMs: partial.localUpdatedAtMs || Date.now(),
    };
  }

  public validateRecord(record: LifeRecord): { ok: boolean; error?: string } {
    if (!BLUEPRINT_LIMITS.ID_PATTERN.test(record.id) || record.id.length > BLUEPRINT_LIMITS.ID_MAX) {
      return { ok: false, error: 'Invalid record ID' };
    }
    if (!record.title.trim() || record.title.length > BLUEPRINT_LIMITS.TITLE_MAX) {
      return { ok: false, error: 'Title must be 1–200 characters' };
    }
    if (record.content.length > BLUEPRINT_LIMITS.CONTENT_MAX) {
      return { ok: false, error: 'Content exceeds 4000 characters' };
    }
    if (record.tags.length > BLUEPRINT_LIMITS.TAGS_MAX) {
      return { ok: false, error: 'Maximum 10 tags allowed' };
    }
    if (!moduleSystem.isModuleEnabled(record.moduleId)) {
      return { ok: false, error: 'Target module is disabled' };
    }
    return { ok: true };
  }

  public async createRecord(
    input: RecordInput,
    ownerId: string
  ): Promise<{ ok: boolean; record?: LifeRecord; duplicate?: boolean; error?: string }> {
    if (!securitySystem.verifyUserBoundary(ownerId)) {
      return { ok: false, error: 'Unauthorized user boundary' };
    }

    const cleanTitle = input.title.trim().slice(0, BLUEPRINT_LIMITS.TITLE_MAX);
    const dedupeRaw = `${input.moduleId}:${input.type}:${cleanTitle.toLowerCase()}`;
    const dedupeKey = (await securitySystem.computeChecksum(dedupeRaw)).slice(0, 40);

    const existingDup = this.records.find(
      (r) => r.dedupeKey === dedupeKey && r.status !== RecordStatus.ARCHIVED
    );
    if (existingDup) {
      loggingSystem.log('warn', 'DataManagement', `Duplicate prevented for ${cleanTitle}`);
      return { ok: false, duplicate: true, error: 'Duplicate record' };
    }

    const plainContent = (input.content || '').slice(0, BLUEPRINT_LIMITS.CONTENT_MAX);
    const isEncrypted = Boolean(input.encrypt && plainContent.length > 0);
    const encryptedPayload = isEncrypted
      ? (await securitySystem.encryptSensitive(plainContent)).slice(0, BLUEPRINT_LIMITS.ENCRYPTED_PAYLOAD_MAX)
      : '';
    const storedContent = isEncrypted ? '' : plainContent;
    const checksum = await securitySystem.computeChecksum(`${cleanTitle}|${plainContent}|${input.numericValue || 0}`);

    const draft = this.repairIncompleteRecord(
      {
        id: `rec_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        moduleId: input.moduleId,
        type: input.type,
        title: cleanTitle,
        content: storedContent,
        status: input.status || RecordStatus.PENDING,
        priority: input.priority || RecordPriority.MEDIUM,
        tags: input.tags || [],
        dedupeKey,
        checksum,
        numericValue: input.numericValue ?? 0,
        encryptedPayload,
        isEncrypted,
        syncVersion: 1,
        localUpdatedAtMs: Date.now(),
      },
      ownerId
    );

    const check = this.validateRecord(draft);
    if (!check.ok) {
      return { ok: false, error: check.error };
    }

    this.records = [draft, ...this.records];
    this.persist();
    loggingSystem.log('info', 'DataManagement', `Created ${draft.type} record in ${draft.moduleId}`);
    moduleSystem.emitBusEvent(draft.moduleId, 'record_created', { id: draft.id, type: draft.type });
    this.notify();
    return { ok: true, record: draft };
  }

  public async updateRecord(
    recordId: string,
    patch: Partial<LifeRecord> & { plainContent?: string; encrypt?: boolean },
    ownerId: string
  ): Promise<{ ok: boolean; record?: LifeRecord; error?: string }> {
    const existing = this.records.find((r) => r.id === recordId);
    if (!existing) return { ok: false, error: 'Record not found' };
    if (!securitySystem.verifyUserBoundary(existing.ownerId) || existing.ownerId !== ownerId) {
      return { ok: false, error: 'Unauthorized' };
    }

    let content = existing.content;
    let encryptedPayload = existing.encryptedPayload;
    let isEncrypted = existing.isEncrypted;

    if (typeof patch.plainContent === 'string') {
      const wantEncrypt = patch.encrypt ?? existing.isEncrypted;
      if (wantEncrypt && patch.plainContent.length > 0) {
        isEncrypted = true;
        encryptedPayload = (await securitySystem.encryptSensitive(patch.plainContent)).slice(
          0,
          BLUEPRINT_LIMITS.ENCRYPTED_PAYLOAD_MAX
        );
        content = '';
      } else {
        isEncrypted = false;
        encryptedPayload = '';
        content = patch.plainContent.slice(0, BLUEPRINT_LIMITS.CONTENT_MAX);
      }
    }

    const nextType = patch.type ? normalizeRecordType(patch.type) : existing.type;
    const nextModuleId = (patch.moduleId ?? existing.moduleId).slice(0, BLUEPRINT_LIMITS.MODULE_ID_MAX);
    const nextTitle = (patch.title ?? existing.title).trim().slice(0, BLUEPRINT_LIMITS.TITLE_MAX);
    const nextNum = patch.numericValue ?? existing.numericValue;
    const dedupeRaw = `${nextModuleId}:${nextType}:${nextTitle.toLowerCase()}`;
    const dedupeKey = (await securitySystem.computeChecksum(dedupeRaw)).slice(0, 40);
    const checksum = await securitySystem.computeChecksum(`${nextTitle}|${content}|${encryptedPayload}|${nextNum}`);

    const updated: LifeRecord = {
      ...existing,
      moduleId: nextModuleId,
      type: nextType,
      title: nextTitle,
      content,
      status: patch.status ?? existing.status,
      priority: patch.priority ?? existing.priority,
      tags: patch.tags ? patch.tags.slice(0, BLUEPRINT_LIMITS.TAGS_MAX) : existing.tags,
      dedupeKey,
      numericValue: nextNum,
      encryptedPayload,
      isEncrypted,
      checksum,
      syncVersion: existing.syncVersion + 1,
      localUpdatedAtMs: Date.now(),
    };

    const valid = this.validateRecord(updated);
    if (!valid.ok) return { ok: false, error: valid.error };

    this.records = this.records.map((r) => (r.id === recordId ? updated : r));
    this.persist();
    loggingSystem.log('info', 'DataManagement', `Updated record ${recordId}`);
    this.notify();
    return { ok: true, record: updated };
  }

  public deleteRecord(recordId: string, ownerId: string): boolean {
    const target = this.records.find((r) => r.id === recordId);
    if (!target || target.ownerId !== ownerId) return false;
    this.records = this.records.filter((r) => r.id !== recordId);
    this.persist();
    loggingSystem.log('info', 'DataManagement', `Deleted record ${recordId}`);
    this.notify();
    return true;
  }

  public replaceFromCloud(cloudRecords: LifeRecord[], ownerId: string): void {
    this.currentOwner = ownerId;
    this.records = cloudRecords.map((r) => this.repairIncompleteRecord(r, ownerId));
    this.persist();
    this.notify();
  }

  public restoreRecords(records: LifeRecord[], ownerId: string): void {
    this.currentOwner = ownerId;
    const deduped = new Map<string, LifeRecord>();
    for (const r of records) {
      const fixed = this.repairIncompleteRecord(r, ownerId);
      deduped.set(fixed.id, fixed);
    }
    this.records = Array.from(deduped.values());
    this.persist();
    this.notify();
  }

  public getRecords(moduleFilter?: string): LifeRecord[] {
    if (!moduleFilter || moduleFilter === 'all') return this.records;
    return this.records.filter((r) => r.moduleId === moduleFilter);
  }

  private persist(): void {
    try {
      localStorage.setItem(`${RECORDS_STORAGE_KEY}_${this.currentOwner}`, JSON.stringify(this.records));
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

export const dataManagement = new DataManagementSystem();
