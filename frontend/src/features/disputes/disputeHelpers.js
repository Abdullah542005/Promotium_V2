import { DISPUTE_STATUS } from '../../config/constants';
import { normalizeAiCheck } from '../../utils/aiCheck';
import { safeExternalUrl } from '../../utils/security';

export const DISPUTE_TABS = [
  { id: 'all', label: 'All' },
  { id: DISPUTE_STATUS.OPEN, label: 'Open' },
  { id: DISPUTE_STATUS.FAVOR_PARTICIPANT, label: 'Paid to creator' },
  { id: DISPUTE_STATUS.FAVOR_ADVERTISER, label: 'Returned to advertiser' },
];

export const DISPUTE_STATUS_META = {
  [DISPUTE_STATUS.OPEN]: { label: 'Open', tone: 'warning' },
  [DISPUTE_STATUS.FAVOR_PARTICIPANT]: { label: 'Paid to creator', tone: 'success' },
  [DISPUTE_STATUS.FAVOR_ADVERTISER]: { label: 'Returned to advertiser', tone: 'info' },
};

export function getDisputeMeta(status) {
  return DISPUTE_STATUS_META[status] || { label: status || 'Open', tone: 'neutral' };
}

/** Disputes identify both sides by handle. Names come from the campaign when it is loaded. */
export function normalizeDispute(raw, campaignMap, override = null) {
  const merged = override ? { ...raw, ...override } : raw;
  const campaignId = String(merged.campaignId || '');
  const campaign = campaignMap.get(campaignId) || {};

  return {
    id: String(merged.id),
    campaignId,
    campaignTitle: merged.campaignTitle || campaign.title || 'Campaign',
    platform: merged.platform || campaign.platform || '',
    instructions: merged.campaignInstructions || campaign.instructions || '',
    amount: Number(merged.lockedReward ?? campaign.rewardPerParticipant ?? 0),
    status: merged.status || DISPUTE_STATUS.OPEN,
    reason: merged.reason || '',
    participant: merged.participantHandle || 'Creator',
    advertiser: merged.advertiserHandle || campaign.creator?.handle || 'Advertiser',
    proofUrl: merged.proofUrl ? safeExternalUrl(merged.proofUrl) : '',
    proofFileName: merged.screenshotName || '',
    proofPreviewUrl: merged.proofPreviewUrl || '',
    aiCheck: normalizeAiCheck(merged),
    chat: Array.isArray(merged.chatSnapshot) ? merged.chatSnapshot : [],
    resolutionNote: merged.resolutionNote || '',
    settlementTxHash: merged.settlementTxHash || '',
    openedAt: merged.openedAt || merged.createdAt || null,
    resolvedAt: merged.resolvedAt || null,
  };
}
