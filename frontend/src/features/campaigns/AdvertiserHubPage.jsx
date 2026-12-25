import { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { APP_CONFIG, APPLICATION_STATUS, CAMPAIGN_STATUS, ROUTES } from '../../config/constants';
import { EmptyState, ErrorState, ListSkeleton, Stats, Tabs } from '../../components';
import { campaignService } from '../../services/dataServices';
import { formatTokens } from '../../utils/formatters';
import { useLocalValue } from '../../utils/useLocalValue';
import { createInFlightGuard, getSafeErrorMessage } from '../../utils/security';
import { selectCurrentUser } from '../auth/authSlice';
import { pushToast } from '../ui/uiSlice';
import { AdvertiserCampaignCard } from './AdvertiserCampaignCard';
import { CAMPAIGN_TABS, computeEscrowBreakdown, normalizeCampaign, normalizeQueueItem } from './advertiserHelpers';
import { fetchMyCampaigns, selectCampaignsState } from './campaignsSlice';
import { MyCampaignsHeader } from './MyCampaignsHeader';
import { ReviewDrawer } from './ReviewDrawer';
import { WithdrawEscrowModal } from './WithdrawEscrowModal';
import { usePreviewLoading } from '../../utils/usePreviewLoading';

const NOT_AVAILABLE = 'This action is not available yet.';

// Each review decision: resulting status, live service method, confirmation
const REVIEW_ACTIONS = {
  accept: [APPLICATION_STATUS.ACCEPTED, 'acceptApplication', (name) => `${name} was accepted.`],
  decline: [APPLICATION_STATUS.REJECTED, 'rejectApplication', (name) => `${name}'s request was declined.`],
  approve: [APPLICATION_STATUS.APPROVED, 'approveProof', (name) => `${name}'s proof was approved.`],
  flag: [APPLICATION_STATUS.FLAGGED, 'flagProof', (name) => `${name} was asked to fix their proof.`],
  dispute: [APPLICATION_STATUS.DISPUTED, 'disputeProof', () => 'The proof was sent to support.'],
};

export function AdvertiserHubPage() {
  const dispatch = useDispatch();
  const currentUser = useSelector(selectCurrentUser);
  const { items, requestsByCampaign, submissionsByCampaign, status, error } = useSelector(selectCampaignsState);

  const toLocal = useLocalValue();
  const previewLoading = usePreviewLoading();
  const [activeTab, setActiveTab] = useState('all');
  // Preview changes live here so the sample data is never modified
  const [campaignOverrides, setCampaignOverrides] = useState({});
  const [queueOverrides, setQueueOverrides] = useState({});
  const [discardedIds, setDiscardedIds] = useState([]);

  const [review, setReview] = useState(null); // { campaignId, tab }
  const [withdrawal, setWithdrawal] = useState(null); // figures frozen when the dialog opens
  const [busyItemId, setBusyItemId] = useState('');
  const [runOnce] = useState(createInFlightGuard);

  const campaigns = useMemo(
    () =>
      items
        .filter((raw) => !discardedIds.includes(String(raw.id)))
        .map((raw) => {
          const campaign = normalizeCampaign(raw, campaignOverrides[raw.id]);
          const queue = [...(requestsByCampaign[raw.id] || []), ...(submissionsByCampaign[raw.id] || [])].map((item) =>
            normalizeQueueItem(item, queueOverrides[item.id])
          );
          return { campaign, queue, breakdown: computeEscrowBreakdown(campaign, queue) };
        }),
    [items, requestsByCampaign, submissionsByCampaign, campaignOverrides, queueOverrides, discardedIds]
  );

  const counts = { all: campaigns.length };
  const totals = { escrow: 0, waiting: 0, withdrawable: 0 };
  campaigns.forEach(({ campaign, breakdown }) => {
    counts[campaign.status] = (counts[campaign.status] || 0) + 1;
    if (campaign.status === CAMPAIGN_STATUS.ACTIVE) totals.escrow += breakdown.totalPool - breakdown.claimedTokens;
    totals.waiting += breakdown.counts.needsAction;
    totals.withdrawable += breakdown.withdrawable;
  });

  const loading = previewLoading || status === 'idle' || (status === 'loading' && items.length === 0);
  const visible = campaigns.filter(({ campaign }) => activeTab === 'all' || campaign.status === activeTab);
  const reviewed = review && campaigns.find(({ campaign }) => campaign.id === review.campaignId);

  const notify = (message, tone = 'success') => dispatch(pushToast({ message, tone }));
  const overrideCampaign = (id, changes) =>
    setCampaignOverrides((prev) => ({ ...prev, [id]: { ...prev[id], ...changes } }));

  const handleReviewAction = async (action, item, reason) => {
    if (busyItemId) return;
    const [nextStatus, method, message] = REVIEW_ACTIONS[action];
    setBusyItemId(item.id);
    try {
      await runOnce(`${action}:${item.id}`, async () => {
        if (APP_CONFIG.useStaticData) {
          setQueueOverrides((prev) => ({
            ...prev,
            [item.id]: {
              ...prev[item.id],
              status: nextStatus,
              ...(reason && { [action === 'dispute' ? 'disputeReason' : 'feedback']: reason }),
            },
          }));
          return;
        }
        if (typeof campaignService[method] !== 'function') throw new Error(NOT_AVAILABLE);
        await campaignService[method](item.id, reason ? { reason } : undefined);
        dispatch(fetchMyCampaigns());
      });
      notify(message(item.name));
    } catch (err) {
      notify(getSafeErrorMessage(err, 'That did not go through. Please try again.'), 'danger');
    } finally {
      setBusyItemId('');
    }
  };

  const handleClose = async (campaign) => {
    try {
      if (APP_CONFIG.useStaticData) {
        overrideCampaign(campaign.id, { status: CAMPAIGN_STATUS.CLOSED });
      } else {
        if (typeof campaignService.closeCampaign !== 'function') throw new Error(NOT_AVAILABLE);
        await campaignService.closeCampaign(campaign.id);
        dispatch(fetchMyCampaigns());
      }
      notify('Campaign closed. You can withdraw any unused funds.');
    } catch (err) {
      notify(getSafeErrorMessage(err, 'The campaign could not be closed.'), 'danger');
    }
  };

  const handleDiscardDraft = (campaign) => {
    if (!APP_CONFIG.useStaticData) {
      notify(NOT_AVAILABLE, 'danger');
      return;
    }
    setDiscardedIds((prev) => [...prev, campaign.id]);
    notify('Draft deleted.');
  };

  const handleWithdrawn = async ({ campaignId, amount, txHash, isStatic }) => {
    if (isStatic) {
      overrideCampaign(campaignId, { escrowWithdrawn: true, withdrawnAmount: amount, withdrawTxHash: txHash });
      return txHash;
    }
    if (typeof campaignService.withdrawLeftover !== 'function') throw new Error(NOT_AVAILABLE);
    const result = await campaignService.withdrawLeftover(campaignId);
    dispatch(fetchMyCampaigns());
    return result?.txHash || '';
  };

  const openWithdrawal = (campaign) => {
    setReview(null);
    setWithdrawal(campaigns.find((entry) => entry.campaign.id === campaign.id));
  };

  return (
    <div className="page">
      <MyCampaignsHeader />

      <Stats
        label="Campaigns you created"
        loading={loading}
        items={[
          { label: 'In escrow', value: formatTokens(totals.escrow), note: toLocal(totals.escrow) },
          { label: 'Waiting for you', value: totals.waiting, highlight: totals.waiting > 0 },
          {
            label: 'Can be withdrawn',
            value: formatTokens(totals.withdrawable),
            note: toLocal(totals.withdrawable),
            highlight: totals.withdrawable > 0,
          },
        ]}
      />

      <Tabs
        label="Filter campaigns"
        tabs={CAMPAIGN_TABS}
        value={activeTab}
        counts={loading ? undefined : counts}
        onChange={setActiveTab}
      />

      {loading ? (
        <ListSkeleton rows={3} avatar={false} label="Loading campaigns" />
      ) : status === 'failed' ? (
        <ErrorState
          title="Your campaigns could not be loaded"
          message={error}
          onRetry={() => dispatch(fetchMyCampaigns())}
        />
      ) : visible.length === 0 ? (
        <EmptyState
          title={activeTab === 'all' ? 'You have not created a campaign yet' : `No ${activeTab} campaigns`}
          action={
            activeTab === 'all' && (
              <Link to={ROUTES.CAMPAIGN_NEW} className="btn btn-primary">
                Create campaign
              </Link>
            )
          }
        >
          {activeTab === 'all' && 'Write a brief, set the reward and fund it. Creators can then apply.'}
        </EmptyState>
      ) : (
        <ul className="panel">
          {visible.map(({ campaign, breakdown }) => (
            <AdvertiserCampaignCard
              key={campaign.id}
              campaign={campaign}
              breakdown={breakdown}
              onOpenReview={(c, tab) => setReview({ campaignId: c.id, tab })}
              onOpenWithdraw={openWithdrawal}
              onCloseCampaign={handleClose}
              onDiscardDraft={handleDiscardDraft}
            />
          ))}
        </ul>
      )}

      {reviewed && (
        <ReviewDrawer
          campaign={reviewed.campaign}
          breakdown={reviewed.breakdown}
          items={reviewed.queue}
          initialTab={review.tab}
          busyItemId={busyItemId}
          onClose={() => setReview(null)}
          onAction={handleReviewAction}
        />
      )}

      {withdrawal && (
        <WithdrawEscrowModal
          campaign={withdrawal.campaign}
          breakdown={withdrawal.breakdown}
          walletAddress={currentUser?.walletAddress || ''}
          onClose={() => setWithdrawal(null)}
          onWithdrawn={handleWithdrawn}
        />
      )}
    </div>
  );
}
