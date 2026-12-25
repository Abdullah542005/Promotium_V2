import { useLocalValue } from '../utils/useLocalValue';

/** The rates are free to use as long as the source is credited. */
export function RatesCredit({ updatedAt }) {
  return (
    <>
      <a href="https://www.exchangerate-api.com" target="_blank" rel="noopener noreferrer" className="link">
        Rates by Exchange Rate API
      </a>
      , {new Date(updatedAt).toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' })}.
    </>
  );
}

/** Approximate value of a token amount in the member's currency. */
export function LocalValue({ tokens, className = 'fiat' }) {
  return <span className={className}>{useLocalValue()(tokens)}</span>;
}
