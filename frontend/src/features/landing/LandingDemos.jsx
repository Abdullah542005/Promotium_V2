import { useEffect, useRef, useState } from 'react';
import { motion as m, useInView, useMotionValueEvent, useReducedMotion, useScroll, useSpring } from 'motion/react';
import {
  BadgeCheck,
  BellRing,
  Camera,
  Link as LinkIcon,
  Lock,
  MessagesSquare,
  Target,
  Users,
  Wallet,
} from 'lucide-react';
import { BrandStar } from '../../components/BrandMark';
import { PLATFORMS } from '../../config/constants';
import { PlatformIcon } from '../feed/PlatformBadge';
import { BLOCKS, DRAFT_FIELDS, GAINS, MARKET, SEALED, STORY } from './landingContent';

export function Tile({ icon: Icon }) {
  return (
    <span className="ic">
      <Icon size={28} aria-hidden="true" />
    </span>
  );
}

export function Gain({ of }) {
  return (
    <span className="gain">
      <Target size={18} aria-hidden="true" />
      <span>Advertisers: {GAINS[of]}</span>
    </span>
  );
}

/* ---------- Phone mock-up ---------- */
function PhoneRow({ tone = '', icon: Icon, title, text, tag }) {
  return (
    <div className={`pc ${tone}`}>
      <i>
        <Icon size={20} aria-hidden="true" />
      </i>
      <div>
        <b>{title}</b>
        <br />
        {text}
      </div>
      {tag && <em>{tag}</em>}
    </div>
  );
}

function PhoneHead({ title }) {
  return (
    <div className="ph">
      <p>{title}</p>
      <span className="av">
        <BellRing size={18} aria-hidden="true" />
      </span>
    </div>
  );
}

function PhoneTabs() {
  return (
    <div className="ph-tabs" aria-hidden="true">
      <Target size={22} />
      <MessagesSquare size={22} />
      <Wallet size={22} />
      <Users size={22} />
    </div>
  );
}

export function HeroArt() {
  const [joined, setJoined] = useState(false);
  return (
    <div className="art">
      <m.div className="star" animate={{ rotate: 360 }} transition={{ duration: 50, repeat: Infinity, ease: 'linear' }}>
        <BrandStar size="100%" />
      </m.div>
      <m.div className="phone" initial={{ y: 60, rotate: 8 }} animate={{ y: 0, rotate: -4 }}>
        <PhoneHead title="For you" />
        <div className="hc">
          Brand campaign
          <strong>Product launch</strong>
          <div className="meter">
            <span />
          </div>
          6 of 10 slots filled
        </div>
        <PhoneRow tone="o" icon={Wallet} title="200 tokens" text="Held in escrow" tag="Secured" />
        <PhoneRow icon={Users} title="Your audience" text="Under 10k welcome" tag="Match" />
        <button type="button" className="btn" onClick={() => setJoined((prev) => !prev)}>
          {joined ? 'Request sent ✓' : 'Request to join'}
        </button>
        <p className="phone-note">
          {joined ? 'Next: the advertiser accepts you.' : 'Go on, tap it. This is a demo.'}
        </p>
        <PhoneTabs />
      </m.div>
      <m.div className="tag tag-top" animate={{ y: [0, -12, 0] }} transition={{ duration: 4, repeat: Infinity }}>
        <Lock size={20} aria-hidden="true" />
        Funds locked
      </m.div>
      <m.div className="tag tag-bottom" animate={{ y: [0, 12, 0] }} transition={{ duration: 5, repeat: Infinity }}>
        <BadgeCheck size={20} aria-hidden="true" />
        Proof approved
      </m.div>
    </div>
  );
}

export function PlatformStrip() {
  return (
    <ul className="platforms" aria-label="Supported platforms">
      {PLATFORMS.filter(({ id }) => id !== 'other').map(({ id, label }) => (
        <li key={id} title={label}>
          <PlatformIcon platform={id} size={40} />
          <span className="sr-only">{label}</span>
        </li>
      ))}
    </ul>
  );
}

/* ---------- Scroll-driven walkthrough ---------- */
export function Story() {
  const ref = useRef(null);
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const smooth = useSpring(scrollYProgress, { stiffness: 70, damping: 24 });
  useMotionValueEvent(smooth, 'change', (v) => setActive(Math.max(0, Math.min(3, Math.floor(v * 4)))));
  const scene = STORY[active];

  return (
    <div ref={ref} id="how" className="story">
      <div className="stick">
        <div>
          <h2>Scroll through a campaign</h2>
          <ol>
            {STORY.map((item, idx) => (
              <li key={item.title} className={idx === active ? 'on' : ''}>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
                <Gain of={item.title} />
              </li>
            ))}
          </ol>
        </div>
        <div className="stick-phone">
          <div className="phone">
            <m.div
              key={active}
              initial={{ y: 28, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            >
              <PhoneHead title={scene.screen} />
              {scene.rows.map((row) => (
                <PhoneRow key={row.title} {...row} />
              ))}
              <p className="phone-note">Example figures</p>
            </m.div>
            <PhoneTabs />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Smart contract ---------- */
const CUBE_FACES = [
  'rotateY(0deg)',
  'rotateY(90deg)',
  'rotateY(180deg)',
  'rotateY(-90deg)',
  'rotateX(90deg)',
  'rotateX(-90deg)',
];
const ORBIT_DOTS = [
  [-2, 45],
  [92, 45],
  [45, -4],
];

export function Chain() {
  return (
    <section id="contract" className="chain">
      <h2>Locked by a smart contract. Even we can&apos;t rewrite it.</h2>
      <div className="two">
        <div>
          {SEALED.map(([icon, title, text]) => (
            <div className="pt" key={title}>
              <Tile icon={icon} />
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
                <Gain of={title} />
              </div>
            </div>
          ))}
        </div>
        <div className="vault" aria-hidden="true">
          <div className="glow" />
          <div className="orbit">
            {ORBIT_DOTS.map(([x, y]) => (
              <i key={x} style={{ left: `${x}%`, top: `${y}%` }} />
            ))}
          </div>
          <div className="cube">
            {CUBE_FACES.map((face, idx) => (
              <div key={face} style={{ transform: `${face} translateZ(90px)` }}>
                {idx % 2 ? <LinkIcon size={80} /> : <Lock size={80} />}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="belt-clip" aria-hidden="true">
        <div className="belt">
          {[0, 1, 2, 3].flatMap((round) =>
            BLOCKS.map(([Icon, text]) => (
              <div className="bk" key={`${round}-${text}`}>
                <span>
                  <Icon size={22} />
                  {text}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}

/* ---------- Market chart ---------- */
const chartX = (idx) => 60 + idx * 130;
const chartY = (value) => 300 - value * 7.4;
const CHART_PATH = MARKET.map(([, value], idx) => `${idx ? 'L' : 'M'}${chartX(idx)} ${chartY(value)}`).join(' ');

export function MarketChart() {
  const [active, setActive] = useState(MARKET.length - 1);
  return (
    <section id="market">
      <h2>Creator promotion is growing fast. Get in while it does.</h2>
      <div className="two">
        <div className="graph">
          <b>Global influencer marketing, US$ billions (estimates)</b>
          <svg
            viewBox="0 0 640 340"
            role="img"
            aria-label={MARKET.map(([year, value]) => `${year}: ${value} billion dollars`).join(', ')}
          >
            {[0, 10, 20, 30].map((value) => (
              <g key={value}>
                <path d={`M50 ${chartY(value)}H600`} stroke="#BCACCE" opacity=".5" />
                <text x="10" y={chartY(value) + 5} fill="currentColor" fontSize="15">
                  {value}
                </text>
              </g>
            ))}
            <m.path
              d={CHART_PATH}
              fill="none"
              stroke="#F94500"
              strokeWidth="7"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              whileInView={{ pathLength: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 1.8 }}
            />
            {MARKET.map(([year, value], idx) => (
              <g key={year} className="point" onMouseEnter={() => setActive(idx)} onClick={() => setActive(idx)}>
                <circle cx={chartX(idx)} cy={chartY(value)} r="24" fill="transparent" />
                <circle
                  cx={chartX(idx)}
                  cy={chartY(value)}
                  r={active === idx ? 11 : 7}
                  fill="#F94500"
                  stroke="#FFFDB4"
                  strokeWidth="3"
                />
                <text x={chartX(idx)} y="330" textAnchor="middle" fill="currentColor" fontSize="16">
                  {year}
                </text>
                {active === idx && (
                  <text
                    x={chartX(idx)}
                    y={chartY(value) - 20}
                    textAnchor="middle"
                    fill="currentColor"
                    fontSize="20"
                    fontWeight="800"
                  >
                    ${value}B
                  </text>
                )}
              </g>
            ))}
          </svg>
        </div>
        <div className="market-notes">
          <div>
            <div className="big">87.49%</div>
            <p>of brands surveyed for the 2026 benchmark report expected their influencer budgets to rise.</p>
          </div>
          <p>
            <b>What it means for you:</b> more brands are competing for attention. Matching by region and audience size
            helps your budget reach the right people.
          </p>
          <p className="source">
            Source: Influencer Marketing Hub estimates and 2026 Benchmark Report. Figures come from different report
            editions and describe the whole industry, not Promotium results.
          </p>
        </div>
      </div>
    </section>
  );
}

/* ---------- AI assistant demo ---------- */
const STAGE_MS = [2600, 1400, 4200, 1300, 4800];
const LIVE = STAGE_MS.length - 1;
const STUDIO_NAV = [
  [MessagesSquare, 'New campaign'],
  [Camera, 'Drafts'],
  [Target, 'Live feed'],
  [Wallet, 'Escrow'],
];

export function Studio() {
  const ref = useRef(null);
  const inView = useInView(ref, { amount: 0.25 });
  const still = useReducedMotion();
  const [tick, setTick] = useState(0);
  const stage = still ? LIVE : tick;

  useEffect(() => {
    if (!inView || still) return undefined;
    const timer = setTimeout(() => setTick((tick + 1) % STAGE_MS.length), STAGE_MS[tick]);
    return () => clearTimeout(timer);
  }, [tick, inView, still]);

  return (
    <section id="ai" className="ai" ref={ref}>
      <span className="soon">Coming soon</span>
      <h2>Don&apos;t know what to promote, or when to start?</h2>
      <p className="ai-lead">
        Describe your product. Promotium AI drafts the whole promotion campaign, and once you approve, publishes it to
        the feed and locks the reward.
      </p>
      <div className="win" aria-hidden="true">
        <div className="tbar">
          <BrandStar size={16} />
          <b>Promotium AI</b>
          <span>─</span>
          <span>▢</span>
          <span>✕</span>
        </div>
        <div className="wb">
          <div className="side">
            {STUDIO_NAV.map(([Icon, text]) => (
              <p key={text}>
                <Icon size={18} />
                {text}
              </p>
            ))}
          </div>
          <div className="chat-demo">
            <div className="msg">What would you like to promote?</div>
            <div className="msg me">
              <span className="typ">We sell a reusable water bottle. Help us promote it.</span>
            </div>
            {stage > 0 && (
              <div className="msg">
                {stage === 1 ? 'Drafting your campaign…' : "Here's your campaign draft. Review and approve."}
              </div>
            )}
            {stage === LIVE && <div className="msg">Done. Your campaign is live and the reward pool is locked.</div>}
          </div>
          <div className="prev">
            <b>{stage === LIVE ? 'Live on the feed' : 'Campaign draft'}</b>
            {stage < 2 ? (
              <div className="pimg">
                <BrandStar size={60} />
              </div>
            ) : (
              <div>
                <h3>Stay cool all day</h3>
                <p>
                  Create a short video or blog post showing how you use our reusable bottle. Share your honest
                  experience.
                </p>
                <div className="f">
                  {DRAFT_FIELDS.map(([label, value, wide], idx) => (
                    <m.div
                      key={label}
                      className={wide ? 'all' : ''}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.3 }}
                    >
                      {label}
                      <b>{value}</b>
                    </m.div>
                  ))}
                  <div className="all">
                    Pool to lock
                    <b>2,000 tokens (≈ $200), platform fee 0.1% (≈ $0.20)</b>
                  </div>
                </div>
                <span className="btn ok" data-live={stage === LIVE}>
                  {stage === LIVE ? 'Published, reward locked' : 'Approve and publish'}
                  {stage === 3 && (
                    <m.i
                      className="cur"
                      initial={{ x: 90, y: 70 }}
                      animate={{ x: 0, y: 0, scale: [1, 1, 0.75, 1] }}
                      transition={{ duration: 1.1 }}
                    />
                  )}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
