import { useState } from 'react';
import { Field, Modal, Notice, Spinner } from '../../components';
import { getSafeErrorMessage, sanitizeText } from '../../utils/security';
import { DISPUTE_REASONS } from './taskHelpers';

export function DisputeModal({ task, onClose, onSubmit }) {
  const [reason, setReason] = useState(DISPUTE_REASONS[0]);
  const [details, setDetails] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const extra = details.trim();
      await onSubmit(task, sanitizeText(extra ? `${reason}: ${extra}` : reason));
    } catch (err) {
      setError(getSafeErrorMessage(err, 'The dispute could not be opened. Please try again.'));
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title="Open a dispute"
      description={task.campaignTitle}
      busy={submitting}
      onClose={onClose}
      onSubmit={handleSubmit}
      footer={
        <>
          <button type="button" className="btn btn-secondary" disabled={submitting} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting && <Spinner />}
            Open dispute
          </button>
        </>
      }
    >
      <p>
        Support will compare your proof with the campaign instructions and your messages. The reward stays in escrow
        until they decide.
      </p>
      <Field id="dispute-reason" label="Reason">
        <select id="dispute-reason" className="input" value={reason} onChange={(e) => setReason(e.target.value)}>
          {DISPUTE_REASONS.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </Field>
      <Field id="dispute-details" label="Details" hint="Optional">
        <textarea
          id="dispute-details"
          className="input"
          maxLength={400}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
        />
      </Field>
      {error && <Notice tone="danger">{error}</Notice>}
    </Modal>
  );
}
