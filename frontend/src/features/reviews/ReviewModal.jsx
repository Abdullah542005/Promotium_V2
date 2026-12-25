import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Field, Modal, Spinner } from '../../components';
import { reviewService } from '../../services/dataServices';
import { getSafeErrorMessage, sanitizeText } from '../../utils/security';
import { selectCurrentUser } from '../auth/authSlice';
import { pushToast } from '../ui/uiSlice';
import { StarInput } from './Rating';
import { addReview } from './reviewsSlice';

/** job: { campaignId, campaignTitle, name, handle, authorRole } */
export function ReviewModal({ job, onClose }) {
  const dispatch = useDispatch();
  const user = useSelector(selectCurrentUser);
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    if (!rating) {
      setError('Choose a rating from 1 to 5 stars.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      const text = sanitizeText(body, 400);
      const saved = await reviewService.create(job.handle, { campaignId: job.campaignId, rating, body: text });
      dispatch(
        addReview(
          saved || {
            id: `new-${job.campaignId}-${job.handle}`,
            campaignId: job.campaignId,
            campaignTitle: job.campaignTitle,
            subjectHandle: job.handle,
            author: { displayName: user.displayName, handle: user.handle, avatarInitials: user.avatarInitials },
            authorRole: job.authorRole,
            rating,
            body: text,
            createdAt: new Date().toISOString(),
          }
        )
      );
      dispatch(pushToast({ message: `Your review of ${job.name} was posted.`, tone: 'success' }));
      onClose();
    } catch (err) {
      setError(getSafeErrorMessage(err, 'Your review could not be posted. Please try again.'));
      setSaving(false);
    }
  };

  return (
    <Modal
      title={`Review ${job.name}`}
      description={job.campaignTitle}
      busy={saving}
      onClose={onClose}
      onSubmit={handleSubmit}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving && <Spinner />}
            Post review
          </button>
        </>
      }
    >
      <div>
        <StarInput
          value={rating}
          onChange={(next) => {
            setRating(next);
            setError('');
          }}
        />
        {error && (
          <span className="field-error" role="alert">
            {error}
          </span>
        )}
      </div>
      <Field id="review-body" label="Your review" hint="Optional">
        <textarea
          id="review-body"
          className="input"
          maxLength={400}
          placeholder="What was it like to work together?"
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
      </Field>
      <p className="muted small">Reviews are public and show your name.</p>
    </Modal>
  );
}
