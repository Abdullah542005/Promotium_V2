import { useState } from 'react';
import { CheckCircle2, Circle } from 'lucide-react';
import { APP_CONFIG } from '../config/constants';
import { createInFlightGuard, getSafeErrorMessage } from '../utils/security';
import { CHAIN_LABEL, generatePreviewTxHash } from '../utils/transactions';
import { Modal } from './Modal';
import { TxHash } from './TxHash';
import { Notice, Spinner } from './ui';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Shared review, sign, confirm flow for every escrow transaction.
 *
 * rows:      [{ label, value, total? }] shown for review
 * steps:     [signing label, confirming label]
 * onConfirm: async ({ txHash, isStatic }) => live tx hash
 * onBack:    optional, returns to an earlier step instead of cancelling
 * simulate:  no real transaction, on by default with sample data
 */
export function TransactionModal({
  title,
  doneTitle,
  subject,
  rows,
  steps,
  confirmLabel,
  disabled = false,
  errorFallback,
  doneActions,
  children,
  simulate = APP_CONFIG.useStaticData,
  onBack,
  onConfirm,
  onClose,
}) {
  const [stage, setStage] = useState('review'); // review | signing | confirming | done | error
  const [txHash, setTxHash] = useState('');
  const [error, setError] = useState('');
  const [runOnce] = useState(createInFlightGuard);

  const busy = stage === 'signing' || stage === 'confirming';
  const done = stage === 'done';

  const handleConfirm = async () => {
    if (busy || disabled) return;
    setError('');
    try {
      await runOnce('transaction', async () => {
        setStage('signing');
        await wait(simulate ? 750 : 250);
        setStage('confirming');

        if (simulate) {
          await wait(1000);
          const previewHash = generatePreviewTxHash();
          await onConfirm({ txHash: previewHash, isStatic: true });
          setTxHash(previewHash);
        } else {
          const liveHash = await onConfirm({ txHash: null, isStatic: false });
          setTxHash(liveHash || '');
        }
        setStage('done');
      });
    } catch (err) {
      setError(getSafeErrorMessage(err, errorFallback));
      setStage('error');
    }
  };

  const activeStep = stage === 'signing' ? 0 : stage === 'confirming' ? 1 : done ? 2 : -1;

  return (
    <Modal
      title={done ? doneTitle : title}
      description={subject}
      busy={busy}
      onClose={onClose}
      footer={
        done ? (
          doneActions || (
            <button type="button" className="btn btn-primary" onClick={onClose}>
              Done
            </button>
          )
        ) : (
          <>
            <button type="button" className="btn btn-secondary" disabled={busy} onClick={onBack || onClose}>
              {onBack ? 'Back' : 'Cancel'}
            </button>
            <button type="button" className="btn btn-primary" disabled={busy || disabled} onClick={handleConfirm}>
              {busy && <Spinner />}
              {busy ? 'Processing…' : confirmLabel}
            </button>
          </>
        )
      }
    >
      <dl className="rows">
        {rows.map((row) => (
          <div key={row.label} className={row.total ? 'rows-total' : undefined}>
            <dt>{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
        <div>
          <dt>Network</dt>
          <dd>{CHAIN_LABEL}</dd>
        </div>
        {done && txHash && (
          <div>
            <dt>Transaction{simulate ? ' (preview)' : ''}</dt>
            <dd>
              <TxHash hash={txHash} simulated={simulate} />
            </dd>
          </div>
        )}
      </dl>

      {stage === 'review' && children}

      {(busy || done) && (
        <ol className="tx-steps" aria-live="polite">
          {steps.map((label, idx) => (
            <li key={label} data-state={idx < activeStep ? 'done' : idx === activeStep ? 'active' : 'todo'}>
              {idx < activeStep ? <CheckCircle2 size={16} /> : idx === activeStep ? <Spinner /> : <Circle size={16} />}
              {label}
            </li>
          ))}
        </ol>
      )}

      {error && <Notice tone="danger">{error}</Notice>}
    </Modal>
  );
}
