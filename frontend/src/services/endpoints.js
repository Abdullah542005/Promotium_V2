const enc = (id) => encodeURIComponent(String(id));

export const ENDPOINTS = {
  // Confirmed from sequence diagrams (Registration, CampaignCreation, FeedAndSubmission)
  AUTH_REGISTER: '/auth/register',
  USER_PROFILE: '/users/me/profile',
  FEED: '/feed',
  CAMPAIGNS: '/campaigns',
  CAMPAIGN_ACTIVATE: (id) => `/campaigns/${enc(id)}/activate`,
  CAMPAIGN_REQUESTS: (id) => `/campaigns/${enc(id)}/requests`,

  // Planned endpoints (align with backend routes as they go live)
  USER_ME: '/users/me',
  USER_PUBLIC: (handle) => `/users/${enc(handle)}`,
  USER_POSTS: (handle) => `/users/${enc(handle)}/campaigns`,
  USER_REVIEWS: (handle) => `/users/${enc(handle)}/reviews`,
  CAMPAIGN_AI_DRAFT: '/campaigns/ai-draft',
  CAMPAIGN_BY_ID: (id) => `/campaigns/${enc(id)}`,
  CAMPAIGN_CLOSE: (id) => `/campaigns/${enc(id)}/close`,
  CAMPAIGN_REQUEST_DECISION: (campaignId, requestId) =>
    `/campaigns/${enc(campaignId)}/requests/${enc(requestId)}`,
  CAMPAIGN_SUBMISSIONS: (id) => `/campaigns/${enc(id)}/submissions`,
  SUBMISSION_REVIEW: (submissionId) => `/submissions/${enc(submissionId)}/review`,
  SUBMISSION_CLAIM: (submissionId) => `/submissions/${enc(submissionId)}/claim`,
  TASKS_MINE: '/tasks/me',
  CHAT_THREADS: '/chats',
  CHAT_MESSAGES: (threadId) => `/chats/${enc(threadId)}/messages`,
  NOTIFICATIONS: '/notifications',
  NOTIFICATION_READ: (id) => `/notifications/${enc(id)}/read`,
  DISPUTES: '/disputes',
  DISPUTE_RULE: (id) => `/disputes/${enc(id)}/rule`,
};
