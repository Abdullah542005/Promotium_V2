import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, FileImage } from 'lucide-react';
import { APPLICATION_STATUS, CAMPAIGN_STATUS, ROUTES } from '../../config/constants';
import { Avatar, Badge, EmptyState, Field, Modal, Spinner, Tabs } from '../../components';
import { formatCompactCount, formatRelativeTime, formatTokens, getProfilePath } from '../../utils/formatters';
import { sanitizeText } from '../../utils/security';
import { AiCheckResult } from '../tasks/AiCheckResult';
import { getStatusMeta } from '../tasks/taskHelpers';
import { ADVERTISER_DISPUTE_REASONS, FLAG_REASONS, canAcceptMoreSlots } from './advertiserHelpers';
import './ReviewDrawer.css';

const { PENDING, ACCEPTED, REJECTED, SUBMITTED, FLAGGED } = APPLICATION_STATUS;

const isApplicant = (item) => [PENDING, ACCEPTED, REJECTED].includes(item.status);

// The advertiser sees these from the other side, so some labels differ from the creator's
const LABELS = {
  [PENDING]: ['neutral', 'New'],
  [ACCEPTED]: ['success', 'Accepted'],
  [SUBMITTED]: ['info', 'To review'],
  [FLAGGED]: ['warning', 'Fix requested'],
  [APPLICATION_STATUS.APPROVED]: ['success', 'Approved'],
};

const PROMPTS = {
  decline: { label: 'Reason', submit: 'Decline request', placeholder: 'Optional. Shared with the creator.' },
  flag: { label: 'What needs fixing?', submit: 'Request fix', reasons: FLAG_REASONS },
  dispute: { label: 'What is wrong?', submit: 'Send to support', reasons: ADVERTISER_DISPUTE_REASONS },
};

function ReasonForm({ itemId, mode, busy, onCancel, onSubmit }) {
  const { label, submit, placeholder, reasons } = PROMPTS[mode];
  const [reason, setReason] = useState(reasons?.[0] || '');
  const [details, setDetails] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const text = [reason, details.trim()].filter(Boolean).join(': ');
    onSubmit(sanitizeText(text || 'Not a fit for this campaign.'));
  };

  return (
    <form className="review-form" onSubmit={handleSubmit}>
      {reasons && (
        <Field id={`reason-${itemId}`} label={label}>
          <select id={`reason-${itemId}`} className="input" value={reason} onChange={(e) => setReason(e.target.value)}>
            {reasons.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </Field>
      )}
      <Field id={`details-${itemId}`} label={reasons ? 'Details' : label} hint={reasons && 'Optional'}>
        <textarea
          id={`details-${itemId}`}
          className="input"
          maxLength={320}
          placeholder={placeholder}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
        />
      </Field>
      <div className="review-actions">
        <button type="button" className="btn btn-quiet btn-sm" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
          {busy && <Spinner />}
          {submit}
        </button>
      </div>
    </form>
  );
}

function ReviewItem({ item, busy, canAccept, onAction }) {
  const [prompt, setPrompt] = useState(null);
  const fallback = getStatusMeta(item.status);
  const [tone, label] = LABELS[item.status] || [fallback.tone, fallback.label];
  const canReviewProof = item.status === SUBMITTED || item.status === FLAGGED;
  const isApproved = item.status === APPLICATION_STATUS.APPROVED;
  const when = item.submittedAt || item.requestedAt;
  const { credibility } = item;

  return (
    <li className="review-item">
      <div className="row-between">
        <div className="review-person">
          <Avatar name={item.name} initials={item.avatarInitials} src={item.avatarUrl} />
          <div>
            <h3>{item.handle ? <Link to={getProfilePath(item.handle)}>{item.name}</Link> : item.name}</h3>
            <div className="meta">
              {item.handle && <span>{item.handle}</span>}
              {item.region && <span>{item.region}</span>}
              {when && <span>{formatRelativeTime(when)}</span>}
            </div>
          </div>
        </div>
        <Badge tone={tone}>{label}</Badge>
      </div>

      {credibility && (
        <dl className="review-record">
          <div>
            <dt>Followers</dt>
            <dd>{item.followers === null ? '–' : formatCompactCount(item.followers)}</dd>
          </div>
          <div>
            <dt>Completed</dt>
            <dd>{credibility.completedTasks}</dd>
          </div>
          <div>
            <dt>Approved</dt>
            <dd>{credibility.approvalRate}%</dd>
          </div>
          <div>
            <dt>Disputes upheld</dt>
            <dd>{credibility.upheldDisputes}</dd>
          </div>
        </dl>
      )}

      {item.message && <p>{item.message}</p>}

      {(item.proofUrl || item.proofFileName) && (
        <div className="review-proof">
          {item.proofUrl && (
            <a href={item.proofUrl} target="_blank" rel="noopener noreferrer" className="link">
              <span className="truncate">{item.proofUrl.replace(/^https?:\/\//, '')}</span>
              <ExternalLink size={13} />
            </a>
          )}
          {item.proofPreviewUrl ? (
            <img src={item.proofPreviewUrl} alt={`Screenshot submitted by ${item.name}`} />
          ) : (
            item.proofFileName && (
              <span>
                <FileImage size={14} />
                <span className="truncate">{item.proofFileName}</span>
              </span>
            )
          )}
        </div>
      )}

      {item.note && <p>{item.note}</p>}
      <AiCheckResult check={item.aiCheck} />
      {item.feedback && <p className="muted">Your note: {item.feedback}</p>}
      {item.disputeReason && <p className="muted">You reported: {item.disputeReason}</p>}

      {prompt ? (
        <ReasonForm
          itemId={item.id}
          mode={prompt}
          busy={busy}
          onCancel={() => setPrompt(null)}
          onSubmit={async (reason) => {
            await onAction(prompt, item, reason);
            setPrompt(null);
          }}
        />
      ) : (
        (item.status === PENDING || canReviewProof || isApproved) && (
          <div className="review-actions">
            {item.status === PENDING ? (
              <>
                <button type="button" className="btn btn-secondary btn-sm" disabled={busy} onClick={() => setPrompt('decline')}>
                  Decline
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={busy || !canAccept}
                  onClick={() => onAction('accept', item)}
                >
                  {busy && <Spinner />}
                  Accept
                </button>
              </>
            ) : isApproved ? (
              <button type="button" className="btn btn-quiet btn-sm" disabled={busy} onClick={() => setPrompt('dispute')}>
                Dispute approval
              </button>
            ) : (
              <>
                <button type="button" className="btn btn-quiet btn-sm" disabled={busy} onClick={() => setPrompt('dispute')}>
                  Dispute
                </button>
                <button type="button" className="btn btn-secondary btn-sm" disabled={busy} onClick={() => setPrompt('flag')}>
                  Request fix
                </button>
                <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => onAction('approve', item)}>
                  {busy && <Spinner />}
                  Approve
                </button>
              </>
            )}
          </div>
        )
      )}
    </li>
  );
}

export function ReviewDrawer({ campaign, breakdown, items, initialTab, busyItemId, onClose, onAction }) {
  const [tab, setTab] = useState(initialTab);
  const applicants = items.filter(isApplicant);
  const proofs = items.filter((item) => !isApplicant(item));
  const shown = tab === 'applicants' ? applicants : proofs;
  const canAccept = canAcceptMoreSlots(campaign, items);

  return (
    <Modal
      variant="drawer"
      title={campaign.title}
      description={`${formatTokens(campaign.rewardPerParticipant)} per creator, ${breakdown.filledSlots} of ${campaign.maxParticipants} slots filled`}
      busy={Boolean(busyItemId)}
      onClose={onClose}
    >
      <dl className="review-escrow num">
        <div>
          <dt>Locked</dt>
          <dd>{formatTokens(breakdown.totalPool)}</dd>
        </div>
        <div>
          <dt>Paid out</dt>
          <dd>{formatTokens(breakdown.claimedTokens)}</dd>
        </div>
        <div>
          <dt>Reserved</dt>
          <dd>{formatTokens(breakdown.reservedTokens)}</dd>
        </div>
      </dl>

      <Tabs
        label="Review"
        tabs={[
          { id: 'applicants', label: 'Applicants' },
          { id: 'proofs', label: 'Proofs' },
        ]}
        counts={{ applicants: applicants.length, proofs: proofs.length }}
        value={tab}
        onChange={setTab}
      />

      {tab === 'applicants' && applicants.length > 0 && !canAccept && (
        <p className="muted">
          {campaign.status === CAMPAIGN_STATUS.ACTIVE
            ? 'Every slot is filled, so no more creators can be accepted.'
            : 'This campaign is closed, so no more creators can be accepted.'}
        </p>
      )}

      {shown.length === 0 ? (
        <EmptyState panel={false} title={tab === 'applicants' ? 'No applicants yet' : 'No proofs yet'}>
          {tab === 'applicants'
            ? 'Requests to join this campaign appear here.'
            : 'Proofs appear here once accepted creators submit them.'}
        </EmptyState>
      ) : (
        <ul className="review-list">
          {shown.map((item) => (
            <ReviewItem
              key={item.id}
              item={item}
              busy={busyItemId === item.id}
              canAccept={canAccept}
              onAction={onAction}
            />
          ))}
        </ul>
      )}

      <Link to={`${ROUTES.MESSAGES}?campaign=${encodeURIComponent(campaign.id)}`} className="link">
        Open campaign messages
      </Link>
    </Modal>
  );
}
