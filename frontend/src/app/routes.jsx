import { Suspense, lazy } from 'react';
import { Link, createBrowserRouter } from 'react-router-dom';
import { APP_BASE, ROUTES } from '../config/constants';
import { AppShell } from '../layouts/AppShell';
import { EmptyState, ErrorScreen, PageLoader } from '../components';
import { LoginPage } from '../features/auth/AuthModal';
import { RequireAuth, RequireCompletedProfile, RequireSupport } from '../features/auth/RouteGuards';

/** Each page is its own chunk. AppShell shows the loader while one downloads. */
const lazyPage = (load, name) => lazy(() => load().then((module) => ({ default: module[name] })));

const FeedPage = lazyPage(() => import('../features/feed/FeedPage'), 'FeedPage');
const CampaignDetailPage = lazyPage(() => import('../features/feed/CampaignDetailPage'), 'CampaignDetailPage');
const CreateCampaignPage = lazyPage(() => import('../features/campaigns/CreateCampaignPage'), 'CreateCampaignPage');
const AdvertiserHubPage = lazyPage(() => import('../features/campaigns/AdvertiserHubPage'), 'AdvertiserHubPage');
const MyTasksPage = lazyPage(() => import('../features/tasks/MyTasksPage'), 'MyTasksPage');
const MessagesPage = lazyPage(() => import('../features/chat/MessagesPage'), 'MessagesPage');
const NotificationsPage = lazyPage(() => import('../features/notifications/NotificationsPage'), 'NotificationsPage');
const ProfilePage = lazyPage(() => import('../features/profile/ProfilePage'), 'ProfilePage');
const WalletPage = lazyPage(() => import('../features/wallet/WalletPage'), 'WalletPage');
const SettingsPage = lazyPage(() => import('../features/settings/SettingsPage'), 'SettingsPage');
const DisputesPage = lazyPage(() => import('../features/disputes/DisputesPage'), 'DisputesPage');
const OnboardingPage = lazyPage(() => import('../features/auth/OnboardingPage'), 'OnboardingPage');

const member = (page) => <RequireCompletedProfile>{page}</RequireCompletedProfile>;

export const router = createBrowserRouter([
  { path: ROUTES.LOGIN, element: <LoginPage />, errorElement: <ErrorScreen /> },
  {
    path: ROUTES.ONBOARDING,
    errorElement: <ErrorScreen />,
    element: (
      <RequireAuth>
        <Suspense fallback={<PageLoader full />}>
          <OnboardingPage />
        </Suspense>
      </RequireAuth>
    ),
  },
  {
    path: '/',
    element: <AppShell />,
    errorElement: <ErrorScreen />,
    children: [
      { index: true, element: <FeedPage /> },
      { path: 'u/:handle', element: <ProfilePage /> },
      { path: 'campaigns/:id', element: <CampaignDetailPage /> },
      { path: 'campaigns/new', element: member(<CreateCampaignPage />) },
      { path: 'campaigns', element: member(<AdvertiserHubPage />) },
      { path: 'tasks', element: member(<MyTasksPage />) },
      { path: 'messages', element: member(<MessagesPage />) },
      { path: 'notifications', element: member(<NotificationsPage />) },
      { path: 'wallet', element: member(<WalletPage />) },
      { path: 'settings', element: member(<SettingsPage />) },
      {
        path: 'support/disputes',
        element: (
          <RequireSupport>
            <DisputesPage />
          </RequireSupport>
        ),
      },
      {
        path: '*',
        element: (
          <EmptyState
            title="Page not found"
            action={
              <Link to={ROUTES.HOME} className="btn btn-primary">
                Browse campaigns
              </Link>
            }
          >
            The link may be out of date, or the page may have moved.
          </EmptyState>
        ),
      },
    ],
  },
], { basename: APP_BASE || '/' });
