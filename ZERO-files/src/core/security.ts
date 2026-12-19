import { loggingSystem } from './loggingSystem';
import { errorHandling } from './errorHandling';

const VAULT_SALT_KEY = 'zero_vault_salt_v1';

async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(input);
    const hash = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hash))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic FNV-1a 64-bit hex if SubtleCrypto unavailable
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(16, '0');
}

function generateCryptoSalt(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return `z_salt_${Date.now().toString(16)}`;
}

export function validateSafeHttpUrl(raw: unknown, allowHttp = true): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    const allowed = allowHttp ? ['https:', 'http:'] : ['https:'];
    if (!allowed.includes(parsed.protocol)) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

class SecuritySystem {
  private sessionSecret: string | null = null;
  private activeUid: string | null = null;
  private securityEventsCount = 0;

  public initSession(uid: string): void {
    this.activeUid = uid;
    if (!localStorage.getItem(VAULT_SALT_KEY)) {
      localStorage.setItem(VAULT_SALT_KEY, generateCryptoSalt());
    }
    this.sessionSecret = `${uid}:${localStorage.getItem(VAULT_SALT_KEY)}`;
    loggingSystem.log('security', 'SecuritySystem', 'Verified session boundary initialized for user');
  }

  public terminateSession(): void {
    this.activeUid = null;
    this.sessionSecret = null;
    loggingSystem.log('security', 'SecuritySystem', 'User session terminated and volatile keys cleared');
  }

  public verifyUserBoundary(targetOwnerId: string): boolean {
    const current = this.activeUid || 'local';
    if (targetOwnerId !== current) {
      this.securityEventsCount += 1;
      errorHandling.report({
        type: 'security',
        severity: 'high',
        source: 'SecuritySystem',
        rawError: `Cross-user access blocked for owner=${targetOwnerId}`,
        userMessageAr: 'تم حظر محاولة وصول غير مصرح بها إلى بيانات مستخدم آخر.',
        userMessageEn: 'Blocked an unauthorized access attempt to another user boundary.',
      });
      return false;
    }
    return true;
  }

  public verifyModuleAccess(moduleId: string, requestedModuleId: string): boolean {
    if (moduleId !== requestedModuleId && moduleId !== 'system') {
      this.securityEventsCount += 1;
      loggingSystem.log(
        'security',
        'SecuritySystem',
        `Module isolation prevented ${moduleId} from reading ${requestedModuleId}`
      );
      return false;
    }
    return true;
  }

  public async computeChecksum(payload: string): Promise<string> {
    const hex = await sha256Hex(payload);
    return hex.slice(0, 64);
  }

  public async verifyIntegrity(payload: string, expectedChecksum: string): Promise<boolean> {
    const actual = await this.computeChecksum(payload);
    return actual === expectedChecksum;
  }

  private async deriveAesKey(passphrase: string): Promise<CryptoKey> {
    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      enc.encode(passphrase),
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );
    const salt = enc.encode(localStorage.getItem(VAULT_SALT_KEY) || 'zero_default_salt');
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  public async encryptSensitive(plaintext: string): Promise<string> {
    if (!plaintext) return '';
    if (!this.sessionSecret) {
      throw new Error('Cannot encrypt vault payload without active verified session');
    }
    if (typeof crypto === 'undefined' || !crypto.subtle) {
      throw new Error('WebCrypto AES-GCM unavailable in current context');
    }
    const key = await this.deriveAesKey(this.sessionSecret);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encoded = new TextEncoder().encode(plaintext);
    const cipherBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);
    const combined = new Uint8Array(iv.length + cipherBuf.byteLength);
    combined.set(iv, 0);
    combined.set(new Uint8Array(cipherBuf), iv.length);
    return `aes:${btoa(String.fromCharCode(...combined))}`;
  }

  public async decryptSensitive(ciphertext: string): Promise<string> {
    if (!ciphertext) return '';
    if (ciphertext.startsWith('b64:')) {
      return decodeURIComponent(escape(atob(ciphertext.slice(4))));
    }
    if (!ciphertext.startsWith('aes:') || typeof crypto === 'undefined' || !crypto.subtle) {
      return ciphertext;
    }
    try {
      if (!this.sessionSecret) return '[Locked Vault Item]';
      const raw = Uint8Array.from(atob(ciphertext.slice(4)), (c) => c.charCodeAt(0));
      const iv = raw.slice(0, 12);
      const data = raw.slice(12);
      const key = await this.deriveAesKey(this.sessionSecret);
      const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data);
      return new TextDecoder().decode(plainBuf);
    } catch {
      loggingSystem.log('security', 'SecuritySystem', 'Decryption failed — key mismatch or tampered data');
      return '[Encrypted Vault Item]';
    }
  }

  public getSecurityEventsCount(): number {
    return this.securityEventsCount;
  }
}

export const securitySystem = new SecuritySystem();
