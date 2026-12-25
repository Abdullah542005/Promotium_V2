import { PROOF_FORMATS, REVIEW_MODES } from '../../config/constants';

export const ESTIMATED_GAS_ETH = 0.00018;
export const PLATFORM_FEE_RATE = 0.001; // 0.1%, as published on the landing page

export const INSTRUCTION_TEMPLATES = [
  {
    id: 'quote_thread',
    label: 'Quote + thread',
    text:
      '1. Quote-post our pinned announcement with your genuine take.\n' +
      '2. Tag our official handle and mention one feature you tested.\n' +
      '3. Keep the post live for at least 48 hours before submitting proof.',
  },
  {
    id: 'video_clip',
    label: 'Short video / reel',
    text:
      '1. Record a 20–45 second walkthrough highlighting the core offer.\n' +
      '2. Include the campaign hashtag in your caption.\n' +
      '3. Upload a clear screenshot showing the live post and timestamp.',
  },
  {
    id: 'community_share',
    label: 'Community share',
    text:
      '1. Share the campaign link with a short summary in your own words.\n' +
      '2. Avoid duplicate copy-paste messages across accounts.\n' +
      '3. Submit the direct public link to your published post.',
  },
];

export function computeEscrowMath(slots, rewardPerParticipant) {
  const safeSlots = Math.max(0, Math.floor(Number(slots) || 0));
  const safeReward = Math.max(0, Number(rewardPerParticipant) || 0);
  const rewardPool = Number((safeSlots * safeReward).toFixed(4));
  const feeEstimate = Number((rewardPool * PLATFORM_FEE_RATE).toFixed(4));
  const totalRequired = Number((rewardPool + feeEstimate).toFixed(4));

  return {
    slots: safeSlots,
    rewardPerParticipant: safeReward,
    rewardPool,
    feeEstimate,
    totalRequired,
    estimatedGasEth: ESTIMATED_GAS_ETH,
  };
}

/** Local time in the format <input type="datetime-local"> expects. */
export function toDeadlineInput(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:00`;
}

export function getDefaultDeadlineInput() {
  return toDeadlineInput(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));
}

export function validateStep1(draft) {
  const errors = {};
  const title = (draft.title || '').trim();
  const description = (draft.description || '').trim();
  const instructions = (draft.instructions || '').trim();

  if (title.length < 8) errors.title = 'Use a clear title of at least 8 characters.';
  else if (title.length > 90) errors.title = 'Keep the title under 90 characters.';

  if (description.length < 24) errors.description = 'Describe the offer in at least 24 characters.';
  if (instructions.length < 20) errors.instructions = 'Explain what creators need to do, in at least 20 characters.';
  if (!draft.platform) errors.platform = 'Select a target platform.';
  if (draft.platform === 'other' && !(draft.platformName || '').trim()) {
    errors.platformName = 'Enter the name of the platform.';
  }

  const validProofIds = PROOF_FORMATS.map((f) => f.id);
  if (!validProofIds.includes(draft.proofFormat)) errors.proofFormat = 'Pick a proof format.';

  if (!Object.values(REVIEW_MODES).includes(draft.reviewMode)) {
    errors.reviewMode = 'Pick a review mode.';
  }

  return errors;
}

export function validateStep2(draft) {
  const errors = {};
  const minFollowers = Number(draft.minFollowers);
  const maxFollowers = Number(draft.maxFollowers);
  const slots = Number(draft.slots);
  const reward = Number(draft.rewardPerParticipant);
  const deadlineMs = draft.deadline ? new Date(draft.deadline).getTime() : 0;

  if (!draft.region) errors.region = 'Select a target region.';

  if (!Number.isFinite(minFollowers) || minFollowers < 0) {
    errors.minFollowers = 'Enter 0 or a positive number.';
  }
  if (!Number.isFinite(maxFollowers) || maxFollowers <= minFollowers) {
    errors.maxFollowers = 'This must be higher than the minimum.';
  }

  if (!Number.isInteger(slots) || slots < 1 || slots > 500) {
    errors.slots = 'Enter a number from 1 to 500.';
  }
  if (!Number.isFinite(reward) || reward < 1) {
    errors.rewardPerParticipant = 'The reward must be at least 1 token.';
  }

  const minDeadlineMs = Date.now() + 6 * 60 * 60 * 1000;
  if (!deadlineMs || deadlineMs < minDeadlineMs) {
    errors.deadline = 'Deadline must be at least 6 hours from now.';
  }

  return errors;
}
