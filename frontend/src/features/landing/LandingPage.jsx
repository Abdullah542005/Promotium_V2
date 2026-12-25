import { useEffect, useState } from 'react';
import Lenis from 'lenis';
import { AnimatePresence, MotionConfig, motion as m, useScroll } from 'motion/react';
import { BadgeCheck, Frown, Hourglass, Scale } from 'lucide-react';
import { BrandMark } from '../../components/BrandMark';
import { APP_BASE, APP_CONFIG } from '../../config/constants';
import { useCurrency } from '../../utils/currency';
import { Chain, Gain, HeroArt, MarketChart, PlatformStrip, Story, Studio, Tile } from './LandingDemos';
import { COMPARISON, FAQ, FEATURES, IDEAS, SIDES, TRUST } from './landingContent';
import './LandingPage.css';

const PROBLEMS = [
  [Frown, 'Advertisers pay first and hope the work gets done.'],
  [Hourglass, 'Promoters do the work and chase the payment.'],
  [Scale, 'Something goes wrong and nobody can prove who was right.'],
];

const NAV = [
  ['#how', 'How it works'],
  ['#sides', "Who it's for"],
  ['#ai', 'AI assistant'],
  ['#trust', 'Trust and safety'],
  ['#faq', 'FAQ'],
];

/** Smooth wheel scrolling and in-page links. Off when the device asks for less motion. */
function useSmoothScroll() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const lenis = new Lenis({ lerp: 0.085, autoRaf: true, anchors: { offset: -60, duration: 1.3 } });
    return () => lenis.destroy();
  }, []);
}

function Sides({ side, onSide }) {
  const { title, points, cta, path } = SIDES[side];
  const [promoters, setPromoters] = useState(10);
  const [reward, setReward] = useState(20); // in dollars
  const isAdvertiser = side === 'adv';
  const total = isAdvertiser ? promoters * reward : reward;
  const { format } = useCurrency();
  const toTokens = (usd) => (usd * APP_CONFIG.tokensPerUsd).toLocaleString();

  return (
    <section id="sides">
      <div className="steps">
        {Object.entries(SIDES).map(([key, { label }]) => (
          <button
            key={key}
            type="button"
            className={`chip ${side === key ? 'on' : ''}`}
            aria-pressed={side === key}
            onClick={() => onSide(key)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="two">
        <m.div key={side} initial={{ opacity: 0, x: isAdvertiser ? -30 : 30 }} animate={{ opacity: 1, x: 0 }}>
          <h2>{title}</h2>
          {points.map(([name, text]) => (
            <p key={name} className="point-line">
              <BadgeCheck size={20} aria-hidden="true" /> <b>{name}.</b> {text}
            </p>
          ))}
        </m.div>
        <div className="box">
          <h3>{isAdvertiser ? 'Size your campaign' : 'Picture a full campaign'}</h3>
          <label>
            Promoters: <b>{promoters}</b>
            <input type="range" min="1" max="100" value={promoters} onChange={(e) => setPromoters(+e.target.value)} />
          </label>
          <label>
            Reward each:{' '}
            <b>
              {toTokens(reward)} tokens ({format(reward * APP_CONFIG.tokensPerUsd)})
            </b>
            <input
              type="range"
              min="5"
              max="200"
              step="5"
              value={reward}
              onChange={(e) => setReward(+e.target.value)}
            />
          </label>
          <p>{isAdvertiser ? 'Reward pool to lock in escrow' : 'Your reward when your work is approved'}</p>
          <div className="big">{toTokens(total)}</div>
          <p>Promotium tokens {format(total * APP_CONFIG.tokensPerUsd)}</p>
          {isAdvertiser && <p>Platform fee (0.1%): {format(total * 0.001 * APP_CONFIG.tokensPerUsd)}</p>}
          <p className="fine">Example rate: {APP_CONFIG.tokensPerUsd} tokens = $1. Not an earnings promise.</p>
          <a className="btn" href={`${APP_BASE}${path}` || '/'}>
            {cta}
          </a>
        </div>
      </div>
    </section>
  );
}

function Questions() {
  const [open, setOpen] = useState(0);
  return (
    <section id="faq" className="faq">
      <h2>Questions, answered</h2>
      {FAQ.map(([question, answer], idx) => (
        <div key={question}>
          <button type="button" aria-expanded={open === idx} onClick={() => setOpen(open === idx ? -1 : idx)}>
            {open === idx ? '−' : '+'} {question}
          </button>
          <AnimatePresence>
            {open === idx && (
              <m.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="answer">
                <p>{answer}</p>
              </m.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </section>
  );
}

export default function LandingPage() {
  const [side, setSide] = useState('adv');
  const { scrollYProgress } = useScroll();
  useSmoothScroll();

  const pick = (next) => {
    setSide(next);
    document.getElementById('sides').scrollIntoView();
  };

  const actions = (
    <div className="actions">
      <button type="button" className="btn" onClick={() => pick('adv')}>
        Launch a campaign
      </button>
      <button type="button" className="btn alt" onClick={() => pick('pro')}>
        Start earning
      </button>
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="landing">
        <nav aria-label="Main">
          <m.div className="bar" style={{ scaleX: scrollYProgress }} />
          <a href="/" className="nav-brand" aria-label="Promotium home">
            <BrandMark />
          </a>
          {NAV.map(([href, label]) => (
            <a key={href} href={href} className="nav-link">
              {label}
            </a>
          ))}
          <a className="btn" href={APP_BASE || '/'}>
            Go to app
          </a>
        </nav>

        <main>
          <section className="hero two">
            <div>
              <m.h1 initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
                Promote anything. Get paid for real.
              </m.h1>
              <p>
                Brands and creators, without the awkward parts. The reward is locked before the campaign starts, every
                submission is checked, and payouts land in your wallet.
              </p>
              {actions}
              <p className="hero-note">Just your email. Your wallet is created for you.</p>
              <PlatformStrip />
            </div>
            <HeroArt />
          </section>

          <div className="tape" aria-hidden="true">
            <m.div animate={{ x: ['0%', '-50%'] }} transition={{ duration: 25, repeat: Infinity, ease: 'linear' }}>
              {'Post it. Prove it. Get paid. ✳ Lock it. Launch it. ✳ '.repeat(8)}
            </m.div>
          </div>

          <Story />
          <Chain />

          <section className="sand">
            <h2>Still running promos on trust and screenshots?</h2>
            <div className="grid">
              {PROBLEMS.map(([icon, text]) => (
                <div key={text} className="box">
                  <Tile icon={icon} />
                  <p>{text}</p>
                </div>
              ))}
            </div>
            <h3 className="closing">Promotium swaps guesswork for rules both sides can see.</h3>
          </section>

          <MarketChart />
          <Sides side={side} onSide={setSide} />
          <Studio />

          <section>
            <h2>Under 10,000 followers? You&apos;re who we built this for.</h2>
            <p className="lead">
              No agent, no huge audience, no cold pitching. Your local reach has value, and your feed brings the
              campaigns to you.
            </p>
            <button type="button" className="btn" onClick={() => pick('pro')}>
              Start earning
            </button>
          </section>

          <section className="sand">
            <h2>Ideas for your first campaign</h2>
            <div className="grid">
              {IDEAS.map(([icon, title, text]) => (
                <div key={title} className="box">
                  <Tile icon={icon} />
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2>Stop chasing. Start launching.</h2>
            <table>
              <thead>
                <tr>
                  <th>The usual way</th>
                  <th>With Promotium</th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON.map(([before, after]) => (
                  <tr key={before}>
                    <td className="before">{before}</td>
                    <td>
                      <BadgeCheck size={20} aria-hidden="true" /> <b>{after}</b>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="fee">
            <div className="two">
              <div>
                <h2>One small fee: 0.1%</h2>
                <p>We only take 0.1% when a post is created, and it goes to keeping the platform sustainable.</p>
              </div>
              <div className="big">$1,000 campaign = $1 fee</div>
            </div>
          </section>

          <section>
            <h2>Everything a campaign needs, in one place</h2>
            <div className="bento">
              {FEATURES.map(([icon, title, text]) => (
                <div key={title}>
                  <Tile icon={icon} />
                  <h3>{title}</h3>
                  <p>{text}</p>
                  <Gain of={title} />
                </div>
              ))}
            </div>
          </section>

          <section id="trust" className="sand">
            <h2>Fair for both sides, by design</h2>
            <div className="grid">
              {TRUST.map(([title, text]) => (
                <div key={title} className="box">
                  <h3>{title}</h3>
                  <p>{text}</p>
                  <Gain of={title} />
                </div>
              ))}
            </div>
          </section>

          <Questions />

          <section className="hero final">
            <h2>Ready to see what fair promotion feels like?</h2>
            <p>Join Promotium today. Launch a campaign or start earning in minutes.</p>
            {actions}
          </section>
        </main>

        <footer>
          <b>Promotium: fair promotion, powered by escrow.</b>
        </footer>
      </div>
    </MotionConfig>
  );
}
