import { lazy, Suspense } from 'react';
import { useSelector } from 'react-redux';
import { CopyButton, Modal, Notice, Skeleton } from '../../components';
import { APP_CONFIG } from '../../config/constants';
import { CHAIN_LABEL } from '../../utils/transactions';
import { selectCurrentUser, selectIsTestUser } from '../auth/authSlice';
import './WalletActions.css';

const QrCode = lazy(() => import('../../components/QrCode'));

export function DepositModal({ onClose }) {
  const address = useSelector(selectCurrentUser)?.walletAddress;
  const isTestWallet = useSelector(selectIsTestUser) || APP_CONFIG.useStaticAuth;

  return (
    <Modal
      title="Deposit"
      description={address ? 'Scan the code from another wallet, or copy the address.' : undefined}
      onClose={onClose}
      footer={
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Done
        </button>
      }
    >
      {address ? (
        <>
          {isTestWallet && (
            <Notice tone="danger" title="Do not send real funds here">
              This is a sample address for testing. Anything sent to it is lost.
            </Notice>
          )}
          <div className="deposit">
            <div className="deposit-qr">
              <Suspense fallback={<Skeleton height="100%" />}>
                <QrCode value={address} label="QR code of your wallet address" />
              </Suspense>
            </div>
            <p className="mono">{address}</p>
            <CopyButton value={address}>Copy address</CopyButton>
          </div>
          <Notice title={`Use the ${CHAIN_LABEL} network`}>
            Send only {APP_CONFIG.tokenSymbol} or ETH on {CHAIN_LABEL}. Funds sent on another network may not arrive.
          </Notice>
        </>
      ) : (
        <Notice>Your wallet has not been created yet. Sign in again to create it.</Notice>
      )}
    </Modal>
  );
}
