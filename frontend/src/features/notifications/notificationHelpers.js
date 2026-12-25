import { ROUTES } from '../../config/constants';

export const NOTIFICATION_TABS = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: 'proof', label: 'Proofs and payouts' },
  { id: 'campaign', label: 'Campaigns' },
  { id: 'dispute', label: 'Disputes' },
  { id: 'message', label: 'Messages' },
];

function classifyCategory(rawType = '') {
  const lower = String(rawType).toLowerCase();
  if (lower.includes('dispute') || lower.includes('ruling') || lower.includes('escalat')) {
    return 'dispute';
  }
  if (lower.includes('message') || lower.includes('chat')) {
    return 'message';
  }
  if (
    lower.includes('proof') ||
    lower.includes('claim') ||
    lower.includes('payout') ||
    lower.includes('flag') ||
    lower.includes('reward') ||
    lower.includes('approv')
  ) {
    return 'proof';
  }
  return 'campaign';
}

function resolveSafeInternalRoute(raw, category) {
  const candidate = raw.targetRoute || raw.href || raw.link || raw.route || '';
  if (typeof candidate === 'string' && candidate.startsWith('/') && !candidate.startsWith('//')) {
    return candidate;
  }
  if (raw.campaignId && category === 'campaign') return `/campaigns/${raw.campaignId}`;
  if (category === 'proof') return ROUTES.TASKS;
  if (category === 'message') return ROUTES.MESSAGES;
  if (category === 'dispute') return ROUTES.TASKS;
  return ROUTES.CAMPAIGNS_MANAGE;
}

export function normalizeNotification(raw) {
  const type = String(raw.type || raw.kind || raw.event || 'campaign');
  const category = classifyCategory(type);

  return {
    id: String(raw.id || `${type}-${raw.createdAt || Math.random()}`),
    type,
    category,
    title: raw.title || raw.heading || 'Update',
    body: raw.body || raw.message || raw.description || '',
    read: Boolean(raw.read ?? raw.isRead ?? false),
    createdAt: raw.createdAt || raw.timestamp || null,
    targetRoute: resolveSafeInternalRoute(raw, category),
  };
}
