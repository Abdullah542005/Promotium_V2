import { useCallback, useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  PrivyProvider,
  useCreateWallet,
  useExportWallet,
  useLoginWithEmail,
  usePrivy,
  useWallets,
} from '@privy-io/react-auth';
import { base, baseSepolia } from 'viem/chains';
import { EmptyState, PageLoader } from '../../components';
import { APP_CONFIG, ROLES } from '../../config/constants';
import { getBaseReadProvider, readTokenBalance, setAccessTokenProvider, setAuthBridge } from '../../services';
import { userService } from '../../services/dataServices';
import { formatEther } from 'ethers';
import { selectCurrentUser, setAuthenticatedUser, signOut, updateProfileFields } from './authSlice';

// Browsing should not depend on Privy being reachable
const READY_TIMEOUT_MS = 8000;

const CHAIN = APP_CONFIG.chainId === base.id ? base : baseSepolia;

// Email only. External wallets are never offered: every account uses its own Privy wallet.
const PRIVY_CONFIG = {
  loginMethods: ['email'],
  defaultChain: CHAIN,
  supportedChains: [CHAIN],
  appearance: {
    theme: document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
    accentColor: '#d63a00',
  },
  // Privy only creates wallets by itself in its own dialog. Ours is created in ensureWallet().
  embeddedWallets: { ethereum: { createOnLogin: 'off' } },
};

function findEmbeddedWallet(user) {
  return user?.linkedAccounts?.find(
    (account) =>
      account.type === 'wallet' &&
      account.chainType === 'ethereum' &&
      account.walletClientType?.startsWith('privy')
  );
}

/* ---------- Profile storage while there is no backend ---------- */
const PROFILE_FIELDS = [
  'displayName',
  'handle',
  'region',
  'bio',
  'website',
  'avatarInitials',
  'socialHandles',
  'notificationPrefs',
  'profileCompleted',
];
const profileKey = (userId) => `promotium.profile.${userId}`;

function readLocalProfile(userId) {
  try {
    return JSON.parse(localStorage.getItem(profileKey(userId))) || {};
  } catch {
    return {};
  }
}

function saveLocalProfile(user) {
  const profile = Object.fromEntries(PROFILE_FIELDS.map((field) => [field, user[field]]));
  try {
    localStorage.setItem(profileKey(user.id), JSON.stringify(profile));
  } catch {
    // The profile still works for this visit
  }
}

async function loadAccount(privyUser, walletAddress) {
  const identity = {
    id: privyUser.id,
    privyUserId: privyUser.id,
    email: privyUser.email?.address || '',
    walletAddress,
  };
  if (!APP_CONFIG.useStaticData) {
    // The backend verifies the access token with the app secret, then finds or creates the user
    const account = await userService.registerWithPrivy();
    return { ...identity, ...account, walletAddress };
  }
  return {
    role: ROLES.USER,
    displayName: '',
    handle: '',
    bio: '',
    socialHandles: [],
    assets: [],
    profileCompleted: false,
    credibility: { completedTasks: 0, approvalRate: 0, upheldDisputes: 0 },
    joinedAt: privyUser.createdAt ? new Date(privyUser.createdAt).toISOString() : null,
    ...readLocalProfile(privyUser.id),
    ...identity,
  };
}

async function readAssets(address) {
  const [eth, token] = await Promise.all([getBaseReadProvider().getBalance(address), readTokenBalance(address)]);
  return [
    ...(token ? [{ symbol: token.symbol, name: 'Promotium Token', balance: Number(token.formatted) }] : []),
    { symbol: 'ETH', name: 'Ether', balance: Number(formatEther(eth)) },
  ];
}

function SessionBridge({ children }) {
  const dispatch = useDispatch();
  const account = useSelector(selectCurrentUser);
  const { ready, authenticated, user, logout, getAccessToken } = usePrivy();
  const { wallets } = useWallets();
  const { createWallet } = useCreateWallet();
  const { exportWallet } = useExportWallet();
  const { sendCode, loginWithCode } = useLoginWithEmail();

  const [booting, setBooting] = useState(true); // First check of a saved session
  const [timedOut, setTimedOut] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const onSignedIn = useRef(null); // Resolves the pending verifyCode() call
  const startedFor = useRef(''); // Stops a second run creating a second wallet

  const walletAddress = findEmbeddedWallet(user)?.address || (account?.isTestUser ? '' : account?.walletAddress) || '';

  const refreshAssets = useCallback(
    async (address) => dispatch(updateProfileFields({ assets: await readAssets(address) })),
    [dispatch]
  );

  useEffect(() => {
    setAccessTokenProvider(getAccessToken);
    setAuthBridge({
      mode: 'privy',
      sendCode: (email) => sendCode({ email }),
      verifyCode: async (code) => {
        const signedIn = new Promise((resolve) => {
          onSignedIn.current = resolve;
        });
        await loginWithCode({ code });
        return signedIn;
      },
      logout,
      getAccessToken,
      exportWallet: () => exportWallet({ address: walletAddress }),
      refreshAssets: () => refreshAssets(walletAddress),
      getEip1193Provider: async () => {
        const wallet = wallets.find((item) => item.address.toLowerCase() === walletAddress.toLowerCase());
        if (!wallet) return null;
        await wallet.switchChain(CHAIN.id);
        return wallet.getEthereumProvider();
      },
    });
  }, [sendCode, loginWithCode, logout, getAccessToken, exportWallet, refreshAssets, wallets, walletAddress]);

  const startSession = useCallback(
    async (privyUser) => {
      try {
        // Returning users keep the wallet Privy already holds for them
        const wallet = findEmbeddedWallet(privyUser) || (await createWallet());
        const nextAccount = await loadAccount(privyUser, wallet.address);
        dispatch(setAuthenticatedUser(nextAccount));
        onSignedIn.current?.(nextAccount);
        onSignedIn.current = null;

        // Balances can arrive later: a slow network should not hold up sign-in
        refreshAssets(wallet.address).catch(() => {});
      } catch (err) {
        if (import.meta.env.DEV) console.error('Privy session setup failed', err);
        startedFor.current = '';
        setFailed(true);
      } finally {
        setBooting(false);
      }
    },
    [createWallet, dispatch, refreshAssets]
  );

  useEffect(() => {
    if (ready) return undefined;
    const timer = setTimeout(() => setTimedOut(true), READY_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [ready]);

  useEffect(() => {
    if (!ready) return;
    if (authenticated && user) {
      if (startedFor.current === user.id) return;
      startedFor.current = user.id;
      startSession(user);
      return;
    }
    if (!authenticated && startedFor.current) {
      startedFor.current = '';
      dispatch(signOut());
    }
  }, [ready, authenticated, user, attempt, startSession, dispatch]);

  useEffect(() => {
    if (APP_CONFIG.useStaticData && account?.privyUserId && !account.isTestUser) saveLocalProfile(account);
  }, [account]);

  if (failed) {
    return (
      <EmptyState
        panel={false}
        title="We could not finish signing you in"
        action={
          <>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setFailed(false);
                setBooting(true);
                setAttempt((n) => n + 1);
              }}
            >
              Try again
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => logout().then(() => setFailed(false))}>
              Sign out
            </button>
          </>
        }
      >
        Your wallet or profile could not be loaded. Check your connection and try again.
      </EmptyState>
    );
  }

  if ((!ready && !timedOut && !APP_CONFIG.bypassAuthGuards) || (authenticated && booting)) return <PageLoader full />;
  return children;
}

export default function PrivySession({ children }) {
  return (
    <PrivyProvider appId={APP_CONFIG.privyAppId} config={PRIVY_CONFIG}>
      <SessionBridge>{children}</SessionBridge>
    </PrivyProvider>
  );
}
