import { APPLICATION_STATUS, CAMPAIGN_STATUS } from '../../config/constants';
import { formatCompactCount, formatFollowerRange, getPlatformLabel } from '../../utils/formatters';
import { getStatusMeta } from '../tasks/taskHelpers';

/**
 * Picks the most actionable task record if multiple exist for the same campaignId.
 */
function findMatchingTask(tasks = [], campaignId) {
  const matches = tasks.filter((t) => t.campaignId === campaignId);
  if (matches.length === 0) return null;
  const active = matches.find((t) => t.status !== APPLICATION_STATUS.CLAIMED);
  return active || matches[0];
}

/**
 * Evaluates whether the current viewer can request to join a campaign.
 * Mirrors FR06 / FR07 + platform-specific follower count matching.
 */
export function evaluateCampaignEligibility(campaign, user, tasks = []) {
  if (!campaign) {
    return { state: 'closed', eligible: false, label: 'Unavailable', checks: [], reasons: ['Campaign not found.'], task: null };
  }

  const deadlinePassed = new Date(campaign.deadline).getTime() <= Date.now();
  const isOpen = campaign.status === CAMPAIGN_STATUS.ACTIVE && campaign.remainingSlots > 0 && !deadlinePassed;

  if (!user) {
    return {
      state: 'guest',
      eligible: isOpen,
      label: isOpen ? 'Open campaign' : 'Closed',
      checks: [
        { id: 'slots', label: `${campaign.remainingSlots} of ${campaign.slots} slots left`, passed: campaign.remainingSlots > 0 },
        { id: 'region', label: `Target region: ${campaign.region}`, passed: true },
        { id: 'followers', label: `${getPlatformLabel(campaign.platform, campaign.platformName)} · ${formatFollowerRange(campaign.minFollowers, campaign.maxFollowers)}`, passed: true },
      ],
      reasons: isOpen ? [] : ['This campaign is no longer accepting requests.'],
      task: null,
    };
  }

  if (campaign.creatorId === user.id) {
    return {
      state: 'own',
      eligible: false,
      label: 'Your campaign',
      checks: [],
      reasons: ['You created this campaign, so you cannot apply to it.'],
      task: null,
    };
  }

  const existingTask = findMatchingTask(tasks, campaign.id);
  if (existingTask) {
    return {
      state: 'applied',
      eligible: false,
      label: getStatusMeta(existingTask.status).label,
      tone: getStatusMeta(existingTask.status).tone,
      taskStatus: existingTask.status,
      checks: [],
      reasons: [],
      task: existingTask,
    };
  }

  const regionMatch =
    campaign.region === 'Global' ||
    !user.region ||
    user.region === 'Global' ||
    campaign.region === user.region;

  const platformHandle = (user.socialHandles || []).find((s) => s.platform === campaign.platform);
  const followers = Number(platformHandle?.followers ?? 0);
  const followerMatch = Boolean(
    platformHandle &&
      followers >= Number(campaign.minFollowers ?? 0) &&
      followers <= Number(campaign.maxFollowers ?? 10000000)
  );

  const checks = [
    {
      id: 'slots',
      label: campaign.remainingSlots > 0 ? `${campaign.remainingSlots} open slots` : 'Campaign is full',
      passed: campaign.remainingSlots > 0 && !deadlinePassed && campaign.status === CAMPAIGN_STATUS.ACTIVE,
    },
    {
      id: 'region',
      label: regionMatch
        ? `Region match (${campaign.region})`
        : `Requires ${campaign.region} (your profile: ${user.region || 'unset'})`,
      passed: regionMatch,
    },
    {
      id: 'platform',
      label: platformHandle
        ? `${getPlatformLabel(campaign.platform, campaign.platformName)} linked (${formatCompactCount(followers)} followers)`
        : `Missing ${getPlatformLabel(campaign.platform, campaign.platformName)} account in Settings`,
      passed: Boolean(platformHandle),
    },
    {
      id: 'followers',
      label: `Range: ${formatFollowerRange(campaign.minFollowers, campaign.maxFollowers)}`,
      passed: platformHandle ? followerMatch : false,
    },
  ];

  const failedChecks = checks.filter((c) => !c.passed);

  if (!isOpen) {
    return {
      state: 'closed',
      eligible: false,
      label: deadlinePassed ? 'Deadline ended' : 'Campaign full',
      checks,
      reasons: ['This campaign is no longer accepting new requests.'],
      task: null,
    };
  }

  if (failedChecks.length === 0) {
    return {
      state: 'eligible',
      eligible: true,
      label: 'Eligible',
      checks,
      reasons: [],
      task: null,
    };
  }

  return {
    state: 'ineligible',
    eligible: false,
    label: 'Not eligible',
    checks,
    reasons: failedChecks.map((c) => c.label),
    task: null,
  };
}
