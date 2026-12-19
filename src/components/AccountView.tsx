import React, { useState } from 'react';
import {
  User as UserIcon,
  LogIn,
  LogOut,
  RefreshCw,
  SlidersHorizontal,
  Palette,
  LayoutTemplate,
  Sparkles,
  Check,
  Eye,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { languageSystem } from '../core/languageSystem';
import { navigationSystem } from '../core/navigationSystem';
import { activitySystem } from '../core/activitySystem';
import { themeEngine } from '../core/themeEngine';
import { goalsSystem } from '../core/goalsSystem';
import { focusSystem } from '../core/focusSystem';
import { validateSafeHttpUrl } from '../core/security';
import { ScreenRoute, type ConnectivityState, type SyncStatusState } from '../types/zero';

interface AccountViewProps {
  user: User | null;
  connectivity: ConnectivityState;
  syncStatus: SyncStatusState;
  recordsCount: number;
  schedulesCount: number;
  onSyncNow: () => void;
  onGoogleSignIn: () => void;
  onGoogleSignOut: () => void;
  onOpenThemeStudio: () => void;
  onOpenLayoutEditor: () => void;
  onPreviewLoginScreen: () => void;
}

export const AccountView: React.FC<AccountViewProps> = ({
  user,
  connectivity,
  syncStatus,
  recordsCount,
  schedulesCount,
  onSyncNow,
  onGoogleSignIn,
  onGoogleSignOut,
  onOpenThemeStudio,
  onOpenLayoutEditor,
  onPreviewLoginScreen,
}) => {
  const isAr = languageSystem.isRTL();
  const prefs = activitySystem.getPersonalPrefs();
  const themePrefs = themeEngine.getPreferences();
  const activeTheme = themeEngine.getThemeById(themePrefs.activeThemeId);
  const goalsCount = goalsSystem.getGoals().length;
  const focusStats = focusSystem.getTodayStats();

  const [greetingInput, setGreetingInput] = useState(
    isAr ? prefs.customGreetingAr : prefs.customGreetingEn
  );
  const [savedToast, setSavedToast] = useState(false);

  const saveGreeting = () => {
    if (isAr) {
      activitySystem.updatePersonalPrefs({ customGreetingAr: greetingInput });
    } else {
      activitySystem.updatePersonalPrefs({ customGreetingEn: greetingInput });
    }
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Profile Identity Card */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          {validateSafeHttpUrl(user?.photoURL, false) ? (
            <img
              src={validateSafeHttpUrl(user?.photoURL, false)!}
              alt={user?.displayName || 'ZERO User'}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
            />
          ) : (
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center text-white shrink-0"
              style={{ background: 'var(--zero-gradient)' }}
            >
              <UserIcon className="w-7 h-7" />
            </div>
          )}
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 truncate">
              {user?.displayName || (isAr ? 'مستخدم الوضع المحلي' : 'Local Mode User')}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {user?.email ||
                (isAr
                  ? 'بياناتك محفوظة محليًا ويمكن مزامنتها بتسجيل الدخول عبر Google'
                  : 'Data saved locally; sign in with Google to sync across devices')}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 tabular-nums">
              {recordsCount} {isAr ? 'سجل' : 'records'} · {schedulesCount}{' '}
              {isAr ? 'موعد' : 'events'} · {goalsCount} {isAr ? 'هدف' : 'goals'} ·{' '}
              {focusStats.focusMinutesToday} {isAr ? 'دقيقة تركيز اليوم' : 'focus min today'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {user ? (
            <>
              <button
                onClick={onSyncNow}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <RefreshCw className={`w-4 h-4 ${syncStatus.state === 'syncing' ? 'animate-spin' : ''}`} />
                <span>
                  {!connectivity.online
                    ? languageSystem.t('sync_offline')
                    : syncStatus.state === 'syncing'
                    ? languageSystem.t('sync_syncing')
                    : languageSystem.t('cloud_synced')}
                </span>
              </button>
              <button
                onClick={onGoogleSignOut}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-medium hover:bg-red-700"
              >
                <LogOut className="w-4 h-4" />
                <span>{languageSystem.t('sign_out')}</span>
              </button>
            </>
          ) : (
            <button
              onClick={onGoogleSignIn}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-white text-xs font-medium"
              style={{ background: 'var(--zero-gradient)' }}
            >
              <LogIn className="w-4 h-4" />
              <span>{languageSystem.t('sign_in_google')}</span>
            </button>
          )}
        </div>
      </section>

      {/* Personal Preferences & Quick Shortcuts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {isAr ? 'رسالة الترحيب والتوصيات الذكية' : 'Personal Greeting & Smart Insights'}
          </h2>

          <div className="space-y-1.5">
            <label className="text-xs text-slate-500 dark:text-slate-400">
              {isAr
                ? 'رسالة الترحيب في الشريط العلوي (اتركها فارغة للترحيب التلقائي حسب الوقت)'
                : 'Top header greeting (leave blank for time-aware greeting)'}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={greetingInput}
                onChange={(e) => setGreetingInput(e.target.value)}
                placeholder={isAr ? 'مثال: يوم مليء بالإنجاز' : 'e.g., Focused & Ready'}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              />
              <button
                onClick={saveGreeting}
                className="px-4 py-2 rounded-xl text-white text-xs font-medium inline-flex items-center gap-1"
                style={{ backgroundColor: 'var(--zero-accent)' }}
              >
                {savedToast ? <Check className="w-4 h-4" /> : null}
                <span>{languageSystem.t('save')}</span>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4" style={{ color: 'var(--zero-accent)' }} />
              <div>
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {languageSystem.t('smart_recommendations')}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isAr
                    ? 'اقتراحات تعتمد على بياناتك دون تغيير جداولك تلقائيًا'
                    : 'Data-driven insights without auto-changing schedules'}
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={prefs.recommendationsEnabled}
              onChange={(e) =>
                activitySystem.updatePersonalPrefs({ recommendationsEnabled: e.target.checked })
              }
              className="w-4 h-4 accent-blue-600"
            />
          </div>
        </section>

        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {isAr ? 'التخصيص وإعدادات النظام' : 'Customization & System Settings'}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              onClick={onOpenThemeStudio}
              className="min-h-[48px] flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-start"
            >
              <Palette className="w-4 h-4 shrink-0" style={{ color: 'var(--zero-accent)' }} />
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate">{languageSystem.t('theme_studio')}</p>
                <p className="text-[11px] text-slate-500 truncate">
                  {activeTheme ? (isAr ? activeTheme.nameAr : activeTheme.nameEn) : themePrefs.accentColor}
                </p>
              </div>
            </button>

            <button
              onClick={onOpenLayoutEditor}
              className="min-h-[48px] flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-start"
            >
              <LayoutTemplate className="w-4 h-4 shrink-0 text-amber-500" />
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate">{languageSystem.t('customize_home')}</p>
                <p className="text-[11px] text-slate-500 truncate">
                  {isAr ? 'ترتيب الأقسام والتخطيطات' : 'Sections & saved layouts'}
                </p>
              </div>
            </button>

            <button
              onClick={() => navigationSystem.navigate(ScreenRoute.SYSTEMS)}
              className="min-h-[48px] flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-start"
            >
              <SlidersHorizontal className="w-4 h-4 shrink-0 text-slate-500" />
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate">{languageSystem.t('systems_hub_title')}</p>
                <p className="text-[11px] text-slate-500 truncate">
                  {isAr ? 'اللغة، المزامنة، الأمان، النسخ' : 'Language, sync, security, backups'}
                </p>
              </div>
            </button>

            <button
              onClick={onPreviewLoginScreen}
              className="min-h-[48px] flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-start"
            >
              <Eye className="w-4 h-4 shrink-0 text-emerald-500" />
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate">{languageSystem.t('preview_login_screen')}</p>
                <p className="text-[11px] text-slate-500 truncate">
                  {languageSystem.t('login_wallpapers_title')}
                </p>
              </div>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
