import { useId } from 'react';
import { getPlatformLabel } from '../../utils/formatters';

const PATHS = {
  x: 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z',
  tiktok:
    'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z',
  youtube:
    'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',
  facebook:
    'M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z',
  linkedin:
    'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',
};

const TILE_COLOR = {
  x: '#0f0f12',
  tiktok: '#0f0f12',
  youtube: '#ff0033',
  facebook: '#0866ff',
  linkedin: '#0a66c2',
};

function Glyph({ platform, gradientId }) {
  if (platform === 'instagram') {
    return (
      <>
        <defs>
          <radialGradient id={gradientId} cx="0.28" cy="1.05" r="1.25">
            <stop offset="0" stopColor="#ffd35a" />
            <stop offset="0.28" stopColor="#fd7a32" />
            <stop offset="0.55" stopColor="#e0306c" />
            <stop offset="0.8" stopColor="#a236c4" />
            <stop offset="1" stopColor="#5a55e0" />
          </radialGradient>
        </defs>
        <rect width="40" height="40" rx="11" fill={`url(#${gradientId})`} />
        <g fill="none" stroke="#fff" strokeWidth="2.6">
          <rect x="9.5" y="9.5" width="21" height="21" rx="6.4" />
          <circle cx="20" cy="20" r="5" />
        </g>
        <circle cx="26.2" cy="13.8" r="1.5" fill="#fff" />
      </>
    );
  }

  if (platform === 'other') {
    return (
      <>
        <rect width="40" height="40" rx="11" fill="#6d56a6" />
        <g fill="#fff">
          <circle cx="11.5" cy="20" r="3.1" />
          <circle cx="20" cy="20" r="3.1" />
          <circle cx="28.5" cy="20" r="3.1" />
        </g>
      </>
    );
  }

  const path = PATHS[platform];
  return (
    <>
      <rect width="40" height="40" rx="11" fill={TILE_COLOR[platform]} />
      <g transform="translate(9.2 9.2) scale(0.9)">
        {platform === 'tiktok' && (
          <>
            <path d={path} fill="#25f4ee" transform="translate(-1.3 -1)" />
            <path d={path} fill="#fe2c55" transform="translate(1.3 1)" />
          </>
        )}
        <path d={path} fill="#fff" />
      </g>
    </>
  );
}

/** Full-colour platform tile. Decorative: always pair it with a label. */
export function PlatformIcon({ platform, size = 18 }) {
  const gradientId = useId();
  if (!['instagram', 'other'].includes(platform) && !PATHS[platform]) return null;
  return (
    <svg className="platform-icon" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <Glyph platform={platform} gradientId={gradientId} />
    </svg>
  );
}

export function PlatformBadge({ platform, name }) {
  return (
    <span className="platform">
      <PlatformIcon platform={platform} size={18} />
      {getPlatformLabel(platform, name)}
    </span>
  );
}
