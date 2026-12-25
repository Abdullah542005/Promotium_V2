import {
  BellRing,
  Camera,
  LifeBuoy,
  Lock,
  MessagesSquare,
  ScanSearch,
  Smartphone,
  Store,
  Target,
  Ticket,
  Users,
  Wallet,
  BadgeCheck,
  Scale,
} from 'lucide-react';

/** tone: 'v' lavender, 'd' indigo, 'o' orange */
export const STORY = [
  {
    title: 'Lock the reward',
    text: 'The brand sets the rules and funds escrow before work begins.',
    screen: 'Your campaign',
    rows: [
      { tone: 'd', icon: Store, title: 'Brand launch', text: '10 promoters', tag: 'Live' },
      { tone: 'o', icon: Lock, title: '2,000 tokens', text: 'Locked in escrow' },
      { tone: 'v', icon: Target, title: 'Your region', text: 'Audience set' },
    ],
  },
  {
    title: 'Match the creators',
    text: 'Promoters who fit the region and following see it and ask to join.',
    screen: 'Applicants',
    rows: [
      { icon: Users, title: 'Creator A', text: 'Accepted' },
      { icon: Users, title: 'Creator B', text: 'Accepted' },
      { tone: 'v', icon: Users, title: 'Creator C', text: 'Waiting for you' },
    ],
  },
  {
    title: 'Check the proof',
    text: 'A link and a screenshot are screened before approval.',
    screen: 'Submission',
    rows: [
      { icon: Camera, title: 'Screenshot', text: 'Uploaded' },
      { tone: 'v', icon: ScanSearch, title: 'Screening', text: 'Link opens, proof is new' },
      { tone: 'd', icon: BadgeCheck, title: 'Approved', text: 'Ready to claim' },
    ],
  },
  {
    title: 'Get paid',
    text: 'The promoter claims the reward from escrow into their wallet.',
    screen: 'Wallet',
    rows: [
      { tone: 'o', icon: Wallet, title: '+200 tokens', text: 'Reward claimed' },
      { icon: Scale, title: 'Transaction record', text: 'Verify it yourself' },
      { tone: 'd', icon: Target, title: 'Credibility', text: 'Building up' },
    ],
  },
];

export const SEALED = [
  [Lock, 'Sealed rules', "Once a reward is locked, no one can edit the campaign's terms, including us."],
  [ScanSearch, 'Open to verify', 'Every lock and payout leaves a record on the blockchain.'],
  [Wallet, 'Released by rules', 'Approval unlocks the tokens. Disputed slots stay frozen until support rules on them.'],
];

export const BLOCKS = [
  [Lock, 'Reward locked'],
  [Users, 'Promoter joined'],
  [Camera, 'Proof submitted'],
  [BadgeCheck, 'Work approved'],
  [Wallet, 'Tokens released'],
];

export const IDEAS = [
  [Store, 'Brand awareness', 'Get your name in front of local audiences.'],
  [Smartphone, 'Product launch', 'Get many creators talking on the same day.'],
  [Ticket, 'Event buzz', "Reach the people in your event's region."],
  [Target, 'Seasonal offer', 'Put your deal in front of the right followers.'],
];

export const COMPARISON = [
  ['Message creators one by one', 'One campaign reaches eligible promoters'],
  ['Pay first and hope', 'Reward held in escrow'],
  ['Sort through screenshots by hand', 'Screening, with optional auto approval'],
  ['Deals scattered across DMs', 'Chat inside the campaign'],
  ['Arguments with no referee', 'Support reviews and rules'],
];

export const SIDES = {
  adv: {
    label: 'For advertisers',
    title: "Your budget is safe. Pay only for work that's done.",
    points: [
      ['Funds locked up front', 'Promoters know the reward is real.'],
      ['Choose who joins', 'See profile, reach and track record first.'],
      ['Review your way', 'Approve manually, or auto-approve work that passes every check.'],
      ['Never overbooked', 'Slots are reserved as you accept.'],
      ['Unused funds return', "Withdraw whatever wasn't paid out."],
    ],
    cta: 'Launch your first campaign',
    path: '/campaigns/new',
  },
  pro: {
    label: 'For promoters',
    title: 'Find campaigns that fit you. Get paid without chasing.',
    points: [
      ['A feed built around you', 'Only campaigns matching your region and audience.'],
      ['Know the deal first', 'Rules, reward and deadline are on the card.'],
      ['Fair feedback', 'See why work was flagged, fix it, resubmit.'],
      ['Your reward is waiting', "It's already in escrow. Approval means you can claim."],
      ['A reputation that grows', 'Reliable work opens more campaigns.'],
    ],
    cta: 'Start earning',
    path: '',
  },
};

export const FEATURES = [
  [Lock, 'Escrow protected', 'Rewards lock before work begins and release by rules, not promises.'],
  [ScanSearch, 'AI screening', 'Every submission is checked for spam, duplicate proof and dead links.'],
  [Target, 'Smart matching', 'Feeds are built around region and follower range.'],
  [MessagesSquare, 'Built-in chat', 'Talk with accepted promoters inside the campaign.'],
  [LifeBuoy, 'Dispute support', 'Disagree? Escalate to a support agent in one click.'],
  [BellRing, 'Instant alerts', 'Know the moment a request, approval or ruling arrives.'],
];

export const TRUST = [
  ['Escrow, not promises', "Nobody can pull the money back after work starts, and unapproved work isn't paid."],
  ["Checked before it's seen", 'Spam, reused proof and broken links are caught before review.'],
  [
    'Real people for disputes',
    'The reward freezes while an agent reviews rules, proof, AI result and chat. The decision is carried out automatically.',
  ],
  ['Transparent payouts', 'Every payout has a transaction record you can verify.'],
];

export const FAQ = [
  [
    'What does it cost?',
    'Promotium takes only a 0.1% fee on post creation. It goes to keeping the platform running.',
  ],
  ['What are rewards paid in?', 'Rewards and payments use the Promotium token, with an estimate in your own currency shown alongside.'],
  [
    'Do I need a crypto wallet to join?',
    'No. Sign up with email and Promotium creates a wallet. Nothing to install.',
  ],
  [
    'How does the reward get paid?',
    'The advertiser locks the full pool in Promotium tokens at launch. After approval, you claim your reward into your wallet.',
  ],
  [
    'What if my work is rejected unfairly?',
    'Escalate to support. The reward slot freezes while an agent reviews the rules, proof and chat, then the ruling is applied.',
  ],
  ['Can an advertiser dispute an approval?', 'Yes. Either side can ask for a review in the same way.'],
  [
    'What does AI screening check?',
    'It looks for spam, and the platform checks your link opens and your proof is new. Flagged work gets feedback and a second chance. If the AI is unavailable, review is manual.',
  ],
  [
    'Can I apply to any campaign?',
    'You see campaigns matching your region and follower range. Slots are limited and the advertiser picks.',
  ],
  ['What happens to unused rewards?', "When a campaign ends, the advertiser withdraws whatever wasn't paid out."],
];

/** What each point means for advertisers, keyed by its title. */
export const GAINS = {
  'Lock the reward': 'Creators see the money is real, so your offer is easier to say yes to.',
  'Match the creators': 'Your budget goes to people who reach your region.',
  'Check the proof': 'Less time spent sorting spam and reused screenshots.',
  'Get paid': 'Paying on approval builds trust for your next campaign.',
  'Escrow protected': 'You pay only for approved work.',
  'AI screening': 'Review less, with junk flagged before it reaches you.',
  'Smart matching': 'Reach the region and audience size you choose.',
  'Built-in chat': 'Brief creators without hunting through DMs.',
  'Dispute support': "A bad submission doesn't have to cost you.",
  'Instant alerts': 'Accept and approve sooner, so campaigns keep moving.',
  'Escrow, not promises': 'A locked reward makes your campaign credible.',
  "Checked before it's seen": 'Your time goes to real submissions.',
  'Real people for disputes': 'You have a referee if work misses the rules.',
  'Transparent payouts': 'A verifiable record of where your budget went.',
  'Sealed rules': 'Fixed terms mean clear expectations for every creator.',
  'Open to verify': 'Audit your spend whenever you like.',
  'Released by rules': 'No manual payment chasing.',
};

export const MARKET = [
  [2021, 13.9],
  [2022, 16.4],
  [2023, 21.1],
  [2024, 24],
  [2025, 32.55],
];

export const DRAFT_FIELDS = [
  ['Platform', 'Instagram'],
  ['Target region', 'Your city'],
  ['Min followers', '1,000'],
  ['Content', 'Video or blog post'],
  ['Submission', 'Post link and screenshot before the deadline', true],
  ['Reward per approved post', '200 Promotium tokens (≈ $20)'],
  ['Slots', '10 promoters'],
];
