import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { APP_CONFIG, ROLES, ROUTES } from '../../config/constants';
import { getAuthBridge, isPrivyConfigured } from '../../services';
import { safeInternalPath, sanitizeText } from '../../utils/security';
import { BrandMark, BrandStar, Field, Modal, Segmented, Spinner } from '../../components';
import { pushToast } from '../ui/uiSlice';
import {
  closeAuthModal,
  hydrateStaticSession,
  selectAuth,
  selectIsAuthenticated, selectIsTestUser,
  updateProfileFields,
} from './authSlice';
import './AuthModal.css';

const PREVIEW_ACCOUNTS = [
  { id: 'returning', label: 'Existing user' },
  { id: 'new', label: 'New user' },
  { id: 'support', label: 'Support' },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function useSignInForm({ redirectTo }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [step, setStep] = useState('email'); // 'email' | 'otp'
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [persona, setPersona] = useState('returning'); // 'returning' | 'new' | 'support'
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const livePrivy = isPrivyConfigured();

  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const timer = setTimeout(() => setResendCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const sendCode = async (address) => {
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      if (livePrivy) await getAuthBridge().sendCode(address);
      setEmail(address);
      setOtp('');
      setStep('otp');
      setResendCooldown(30);
    } catch (err) {
      if (import.meta.env.DEV) console.error('Privy could not send a code', err);
      setError('We could not send a code. Check the address, or try again in a few minutes.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailSubmit = (e) => {
    e.preventDefault();
    const cleaned = sanitizeText(email, 160).toLowerCase();
    if (!EMAIL_RE.test(cleaned)) {
      setError('Enter a valid email address.');
      return;
    }
    sendCode(cleaned);
  };

  /** Resolves to the signed-in account. Preview accounts use sample users. */
  const verifyCode = async (code) => {
    if (livePrivy) return getAuthBridge().verifyCode(code);
    dispatch(hydrateStaticSession({ role: persona === 'support' ? ROLES.SUPPORT : ROLES.USER }));
    const changes =
      persona === 'new'
        ? { email, profileCompleted: false, displayName: '', handle: '', bio: '', socialHandles: [] }
        : { email };
    dispatch(updateProfileFields(changes));
    return { profileCompleted: persona !== 'new', role: persona === 'support' ? ROLES.SUPPORT : ROLES.USER };
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (otp.length !== 6) {
      setError('Enter the 6-digit code.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const account = await verifyCode(otp);
      dispatch(closeAuthModal());
      if (!account.profileCompleted) {
        navigate(ROUTES.ONBOARDING, { replace: true });
      } else {
        dispatch(pushToast({ message: 'Signed in.', tone: 'success' }));
        navigate(account.role === ROLES.SUPPORT ? ROUTES.SUPPORT_DISPUTES : safeInternalPath(redirectTo, ROUTES.HOME), {
          replace: true,
        });
      }
    } catch (err) {
      if (import.meta.env.DEV) console.error('Privy could not verify the code', err);
      setError('That code is wrong or has expired. Try again or request a new one.');
      setSubmitting(false);
    }
  };

  const title = step === 'email' ? 'Sign in or create an account' : 'Check your email';
  const description =
    step === 'email'
      ? 'Enter your email and we will send you a sign-in code. Your wallet is created for you.'
      : `We sent a 6-digit code to ${email}.`;

  const form = step === 'email' ? (
    <form className="stack" onSubmit={handleEmailSubmit} noValidate>
      <Field id="auth-email" label="Email address" error={error}>
        <input
          id="auth-email"
          type="email"
          className="input"
          autoComplete="email"
          aria-invalid={Boolean(error)}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoFocus
        />
      </Field>

      {APP_CONFIG.useStaticAuth && (
        <div className="field">
          <span className="field-label">Preview account</span>
          <Segmented label="Preview account" options={PREVIEW_ACCOUNTS} value={persona} onChange={setPersona} />
          <span className="field-hint">No email is sent in preview. Any 6-digit code works.</span>
        </div>
      )}

      <button type="submit" className="btn btn-primary" disabled={submitting}>
        {submitting && <Spinner />}
        Send code
      </button>
    </form>
  ) : (
    <form className="stack" onSubmit={handleOtpSubmit} noValidate>
      <Field id="auth-code" label="Sign-in code" error={error}>
        <input
          id="auth-code"
          type="text"
          inputMode="numeric"
          maxLength={6}
          autoComplete="one-time-code"
          className="input auth-code"
          aria-invalid={Boolean(error)}
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
          autoFocus
        />
      </Field>

      <button type="submit" className="btn btn-primary" disabled={submitting}>
        {submitting && <Spinner />}
        {submitting ? 'Setting up your account…' : 'Continue'}
      </button>

      <div className="row-between">
        <button
          type="button"
          className="link"
          onClick={() => {
            setStep('email');
            setError('');
          }}
        >
          Use a different email
        </button>
        <button type="button" className="link" disabled={resendCooldown > 0 || submitting} onClick={() => sendCode(email)}>
          {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend code'}
        </button>
      </div>
    </form>
  );

  return { title, description, form };
}

function AuthDialog({ redirectTo, onClose }) {
  const { title, description, form } = useSignInForm({ redirectTo });
  return (
    <Modal title={title} description={description} onClose={onClose}>
      {form}
    </Modal>
  );
}

export function AuthModal() {
  const dispatch = useDispatch();
  const { authModalOpen, authRedirectTo } = useSelector(selectAuth);
  if (!authModalOpen) return null;
  return <AuthDialog redirectTo={authRedirectTo || ROUTES.HOME} onClose={() => dispatch(closeAuthModal())} />;
}

export function LoginPage() {
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const isTestUser = useSelector(selectIsTestUser);
  const { profileCompleted } = useSelector(selectAuth);
  const location = useLocation();
  const navigate = useNavigate();

  const destination = safeInternalPath(location.state?.from, ROUTES.HOME);
  const { title, description, form } = useSignInForm({ redirectTo: destination });

  useEffect(() => {
    if (isAuthenticated && !isTestUser) {
      navigate(profileCompleted ? destination : ROUTES.ONBOARDING, { replace: true });
    }
  }, [isAuthenticated, isTestUser, profileCompleted, destination, navigate]);

  return (
    <main className="auth-page">
      <section className="auth-brand">
        <a href="/" aria-label="About Promotium">
          <BrandMark />
        </a>
        <BrandStar className="auth-star" size={420} />
        <p className="auth-pitch">Promote anything. Get paid for real.</p>
      </section>
      <div className="auth-side">
        <section className="auth-card">
          <div>
            <h1 className="page-title">{title}</h1>
            <p className="page-sub">{description}</p>
          </div>
          {form}
          <Link to={ROUTES.HOME} className="link">
            Browse campaigns without signing in
          </Link>
        </section>
      </div>
    </main>
  );
}
