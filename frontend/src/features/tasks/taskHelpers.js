import {
  APP_CONFIG,
  APPLICATION_STATUS,
  PROOF_FORMATS,
} from '../../config/constants';
import { normalizeAiCheck } from '../../utils/aiCheck';
import { safeExternalUrl } from '../../utils/security';

export const CLAIM_GAS_ETH = 0.00009;

const { PENDING, ACCEPTED, SUBMITTED, FLAGGED, APPROVED, CLAIMED, DISPUTED, REJECTED } = APPLICATION_STATUS;

export const TASK_TABS = [
  { id: 'all', label: 'All' },
  { id: 'action', label: 'Needs action', statuses: [APPROVED, FLAGGED, ACCEPTED] },
  { id: 'waiting', label: 'Waiting', statuses: [PENDING, SUBMITTED, DISPUTED] },
  { id: 'finished', label: 'Finished', statuses: [CLAIMED, REJECTED] },
];

export const STATUS_META = {
  [PENDING]: {
    label: 'Request sent',
    tone: 'neutral',
    summary: 'Waiting for the advertiser to accept your request.',
  },
  [ACCEPTED]: {
    label: 'Submit proof',
    tone: 'info',
    summary: 'Your slot is reserved. Publish your post, then submit proof before the deadline.',
  },
  [SUBMITTED]: {
    label: 'In review',
    tone: 'neutral',
    summary: 'Your proof is waiting for review.',
  },
  [FLAGGED]: {
    label: 'Needs a fix',
    tone: 'warning',
    summary: 'There is a problem with your proof. Fix it and resubmit, or open a dispute.',
  },
  [APPROVED]: {
    label: 'Ready to claim',
    tone: 'success',
    summary: 'Your proof was approved. The reward is ready to claim.',
  },
  [CLAIMED]: {
    label: 'Paid',
    tone: 'success',
    summary: 'The reward was sent to your wallet.',
  },
  [DISPUTED]: {
    label: 'In dispute',
    tone: 'warning',
    summary: 'Support is reviewing this task.',
  },
  [REJECTED]: {
    label: 'Declined',
    tone: 'danger',
    summary: 'The advertiser declined this request.',
  },
};

export const DISPUTE_REASONS = [
  'My post meets all the instructions',
  'The automated check misread my screenshot or link',
  'It was declined without a valid reason',
  'My post was live before the deadline',
  'Something else',
];

export function getProofFormatLabel(formatId) {
  return PROOF_FORMATS.find((f) => f.id === formatId)?.label || 'Link or screenshot';
}

export function getStatusMeta(status) {
  return STATUS_META[status] || {
    label: status || 'Unknown',
    tone: 'neutral',
    summary: '',
  };
}

/**
 * Merges a task record from staticWorkflows / API with its parent campaign metadata
 * so fields stay consistent regardless of backend naming differences.
 */
export function normalizeTask(raw, campaignMap, override = null) {
  const merged = override ? { ...raw, ...override } : raw;
  const campaign = campaignMap.get(merged.campaignId) || merged.campaign || {};

  const proofUrlRaw = merged.proofUrl || merged.submittedUrl || '';
  const safeProofUrl = proofUrlRaw ? safeExternalUrl(proofUrlRaw) : '';

  return {
    id: merged.id,
    campaignId: merged.campaignId || campaign.id || '',
    campaignTitle: merged.campaignTitle || campaign.title || 'Untitled campaign',
    advertiserName:
      merged.advertiserName ||
      merged.creatorName ||
      campaign.creator?.displayName ||
      'Advertiser',
    advertiserHandle: merged.advertiserHandle || campaign.creator?.handle || '',
    platform: merged.platform || campaign.platform || 'x',
    platformName: merged.platformName || campaign.platformName || '',
    reward: Number(
      merged.reward ??
        merged.rewardAmount ??
        merged.rewardPerParticipant ??
        campaign.rewardPerParticipant ??
        0
    ),
    proofFormat: merged.proofFormat || campaign.proofFormat || 'both',
    instructions: merged.instructions || campaign.instructions || '',
    deadline: merged.deadline || campaign.deadline || null,
    status: merged.status || APPLICATION_STATUS.PENDING,
    proofUrl: safeProofUrl,
    proofFileName: merged.proofFileName || merged.screenshotName || '',
    proofPreviewUrl: merged.proofPreviewUrl || merged.proofScreenshotUrl || '',
    promoterNote: merged.promoterNote || merged.notes || '',
    aiCheck: normalizeAiCheck(merged),
    feedback: merged.feedback || '',
    claimTxHash: merged.claimTxHash || merged.txHash || '',
    disputeReason: merged.disputeReason || '',
    submittedAt: merged.submittedAt || null,
    updatedAt: merged.updatedAt || merged.submittedAt || merged.createdAt || null,
  };
}

export function validateProofFile(file) {
  if (!file) return '';
  if (!APP_CONFIG.allowedProofMimeTypes.includes(file.type)) {
    const allowed = APP_CONFIG.allowedProofMimeTypes
      .map((t) => t.replace('image/', '').toUpperCase())
      .join(', ');
    return `Unsupported file type. Upload ${allowed}.`;
  }
  if (file.size > APP_CONFIG.maxProofFileBytes) {
    const maxMb = (APP_CONFIG.maxProofFileBytes / (1024 * 1024)).toFixed(0);
    return `File exceeds the ${maxMb} MB limit.`;
  }
  return '';
}

export function validateProofInput({ proofFormat, postUrl, file, hasExistingScreenshot }) {
  const errors = {};
  const trimmedUrl = (postUrl || '').trim();
  const needsLink = proofFormat === 'link' || proofFormat === 'both';
  const needsShot = proofFormat === 'screenshot' || proofFormat === 'both';

  if (needsLink && !trimmedUrl) {
    errors.postUrl = 'Enter the direct public link to your published post.';
  } else if (trimmedUrl && !safeExternalUrl(trimmedUrl)) {
    errors.postUrl = 'Enter a valid http:// or https:// URL.';
  }

  if (file) {
    const fileError = validateProofFile(file);
    if (fileError) errors.file = fileError;
  } else if (needsShot && !hasExistingScreenshot) {
    errors.file = 'Upload a screenshot showing your live post and timestamp.';
  }

  return errors;
}

/**
 * Deterministic client-side simulation used ONLY in static preview mode
 * so users can test both normal review and flagged-retry flows.
 */
export function runPreviewAiCheck({ postUrl, fileName }) {
  const combined = `${postUrl || ''} ${fileName || ''}`.toLowerCase();
  const triggersFlag =
    combined.includes('flag') || combined.includes('spam') || combined.includes('blur');

  if (triggersFlag) {
    return {
      status: APPLICATION_STATUS.FLAGGED,
      aiCheck: {
        verdict: 'flagged',
        confidence: 0.88,
        flags: ['The required tag or post time could not be found'],
      },
    };
  }

  return {
    status: APPLICATION_STATUS.SUBMITTED,
    aiCheck: { verdict: 'valid', confidence: 0.91, flags: [] },
  };
}
