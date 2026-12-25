import { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { APP_CONFIG, APPLICATION_STATUS, ROUTES } from '../../config/constants';
import { EmptyState, ErrorState, ListSkeleton, Stats, Tabs } from '../../components';
import { taskService } from '../../services/dataServices';
import { formatTokens } from '../../utils/formatters';
import { useLocalValue } from '../../utils/useLocalValue';
import { selectCurrentUser } from '../auth/authSlice';
import { MyCampaignsHeader } from '../campaigns/MyCampaignsHeader';
import { fetchFeed, selectFeed } from '../feed/feedSlice';
import { ReviewModal } from '../reviews/ReviewModal';
import { selectAddedReviews } from '../reviews/reviewsSlice';
import { pushToast } from '../ui/uiSlice';
import { ClaimRewardModal } from './ClaimRewardModal';
import { DisputeModal } from './DisputeModal';
import { ProofSubmitModal } from './ProofSubmitModal';
import { TaskCard } from './TaskCard';
import { TASK_TABS, normalizeTask } from './taskHelpers';
import { fetchMyTasks, selectTasksState } from './tasksSlice';
import { usePreviewLoading } from '../../utils/usePreviewLoading';

const inTab = (task, tab) => !tab.statuses || tab.statuses.includes(task.status);
const sumRewards = (tasks, status) =>
  tasks.reduce((sum, task) => (task.status === status ? sum + task.reward : sum), 0);

export function MyTasksPage() {
  const dispatch = useDispatch();
  const currentUser = useSelector(selectCurrentUser);
  const { items: rawTasks, status, error } = useSelector(selectTasksState);
  const { items: feedItems, status: feedStatus } = useSelector(selectFeed);

  const addedReviews = useSelector(selectAddedReviews);
  const toLocal = useLocalValue();
  const previewLoading = usePreviewLoading();
  const [activeTab, setActiveTab] = useState('all');
  // Preview changes live here so the sample data is never modified
  const [overrides, setOverrides] = useState({});
  const [dialog, setDialog] = useState(null); // { type: 'proof' | 'claim' | 'dispute' | 'review', task }
  const previewUrlsRef = useRef([]);

  // Campaigns supply deadlines and proof requirements
  useEffect(() => {
    if (feedStatus === 'idle') dispatch(fetchFeed({}));
  }, [feedStatus, dispatch]);

  useEffect(() => {
    const urls = previewUrlsRef.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const tasks = useMemo(() => {
    const campaigns = new Map(feedItems.map((c) => [c.id, c]));
    return rawTasks.map((raw) => normalizeTask(raw, campaigns, overrides[raw.id]));
  }, [rawTasks, feedItems, overrides]);

  const counts = Object.fromEntries(
    TASK_TABS.map((tab) => [tab.id, tasks.filter((task) => inTab(task, tab)).length])
  );
  const visible = tasks.filter((task) => inTab(task, TASK_TABS.find((tab) => tab.id === activeTab)));
  const earned = sumRewards(tasks, APPLICATION_STATUS.CLAIMED);
  const ready = sumRewards(tasks, APPLICATION_STATUS.APPROVED);
  const loading = previewLoading || status === 'idle' || (status === 'loading' && rawTasks.length === 0);

  const applyPreview = (taskId, changes) =>
    setOverrides((prev) => ({ ...prev, [taskId]: { ...prev[taskId], ...changes } }));
  const closeDialog = () => setDialog(null);

  const handleProofSubmitted = async ({ taskId, isStatic, payload }) => {
    if (isStatic) {
      if (payload.proofPreviewUrl.startsWith('blob:')) previewUrlsRef.current.push(payload.proofPreviewUrl);
      applyPreview(taskId, payload);
    } else {
      if (typeof taskService.submitProof !== 'function') throw new Error('Submitting proof is not available yet.');
      await taskService.submitProof(taskId, payload);
      dispatch(fetchMyTasks());
    }
    closeDialog();
    const flagged = payload.status === APPLICATION_STATUS.FLAGGED;
    dispatch(
      pushToast({
        message: flagged ? 'The automated check found a problem with your proof.' : 'Proof submitted for review.',
        tone: flagged ? 'warning' : 'success',
      })
    );
  };

  const handleClaimed = async ({ taskId, txHash, isStatic }) => {
    if (isStatic) {
      applyPreview(taskId, {
        status: APPLICATION_STATUS.CLAIMED,
        claimTxHash: txHash,
        updatedAt: new Date().toISOString(),
      });
      return txHash;
    }
    if (typeof taskService.claimReward !== 'function') throw new Error('Claiming rewards is not available yet.');
    const result = await taskService.claimReward(taskId);
    dispatch(fetchMyTasks());
    return result?.txHash || '';
  };

  const handleDispute = async (task, reason) => {
    if (APP_CONFIG.useStaticData) {
      applyPreview(task.id, {
        status: APPLICATION_STATUS.DISPUTED,
        disputeReason: reason,
        updatedAt: new Date().toISOString(),
      });
    } else {
      if (typeof taskService.openDispute !== 'function') throw new Error('Opening disputes is not available yet.');
      await taskService.openDispute(task.id, { reason });
      dispatch(fetchMyTasks());
    }
    closeDialog();
    dispatch(pushToast({ message: 'Dispute opened. Support will review it.', tone: 'success' }));
  };

  return (
    <div className="page">
      <MyCampaignsHeader />

      <Stats
        label="Campaigns you joined"
        loading={loading}
        items={[
          { label: 'Ready to claim', value: formatTokens(ready), note: toLocal(ready), highlight: ready > 0 },
          { label: 'Earned', value: formatTokens(earned), note: toLocal(earned) },
          { label: 'Need action', value: counts.action, highlight: counts.action > 0 },
        ]}
      />

      <Tabs
        label="Filter tasks"
        tabs={TASK_TABS}
        value={activeTab}
        counts={loading ? undefined : counts}
        onChange={setActiveTab}
      />

      {loading ? (
        <ListSkeleton avatar={false} label="Loading tasks" />
      ) : status === 'failed' ? (
        <ErrorState
          title="Your tasks could not be loaded"
          message={error}
          onRetry={() => dispatch(fetchMyTasks())}
        />
      ) : visible.length === 0 ? (
        <EmptyState
          title={activeTab === 'all' ? 'You have not joined a campaign yet' : 'Nothing here right now'}
          action={
            activeTab === 'all' && (
              <Link to={ROUTES.HOME} className="btn btn-primary">
                Browse campaigns
              </Link>
            )
          }
        >
          {activeTab === 'all' && 'Apply to a campaign and it will show up here.'}
        </EmptyState>
      ) : (
        <ul className="panel">
          {visible.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              reviewed={addedReviews.some((review) => review.campaignId === task.campaignId)}
              onSubmitProof={(t) => setDialog({ type: 'proof', task: t })}
              onClaimReward={(t) => setDialog({ type: 'claim', task: t })}
              onOpenDispute={(t) => setDialog({ type: 'dispute', task: t })}
              onReview={(t) => setDialog({ type: 'review', task: t })}
            />
          ))}
        </ul>
      )}

      {dialog?.type === 'proof' && (
        <ProofSubmitModal task={dialog.task} onClose={closeDialog} onSubmitted={handleProofSubmitted} />
      )}
      {dialog?.type === 'claim' && (
        <ClaimRewardModal
          task={dialog.task}
          walletAddress={currentUser?.walletAddress || ''}
          onClose={closeDialog}
          onClaimed={handleClaimed}
        />
      )}
      {dialog?.type === 'review' && (
        <ReviewModal
          job={{
            campaignId: dialog.task.campaignId,
            campaignTitle: dialog.task.campaignTitle,
            name: dialog.task.advertiserName,
            handle: dialog.task.advertiserHandle,
            authorRole: 'promoter',
          }}
          onClose={closeDialog}
        />
      )}
      {dialog?.type === 'dispute' && (
        <DisputeModal task={dialog.task} onClose={closeDialog} onSubmit={handleDispute} />
      )}
    </div>
  );
}
