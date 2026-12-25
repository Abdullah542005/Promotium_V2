import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { ROUTES } from '../config/constants';
import './TipCards.css';

const TIPS = [
  {
    tone: 'indigo',
    eyebrow: 'Your first payout',
    title: 'Post\u00a0it, prove\u00a0it, pocket\u00a0it',
    text: 'Join a campaign, publish your post and send us the link. Once it is approved, the reward is yours to claim.',
    action: 'View my tasks',
    to: ROUTES.TASKS,
  },
  {
    tone: 'lavender',
    eyebrow: 'Creators under 10K',
    title: 'Small crowd? You’re invited',
    text: 'Plenty of campaigns want smaller accounts. Add yours, and “Matched to you” does the searching.',
    action: 'Add my accounts',
    to: ROUTES.SETTINGS,
  },
  {
    tone: 'orange',
    eyebrow: 'Launch in minutes',
    title: 'One brief, dozens of creators',
    text: 'Name your reward, say what to post and lock the budget. Then watch the requests roll in.',
    action: 'Create campaign',
    to: ROUTES.CAMPAIGN_NEW,
  },
  {
    tone: 'yellow',
    eyebrow: 'Proof that passes',
    title: 'Screenshot like a detective',
    text: 'Get your username, the whole post and the date in one shot. Case closed, reward on its way.',
    action: 'Submit proof',
    to: ROUTES.TASKS,
  },
];

/** Short how-to cards. They only change when the member picks a dot. */
export function TipCards() {
  const [active, setActive] = useState(0);
  const { tone, action, to } = TIPS[active];

  return (
    <section className="tips" data-tone={tone} aria-label="Tips">
      {/* Every tip shares one grid cell, so the card keeps its height */}
      <div className="tips-stack" aria-live="polite">
        {TIPS.map((tip, idx) => (
          <div key={tip.title} data-active={idx === active}>
            <p className="tips-eyebrow">{tip.eyebrow}</p>
            <h2>{tip.title}</h2>
            <p>{tip.text}</p>
          </div>
        ))}
      </div>
      <div className="tips-foot">
        <Link to={to}>
          {action}
          <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
        <div className="tips-dots">
          {TIPS.map((tip, idx) => (
            <button
              key={tip.title}
              type="button"
              aria-label={`Tip ${idx + 1} of ${TIPS.length}: ${tip.title}`}
              aria-current={idx === active}
              onClick={() => setActive(idx)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
