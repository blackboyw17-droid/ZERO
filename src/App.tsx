import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { X, Lock } from 'lucide-react';
import {
  auth,
  signInWithGooglePopup,
  signInWithTwitterPopup,
  signInWithFacebookPopup,
  signInWithEmail,
  signUpWithEmail,
  resetEmailPassword,
  resendVerificationEmail,
  reloadCurrentUser,
  isEmailPasswordAccount,
  mapFirebaseAuthError,
  signOutGoogle,
} from './firebase';
import { appEngine } from './core/appEngine';
import { navigationSystem } from './core/navigationSystem';
import { languageSystem } from './core/languageSystem';
import { themeEngine } from './core/themeEngine';
import { moduleSystem } from './core/moduleSystem';
import { dataManagement } from './core/dataManagement';
import { scheduleEngine } from './core/scheduleEngine';
import { notificationSystem } from './core/notificationSystem';
import { fileAccessSystem } from './core/fileAccessSystem';
import { backupRestore } from './core/backupRestore';
import { connectivitySystem } from './core/connectivitySystem';
import { syncSystem } from './core/syncSystem';
import { configurationSystem } from './core/configurationSystem';
import { permissionManager } from './core/permissionManager';
import { loggingSystem } from './core/loggingSystem';
import { errorHandling } from './core/errorHandling';
import { loginWallpaperManager } from './core/loginWallpapers';
import { activitySystem } from './core/activitySystem';
import { goalsSystem } from './core/goalsSystem';
import { focusSystem } from './core/focusSystem';
import { homeLayoutEngine } from './core/homeLayoutEngine';
import { smartRecommendationsService } from './core/smartRecommendationsService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LayoutShell } from './components/LayoutShell';
import { DashboardView } from './components/DashboardView';
import { SearchView } from './components/SearchView';
import { ToolsHubView } from './components/ToolsHubView';
import { AccountView } from './components/AccountView';
import { ModulesView } from './components/ModulesView';
import { ScheduleView } from './components/ScheduleView';
import { FilesView } from './components/FilesView';
import { SystemsHubView } from './components/SystemsHubView';
import { NotificationDrawer } from './components/NotificationDrawer';
import { LoginScreen, type AuthProviderKind } from './components/LoginScreen';
import { Zero3DOpeningStage } from './components/Zero3DOpeningStage';
import { QuickAddSheet, type QuickAddAction } from './components/QuickAddSheet';
import { InternalBrowserModal } from './components/InternalBrowserModal';
import { HomeLayoutEditorModal } from './components/HomeLayoutEditorModal';
import { ThemeStudioView } from './components/ThemeStudioView';
import { RecordType, ScreenRoute } from './types/zero';

function ZeroWorkspace() {
  const [, setTick] = useState(0);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [previewLogin, setPreviewLogin] = useState(false);
  const [signingInProvider, setSigningInProvider] = useState<AuthProviderKind | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginInfo, setLoginInfo] = useState<string | null>(null);
  const [booted, setBooted] = useState(false);
  const [introDone, setIntroDone] = useState(false);

  // Overlays & quick triggers
  const [notifOpen, setNotifOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [browserOpen, setBrowserOpen] = useState(false);
  const [layoutEditorOpen, setLayoutEditorOpen] = useState(false);
  const [themeStudioOpen, setThemeStudioOpen] = useState(false);
  const [quickNoteOpen, setQuickNoteOpen] = useState(false);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [noteEncrypted, setNoteEncrypted] = useState(false);

  const [triggerCreateTask, setTriggerCreateTask] = useState(false);
  const [triggerCreateGoal, setTriggerCreateGoal] = useState(false);
  const [triggerCreateSchedule, setTriggerCreateSchedule] = useState(false);
  const [pendingScrollSection, setPendingScrollSection] = useState<string | null>(null);

  const rerender = () => setTick((t) => t + 1);

  useEffect(() => {
    void appEngine.boot('local').then(() => {
      setBooted(true);
      rerender();
    });

    const unsubs = [
      navigationSystem.subscribe(rerender),
      languageSystem.subscribe(rerender),
      themeEngine.subscribe(rerender),
      moduleSystem.subscribe(rerender),
      dataManagement.subscribe(rerender),
      scheduleEngine.subscribe(rerender),
      notificationSystem.subscribe(rerender),
      fileAccessSystem.subscribe(rerender),
      backupRestore.subscribe(rerender),
      connectivitySystem.subscribe(rerender),
      syncSystem.subscribe(rerender),
      configurationSystem.subscribe(rerender),
      permissionManager.subscribe(rerender),
      loggingSystem.subscribe(rerender),
      errorHandling.subscribe(rerender),
      appEngine.subscribe(rerender),
      loginWallpaperManager.subscribe(rerender),
      activitySystem.subscribe(rerender),
      goalsSystem.subscribe(rerender),
      focusSystem.subscribe(rerender),
      homeLayoutEngine.subscribe(rerender),
      smartRecommendationsService.subscribe(rerender),
    ];

    const unsubAuth = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        syncSystem.unbind();
        appEngine.clearSessionWorkspace();
      } else if (isEmailPasswordAccount(firebaseUser) && !firebaseUser.emailVerified) {
        syncSystem.unbind();
        appEngine.clearSessionWorkspace();
      } else {
        setPreviewLogin(false);
        void appEngine.rehydrateForOwner(firebaseUser.uid).then(() => {
          if (firebaseUser.emailVerified) {
            void syncSystem.bindUser(firebaseUser).catch((err) => {
              errorHandling.report({
                type: 'network',
                severity: 'medium',
                source: 'SyncSystem',
                rawError: err,
                userMessageAr: 'تعذر تهيئة المزامنة السحابية؛ يمكنك المتابعة في الوضع الآمن.',
                userMessageEn: 'Cloud sync unavailable; continuing in protected session.',
              });
            });
          }
        });
      }
      rerender();
    });

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        loggingSystem.log('info', 'AppEngine', 'App moved to background — state persisted');
      } else {
        void connectivitySystem.verifyConnectivity();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      unsubs.forEach((u) => u());
      unsubAuth();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const ownerId = user?.uid || 'local';
  const canCloudSync = Boolean(user && user.emailVerified);
  const nav = navigationSystem.getState();
  const modules = moduleSystem.getModules();
  const records = dataManagement.getRecords();
  const schedules = scheduleEngine.getAllEvents();
  const notifications = notificationSystem.getNotifications();
  const files = fileAccessSystem.getFiles();
  const backups = backupRestore.getHistory();
  const connectivity = connectivitySystem.getState();
  const syncStatus = syncSystem.getStatus();
  const activeErrors = errorHandling.getErrors();
  const goals = goalsSystem.getGoals();
  const focusSessions = focusSystem.getSessions();
  const activities = activitySystem.getActivities();
  const isAr = languageSystem.isRTL();

  useEffect(() => {
    if (!pendingScrollSection || nav.current !== ScreenRoute.DASHBOARD) return;
    const timer = window.setTimeout(() => {
      const el = document.getElementById(pendingScrollSection);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setPendingScrollSection(null);
    }, 120);
    return () => window.clearTimeout(timer);
  }, [pendingScrollSection, nav.current]);

  const runAuthAction = async (
    provider: AuthProviderKind,
    fn: () => Promise<User | void>,
    successInfo?: (res: User | void) => string | null
  ) => {
    setSigningInProvider(provider);
    setLoginError(null);
    setLoginInfo(null);
    try {
      const res = await fn();
      setPreviewLogin(false);
      if (successInfo) {
        const msg = successInfo(res);
        if (msg) setLoginInfo(msg);
      }
    } catch (err) {
      const msg = mapFirebaseAuthError(err, isAr);
      setLoginError(msg);
      errorHandling.report({
        type: 'security',
        severity: 'medium',
        source: `Auth:${provider}`,
        rawError: err,
        userMessageAr: msg,
        userMessageEn: msg,
      });
    } finally {
      setSigningInProvider(null);
    }
  };

  const handleGoogleSignIn = () => runAuthAction('google', () => signInWithGooglePopup());
  const handleTwitterSignIn = () => runAuthAction('twitter', () => signInWithTwitterPopup());
  const handleFacebookSignIn = () => runAuthAction('facebook', () => signInWithFacebookPopup());
  const handleEmailSignIn = (email: string, password: string) =>
    runAuthAction('email', () => signInWithEmail(email, password, isAr));
  const handleEmailSignUp = (email: string, password: string) =>
    runAuthAction(
      'email',
      () => signUpWithEmail(email, password, isAr),
      (created) =>
        created && !created.emailVerified
          ? isAr
            ? 'تم إنشاء الحساب وإرسال رابط التحقق إلى بريدك الإلكتروني.'
            : 'Account created. Verification link sent to your email.'
          : null
    );

  const handleResetPassword = async (email: string) => {
    setSigningInProvider('email');
    setLoginError(null);
    setLoginInfo(null);
    try {
      await resetEmailPassword(email, isAr);
      setLoginInfo(
        isAr
          ? 'إذا كان البريد مسجلاً، فسيصلك رابط إعادة تعيين كلمة المرور خلال لحظات.'
          : 'If an account exists for that email, a password reset link has been sent.'
      );
    } catch (err) {
      setLoginError(mapFirebaseAuthError(err, isAr));
    } finally {
      setSigningInProvider(null);
    }
  };

  const handleResendVerification = () =>
    runAuthAction(
      'email',
      () => resendVerificationEmail(),
      () =>
        isAr
          ? 'تمت إعادة إرسال رابط تأكيد البريد الإلكتروني.'
          : 'Verification email resent.'
    );

  const handleCheckVerification = () =>
    runAuthAction('email', async () => {
      const refreshed = await reloadCurrentUser();
      if (!refreshed) return;
      if (refreshed.emailVerified) {
        setUser({ ...refreshed } as User);
        await appEngine.rehydrateForOwner(refreshed.uid);
        void syncSystem.bindUser(refreshed).catch(() => undefined);
        rerender();
      } else {
        setLoginError(
          isAr
            ? 'لم يتم تأكيد البريد بعد. افتح الرابط المرسل ثم حاول مرة أخرى.'
            : 'Email is not verified yet. Open the link in your inbox, then try again.'
        );
      }
    });

  const handleCancelVerification = async () => {
    await handleGoogleSignOut();
  };

  const handleGoogleSignOut = async () => {
    syncSystem.unbind();
    appEngine.clearSessionWorkspace();
    setPreviewLogin(false);
    setLoginError(null);
    setLoginInfo(null);
    await signOutGoogle();
  };

  const jumpToHomeWidget = (sectionId: string) => {
    navigationSystem.navigate(ScreenRoute.DASHBOARD);
    setPendingScrollSection(sectionId);
  };

  const handleQuickAddSelect = (action: QuickAddAction) => {
    switch (action) {
      case 'task':
        setTriggerCreateTask(true);
        jumpToHomeWidget('tasks_activities');
        break;
      case 'event':
        jumpToHomeWidget('calendar_widget');
        break;
      case 'schedule':
        setTriggerCreateSchedule(true);
        navigationSystem.navigate(ScreenRoute.SCHEDULE);
        break;
      case 'goal':
        setTriggerCreateGoal(true);
        jumpToHomeWidget('goals_widget');
        break;
      case 'note':
        setQuickNoteOpen(true);
        break;
      case 'browser':
        setBrowserOpen(true);
        break;
      case 'edit_layout':
        navigationSystem.navigate(ScreenRoute.DASHBOARD);
        setLayoutEditorOpen(true);
        break;
    }
  };

  const handleSaveQuickNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim()) return;
    const res = await dataManagement.createRecord(
      {
        moduleId: 'notes',
        type: RecordType.NOTE,
        title: noteTitle.trim(),
        content: noteBody.trim(),
        encrypt: noteEncrypted,
      },
      ownerId
    );
    if (res.ok && res.record) {
      activitySystem.logActivity({
        kind: 'note_created',
        title: res.record.title,
        detail: isAr ? 'ملاحظة جديدة' : 'New note',
      });
      if (canCloudSync) {
        void syncSystem.enqueueAndSync('records', res.record.id, 'upsert');
      }
      setNoteTitle('');
      setNoteBody('');
      setNoteEncrypted(false);
      setQuickNoteOpen(false);
    }
  };

  if (!introDone || !booted || !authReady) {
    return (
      <Zero3DOpeningStage
        readyToEnter={booted && authReady}
        onComplete={() => setIntroDone(true)}
      />
    );
  }

  const isPendingEmailVerification = Boolean(
    user && isEmailPasswordAccount(user) && !user.emailVerified
  );

  if (!user || isPendingEmailVerification || previewLogin) {
    return (
      <LoginScreen
        onGoogleSignIn={handleGoogleSignIn}
        onTwitterSignIn={handleTwitterSignIn}
        onFacebookSignIn={handleFacebookSignIn}
        onEmailSignIn={handleEmailSignIn}
        onEmailSignUp={handleEmailSignUp}
        onResetPassword={handleResetPassword}
        pendingVerificationEmail={isPendingEmailVerification ? user?.email || null : null}
        onResendVerification={handleResendVerification}
        onCheckVerification={handleCheckVerification}
        onCancelVerification={handleCancelVerification}
        isPreview={Boolean(user && !isPendingEmailVerification && previewLogin)}
        onClosePreview={() => {
          if (user && (!isEmailPasswordAccount(user) || user.emailVerified)) {
            setPreviewLogin(false);
          }
        }}
        onReplay3DIntro={() => setIntroDone(false)}
        signingInProvider={signingInProvider}
        errorMsg={loginError}
        infoMsg={loginInfo}
      />
    );
  }

  return (
    <LayoutShell
      currentRoute={nav.current}
      canGoBack={navigationSystem.canGoBack()}
      user={user}
      connectivity={connectivity}
      syncStatus={syncStatus}
      unreadNotifications={notificationSystem.getUnreadCount()}
      onOpenQuickAdd={() => setQuickAddOpen(true)}
      onOpenNotifications={() => setNotifOpen(true)}
      onSyncNow={() => void syncSystem.flushQueue()}
      onGoogleSignIn={() => void handleGoogleSignIn()}
      onGoogleSignOut={() => void handleGoogleSignOut()}
    >
      {/* Recoverable Error Toast Stack */}
      {activeErrors.length > 0 && (
        <div className="mb-4 space-y-2">
          {activeErrors.slice(0, 2).map((err) => (
            <div
              key={err.id}
              className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-800 dark:text-red-300"
            >
              <span>{isAr ? err.userMessageAr : err.userMessageEn}</span>
              <button
                onClick={() => errorHandling.dismiss(err.id)}
                className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-900/40"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {nav.current === ScreenRoute.DASHBOARD && (
        <DashboardView
          ownerId={ownerId}
          user={user}
          records={records}
          schedules={schedules}
          modules={modules}
          goals={goals}
          focusSessions={focusSessions}
          activities={activities}
          onSyncRecord={(id, op) => {
            if (canCloudSync) void syncSystem.enqueueAndSync('records', id, op);
          }}
          onSyncSchedule={(id, op) => {
            if (canCloudSync) void syncSystem.enqueueAndSync('schedules', id, op);
          }}
          onOpenLayoutEditor={() => setLayoutEditorOpen(true)}
          openCreateTaskFlag={triggerCreateTask}
          onConsumedCreateTaskFlag={() => setTriggerCreateTask(false)}
          openCreateGoalFlag={triggerCreateGoal}
          onConsumedCreateGoalFlag={() => setTriggerCreateGoal(false)}
        />
      )}

      {nav.current === ScreenRoute.SEARCH && (
        <SearchView
          records={records}
          schedules={schedules}
          goals={goals}
          activities={activities}
          files={files}
          onJumpToHomeSection={jumpToHomeWidget}
        />
      )}

      {nav.current === ScreenRoute.TOOLS && (
        <ToolsHubView
          onOpenBrowser={() => setBrowserOpen(true)}
          onOpenLayoutEditor={() => {
            navigationSystem.navigate(ScreenRoute.DASHBOARD);
            setLayoutEditorOpen(true);
          }}
          onOpenThemeStudio={() => setThemeStudioOpen(true)}
          onJumpToHomeWidget={jumpToHomeWidget}
        />
      )}

      {nav.current === ScreenRoute.ACCOUNT && (
        <AccountView
          user={user}
          connectivity={connectivity}
          syncStatus={syncStatus}
          recordsCount={records.length}
          schedulesCount={schedules.length}
          onSyncNow={() => void syncSystem.flushQueue()}
          onGoogleSignIn={() => void handleGoogleSignIn()}
          onGoogleSignOut={() => void handleGoogleSignOut()}
          onOpenThemeStudio={() => setThemeStudioOpen(true)}
          onOpenLayoutEditor={() => {
            navigationSystem.navigate(ScreenRoute.DASHBOARD);
            setLayoutEditorOpen(true);
          }}
          onPreviewLoginScreen={() => setPreviewLogin(true)}
        />
      )}

      {nav.current === ScreenRoute.MODULES && (
        <ModulesView
          ownerId={ownerId}
          modules={modules}
          records={records}
          activeModuleFilter={nav.activeModuleFilter}
          onSelectModuleFilter={(id) => navigationSystem.setModuleFilter(id)}
          onSyncRecord={(id, op) => {
            if (canCloudSync) void syncSystem.enqueueAndSync('records', id, op);
          }}
          onSyncModule={(id) => {
            if (canCloudSync) void syncSystem.enqueueAndSync('modules', id, 'upsert');
          }}
        />
      )}

      {nav.current === ScreenRoute.SCHEDULE && (
        <ScheduleView
          ownerId={ownerId}
          schedules={schedules}
          onSyncSchedule={(id, op) => {
            if (canCloudSync) void syncSystem.enqueueAndSync('schedules', id, op);
          }}
          openCreateInitially={triggerCreateSchedule}
          onConsumedCreateTrigger={() => setTriggerCreateSchedule(false)}
        />
      )}

      {nav.current === ScreenRoute.VAULT_FILES && (
        <FilesView
          ownerId={ownerId}
          files={files}
          onSyncFile={(id, op) => {
            if (canCloudSync) void syncSystem.enqueueAndSync('files', id, op);
          }}
        />
      )}

      {nav.current === ScreenRoute.SYSTEMS && (
        <SystemsHubView
          ownerId={ownerId}
          user={user}
          connectivity={connectivity}
          syncStatus={syncStatus}
          backups={backups}
          onSyncNow={() => void syncSystem.flushQueue()}
          onSyncPrefs={() => {
            if (canCloudSync) void syncSystem.syncProfilePreferences();
          }}
          onSyncConfig={() => {
            if (canCloudSync) void syncSystem.enqueueAndSync('config', 'default', 'upsert');
          }}
          onSyncBackup={(id) => {
            if (canCloudSync) void syncSystem.enqueueAndSync('backups', id, 'upsert');
          }}
          onGoogleSignIn={() => void handleGoogleSignIn()}
          onGoogleSignOut={() => void handleGoogleSignOut()}
          onPreviewLoginScreen={() => setPreviewLogin(true)}
        />
      )}

      <QuickAddSheet
        open={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        onSelectAction={handleQuickAddSelect}
      />

      <InternalBrowserModal
        open={browserOpen}
        onClose={() => setBrowserOpen(false)}
      />

      <HomeLayoutEditorModal
        open={layoutEditorOpen}
        onClose={() => setLayoutEditorOpen(false)}
      />

      {themeStudioOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
          onClick={(e) => {
            if (e.target === e.currentTarget) setThemeStudioOpen(false);
          }}
        >
          <div className="w-full max-w-3xl max-h-[90vh] rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {languageSystem.t('theme_studio_title')}
              </h2>
              <button
                onClick={() => setThemeStudioOpen(false)}
                className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 sm:p-5 overflow-y-auto">
              <ThemeStudioView
                onSyncPrefs={() => {
                  if (canCloudSync) void syncSystem.syncProfilePreferences();
                }}
              />
            </div>
          </div>
        </div>
      )}

      {quickNoteOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setQuickNoteOpen(false);
          }}
        >
          <form
            onSubmit={(e) => void handleSaveQuickNote(e)}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {languageSystem.t('qa_new_note')}
              </h2>
              <button
                type="button"
                onClick={() => setQuickNoteOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder={isAr ? 'عنوان الملاحظة...' : 'Note title...'}
              required
              autoFocus
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm outline-none"
            />
            <textarea
              value={noteBody}
              onChange={(e) => setNoteBody(e.target.value)}
              placeholder={isAr ? 'اكتب محتوى الملاحظة...' : 'Write your note...'}
              rows={4}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm outline-none resize-none"
            />
            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={noteEncrypted}
                onChange={(e) => setNoteEncrypted(e.target.checked)}
              />
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              <span>{isAr ? 'تشفير الملاحظة (AES-GCM 256-bit)' : 'Encrypt note (AES-GCM 256-bit)'}</span>
            </label>
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setQuickNoteOpen(false)}
                className="px-4 py-2 rounded-xl text-xs border border-slate-200 dark:border-slate-700"
              >
                {languageSystem.t('cancel')}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--zero-accent)' }}
              >
                {languageSystem.t('save')}
              </button>
            </div>
          </form>
        </div>
      )}

      <NotificationDrawer
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        notifications={notifications}
        onSyncNotification={(id) => {
          if (canCloudSync) void syncSystem.enqueueAndSync('notifications', id, 'upsert');
        }}
      />
    </LayoutShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ZeroWorkspace />
    </ErrorBoundary>
  );
}
