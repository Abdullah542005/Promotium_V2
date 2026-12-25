import { safeExternalUrl } from '../../utils/security';

const PROFILE_URL = {
  x: (name) => `https://x.com/${name}`,
  instagram: (name) => `https://www.instagram.com/${name}`,
  tiktok: (name) => `https://www.tiktok.com/@${name}`,
  youtube: (name) => `https://www.youtube.com/@${name}`,
  facebook: (name) => `https://www.facebook.com/${name}`,
  linkedin: (name) => `https://www.linkedin.com/in/${name}`,
};

/** Accepts "noorhandlooms.pk" as well as a full address. Returns null when it is not a web address. */
export function normalizeWebsite(value) {
  const text = String(value || '').trim();
  if (!text) return '';
  const url = safeExternalUrl(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  return url && new URL(url).hostname.includes('.') ? url : null;
}

/** Accounts on "other" platforms are saved as a full link, because there is no address to build. */
export function getSocialUrl({ platform, handle }) {
  if (platform === 'other') return normalizeWebsite(handle) || undefined;
  const name = encodeURIComponent(handle.replace(/^@/, ''));
  return PROFILE_URL[platform] ? safeExternalUrl(PROFILE_URL[platform](name)) : undefined;
}

/** Only fields that are safe to show anyone. Never the email, wallet, balance or earnings. */
export function toPublicProfile(user) {
  if (!user) return null;
  return {
    id: user.id,
    displayName: user.displayName || user.handle || 'Creator',
    handle: user.handle || '',
    avatarInitials: user.avatarInitials || '',
    avatarUrl: user.avatarUrl || '',
    verified: Boolean(user.verified),
    bio: user.bio || '',
    region: user.region || '',
    joinedAt: user.joinedAt || null,
    website: safeExternalUrl(user.website) || '',
    credibility: user.credibility || null,
    socialHandles: (user.socialHandles || [])
      .filter((account) => account.handle && getSocialUrl(account))
      .map((account) => ({ ...account, followers: Number(account.followers) || 0 })),
  };
}
