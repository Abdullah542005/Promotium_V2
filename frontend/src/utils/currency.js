import { useCallback, useSyncExternalStore } from 'react';
import { APP_CONFIG } from '../config/constants';

const CHOICE_KEY = 'promotium.currency';
const RATES_KEY = 'promotium.rates';
const RATES_URL = 'https://open.er-api.com/v6/latest/USD'; // Free, no key, updated daily. Asks for a visible credit.
const DAY_MS = 24 * 60 * 60 * 1000;

export const CURRENCIES = [
  ['PKR', 'Pakistani rupee'],
  ['INR', 'Indian rupee'],
  ['USD', 'US dollar'],
  ['GBP', 'British pound'],
  ['EUR', 'Euro'],
  ['AED', 'UAE dirham'],
  ['SAR', 'Saudi riyal'],
  ['QAR', 'Qatari riyal'],
  ['BDT', 'Bangladeshi taka'],
  ['LKR', 'Sri Lankan rupee'],
  ['NPR', 'Nepalese rupee'],
  ['CAD', 'Canadian dollar'],
  ['AUD', 'Australian dollar'],
  ['SGD', 'Singapore dollar'],
  ['MYR', 'Malaysian ringgit'],
  ['IDR', 'Indonesian rupiah'],
  ['TRY', 'Turkish lira'],
  ['EGP', 'Egyptian pound'],
  ['NGN', 'Nigerian naira'],
  ['KES', 'Kenyan shilling'],
  ['ZAR', 'South African rand'],
  ['BRL', 'Brazilian real'],
  ['MXN', 'Mexican peso'],
].map(([code, label]) => ({ code, label }));

const isSupported = (code) => CURRENCIES.some((currency) => currency.code === code);

// Units per US dollar on 25 December 2026. Used until today's rates arrive, or if they cannot be loaded.
const FALLBACK = {
  updatedAt: Date.UTC(2026, 11, 25),
  rates: {
    USD: 1, PKR: 276.54, INR: 92.95, GBP: 0.7823, EUR: 0.9343, AED: 3.6725, SAR: 3.75, QAR: 3.64,
    BDT: 124.97, LKR: 333.16, NPR: 148.73, CAD: 1.435, AUD: 1.5345, SGD: 1.2991, MYR: 4.1588,
    IDR: 18428.69, TRY: 51.62, EGP: 53.88, NGN: 1395.7, KES: 129.96, ZAR: 17.74, BRL: 5.6485, MXN: 19.88,
  },
};

/* ---------- Which currency ---------- */

const TIME_ZONES = {
  PKR: ['Asia/Karachi'],
  INR: ['Asia/Kolkata', 'Asia/Calcutta'],
  BDT: ['Asia/Dhaka'],
  LKR: ['Asia/Colombo'],
  NPR: ['Asia/Kathmandu', 'Asia/Katmandu'],
  GBP: ['Europe/London', 'Europe/Belfast'],
  AED: ['Asia/Dubai'],
  SAR: ['Asia/Riyadh'],
  QAR: ['Asia/Qatar'],
  SGD: ['Asia/Singapore'],
  MYR: ['Asia/Kuala_Lumpur', 'Asia/Kuching'],
  IDR: ['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura', 'Asia/Pontianak'],
  TRY: ['Europe/Istanbul'],
  EGP: ['Africa/Cairo'],
  NGN: ['Africa/Lagos'],
  KES: ['Africa/Nairobi'],
  ZAR: ['Africa/Johannesburg'],
  BRL: ['America/Sao_Paulo', 'America/Bahia', 'America/Fortaleza', 'America/Recife', 'America/Manaus'],
  MXN: ['America/Mexico_City', 'America/Monterrey', 'America/Tijuana', 'America/Cancun'],
  CAD: ['America/Toronto', 'America/Vancouver', 'America/Edmonton', 'America/Winnipeg', 'America/Halifax', 'America/Regina'],
  EUR: [
    'Amsterdam', 'Athens', 'Berlin', 'Bratislava', 'Brussels', 'Dublin', 'Helsinki', 'Lisbon', 'Ljubljana', 'Luxembourg',
    'Madrid', 'Malta', 'Paris', 'Riga', 'Rome', 'Tallinn', 'Vienna', 'Vilnius', 'Zagreb',
  ].map((city) => `Europe/${city}`),
};

function getDeviceCurrency() {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  if (zone.startsWith('Australia/')) return 'AUD';
  return Object.keys(TIME_ZONES).find((code) => TIME_ZONES[code].includes(zone)) || 'USD';
}

// Only profile regions that point to one currency. For the rest, the device's location is a better guess.
const REGION_CURRENCY = {
  Pakistan: { main: 'PKR', others: [] },
  Europe: { main: 'EUR', others: ['GBP', 'TRY'] },
  'North America': { main: 'USD', others: ['CAD', 'MXN'] },
};

export function getAutomaticCurrency(region) {
  const device = getDeviceCurrency();
  const rule = REGION_CURRENCY[region];
  if (!rule) return device;
  return rule.others.includes(device) ? device : rule.main;
}

/* ---------- Shared state: the member's choice and today's rates ---------- */

function readJson(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null; // Storage can be blocked by the browser
  }
}

function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The value still applies for this visit
  }
}

function readChoice() {
  const saved = readJson(CHOICE_KEY);
  return isSupported(saved) ? saved : 'auto';
}

/** Keeps only the currencies offered here, and rejects anything that is not a usable set of rates. */
function toRates(source) {
  const rates = {};
  for (const { code } of CURRENCIES) {
    const rate = Number(source?.[code]);
    if (!Number.isFinite(rate) || rate <= 0) return null;
    rates[code] = rate;
  }
  return rates.USD === 1 ? rates : null;
}

let state = { choice: readChoice(), ...FALLBACK };
const listeners = new Set();

function setState(changes) {
  state = { ...state, ...changes };
  listeners.forEach((listener) => listener());
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const getState = () => state;

export function setCurrencyChoice(choice) {
  save(CHOICE_KEY, choice);
  setState({ choice });
}

/** Loads the day's rates and keeps other open tabs in step. Call once at startup. */
export async function initCurrency() {
  window.addEventListener('storage', (event) => event.key === CHOICE_KEY && setState({ choice: readChoice() }));

  const cached = readJson(RATES_KEY);
  const cachedRates = toRates(cached?.rates);
  if (cachedRates && cached.updatedAt > 0) setState({ rates: cachedRates, updatedAt: cached.updatedAt });
  if (cachedRates && Date.now() - cached.checkedAt < DAY_MS) return;

  try {
    const response = await fetch(RATES_URL, { signal: AbortSignal.timeout(8000), credentials: 'omit' });
    const body = await response.json();
    const rates = body.result === 'success' ? toRates(body.rates) : null;
    if (!rates) return;
    const updatedAt = Number(body.time_last_update_unix) * 1000 || Date.now();
    save(RATES_KEY, { rates, updatedAt, checkedAt: Date.now() });
    setState({ rates, updatedAt });
  } catch {
    // Offline or blocked: keep the last known rates
  }
}

/* ---------- Formatting ---------- */

const SEVERAL_DOLLARS = ['CAD', 'AUD', 'SGD', 'MXN']; // Shown as CA$, A$ and so on, never as a bare $

function formatMoney(value, currency) {
  const digits = Math.abs(value) >= 1000 ? 0 : 2;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    currencyDisplay: SEVERAL_DOLLARS.includes(currency) ? 'symbol' : 'narrowSymbol',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

/** Token values in the viewer's currency. `region` is the one on their profile, if known. */
export function useCurrency(region) {
  const { choice, rates, updatedAt } = useSyncExternalStore(subscribe, getState);
  const automatic = getAutomaticCurrency(region);
  const code = choice === 'auto' ? automatic : choice;
  const rate = rates[code];

  const format = useCallback(
    (tokens) => `≈ ${formatMoney((Number(tokens || 0) / APP_CONFIG.tokensPerUsd) * rate, code)}`,
    [code, rate]
  );
  return { choice, automatic, code, updatedAt, format };
}
