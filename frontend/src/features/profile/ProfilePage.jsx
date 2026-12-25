import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useParams } from 'react-router-dom';
import { BadgeCheck, CalendarDays, Globe, MapPin, Star } from 'lucide-react';
import { APPLICATION_STATUS, ROUTES } from '../../config/constants';
import {
  Avatar,
  BrandStar,
  CopyButton,
  EmptyState,
  ErrorState,
  ListSkeleton,
  Skeleton,
  Tabs,
} from '../../components';
import { profileService, reviewService } from '../../services/dataServices';
import { formatCompactCount, getPlatformLabel } from '../../utils/formatters';
import { getSafeErrorMessage } from '../../utils/security';
import { usePreviewLoading } from '../../utils/usePreviewLoading';
import { selectCurrentUser, selectIsAuthenticated } from '../auth/authSlice';
import { fetchMyCampaigns, selectCampaignsState } from '../campaigns/campaignsSlice';
import { CampaignCard } from '../feed/CampaignCard';
import { evaluateCampaignEligibility } from '../feed/eligibility';
import { PlatformIcon } from '../feed/PlatformBadge';
import { ReviewList, ReviewSummary } from '../reviews/ReviewList';
import { ReviewModal } from '../reviews/ReviewModal';
import { selectAddedReviews } from '../reviews/reviewsSlice';
import { fetchMyTasks, selectTasksState } from '../tasks/tasksSlice';
import { getSocialUrl, toPublicProfile } from './profileHelpers';
import './ProfilePage.css';

const toKey = (handle) => String(handle || '').replace(/^@/, '').toLowerCase();

/** A paid campaign the viewer shared with this member and has not reviewed yet. */
function findReviewableJob({ profile, tasks, campaigns, submissionsByCampaign, reviews, viewerHandle }) {
  const key = toKey(profile.handle);
  const name = profile.displayName;
  const jobs = tasks
    .filter((task) => task.status === APPLICATION_STATUS.CLAIMED && toKey(task.advertiserHandle) === key)
    .map(({ campaignId, campaignTitle }) => ({ campaignId, campaignTitle, authorRole: 'promoter' }));

  Object.values(submissionsByCampaign)
    .flat()
    .filter((item) => item.status === APPLICATION_STATUS.CLAIMED && toKey(item.participantHandle) === key)
    .forEach(({ campaignId }) => {
      const campaign = campaigns.find((entry) => entry.id === campaignId);
      if (campaign) jobs.push({ campaignId, campaignTitle: campaign.title, authorRole: 'advertiser' });
    });

  const job = jobs.find(
    ({ campaignId, campaignTitle }) =>
      !reviews.some(
        (review) =>
          toKey(review.author.handle) === toKey(viewerHandle) &&
          (review.campaignId === campaignId || review.campaignTitle === campaignTitle)
      )
  );
  return job && { ...job, name, handle: profile.handle };
}

function ProfileSkeleton() {
  return (
    <div className="page" role="status" aria-label="Loading profile">
      <div className="panel profile-head">
        <div className="profile-cover" />
        <div className="profile-id">
          <Skeleton width="96px" height="96px" circle />
          <div className="stack profile-id-text">
            <Skeleton width="200px" height="1.5rem" />
            <Skeleton width="320px" />
          </div>
        </div>
      </div>
      <ListSkeleton rows={3} />
    </div>
  );
}

function Profile({ handle }) {
  const dispatch = useDispatch();
  const currentUser = useSelector(selectCurrentUser);
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const { items: tasks, status: tasksStatus } = useSelector(selectTasksState);
  const { items: myCampaigns, submissionsByCampaign, status: campaignsStatus } = useSelector(selectCampaignsState);
  const addedReviews = useSelector(selectAddedReviews);
  const previewLoading = usePreviewLoading();

  const viewer = isAuthenticated ? currentUser : null;
  const isOwn = Boolean(viewer) && toKey(viewer.handle) === handle;
  const [request, setRequest] = useState({ status: 'loading', data: null, error: '' });
  const [attempt, setAttempt] = useState(0);
  const [tab, setTab] = useState('posts');
  const [reviewing, setReviewing] = useState(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      // The session already holds the newest copy of your own profile
      const person = isOwn ? viewer : await profileService.getByHandle(handle);
      if (!person) return null;
      const [posts, reviews] = await Promise.all([
        profileService.getPosts(person.id, handle, viewer),
        reviewService.listFor(handle, isOwn),
      ]);
      return { person, posts, reviews };
    };
    load()
      .then((data) => active && setRequest({ status: 'ready', data, error: '' }))
      .catch((err) => active && setRequest({ status: 'failed', data: null, error: getSafeErrorMessage(err, '') }));
    return () => {
      active = false;
    };
  }, [handle, isOwn, viewer, attempt]);

  useEffect(() => {
    if (!isAuthenticated) return;
    if (tasksStatus === 'idle') dispatch(fetchMyTasks());
    if (campaignsStatus === 'idle') dispatch(fetchMyCampaigns());
  }, [isAuthenticated, tasksStatus, campaignsStatus, dispatch]);

  const { data } = request;
  const profile = useMemo(() => toPublicProfile(data?.person), [data]);

  if (previewLoading || request.status === 'loading') return <ProfileSkeleton />;

  if (request.status === 'failed') {
    return (
      <ErrorState
        title="This profile could not be loaded"
        message={request.error}
        onRetry={() => {
          setRequest({ status: 'loading', data: null, error: '' });
          setAttempt((n) => n + 1);
        }}
      />
    );
  }

  if (!profile) {
    return (
      <EmptyState
        title="Profile not found"
        action={
          <Link to={ROUTES.HOME} className="btn btn-primary">
            Browse campaigns
          </Link>
        }
      >
        Nobody on Promotium uses @{handle}.
      </EmptyState>
    );
  }

  const { credibility, socialHandles, website } = profile;
  const reach = socialHandles.reduce((sum, account) => sum + account.followers, 0);
  const reviews = [...addedReviews.filter((review) => toKey(review.subjectHandle) === handle), ...data.reviews];
  const average = reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0;
  const job =
    viewer && !isOwn
      ? findReviewableJob({
          profile,
          tasks,
          campaigns: myCampaigns,
          submissionsByCampaign,
          reviews,
          viewerHandle: viewer.handle,
        })
      : null;

  return (
    <div className="page">
      <header className="panel profile-head">
        <div className="profile-cover">
          <BrandStar size={260} />
        </div>
        <div className="profile-id">
          <Avatar size="lg" name={profile.displayName} initials={profile.avatarInitials} src={profile.avatarUrl} />
          <div className="profile-id-text">
            <h1 className="page-title">
              {profile.displayName}
              {profile.verified && <BadgeCheck size={22} role="img" aria-label="Verified advertiser" />}
            </h1>
            <p className="muted">{profile.handle}</p>
            {(socialHandles.length > 0 || website) && (
              <ul className="profile-links">
                {socialHandles.map((account) => {
                  const label = `${getPlatformLabel(account.platform)}, ${formatCompactCount(account.followers)} followers`;
                  return (
                    <li key={account.platform}>
                      <a
                        href={getSocialUrl(account)}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={label}
                        title={label}
                      >
                        <PlatformIcon platform={account.platform} size={32} />
                      </a>
                    </li>
                  );
                })}
                {website && (
                  <li>
                    <a
                      href={website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="profile-website"
                      aria-label="Website"
                      title={website.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                    >
                      <Globe size={18} aria-hidden="true" />
                    </a>
                  </li>
                )}
              </ul>
            )}
          </div>
          <div className="row">
            <CopyButton value={window.location.href}>Copy link</CopyButton>
            {isOwn && (
              <Link to={ROUTES.SETTINGS} className="btn btn-primary btn-sm">
                Edit profile
              </Link>
            )}
            {job && (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setReviewing(job)}>
                Write a review
              </button>
            )}
          </div>
        </div>
        <div className="profile-about">
          {profile.bio && <p>{profile.bio}</p>}
          <div className="profile-facts">
            {profile.region && (
              <span>
                <MapPin size={16} aria-hidden="true" />
                {profile.region}
              </span>
            )}
            {profile.joinedAt && (
              <span>
                <CalendarDays size={16} aria-hidden="true" />
                Joined {new Date(profile.joinedAt).toLocaleDateString([], { month: 'long', year: 'numeric' })}
              </span>
            )}
          </div>
          <ul className="profile-counts num">
            {reviews.length > 0 && (
              <li>
                <button type="button" onClick={() => setTab('reviews')}>
                  <Star size={16} aria-hidden="true" />
                  <strong>{average.toFixed(1)}</strong> rating
                </button>
              </li>
            )}
            {reach > 0 && (
              <li>
                <strong>{formatCompactCount(reach)}</strong> followers
              </li>
            )}
            {credibility?.completedTasks > 0 && (
              <>
                <li>
                  <strong>{credibility.completedTasks}</strong> jobs completed
                </li>
                <li>
                  <strong>{credibility.approvalRate}%</strong> approved
                </li>
              </>
            )}
          </ul>
        </div>
      </header>

      <Tabs
        label="Profile"
        tabs={[
          { id: 'posts', label: 'Posts' },
          { id: 'reviews', label: 'Reviews' },
        ]}
        counts={{ posts: data.posts.length, reviews: reviews.length }}
        value={tab}
        onChange={setTab}
      />

      {tab === 'posts' ? (
        data.posts.length > 0 ? (
          <ul className="feed-grid">
            {data.posts.map((campaign) => (
              <CampaignCard
                key={campaign.id}
                campaign={campaign}
                eligibility={evaluateCampaignEligibility(campaign, viewer, tasks)}
              />
            ))}
          </ul>
        ) : (
          <EmptyState
            title="No posts yet"
            action={
              isOwn && (
                <Link to={ROUTES.CAMPAIGN_NEW} className="btn btn-primary">
                  Create campaign
                </Link>
              )
            }
          >
            {isOwn ? 'Campaigns you publish appear here.' : `${profile.displayName} has not published a campaign.`}
          </EmptyState>
        )
      ) : reviews.length > 0 ? (
        <section className="panel">
          <ReviewSummary reviews={reviews} average={average} />
          <ReviewList reviews={reviews} />
        </section>
      ) : (
        <EmptyState title="No reviews yet">Reviews come from people who finished a campaign together.</EmptyState>
      )}

      {reviewing && <ReviewModal job={reviewing} onClose={() => setReviewing(null)} />}
    </div>
  );
}

export function ProfilePage() {
  const handle = useParams().handle.replace(/^@/, '').toLowerCase();
  return <Profile key={handle} handle={handle} />;
}
