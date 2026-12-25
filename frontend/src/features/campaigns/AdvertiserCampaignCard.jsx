import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CAMPAIGN_STATUS, ROUTES } from '../../config/constants';
import { Badge } from '../../components';
import { formatDeadlineLeft, formatTokens, getPlatformLabel } from '../../utils/formatters';
import { PlatformIcon } from '../feed/PlatformBadge';
import { getCampaignStatusMeta } from './advertiserHelpers';
import './AdvertiserCampaignCard.css';

export function AdvertiserCampaignCard({
  campaign,
  breakdown,
  onOpenReview,
  onOpenWithdraw,
  onCloseCampaign,
  onDiscardDraft,
}) {
  const [confirming, setConfirming] = useState(false);
  const meta = getCampaignStatusMeta(campaign.status);
  const { counts } = breakdown;

  const isDraft = campaign.status === CAMPAIGN_STATUS.DRAFT;
  const isActive = campaign.status === CAMPAIGN_STATUS.ACTIVE;
  const canWithdraw = breakdown.withdrawable > 0;
  const proofsWaiting = counts.submitted + counts.flagged;
  const waiting = counts.pending + proofsWaiting;
  const draftUrl = `${ROUTES.CAMPAIGN_NEW}?draft=${encodeURIComponent(campaign.id)}`;
  const confirm = isDraft
    ? { text: 'Delete this draft?', action: 'Delete draft', run: () => onDiscardDraft(campaign) }
    : {
        text: 'Close this campaign? New creators will not be able to apply.',
        action: 'Close campaign',
        run: () => onCloseCampaign(campaign),
      };

  return (
    <li className="own-campaign">
      <PlatformIcon platform={campaign.platform} size={40} />
      <div className="own-campaign-main">
        <div className="row">
          <h2>
            <Link to={isDraft ? draftUrl : `/campaigns/${campaign.id}`}>{campaign.title}</Link>
          </h2>
          <Badge tone={meta.tone}>{meta.label}</Badge>
        </div>
        <div className="meta num">
          <span className="sr-only">{getPlatformLabel(campaign.platform, campaign.platformName)}</span>
          {isDraft ? (
            <span>
              {campaign.maxParticipants} promoters at {formatTokens(campaign.rewardPerParticipant)}
            </span>
          ) : (
            <>
              <span>
                {breakdown.filledSlots} of {campaign.maxParticipants} promoters joined
              </span>
              <span>{formatTokens(campaign.rewardPerParticipant)} each</span>
            </>
          )}
          {isActive && campaign.deadline && <span>{formatDeadlineLeft(campaign.deadline)}</span>}
        </div>
      </div>

      {confirming ? (
        <div className="own-campaign-foot">
          <span>{confirm.text}</span>
          <div className="row">
            <button type="button" className="btn btn-quiet btn-sm" onClick={() => setConfirming(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => {
                setConfirming(false);
                confirm.run();
              }}
            >
              {confirm.action}
            </button>
          </div>
        </div>
      ) : (
        <div className="own-campaign-foot">
          <span className={waiting > 0 ? 'own-campaign-waiting' : 'muted'}>
            {isDraft
              ? 'Not published yet'
              : waiting > 0
                ? [
                    counts.pending > 0 && `${counts.pending} ${counts.pending === 1 ? 'applicant' : 'applicants'}`,
                    proofsWaiting > 0 && `${proofsWaiting} ${proofsWaiting === 1 ? 'proof' : 'proofs'}`,
                  ]
                    .filter(Boolean)
                    .join(' and ') + ' waiting for you'
                : 'Nothing to review'}
            {counts.disputed > 0 && `, ${counts.disputed} in dispute`}
          </span>
          <div className="row">
            {(isDraft || isActive) && (
              <button type="button" className="btn btn-quiet btn-sm" onClick={() => setConfirming(true)}>
                {isDraft ? 'Delete' : 'Close'}
              </button>
            )}
            {isDraft ? (
              <Link to={draftUrl} className="btn btn-primary btn-sm">
                Continue setup
              </Link>
            ) : (
              <button
                type="button"
                className={`btn btn-sm ${waiting > 0 ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => onOpenReview(campaign, counts.pending === 0 && proofsWaiting > 0 ? 'proofs' : 'applicants')}
              >
                Review
              </button>
            )}
            {canWithdraw && (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => onOpenWithdraw(campaign)}>
                Withdraw {formatTokens(breakdown.withdrawable)}
              </button>
            )}
          </div>
        </div>
      )}
    </li>
  );
}
