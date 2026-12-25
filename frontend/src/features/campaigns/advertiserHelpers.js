import {
  APPLICATION_STATUS,
  CAMPAIGN_STATUS,
} from '../../config/constants';
import { normalizeAiCheck } from '../../utils/aiCheck';
import { safeExternalUrl } from '../../utils/security';

export const WITHDRAW_GAS_ETH = 0.00011;

export const CAMPAIGN_TABS = [
  { id: 'all', label: 'All' },
  { id: CAMPAIGN_STATUS.ACTIVE, label: 'Active' },
  { id: CAMPAIGN_STATUS.DRAFT, label: 'Draft' },
  { id: CAMPAIGN_STATUS.COMPLETED, label: 'Completed' },
  { id: CAMPAIGN_STATUS.CLOSED, label: 'Closed' },
];

export const CAMPAIGN_STATUS_META = {
  [CAMPAIGN_STATUS.DRAFT]: {
    label: 'Draft',
    tone: 'neutral',
  },
  [CAMPAIGN_STATUS.ACTIVE]: {
    label: 'Active',
    tone: 'success',
  },
  [CAMPAIGN_STATUS.COMPLETED]: {
    label: 'Completed',
    tone: 'info',
  },
  [CAMPAIGN_STATUS.CLOSED]: {
    label: 'Closed',
    tone: 'warning',
  },
};

export const FLAG_REASONS = [
  'Screenshot is blurry or has no visible date',
  'A required hashtag, tag or mention is missing',
  'Post link is private, broken, or incorrect',
  'Post does not follow the instructions',
  'Proof was already used elsewhere',
];

export const ADVERTISER_DISPUTE_REASONS = [
  'Post was deleted too early',
  'Engagement looks fake',
  'Post was edited to remove a required tag',
  'Post belongs to someone else',
  'Something else',
];

export function getCampaignStatusMeta(status) {
  return (
    CAMPAIGN_STATUS_META[status] || {
      label: status || 'Unknown',
      tone: 'neutral',
    }
  );
}

export function buildUserMap(users = []) {
  const map = new Map();
  users.forEach((user) => {
    if (!user || typeof user !== 'object') return;
    if (user.id) map.set(String(user.id), user);
    if (user.handle) map.set(String(user.handle).toLowerCase(), user);
  });
  return map;
}

export function normalizeCampaign(raw, override = null) {
  const merged = override ? { ...raw, ...override } : raw;
  const rewardPerParticipant = Number(
    merged.rewardPerParticipant ?? merged.reward ?? merged.payoutPerSlot ?? 0
  );
  const maxParticipants = Number(
    merged.maxParticipants ?? merged.slots ?? 0
  );
  // Drafts have nothing locked yet, so fall back to the planned pool
  const totalBudget = Number(merged.escrow?.totalLocked || rewardPerParticipant * maxParticipants);

  const creatorObj =
    merged.creator && typeof merged.creator === 'object' ? merged.creator : null;

  return {
    id: String(merged.id),
    title: merged.title || 'Untitled campaign',
    platform: merged.platform || 'x',
    platformName: merged.platformName || '',
    status: merged.status || CAMPAIGN_STATUS.ACTIVE,
    region: merged.region || 'Global',
    reviewMode: merged.reviewMode || 'manual',
    proofFormat: merged.proofFormat || 'both',
    followerTier: merged.followerTier || 'any',
    rewardPerParticipant,
    maxParticipants,
    filledSlotsSeed: Number(
      merged.filledSlots ?? merged.acceptedCount ?? merged.slotsFilled ?? 0
    ),
    totalBudget,
    escrowClaimed: Number(merged.escrow?.claimedAmount || 0),
    escrowFrozen: Number(merged.escrow?.frozenAmount || 0),
    escrowWithdrawn: Boolean(merged.escrowWithdrawn),
    withdrawTxHash: merged.withdrawTxHash || '',
    withdrawnAmount:
      typeof merged.withdrawnAmount === 'number' ? merged.withdrawnAmount : null,
    deadline: merged.deadline || null,
    updatedAt: merged.updatedAt || merged.createdAt || null,
    creatorId: String(merged.creatorId || merged.advertiserId || creatorObj?.id || ''),
    creatorName: creatorObj?.displayName || merged.advertiserName || merged.creatorName || '',
    creatorHandle: creatorObj?.handle || merged.creatorHandle || '',
    embeddedItems: [
      ...(Array.isArray(merged.applications) ? merged.applications : []),
      ...(Array.isArray(merged.applicants) ? merged.applicants : []),
      ...(Array.isArray(merged.submissions) ? merged.submissions : []),
    ],
  };
}

/** Requests carry an `applicant` object. Submissions carry flat `participant*` fields. */
export function normalizeQueueItem(raw, override = null) {
  const merged = override ? { ...raw, ...override } : raw;
  const person = merged.applicant || merged.promoter || {};
  const proofUrl = merged.postUrl || merged.proofUrl || '';

  return {
    id: String(merged.id),
    campaignId: String(merged.campaignId || ''),
    name: person.displayName || merged.participantName || 'Creator',
    handle: person.handle || merged.participantHandle || '',
    avatarInitials: person.avatarInitials || merged.avatarInitials || '',
    avatarUrl: person.avatarUrl || '',
    region: person.region || '',
    followers: typeof person.followers === 'number' ? person.followers : null,
    credibility: person.credibility || null,
    message: merged.message || '',
    status: merged.status || APPLICATION_STATUS.PENDING,
    proofUrl: proofUrl ? safeExternalUrl(proofUrl) : '',
    proofFileName: merged.screenshotName || merged.proofFileName || '',
    proofPreviewUrl: merged.proofPreviewUrl || '',
    note: merged.notes || merged.promoterNote || '',
    aiCheck: normalizeAiCheck(merged),
    feedback: merged.feedback || '',
    disputeReason: merged.disputeReason || '',
    requestedAt: merged.requestedAt || merged.createdAt || null,
    submittedAt: merged.submittedAt || null,
  };
}

export function computeQueueCounts(items = []) {
  const counts = {
    pending: 0,
    accepted: 0,
    rejected: 0,
    submitted: 0,
    flagged: 0,
    approved: 0,
    claimed: 0,
    disputed: 0,
  };

  items.forEach((item) => {
    if (Object.prototype.hasOwnProperty.call(counts, item.status)) {
      counts[item.status] += 1;
    }
  });

  return {
    ...counts,
    applicantsTotal: counts.pending + counts.accepted + counts.rejected,
    proofsTotal:
      counts.submitted + counts.flagged + counts.approved + counts.claimed + counts.disputed,
    activeSlotsFromQueue:
      counts.accepted +
      counts.submitted +
      counts.flagged +
      counts.approved +
      counts.claimed +
      counts.disputed,
    needsAction: counts.pending + counts.submitted + counts.flagged,
  };
}

export function computeEscrowBreakdown(campaign, queueItems = []) {
  const counts = computeQueueCounts(queueItems);
  const reward = campaign.rewardPerParticipant;
  const totalPool =
    campaign.status === CAMPAIGN_STATUS.DRAFT ? 0 : Math.max(0, campaign.totalBudget);

  const filledSlots = Math.max(campaign.filledSlotsSeed, counts.activeSlotsFromQueue);
  const slotsRemaining =
    campaign.maxParticipants > 0 ? Math.max(0, campaign.maxParticipants - filledSlots) : 0;

  const claimedTokens = Math.max(campaign.escrowClaimed, counts.claimed * reward);
  const reservedTokens = Math.max(campaign.escrowFrozen, (counts.approved + counts.disputed) * reward);
  const inProgressTokens = (counts.accepted + counts.submitted + counts.flagged) * reward;

  const isSettleable =
    campaign.status === CAMPAIGN_STATUS.COMPLETED ||
    campaign.status === CAMPAIGN_STATUS.CLOSED;

  const rawLeftover = Math.max(0, totalPool - claimedTokens - reservedTokens);
  const withdrawable =
    isSettleable && !campaign.escrowWithdrawn ? rawLeftover : 0;

  return {
    totalPool,
    filledSlots,
    slotsRemaining,
    claimedTokens,
    reservedTokens,
    inProgressTokens,
    withdrawable,
    isSettleable,
    counts,
  };
}

export function canAcceptMoreSlots(campaign, queueItems = []) {
  if (campaign.status !== CAMPAIGN_STATUS.ACTIVE) return false;
  if (campaign.maxParticipants <= 0) return true;
  const { filledSlots } = computeEscrowBreakdown(campaign, queueItems);
  return filledSlots < campaign.maxParticipants;
}

