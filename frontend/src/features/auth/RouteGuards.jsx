import { Navigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { APP_CONFIG, ROUTES } from '../../config/constants';
import { safeInternalPath } from '../../utils/security';
import { selectAuth, selectIsAuthenticated, selectIsSupport } from './authSlice';

export function RequireAuth({ children }) {
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const location = useLocation();
  if(APP_CONFIG.bypassAuthGuards){
    return children
  }
  if (!isAuthenticated) {
    return (
      <Navigate
        to={ROUTES.LOGIN}
        replace
        state={{ from: safeInternalPath(`${location.pathname}${location.search}`) }}
      />
    );
  }
  return children;
}

export function RequireCompletedProfile({ children }) {
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const { profileCompleted } = useSelector(selectAuth);
  const location = useLocation();

   if(APP_CONFIG.bypassAuthGuards){
    return children
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to={ROUTES.LOGIN}
        replace
        state={{ from: safeInternalPath(`${location.pathname}${location.search}`) }}
      />
    );
  }

  if (!profileCompleted) {
    return <Navigate to={ROUTES.ONBOARDING} replace />;
  }

  return children;
}

export function RequireSupport({ children }) {
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const isSupport = useSelector(selectIsSupport);
  const location = useLocation();

   if(APP_CONFIG.bypassAuthGuards){
    return children
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to={ROUTES.LOGIN}
        replace
        state={{ from: safeInternalPath(`${location.pathname}${location.search}`) }}
      />
    );
  }

  if (!isSupport) {
    return <Navigate to={ROUTES.HOME} replace />;
  }

  return children;
}
