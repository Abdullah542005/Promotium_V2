import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Field, Modal, Notice, TransactionModal } from '../../components';
import { APP_CONFIG } from '../../config/constants';
import { getAuthBridge, sendAsset } from '../../services';
import { formatTokens } from '../../utils/formatters';
import { CHAIN_LABEL } from '../../utils/transactions';
import { useLocalValue } from '../../utils/useLocalValue';
import { selectCurrentUser, selectIsTestUser, updateProfileFields } from '../auth/authSlice';
import { FEE_RESERVE_ETH, getMaxAmount, validateWithdrawal } from './walletHelpers';
import './WalletActions.css';

/** Two steps: fill in the form, then check it. A transfer cannot be undone. */
export function WithdrawModal({ onClose }) {
  const dispatch = useDispatch();
  const user = useSelector(selectCurrentUser);
  // A member's own Privy wallet always makes a real transfer, even while the rest is sample data
  const simulate = useSelector(selectIsTestUser) || APP_CONFIG.useStaticAuth;
  const toLocal = useLocalValue();
  const assets = user?.assets || [];

  const [form, setForm] = useState({ symbol: assets[0]?.symbol || '', address: '', amount: '' });
  const [errors, setErrors] = useState({});
  const [reviewing, setReviewing] = useState(false);

  const asset = assets.find((item) => item.symbol === form.symbol);
  const max = getMaxAmount(asset);
  const amount = Number(form.amount);
  // formatTokens rounds to 4 decimals. The review must show exactly what is sent.
  const exactAmount = amount.toLocaleString('en-US', { maximumFractionDigits: 6 });
  const localValue = form.symbol === APP_CONFIG.tokenSymbol && amount > 0 ? toLocal(amount) : '';

  const update = (changes) => {
    setForm((prev) => ({ ...prev, ...changes }));
    setErrors((prev) => ({ ...prev, ...Object.fromEntries(Object.keys(changes).map((key) => [key, ''])) }));
  };

  const handleReview = (e) => {
    e.preventDefault();
    const formElement = e.currentTarget;
    const found = validateWithdrawal({ asset, address: form.address, amount: form.amount, ownAddress: user?.walletAddress });
    setErrors(found);
    if (Object.keys(found).length > 0) {
      requestAnimationFrame(() => formElement.querySelector('[aria-invalid="true"]')?.focus());
      return;
    }
    setReviewing(true);
  };

  const handleSend = async ({ txHash }) => {
    if (simulate) {
      dispatch(
        updateProfileFields({
          assets: assets.map((item) =>
            item === asset ? { ...item, balance: Number((item.balance - amount).toFixed(6)) } : item
          ),
        })
      );
      return txHash;
    }
    const bridge = getAuthBridge();
    const sent = await sendAsset({
      eip1193Provider: await bridge.getEip1193Provider(),
      symbol: form.symbol,
      to: form.address.trim(),
      amount: form.amount.trim(),
    });
    // The transfer is already sent, so a slow balance update must not look like a failure
    bridge.refreshAssets?.().catch(() => {});
    return sent.txHash;
  };

  if (reviewing) {
    return (
      <TransactionModal
        title="Check your withdrawal"
        doneTitle="Withdrawal sent"
        rows={[
          { label: 'You send', value: `${exactAmount} ${form.symbol} ${localValue && `(${localValue})`}`, total: true },
          { label: 'To', value: <span className="mono">{form.address.trim()}</span> },
          { label: 'Network fee', value: 'Paid in ETH from your wallet' },
        ]}
        steps={['Confirm in your wallet', `Send on ${CHAIN_LABEL}`]}
        confirmLabel="Withdraw"
        errorFallback="The withdrawal could not be sent. Please try again."
        simulate={simulate}
        onBack={() => setReviewing(false)}
        onConfirm={handleSend}
        onClose={onClose}
      >
        <Notice tone="warning">Compare the address with the other wallet. A withdrawal cannot be undone.</Notice>
      </TransactionModal>
    );
  }

  const nothingToSend = !assets.some((item) => getMaxAmount(item) > 0);

  return (
    <Modal
      title="Withdraw"
      description={`Send funds to another wallet on ${CHAIN_LABEL}.`}
      onClose={onClose}
      onSubmit={handleReview}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={nothingToSend}>
            Continue
          </button>
        </>
      }
    >
      {nothingToSend ? (
        <Notice>There is nothing to withdraw yet. Rewards you claim arrive in this wallet.</Notice>
      ) : (
        <>
          <Field id="wd-asset" label="What to send">
            <select
              id="wd-asset"
              className="input"
              value={form.symbol}
              onChange={(e) => update({ symbol: e.target.value, amount: '' })}
            >
              {assets.map((item) => (
                <option key={item.symbol} value={item.symbol}>
                  {item.symbol} ({formatTokens(item.balance, '').trim()} available)
                </option>
              ))}
            </select>
          </Field>
          <Field id="wd-address" label="Send to" error={errors.address}>
            <input
              id="wd-address"
              className="input"
              type="text"
              placeholder="0x…"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck="false"
              maxLength={80}
              value={form.address}
              aria-invalid={Boolean(errors.address)}
              onChange={(e) => update({ address: e.target.value })}
            />
          </Field>
          <Field id="wd-amount" label="Amount" hint={localValue} error={errors.amount}>
            <div className="withdraw-amount">
              <input
                id="wd-amount"
                className="input"
                type="text"
                inputMode="decimal"
                placeholder="0"
                autoComplete="off"
                maxLength={22}
                value={form.amount}
                aria-invalid={Boolean(errors.amount)}
                onChange={(e) => update({ amount: e.target.value })}
              />
              <button type="button" className="btn btn-secondary" onClick={() => update({ amount: max.toFixed(6).replace(/\.?0+$/, '') })}>
                Max
              </button>
            </div>
          </Field>
          {form.symbol === 'ETH' && (
            <p className="muted small">{FEE_RESERVE_ETH} ETH stays in your wallet for network fees.</p>
          )}
        </>
      )}
    </Modal>
  );
}
