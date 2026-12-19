import { loggingSystem } from './loggingSystem';
import { errorHandling } from './errorHandling';

export interface VersionManifest {
  version: string;
  buildNumber: number;
  minAndroidSdk: number;
  minAndroidVersion: string;
  releaseDate: string;
  checksumSha256: string;
  trustedPublisher: string;
  changelog: { ar: string[]; en: string[] };
  history: { version: string; date: string; notes: string }[];
}

export const CURRENT_APP_VERSION = '1.2.0';
export const CURRENT_BUILD_NUMBER = 120;

class UpdateManager {
  private latestManifest: VersionManifest | null = null;
  private status: 'idle' | 'checking' | 'up_to_date' | 'update_available' | 'error' = 'idle';

  public async checkForUpdates(): Promise<{
    status: UpdateManager['status'];
    manifest?: VersionManifest;
    compatible?: boolean;
    trusted?: boolean;
  }> {
    this.status = 'checking';
    try {
      const res = await fetch('/version.json', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const manifest = (await res.json()) as VersionManifest;

      const trusted =
        manifest.trustedPublisher === 'ZERO Core Systems' &&
        typeof manifest.checksumSha256 === 'string' &&
        manifest.checksumSha256.length === 64;

      if (!trusted) {
        loggingSystem.log('security', 'UpdateManager', 'Blocked untrusted update manifest');
        this.status = 'error';
        return { status: 'error', trusted: false };
      }

      const compatible = manifest.minAndroidSdk >= 21;
      this.latestManifest = manifest;
      this.status = manifest.buildNumber > CURRENT_BUILD_NUMBER ? 'update_available' : 'up_to_date';
      loggingSystem.log('info', 'UpdateManager', `Checked updates: v${manifest.version} (${this.status})`);
      return { status: this.status, manifest, compatible, trusted };
    } catch (err) {
      this.status = 'error';
      errorHandling.report({
        type: 'network',
        severity: 'low',
        source: 'UpdateManager',
        rawError: err,
        userMessageAr: 'تعذر التحقق من التحديثات حاليًا. ستستمر بياناتك بالعمل بأمان.',
        userMessageEn: 'Unable to check for updates right now. Your data remains safe.',
      });
      return { status: 'error' };
    }
  }

  public getLatestManifest(): VersionManifest | null {
    return this.latestManifest;
  }

  public getStatus(): UpdateManager['status'] {
    return this.status;
  }
}

export const updateManager = new UpdateManager();
