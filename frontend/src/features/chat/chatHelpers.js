import { formatRelativeTime } from '../../utils/formatters';

export function normalizeMessage(raw, currentUserId = '') {
  const senderObj = raw.sender && typeof raw.sender === 'object' ? raw.sender : null;
  const senderId = String(raw.senderId || senderObj?.id || '');
  const senderRole = String(raw.senderRole || senderObj?.role || '').toLowerCase();
  const text = String(raw.body || raw.text || raw.content || raw.message || '').trim();
  const createdAt = raw.createdAt || raw.sentAt || raw.timestamp || new Date().toISOString();

  const isOwn =
    Boolean(raw.isOwn) ||
    (Boolean(currentUserId) && senderId === String(currentUserId));

  return {
    id: String(raw.id || `${raw.threadId || 'm'}-${createdAt}-${text.slice(0, 8)}`),
    threadId: String(raw.threadId || raw.conversationId || ''),
    senderId,
    senderName: raw.senderName || senderObj?.displayName || senderObj?.name || 'Member',
    senderRole,
    text,
    createdAt,
    isOwn,
    isSystem: Boolean(raw.isSystem || senderRole === 'system'),
  };
}

export function normalizeThread(raw, campaignMap, messagesByThread, currentUserId = '') {
  const id = String(raw.id || raw.threadId || '');
  const campaignId = String(raw.campaignId || raw.campaign?.id || '');
  const campaign = campaignMap.get(campaignId) || raw.campaign || null;

  const embeddedMessages = Array.isArray(raw.messages) ? raw.messages : [];
  const linkedMessages = messagesByThread[id] || [];
  const seenMsg = new Set();
  const mergedMessages = [];

  [...embeddedMessages, ...linkedMessages].forEach((m) => {
    if (!m || typeof m !== 'object') return;
    const norm = normalizeMessage({ ...m, threadId: m.threadId || id }, currentUserId);
    if (!norm.text || seenMsg.has(norm.id)) return;
    seenMsg.add(norm.id);
    mergedMessages.push(norm);
  });

  mergedMessages.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  const counterpartyObj =
    raw.counterparty && typeof raw.counterparty === 'object'
      ? raw.counterparty
      : raw.participant && typeof raw.participant === 'object'
        ? raw.participant
        : null;

  const participants = Array.isArray(raw.participants) ? raw.participants : [];
  const otherParticipant =
    counterpartyObj ||
    participants.find((p) => p && typeof p === 'object' && String(p.id) !== String(currentUserId)) ||
    null;

  const lastMsg = mergedMessages[mergedMessages.length - 1] || null;
  const lastText = lastMsg?.text || raw.lastMessage || raw.preview || 'No messages yet';
  const updatedAt = lastMsg?.createdAt || raw.updatedAt || raw.lastMessageAt || raw.createdAt || null;

  return {
    id,
    campaignId,
    campaignTitle: raw.campaignTitle || campaign?.title || 'Campaign',
    platform: raw.platform || campaign?.platform || 'x',
    counterpartyName:
      raw.counterpartyName ||
      otherParticipant?.displayName ||
      otherParticipant?.name ||
      raw.subject ||
      'Campaign member',
    counterpartyHandle: raw.counterpartyHandle || otherParticipant?.handle || '',
    counterpartyRole: String(
      raw.counterpartyRole || otherParticipant?.role || 'member'
    ).toLowerCase(),
    unreadCount: Number(raw.unreadCount ?? (raw.unread ? 1 : 0)),
    messages: mergedMessages,
    lastMessage: lastText,
    updatedAt,
    updatedLabel: updatedAt ? formatRelativeTime(updatedAt) : '',
    isDisputed: Boolean(raw.isDisputed || raw.status === 'disputed'),
  };
}

export function formatMessageTime(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
