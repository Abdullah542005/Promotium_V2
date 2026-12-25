import { APP_CONFIG, PLATFORMS } from '../config/constants';

export function formatTokens(amount, symbol = APP_CONFIG.tokenSymbol) {
  const num = Number(amount || 0);
  if (!Number.isFinite(num)) return `0 ${symbol}`;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 4,
  }).format(num);
  return `${formatted} ${symbol}`;
}

export function getProfilePath(handle) {
  return `/u/${encodeURIComponent(String(handle || '').replace(/^@/, ''))}`;
}

export function formatCompactCount(value) {
  const num = Number(value || 0);
  if (!Number.isFinite(num)) return '0';
  return new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(num);
}

export function formatFollowerRange(min = 0, max = 10000000) {
  if (min <= 0 && max >= 10000000) return 'All creator sizes';
  if (min <= 0 && max <= 10000) return `Under ${formatCompactCount(max)}`;
  if (max >= 10000000) return `${formatCompactCount(min)}+ followers`;
  return `${formatCompactCount(min)} – ${formatCompactCount(max)}`;
}

export function maskWalletAddress(address) {
  if (!address || typeof address !== 'string' || address.length < 10) return 'Not linked';
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

export function formatRelativeTime(isoString) {
  const ts = new Date(isoString).getTime();
  if (!Number.isFinite(ts)) return '';
  const diffSec = Math.round((ts - Date.now()) / 1000);
  const absSec = Math.abs(diffSec);
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

  if (absSec < 60) return rtf.format(diffSec, 'second');
  const diffMin = Math.round(diffSec / 60);
  if (Math.abs(diffMin) < 60) return rtf.format(diffMin, 'minute');
  const diffHr = Math.round(diffMin / 60);
  if (Math.abs(diffHr) < 24) return rtf.format(diffHr, 'hour');
  const diffDay = Math.round(diffHr / 24);
  return rtf.format(diffDay, 'day');
}

export function formatDeadlineLeft(isoString) {
  const ms = new Date(isoString).getTime() - Date.now();
  if (!Number.isFinite(ms)) return '—';
  if (ms <= 0) return 'Ended';
  const hours = Math.floor(ms / (1000 * 60 * 60));
  if (hours < 24) return `${Math.max(1, hours)}h left`;
  return `${Math.floor(hours / 24)}d left`;
}

/** Pass the name an advertiser typed for "Other" platforms, such as Snapchat. */
export function getPlatformLabel(platformId, name) {
  if (platformId === 'other' && name) return name;
  return PLATFORMS.find((p) => p.id === platformId)?.label || platformId || 'Social';
}

export function getInitials(name, fallback = 'PM') {
  const clean = (name || '').replace(/^@/, '').trim();
  if (!clean) return fallback;
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return clean.slice(0, 2).toUpperCase();
}
