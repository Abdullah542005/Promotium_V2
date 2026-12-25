import { Suspense, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Compass,
  LogIn,
  LogOut,
  Megaphone,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings,
  ShieldAlert,
  User,
  Wallet,
} from 'lucide-react';
import { APP_CONFIG, ROUTES } from '../config/constants';
import { Avatar, BrandMark, CopyButton, Modal, PageLoader, ToastStack } from '../components';
import { AuthModal } from '../features/auth/AuthModal';
import {
  openAuthModal,
  selectCurrentUser,
  selectIsAuthenticated,
  selectIsSupport,
  selectIsTestUser,
} from '../features/auth/authSlice';
import { useSignOut } from '../features/auth/useSignOut';
import { selectFeed, setFeedFilter } from '../features/feed/feedSlice';
import {
  fetchNotifications,
  selectNotificationsState,
  selectUnreadNotificationsCount,
} from '../features/notifications/notificationsSlice';
import { saveRailPreference, selectUiState, toggleRailExpanded } from '../features/ui/uiSlice';
import { formatTokens, getProfilePath, maskWalletAddress } from '../utils/formatters';
import { RightRail } from './RightRail';
import { TopbarAccount } from './TopbarAccount';
import './AppShell.css';

const NAV_ITEMS = [
  { to: ROUTES.HOME, label: 'Browse', icon: Compass, end: true },
  { to: ROUTES.CAMPAIGNS_MANAGE, label: 'My campaigns', icon: Megaphone, end: true, also: ROUTES.TASKS },
  { to: ROUTES.MESSAGES, label: 'Messages', icon: MessageSquare },
  { to: ROUTES.WALLET, label: 'Wallet', icon: Wallet },
];

const MOBILE_ITEMS = [
  { to: ROUTES.HOME, label: 'Browse', icon: Compass, end: true },
  { to: ROUTES.CAMPAIGNS_MANAGE, label: 'Campaigns', icon: Megaphone, end: true, also: ROUTES.TASKS },
  { to: ROUTES.CAMPAIGN_NEW, label: 'Create', icon: Plus },
  { to: ROUTES.MESSAGES, label: 'Messages', icon: MessageSquare },
];

// Every other page has its own side column or needs the full width.
const RIGHT_RAIL_ROUTES = [ROUTES.HOME, ROUTES.TASKS, ROUTES.CAMPAIGNS_MANAGE, ROUTES.NOTIFICATIONS];

export function AppShell() {
  const dispatch = useDispatch();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const signOut = useSignOut();

  const isAuthenticated = useSelector(selectIsAuthenticated);
  const isSupport = useSelector(selectIsSupport) || APP_CONFIG.bypassAuthGuards;
  const isTestUser = useSelector(selectIsTestUser);
  const user = useSelector(selectCurrentUser);
  const { filters } = useSelector(selectFeed);
  const { railExpanded } = useSelector(selectUiState);
  const { status: notificationStatus } = useSelector(selectNotificationsState);
  const unreadCount = useSelector(selectUnreadNotificationsCount);

  const [accountSheetOpen, setAccountSheetOpen] = useState(false);

  useEffect(() => {
    if (isAuthenticated && notificationStatus === 'idle') dispatch(fetchNotifications());
  }, [isAuthenticated, notificationStatus, dispatch]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  const showRightRail = RIGHT_RAIL_ROUTES.includes(pathname);
  const profilePath = user?.handle && getProfilePath(user.handle);
  const navItems = [
    ...NAV_ITEMS,
    ...(isSupport ? [{ to: ROUTES.SUPPORT_DISPUTES, label: 'Disputes', icon: ShieldAlert }] : []),
    ...(profilePath ? [{ to: profilePath, label: 'Profile', icon: User }] : []),
    { to: ROUTES.SETTINGS, label: 'Settings', icon: Settings },
  ];
  const token = user?.assets?.find((asset) => asset.symbol === APP_CONFIG.tokenSymbol);
  const closeSheet = () => setAccountSheetOpen(false);

  const handleToggleRail = () => {
    saveRailPreference(!railExpanded);
    dispatch(toggleRailExpanded());
  };

  const handleSearch = (e) => {
    dispatch(setFeedFilter({ search: e.target.value }));
    if (pathname !== ROUTES.HOME) navigate(ROUTES.HOME);
  };

  return (
    <div className={`shell ${railExpanded ? 'shell--expanded' : ''}`}>
      <aside className="shell-rail">
        <Link to={ROUTES.HOME} className="shell-brand" aria-label="Promotium home">
          <BrandMark compact={!railExpanded} />
        </Link>

        <nav className="shell-nav" aria-label="Main">
          {navItems.map(({ to, label, icon: Icon, end, also }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              title={railExpanded ? undefined : label}
              className={({ isActive }) => `shell-nav-link ${isActive || pathname === also ? 'active' : ''}`}
            >
              <Icon size={19} aria-hidden="true" />
              <span className={railExpanded ? '' : 'sr-only'}>{label}</span>
            </NavLink>
          ))}
        </nav>

        <button
          type="button"
          className="shell-nav-link shell-rail-toggle"
          aria-expanded={railExpanded}
          title={railExpanded ? undefined : 'Expand menu'}
          onClick={handleToggleRail}
        >
          {railExpanded ? <PanelLeftClose size={19} /> : <PanelLeftOpen size={19} />}
          <span className={railExpanded ? '' : 'sr-only'}>{railExpanded ? 'Collapse menu' : 'Expand menu'}</span>
        </button>
      </aside>

      <div className="shell-content">
        <header className="shell-topbar">
          <Link to={ROUTES.HOME} className="shell-mobile-brand" aria-label="Promotium home">
            <BrandMark compact />
          </Link>

          <div className="search shell-search">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              className="input"
              placeholder="Search campaigns"
              aria-label="Search campaigns"
              value={filters.search}
              onChange={handleSearch}
            />
          </div>

          <div className="shell-topbar-actions">
            {![ROUTES.CAMPAIGNS_MANAGE, ROUTES.TASKS, ROUTES.CAMPAIGN_NEW].includes(pathname) && (
              <Link to={ROUTES.CAMPAIGN_NEW} className="btn btn-primary btn-sm shell-create">
                Create campaign
              </Link>
            )}
            {isAuthenticated && (
              <Link to={ROUTES.WALLET} className="shell-wallet num" title="Your wallet">
                <Wallet size={17} aria-hidden="true" />
                {formatTokens(token?.balance)}
              </Link>
            )}
            <Link
              to={ROUTES.NOTIFICATIONS}
              className="icon-btn"
              aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications'}
            >
              <Bell size={19} />
              {isAuthenticated && unreadCount > 0 && <span className="count shell-bell-count">{unreadCount}</span>}
            </Link>
            <TopbarAccount key={pathname} />
          </div>
        </header>

        <div className={`shell-body ${showRightRail ? 'shell-body--with-rail' : ''}`}>
          <main className="shell-main">
            {/* Keyed so each navigation shows the loader instead of holding the old page */}
            <Suspense key={pathname} fallback={<PageLoader />}>
              <Outlet />
            </Suspense>
          </main>
          {showRightRail && <RightRail />}
        </div>
      </div>

      <nav className="shell-mobile-nav" aria-label="Main">
        {MOBILE_ITEMS.map(({ to, label, icon: Icon, end, also }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive || pathname === also ? 'active' : '')}>
            <Icon size={20} aria-hidden="true" />
            {label}
          </NavLink>
        ))}
        <button
          type="button"
          onClick={() =>
            isAuthenticated ? setAccountSheetOpen(true) : dispatch(openAuthModal({ redirectTo: pathname }))
          }
        >
          <User size={20} aria-hidden="true" />
          {isAuthenticated ? 'Account' : 'Sign in'}
        </button>
      </nav>

      {accountSheetOpen && isAuthenticated && (
        <Modal
          variant="sheet"
          title={user?.displayName || 'Account'}
          description={user?.handle}
          onClose={closeSheet}
        >
          <div className="row-between">
            <div className="row">
              <Avatar name={user?.displayName} initials={user?.avatarInitials} src={user?.avatarUrl} />
              <span className="mono">{maskWalletAddress(user?.walletAddress)}</span>
            </div>
            <CopyButton value={user?.walletAddress} label="Copy wallet address" />
          </div>
          <div className="menu-links">
            <Link to={ROUTES.WALLET} className="menu-item" onClick={closeSheet}>
              <Wallet size={17} /> Wallet
              <span className="muted num">{formatTokens(token?.balance)}</span>
            </Link>
            {profilePath && (
              <Link to={profilePath} className="menu-item" onClick={closeSheet}>
                <User size={17} /> Public profile
              </Link>
            )}
            <Link to={ROUTES.SETTINGS} className="menu-item" onClick={closeSheet}>
              <Settings size={17} /> Settings
            </Link>
            {isSupport && (
              <Link to={ROUTES.SUPPORT_DISPUTES} className="menu-item" onClick={closeSheet}>
                <ShieldAlert size={17} /> Disputes
              </Link>
            )}
            {isTestUser ? (
              <Link to={ROUTES.LOGIN} className="menu-item" onClick={closeSheet}>
                <LogIn size={17} /> Sign in with email
              </Link>
            ) : (
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  closeSheet();
                  signOut();
                }}
              >
                <LogOut size={17} /> Sign out
              </button>
            )}
          </div>
        </Modal>
      )}

      <AuthModal />
      <ToastStack />
    </div>
  );
}
