import React, { useRef, useState } from 'react';
import { FileUp, FileText, Image as ImageIcon, ShieldCheck, Trash2, Eye } from 'lucide-react';
import { fileAccessSystem } from '../core/fileAccessSystem';
import { languageSystem } from '../core/languageSystem';
import type { ImportedFile } from '../types/zero';

interface FilesViewProps {
  ownerId: string;
  files: ImportedFile[];
  onSyncFile: (id: string, op: 'upsert' | 'delete') => void;
}

export const FilesView: React.FC<FilesViewProps> = ({ ownerId, files, onSyncFile }) => {
  const isAr = languageSystem.isRTL();
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<ImportedFile | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusMsg(null);
    const res = await fileAccessSystem.importReadOnlyFile(file, ownerId);
    if (res.ok && res.item) {
      setSelectedFile(res.item);
      onSyncFile(res.item.id, 'upsert');
    } else {
      setStatusMsg(res.error || 'Could not import file');
    }
    e.target.value = '';
  };

  const handleRemove = (id: string) => {
    fileAccessSystem.removeInternalCopy(id);
    if (selectedFile?.id === id) setSelectedFile(null);
    onSyncFile(id, 'delete');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {languageSystem.t('nav_files')}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>
              {isAr
                ? 'وضع القراءة فقط: يتم استيراد نسخة داخلية دون تعديل أو حذف ملفاتك الأصلية.'
                : 'Read-only access: internal copies are imported without modifying or deleting originals.'}
            </span>
          </p>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.txt,.md,.csv,.json,image/*"
          onChange={(e) => void handleFilePick(e)}
          className="hidden"
        />
        <button
          onClick={() => inputRef.current?.click()}
          className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-white shrink-0"
          style={{ backgroundColor: 'var(--zero-accent)' }}
        >
          <FileUp className="w-4 h-4" />
          <span>{languageSystem.t('import_file')}</span>
        </button>
      </div>

      {statusMsg && (
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 text-xs">
          {statusMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
          {files.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              {languageSystem.t('empty_files')}
            </div>
          ) : (
            files.map((f) => (
              <div
                key={f.id}
                className={`p-4 flex items-center justify-between gap-3 ${
                  selectedFile?.id === f.id ? 'bg-slate-50 dark:bg-slate-800/60' : ''
                }`}
              >
                <button
                  onClick={() => setSelectedFile(f)}
                  className="flex items-center gap-3 min-w-0 flex-1 text-start"
                >
                  <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                    {f.mimeType.startsWith('image/') ? (
                      <ImageIcon className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    ) : (
                      <FileText className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {f.fileName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular truncate">
                      {Math.max(1, Math.round(f.sizeBytes / 1024))} KB · {f.checksum.slice(0, 8)}
                    </p>
                  </div>
                </button>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => setSelectedFile(f)}
                    aria-label="View"
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleRemove(f.id)}
                    aria-label={languageSystem.t('delete')}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 min-h-[260px]">
          {!selectedFile ? (
            <div className="h-full flex items-center justify-center text-sm text-slate-400 py-16">
              {isAr ? 'اختر ملفًا لمعاينة محتواه بأمان.' : 'Select a file to preview its read-only copy.'}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {selectedFile.fileName}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                  {selectedFile.mimeType} · SHA-256: {selectedFile.checksum.slice(0, 16)}
                </p>
              </div>

              {selectedFile.mimeType.startsWith('image/') && selectedFile.objectUrl ? (
                <img
                  src={selectedFile.objectUrl}
                  alt={selectedFile.fileName}
                  referrerPolicy="no-referrer"
                  className="max-h-96 w-auto rounded-xl border border-slate-200 dark:border-slate-800"
                />
              ) : selectedFile.mimeType === 'application/pdf' && selectedFile.objectUrl ? (
                <iframe
                  title={selectedFile.fileName}
                  src={selectedFile.objectUrl}
                  className="w-full h-96 rounded-xl border border-slate-200 dark:border-slate-800"
                />
              ) : (
                <pre className="whitespace-pre-wrap text-xs font-mono-tabular text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 p-4 rounded-xl max-h-96 overflow-y-auto">
                  {selectedFile.previewText}
                </pre>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
