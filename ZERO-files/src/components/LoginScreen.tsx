import React, { useState } from 'react';
import {
  ArrowRight,
  ArrowLeft,
  Globe,
  X,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  RefreshCw,
  LogOut,
  Rotate3d,
} from 'lucide-react';
import { loginWallpaperManager } from '../core/loginWallpapers';
import { languageSystem } from '../core/languageSystem';
import { validatePasswordComplexity } from '../firebase';
import { WallpaperBackdrop } from './WallpaperBackdrop';
import { LanguageCode } from '../types/zero';

export type AuthProviderKind = 'google' | 'twitter' | 'facebook' | 'email';

interface LoginScreenProps {
  onGoogleSignIn: () => Promise<void>;
  onTwitterSignIn: () => Promise<void>;
  onFacebookSignIn: () => Promise<void>;
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onEmailSignUp: (email: string, password: string) => Promise<void>;
  onResetPassword: (email: string) => Promise<void>;
  pendingVerificationEmail?: string | null;
  onResendVerification?: () => Promise<void>;
  onCheckVerification?: () => Promise<void>;
  onCancelVerification?: () => Promise<void>;
  isPreview?: boolean;
  onClosePreview?: () => void;
  onReplay3DIntro?: () => void;
  signingInProvider?: AuthProviderKind | null;
  errorMsg?: string | null;
  infoMsg?: string | null;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onGoogleSignIn,
  onTwitterSignIn,
  onFacebookSignIn,
  onEmailSignIn,
  onEmailSignUp,
  onResetPassword,
  pendingVerificationEmail = null,
  onResendVerification,
  onCheckVerification,
  onCancelVerification,
  isPreview = false,
  onClosePreview,
  onReplay3DIntro,
  signingInProvider = null,
  errorMsg = null,
  infoMsg = null,
}) => {
  const isAr = languageSystem.isRTL();
  const activeWallpaper = loginWallpaperManager.getActiveWallpaper();
  const previousWallpaper = loginWallpaperManager.getPreviousWallpaper();
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;
  const isBusy = Boolean(signingInProvider);

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setLocalError(
        isAr ? 'يرجى إدخال بريد إلكتروني صحيح.' : 'Please enter a valid email address.'
      );
      return;
    }
    if (authMode === 'signup') {
      const complexityErr = validatePasswordComplexity(password, isAr);
      if (complexityErr) {
        setLocalError(complexityErr);
        return;
      }
      void onEmailSignUp(trimmedEmail, password);
    } else {
      if (password.length < 6) {
        setLocalError(
          isAr
            ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
            : 'Invalid email address or password.'
        );
        return;
      }
      void onEmailSignIn(trimmedEmail, password);
    }
  };

  const handleForgotPassword = () => {
    setLocalError(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setLocalError(
        isAr
          ? 'أدخل بريدك الإلكتروني أولاً لإرسال رابط استعادة كلمة المرور.'
          : 'Enter your email address first to send a password reset link.'
      );
      return;
    }
    void onResetPassword(trimmedEmail);
  };

  const visibleError = localError || errorMsg;

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto bg-slate-950 text-white">
      {/* Automatic Random Slideshow of 100 Nature, Tech & Office Wallpapers */}
      <WallpaperBackdrop
        activeWallpaper={activeWallpaper}
        previousWallpaper={previousWallpaper}
      />

      {/* Light measured edge scrim so wallpaper remains vivid through the glass */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none bg-gradient-to-b from-black/30 via-black/5 to-black/55"
      />

      {/* Top Controls (Language Switch + 3D Intro Replay + Close Preview ONLY when already authenticated) */}
      <div className="relative z-20 w-full max-w-5xl mx-auto px-4 pt-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              languageSystem.setLanguage(isAr ? LanguageCode.EN : LanguageCode.AR)
            }
            className="min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-black/25 hover:bg-black/45 backdrop-blur-md border border-white/25 text-xs font-medium text-white transition-colors"
          >
            <Globe className="w-3.5 h-3.5" />
            <span className="whitespace-nowrap">{isAr ? 'English' : 'العربية'}</span>
          </button>

          {onReplay3DIntro && (
            <button
              type="button"
              onClick={onReplay3DIntro}
              aria-label="3D Intro"
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-black/25 hover:bg-black/45 backdrop-blur-md border border-white/25 text-xs font-medium text-white transition-colors"
            >
              <Rotate3d className="w-3.5 h-3.5" />
              <span>3D</span>
            </button>
          )}
        </div>

        {isPreview && onClosePreview && (
          <button
            type="button"
            onClick={onClosePreview}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-black/25 hover:bg-black/45 backdrop-blur-md border border-white/25 text-xs font-medium text-white transition-colors"
          >
            <X className="w-4 h-4" />
            <span className="whitespace-nowrap">{languageSystem.t('close')}</span>
          </button>
        )}
      </div>

      {/* Centered Translucent Crystal Glass Login Panel (No manual wallpaper switch) */}
      <main className="relative z-10 w-full max-w-[404px] mx-auto px-4 py-4 my-auto">
        <div className="relative rounded-[28px] bg-white/[0.08] backdrop-blur-lg border border-white/30 shadow-[0_24px_70px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.38)] p-6 sm:p-7 overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-white/50 via-cyan-200/35 to-transparent"
          />

          <div className="relative space-y-5">
            {/* App Icon & Title */}
            <div className="text-center space-y-2.5">
              <img
                src="/assets/aistudio/app_icon_7f24dcc0.jpg"
                alt="ZERO"
                className="mx-auto w-14 h-14 rounded-2xl object-cover border border-white/30 shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
              />
              <div className="space-y-1">
                <h1 className="text-2xl font-semibold tracking-tight text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)]">
                  {pendingVerificationEmail
                    ? isAr
                      ? 'تأكيد البريد الإلكتروني'
                      : 'Verify Your Email'
                    : languageSystem.t('login_welcome')}
                </h1>
                <p className="text-xs text-white/85 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
                  {pendingVerificationEmail
                    ? isAr
                      ? 'يلزم تأكيد ملكية البريد الإلكتروني قبل دخول التطبيق لحماية حسابك.'
                      : 'Email ownership verification is required before entering your workspace.'
                    : languageSystem.t('login_subtitle')}
                </p>
              </div>
            </div>

            {visibleError && (
              <div
                role="alert"
                className="rounded-xl bg-red-950/60 backdrop-blur-md border border-red-300/40 px-3.5 py-2.5 text-xs text-red-100 text-center"
              >
                {visibleError}
              </div>
            )}

            {infoMsg && !visibleError && (
              <div className="rounded-xl bg-emerald-950/60 backdrop-blur-md border border-emerald-300/40 px-3.5 py-2.5 text-xs text-emerald-100 text-center">
                {infoMsg}
              </div>
            )}

            {pendingVerificationEmail ? (
              <div className="space-y-3.5">
                <div className="rounded-xl bg-black/30 backdrop-blur-md border border-white/25 p-4 text-center space-y-2">
                  <ShieldCheck className="w-7 h-7 text-emerald-300 mx-auto" />
                  <p className="text-xs text-white/90" dir="ltr">
                    {pendingVerificationEmail}
                  </p>
                  <p className="text-[11px] text-white/75 leading-relaxed">
                    {isAr
                      ? 'أرسلنا رابط التحقق إلى بريدك الإلكتروني. افتح الرابط ثم اضغط زر التحقق أدناه للمتابعة.'
                      : 'We sent a verification link to your inbox. Open it, then tap Check Verification below.'}
                  </p>
                </div>

                {onCheckVerification && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void onCheckVerification()}
                    className="w-full min-h-[46px] flex items-center justify-center gap-2 rounded-xl bg-white/25 hover:bg-white/35 backdrop-blur-md border border-white/35 px-4 py-2.5 text-xs font-semibold text-white transition-all disabled:opacity-60"
                  >
                    {isBusy ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <RefreshCw className="w-4 h-4" />
                    )}
                    <span>{isAr ? 'لقد أكدت بريدي — متابعة' : "I've Verified — Continue"}</span>
                  </button>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                  {onResendVerification && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void onResendVerification()}
                      className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl bg-black/28 hover:bg-black/45 backdrop-blur-md border border-white/25 px-3 py-2 text-xs font-medium text-white transition-colors disabled:opacity-60"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span className="whitespace-nowrap">{isAr ? 'إعادة الإرسال' : 'Resend'}</span>
                    </button>
                  )}
                  {onCancelVerification && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void onCancelVerification()}
                      className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl bg-black/28 hover:bg-black/45 backdrop-blur-md border border-white/25 px-3 py-2 text-xs font-medium text-white transition-colors disabled:opacity-60"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span className="whitespace-nowrap">{isAr ? 'تبديل الحساب' : 'Switch Account'}</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <>
                {/* Segmented Switch: Sign In / Create Account */}
                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-black/25 backdrop-blur-md border border-white/20">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('signin');
                      setLocalError(null);
                    }}
                    className={`min-h-[38px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      authMode === 'signin'
                        ? 'bg-white/25 text-white shadow-sm'
                        : 'text-white/75 hover:text-white'
                    }`}
                  >
                    {isAr ? 'تسجيل الدخول' : 'Sign In'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('signup');
                      setLocalError(null);
                    }}
                    className={`min-h-[38px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      authMode === 'signup'
                        ? 'bg-white/25 text-white shadow-sm'
                        : 'text-white/75 hover:text-white'
                    }`}
                  >
                    {isAr ? 'إنشاء حساب' : 'Create Account'}
                  </button>
                </div>

                {/* Email & Password Form */}
                <form onSubmit={handleEmailSubmit} className="space-y-3" noValidate>
                  <div className="flex items-center gap-2.5 rounded-xl bg-black/28 backdrop-blur-md border border-white/20 px-3.5 py-2.5 focus-within:border-cyan-300/70 transition-colors">
                    <Mail className="w-4 h-4 text-white/75 shrink-0" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={isAr ? 'البريد الإلكتروني' : 'Email address'}
                      autoComplete="email"
                      dir="ltr"
                      maxLength={254}
                      required
                      className="w-full bg-transparent text-xs text-white placeholder:text-white/60 focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center gap-2.5 rounded-xl bg-black/28 backdrop-blur-md border border-white/20 px-3.5 py-2.5 focus-within:border-cyan-300/70 transition-colors">
                    <Lock className="w-4 h-4 text-white/75 shrink-0" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={isAr ? 'كلمة المرور' : 'Password'}
                      autoComplete={authMode === 'signin' ? 'current-password' : 'new-password'}
                      dir="ltr"
                      maxLength={128}
                      required
                      className="w-full bg-transparent text-xs text-white placeholder:text-white/60 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword
                          ? isAr
                            ? 'إخفاء كلمة المرور'
                            : 'Hide password'
                          : isAr
                          ? 'إظهار كلمة المرور'
                          : 'Show password'
                      }
                      className="p-1 text-white/70 hover:text-white transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    {authMode === 'signin' ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={handleForgotPassword}
                        className="text-[11px] text-white/85 hover:text-white underline underline-offset-2 transition-colors disabled:opacity-50"
                      >
                        {isAr ? 'نسيت كلمة المرور؟' : 'Forgot password?'}
                      </button>
                    ) : (
                      <span className="text-[11px] text-white/80">
                        {isAr
                          ? '8 أحرف على الأقل (حرف كبير وصغير ورقم)'
                          : '8+ chars with uppercase, lowercase & number'}
                      </span>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isBusy}
                    className="w-full min-h-[46px] flex items-center justify-center gap-2 rounded-xl bg-white/25 hover:bg-white/35 backdrop-blur-md border border-white/35 px-4 py-2.5 text-xs font-semibold text-white shadow-lg transition-all active:scale-[0.99] disabled:opacity-60"
                  >
                    {signingInProvider === 'email' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ArrowIcon className="w-4 h-4" />
                    )}
                    <span className="whitespace-nowrap">
                      {signingInProvider === 'email'
                        ? isAr
                          ? 'جارٍ التحقق...'
                          : 'Authenticating...'
                        : authMode === 'signin'
                        ? isAr
                          ? 'الدخول بالبريد الإلكتروني'
                          : 'Sign in with Email'
                        : isAr
                        ? 'إنشاء حساب بالبريد الإلكتروني'
                        : 'Create Account with Email'}
                    </span>
                  </button>
                </form>

                {/* Divider */}
                <div className="flex items-center gap-3">
                  <div className="h-px flex-1 bg-white/25" />
                  <span className="text-[11px] font-medium text-white/85 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
                    {isAr ? 'أو المتابعة عبر' : 'OR CONTINUE WITH'}
                  </span>
                  <div className="h-px flex-1 bg-white/25" />
                </div>

                {/* Social Providers: Google, Twitter, Facebook ONLY */}
                <div className="grid grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      setLocalError(null);
                      void onGoogleSignIn();
                    }}
                    className="min-h-[56px] flex flex-col items-center justify-center gap-1.5 rounded-xl bg-black/28 hover:bg-black/45 backdrop-blur-md border border-white/25 px-2 py-2 text-[11px] font-medium text-white transition-all active:scale-[0.98] disabled:opacity-60"
                  >
                    {signingInProvider === 'google' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="#EA4335"
                          d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.5 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.8 9.1-9.2 0-.6-.1-1.1-.2-1.6H12z"
                        />
                        <path
                          fill="#34A853"
                          d="M3.6 7.3l3.2 2.3C7.7 7.4 9.7 6 12 6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.5 14.6 2.5 12 2.5 8.3 2.5 5.1 4.6 3.6 7.3z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M12 21.5c2.5 0 4.7-.8 6.3-2.3l-3-2.5c-.8.6-1.9 1-3.3 1-2.5 0-4.7-1.7-5.5-4l-3.2 2.5c1.5 3.1 4.8 5.3 8.7 5.3z"
                        />
                        <path
                          fill="#4285F4"
                          d="M21.1 12.3c0-.6-.1-1.1-.2-1.6H12v3.9h5.4c-.3 1.3-1.1 2.4-2.1 3.1l3 2.5c1.8-1.6 2.8-4.1 2.8-7.9z"
                        />
                      </svg>
                    )}
                    <span className="whitespace-nowrap">Google</span>
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      setLocalError(null);
                      void onTwitterSignIn();
                    }}
                    className="min-h-[56px] flex flex-col items-center justify-center gap-1.5 rounded-xl bg-black/28 hover:bg-black/45 backdrop-blur-md border border-white/25 px-2 py-2 text-[11px] font-medium text-white transition-all active:scale-[0.98] disabled:opacity-60"
                  >
                    {signingInProvider === 'twitter' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="#38BDF8"
                          d="M22.46 6c-.77.35-1.6.58-2.46.69.88-.53 1.56-1.37 1.88-2.38-.83.5-1.75.85-2.72 1.05C18.37 4.5 17.26 4 16 4c-2.35 0-4.27 1.92-4.27 4.29 0 .34.04.67.11.98C8.28 9.09 5.11 7.38 3 4.79c-.37.63-.58 1.37-.58 2.15 0 1.49.75 2.81 1.91 3.56-.71 0-1.37-.2-1.95-.5v.03c0 2.08 1.48 3.82 3.44 4.21a4.22 4.22 0 0 1-1.93.07 4.28 4.28 0 0 0 4 2.98 8.521 8.521 0 0 1-5.33 1.84c-.34 0-.68-.02-1.02-.06C3.44 20.29 5.7 21 8.12 21 16 21 20.33 14.46 20.33 8.79c0-.19 0-.37-.01-.56.84-.6 1.56-1.36 2.14-2.23z"
                        />
                      </svg>
                    )}
                    <span className="whitespace-nowrap">{isAr ? 'تويتر' : 'Twitter'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      setLocalError(null);
                      void onFacebookSignIn();
                    }}
                    className="min-h-[56px] flex flex-col items-center justify-center gap-1.5 rounded-xl bg-black/28 hover:bg-black/45 backdrop-blur-md border border-white/25 px-2 py-2 text-[11px] font-medium text-white transition-all active:scale-[0.98] disabled:opacity-60"
                  >
                    {signingInProvider === 'facebook' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="#1877F2"
                          d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.412c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z"
                        />
                      </svg>
                    )}
                    <span className="whitespace-nowrap">{isAr ? 'فيسبوك' : 'Facebook'}</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </main>

      {/* Bottom ZERO Motto in English as requested (No manual wallpaper switch controls) */}
      <footer className="relative z-10 w-full px-4 pb-5 pt-2 text-center">
        <p
          dir="ltr"
          className="text-xs sm:text-sm font-medium tracking-[0.14em] uppercase text-white/90 drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]"
        >
          ZERO · Towards a Better Future
        </p>
      </footer>
    </div>
  );
};
