import React, { useMemo, useState } from 'react';
import {
  Plus,
  CheckCircle2,
  Circle,
  Trash2,
  Lock,
  Unlock,
  Power,
  X,
  Edit3,
  Search,
} from 'lucide-react';
import { activitySystem } from '../core/activitySystem';
import { dataManagement } from '../core/dataManagement';
import { dataProcessing } from '../core/dataProcessing';
import { moduleSystem } from '../core/moduleSystem';
import { getRecordCategoryMeta, RECORD_CATEGORIES } from '../core/recordCategories';
import { securitySystem } from '../core/security';
import { languageSystem } from '../core/languageSystem';
import { CategoryBadge, CategoryIcon } from './CategoryBadge';
import { CategorySelector } from './CategorySelector';
import {
  RecordPriority,
  RecordStatus,
  RecordType,
  type LifeRecord,
  type ModuleCategory,
  type ZeroModule,
} from '../types/zero';

interface ModulesViewProps {
  ownerId: string;
  modules: ZeroModule[];
  records: LifeRecord[];
  activeModuleFilter: string;
  onSelectModuleFilter: (moduleId: string) => void;
  onSyncRecord: (recordId: string, op: 'upsert' | 'delete') => void;
  onSyncModule: (moduleId: string) => void;
  openCreateInitially?: boolean;
  onConsumedCreateTrigger?: () => void;
}

export const ModulesView: React.FC<ModulesViewProps> = ({
  ownerId,
  modules,
  records,
  activeModuleFilter,
  onSelectModuleFilter,
  onSyncRecord,
  onSyncModule,
  openCreateInitially,
  onConsumedCreateTrigger,
}) => {
  const isAr = languageSystem.isRTL();
  const [showRecordModal, setShowRecordModal] = useState(Boolean(openCreateInitially));
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [showAddModuleModal, setShowAddModuleModal] = useState(false);
  const [sortBy, setSortBy] = useState<'newest' | 'priority' | 'title'>('newest');
  const [categoryFilter, setCategoryFilter] = useState<'all' | RecordType>('all');
  const [recordSearch, setRecordSearch] = useState('');
  const [decryptedMap, setDecryptedMap] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  // Create / Edit Record state
  const [moduleId, setModuleId] = useState(
    activeModuleFilter !== 'all' ? activeModuleFilter : 'productivity'
  );
  const [type, setType] = useState<RecordType>(RecordType.TASK);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [priority, setPriority] = useState<RecordPriority>(RecordPriority.MEDIUM);
  const [status, setStatus] = useState<RecordStatus>(RecordStatus.PENDING);
  const [numericValue, setNumericValue] = useState('0');
  const [tagsRaw, setTagsRaw] = useState('');
  const [encrypt, setEncrypt] = useState(false);

  // Register Custom Module state
  const [newModId, setNewModId] = useState('');
  const [newModName, setNewModName] = useState('');
  const [newModCategory, setNewModCategory] = useState<ModuleCategory>('productivity');

  React.useEffect(() => {
    if (openCreateInitially) {
      resetRecordForm();
      setShowRecordModal(true);
      onConsumedCreateTrigger?.();
    }
  }, [openCreateInitially, onConsumedCreateTrigger]);

  const resetRecordForm = () => {
    setEditingRecordId(null);
    setModuleId(activeModuleFilter !== 'all' ? activeModuleFilter : 'productivity');
    setType(categoryFilter !== 'all' ? categoryFilter : RecordType.TASK);
    setTitle('');
    setContent('');
    setPriority(RecordPriority.MEDIUM);
    setStatus(RecordStatus.PENDING);
    setNumericValue('0');
    setTagsRaw('');
    setEncrypt(false);
    setFeedback(null);
  };

  const openEditRecord = async (rec: LifeRecord) => {
    setEditingRecordId(rec.id);
    setModuleId(rec.moduleId);
    setType(rec.type);
    setTitle(rec.title);
    if (rec.isEncrypted && rec.encryptedPayload) {
      const plain = await securitySystem.decryptSensitive(rec.encryptedPayload);
      setContent(plain);
    } else {
      setContent(rec.content);
    }
    setPriority(rec.priority);
    setStatus(rec.status);
    setNumericValue(String(rec.numericValue || 0));
    setTagsRaw(rec.tags.join(', '));
    setEncrypt(rec.isEncrypted);
    setFeedback(null);
    setShowRecordModal(true);
  };

  const currentModuleObj = useMemo(
    () =>
      activeModuleFilter === 'all'
        ? null
        : modules.find((m) => m.id === activeModuleFilter) || null,
    [activeModuleFilter, modules]
  );

  const categoryCounts = useMemo(() => {
    const map = new Map<RecordType, number>();
    for (const r of records) {
      if (activeModuleFilter !== 'all' && r.moduleId !== activeModuleFilter) continue;
      map.set(r.type, (map.get(r.type) || 0) + 1);
    }
    return map;
  }, [records, activeModuleFilter]);

  const visibleRecords = useMemo(() => {
    const q = recordSearch.trim().toLowerCase();
    const filtered = records.filter((r) => {
      const modOk =
        activeModuleFilter === 'all'
          ? moduleSystem.isModuleEnabled(r.moduleId)
          : r.moduleId === activeModuleFilter;
      if (!modOk) return false;
      if (categoryFilter !== 'all' && r.type !== categoryFilter) return false;
      if (q) {
        const meta = getRecordCategoryMeta(r.type);
        const matchText =
          r.title.toLowerCase().includes(q) ||
          (!r.isEncrypted && r.content.toLowerCase().includes(q)) ||
          r.tags.some((t) => t.toLowerCase().includes(q)) ||
          meta.labelAr.toLowerCase().includes(q) ||
          meta.labelEn.toLowerCase().includes(q);
        if (!matchText) return false;
      }
      return true;
    });
    return dataProcessing.sortRecords(filtered, sortBy);
  }, [records, activeModuleFilter, categoryFilter, recordSearch, sortBy]);

  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const tags = tagsRaw
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 10);
    const parsedNum = Number(numericValue) || 0;

    if (editingRecordId) {
      const res = await dataManagement.updateRecord(
        editingRecordId,
        {
          moduleId,
          type,
          title,
          plainContent: content,
          priority,
          status,
          tags,
          numericValue: parsedNum,
          encrypt,
        },
        ownerId
      );
      if (!res.ok || !res.record) {
        setFeedback(res.error || languageSystem.t('validation_failed'));
        return;
      }
      onSyncRecord(res.record.id, 'upsert');
      resetRecordForm();
      setShowRecordModal(false);
      return;
    }

    const res = await dataManagement.createRecord(
      {
        moduleId,
        type,
        title,
        content,
        priority,
        status,
        tags,
        numericValue: parsedNum,
        encrypt,
      },
      ownerId
    );

    if (res.duplicate) {
      setFeedback(languageSystem.t('duplicate_prevented'));
      return;
    }
    if (!res.ok || !res.record) {
      setFeedback(res.error || languageSystem.t('validation_failed'));
      return;
    }

    const catMeta = getRecordCategoryMeta(res.record.type);
    activitySystem.logActivity({
      kind:
        res.record.type === RecordType.FITNESS
          ? 'fitness_logged'
          : res.record.type === RecordType.EDUCATION || res.record.type === RecordType.READING
          ? 'study_logged'
          : res.record.type === RecordType.NOTE
          ? 'note_created'
          : 'task_created',
      title: res.record.title,
      detail: isAr ? catMeta.labelAr : catMeta.labelEn,
      minutes: parsedNum > 0 && (res.record.type === RecordType.FITNESS || res.record.type === RecordType.EDUCATION || res.record.type === RecordType.READING) ? parsedNum : undefined,
    });

    onSyncRecord(res.record.id, 'upsert');
    resetRecordForm();
    setShowRecordModal(false);
  };

  const handleToggleStatus = async (rec: LifeRecord) => {
    const nextStatus =
      rec.status === RecordStatus.COMPLETED ? RecordStatus.PENDING : RecordStatus.COMPLETED;
    const res = await dataManagement.updateRecord(rec.id, { status: nextStatus }, ownerId);
    if (res.ok) {
      if (nextStatus === RecordStatus.COMPLETED) {
        activitySystem.logActivity({
          kind: 'task_completed',
          title: rec.title,
          detail: languageSystem.t(`type_${rec.type}`),
        });
      }
      onSyncRecord(rec.id, 'upsert');
    }
  };

  const handleDelete = (id: string) => {
    if (dataManagement.deleteRecord(id, ownerId)) {
      onSyncRecord(id, 'delete');
    }
  };

  const handleDecryptToggle = async (rec: LifeRecord) => {
    if (decryptedMap[rec.id]) {
      const next = { ...decryptedMap };
      delete next[rec.id];
      setDecryptedMap(next);
      return;
    }
    const plain = await securitySystem.decryptSensitive(rec.encryptedPayload);
    setDecryptedMap((prev) => ({ ...prev, [rec.id]: plain }));
  };

  const handleToggleModule = (modId: string) => {
    const updated = moduleSystem.toggleModule(modId, ownerId);
    if (updated) onSyncModule(modId);
  };

  const handleRegisterModule = (e: React.FormEvent) => {
    e.preventDefault();
    const res = moduleSystem.registerModule({
      id: newModId,
      ownerId,
      name: newModName,
      category: newModCategory,
    });
    if (res.ok && res.module) {
      onSyncModule(res.module.id);
      setNewModId('');
      setNewModName('');
      setShowAddModuleModal(false);
    } else {
      setFeedback(res.error || 'Could not register module');
    }
  };

  const selectedCatMeta = getRecordCategoryMeta(type);

  return (
    <div className="space-y-5">
      {/* Header & Module Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {languageSystem.t('nav_modules')}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {isAr
              ? 'إدارة 20 فئة شخصية متكاملة مع البحث والتشفير والمزامنة السحابية.'
              : 'Manage 20 life record categories with search, vault encryption, and cloud sync.'}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setShowAddModuleModal(true)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            {isAr ? '+ قسم جديد' : '+ New Module'}
          </button>
          <button
            onClick={() => {
              resetRecordForm();
              setShowRecordModal(true);
            }}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white whitespace-nowrap"
            style={{ backgroundColor: 'var(--zero-accent)' }}
          >
            <Plus className="w-4 h-4" />
            <span>{languageSystem.t('add_record')}</span>
          </button>
        </div>
      </div>

      {/* Module Selector Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <button
          onClick={() => onSelectModuleFilter('all')}
          className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
            activeModuleFilter === 'all'
              ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
          }`}
        >
          {languageSystem.t('all_types')}
        </button>
        {modules.map((m) => (
          <button
            key={m.id}
            onClick={() => onSelectModuleFilter(m.id)}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              activeModuleFilter === m.id
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            } ${!m.enabled ? 'opacity-60' : ''}`}
          >
            {m.name} {!m.enabled ? `(${isAr ? 'معطل' : 'Off'})` : ''}
          </button>
        ))}
      </div>

      {/* 20-Category Filter Strip + Inline Search */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 space-y-2.5">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
          <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <input
            type="search"
            value={recordSearch}
            onChange={(e) => setRecordSearch(e.target.value)}
            placeholder={isAr ? 'ابحث بالعنوان أو الوسوم أو الفئة...' : 'Filter by title, tag, or category...'}
            className="flex-1 bg-transparent text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <button
            onClick={() => setCategoryFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
              categoryFilter === 'all'
                ? 'text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
            style={categoryFilter === 'all' ? { backgroundColor: 'var(--zero-accent)' } : undefined}
          >
            {languageSystem.t('all_types')} ({records.length})
          </button>
          {RECORD_CATEGORIES.map((cat) => {
            const count = categoryCounts.get(cat.type) || 0;
            const active = categoryFilter === cat.type;
            return (
              <button
                key={cat.type}
                onClick={() => setCategoryFilter(cat.type)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-medium whitespace-nowrap shrink-0 border transition-colors ${
                  active
                    ? 'text-white border-transparent'
                    : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
                style={active ? { backgroundColor: cat.color } : undefined}
              >
                <span style={{ color: active ? '#ffffff' : cat.color }}>
                  <CategoryIcon type={cat.type} className="w-3.5 h-3.5" />
                </span>
                <span>{isAr ? cat.labelAr : cat.labelEn}</span>
                {count > 0 && <span className="opacity-75 tabular-nums">({count})</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Module Health Bar */}
      {currentModuleObj && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {currentModuleObj.name}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {currentModuleObj.category} · {currentModuleObj.status} · v{currentModuleObj.version}
            </p>
          </div>
          <button
            onClick={() => handleToggleModule(currentModuleObj.id)}
            className={`min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium transition-colors ${
              currentModuleObj.enabled
                ? 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                : 'text-white'
            }`}
            style={!currentModuleObj.enabled ? { backgroundColor: 'var(--zero-accent)' } : undefined}
          >
            <Power className="w-3.5 h-3.5" />
            <span>
              {currentModuleObj.enabled
                ? isAr
                  ? 'تعطيل القسم'
                  : 'Disable Module'
                : isAr
                ? 'تفعيل القسم'
                : 'Enable Module'}
            </span>
          </button>
        </div>
      )}

      {/* Records List */}
      {currentModuleObj && !currentModuleObj.enabled ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center space-y-3">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {languageSystem.t('module_disabled_msg')}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {visibleRecords.length} {isAr ? 'سجل' : 'records'}
            </span>
            <div className="flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1 rounded-xl">
              {(['newest', 'priority', 'title'] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setSortBy(s)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                    sortBy === s
                      ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {s === 'newest'
                    ? isAr
                      ? 'الأحدث'
                      : 'Newest'
                    : s === 'priority'
                    ? isAr
                      ? 'الأولوية'
                      : 'Priority'
                    : isAr
                    ? 'الاسم'
                    : 'Title'}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
            {visibleRecords.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
                {languageSystem.t('empty_records')}
              </div>
            ) : (
              visibleRecords.map((rec) => {
                const done = rec.status === RecordStatus.COMPLETED;
                const decrypted = decryptedMap[rec.id];
                return (
                  <div key={rec.id} className="p-4 flex items-start gap-3">
                    <button
                      onClick={() => void handleToggleStatus(rec)}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                    >
                      {done ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Circle className="w-5 h-5" />
                      )}
                    </button>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <CategoryBadge type={rec.type} isAr={isAr} />
                        <h3
                          className={`text-sm font-semibold ${
                            done
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {rec.title}
                        </h3>
                      </div>

                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {rec.moduleId} · {languageSystem.t(`priority_${rec.priority}`)} ·{' '}
                        {languageSystem.t(`status_${rec.status}`)}
                        {rec.numericValue > 0 ? ` · ${rec.numericValue}` : ''}
                        {rec.tags.length > 0 ? ` · ${rec.tags.join(', ')}` : ''}
                      </p>

                      {rec.isEncrypted ? (
                        <div className="pt-0.5">
                          {decrypted ? (
                            <p className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 p-2.5 rounded-lg">
                              {decrypted}
                            </p>
                          ) : (
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {languageSystem.t('encrypted_badge')}
                            </p>
                          )}
                        </div>
                      ) : (
                        rec.content && (
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            {rec.content}
                          </p>
                        )
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {rec.isEncrypted && (
                        <button
                          onClick={() => void handleDecryptToggle(rec)}
                          aria-label="Decrypt"
                          className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          {decrypted ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                        </button>
                      )}
                      <button
                        onClick={() => void openEditRecord(rec)}
                        aria-label={languageSystem.t('edit')}
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(rec.id)}
                        aria-label={languageSystem.t('delete')}
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Create / Edit Record Modal */}
      {showRecordModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowRecordModal(false)}
        >
          <form
            onSubmit={(e) => void handleSaveRecord(e)}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {editingRecordId
                  ? languageSystem.t('edit_record')
                  : languageSystem.t('add_record')}
              </h2>
              <button
                type="button"
                onClick={() => setShowRecordModal(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {feedback && (
              <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 p-3 rounded-xl">
                {feedback}
              </p>
            )}

            {/* Searchable 20-Category Selector */}
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                {languageSystem.t('select_category')} (20)
              </label>
              <CategorySelector
                value={type}
                onChange={setType}
                onSuggestModule={(suggestedMod) => {
                  if (!editingRecordId && moduleSystem.isModuleEnabled(suggestedMod)) {
                    setModuleId(suggestedMod);
                  }
                }}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {languageSystem.t('nav_modules')}
                </label>
                <select
                  value={moduleId}
                  onChange={(e) => setModuleId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  {modules
                    .filter((m) => m.enabled)
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {isAr ? 'الحالة' : 'Status'}
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as RecordStatus)}
                  className="w-full px-3 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  {Object.values(RecordStatus).map((st) => (
                    <option key={st} value={st}>
                      {languageSystem.t(`status_${st}`)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {isAr ? 'العنوان' : 'Title'}
              </label>
              <input
                required
                maxLength={200}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {isAr ? 'التفاصيل' : 'Details'}
              </label>
              <textarea
                rows={3}
                maxLength={4000}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {isAr ? 'الأولوية' : 'Priority'}
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as RecordPriority)}
                  className="w-full px-3 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  {Object.values(RecordPriority).map((p) => (
                    <option key={p} value={p}>
                      {languageSystem.t(`priority_${p}`)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {isAr ? selectedCatMeta.numericLabelAr : selectedCatMeta.numericLabelEn}
                </label>
                <input
                  type="number"
                  step="any"
                  value={numericValue}
                  onChange={(e) => setNumericValue(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono-tabular"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {isAr ? 'وسوم (مفصولة بفاصلة)' : 'Tags (comma-separated)'}
              </label>
              <input
                value={tagsRaw}
                onChange={(e) => setTagsRaw(e.target.value)}
                placeholder="work, focus"
                className="w-full px-3 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>

            <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={encrypt}
                onChange={(e) => setEncrypt(e.target.checked)}
                className="w-4 h-4 rounded"
              />
              <span>{languageSystem.t('encrypt_record')}</span>
            </label>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowRecordModal(false)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {languageSystem.t('cancel')}
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl text-sm font-medium text-white"
                style={{ backgroundColor: 'var(--zero-accent)' }}
              >
                {languageSystem.t('save')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Register Custom Module Modal */}
      {showAddModuleModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowAddModuleModal(false)}
        >
          <form
            onSubmit={handleRegisterModule}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4"
          >
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {isAr ? 'تسجيل قسم جديد في ZERO' : 'Register New ZERO Module'}
            </h2>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {isAr ? 'المعرّف (إنجليزي)' : 'Module ID'}
              </label>
              <input
                required
                pattern="^[a-zA-Z0-9_-]+$"
                placeholder="study_hub"
                value={newModId}
                onChange={(e) => setNewModId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {isAr ? 'اسم القسم' : 'Display Name'}
              </label>
              <input
                required
                value={newModName}
                onChange={(e) => setNewModName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {isAr ? 'التصنيف' : 'Category'}
              </label>
              <select
                value={newModCategory}
                onChange={(e) => setNewModCategory(e.target.value as ModuleCategory)}
                className="w-full px-3 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="productivity">productivity</option>
                <option value="wellness">wellness</option>
                <option value="finance">finance</option>
                <option value="knowledge">knowledge</option>
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddModuleModal(false)}
                className="px-4 py-2 rounded-xl text-sm text-slate-600 dark:text-slate-300"
              >
                {languageSystem.t('cancel')}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-sm font-medium text-white"
                style={{ backgroundColor: 'var(--zero-accent)' }}
              >
                {languageSystem.t('save')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
