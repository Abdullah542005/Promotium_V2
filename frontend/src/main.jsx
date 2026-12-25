import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/global.css';
import { PageLoader } from './components';
import { APP_BASE } from './config/constants';
import { initCurrency } from './utils/currency';
import { initTheme } from './utils/theme';

initTheme();
initCurrency();

// Landing page at /, app under APP_BASE. Each downloads only its own code.
const { pathname, search } = window.location;
const isLanding = pathname === '/';
const isApp = pathname === APP_BASE || pathname.startsWith(`${APP_BASE}/`);

if (isLanding || isApp) {
  const Root = lazy(() => (isLanding ? import('./features/landing/LandingPage') : import('./App')));
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <Suspense fallback={<PageLoader full />}>
        <Root />
      </Suspense>
    </StrictMode>
  );
} else {
  // Links from before the app moved under APP_BASE. Unknown pages get the app's "not found" screen.
  window.location.replace(`${APP_BASE}${pathname}${search}`);
}
