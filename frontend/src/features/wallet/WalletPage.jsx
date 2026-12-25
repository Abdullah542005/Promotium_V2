import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useSearchParams } from 'react-router-dom';
import { ExternalLink, KeyRound, RefreshCw } from 'lucide-react';
import { APP_CONFIG, APPLICATION_STATUS, ROUTES } from '../../config/constants';
import { CopyButton, ListSkeleton, LocalValue, Notice, PageHeader, RatesCredit, Spinner, TxHash } from '../../components';
import { getAuthBridge } from '../../services';
import { useCurrency } from '../../utils/currency';
import { formatRelativeTime, formatTokens } from '../../utils/formatters';
import { getSafeErrorMessage } from '../../utils/security';
import { CHAIN_LABEL, getExplorerAddressUrl } from '../../utils/transactions';
import { usePreviewLoading } from '../../utils/usePreviewLoading';
import { selectCurrentUser, selectIsTestUser } from '../auth/authSlice';
import { fetchMyTasks, selectTasksState } from '../tasks/tasksSlice';
import { pushToast } from '../ui/uiSlice';
import { WalletActions } from './WalletActions';
import { WITHDRAW_ACTION } from './walletHelpers';
import { WithdrawModal } from './WithdrawModal';
import './WalletPage.css';

export function WalletPage() {
  const dispatch = useDispatch();
  const user = useSelector(selectCurrentUser);
  const { items: tasks, status } = useSelector(selectTasksState);
  const previewLoading = usePreviewLoading();
  const { updatedAt } = useCurrency(user?.region);
  const [searchParams, setSearchParams] = useSearchParams();
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (status === 'idle') dispatch(fetchMyTasks());
  }, [status, dispatch]);

  const address = user?.walletAddress || '';
  const token = user?.assets?.find((asset) => asset.symbol === APP_CONFIG.tokenSymbol);
  const others = (user?.assets || []).filter((asset) => asset !== token);
  const explorerUrl = getExplorerAddressUrl(address);
  const isTestUser = useSelector(selectIsTestUser);
  const isPrivyWallet = !APP_CONFIG.useStaticAuth && !isTestUser;
  const bridge = getAuthBridge();

  const claimable = tasks
    .filter((task) => task.status === APPLICATION_STATUS.APPROVED)
    .reduce((sum, task) => sum + Number(task.reward), 0);
  const payouts = tasks.filter((task) => task.status === APPLICATION_STATUS.CLAIMED);

  const run = async (action, fallback) => {
    try {
      await action();
    } catch (err) {
      dispatch(pushToast({ message: getSafeErrorMessage(err, fallback), tone: 'danger' }));
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await run(bridge.refreshAssets, 'Your balance could not be updated.');
    setRefreshing(false);
  };

  if (previewLoading) {
    return (
      <div className="page">
        <PageHeader title="Wallet" />
        <ListSkeleton rows={4} avatar={false} label="Loading wallet" />
      </div>
    );
  }

  return (
    <div className="page wallet">
      <PageHeader title="Wallet" description="Your rewards arrive here, and your campaigns are funded from here." />

      <section className="wallet-card">
        <div className="row-between">
          <span>Balance</span>
          <span className="wallet-network">{CHAIN_LABEL}</span>
        </div>
        <div>
          <p className="wallet-balance num">{formatTokens(token?.balance)}</p>
          <LocalValue tokens={token?.balance} className="" />
        </div>
        <WalletActions />
        <div className="wallet-address">
          <div>
            <span>{isPrivyWallet ? 'Your Privy wallet address' : 'Test wallet address'}</span>
            <p className="mono">{address || 'Not created yet'}</p>
          </div>
          {address && <CopyButton value={address}>Copy</CopyButton>}
        </div>
      </section>

      <div className="row">
        {isPrivyWallet && bridge.refreshAssets && (
          <button type="button" className="btn btn-secondary" disabled={refreshing} onClick={handleRefresh}>
            {refreshing ? <Spinner /> : <RefreshCw size={16} />}
            Refresh balance
          </button>
        )}
        {explorerUrl && !isTestUser && (
          <a href={explorerUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
            <ExternalLink size={16} />
            View on BaseScan
          </a>
        )}
        {isPrivyWallet && bridge.exportWallet && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => run(bridge.exportWallet, 'The wallet export could not be opened.')}
          >
            <KeyRound size={16} />
            Export private key
          </button>
        )}
      </div>

      {isTestUser && !APP_CONFIG.useStaticAuth && (
        <Notice title="This is a test wallet">
          <Link to={ROUTES.LOGIN} className="link">
            Sign in with your email
          </Link>{' '}
          to create your own Privy wallet, or open the one you already have.
        </Notice>
      )}

      {claimable > 0 && (
        <section className="panel panel-body row-between wallet-claim">
          <div>
            <h2 className="section-title">{formatTokens(claimable)} ready to claim</h2>
            <p className="muted">Approved work, waiting in escrow.</p>
          </div>
          <Link to={ROUTES.TASKS} className="btn btn-primary">
            Claim
          </Link>
        </section>
      )}

      {others.length > 0 && (
        <section className="panel panel-body">
          <h2 className="section-title">Other balances</h2>
          <dl className="rows">
            {others.map((asset) => (
              <div key={asset.symbol}>
                <dt>{asset.symbol}, used for network fees</dt>
                <dd>{formatTokens(asset.balance, asset.symbol)}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section className="panel panel-body">
        <h2 className="section-title">Payouts</h2>
        {payouts.length === 0 ? (
          <p className="muted">Rewards you claim are listed here.</p>
        ) : (
          <ul className="wallet-payouts">
            {payouts.map((task) => (
              <li key={task.id}>
                <div>
                  <p>
                    <strong>{task.campaignTitle}</strong>
                  </p>
                  <p className="muted small">
                    {task.advertiserName}, {formatRelativeTime(task.updatedAt)}
                  </p>
                </div>
                <div>
                  <p className="num">
                    <strong>+{formatTokens(task.reward)}</strong>
                  </p>
                  {task.claimTxHash && <TxHash hash={task.claimTxHash} />}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="muted">
        <RatesCredit updatedAt={updatedAt} />
      </p>

      {searchParams.get('action') === WITHDRAW_ACTION && (
        <WithdrawModal onClose={() => setSearchParams({}, { replace: true })} />
      )}
    </div>
  );
}
