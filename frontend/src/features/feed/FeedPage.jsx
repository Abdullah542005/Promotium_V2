import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { FOLLOWER_TIERS, PLATFORMS, REGIONS, ROUTES } from '../../config/constants';
import { BrandStar, EmptyState, ErrorState, Skeleton, Tabs } from '../../components';
import { usePreviewLoading } from '../../utils/usePreviewLoading';
import { openAuthModal, selectCurrentUser, selectIsAuthenticated } from '../auth/authSlice';
import { fetchMyTasks, selectTasksState } from '../tasks/tasksSlice';
import { CampaignCard } from './CampaignCard';
import { evaluateCampaignEligibility } from './eligibility';
import { fetchFeed, resetFeedFilters, selectFeed, setFeedFilter } from './feedSlice';
import { PlatformIcon } from './PlatformBadge';
import './FeedPage.css';

const VIEWS = [
  { id: 'all', label: 'All campaigns' },
  { id: 'matched', label: 'Matched to you' },
];

const toOptions = (items) => items.map((item) => ({ value: item.id, label: item.label }));

const FILTERS = [
  {
    key: 'region',
    label: 'Region',
    options: [{ value: 'all', label: 'All regions' }, ...REGIONS.map((region) => ({ value: region, label: region }))],
  },
  { key: 'followerTier', label: 'Audience size', options: toOptions(FOLLOWER_TIERS) },
];

const FILTER_LABELS = { x: 'X', other: 'Others' };
const PLATFORM_FILTERS = [
  { id: 'all', label: 'All' },
  ...PLATFORMS.map(({ id, label }) => ({ id, label: FILTER_LABELS[id] || label })),
];

function FeedSkeleton() {
  return (
    <div className="feed-grid" role="status" aria-label="Loading campaigns">
      {Array.from({ length: 6 }, (_, idx) => (
        <div key={idx} className="panel panel-body stack">
          <div className="row">
            <Skeleton width="36px" height="36px" circle />
            <Skeleton width="45%" />
          </div>
          <Skeleton width="85%" height="1.2rem" />
          <Skeleton />
          <Skeleton width="65%" />
          <Skeleton height="4rem" />
        </div>
      ))}
    </div>
  );
}

export function FeedPage() {
  const dispatch = useDispatch();
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const currentUser = useSelector(selectCurrentUser);
  const { items, status, error, filters } = useSelector(selectFeed);
  const { items: tasks, status: tasksStatus } = useSelector(selectTasksState);

  const previewLoading = usePreviewLoading();
  const [selectedView, setSelectedView] = useState('all');
  const view = isAuthenticated ? selectedView : 'all';

  useEffect(() => {
    dispatch(fetchFeed({ filters }));
  }, [dispatch, filters, currentUser?.id]);

  // Tasks tell each row whether the member already applied
  useEffect(() => {
    if (isAuthenticated && tasksStatus === 'idle') dispatch(fetchMyTasks());
  }, [isAuthenticated, tasksStatus, dispatch]);

  const campaigns = useMemo(
    () =>
      items
        .map((campaign) => ({
          campaign,
          eligibility: evaluateCampaignEligibility(campaign, isAuthenticated ? currentUser : null, tasks),
        }))
        // The member's own campaigns are under My campaigns
        .filter(({ eligibility }) => eligibility.state !== 'own')
        .filter(({ eligibility }) => view === 'all' || ['eligible', 'applied'].includes(eligibility.state)),
    [items, isAuthenticated, currentUser, tasks, view]
  );

  const hasFilters =
    filters.platform !== 'all' ||
    filters.region !== 'all' ||
    filters.followerTier !== 'any' ||
    Boolean(filters.search.trim());

  // Only the first load shows placeholders. Refining keeps the current rows in place.
  const loading = previewLoading || status === 'idle' || (status === 'loading' && items.length === 0);

  const handleView = (next) => {
    if (next === 'matched' && !isAuthenticated) {
      dispatch(openAuthModal({ redirectTo: ROUTES.HOME }));
      return;
    }
    setSelectedView(next);
  };

  return (
    <div className="page">
      <header className="feed-hero">
        <BrandStar size={260} />
        <div>
          <h1>Find your next paid post</h1>
          <p>Every reward is already locked in escrow. Pick a campaign, post it, get paid.</p>
        </div>
      </header>

      <div className="feed-platforms" role="radiogroup" aria-label="Platform">
        {PLATFORM_FILTERS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={filters.platform === id}
            onClick={() => dispatch(setFeedFilter({ platform: id }))}
          >
            {id !== 'all' && <PlatformIcon platform={id} size={18} />}
            {label}
          </button>
        ))}
      </div>

      <div className="feed-bar">
      <Tabs label="Campaign view" tabs={VIEWS} value={view} onChange={handleView} />
      <div className="feed-filters">
        {FILTERS.map((filter) => (
          <select
            key={filter.key}
            className="input"
            aria-label={filter.label}
            value={filters[filter.key]}
            onChange={(e) => dispatch(setFeedFilter({ [filter.key]: e.target.value }))}
          >
            {filter.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        ))}
        {hasFilters && (
          <button type="button" className="btn btn-quiet" onClick={() => dispatch(resetFeedFilters())}>
            Clear filters
          </button>
        )}
        {!loading && status !== 'failed' && (
          <span className="feed-count num" aria-live="polite">
            {campaigns.length} {campaigns.length === 1 ? 'campaign' : 'campaigns'}
          </span>
        )}
      </div>
      </div>

      {loading ? (
        <FeedSkeleton />
      ) : status === 'failed' ? (
        <ErrorState
          title="Campaigns could not be loaded"
          message={error}
          onRetry={() => dispatch(fetchFeed({ filters }))}
        />
      ) : campaigns.length === 0 ? (
        <EmptyState
          title={view === 'matched' && !hasFilters ? 'No matches yet' : 'No campaigns match'}
          action={
            hasFilters ? (
              <button type="button" className="btn btn-secondary" onClick={() => dispatch(resetFeedFilters())}>
                Clear filters
              </button>
            ) : (
              view === 'matched' && (
                <button type="button" className="btn btn-secondary" onClick={() => setSelectedView('all')}>
                  Show all campaigns
                </button>
              )
            )
          }
        >
          {hasFilters
            ? 'Try a different platform, region or audience size.'
            : view === 'matched'
              ? 'Add your social accounts in Settings so campaigns can be matched to your audience.'
              : 'New campaigns appear here as soon as they are funded.'}
        </EmptyState>
      ) : (
        <ul className="feed-grid" aria-busy={status === 'loading'}>
          {campaigns.map(({ campaign, eligibility }) => (
            <CampaignCard key={campaign.id} campaign={campaign} eligibility={eligibility} />
          ))}
        </ul>
      )}
    </div>
  );
}
