export enum LanguageCode {
  AR = 'ar',
  EN = 'en',
}

export enum ThemeMode {
  LIGHT = 'light',
  DARK = 'dark',
  SYSTEM = 'system',
}

export enum FontScale {
  SM = 'sm',
  MD = 'md',
  LG = 'lg',
}

export type FontFamilyChoice = 'ibm' | 'cairo' | 'tajawal' | 'jakarta' | 'dmsans';
export type FontWeightChoice = '400' | '500' | '600' | '700';

export enum RecordType {
  TASK = 'task',
  NOTE = 'note',
  HABIT = 'habit',
  GOAL = 'goal',
  EXPENSE = 'expense',
  INCOME = 'income',
  HEALTH = 'health',
  FITNESS = 'fitness',
  EDUCATION = 'education',
  READING = 'reading',
  IDEAS = 'ideas',
  APPOINTMENTS = 'appointments',
  PROJECTS = 'projects',
  SKILLS = 'skills',
  REMINDERS = 'reminders',
  SHOPPING = 'shopping',
  TRAVEL = 'travel',
  ACHIEVEMENTS = 'achievements',
  FOLLOW_UPS = 'follow_ups',
  GRATITUDE = 'gratitude',
}

export enum RecordStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  ARCHIVED = 'archived',
}

export enum RecordPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

export enum ScheduleCategory {
  WORK = 'work',
  PERSONAL = 'personal',
  HEALTH = 'health',
  LEARNING = 'learning',
  FINANCE = 'finance',
}

export enum RecurrenceRule {
  NONE = 'none',
  DAILY = 'daily',
  WEEKLY = 'weekly',
  MONTHLY = 'monthly',
}

export enum ScheduleStatus {
  SCHEDULED = 'scheduled',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export enum NotificationSeverity {
  INFO = 'info',
  REMINDER = 'reminder',
  IMPORTANT = 'important',
  URGENT = 'urgent',
}

export enum NotificationChannel {
  LOCAL = 'local',
  CLOUD = 'cloud',
}

export enum SystemEnvironment {
  DEVELOPMENT = 'development',
  STAGING = 'staging',
  PRODUCTION = 'production',
}

export enum AutoBackupInterval {
  OFF = 'off',
  DAILY = 'daily',
  WEEKLY = 'weekly',
}

export enum ScreenRoute {
  DASHBOARD = 'dashboard',
  SEARCH = 'search',
  TOOLS = 'tools',
  ACCOUNT = 'account',
  MODULES = 'modules',
  SCHEDULE = 'schedule',
  VAULT_FILES = 'files',
  SYSTEMS = 'systems',
}

export const BLUEPRINT_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  ID_MAX: 128,
  MODULE_ID_MAX: 64,
  EMAIL_MAX: 254,
  DISPLAY_NAME_MAX: 120,
  PHOTO_URL_MAX: 500,
  MODULE_NAME_MAX: 80,
  TITLE_MAX: 200,
  CONTENT_MAX: 4000,
  TAGS_MAX: 10,
  CHECKSUM_MAX: 64,
  ENCRYPTED_PAYLOAD_MAX: 8000,
  NOTES_MAX: 1000,
  NOTIF_TITLE_MAX: 160,
  NOTIF_BODY_MAX: 500,
  FILE_NAME_MAX: 255,
  MIME_TYPE_MAX: 120,
  FILE_SIZE_MAX: 52428800,
  FILE_PREVIEW_MAX: 4000,
  BACKUP_LABEL_MAX: 120,
  BACKUP_MODULES_MAX: 15,
  LOG_RETENTION_MIN: 1,
  LOG_RETENTION_MAX: 365,
} as const;

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  language: LanguageCode;
  themeMode: ThemeMode;
  accentColor: string;
  fontScale: FontScale;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ModuleCategory = 'productivity' | 'wellness' | 'finance' | 'knowledge' | 'system';
export type ModuleStatus = 'active' | 'paused' | 'error' | 'initializing';

export interface ZeroModule {
  id: string;
  ownerId: string;
  name: string;
  category: ModuleCategory;
  enabled: boolean;
  status: ModuleStatus;
  version: string;
  permissions?: string[];
  settings?: Record<string, string | boolean | number>;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LifeRecord {
  id: string;
  ownerId: string;
  moduleId: string;
  type: RecordType;
  title: string;
  content: string;
  status: RecordStatus;
  priority: RecordPriority;
  tags: string[];
  dedupeKey: string;
  checksum: string;
  numericValue: number;
  encryptedPayload: string;
  isEncrypted: boolean;
  syncVersion: number;
  createdAt?: unknown;
  updatedAt?: unknown;
  localUpdatedAtMs?: number;
}

export interface TaskMeta {
  recordId: string;
  startDate?: string; // YYYY-MM-DD
  dueDate?: string; // YYYY-MM-DD
  recurrence?: RecurrenceRule;
  goalId?: string;
  orderIndex?: number;
  category?: 'work' | 'study' | 'fitness' | 'personal' | 'finance';
}

export type GoalCadence = 'daily' | 'weekly' | 'monthly' | 'yearly';
export type GoalStatus = 'active' | 'paused' | 'completed' | 'overdue';

export interface GoalHistoryEntry {
  id: string;
  date: string;
  delta: number;
  newValue: number;
  note: string;
}

export interface GoalItem {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  cadence: GoalCadence;
  category: 'work' | 'study' | 'fitness' | 'personal' | 'finance';
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  targetValue: number;
  currentValue: number;
  unit: string;
  status: GoalStatus;
  history: GoalHistoryEntry[];
  createdAtMs: number;
  updatedAtMs: number;
}

export type FocusCategory = 'work' | 'study' | 'fitness' | 'reading' | 'deep';

export interface FocusSession {
  id: string;
  ownerId: string;
  title: string;
  category: FocusCategory;
  plannedMinutes: number;
  actualMinutes: number;
  linkedTaskId?: string;
  linkedGoalId?: string;
  startedAtIso: string;
  endedAtIso: string;
  date: string; // YYYY-MM-DD
  completed: boolean;
  notes?: string;
}

export type ActivityKind =
  | 'task_completed'
  | 'task_created'
  | 'focus_completed'
  | 'goal_updated'
  | 'goal_completed'
  | 'schedule_added'
  | 'study_logged'
  | 'fitness_logged'
  | 'note_created';

export interface ActivityEntry {
  id: string;
  ownerId: string;
  kind: ActivityKind;
  title: string;
  detail: string;
  minutes?: number;
  timestampIso: string;
  date: string; // YYYY-MM-DD
}

export type HomeSectionId =
  | 'daily_summary'
  | 'kpi_grid'
  | 'focus_center'
  | 'calendar_widget'
  | 'analytics_widget'
  | 'goals_widget'
  | 'tasks_activities'
  | 'smart_insights'
  | 'custom_widgets'
  | 'active_modules';

export type WidgetSize = 'compact' | 'standard' | 'expanded';

export interface HomeSectionConfig {
  id: HomeSectionId;
  visible: boolean;
  size: WidgetSize;
  order: number;
}

export interface CustomHomeWidget {
  id: string;
  title: string;
  metricLabel: string;
  value: number;
  unit: string;
  target: number;
  category: 'study' | 'fitness' | 'habit' | 'custom';
}

export interface HomeLayoutPreset {
  id: string;
  name: string;
  sections: HomeSectionConfig[];
  customWidgets: CustomHomeWidget[];
  pinnedStats: string[];
  updatedAtMs: number;
}

export interface ScheduleItem {
  id: string;
  ownerId: string;
  title: string;
  category: ScheduleCategory;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  recurrence: RecurrenceRule;
  reminderMinutes: number;
  status: ScheduleStatus;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  localUpdatedAtMs?: number;
}

export interface ScheduleHistoryEntry {
  id: string;
  scheduleId: string;
  title: string;
  action: 'created' | 'updated' | 'moved' | 'completed' | 'cancelled' | 'deleted';
  timestamp: string;
  detail: string;
}

export interface NotificationItem {
  id: string;
  ownerId: string;
  sourceModule: string;
  title: string;
  body: string;
  severity: NotificationSeverity;
  channel: NotificationChannel;
  eventKey: string;
  read: boolean;
  scheduledFor: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ImportedFile {
  id: string;
  ownerId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  previewText: string;
  objectUrl?: string; // local in-memory preview only for images/PDFs
  checksum: string;
  createdAt?: unknown;
}

export interface BackupRecord {
  id: string;
  ownerId: string;
  label: string;
  includedModules: string[];
  recordCount: number;
  sizeBytes: number;
  checksum: string;
  status: 'verified' | 'failed';
  createdAt?: unknown;
  createdAtIso?: string;
}

export interface SystemConfig {
  id: string;
  ownerId: string;
  environment: SystemEnvironment;
  autoSync: boolean;
  wifiOnlySync: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
  autoBackupInterval: AutoBackupInterval;
  logRetentionDays: number;
  saveSearchHistory: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type LogLevel = 'info' | 'warn' | 'error' | 'security';

export interface SystemLogEntry {
  id: string;
  timestamp: string;
  level: LogLevel;
  system: string;
  message: string;
}

export interface ZeroAppError {
  id: string;
  timestamp: string;
  type: 'validation' | 'network' | 'permission' | 'security' | 'storage' | 'runtime';
  severity: 'low' | 'medium' | 'high' | 'critical';
  source: string;
  userMessageAr: string;
  userMessageEn: string;
  recoverable: boolean;
}

export type PermissionKey = 'notifications' | 'storage_read' | 'network_sync' | 'vault_crypto';

export type PermissionGrantStatus = 'granted' | 'denied' | 'prompt';

export interface SyncQueueItem {
  id: string;
  collection: 'modules' | 'records' | 'schedules' | 'notifications' | 'files' | 'backups' | 'config';
  docId: string;
  operation: 'upsert' | 'delete';
  timestamp: number;
  retries: number;
}

export interface SyncStatusState {
  state: 'idle' | 'syncing' | 'synced' | 'offline' | 'error' | 'conflict';
  pendingCount: number;
  lastSyncedAt: string | null;
  lastError: string | null;
}

export interface ConnectivityState {
  online: boolean;
  connectionType: 'wifi' | 'cellular' | 'unknown' | 'offline';
  effectiveType: string;
  lastCheckedAt: string;
}

export interface AppEngineState {
  phase: 'booting' | 'initializing_core' | 'ready' | 'degraded';
  initializedSystems: string[];
  failedSystems: string[];
  bootTimeMs: number;
}
