import React from 'react';
import { Bell, CheckCheck, Moon, X } from 'lucide-react';
import { notificationSystem } from '../core/notificationSystem';
import { permissionManager } from '../core/permissionManager';
import { languageSystem } from '../core/languageSystem';
import { NotificationSeverity, type NotificationItem } from '../types/zero';

interface NotificationDrawerProps {
  open: boolean;
  onClose: () => void;
  notifications: NotificationItem[];
  onSyncNotification?: (id: string) => void;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  open,
  onClose,
  notifications,
  onSyncNotification,
}) => {
  const isAr = languageSystem.isRTL();
  const quietNow = notificationSystem.isQuietHoursNow();
  const enabledTypes = notificationSystem.getEnabledTypes();
  const permStatus = permissionManager.getStatus('notifications');

  if (!open) return null;

  const handleMarkRead = (id: string) => {
    notificationSystem.markRead(id);
    onSyncNotification?.(id);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex justify-end" onClick={onClose}>
      <div
        className="w-full max-w-md h-full bg-white dark:bg-slate-900 border-s border-slate-200 dark:border-slate-800 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-slate-700 dark:text-slate-300" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {languageSystem.t('notifications_title')}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => notificationSystem.markAllRead()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              {languageSystem.t('mark_all_read')}
            </button>
            <button
              onClick={onClose}
              aria-label={languageSystem.t('close')}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 space-y-2.5 bg-slate-50 dark:bg-slate-950/40">
          {quietNow && (
            <div className="flex items-center gap-2 text-xs text-amber-700 dark:text-amber-400">
              <Moon className="w-3.5 h-3.5" />
              <span>{languageSystem.t('quiet_hours_active')}</span>
            </div>
          )}
          {permStatus !== 'granted' && (
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="text-slate-600 dark:text-slate-400">
                {isAr
                  ? 'فعّل إشعارات الجهاز لتنبيهك في وقت الموعد.'
                  : 'Enable OS notifications for timely event alerts.'}
              </span>
              <button
                onClick={() => void permissionManager.requestPermission('notifications')}
                className="px-3 py-1.5 rounded-lg font-medium text-white shrink-0"
                style={{ backgroundColor: 'var(--zero-accent)' }}
              >
                {isAr ? 'تفعيل' : 'Enable'}
              </button>
            </div>
          )}
          <div className="flex flex-wrap gap-1.5">
            {Object.values(NotificationSeverity).map((sev) => (
              <button
                key={sev}
                onClick={() => notificationSystem.setTypeEnabled(sev, !enabledTypes[sev])}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                  enabledTypes[sev]
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'bg-slate-200/70 dark:bg-slate-800 text-slate-500 line-through'
                }`}
              >
                {sev}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {notifications.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
              {languageSystem.t('empty_notifications')}
            </div>
          ) : (
            notifications.map((n) => (
              <button
                key={n.id}
                onClick={() => handleMarkRead(n.id)}
                className={`w-full text-start p-4 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50 ${
                  !n.read ? 'bg-blue-50/40 dark:bg-blue-950/20' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
                  <span>
                    {n.sourceModule} · {n.severity} · {n.channel}
                  </span>
                  <span className="font-mono-tabular">
                    {n.scheduledFor.slice(11, 16) || n.scheduledFor.slice(0, 10)}
                  </span>
                </div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{n.title}</p>
                {n.body && <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{n.body}</p>}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
