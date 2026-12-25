import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Check, Megaphone, MessageSquare, Scale, ShieldCheck } from 'lucide-react';
import { APP_CONFIG } from '../../config/constants';
import { EmptyState, ErrorState, ListSkeleton, PageHeader, Tabs } from '../../components';
import { notificationService } from '../../services/dataServices';
import { formatRelativeTime } from '../../utils/formatters';
import { NOTIFICATION_TABS, normalizeNotification } from './notificationHelpers';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  selectNotificationsState,
} from './notificationsSlice';
import { usePreviewLoading } from '../../utils/usePreviewLoading';
import './NotificationsPage.css';

const ICONS = { proof: ShieldCheck, dispute: Scale, message: MessageSquare, campaign: Megaphone };

export function NotificationsPage() {
  const dispatch = useDispatch();
  const { items: rawItems, status, error } = useSelector(selectNotificationsState);
  const previewLoading = usePreviewLoading();
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => {
    if (status === 'idle') dispatch(fetchNotifications());
  }, [status, dispatch]);

  const items = useMemo(
    () =>
      rawItems
        .map(normalizeNotification)
        .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()),
    [rawItems]
  );

  const inTab = (item, id) => id === 'all' || (id === 'unread' ? !item.read : item.category === id);
  const counts = Object.fromEntries(
    NOTIFICATION_TABS.map((tab) => [tab.id, items.filter((item) => inTab(item, tab.id)).length])
  );
  const visible = items.filter((item) => inTab(item, activeTab));
  const loading = previewLoading || status === 'idle' || (status === 'loading' && items.length === 0);

  // Read state updates at once. A failed request corrects itself on the next load.
  const markRead = (item) => {
    if (item.read) return;
    dispatch(markNotificationRead(item.id));
    if (!APP_CONFIG.useStaticData) notificationService.markRead?.(item.id)?.catch(() => {});
  };

  const markAllRead = () => {
    dispatch(markAllNotificationsRead());
    if (!APP_CONFIG.useStaticData) notificationService.markAllRead?.()?.catch(() => {});
  };

  return (
    <div className="page">
      <PageHeader title="Notifications">
        <button type="button" className="btn btn-secondary" disabled={!counts.unread} onClick={markAllRead}>
          Mark all as read
        </button>
      </PageHeader>

      <Tabs
        label="Filter notifications"
        tabs={NOTIFICATION_TABS}
        value={activeTab}
        counts={loading ? undefined : counts}
        onChange={setActiveTab}
      />

      {loading ? (
        <ListSkeleton label="Loading notifications" />
      ) : status === 'failed' ? (
        <ErrorState
          title="Notifications could not be loaded"
          message={error}
          onRetry={() => dispatch(fetchNotifications())}
        />
      ) : visible.length === 0 ? (
        <EmptyState title={activeTab === 'unread' ? 'You are all caught up' : 'No notifications'}>
          {activeTab === 'all' && 'Updates about your tasks, campaigns and payouts appear here.'}
        </EmptyState>
      ) : (
        <ul className="panel">
          {visible.map((item) => {
            const Icon = ICONS[item.category];
            return (
              <li key={item.id} className="notification" data-unread={!item.read}>
                <Icon size={18} aria-hidden="true" />
                <div>
                  <h2>
                    <Link to={item.targetRoute} onClick={() => markRead(item)}>
                      {!item.read && <span className="sr-only">Unread: </span>}
                      {item.title}
                    </Link>
                  </h2>
                  <p>{item.body}</p>
                </div>
                <span className="notification-time">{item.createdAt && formatRelativeTime(item.createdAt)}</span>
                {!item.read && (
                  <button
                    type="button"
                    className="icon-btn icon-btn--sm"
                    aria-label={`Mark "${item.title}" as read`}
                    title="Mark as read"
                    onClick={() => markRead(item)}
                  >
                    <Check size={16} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
