import { ROLES } from '../config/constants';

// All businesses and people here are invented. Handles end in _demo so the links do not lead to real accounts.
export const STATIC_CURRENT_USER = {
  id: 'usr_demo_01',
  privyUserId: 'did:privy:demo_promotium_01',
  email: 'maya.noor@example.com',
  role: ROLES.USER,
  profileCompleted: true,
  displayName: 'Maya Noor',
  handle: '@mayanoor',
  region: 'Pakistan',
  bio: 'I run Noor Handlooms in Faisalabad, and post about local food, crafts and small businesses.',
  avatarInitials: 'MN',
  walletAddress: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
  website: 'https://example.com/noor-handlooms',
  socialHandles: [
    { platform: 'x', handle: '@mayanoor_demo', followers: 4800 },
    { platform: 'instagram', handle: '@mayanoor_demo', followers: 8200 },
    { platform: 'tiktok', handle: '@mayanoor_demo', followers: 6400 },
    { platform: 'youtube', handle: '@mayanoor_demo', followers: 1950 },
    { platform: 'linkedin', handle: 'mayanoor_demo', followers: 1200 },
    { platform: 'other', handle: 'https://example.com/mayanoor-snapchat', followers: 2100 },
  ],
  credibility: {
    completedTasks: 24,
    approvalRate: 92,
    upheldDisputes: 0,
    totalEarned: 4850,
  },
  assets: [
    { symbol: 'PROMO', name: 'Promotium Token', balance: 4205 },
    { symbol: 'ETH', name: 'Base Sepolia ETH', balance: 0.042 },
  ],
  joinedAt: '2026-09-14T10:20:00.000Z',
};

const brand = (id, displayName, handle, avatarInitials, bio, accounts, joinedAt, verified = true) => {
  const name = handle.replace('@', '');
  return {
    id,
    displayName,
    handle,
    avatarInitials,
    bio,
    verified,
    region: 'Pakistan',
    joinedAt,
    website: `https://example.com/${name}`,
    socialHandles: Object.entries(accounts).map(([platform, followers]) => ({
      platform,
      handle: `@${name}_demo`,
      followers,
    })),
  };
};

export const STATIC_BRANDS = {
  hunza: brand(
    'usr_brand_01',
    'Hunza Harvest',
    '@hunzaharvest',
    'HH',
    'Dried apricots, walnuts and honey from family orchards in Hunza, delivered across Pakistan.',
    { x: 6100, instagram: 18400, facebook: 9700 },
    '2026-05-03T09:00:00.000Z'
  ),
  kolachi: brand(
    'usr_brand_02',
    'Kolachi Kicks',
    '@kolachikicks',
    'KK',
    'Sneakers designed and stitched in Karachi.',
    { instagram: 32600, tiktok: 21300, youtube: 4100 },
    '2026-04-18T09:00:00.000Z'
  ),
  chai: brand(
    'usr_brand_03',
    'Chai Dera',
    '@chaidera',
    'CD',
    'Karak chai and parathas, open late in Lahore.',
    { tiktok: 12800, instagram: 15200 },
    '2026-07-22T09:00:00.000Z',
    false
  ),
  hunar: brand(
    'usr_brand_04',
    'Hunar Academy',
    '@hunaracademy',
    'HA',
    'Short freelancing and design courses in Urdu, taught from Islamabad.',
    { youtube: 27500, linkedin: 8300, facebook: 14100 },
    '2026-03-11T09:00:00.000Z'
  ),
  sialkot: brand(
    'usr_brand_05',
    'Sialkot Ball House',
    '@sialkotball',
    'SB',
    'Hand-stitched footballs for clubs, schools and street games.',
    { facebook: 11900, instagram: 7600 },
    '2026-06-09T09:00:00.000Z'
  ),
  peshawar: brand(
    'usr_brand_06',
    'Khyber Chappal',
    '@khyberchappal',
    'KC',
    'Handmade Peshawari chappals from a third-generation workshop.',
    { instagram: 9400, tiktok: 5200 },
    '2026-08-15T09:00:00.000Z',
    false
  ),
};

export const STATIC_SUPPORT_USER = {
  id: 'usr_support_01',
  privyUserId: 'did:privy:support_promotium_01',
  email: 'support@promotium.example.com',
  role: ROLES.SUPPORT,
  profileCompleted: true,
  displayName: 'Abdullah',
  handle: '@abd45',
  region: 'Global',
  bio: 'Customer Support dispute specialist.',
  avatarInitials: 'ZS',
  walletAddress: '0xA1b2C3d4E5f60718293a4B5c6D7e8F9012345678',
  socialHandles: [],
  credibility: null,
  assets: [],
  joinedAt: '2026-08-01T08:00:00.000Z',
};

export const STATIC_BANNERS = [
  {
    id: 'bnr_01',
    eyebrow: 'Escrow protected',
    title: 'Rewards lock before you post',
    copy: 'Every active campaign holds its full reward pool on Base L2 until verification settles.',
    ctaLabel: 'Explore feed',
    ctaTo: '/',
    tone: 'yellow',
  },
  {
    id: 'bnr_02',
    eyebrow: 'Creators under 10k',
    title: 'Built for emerging voices',
    copy: 'Filter campaigns by region, social channel, and follower tier—no agency gatekeeping.',
    ctaLabel: 'View tasks',
    ctaTo: '/tasks',
    tone: 'lavender',
  },
  {
    id: 'bnr_03',
    eyebrow: 'Launch in minutes',
    title: 'One brief, dozens of creators',
    copy: 'Set a fixed reward, enable optional auto-approval, and let AI screen spam proofs.',
    ctaLabel: 'Create campaign',
    ctaTo: '/campaigns/new',
    tone: 'orange',
  },
];
