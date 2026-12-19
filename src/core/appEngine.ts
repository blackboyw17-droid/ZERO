import { loggingSystem } from './loggingSystem';
import { configurationSystem } from './configurationSystem';
import { connectivitySystem } from './connectivitySystem';
import { permissionManager } from './permissionManager';
import { securitySystem } from './security';
import { languageSystem } from './languageSystem';
import { themeEngine } from './themeEngine';
import { moduleSystem } from './moduleSystem';
import { dataManagement } from './dataManagement';
import { scheduleEngine } from './scheduleEngine';
import { notificationSystem } from './notificationSystem';
import { fileAccessSystem } from './fileAccessSystem';
import { searchEngine } from './searchEngine';
import { backupRestore } from './backupRestore';
import { navigationSystem } from './navigationSystem';
import { syncSystem } from './syncSystem';
import { activitySystem } from './activitySystem';
import { goalsSystem } from './goalsSystem';
import { focusSystem } from './focusSystem';
import { homeLayoutEngine } from './homeLayoutEngine';
import { smartRecommendationsService } from './smartRecommendationsService';
import { testFirestoreConnection } from '../firebase';
import type { AppEngineState } from '../types/zero';

class AppEngine {
  private state: AppEngineState = {
    phase: 'booting',
    initializedSystems: [],
    failedSystems: [],
    bootTimeMs: 0,
  };
  private listeners = new Set<() => void>();

  public async boot(ownerId = 'local'): Promise<AppEngineState> {
    const start = performance.now();
    const initialized: string[] = [];
    const failed: string[] = [];

    this.state = {
      phase: 'initializing_core',
      initializedSystems: [],
      failedSystems: [],
      bootTimeMs: 0,
    };
    this.notify();

    const step = (name: string, fn: () => void) => {
      try {
        fn();
        initialized.push(name);
      } catch (err) {
        failed.push(name);
        loggingSystem.log('error', 'AppEngine', `Non-fatal init failure in ${name}: ${String(err)}`);
      }
    };

    // Ordered core initialization sequence
    step('ConfigurationSystem', () => configurationSystem.init(ownerId));
    step('LoggingSystem', () => loggingSystem.pruneExpired());
    step('ConnectivitySystem', () => connectivitySystem.init());
    step('PermissionManager', () => permissionManager.init());
    step('SecuritySystem', () => securitySystem.initSession(ownerId));
    step('LanguageSystem', () => languageSystem.init());
    step('ThemeEngine', () => themeEngine.init());
    step('NavigationSystem', () => navigationSystem.init());
    step('ModuleSystem', () => moduleSystem.init(ownerId));
    step('DataManagement', () => dataManagement.init(ownerId));
    step('ScheduleEngine', () => scheduleEngine.init(ownerId));
    step('ActivitySystem', () => activitySystem.init(ownerId));
    step('GoalsSystem', () => goalsSystem.init(ownerId));
    step('FocusSystem', () => focusSystem.init(ownerId));
    step('HomeLayoutEngine', () => homeLayoutEngine.init(ownerId));
    step('NotificationSystem', () => notificationSystem.init(ownerId));
    step('FileAccessSystem', () => fileAccessSystem.init(ownerId));
    step('SearchEngine', () => searchEngine.init());
    step('BackupRestore', () => backupRestore.init(ownerId));
    step('SmartRecommendations', () => smartRecommendationsService.init(ownerId));
    step('SyncSystem', () => syncSystem.initReconnectHook());

    // Async Firebase connectivity verification (non-blocking if offline)
    try {
      const conn = await testFirestoreConnection();
      if (!conn.offline) {
        initialized.push('FirebaseGateway');
      } else {
        failed.push('FirebaseGateway(Offline)');
      }
    } catch {
      failed.push('FirebaseGateway');
    }

    const elapsed = Math.round(performance.now() - start);
    this.state = {
      phase: failed.length > 0 ? 'degraded' : 'ready',
      initializedSystems: initialized,
      failedSystems: failed,
      bootTimeMs: elapsed,
    };
    loggingSystem.log('info', 'AppEngine', `ZERO booted (${this.state.phase}) in ${elapsed}ms`);
    this.notify();
    return this.state;
  }

  public async rehydrateForOwner(ownerId: string): Promise<void> {
    securitySystem.initSession(ownerId);
    moduleSystem.init(ownerId);
    dataManagement.init(ownerId);
    scheduleEngine.init(ownerId);
    activitySystem.init(ownerId);
    goalsSystem.init(ownerId);
    focusSystem.init(ownerId);
    homeLayoutEngine.init(ownerId);
    notificationSystem.init(ownerId);
    fileAccessSystem.init(ownerId);
    backupRestore.init(ownerId);
    smartRecommendationsService.init(ownerId);
    loggingSystem.log('info', 'AppEngine', `Rehydrated isolated workspace for user`);
  }

  public clearSessionWorkspace(): void {
    securitySystem.terminateSession();
    dataManagement.replaceFromCloud([], '__signed_out__');
    scheduleEngine.replaceFromCloud([], '__signed_out__');
    notificationSystem.replaceFromCloud([], '__signed_out__');
    fileAccessSystem.replaceFromCloud([], '__signed_out__');
    backupRestore.replaceFromCloud([], '__signed_out__');
    smartRecommendationsService.init('__signed_out__');
  }

  public getState(): AppEngineState {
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

export const appEngine = new AppEngine();
