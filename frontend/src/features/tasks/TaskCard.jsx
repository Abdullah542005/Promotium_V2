import { Link } from 'react-router-dom';
import { ExternalLink, FileImage } from 'lucide-react';
import { APPLICATION_STATUS, ROUTES } from '../../config/constants';
import { Avatar, Badge, LocalValue, TxHash } from '../../components';
import {
  formatDeadlineLeft,
  formatRelativeTime,
  formatTokens,
  getProfilePath,
} from '../../utils/formatters';
import { PlatformBadge } from '../feed/PlatformBadge';
import { AiCheckResult } from './AiCheckResult';
import { getStatusMeta } from './taskHelpers';
import './TaskCard.css';

export function TaskCard({ task, reviewed, onSubmitProof, onClaimReward, onOpenDispute, onReview }) {
  const { status } = task;
  const meta = getStatusMeta(status);
  const canSubmit = status === APPLICATION_STATUS.ACCEPTED;
  const canRetry = status === APPLICATION_STATUS.FLAGGED;
  const canClaim = status === APPLICATION_STATUS.APPROVED;
  const isPaid = status === APPLICATION_STATUS.CLAIMED;
  const canDispute = canRetry || status === APPLICATION_STATUS.REJECTED;
  const showDeadline = task.deadline && (canSubmit || canRetry);
  const hasDetails = Boolean(task.feedback || task.proofUrl || task.proofFileName || task.claimTxHash);

  return (
    <li className="task">
      <Avatar name={task.advertiserName} />
      <div className="task-main">
        <div className="row">
          <h2>
            <Link to={task.campaignId ? `/campaigns/${task.campaignId}` : ROUTES.HOME}>{task.campaignTitle}</Link>
          </h2>
          <Badge tone={meta.tone}>{meta.label}</Badge>
        </div>

        <div className="meta">
          {task.advertiserHandle ? (
            <Link to={getProfilePath(task.advertiserHandle)}>{task.advertiserName}</Link>
          ) : (
            <span>{task.advertiserName}</span>
          )}
          <PlatformBadge platform={task.platform} name={task.platformName} />
          {showDeadline && <span>{formatDeadlineLeft(task.deadline)}</span>}
        </div>

        <p>{task.disputeReason ? `You reported: ${task.disputeReason}` : meta.summary}</p>

        {hasDetails && (
          <details className="task-details">
            <summary>Details</summary>
            <div>
              {canRetry && <AiCheckResult check={task.aiCheck} />}
              {task.feedback && !task.disputeReason && (
                <p>
                  <strong>{task.advertiserName}:</strong> {task.feedback}
                </p>
              )}
              {task.proofUrl && (
                <a href={task.proofUrl} target="_blank" rel="noopener noreferrer" className="link task-proof">
                  <span className="truncate">{task.proofUrl.replace(/^https?:\/\//, '')}</span>
                  <ExternalLink size={13} />
                </a>
              )}
              {task.proofFileName && (
                <span className="task-proof">
                  <FileImage size={14} />
                  <span className="truncate">{task.proofFileName}</span>
                </span>
              )}
              {task.claimTxHash && <TxHash hash={task.claimTxHash} />}
              {task.updatedAt && <p className="muted small">Updated {formatRelativeTime(task.updatedAt)}</p>}
            </div>
          </details>
        )}
      </div>

      <div className="task-side">
        <div className="task-amount">
          <p className="task-reward num">{formatTokens(task.reward)}</p>
          <LocalValue tokens={task.reward} />
        </div>
        {canSubmit && (
          <button type="button" className="btn btn-primary btn-sm" onClick={() => onSubmitProof(task)}>
            Submit proof
          </button>
        )}
        {canRetry && (
          <button type="button" className="btn btn-primary btn-sm" onClick={() => onSubmitProof(task)}>
            Resubmit proof
          </button>
        )}
        {canClaim && (
          <button type="button" className="btn btn-primary btn-sm" onClick={() => onClaimReward(task)}>
            Claim reward
          </button>
        )}
        {canDispute && (
          <button type="button" className="btn btn-quiet btn-sm" onClick={() => onOpenDispute(task)}>
            Open dispute
          </button>
        )}
        {isPaid && !reviewed && task.advertiserHandle && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onReview(task)}>
            Leave a review
          </button>
        )}
        {!isPaid && !canRetry && task.campaignId && (
          <Link
            to={`${ROUTES.MESSAGES}?campaign=${encodeURIComponent(task.campaignId)}`}
            className="btn btn-quiet btn-sm"
          >
            Message
          </Link>
        )}
      </div>
    </li>
  );
}
