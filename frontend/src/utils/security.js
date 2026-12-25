import DOMPurify from 'dompurify';
import { APP_CONFIG, ROUTES } from '../config/constants';

// eslint-disable-next-line no-control-regex -- matching control characters is the point
const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
// Strips Unicode bidi overrides that can spoof URLs, amounts, or wallet addresses
const BIDI_CHARS_RE = /[\u202A-\u202E\u2066-\u2069]/g;
const EVM_ADDRESS_RE = /^0x[a-fA-F0-9]{40}$/;
const TX_HASH_RE = /^0x[a-fA-F0-9]{64}$/;
const EXTENSION_BY_MIME = {
  'image/png': ['.png'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/webp': ['.webp'],
};

export function sanitizeText(value, maxLength = 2000) {
  if (typeof value !== 'string') return '';
  return value
    .replace(CONTROL_CHARS_RE, '')
    .replace(BIDI_CHARS_RE, '')
    .trim()
    .slice(0, maxLength);
}

export function sanitizeHtml(dirtyHtml) {
  if (typeof dirtyHtml !== 'string') return '';
  return DOMPurify.sanitize(dirtyHtml, {
    USE_PROFILES: { html: true },
    ALLOWED_TAGS: ['b', 'strong', 'i', 'em', 'p', 'br', 'ul', 'ol', 'li'],
    ALLOWED_ATTR: [],
  });
}

export function safeExternalUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return null;
  const cleaned = rawUrl.replace(CONTROL_CHARS_RE, '').replace(BIDI_CHARS_RE, '').trim();
  if (!cleaned) return null;

  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (parsed.username || parsed.password) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function isValidEvmAddress(address) {
  return typeof address === 'string' && EVM_ADDRESS_RE.test(address.trim());
}

export function isValidTxHash(hash) {
  return typeof hash === 'string' && TX_HASH_RE.test(hash.trim());
}

export function validateProofImage(file) {
  if (!file) return { valid: false, error: 'Please select an image file.' };
  if (!APP_CONFIG.allowedProofMimeTypes.includes(file.type)) {
    return { valid: false, error: 'Only PNG, JPEG, and WebP screenshots are allowed.' };
  }
  if (file.size <= 0 || file.size > APP_CONFIG.maxProofFileBytes) {
    const mb = (APP_CONFIG.maxProofFileBytes / (1024 * 1024)).toFixed(0);
    return { valid: false, error: `File must be between 1 byte and ${mb} MB.` };
  }
  const lowerName = (file.name || '').toLowerCase();
  const validExts = EXTENSION_BY_MIME[file.type] || [];
  if (!validExts.some((ext) => lowerName.endsWith(ext))) {
    return { valid: false, error: 'File extension does not match its image type.' };
  }
  return { valid: true, error: null };
}

export function validateCampaignDraft(draft) {
  const errors = {};
  const title = sanitizeText(draft.title, 100);
  const description = sanitizeText(draft.description, 600);
  const instructions = sanitizeText(draft.instructions, 2000);
  const slots = Number(draft.slots);
  const reward = Number(draft.rewardPerParticipant);
  const minFollowers = Number(draft.minFollowers ?? 0);
  const maxFollowers = Number(draft.maxFollowers ?? 10000000);
  const deadlineMs = draft.deadline ? new Date(draft.deadline).getTime() : NaN;

  if (title.length < 4) errors.title = 'Title must be at least 4 characters.';
  if (description.length < 10) errors.description = 'Add a short summary (10+ characters).';
  if (instructions.length < 15) errors.instructions = 'Provide clear task instructions (15+ characters).';
  if (!draft.platform) errors.platform = 'Select a target platform.';
  if (!draft.region) errors.region = 'Select a target region.';
  if (!Number.isInteger(slots) || slots < 1 || slots > 10000) {
    errors.slots = 'Participant limit must be a whole number between 1 and 10,000.';
  }
  if (!Number.isFinite(reward) || reward <= 0 || reward > 1000000) {
    errors.rewardPerParticipant = 'Reward must be a positive number.';
  }
  if (!Number.isFinite(minFollowers) || minFollowers < 0) {
    errors.minFollowers = 'Minimum followers cannot be negative.';
  }
  if (!Number.isFinite(maxFollowers) || maxFollowers < minFollowers) {
    errors.maxFollowers = 'Max followers must be at least the minimum.';
  }
  if (!Number.isFinite(deadlineMs) || deadlineMs <= Date.now() + 60 * 60 * 1000) {
    errors.deadline = 'Deadline must be at least 1 hour from now.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function createInFlightGuard() {
  const active = new Set();
  return async function runOnce(key, fn) {
    if (active.has(key)) return { skipped: true };
    active.add(key);
    try {
      const value = await fn();
      return { skipped: false, value };
    } finally {
      active.delete(key);
    }
  };
}

export function getSafeErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;
  if (typeof error === 'string') return sanitizeText(error, 200) || fallback;
  if (typeof error.userMessage === 'string') return sanitizeText(error.userMessage, 200);
  if (typeof error.message === 'string' && !/stack|syntax|undefined|null/i.test(error.message)) {
    return sanitizeText(error.message, 200);
  }
  return fallback;
}

/** Only same-site paths may be used as a redirect target. */
export function safeInternalPath(path, fallback = ROUTES.HOME) {
  if (typeof path !== 'string') return fallback;
  if (!path.startsWith('/') || path.startsWith('//')) return fallback;
  return path;
}
