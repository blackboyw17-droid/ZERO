import React, { useRef, useState } from 'react';
import {
  Palette,
  RefreshCw,
  Shield,
  HardDriveDownload,
  Terminal,
  Download,
  Upload,
  Image as ImageIcon,
  Eye,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { themeEngine } from '../core/themeEngine';
import { ThemeStudioView } from './ThemeStudioView';
import { WallpaperVisual } from './WallpaperBackdrop';
import {
  LOGIN_WALLPAPERS,
  type WallpaperCategory,
} from '../core/loginWallpapers';
import { languageSystem } from '../core/languageSystem';
import { configurationSystem } from '../core/configurationSystem';
import { permissionManager, PERMISSION_CATALOG } from '../core/permissionManager';
import { securitySystem } from '../core/security';
import { backupRestore } from '../core/backupRestore';
import { updateManager, CURRENT_APP_VERSION, type VersionManifest } from '../core/updateManager';
import { loggingSystem } from '../core/loggingSystem';
import { errorHandling } from '../core/errorHandling';
import { appEngine } from '../core/appEngine';
import {
  AutoBackupInterval,
  LanguageCode,
  SystemEnvironment,
  type BackupRecord,
  type ConnectivityState,
  type LogLevel,
  type SyncStatusState,
} from '../types/zero';

interface SystemsHubViewProps {
  ownerId: string;
  user: User | null;
  connectivity: ConnectivityState;
  syncStatus: SyncStatusState;
  backups: BackupRecord[];
  onSyncNow: () => void;
  onSyncPrefs: () => void;
  onSyncConfig: () => void;
  onSyncBackup: (id: string) => void;
  onGoogleSignIn: () => void;
  onGoogleSignOut: () => void;
  onPreviewLoginScreen: () => void;
}

export const SystemsHubView: React.FC<SystemsHubViewProps> = ({
  ownerId,
  user,
  connectivity,
  syncStatus,
  backups,
  onSyncNow,
  onSyncPrefs,
  onSyncConfig,
  onSyncBackup,
  onGoogleSignIn,
  onGoogleSignOut,
  onPreviewLoginScreen,
}) => {
  const isAr = languageSystem.isRTL();
  const [tab, setTab] = useState<'appearance' | 'sync' | 'security' | 'backup' | 'logs'>('appearance');
  const [wpCategory, setWpCategory] = useState<'all' | WallpaperCategory>('all');

  const _themeTick = themeEngine.getPreferences().activeThemeId;
  void _themeTick;
  const currentLang = languageSystem.getLanguage();
  const cfg = configurationSystem.getConfig();
  const perms = permissionManager.getAllStatuses();
  const engineState = appEngine.getState();

  // Backup state
  const [bkpRecords, setBkpRecords] = useState(true);
  const [bkpSchedules, setBkpSchedules] = useState(true);
  const [bkpModules, setBkpModules] = useState(true);
  const [bkpConfig, setBkpConfig] = useState(true);
  const [pendingRestoreJson, setPendingRestoreJson] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const restoreInputRef = useRef<HTMLInputElement>(null);

  // Update state
  const [updateManifest, setUpdateManifest] = useState<VersionManifest | null>(updateManager.getLatestManifest());
  const [updateCheckMsg, setUpdateCheckMsg] = useState<string | null>(null);

  // Logs filter
  const [logLevel, setLogLevel] = useState<LogLevel | 'all'>('all');
  const logs = loggingSystem.getLogs({ level: logLevel });

  const tabs = [
    { id: 'appearance' as const, label: languageSystem.t('tab_appearance'), icon: <Palette className="w-4 h-4" /> },
    { id: 'sync' as const, label: languageSystem.t('tab_sync_conn'), icon: <RefreshCw className="w-4 h-4" /> },
    { id: 'security' as const, label: languageSystem.t('tab_security_perm'), icon: <Shield className="w-4 h-4" /> },
    { id: 'backup' as const, label: languageSystem.t('tab_backup_update'), icon: <HardDriveDownload className="w-4 h-4" /> },
    { id: 'logs' as const, label: languageSystem.t('tab_logs_config'), icon: <Terminal className="w-4 h-4" /> },
  ];

  const handleCreateBackup = async () => {
    const res = await backupRestore.createBackup({
      label: `ZERO-${new Date().toISOString().slice(0, 10)}`,
      includeRecords: bkpRecords,
      includeSchedules: bkpSchedules,
      includeModules: bkpModules,
      includeConfig: bkpConfig,
      ownerId,
    });
    if (res.ok && res.bundle && res.meta) {
      onSyncBackup(res.meta.id);
      const blob = new Blob([JSON.stringify(res.bundle, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `zero-backup-${res.meta.id}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setStatusBanner(isAr ? 'تم إنشاء النسخة الاحتياطية والتحقق من سلامتها.' : 'Backup created and verified.');
    }
  };

  const handlePickRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setPendingRestoreJson(text);
    e.target.value = '';
  };

  const confirmRestore = async () => {
    if (!pendingRestoreJson) return;
    const res = await backupRestore.restoreFromBundle(pendingRestoreJson, ownerId);
    setPendingRestoreJson(null);
    setStatusBanner(
      res.ok
        ? isAr
          ? `تمت استعادة ${res.restoredCount} عنصر بنجاح.`
          : `Restored ${res.restoredCount} items successfully.`
        : res.error || 'Restore failed'
    );
  };

  const handleCheckUpdates = async () => {
    const res = await updateManager.checkForUpdates();
    if (res.manifest) setUpdateManifest(res.manifest);
    if (res.status === 'up_to_date') {
      setUpdateCheckMsg(isAr ? `أنت على أحدث إصدار (v${CURRENT_APP_VERSION}).` : `You are on the latest version (v${CURRENT_APP_VERSION}).`);
    } else if (res.status === 'update_available') {
      setUpdateCheckMsg(isAr ? `يتوفر إصدار جديد v${res.manifest?.version}` : `New update available: v${res.manifest?.version}`);
    } else {
      setUpdateCheckMsg(isAr ? 'تعذر التحقق من الخادم المعتمد.' : 'Could not verify update server.');
    }
  };

  const handleExportDiagnostics = () => {
    const report = errorHandling.buildDiagnosticReport();
    const blob = new Blob([report], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zero-diagnostics-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          {languageSystem.t('systems_hub_title')}
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          {languageSystem.t('systems_hub_subtitle')}
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              tab === t.id
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {statusBanner && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 text-xs">
          {statusBanner}
        </div>
      )}

      {/* TAB 1: Theme Studio (1000+ Themes), Typography, Language & Login Wallpapers */}
      {tab === 'appearance' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="md:col-span-2">
            <ThemeStudioView onSyncPrefs={onSyncPrefs} />
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {languageSystem.t('language_label')}
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => {
                  languageSystem.setLanguage(LanguageCode.AR);
                  onSyncPrefs();
                }}
                className={`py-3 rounded-xl text-sm font-medium border ${
                  currentLang === LanguageCode.AR
                    ? 'text-white border-transparent'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
                style={currentLang === LanguageCode.AR ? { backgroundColor: 'var(--zero-accent)' } : undefined}
              >
                العربية (RTL)
              </button>
              <button
                onClick={() => {
                  languageSystem.setLanguage(LanguageCode.EN);
                  onSyncPrefs();
                }}
                className={`py-3 rounded-xl text-sm font-medium border ${
                  currentLang === LanguageCode.EN
                    ? 'text-white border-transparent'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
                style={currentLang === LanguageCode.EN ? { backgroundColor: 'var(--zero-accent)' } : undefined}
              >
                English (LTR)
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isAr
                ? 'يتم تطبيق اللغة والاتجاه والمظهر فورًا دون إعادة تشغيل التطبيق.'
                : 'Language, directionality, and theme update instantaneously without restart.'}
            </p>
          </div>

          {/* Login Wallpapers Showcase (Automatic Random Slideshow of 100 Backdrops — No Manual Switching) */}
          <div className="md:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-slate-500" />
                  <span>{languageSystem.t('login_wallpapers_title')}</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {languageSystem.t('login_wallpapers_subtitle')}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onPreviewLoginScreen}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-medium text-white"
                  style={{ backgroundColor: 'var(--zero-accent)' }}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{languageSystem.t('preview_login_screen')}</span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {(['all', 'nature', 'technology', 'office'] as const).map((cat) => {
                const count =
                  cat === 'all'
                    ? LOGIN_WALLPAPERS.length
                    : LOGIN_WALLPAPERS.filter((w) => w.category === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setWpCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      wpCategory === cat
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {cat === 'all'
                      ? isAr
                        ? `الكل (${count})`
                        : `All (${count})`
                      : cat === 'nature'
                      ? isAr
                        ? `طبيعة (${count})`
                        : `Nature (${count})`
                      : cat === 'technology'
                      ? isAr
                        ? `تكنولوجيا (${count})`
                        : `Technology (${count})`
                      : isAr
                      ? `مكتبية (${count})`
                      : `Office (${count})`}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 gap-3 max-h-[360px] overflow-y-auto pe-1">
              {LOGIN_WALLPAPERS.filter((w) => wpCategory === 'all' || w.category === wpCategory).map((wp) => (
                <div
                  key={wp.id}
                  className="relative aspect-[3/4] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 text-start"
                >
                  <WallpaperVisual wallpaper={wp} />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-2 pt-6">
                    <p className="text-[11px] font-medium text-white truncate">
                      {isAr ? wp.labelAr : wp.labelEn}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Sync & Connectivity */}
      {tab === 'sync' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {isAr ? 'حساب Google والمزامنة السحابية' : 'Google Identity & Cloud Sync'}
            </h2>
            {user ? (
              <div className="space-y-3">
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {user.displayName} · {user.email}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={onSyncNow}
                    className="px-4 py-2 rounded-xl text-xs font-medium text-white"
                    style={{ backgroundColor: 'var(--zero-accent)' }}
                  >
                    {languageSystem.t('sync_now')}
                  </button>
                  <button
                    onClick={onGoogleSignOut}
                    className="px-4 py-2 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-700"
                  >
                    {languageSystem.t('sign_out')}
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={onGoogleSignIn}
                className="px-4 py-2.5 rounded-xl text-xs font-medium text-white"
                style={{ backgroundColor: 'var(--zero-accent)' }}
              >
                {languageSystem.t('sign_in_google')}
              </button>
            )}
            <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1 font-mono-tabular pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>Status: {syncStatus.state}</div>
              <div>Pending Queue: {syncStatus.pendingCount}</div>
              <div>Last Sync: {syncStatus.lastSyncedAt || '—'}</div>
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {isAr ? 'إدارة الاتصال وتفضيلات الشبكة' : 'Connectivity & Network Controls'}
            </h2>
            <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1 font-mono-tabular">
              <div>Network: {connectivity.online ? 'Online' : 'Offline'}</div>
              <div>Interface: {connectivity.connectionType} ({connectivity.effectiveType})</div>
            </div>
            <label className="flex items-center justify-between text-xs pt-2">
              <span>{isAr ? 'مزامنة تلقائية عند توفر الشبكة' : 'Auto-sync when connected'}</span>
              <input
                type="checkbox"
                checked={cfg.autoSync}
                onChange={(e) => {
                  configurationSystem.updateConfig({ autoSync: e.target.checked });
                  onSyncConfig();
                }}
              />
            </label>
            <label className="flex items-center justify-between text-xs">
              <span>{isAr ? 'المزامنة عبر Wi-Fi فقط' : 'Sync over Wi-Fi only'}</span>
              <input
                type="checkbox"
                disabled={!cfg.autoSync}
                checked={cfg.wifiOnlySync}
                onChange={(e) => {
                  configurationSystem.updateConfig({ wifiOnlySync: e.target.checked });
                  onSyncConfig();
                }}
              />
            </label>
          </div>
        </div>
      )}

      {/* TAB 3: Security & Permissions */}
      {tab === 'security' && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {isAr ? 'حالة الحماية والعزل الأمني' : 'Security & Boundary Status'}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 font-mono-tabular">
              Active Boundary: {ownerId} · Vault: AES-GCM 256-bit · Blocked Events: {securitySystem.getSecurityEventsCount()}
            </p>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
            {PERMISSION_CATALOG.map((p) => {
              const grant = perms[p.key];
              return (
                <div key={p.key} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {isAr ? p.titleAr : p.titleEn}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {isAr ? p.rationaleAr : p.rationaleEn}
                    </p>
                    {grant === 'denied' && (
                      <p className="text-xs text-amber-600 dark:text-amber-400">
                        {isAr ? p.fallbackAr : p.fallbackEn}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-mono-tabular text-slate-500">{grant}</span>
                    <button
                      onClick={() =>
                        grant === 'granted'
                          ? permissionManager.setPermission(p.key, 'denied')
                          : void permissionManager.requestPermission(p.key)
                      }
                      className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700"
                    >
                      {grant === 'granted' ? (isAr ? 'سحب الإذن' : 'Revoke') : isAr ? 'منح الإذن' : 'Grant'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: Backup & Updates */}
      {tab === 'backup' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {isAr ? 'النسخ الاحتياطي والاستعادة' : 'Backup & Restore'}
            </h2>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={bkpRecords} onChange={(e) => setBkpRecords(e.target.checked)} />
                <span>{isAr ? 'السجلات' : 'Records'}</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={bkpSchedules} onChange={(e) => setBkpSchedules(e.target.checked)} />
                <span>{isAr ? 'الجدول' : 'Schedules'}</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={bkpModules} onChange={(e) => setBkpModules(e.target.checked)} />
                <span>{isAr ? 'الأقسام' : 'Modules'}</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={bkpConfig} onChange={(e) => setBkpConfig(e.target.checked)} />
                <span>{isAr ? 'الإعدادات' : 'Config'}</span>
              </label>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => void handleCreateBackup()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium text-white"
                style={{ backgroundColor: 'var(--zero-accent)' }}
              >
                <Download className="w-3.5 h-3.5" />
                <span>{languageSystem.t('create_backup')}</span>
              </button>
              <input
                ref={restoreInputRef}
                type="file"
                accept=".json"
                onChange={(e) => void handlePickRestore(e)}
                className="hidden"
              />
              <button
                onClick={() => restoreInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-700"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{languageSystem.t('restore_backup')}</span>
              </button>
            </div>

            {pendingRestoreJson && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 space-y-2">
                <p className="text-xs text-amber-800 dark:text-amber-300">
                  {isAr
                    ? 'هل تؤكد استبدال البيانات الحالية بمحتوى النسخة الاحتياطية؟'
                    : 'Confirm replacing current data with this verified backup?'}
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => void confirmRestore()}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-700 text-white"
                  >
                    {languageSystem.t('confirm')}
                  </button>
                  <button
                    onClick={() => setPendingRestoreJson(null)}
                    className="px-3 py-1.5 rounded-lg text-xs text-slate-600"
                  >
                    {languageSystem.t('cancel')}
                  </button>
                </div>
              </div>
            )}

            <div className="divide-y divide-slate-100 dark:divide-slate-800 pt-2">
              {backups.slice(0, 5).map((b) => (
                <div key={b.id} className="py-2 flex items-center justify-between text-xs">
                  <span className="truncate">{b.label}</span>
                  <span className="font-mono-tabular text-slate-500">
                    {Math.max(1, Math.round(b.sizeBytes / 1024))} KB · {b.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {isAr ? 'إدارة تحديثات ZERO' : 'Update Manager'}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 font-mono-tabular">
              Current Version: v{CURRENT_APP_VERSION} · App Engine: {engineState.phase} ({engineState.bootTimeMs}ms)
            </p>
            <button
              onClick={() => void handleCheckUpdates()}
              className="px-4 py-2 rounded-xl text-xs font-medium text-white"
              style={{ backgroundColor: 'var(--zero-accent)' }}
            >
              {languageSystem.t('check_updates')}
            </button>
            {updateCheckMsg && <p className="text-xs text-slate-700 dark:text-slate-300">{updateCheckMsg}</p>}
            {updateManifest && (
              <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1 pt-2 border-t border-slate-100 dark:border-slate-800">
                <p>Android Min SDK: {updateManifest.minAndroidSdk} ({updateManifest.minAndroidVersion})</p>
                <p className="font-mono-tabular truncate">SHA-256: {updateManifest.checksumSha256}</p>
                <ul className="list-disc ps-4 pt-1 space-y-0.5">
                  {(isAr ? updateManifest.changelog.ar : updateManifest.changelog.en).map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: Logs & Configuration */}
      {tab === 'logs' && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {isAr ? 'إعدادات تشغيل النظام' : 'System Configuration'}
              </h2>
              <button
                onClick={() => {
                  configurationSystem.resetDefaults(ownerId);
                  onSyncConfig();
                }}
                className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:underline"
              >
                {languageSystem.t('restore_defaults')}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block text-slate-500 mb-1">{isAr ? 'بيئة التشغيل' : 'Environment'}</label>
                <select
                  value={cfg.environment}
                  onChange={(e) => {
                    configurationSystem.updateConfig({ environment: e.target.value as SystemEnvironment });
                    onSyncConfig();
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {Object.values(SystemEnvironment).map((env) => (
                    <option key={env} value={env}>{env}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-500 mb-1">{isAr ? 'بداية الهدوء' : 'Quiet Start'}</label>
                <input
                  type="time"
                  value={cfg.quietHoursStart}
                  onChange={(e) => {
                    configurationSystem.updateConfig({ quietHoursStart: e.target.value });
                    onSyncConfig();
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">{isAr ? 'نهاية الهدوء' : 'Quiet End'}</label>
                <input
                  type="time"
                  value={cfg.quietHoursEnd}
                  onChange={(e) => {
                    configurationSystem.updateConfig({ quietHoursEnd: e.target.value });
                    onSyncConfig();
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">{isAr ? 'النسخ التلقائي' : 'Auto Backup'}</label>
                <select
                  value={cfg.autoBackupInterval}
                  onChange={(e) => {
                    configurationSystem.updateConfig({ autoBackupInterval: e.target.value as AutoBackupInterval });
                    onSyncConfig();
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {Object.values(AutoBackupInterval).map((iv) => (
                    <option key={iv} value={iv}>{iv}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-500 mb-1">{isAr ? 'الاحتفاظ بالسجلات (أيام)' : 'Log Retention (Days)'}</label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={cfg.logRetentionDays}
                  onChange={(e) => {
                    configurationSystem.updateConfig({ logRetentionDays: Number(e.target.value) || 30 });
                    onSyncConfig();
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-tabular"
                />
              </div>
              <label className="flex items-center gap-2 pt-5">
                <input
                  type="checkbox"
                  checked={cfg.saveSearchHistory}
                  onChange={(e) => {
                    configurationSystem.updateConfig({ saveSearchHistory: e.target.checked });
                    onSyncConfig();
                  }}
                />
                <span>{isAr ? 'حفظ سجل البحث' : 'Save search history'}</span>
              </label>
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                {(['all', 'info', 'warn', 'error', 'security'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    onClick={() => setLogLevel(lvl)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                      logLevel === lvl
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                        : 'text-slate-500'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleExportDiagnostics}
                  className="px-3 py-1.5 rounded-lg text-xs border border-slate-200 dark:border-slate-700"
                >
                  {languageSystem.t('export_diagnostics')}
                </button>
                <button
                  onClick={() => loggingSystem.clearAll()}
                  className="px-3 py-1.5 rounded-lg text-xs text-red-600"
                >
                  {languageSystem.t('clear_logs')}
                </button>
              </div>
            </div>

            <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 font-mono-tabular text-xs">
              {logs.slice(0, 50).map((entry) => (
                <div key={entry.id} className="py-2 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      [{entry.level}] {entry.system}:
                    </span>{' '}
                    <span className="text-slate-600 dark:text-slate-400">{entry.message}</span>
                  </div>
                  <span className="text-slate-400 shrink-0">{entry.timestamp.slice(11, 19)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
