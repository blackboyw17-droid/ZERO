import { loggingSystem } from './loggingSystem';
import { LanguageCode } from '../types/zero';

const LANG_STORAGE_KEY = 'zero_language_v1';

type TranslationDictionary = Record<string, string>;

const AR_DICT: TranslationDictionary = {
  app_title: 'ZERO',
  app_subtitle: 'مركز القيادة الشخصية الذكي',
  nav_dashboard: 'الرئيسية',
  nav_search: 'البحث',
  nav_add: 'إضافة',
  nav_tools: 'الأدوات',
  nav_account: 'حسابي',
  nav_modules: 'الأقسام',
  nav_schedule: 'الجدول',
  nav_files: 'الملفات',
  nav_systems: 'النظام',
  sign_in_google: 'تسجيل الدخول بـ Google',
  sign_out: 'تسجيل الخروج',
  local_mode: 'الوضع المحلي',
  cloud_synced: 'متزامن سحابيًا',
  sync_now: 'مزامنة الآن',
  sync_offline: 'غير متصل',
  sync_syncing: 'جارٍ المزامنة...',
  install_android: 'تثبيت كتطبيق Android',
  search_placeholder: 'ابحث في المهام، الأهداف، المواعيد، الأنشطة، والملاحظات...',
  add_record: 'إضافة سجل',
  add_schedule: 'إضافة موعد',
  today_overview: 'مركز قيادة اليوم',
  tasks_completed: 'المهام المنجزة',
  scheduled_hours: 'الساعات المجدولة',
  available_hours: 'الوقت المتاح',
  monthly_expenses: 'المصروفات المسجلة',
  active_modules: 'الأقسام النشطة',
  upcoming_schedule: 'المواعيد القادمة',
  recent_records: 'أحدث السجلات',
  conflict_detected: 'تم اكتشاف تعارض زمني مع موعد آخر',
  no_conflicts: 'لا يوجد تعارض زمني',
  save: 'حفظ',
  cancel: 'إلغاء',
  delete: 'حذف',
  edit: 'تعديل',
  confirm: 'تأكيد',
  close: 'إغلاق',
  restore_defaults: 'استعادة الافتراضي',
  create_backup: 'إنشاء نسخة احتياطية',
  restore_backup: 'استعادة نسخة',
  import_file: 'استيراد ملف (للقراءة فقط)',
  encrypt_record: 'تشفير المحتوى في الخزنة',
  encrypted_badge: 'مشفر AES-GCM',
  empty_records: 'لا توجد سجلات بعد. أضف أول مهمة أو ملاحظة أو هدف.',
  empty_schedule: 'لا توجد مواعيد في هذا التاريخ.',
  empty_files: 'لم يتم استيراد ملفات بعد. الملفات الأصلية لا يتم تعديلها أبدًا.',
  empty_notifications: 'لا توجد إشعارات جديدة.',
  notifications_title: 'الإشعارات',
  mark_all_read: 'تحديد الكل كمقروء',
  quiet_hours_active: 'أوقات الهدوء مفعّلة حاليًا',
  module_disabled_msg: 'هذا القسم معطّل حاليًا من إعدادات إدارة الأقسام.',
  all_types: 'الكل',
  type_task: 'المهام',
  type_note: 'الملاحظات',
  type_habit: 'العادات',
  type_goal: 'الأهداف',
  type_expense: 'المصروفات',
  type_income: 'الدخل',
  type_health: 'الصحة',
  type_fitness: 'اللياقة',
  type_education: 'التعليم',
  type_reading: 'القراءة',
  type_ideas: 'الأفكار',
  type_appointments: 'المواعيد',
  type_projects: 'المشاريع',
  type_skills: 'المهارات',
  type_reminders: 'التذكيرات',
  type_shopping: 'التسوق',
  type_travel: 'السفر',
  type_achievements: 'الإنجازات',
  type_follow_ups: 'المتابعات',
  type_gratitude: 'الامتنان',
  performance_details: 'تفاصيل الأداء',
  focus_time_label: 'وقت التركيز',
  activity_time_label: 'وقت النشاط',
  daily_completion_label: 'نسبة الإنجاز اليومي',
  select_category: 'اختر الفئة',
  search_categories: 'ابحث في الفئات الـ 20...',
  edit_record: 'تعديل السجل',
  status_pending: 'قيد الانتظار',
  status_in_progress: 'قيد التنفيذ',
  status_completed: 'مكتمل',
  status_archived: 'مؤرشف',
  priority_low: 'منخفضة',
  priority_medium: 'متوسطة',
  priority_high: 'عالية',
  priority_critical: 'حرجة',
  view_day: 'يومي',
  view_week: 'أسبوعي',
  view_month: 'شهري',
  view_year: 'سنوي',
  systems_hub_title: 'إعدادات النظام',
  systems_hub_subtitle: 'المظهر، الثيمات، اللغة، المزامنة، الأمان، النسخ الاحتياطي، والتحديثات.',
  tab_appearance: 'الثيمات والمظهر',
  tab_sync_conn: 'المزامنة والاتصال',
  tab_security_perm: 'الحماية والأذونات',
  tab_backup_update: 'النسخ والتحديث',
  tab_logs_config: 'السجلات والإعدادات',
  theme_mode: 'وضع المظهر',
  theme_light: 'فاتح',
  theme_dark: 'داكن',
  theme_system: 'تلقائي',
  accent_color: 'لون الواجهة الأساسي',
  font_size: 'حجم الخط',
  language_label: 'لغة التطبيق',
  check_updates: 'التحقق من التحديثات',
  export_diagnostics: 'تصدير التقرير التشخيصي',
  clear_logs: 'مسح السجلات',
  duplicate_prevented: 'تم منع حفظ سجل مكرر مطابق موجود مسبقًا.',
  validation_failed: 'يرجى التحقق من صحة الحقول المطلوبة.',
  login_welcome: 'مرحبًا بعودتك',
  login_subtitle: 'سجّل الدخول إلى حسابك في ZERO',
  login_continue_google: 'المتابعة باستخدام Google',
  login_continue_local: 'تسجيل الدخول مطلوب',
  login_wallpapers_title: 'خلفيات تسجيل الدخول (100 خلفية)',
  login_wallpapers_subtitle: 'تُعرض الخلفيات الطبيعية والتقنية والمكتبية كشرائح عشوائية تلقائية دون تبديل يدوي.',
  preview_login_screen: 'معاينة شاشة تسجيل الدخول',
  quick_add_title: 'الإضافة السريعة',
  quick_add_task: 'إضافة مهمة جديدة',
  quick_add_event: 'إضافة موعد أو وقت',
  quick_add_schedule: 'إنشاء جدول جديد',
  quick_add_goal: 'إضافة هدف جديد',
  quick_add_note: 'إضافة ملاحظة جديدة',
  quick_add_browser: 'فتح متصفح الإنترنت الداخلي',
  quick_add_layout: 'تعديل الشاشة الرئيسية',
  focus_center: 'مركز التركيز',
  goals_center: 'نظام الأهداف',
  analytics_center: 'التحليلات والإنتاجية',
  calendar_center: 'التقويم التفاعلي',
  tasks_center: 'إدارة المهام والأنشطة',
  smart_recommendations: 'التوصيات الذكية',
  customize_home: 'تخصيص الشاشة الرئيسية',
  theme_studio: 'استوديو الثيمات (1080+ ثيم)',
};

const EN_DICT: TranslationDictionary = {
  app_title: 'ZERO',
  app_subtitle: 'Personal Command Center',
  nav_dashboard: 'Home',
  nav_search: 'Search',
  nav_add: 'Add',
  nav_tools: 'Tools',
  nav_account: 'Account',
  nav_modules: 'Modules',
  nav_schedule: 'Schedule',
  nav_files: 'Files',
  nav_systems: 'Settings',
  sign_in_google: 'Sign in with Google',
  sign_out: 'Sign out',
  local_mode: 'Local Mode',
  cloud_synced: 'Cloud Synced',
  sync_now: 'Sync Now',
  sync_offline: 'Offline',
  sync_syncing: 'Syncing...',
  install_android: 'Install Android App',
  search_placeholder: 'Search tasks, goals, schedules, activities, notes...',
  add_record: 'Add Record',
  add_schedule: 'Add Event',
  today_overview: 'Daily Command Overview',
  tasks_completed: 'Tasks Completed',
  scheduled_hours: 'Scheduled Hours',
  available_hours: 'Available Time',
  monthly_expenses: 'Logged Expenses',
  active_modules: 'Active Modules',
  upcoming_schedule: 'Upcoming Schedule',
  recent_records: 'Recent Records',
  conflict_detected: 'Time conflict detected with another event',
  no_conflicts: 'No schedule conflicts',
  save: 'Save',
  cancel: 'Cancel',
  delete: 'Delete',
  edit: 'Edit',
  confirm: 'Confirm',
  close: 'Close',
  restore_defaults: 'Restore Defaults',
  create_backup: 'Create Backup',
  restore_backup: 'Restore Backup',
  import_file: 'Import File (Read-Only)',
  encrypt_record: 'Encrypt payload in vault',
  encrypted_badge: 'AES-GCM Encrypted',
  empty_records: 'No records yet. Add your first task, note, or goal.',
  empty_schedule: 'No scheduled activities on this date.',
  empty_files: 'No imported files yet. Original device files are never altered.',
  empty_notifications: 'No notifications yet.',
  notifications_title: 'Notifications',
  mark_all_read: 'Mark all read',
  quiet_hours_active: 'Quiet hours are currently active',
  module_disabled_msg: 'This module is currently disabled in Module Manager.',
  all_types: 'All',
  type_task: 'Tasks',
  type_note: 'Notes',
  type_habit: 'Habits',
  type_goal: 'Goals',
  type_expense: 'Expenses',
  type_income: 'Income',
  type_health: 'Health',
  type_fitness: 'Fitness',
  type_education: 'Education',
  type_reading: 'Reading',
  type_ideas: 'Ideas',
  type_appointments: 'Appointments',
  type_projects: 'Projects',
  type_skills: 'Skills',
  type_reminders: 'Reminders',
  type_shopping: 'Shopping',
  type_travel: 'Travel',
  type_achievements: 'Achievements',
  type_follow_ups: 'Follow-ups',
  type_gratitude: 'Gratitude',
  performance_details: 'Performance Details',
  focus_time_label: 'Focus Time',
  activity_time_label: 'Activity Time',
  daily_completion_label: 'Daily Completion',
  select_category: 'Select Category',
  search_categories: 'Search 20 categories...',
  edit_record: 'Edit Record',
  status_pending: 'Pending',
  status_in_progress: 'In Progress',
  status_completed: 'Completed',
  status_archived: 'Archived',
  priority_low: 'Low',
  priority_medium: 'Medium',
  priority_high: 'High',
  priority_critical: 'Critical',
  view_day: 'Day',
  view_week: 'Week',
  view_month: 'Month',
  view_year: 'Year',
  systems_hub_title: 'System Settings',
  systems_hub_subtitle: 'Manage themes, typography, language, sync, security, backups, and updates.',
  tab_appearance: 'Themes & Look',
  tab_sync_conn: 'Sync & Network',
  tab_security_perm: 'Security & Permissions',
  tab_backup_update: 'Backup & Updates',
  tab_logs_config: 'Logs & Config',
  theme_mode: 'Theme Mode',
  theme_light: 'Light',
  theme_dark: 'Dark',
  theme_system: 'System',
  accent_color: 'Primary Accent Color',
  font_size: 'Font Scale',
  language_label: 'App Language',
  check_updates: 'Check for Updates',
  export_diagnostics: 'Export Diagnostics',
  clear_logs: 'Clear Logs',
  duplicate_prevented: 'Duplicate record prevented — an identical entry already exists.',
  validation_failed: 'Please check the required input fields.',
  login_welcome: 'Welcome back',
  login_subtitle: 'Sign in to your ZERO account',
  login_continue_google: 'Continue with Google',
  login_continue_local: 'Sign-in Required',
  login_wallpapers_title: 'Login Wallpapers (100)',
  login_wallpapers_subtitle: 'Nature, technology, and office backdrops rotate as an automatic random slideshow (manual switching disabled).',
  preview_login_screen: 'Preview Login Screen',
  quick_add_title: 'Quick Add',
  quick_add_task: 'Add New Task',
  quick_add_event: 'Add Event or Time Block',
  quick_add_schedule: 'Create New Schedule',
  quick_add_goal: 'Add New Goal',
  quick_add_note: 'Add Quick Note',
  quick_add_browser: 'Open Internal Web Browser',
  quick_add_layout: 'Customize Home Screen',
  focus_center: 'Focus Center',
  goals_center: 'Goals System',
  analytics_center: 'Productivity Analytics',
  calendar_center: 'Interactive Calendar',
  tasks_center: 'Tasks & Activities',
  smart_recommendations: 'Smart Insights',
  customize_home: 'Customize Home',
  theme_studio: 'Theme Studio (1,080+ Themes)',
};

class LanguageSystem {
  private registry = new Map<string, TranslationDictionary>([
    [LanguageCode.AR, AR_DICT],
    [LanguageCode.EN, EN_DICT],
  ]);
  private current: LanguageCode = LanguageCode.AR;
  private listeners = new Set<() => void>();

  public init(preferred?: LanguageCode): void {
    const saved = preferred || (localStorage.getItem(LANG_STORAGE_KEY) as LanguageCode | null);
    if (saved === LanguageCode.AR || saved === LanguageCode.EN) {
      this.current = saved;
    }
    this.applyDocumentDirection();
  }

  public registerLanguage(code: string, dict: TranslationDictionary): void {
    this.registry.set(code, dict);
    loggingSystem.log('info', 'LanguageSystem', `Registered locale pack: ${code}`);
  }

  public setLanguage(code: LanguageCode): void {
    this.current = code;
    localStorage.setItem(LANG_STORAGE_KEY, code);
    this.applyDocumentDirection();
    loggingSystem.log('info', 'LanguageSystem', `Switched active language to ${code}`);
    this.notify();
  }

  public getLanguage(): LanguageCode {
    return this.current;
  }

  public isRTL(): boolean {
    return this.current === LanguageCode.AR;
  }

  public t(key: string): string {
    const activeDict = this.registry.get(this.current);
    if (activeDict && activeDict[key]) return activeDict[key];
    const fallbackDict = this.registry.get(LanguageCode.EN);
    return fallbackDict?.[key] || key;
  }

  private applyDocumentDirection(): void {
    if (typeof document === 'undefined') return;
    const html = document.documentElement;
    html.lang = this.current;
    html.dir = this.isRTL() ? 'rtl' : 'ltr';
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

export const languageSystem = new LanguageSystem();
