import { useDispatch, useSelector } from 'react-redux';
import { Link, useLocation } from 'react-router-dom';
import { APP_CONFIG, ROUTES } from '../config/constants';
import { CopyButton, LocalValue } from '../components';
import { openAuthModal, selectCurrentUser, selectIsAuthenticated } from '../features/auth/authSlice';
import { WalletActions } from '../features/wallet/WalletActions';
import { formatTokens, maskWalletAddress } from '../utils/formatters';
import { CHAIN_LABEL } from '../utils/transactions';
import { TipCards } from './TipCards';
import './RightRail.css';

const HOW_IT_WORKS = [
  ['The advertiser funds escrow', 'The full reward pool is locked before a campaign is listed.'],
  ['You post and submit proof', 'Send the post link or a screenshot. It is checked before review.'],
  ['The reward is released', 'Once approved, claim the reward straight to your wallet.'],
];

function GuestRail() {
  const dispatch = useDispatch();
  const { pathname } = useLocation();
  return (
    <section className="panel panel-body">
      <h2 className="section-title">How payment works</h2>
      <ol className="rail-steps">
        {HOW_IT_WORKS.map(([title, text]) => (
          <li key={title}>
            <strong>{title}</strong>
            <p>{text}</p>
          </li>
        ))}
      </ol>
      <button
        type="button"
        className="btn btn-primary btn-block"
        onClick={() => dispatch(openAuthModal({ redirectTo: pathname }))}
      >
        Sign in to apply
      </button>
    </section>
  );
}

function MemberRail({ user }) {
  return (
    <>
      <TipCards />

      <section className="panel panel-body">
        <div className="row-between">
          <h2 className="section-title">Wallet</h2>
          <Link to={ROUTES.WALLET} className="link small">
            Open wallet
          </Link>
        </div>
        {user.assets?.length > 0 ? (
          <dl className="rows">
            {user.assets.map((asset) => (
              <div key={asset.symbol}>
                <dt>{asset.symbol}</dt>
                <dd>
                  {formatTokens(asset.balance, '').trim()}
                  {asset.symbol === APP_CONFIG.tokenSymbol && (
                    <LocalValue tokens={asset.balance} className="fiat rail-fiat" />
                  )}
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="muted">No balance yet. Rewards you claim appear here.</p>
        )}
        <WalletActions />
        <div className="row-between rail-address">
          <span>
            <span className="mono">{maskWalletAddress(user.walletAddress)}</span>{' '}
            <span className="small muted">{CHAIN_LABEL}</span>
          </span>
          <CopyButton value={user.walletAddress} label="Copy wallet address" />
        </div>
      </section>
    </>
  );
}

export function RightRail() {
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const user = useSelector(selectCurrentUser);
  return (
    <aside className="right-rail" aria-label="Your account">
      {isAuthenticated && user ? <MemberRail user={user} /> : <GuestRail />}
    </aside>
  );
}
