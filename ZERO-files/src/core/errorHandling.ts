import { loggingSystem } from './loggingSystem';
import type { ZeroAppError } from '../types/zero';

const SNAPSHOT_KEY = 'zero_pre_op_snapshot_v1';

class ErrorHandlingSystem {
  private errors: ZeroAppError[] = [];
  private listeners = new Set<() => void>();

  public savePreOperationSnapshot(label: string, state: unknown): void {
    try {
      const payload = {
        label,
        savedAt: new Date().toISOString(),
        state,
      };
      localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota failures
    }
  }

  public getLastSnapshot<T = unknown>(): { label: string; savedAt: string; state: T } | null {
    try {
      const raw = localStorage.getItem(SNAPSHOT_KEY);
      return raw ? (JSON.parse(raw) as { label: string; savedAt: string; state: T }) : null;
    } catch {
      return null;
    }
  }

  public report(params: {
    type: ZeroAppError['type'];
    severity: ZeroAppError['severity'];
    source: string;
    rawError: unknown;
    userMessageAr: string;
    userMessageEn: string;
    recoverable?: boolean;
  }): ZeroAppError {
    const rawMsg =
      params.rawError instanceof Error ? params.rawError.message : String(params.rawError ?? '');

    const errorObj: ZeroAppError = {
      id: `err_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      type: params.type,
      severity: params.severity,
      source: params.source,
      userMessageAr: params.userMessageAr,
      userMessageEn: params.userMessageEn,
      recoverable: params.recoverable ?? true,
    };

    this.errors = [errorObj, ...this.errors].slice(0, 50);
    loggingSystem.log(
      params.type === 'security' ? 'security' : 'error',
      params.source,
      `[${params.type}/${params.severity}] ${rawMsg.slice(0, 240)}`
    );
    this.notify();
    return errorObj;
  }

  public dismiss(id: string): void {
    this.errors = this.errors.filter((e) => e.id !== id);
    this.notify();
  }

  public clearAll(): void {
    this.errors = [];
    this.notify();
  }

  public getErrors(): ZeroAppError[] {
    return this.errors;
  }

  public buildDiagnosticReport(): string {
    return JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        recentErrors: this.errors.slice(0, 20),
        recentLogs: loggingSystem.getLogs().slice(0, 60),
      },
      null,
      2
    );
  }

  public subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  private notify(): void {
    this.listeners.forEach((cb) => cb());
  }
}

export const errorHandling = new ErrorHandlingSystem();
