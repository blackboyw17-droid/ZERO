import React, { useMemo, useState } from 'react';
import {
  Home,
  Search,
  Plus,
  User as UserIcon,
  Bell,
  Settings,
  ArrowRight,
  ArrowLeft,
  WifiOff,
  SlidersHorizontal,
  Layers,
  Calendar,
  FolderOpen,
  Download,
  LogIn,
  LogOut,
  Check,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { languageSystem } from '../core/languageSystem';
import { navigationSystem } from '../core/navigationSystem';
import { activitySystem } from '../core/activitySystem';
import { validateSafeHttpUrl } from '../core/security';
import { usePWAInstall } from '../hooks/usePWAInstall';
import {
  ScreenRoute,
  type ConnectivityState,
  type SyncStatusState,
} from '../types/zero';

interface LayoutShellProps {
  currentRoute: ScreenRoute;
  canGoBack: boolean;
  user: User | null;
  connectivity: ConnectivityState;
  syncStatus: SyncStatusState;
  unreadNotifications: number;
  onOpenQuickAdd: () => void;
  onOpenNotifications: () => void;
  onSyncNow: () => void;
  onGoogleSignIn: () => void;
  onGoogleSignOut: () => void;
  children: React.ReactNode;
}

/** Exact 4 completely separated squares 2x2 grid icon (no connecting lines) */
export const ToolsFourSquaresIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="3" y="3" width="7.5" height="7.5" rx="1.7" fill="currentColor" />
    <rect x="13.5" y="3" width="7.5" height="7.5" rx="1.7" fill="currentColor" />
    <rect x="3" y="13.5" width="7.5" height="7.5" rx="1.7" fill="currentColor" />
    <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.7" fill="currentColor" />
  </svg>
);

function getTimeGreeting(isAr: boolean): string {
  const hour = new Date().getHours();
  if (hour < 12) return isAr ? 'صباح الخير' : 'Good morning';
  if (hour < 18) return isAr ? 'مساء النور' : 'Good afternoon';
  return isAr ? 'مساء الخير' : 'Good evening';
}

export const LayoutShell: React.FC<LayoutShellProps> = ({
  currentRoute,
  canGoBack,
  user,
  connectivity,
  syncStatus,
  unreadNotifications,
  onOpenQuickAdd,
  onOpenNotifications,
  onSyncNow,
  onGoogleSignIn,
  onGoogleSignOut,
  children,
}) => {
  const isAr = languageSystem.isRTL();
  const safePhotoUrl = validateSafeHttpUrl(user?.photoURL, false);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const personalPrefs = activitySystem.getPersonalPrefs();
  const [customGreetingDraft, setCustomGreetingDraft] = useState(
    isAr ? personalPrefs.customGreetingAr : personalPrefs.customGreetingEn
  );

  const dateMeta = useMemo(() => {
    const now = new Date();
    const locale = isAr ? 'ar-SA' : 'en-US';
    const dayName = now.toLocaleDateString(locale, { weekday: 'long' });
    const formattedDate = now.toLocaleDateString(locale, {
      day: 'numeric',
      month: 'short',
    });
    const customMsg = isAr ? personalPrefs.customGreetingAr : personalPrefs.customGreetingEn;
    const greeting = customMsg.trim() ? customMsg.trim() : getTimeGreeting(isAr);
    return { dayName, formattedDate, greeting };
  }, [isAr, personalPrefs.customGreetingAr, personalPrefs.customGreetingEn]);

  const desktopNavItems: { route: ScreenRoute; label: string; icon: React.ReactNode }[] = [
    {
      route: ScreenRoute.DASHBOARD,
      label: languageSystem.t('nav_dashboard'),
      icon: <Home className="w-5 h-5" />,
    },
    {
      route: ScreenRoute.SEARCH,
      label: languageSystem.t('nav_search'),
      icon: <Search className="w-5 h-5" />,
    },
    {
      route: ScreenRoute.TOOLS,
      label: languageSystem.t('nav_tools'),
      icon: <ToolsFourSquaresIcon className="w-5 h-5" />,
    },
    {
      route: ScreenRoute.ACCOUNT,
      label: languageSystem.t('nav_account'),
      icon: <UserIcon className="w-5 h-5" />,
    },
    {
      route: ScreenRoute.MODULES,
      label: languageSystem.t('nav_modules'),
      icon: <Layers className="w-5 h-5" />,
    },
    {
      route: ScreenRoute.SCHEDULE,
      label: languageSystem.t('nav_schedule'),
      icon: <Calendar className="w-5 h-5" />,
    },
    {
      route: ScreenRoute.VAULT_FILES,
      label: languageSystem.t('nav_files'),
      icon: <FolderOpen className="w-5 h-5" />,
    },
    {
      route: ScreenRoute.SYSTEMS,
      label: languageSystem.t('nav_systems'),
      icon: <SlidersHorizontal className="w-5 h-5" />,
    },
  ];

  const BackIcon = isAr ? ArrowRight : ArrowLeft;
  const isHomeActive = currentRoute === ScreenRoute.DASHBOARD;
  const isSearchActive = currentRoute === ScreenRoute.SEARCH;
  const isToolsActive =
    currentRoute === ScreenRoute.TOOLS ||
    currentRoute === ScreenRoute.MODULES ||
    currentRoute === ScreenRoute.SCHEDULE ||
    currentRoute === ScreenRoute.VAULT_FILES;
  const isAccountActive =
    currentRoute === ScreenRoute.ACCOUNT || currentRoute === ScreenRoute.SYSTEMS;

  const handleSaveGreeting = () => {
    if (isAr) {
      activitySystem.updatePersonalPrefs({ customGreetingAr: customGreetingDraft });
    } else {
      activitySystem.updatePersonalPrefs({ customGreetingEn: customGreetingDraft });
    }
    setProfileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:flex-col w-64 shrink-0 border-e border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 h-screen">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/assets/aistudio/app_icon_7f24dcc0.jpg"
              alt="ZERO"
              className="w-9 h-9 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
            />
            <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
              ZERO
            </span>
          </div>
          <button
            onClick={onOpenQuickAdd}
            title={languageSystem.t('quick_add_title')}
            aria-label={languageSystem.t('quick_add_title')}
            className="w-9 h-9 rounded-xl text-white flex items-center justify-center shadow-sm hover:opacity-90 transition-opacity shrink-0"
            style={{ background: 'var(--zero-gradient)' }}
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {desktopNavItems.map((item) => {
            const active = currentRoute === item.route;
            const isHome = item.route === ScreenRoute.DASHBOARD;
            return (
              <button
                key={item.route}
                onClick={() => navigationSystem.navigate(item.route)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? isHome
                      ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 font-semibold'
                      : 'text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
                style={active && !isHome ? { background: 'var(--zero-gradient)' } : undefined}
              >
                <span className={active && isHome ? 'text-amber-500' : undefined}>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          {!isInstalled && (isInstallable || isIOS) && (
            <button
              onClick={() => (isInstallable ? void install() : setShowIOSGuide(true))}
              className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>{languageSystem.t('install_android')}</span>
            </button>
          )}

          {user ? (
            <div className="flex items-center justify-between gap-2">
              <button
                onClick={() => navigationSystem.navigate(ScreenRoute.ACCOUNT)}
                className="flex items-center gap-2.5 min-w-0 text-start"
              >
                {safePhotoUrl ? (
                  <img
                    src={safePhotoUrl}
                    alt={user.displayName || 'User'}
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-xs font-semibold shrink-0">
                    {(user.displayName || 'Z')[0]}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate text-slate-900 dark:text-slate-100">
                    {user.displayName || 'ZERO User'}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {user.email}
                  </p>
                </div>
              </button>
              <button
                onClick={onGoogleSignOut}
                title={languageSystem.t('sign_out')}
                aria-label={languageSystem.t('sign_out')}
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={onGoogleSignIn}
              className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-medium text-white transition-opacity hover:opacity-90 whitespace-nowrap"
              style={{ background: 'var(--zero-gradient)' }}
            >
              <LogIn className="w-4 h-4" />
              <span>{languageSystem.t('sign_in_google')}</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0 pb-24 md:pb-8">
        {/* Sticky Mobile & Top Command Header (Compact 56px height to respect 15% mobile cap) */}
        <header className="sticky top-0 z-30 h-14 px-3 sm:px-4 md:px-8 bg-white/92 dark:bg-slate-900/92 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 pt-safe">
          <div className="flex items-center gap-2.5 min-w-0">
            {canGoBack && currentRoute !== ScreenRoute.DASHBOARD && (
              <button
                onClick={() => navigationSystem.goBack()}
                aria-label="Back"
                className="md:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
              >
                <BackIcon className="w-5 h-5" />
              </button>
            )}
            <img
              src="/assets/aistudio/app_icon_7f24dcc0.jpg"
              alt="ZERO"
              className="md:hidden w-8 h-8 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
            />
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-2">
                <span className="md:hidden text-sm font-bold tracking-tight whitespace-nowrap text-slate-900 dark:text-slate-100">
                  ZERO
                </span>
                <span className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate">
                  {dateMeta.greeting}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {dateMeta.dayName} · {dateMeta.formattedDate}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Personal Info Quick Menu Trigger */}
            <button
              onClick={() => {
                setCustomGreetingDraft(
                  isAr ? personalPrefs.customGreetingAr : personalPrefs.customGreetingEn
                );
                setProfileMenuOpen((v) => !v);
              }}
              aria-label={isAr ? 'معلومات شخصية' : 'Personal Info'}
              className="min-h-[40px] min-w-[40px] px-2 flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {safePhotoUrl ? (
                <img
                  src={safePhotoUrl}
                  alt={user?.displayName || 'User'}
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 rounded-full object-cover"
                />
              ) : (
                <UserIcon className="w-4 h-4" />
              )}
              <span className="hidden sm:inline text-xs font-medium max-w-[90px] truncate">
                {user?.displayName?.split(' ')[0] || (isAr ? 'ملفي' : 'Profile')}
              </span>
            </button>

            {/* Notifications Button */}
            <button
              onClick={onOpenNotifications}
              aria-label={languageSystem.t('notifications_title')}
              className="relative min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifications > 0 && (
                <span
                  className="absolute top-1 end-1 min-w-[16px] h-4 px-1 rounded-full text-[10px] font-bold text-white flex items-center justify-center tabular-nums"
                  style={{ backgroundColor: 'var(--zero-accent)' }}
                >
                  {unreadNotifications > 9 ? '9+' : unreadNotifications}
                </span>
              )}
            </button>

            {/* Settings Button */}
            <button
              onClick={() => navigationSystem.navigate(ScreenRoute.SYSTEMS)}
              aria-label={languageSystem.t('nav_systems')}
              className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border transition-colors ${
                currentRoute === ScreenRoute.SYSTEMS
                  ? 'border-transparent text-white'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              style={
                currentRoute === ScreenRoute.SYSTEMS
                  ? { background: 'var(--zero-gradient)' }
                  : undefined
              }
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Compact Personal Greeting & Profile Popover */}
        {profileMenuOpen && (
          <div
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-start justify-end p-4 pt-16"
            onClick={() => setProfileMenuOpen(false)}
          >
            <div
              className="w-full max-w-xs rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-4 space-y-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5 min-w-0">
                  {safePhotoUrl ? (
                    <img
                      src={safePhotoUrl}
                      alt={user?.displayName || 'User'}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-slate-700"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                      <UserIcon className="w-5 h-5 text-slate-500" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">
                      {user?.displayName || (isAr ? 'مستخدم ZERO' : 'ZERO User')}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {user?.email || languageSystem.t('local_mode')}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setProfileMenuOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {isAr ? 'تخصيص رسالة الترحيب' : 'Custom Greeting Message'}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customGreetingDraft}
                    onChange={(e) => setCustomGreetingDraft(e.target.value)}
                    placeholder={getTimeGreeting(isAr)}
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                  />
                  <button
                    onClick={handleSaveGreeting}
                    aria-label={languageSystem.t('save')}
                    className="px-3 py-2 rounded-xl text-white text-xs font-medium flex items-center justify-center"
                    style={{ backgroundColor: 'var(--zero-accent)' }}
                  >
                    <Check className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                <button
                  onClick={() => {
                    setProfileMenuOpen(false);
                    onSyncNow();
                  }}
                  className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium"
                >
                  {syncStatus.state === 'syncing'
                    ? languageSystem.t('sync_syncing')
                    : languageSystem.t('sync_now')}
                </button>
                <button
                  onClick={() => {
                    setProfileMenuOpen(false);
                    navigationSystem.navigate(ScreenRoute.ACCOUNT);
                  }}
                  className="px-3 py-2 rounded-xl text-white font-medium"
                  style={{ backgroundColor: 'var(--zero-accent)' }}
                >
                  {languageSystem.t('nav_account')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Scrollable Viewport */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-5 md:px-8 py-4 sm:py-6">
          {children}
        </main>
      </div>

      {/* Mobile Fixed 5-Item Android Bottom Navigation Bar */}
      <nav
        aria-label="Primary Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 pb-safe bg-white/95 dark:bg-slate-900/95 backdrop-blur-lg border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 items-center px-1"
      >
        {/* 1. Home (GOLD when selected) */}
        <button
          onClick={() => navigationSystem.navigate(ScreenRoute.DASHBOARD)}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            isHomeActive
              ? 'text-amber-500 dark:text-amber-400 font-semibold'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Home className="w-5 h-5" strokeWidth={isHomeActive ? 2.4 : 1.9} />
          <span className="truncate max-w-[60px]">{languageSystem.t('nav_dashboard')}</span>
        </button>

        {/* 2. Search */}
        <button
          onClick={() => navigationSystem.navigate(ScreenRoute.SEARCH)}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            isSearchActive ? 'font-semibold' : 'text-slate-500 dark:text-slate-400'
          }`}
          style={isSearchActive ? { color: 'var(--zero-accent)' } : undefined}
        >
          <Search className="w-5 h-5" strokeWidth={isSearchActive ? 2.4 : 1.9} />
          <span className="truncate max-w-[60px]">{languageSystem.t('nav_search')}</span>
        </button>

        {/* 3. Center Prominent Plus Action */}
        <div className="flex items-center justify-center">
          <button
            onClick={onOpenQuickAdd}
            aria-label={languageSystem.t('quick_add_title')}
            className="-mt-4 w-13 h-13 rounded-full text-white flex items-center justify-center shadow-lg border-4 border-slate-50 dark:border-slate-950 active:scale-95 transition-transform"
            style={{ background: 'var(--zero-gradient)' }}
          >
            <Plus className="w-6 h-6 stroke-[2.5]" />
          </button>
        </div>

        {/* 4. Tools (4 completely separated 2x2 squares, regular gray -> accent when open) */}
        <button
          onClick={() => navigationSystem.navigate(ScreenRoute.TOOLS)}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            isToolsActive ? 'font-semibold' : 'text-slate-500 dark:text-slate-400'
          }`}
          style={isToolsActive ? { color: 'var(--zero-accent)' } : undefined}
        >
          <ToolsFourSquaresIcon className="w-5 h-5" />
          <span className="truncate max-w-[60px]">{languageSystem.t('nav_tools')}</span>
        </button>

        {/* 5. Account */}
        <button
          onClick={() => navigationSystem.navigate(ScreenRoute.ACCOUNT)}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            isAccountActive ? 'font-semibold' : 'text-slate-500 dark:text-slate-400'
          }`}
          style={isAccountActive ? { color: 'var(--zero-accent)' } : undefined}
        >
          <UserIcon className="w-5 h-5" strokeWidth={isAccountActive ? 2.4 : 1.9} />
          <span className="truncate max-w-[60px]">{languageSystem.t('nav_account')}</span>
        </button>
      </nav>

      {/* Non-intrusive Offline Indicator */}
      {!connectivity.online && (
        <div className="fixed bottom-20 md:bottom-5 start-4 z-40 flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-medium text-white shadow-lg">
          <WifiOff className="w-3.5 h-3.5" />
          <span>
            {isAr
              ? 'وضع عدم الاتصال — التعديلات محفوظة محليًا'
              : 'Offline Mode — Changes saved locally'}
          </span>
        </div>
      )}

      {/* iOS Safari Install Guide Modal */}
      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {isAr ? 'تثبيت ZERO على الشاشة الرئيسية' : 'Install ZERO on Home Screen'}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {isAr
                ? '1. اضغط على زر المشاركة في المتصفح.\n2. اختر "إضافة إلى الشاشة الرئيسية".'
                : '1. Tap the Share button in your browser.\n2. Tap "Add to Home Screen".'}
            </p>
            <button
              onClick={() => setShowIOSGuide(false)}
              className="w-full py-2.5 rounded-xl text-sm font-medium bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
            >
              {languageSystem.t('close')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
