import { loggingSystem } from './loggingSystem';
import { ScreenRoute } from '../types/zero';

export interface NavState {
  current: ScreenRoute;
  history: ScreenRoute[];
  activeModuleFilter: string;
}

class NavigationSystem {
  private state: NavState = {
    current: ScreenRoute.DASHBOARD,
    history: [ScreenRoute.DASHBOARD],
    activeModuleFilter: 'all',
  };
  private listeners = new Set<() => void>();

  public init(): void {
    if (typeof window !== 'undefined') {
      window.addEventListener('popstate', () => {
        this.goBack(false);
      });
    }
  }

  public navigate(route: ScreenRoute, opts?: { moduleFilter?: string }): void {
    if (route === this.state.current && !opts?.moduleFilter) return;
    const nextHistory = [...this.state.history, route].slice(-20);
    this.state = {
      current: route,
      history: nextHistory,
      activeModuleFilter: opts?.moduleFilter ?? this.state.activeModuleFilter,
    };
    if (typeof window !== 'undefined') {
      try {
        window.history.pushState({ route }, '', `#${route}`);
      } catch {
        // Ignore history restrictions in sandboxed frames
      }
    }
    loggingSystem.log('info', 'NavigationSystem', `Navigated to ${route}`);
    this.notify();
  }

  public canGoBack(): boolean {
    return this.state.history.length > 1;
  }

  public goBack(syncBrowser = true): void {
    if (this.state.history.length <= 1) return;
    const next = this.state.history.slice(0, -1);
    const target = next[next.length - 1] || ScreenRoute.DASHBOARD;
    this.state = { ...this.state, current: target, history: next };
    if (syncBrowser && typeof window !== 'undefined') {
      try {
        window.history.replaceState({ route: target }, '', `#${target}`);
      } catch {
        // Ignore
      }
    }
    this.notify();
  }

  public setModuleFilter(moduleId: string): void {
    this.state = { ...this.state, activeModuleFilter: moduleId };
    this.notify();
  }

  public getState(): NavState {
    return this.state;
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

export const navigationSystem = new NavigationSystem();
