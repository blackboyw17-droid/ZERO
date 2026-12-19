import { loggingSystem } from './loggingSystem';
import { errorHandling } from './errorHandling';
import { permissionManager } from './permissionManager';
import { securitySystem } from './security';
import { BLUEPRINT_LIMITS, type ImportedFile } from '../types/zero';

const FILES_STORAGE_KEY = 'zero_imported_files_v1';

const SUPPORTED_MIME_PREFIXES = ['text/', 'image/', 'application/pdf', 'application/json'];

class FileAccessSystem {
  private files: ImportedFile[] = [];
  private listeners = new Set<() => void>();
  private ownerId = 'local';

  public init(ownerId = 'local'): void {
    this.ownerId = ownerId;
    try {
      const raw = localStorage.getItem(`${FILES_STORAGE_KEY}_${ownerId}`);
      this.files = raw ? (JSON.parse(raw) as ImportedFile[]) : [];
    } catch {
      this.files = [];
    }
    this.notify();
  }

  public isSupportedFile(file: File): boolean {
    if (file.size > BLUEPRINT_LIMITS.FILE_SIZE_MAX) return false;
    if (SUPPORTED_MIME_PREFIXES.some((p) => file.type.startsWith(p))) return true;
    const ext = file.name.toLowerCase();
    return ext.endsWith('.txt') || ext.endsWith('.md') || ext.endsWith('.csv') || ext.endsWith('.json') || ext.endsWith('.pdf');
  }

  /**
   * Read-only import: reads the selected File into an isolated internal copy
   * without ever modifying, renaming, or deleting the user's original device file.
   */
  public async importReadOnlyFile(file: File, ownerId: string): Promise<{ ok: boolean; item?: ImportedFile; error?: string }> {
    if (!permissionManager.isModuleAllowed('notes', 'storage_read') || permissionManager.getStatus('storage_read') === 'denied') {
      return { ok: false, error: 'Storage read permission denied' };
    }

    if (!this.isSupportedFile(file)) {
      errorHandling.report({
        type: 'validation',
        severity: 'low',
        source: 'FileAccessSystem',
        rawError: `Unsupported or oversized file: ${file.name} (${file.type})`,
        userMessageAr: 'صيغة الملف غير مدعومة أو حجمه يتجاوز الحد المسموح (50 ميجابايت).',
        userMessageEn: 'Unsupported file format or size exceeds 50 MB limit.',
      });
      return { ok: false, error: 'Unsupported or oversized file' };
    }

    try {
      let previewText = '';
      let objectUrl: string | undefined;

      if (file.type.startsWith('text/') || file.type === 'application/json' || /\.(txt|md|csv|json)$/i.test(file.name)) {
        const text = await file.text();
        previewText = text.slice(0, BLUEPRINT_LIMITS.FILE_PREVIEW_MAX);
      } else if (file.type.startsWith('image/') || file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        objectUrl = URL.createObjectURL(file);
        previewText = `${file.type || 'application/octet-stream'} · ${Math.round(file.size / 1024)} KB (Read-only internal snapshot)`;
      }

      const checksum = await securitySystem.computeChecksum(`${file.name}:${file.size}:${previewText.slice(0, 200)}`);

      const imported: ImportedFile = {
        id: `fil_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        ownerId,
        fileName: file.name.slice(0, BLUEPRINT_LIMITS.FILE_NAME_MAX),
        mimeType: (file.type || 'application/octet-stream').slice(0, BLUEPRINT_LIMITS.MIME_TYPE_MAX),
        sizeBytes: file.size,
        previewText,
        objectUrl,
        checksum,
      };

      this.files = [imported, ...this.files];
      this.persist();
      loggingSystem.log('info', 'FileAccessSystem', `Imported read-only copy of ${imported.fileName}`);
      this.notify();
      return { ok: true, item: imported };
    } catch (err) {
      errorHandling.report({
        type: 'storage',
        severity: 'medium',
        source: 'FileAccessSystem',
        rawError: err,
        userMessageAr: 'تعذر قراءة الملف المحدد. قد يكون تالفًا أو محميًا.',
        userMessageEn: 'Unable to read selected file; it may be corrupted or restricted.',
      });
      return { ok: false, error: 'Failed to read file' };
    }
  }

  public removeInternalCopy(id: string): void {
    const target = this.files.find((f) => f.id === id);
    if (target?.objectUrl) {
      URL.revokeObjectURL(target.objectUrl);
    }
    this.files = this.files.filter((f) => f.id !== id);
    this.persist();
    loggingSystem.log('info', 'FileAccessSystem', `Removed internal app copy ${id} (original file untouched)`);
    this.notify();
  }

  public getFiles(): ImportedFile[] {
    return this.files;
  }

  public replaceFromCloud(cloudFiles: ImportedFile[], ownerId: string): void {
    this.ownerId = ownerId;
    const localUrls = new Map(this.files.map((f) => [f.id, f.objectUrl]));
    this.files = cloudFiles.map((f) => ({ ...f, objectUrl: localUrls.get(f.id) }));
    this.persist();
    this.notify();
  }

  private persist(): void {
    try {
      // Never persist blob objectUrls across reloads
      const serializable = this.files.map(({ objectUrl: _u, ...rest }) => rest);
      localStorage.setItem(`${FILES_STORAGE_KEY}_${this.ownerId}`, JSON.stringify(serializable));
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

export const fileAccessSystem = new FileAccessSystem();
