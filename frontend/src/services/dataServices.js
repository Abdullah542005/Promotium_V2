import { CAMPAIGN_STATUS, FOLLOWER_TIERS } from '../config/constants';
import {
  STATIC_BRANDS,
  STATIC_CAMPAIGNS,
  STATIC_CAMPAIGN_REQUESTS,
  STATIC_CAMPAIGN_SUBMISSIONS,
  STATIC_CHAT_MESSAGES,
  STATIC_CHAT_THREADS,
  STATIC_CURRENT_USER,
  STATIC_DISPUTES,
  STATIC_NOTIFICATIONS,
  STATIC_REVIEWS,
  STATIC_SUPPORT_USER,
  STATIC_TASKS,
} from '../data';
import { buildTemplateDraft } from './templateDraft';
import { apiClient, ENDPOINTS, withDataSource } from './index';

const toHandleKey = (handle) => String(handle || '').replace(/^@/, '').toLowerCase();

/** Sample campaigns made by the demo member are shown as the signed-in member's own. */
function forViewer(campaign, viewer) {
  if (!campaign || !viewer?.id || campaign.creatorId !== STATIC_CURRENT_USER.id) return campaign;
  const { id, displayName, handle, avatarInitials, verified } = viewer;
  return { ...campaign, creatorId: id, creator: { id, displayName, handle, avatarInitials, verified } };
}

function filterStaticFeed(campaigns, filters = {}, currentUser = null) {
  const search = (filters.search || '').trim().toLowerCase();
  const tier = FOLLOWER_TIERS.find((t) => t.id === filters.followerTier);

  return campaigns.filter((campaign) => {
    if (campaign.status !== CAMPAIGN_STATUS.ACTIVE || campaign.remainingSlots <= 0) {
      return false;
    }
    if (filters.excludeOwn && currentUser && campaign.creatorId === currentUser.id) {
      return false;
    }
    if (filters.platform && filters.platform !== 'all' && campaign.platform !== filters.platform) {
      return false;
    }
    if (filters.region && filters.region !== 'all' && campaign.region !== filters.region) {
      return false;
    }
    if (tier && tier.id !== 'any') {
      const overlaps = campaign.maxFollowers >= tier.min && campaign.minFollowers <= tier.max;
      if (!overlaps) return false;
    }
    if (search) {
      const haystack = `${campaign.title} ${campaign.description} ${campaign.creator.displayName} ${campaign.platform} ${campaign.platformName || ''} ${campaign.region}`.toLowerCase();
      if (!haystack.includes(search)) return false;
    }
    return true;
  });
}

export const userService = {
  getMe: () =>
    withDataSource(
      () => STATIC_CURRENT_USER,
      () => apiClient.get(ENDPOINTS.USER_ME)
    ),
  registerWithPrivy: () =>
    apiClient.post(ENDPOINTS.AUTH_REGISTER, {}),
  updateProfile: (profilePayload) =>
    apiClient.put(ENDPOINTS.USER_PROFILE, profilePayload),
};

export const profileService = {
  /** Public profile by handle, or null when nobody uses it. */
  getByHandle: (handle) =>
    withDataSource(
      () => {
        const people = [
          STATIC_CURRENT_USER,
          STATIC_SUPPORT_USER,
          ...Object.values(STATIC_BRANDS),
          ...Object.entries(STATIC_CAMPAIGN_REQUESTS).flatMap(([campaignId, requests]) => {
            const platform = STATIC_CAMPAIGNS.find((campaign) => campaign.id === campaignId)?.platform;
            return requests.map(({ applicant }) => ({
              ...applicant,
              socialHandles: [{ platform, handle: `${applicant.handle}_demo`, followers: applicant.followers }],
            }));
          }),
          ...Object.values(STATIC_CAMPAIGN_SUBMISSIONS)
            .flat()
            .map((item) => ({
              id: item.participantHandle,
              displayName: item.participantName,
              handle: item.participantHandle,
              avatarInitials: item.avatarInitials,
              region: 'Pakistan',
            })),
        ];
        return people.find((person) => toHandleKey(person.handle) === toHandleKey(handle)) || null;
      },
      () =>
        apiClient.get(ENDPOINTS.USER_PUBLIC(toHandleKey(handle))).catch((err) => {
          if (err.status === 404) return null;
          throw err;
        })
    ),
  /** Campaigns this member has published, newest first. Drafts are never included. */
  getPosts: (profileId, handle, viewer) =>
    withDataSource(
      () =>
        STATIC_CAMPAIGNS.map((campaign) => (profileId === viewer?.id ? forViewer(campaign, viewer) : campaign))
          .filter((campaign) => campaign.creatorId === profileId && campaign.status !== CAMPAIGN_STATUS.DRAFT)
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
      () => apiClient.get(ENDPOINTS.USER_POSTS(toHandleKey(handle)))
    ),
};

export const reviewService = {
  listFor: (handle, isViewer) =>
    withDataSource(
      () => {
        const key = toHandleKey(isViewer ? STATIC_CURRENT_USER.handle : handle);
        return STATIC_REVIEWS.filter((review) => toHandleKey(review.subjectHandle) === key);
      },
      () => apiClient.get(ENDPOINTS.USER_REVIEWS(toHandleKey(handle)))
    ),
  create: (handle, payload) =>
    withDataSource(
      () => null,
      () => apiClient.post(ENDPOINTS.USER_REVIEWS(toHandleKey(handle)), payload)
    ),
};

export const feedService = {
  getFeed: ({ page = 1, filters = {}, currentUser = null } = {}) =>
    withDataSource(
      () => {
        const campaigns = STATIC_CAMPAIGNS.map((campaign) => forViewer(campaign, currentUser));
        const items = filterStaticFeed(campaigns, filters, currentUser);
        return {
          items,
          page,
          totalPages: 1,
          totalCount: items.length,
        };
      },
      () =>
        apiClient.get(ENDPOINTS.FEED, {
          query: {
            page,
            platform: filters.platform !== 'all' ? filters.platform : undefined,
            region: filters.region !== 'all' ? filters.region : undefined,
            tier: filters.followerTier !== 'any' ? filters.followerTier : undefined,
            q: filters.search || undefined,
          },
        })
    ),
};

export const campaignService = {
  listMine: (viewer) =>
    withDataSource(
      () => ({
        campaigns: STATIC_CAMPAIGNS.filter((c) => c.creatorId === STATIC_CURRENT_USER.id).map((c) =>
          forViewer(c, viewer)
        ),
        requestsByCampaign: STATIC_CAMPAIGN_REQUESTS,
        submissionsByCampaign: STATIC_CAMPAIGN_SUBMISSIONS,
      }),
      () => apiClient.get(ENDPOINTS.CAMPAIGNS)
    ),
  getById: (id, viewer) =>
    withDataSource(
      () => forViewer(STATIC_CAMPAIGNS.find((c) => c.id === id) || null, viewer),
      () => apiClient.get(ENDPOINTS.CAMPAIGN_BY_ID(id))
    ),
  /** Turns a product description into campaign fields. Preview mode fills a template instead. */
  draftFromBrief: (brief) =>
    withDataSource(
      () => buildTemplateDraft(brief),
      () => apiClient.post(ENDPOINTS.CAMPAIGN_AI_DRAFT, { brief })
    ),
  createDraft: (payload) => apiClient.post(ENDPOINTS.CAMPAIGNS, payload),
  activateCampaign: (id, txHash) =>
    apiClient.post(ENDPOINTS.CAMPAIGN_ACTIVATE(id), { txHash }),
  requestToJoin: (id) => apiClient.post(ENDPOINTS.CAMPAIGN_REQUESTS(id), {}),
};

export const taskService = {
  listMine: () =>
    withDataSource(
      () => STATIC_TASKS,
      () => apiClient.get(ENDPOINTS.TASKS_MINE)
    ),
};

export const chatService = {
  listThreads: () =>
    withDataSource(
      () => ({
        threads: STATIC_CHAT_THREADS,
        messagesByThread: STATIC_CHAT_MESSAGES,
      }),
      () => apiClient.get(ENDPOINTS.CHAT_THREADS)
    ),
  getMessages: (threadId) =>
    withDataSource(
      () => STATIC_CHAT_MESSAGES[threadId] || [],
      () => apiClient.get(ENDPOINTS.CHAT_MESSAGES(threadId))
    ),
};

export const notificationService = {
  list: () =>
    withDataSource(
      () => STATIC_NOTIFICATIONS,
      () => apiClient.get(ENDPOINTS.NOTIFICATIONS)
    ),
};

export const disputeService = {
  list: () =>
    withDataSource(
      () => STATIC_DISPUTES,
      () => apiClient.get(ENDPOINTS.DISPUTES)
    ),
  submitRuling: (disputeId, decision, note) =>
    apiClient.post(ENDPOINTS.DISPUTE_RULE(disputeId), { decision, note }),
};
