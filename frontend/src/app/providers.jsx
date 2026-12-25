import { Suspense, lazy, useEffect } from 'react';
import { Provider, useDispatch, useSelector } from 'react-redux';
import { APP_CONFIG } from '../config/constants';
import { PageLoader } from '../components';
import { getAuthBridge, isPrivyConfigured, setUnauthorizedHandler } from '../services';
import {
  openAuthModal,
  selectAuth,
  signOut,
  touchActivity,
} from '../features/auth/authSlice';
import { pushToast } from '../features/ui/uiSlice';
import { store } from './store';

// The SDK is large, so it is only downloaded when Privy is in use
const PrivySession = lazy(() => import('../features/auth/PrivySession'));

function SessionMonitor({ children }) {
  const dispatch = useDispatch();
  const { status, lastActivityAt } = useSelector(selectAuth);

  // Wire live 401 expiry responses from apiClient into Redux
  useEffect(() => {
    setUnauthorizedHandler(() => {
      getAuthBridge().logout().catch(() => {});
      dispatch(signOut());
      dispatch(pushToast({ message: 'Your session expired. Please sign in again.', tone: 'warning' }));
      dispatch(openAuthModal());
    });
    return () => setUnauthorizedHandler(null);
  }, [dispatch]);

  // NFR06: 24-hour inactivity expiry
  useEffect(() => {
    if (status !== 'authenticated') return undefined;

    let lastPing = 0;
    const onActivity = () => {
      const now = Date.now();
      if (now - lastPing > 30000) {
        lastPing = now;
        dispatch(touchActivity());
      }
    };

    window.addEventListener('pointerdown', onActivity, { passive: true });
    window.addEventListener('keydown', onActivity, { passive: true });

    const interval = setInterval(() => {
      if (lastActivityAt && Date.now() - lastActivityAt > APP_CONFIG.inactivityTimeoutMs) {
        getAuthBridge().logout().catch(() => {});
        dispatch(signOut());
        dispatch(
          pushToast({
            message: 'Session ended after 24 hours of inactivity.',
            tone: 'warning',
          })
        );
      }
    }, 60000);

    return () => {
      window.removeEventListener('pointerdown', onActivity);
      window.removeEventListener('keydown', onActivity);
      clearInterval(interval);
    };
  }, [status, lastActivityAt, dispatch]);

  return children;
}

export function AppProviders({ children }) {
  const app = <SessionMonitor>{children}</SessionMonitor>;
  return (
    <Provider store={store}>
      {isPrivyConfigured() ? (
        <Suspense fallback={<PageLoader full />}>
          <PrivySession>{app}</PrivySession>
        </Suspense>
      ) : (
        app
      )}
    </Provider>
  );
}
