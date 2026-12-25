import { Link } from 'react-router-dom';
import { APP_CONFIG, ROUTES } from '../../config/constants';
import { Notice, TransactionModal } from '../../components';
import { formatTokens, maskWalletAddress } from '../../utils/formatters';
import { useLocalValue } from '../../utils/useLocalValue';
import { PLATFORM_FEE_RATE } from './campaignValidation';

export function EscrowConfirmModal({
  title,
  math,
  walletAddress,
  walletBalance,
  shortfall,
  onTopUp,
  onClose,
  onConfirm,
}) {
  const toLocal = useLocalValue();
  return (
    <TransactionModal
      title="Fund and publish"
      doneTitle="Your campaign is live"
      subject={title}
      rows={[
        {
          label: `Rewards (${math.slots} × ${formatTokens(math.rewardPerParticipant)})`,
          value: formatTokens(math.rewardPool),
        },
        { label: `Platform fee (${PLATFORM_FEE_RATE * 100}%)`, value: formatTokens(math.feeEstimate) },
        { label: 'Total', value: `${formatTokens(math.totalRequired)} (${toLocal(math.totalRequired)})`, total: true },
        { label: 'Paid from', value: <span className="mono">{maskWalletAddress(walletAddress)}</span> },
        { label: 'Estimated network fee', value: `${math.estimatedGasEth} ETH` },
      ]}
      steps={[`Allow ${APP_CONFIG.tokenSymbol} to be moved to escrow`, 'Lock the funds and publish']}
      confirmLabel={`Pay ${formatTokens(math.totalRequired)}`}
      disabled={shortfall > 0}
      errorFallback="The payment did not go through, so the campaign was not published."
      doneActions={
        <Link to={ROUTES.CAMPAIGNS_MANAGE} className="btn btn-primary">
          Go to my campaigns
        </Link>
      }
      onConfirm={onConfirm}
      onClose={onClose}
    >
      {shortfall > 0 && (
        <Notice tone="warning" title={`You need ${formatTokens(shortfall)} more`}>
          Your balance is {formatTokens(walletBalance)}. Add funds to your wallet to continue.
          {APP_CONFIG.useStaticData && (
            <button type="button" className="link" onClick={() => onTopUp(shortfall)}>
              Add preview funds
            </button>
          )}
        </Notice>
      )}
    </TransactionModal>
  );
}
