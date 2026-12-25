import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { ROUTES } from '../config/constants';
import { Avatar, CopyButton } from '../components';
import { openAuthModal, selectCurrentUser, selectIsAuthenticated, selectIsTestUser } from '../features/auth/authSlice';
import { useSignOut } from '../features/auth/useSignOut';
import { getProfilePath, maskWalletAddress } from '../utils/formatters';
import { CHAIN_LABEL } from '../utils/transactions';
import './TopbarAccount.css';

export function TopbarAccount() {
  const dispatch = useDispatch();
  const { pathname } = useLocation();
  const signOut = useSignOut();
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const isTestUser = useSelector(selectIsTestUser);
  const user = useSelector(selectCurrentUser);
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e) => {
      if (!containerRef.current?.contains(e.target)) setOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (!isAuthenticated) {
    return (
      <div className="account">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => dispatch(openAuthModal({ redirectTo: pathname }))}
        >
          Sign in
        </button>
      </div>
    );
  }

  const name = user?.displayName || user?.handle || 'Account';

  return (
    <div className="account" ref={containerRef}>
      <button
        type="button"
        className="account-btn"
        aria-expanded={open}
        aria-label={`Account menu for ${name}`}
        onClick={() => setOpen((prev) => !prev)}
      >
        <Avatar size="sm" name={name} initials={user?.avatarInitials} src={user?.avatarUrl} />
        <ChevronDown size={14} />
      </button>

      {open && (
        <div className="account-menu">
          <div className="account-menu-head">
            <p className="truncate">
              <strong>{name}</strong>
            </p>
            <p className="muted truncate">{user?.email || user?.handle}</p>
          </div>
          <div className="account-menu-wallet">
            <div>
              <p className="small muted">{CHAIN_LABEL} wallet</p>
              <p className="mono">{maskWalletAddress(user?.walletAddress)}</p>
            </div>
            <CopyButton value={user?.walletAddress} label="Copy wallet address" />
          </div>
          <div className="menu-links">
            {user?.handle && (
              <Link to={getProfilePath(user.handle)} className="menu-item">
                Public profile
              </Link>
            )}
            <Link to={ROUTES.CAMPAIGNS_MANAGE} className="menu-item">
              My campaigns
            </Link>
            <Link to={ROUTES.WALLET} className="menu-item">
              Wallet
            </Link>
            <Link to={ROUTES.SETTINGS} className="menu-item">
              Settings
            </Link>
            {isTestUser ? (
              <Link to={ROUTES.LOGIN} className="menu-item">
                Sign in with email
              </Link>
            ) : (
              <button type="button" className="menu-item" onClick={signOut}>
                Sign out
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
