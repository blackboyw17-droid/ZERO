# Security Summary

**Reviewed Files**: 14
**Issues Resolved**: 6

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Unverified Email Login Bypass | `src/App.tsx` | 117 | Newly signed-up Email/Password users were allowed straight into the workspace and bound to Firestore before confirming email ownership, conflicting with verified-email database rules. | High | Fixed | Enforced an email verification gate in `onAuthStateChanged`, added verification email dispatch on sign-up plus resend/check actions in `LoginScreen.tsx`, and cleared volatile workspace state until `emailVerified` is true. |
| Missing Brute-Force Throttle & Weak Password Policy | `src/firebase.ts` | 164 | Email authentication accepted weak passwords without complexity checks and lacked progressive sign-in cooldown throttling after repeated failed password attempts. | Medium | Fixed | Added `validatePasswordComplexity` (minimum 8 chars with uppercase, lowercase, and numeric digit) and progressive client-side cooldown throttling (10s after 3 failures, 30s after 5, 60s after 8). |
| Account Enumeration on Password Reset | `src/firebase.ts` | 240 | Password reset responses revealed whether an email address existed via `auth/user-not-found` errors. | Low | Fixed | Neutralized `auth/user-not-found` inside `resetEmailPassword` and updated the UI feedback in `src/App.tsx` to return a uniform, non-enumerating confirmation message. |
| Weak Vault Salt, Low PBKDF2 Iterations & Plaintext Fallback | `src/core/security.ts` | 23 | Vault salt generation used non-cryptographic randomness, PBKDF2 derived keys at 10,000 iterations, encryption silently fell back to unencrypted base64 (`b64:`) without an active session, and sign-out left in-memory records cached. | Medium | Fixed | Switched salt generation to `crypto.getRandomValues`, raised PBKDF2 to 100,000 iterations, removed the plaintext fallback in `encryptSensitive`, and added `appEngine.clearSessionWorkspace()` to purge in-memory state on sign-out. |
| Unvalidated URL Schemes in Browser & Avatars | `src/components/InternalBrowserModal.tsx` | 28 | Hydrated bookmarks, typed address-bar URLs, and user `photoURL` attributes lacked explicit `http:`/`https:` scheme verification before rendering inside `<iframe>`, `<a>`, or `<img>` elements. | Medium | Fixed | Added `validateSafeHttpUrl` in `src/core/security.ts` and enforced it across `InternalBrowserModal.tsx` (`http:`/`https:` only) and `AccountView.tsx`/`LayoutShell.tsx` (`https:` only for `photoURL`). |
| Missing Server Hardening Headers & Numeric Bounds | `server.ts` | 68 | Express did not set baseline browser hardening headers (`X-Content-Type-Options`, `Referrer-Policy`) and forwarded un-clamped analytics payloads to the AI analysis route. | Low | Fixed | Disabled `x-powered-by`, added iframe-compatible `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin` headers, and added strict finite numeric clamping on `/api/recommendations/analyze`. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| API Keys & Environment Secrets | `server.ts` | Private Gemini API keys are read only from `process.env.GEMINI_API_KEY` on the Express backend and never sent to the browser. |
| Firestore Access Rules | `firestore.rules` | Every user subcollection enforces signed-in ownership (`request.auth.uid == userId`), `email_verified == true`, field schema whitelisting, and type/size bounds. |
| Cross-User Local Storage Isolation | `src/core/security.ts` | `verifyUserBoundary` blocks access across distinct owner boundaries and `appEngine.clearSessionWorkspace()` clears records, schedules, notifications, files, and backups on logout. |
| Dependency Audit (`bun audit`) | `package.json` | 4 moderate transitive advisories remain inside build/dev dependencies (`glob` and `minimatch` via `eslint`, `@firebase/eslint-plugin-security-rules`, and `vite-plugin-pwa`); no runtime production dependencies were flagged. |

## PoC Verification

### Unverified Email/Password Sign-Up Workspace & Cloud Sync Bypass

#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Email Verification Gate & Incomplete Logout Cleanup |
| Impact | High |
| Affected File | `src/App.tsx:117` |
| Test Scenario | Sign up via Email/Password with `unverified@example.com` where Firebase returns `user.emailVerified === false`, or attempt to close login preview while unverified. |

#### How It Was Fixed
`src/App.tsx` checks `isEmailPasswordAccount(firebaseUser) && !firebaseUser.emailVerified` inside both `onAuthStateChanged` and render gating, preventing workspace rehydration and cloud sync binding until verification completes.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `signUpWithEmail` in `src/firebase.ts:213` creates the account and immediately dispatches `sendEmailVerification(result.user)` | Verification email sent |
| 2 | `onAuthStateChanged` in `src/App.tsx:120` detects `isEmailPasswordAccount(firebaseUser) && !firebaseUser.emailVerified` | Calls `syncSystem.unbind()` and `appEngine.clearSessionWorkspace()` |
| 3 | Render check at `src/App.tsx:375` sets `isPendingEmailVerification = true` and locks `onClosePreview` | **Handled Safely** — user stays on verification gate |

#### Conclusion
**Fix Verified** - An unverified email/password user can no longer access workspace modules or trigger unverified Firestore reads/writes.

---

### Unsafe URI Scheme Injection in Internal Browser & Profile Avatars

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unvalidated URL Scheme in DOM/Iframe Sinks |
| Impact | Medium |
| Affected File | `src/components/InternalBrowserModal.tsx:59` |
| Test Scenario | Submitting `javascript:alert(1)` or `data:text/html,<script>alert(1)</script>` in the browser address bar or hydrated `zero_browser_bookmarks_v1` `localStorage` entry. |

#### How It Was Fixed
Introduced `validateSafeHttpUrl` in `src/core/security.ts` using `new URL()` protocol whitelisting, and applied it to `sanitizeBookmarkList`, `normalizeUrl`, and avatar `photoURL` rendering.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `javascript:alert(1)` enters `normalizeUrl` (`src/components/InternalBrowserModal.tsx:59`) or `sanitizeBookmarkList` (`src/components/InternalBrowserModal.tsx:28`) | Input reaches URL sanitizer |
| 2 | Non-HTTP scheme check and `validateSafeHttpUrl(raw, true)` (`src/core/security.ts:34`) reject protocols other than `http:` / `https:` | Unsafe URL discarded |
| 3 | Returns validated `activeUrl` or falls back to safe default `https://ar.wikipedia.org` | **Handled Safely** — `<iframe src>` and `<a href>` receive only HTTPS/HTTP URLs |

#### Conclusion
**Fix Verified** - Script-executing URI schemes cannot reach embedded browser frames, external links, or avatar image tags.

---

### Weak Password Registration & Password Reset Account Enumeration

#### Summary
| Field | Value |
|---|---|
| Issue Type | Weak Credential Policy & Account Existence Disclosure |
| Impact | Medium |
| Affected File | `src/firebase.ts:164` |
| Test Scenario | Attempting sign-up with `"123456"` or sending a password reset request for a non-existent email `nobody@example.com`. |

#### How It Was Fixed
`validatePasswordComplexity` enforces length and mixed character classes before account creation, failed sign-ins trigger exponential local cooldowns via `recordAuthFailure`, and `resetEmailPassword` suppresses `auth/user-not-found`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `"123456"` is submitted to `signUpWithEmail` (`src/firebase.ts:213`) | `validatePasswordComplexity` rejects with `'auth/weak-password'` |
| 2 | Repeated invalid logins increment `failures` in `recordAuthFailure` (`src/firebase.ts:134`) | `assertNotThrottled` blocks login after 3/5/8 consecutive failures |
| 3 | `resetEmailPassword("nobody@example.com")` catches `auth/user-not-found` at `src/firebase.ts:250` | **Handled Safely** — returns normally with neutral confirmation |

#### Conclusion
**Fix Verified** - Weak passwords, brute-force bursts, and email enumeration via reset responses are mitigated before reaching or leaking Firebase account state.
