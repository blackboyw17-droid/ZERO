import { loggingSystem } from './loggingSystem';
import type { ConnectivityState } from '../types/zero';

interface NetworkInformationLike {
  type?: string;
  effectiveType?: string;
  addEventListener?: (event: string, listener: () => void) => void;
  removeEventListener?: (event: string, listener: () => void) => void;
}

class ConnectivitySystem {
  private state: ConnectivityState = {
    online: typeof navigator !== 'undefined' ? navigator.onLine : true,
    connectionType: 'unknown',
    effectiveType: '4g',
    lastCheckedAt: new Date().toISOString(),
  };
  private listeners = new Set<(state: ConnectivityState) => void>();
  private reconnectCallbacks = new Set<() => void>();
  private initialized = false;
  private lastVerifyMs = 0;

  public init(): void {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;
    this.refreshState(false);

    window.addEventListener('online', () => {
      const wasOffline = !this.state.online;
      this.refreshState(true);
      if (wasOffline) {
        loggingSystem.log('info', 'ConnectivitySystem', 'Network connection restored');
        this.reconnectCallbacks.forEach((cb) => cb());
      }
    });

    window.addEventListener('offline', () => {
      this.refreshState(true);
      loggingSystem.log('warn', 'ConnectivitySystem', 'Network connection lost — operating in local mode');
    });

    const nav = navigator as Navigator & { connection?: NetworkInformationLike };
    nav.connection?.addEventListener?.('change', () => {
      this.refreshState(true);
    });
  }

  private refreshState(emit: boolean): void {
    const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
    const nav = (typeof navigator !== 'undefined' ? navigator : {}) as Navigator & {
      connection?: NetworkInformationLike;
    };
    const rawType = nav.connection?.type;
    let connectionType: ConnectivityState['connectionType'] = 'unknown';
    if (!online) {
      connectionType = 'offline';
    } else if (rawType === 'wifi' || rawType === 'ethernet') {
      connectionType = 'wifi';
    } else if (rawType === 'cellular') {
      connectionType = 'cellular';
    } else {
      connectionType = 'wifi'; // desktop / standard broadband fallback when type API unavailable
    }

    this.state = {
      online,
      connectionType,
      effectiveType: nav.connection?.effectiveType || (online ? '4g' : 'none'),
      lastCheckedAt: new Date().toISOString(),
    };
    if (emit) {
      this.listeners.forEach((cb) => cb(this.state));
    }
  }

  public async verifyConnectivity(): Promise<ConnectivityState> {
    const now = Date.now();
    if (now - this.lastVerifyMs < 5000) {
      return this.state;
    }
    this.lastVerifyMs = now;
    this.refreshState(true);
    return this.state;
  }

  public canSync(wifiOnly: boolean): boolean {
    if (!this.state.online) return false;
    if (wifiOnly && this.state.connectionType === 'cellular') return false;
    return true;
  }

  public getState(): ConnectivityState {
    return this.state;
  }

  public onReconnect(cb: () => void): () => void {
    this.reconnectCallbacks.add(cb);
    return () => {
      this.reconnectCallbacks.delete(cb);
    };
  }

  public subscribe(cb: (state: ConnectivityState) => void): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }
}

export const connectivitySystem = new ConnectivitySystem();
