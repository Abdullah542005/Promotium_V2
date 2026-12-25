const PLATFORM_HINTS = [
  ['instagram', /insta|reel|photo|fashion|food|drink|beauty|bottle/i],
  ['tiktok', /tiktok|student|campus|trend|snack/i],
  ['youtube', /youtube|tutorial|course|review|game/i],
  ['linkedin', /linkedin|b2b|saas|hiring|software|tool/i],
  ['facebook', /facebook|community|local|event/i],
];

/** Stand-in for the AI writer while the app runs on sample data. */
export async function buildTemplateDraft(brief) {
  await new Promise((resolve) => setTimeout(resolve, 900));
  const text = brief.trim().replace(/\s+/g, ' ').replace(/[.!]+$/, '');
  const product = text
    .replace(/^(we|i)\s+(sell|make|offer|run|have|built|are launching|launched)\s+/i, '')
    .replace(/\.?\s*help (us|me).*$/i, '')
    .replace(/^(an?|the|our|my)\s+/i, '')
    .split(/[.,;]/)[0]
    .slice(0, 48)
    .trim();
  const platform = PLATFORM_HINTS.find(([, pattern]) => pattern.test(text))?.[0] || 'x';
  const format = ['instagram', 'tiktok', 'youtube'].includes(platform) ? 'short video' : 'post';

  return {
    title: `Share your honest take on our ${product}`.slice(0, 90),
    description: `Create a ${format} showing how you would use our ${product} in your day. Share your real experience.`,
    instructions: [
      `1. Publish a public ${format} that shows or explains our ${product}.`,
      '2. Say what you liked, in your own words, and mention our brand.',
      '3. Mark the post as a paid partnership and keep it live for at least 7 days.',
    ].join('\n'),
    platform,
    proofFormat: 'both',
    slots: 10,
    rewardPerParticipant: 200,
  };
}
