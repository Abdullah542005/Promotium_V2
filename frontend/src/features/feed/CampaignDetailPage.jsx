import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, Check, X } from 'lucide-react';
import { APP_CONFIG, CAMPAIGN_STATUS, PROOF_FORMATS, REVIEW_MODES, ROUTES } from '../../config/constants';
import { Avatar, Badge, EmptyState, ErrorState, LocalValue, Notice, Skeleton, Spinner, TxHash } from '../../components';
import { campaignService } from '../../services/dataServices';
import {
  formatDeadlineLeft,
  formatFollowerRange,
  formatRelativeTime,
  formatTokens,
  getProfilePath,
} from '../../utils/formatters';
import { createInFlightGuard, getSafeErrorMessage } from '../../utils/security';
import { openAuthModal, selectAuth, selectCurrentUser, selectIsAuthenticated } from '../auth/authSlice';
import { fetchMyTasks, selectTasksState } from '../tasks/tasksSlice';
import { pushToast } from '../ui/uiSlice';
import { evaluateCampaignEligibility } from './eligibility';
import { PlatformBadge } from './PlatformBadge';
import { usePreviewLoading } from '../../utils/usePreviewLoading';
import './CampaignDetailPage.css';

function BackLink() {
  return (
    <Link to={ROUTES.HOME} className="back-link">
      <ArrowLeft size={16} />
      All campaigns
    </Link>
  );
}

function DetailSkeleton() {
  return (
    <div className="detail-grid" role="status" aria-label="Loading campaign">
      <div className="panel detail-main">
        <div className="stack">
          <Skeleton width="35%" />
          <Skeleton width="75%" height="1.6rem" />
          <Skeleton />
          <Skeleton width="60%" />
        </div>
        <div className="stack">
          <Skeleton width="30%" height="1rem" />
          <Skeleton width="90%" />
          <Skeleton width="82%" />
          <Skeleton width="86%" />
        </div>
      </div>
      <div className="panel panel-body stack">
        <Skeleton width="50%" height="1.8rem" />
        <Skeleton />
        <Skeleton />
        <Skeleton height="38px" />
      </div>
    </div>
  );
}

function CampaignDetail({ id }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const { profileCompleted } = useSelector(selectAuth);
  const currentUser = useSelector(selectCurrentUser);
  const { items: tasks, status: tasksStatus } = useSelector(selectTasksState);

  const viewer = isAuthenticated ? currentUser : null;
  const previewLoading = usePreviewLoading();
  const [request, setRequest] = useState({ status: 'loading', campaign: null, error: '' });
  const [attempt, setAttempt] = useState(0);
  const [joinState, setJoinState] = useState('idle'); // idle | sending | sent
  const [runOnce] = useState(createInFlightGuard);

  useEffect(() => {
    let active = true;
    campaignService
      .getById(id, viewer)
      .then((campaign) => {
        if (active) setRequest({ status: 'ready', campaign: campaign || null, error: '' });
      })
      .catch((err) => {
        if (!active) return;
        setRequest({
          status: 'failed',
          campaign: null,
          error: getSafeErrorMessage(err, 'Something interrupted the request.'),
        });
      });
    return () => {
      active = false;
    };
  }, [id, attempt, viewer]);

  useEffect(() => {
    if (isAuthenticated && tasksStatus === 'idle') dispatch(fetchMyTasks());
  }, [isAuthenticated, tasksStatus, dispatch]);

  const { campaign } = request;
  const eligibility = useMemo(
    () => evaluateCampaignEligibility(campaign, isAuthenticated ? currentUser : null, tasks),
    [campaign, isAuthenticated, currentUser, tasks]
  );

  const handleJoin = async () => {
    if (!isAuthenticated) {
      dispatch(openAuthModal({ redirectTo: `/campaigns/${id}` }));
      return;
    }
    if (!profileCompleted) {
      navigate(ROUTES.ONBOARDING);
      return;
    }
    if (APP_CONFIG.useStaticData) {
      setJoinState('sent');
      return;
    }
    setJoinState('sending');
    try {
      await runOnce(`join:${id}`, () => campaignService.requestToJoin(id));
      setJoinState('sent');
    } catch (err) {
      setJoinState('idle');
      dispatch(pushToast({ message: getSafeErrorMessage(err, 'Your request could not be sent.'), tone: 'danger' }));
    }
  };

  if (previewLoading || request.status === 'loading') return <DetailSkeleton />;

  if (request.status === 'failed') {
    return (
      <ErrorState
        title="This campaign could not be loaded"
        message={request.error}
        onRetry={() => {
          setRequest({ status: 'loading', campaign: null, error: '' });
          setAttempt((n) => n + 1);
        }}
      />
    );
  }

  if (!campaign) {
    return (
      <EmptyState
        title="Campaign not found"
        action={
          <Link to={ROUTES.HOME} className="btn btn-primary">
            Browse campaigns
          </Link>
        }
      >
        It may have been removed, or the link may be out of date.
      </EmptyState>
    );
  }

  const steps = (campaign.instructions || '')
    .split('\n')
    .map((line) => line.replace(/^\d+\.\s*/, '').trim())
    .filter(Boolean);
  const filledPct = campaign.slots > 0 ? Math.min(100, (campaign.acceptedCount / campaign.slots) * 100) : 0;
  const proofLabel = PROOF_FORMATS.find((f) => f.id === campaign.proofFormat)?.label || 'Link or screenshot';

  const requirements = [
    ['Audience', formatFollowerRange(campaign.minFollowers, campaign.maxFollowers)],
    ['Region', campaign.region],
    ['Proof', proofLabel],
    ['Approval', campaign.reviewMode === REVIEW_MODES.AUTO ? 'Automatic when checks pass' : 'Reviewed by the advertiser'],
  ];

  return (
    <div className="detail-grid">
      <article className="panel detail-main">
        <header>
          <div className="meta detail-meta">
            <PlatformBadge platform={campaign.platform} name={campaign.platformName} />
            <span>Posted {formatRelativeTime(campaign.createdAt)}</span>
            {campaign.status !== CAMPAIGN_STATUS.ACTIVE && (
              <span style={{ textTransform: 'capitalize' }}>{campaign.status}</span>
            )}
          </div>
          <h1 className="page-title">{campaign.title}</h1>
          <p className="detail-lead">{campaign.description}</p>
          <div className="detail-advertiser">
            <Avatar name={campaign.creator?.displayName} initials={campaign.creator?.avatarInitials} />
            <div>
              <p>
                <Link to={getProfilePath(campaign.creator?.handle)}>
                  <strong>{campaign.creator?.displayName}</strong>
                </Link>
                {campaign.creator?.verified && (
                  <BadgeCheck size={16} role="img" aria-label="Verified advertiser" />
                )}
              </p>
              <p className="muted">{campaign.creator?.handle}</p>
            </div>
          </div>
        </header>

        <section>
          <h2 className="section-title">What to do</h2>
          <ol className="detail-steps">
            {steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>

        <section>
          <h2 className="section-title">Requirements</h2>
          <dl className="detail-specs">
            {requirements.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </article>

      <aside className="detail-aside">
        <section className="panel panel-body stack">
          <div>
            <p className="detail-reward num">{formatTokens(campaign.rewardPerParticipant)}</p>
            <p className="muted">
              <LocalValue tokens={campaign.rewardPerParticipant} className="" /> for each approved post
            </p>
          </div>

          <div>
            <div className="row-between detail-slots num">
              <span>
                {campaign.remainingSlots} of {campaign.slots} slots open
              </span>
              <span>{formatDeadlineLeft(campaign.deadline)}</span>
            </div>
            <div className="progress" aria-hidden="true">
              <span style={{ width: `${filledPct}%` }} />
            </div>
          </div>

          {joinState === 'sent' ? (
            <Notice tone="success" title="Request sent">
              {APP_CONFIG.useStaticData
                ? 'This is a preview, so the request was not saved.'
                : 'You will be notified when the advertiser responds.'}
            </Notice>
          ) : eligibility.state === 'own' ? (
            <Link to={ROUTES.CAMPAIGNS_MANAGE} className="btn btn-primary">
              Manage campaign
            </Link>
          ) : eligibility.state === 'applied' ? (
            <>
              <div className="row-between">
                <span>Your status</span>
                <Badge tone={eligibility.tone}>{eligibility.label}</Badge>
              </div>
              <Link to={ROUTES.TASKS} className="btn btn-primary">
                Open in My campaigns
              </Link>
              <Link to={`${ROUTES.MESSAGES}?campaign=${encodeURIComponent(campaign.id)}`} className="btn btn-secondary">
                Message advertiser
              </Link>
            </>
          ) : eligibility.eligible ? (
            <button type="button" className="btn btn-primary" disabled={joinState === 'sending'} onClick={handleJoin}>
              {joinState === 'sending' && <Spinner />}
              {isAuthenticated ? 'Request to join' : 'Sign in to apply'}
            </button>
          ) : (
            <Notice title={eligibility.label}>
              {eligibility.state === 'ineligible'
                ? 'Your profile does not meet every requirement below.'
                : 'This campaign is no longer accepting requests.'}
            </Notice>
          )}

          <dl className="rows">
            <div>
              <dt>Held in escrow</dt>
              <dd>
                {formatTokens(campaign.escrow?.totalLocked ?? campaign.slots * campaign.rewardPerParticipant)}
              </dd>
            </div>
            {campaign.escrowTxHash && (
              <div>
                <dt>Transaction</dt>
                <dd>
                  <TxHash hash={campaign.escrowTxHash} />
                </dd>
              </div>
            )}
          </dl>
        </section>

        {isAuthenticated && eligibility.checks.length > 0 && (
          <section className="panel panel-body">
            <h2 className="section-title">Your eligibility</h2>
            <ul className="detail-checks">
              {eligibility.checks.map((check) => (
                <li key={check.id} data-passed={check.passed}>
                  {check.passed ? <Check size={16} aria-label="Met" /> : <X size={16} aria-label="Not met" />}
                  {check.label}
                </li>
              ))}
            </ul>
            {eligibility.state === 'ineligible' && (
              <Link to={ROUTES.SETTINGS} className="link">
                Update your profile
              </Link>
            )}
          </section>
        )}
      </aside>
    </div>
  );
}

export function CampaignDetailPage() {
  const { id } = useParams();
  return (
    <div className="page">
      <BackLink />
      <CampaignDetail key={id} id={id} />
    </div>
  );
}
