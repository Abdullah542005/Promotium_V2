import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowDownToLine, ArrowUpFromLine } from 'lucide-react';
import { ROUTES } from '../../config/constants';
import { DepositModal } from './DepositModal';
import { WITHDRAW_PATH } from './walletHelpers';
import './WalletActions.css';

/** Deposit opens here. Withdraw always opens on the Wallet page. */
export function WalletActions() {
  const { pathname } = useLocation();
  const [depositing, setDepositing] = useState(false);

  return (
    <div className="wallet-actions">
      <button type="button" className="btn btn-primary" onClick={() => setDepositing(true)}>
        <ArrowDownToLine size={16} aria-hidden="true" />
        Deposit
      </button>
      <Link to={WITHDRAW_PATH} replace={pathname === ROUTES.WALLET} className="btn btn-secondary">
        <ArrowUpFromLine size={16} aria-hidden="true" />
        Withdraw
      </Link>
      {depositing && <DepositModal onClose={() => setDepositing(false)} />}
    </div>
  );
}
