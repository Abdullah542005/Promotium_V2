# AGENTREPORT.md — Promotium V2 Frontend Technical Handoff

**Project:** Promotium V2 Frontend (`/mnt/storage/FYP/Promotium_V2/frontend`)\
**Purpose:** Complete technical handoff document so any AI coding model or engineer can continue development with zero lost context.\
**Last Updated:** December 25, 2026

---

## 1. Tech Stack & Runtime Environment

* **Framework:** React (functional components, hooks) + Vite
* **Routing:** React Router (`src/app/routes.jsx`)
* **State Management:** Redux Toolkit (`auth`, `ui`, `feed`, plus optional slices `chat`, `notifications`, `disputes`)
* **Icons:** `lucide-react`
* **Styling:** Vanilla CSS with design tokens (`src/styles/tokens.css`, `src/styles/global.css`) + feature-scoped CSS files
* **Blockchain / Auth Target:** Base Mainnet (`8453`) / Base Sepolia (`84532`), Privy embedded wallet bridge (`getAuthBridge()`)
* **Responsive Floor:** Down to `360px` width without horizontal overflow

### Environment Variables (`frontend/.env.local`)

> **Critical:** `.env.local` **must** live in `frontend/` (same directory as `package.json` and `vite.config.js`), **never** inside `src/`. Vite silently ignores `.env` files inside `src/`. Restart `npm run dev` after editing.

```env
VITE_BYPASS_GUARDS=true
```

In `src/config/constants.js` (`APP_CONFIG`):

```js
bypassAuthGuards:
  import.meta.env.DEV &&
  import.meta.env.VITE_BYPASS_GUARDS === 'true',
```

* `import.meta.env.DEV` guarantees production builds (`npm run build`) can never bypass auth.
* Live backend toggle: `APP_CONFIG.useStaticData` (`VITE_USE_STATIC_DATA`) and `APP_CONFIG.useStaticAuth` (`VITE_USE_STATIC_AUTH`).
* Inactivity session timeout: `APP_CONFIG.inactivityTimeoutMs`.
* Chain ID: `APP_CONFIG.chainId` (`8453` = Base Mainnet, otherwise Base Sepolia).

---

## 2. Design System & Theme Tokens

* **Palette:** Carbon Slate + Steel Indigo
  * Background input: `--bg-input: #0c1017`
  * Surface: `--bg-surface: #11161f`
  * Elevated: `--bg-elevated: #171e2b`
  * Hover: `--bg-hover: #1e2736`
  * Primary accent: `--accent-primary: #4f6df5`
  * Primary soft: `--accent-primary-soft: rgba(79, 109, 245, 0.14)`
  * Primary border: `--accent-primary-border: rgba(79, 109, 245, 0.34)`
  * Text display: `--text-display: #f8fafc`
  * Text primary: `--text-primary: #e6edf5`
  * Text secondary: `--text-secondary: #94a3b8`
  * Text muted: `--text-muted: #64748b`
  * Status success: `--status-success: #34d399` / `--status-success-bg: rgba(16, 185, 129, 0.12)`
  * Status warning: `--status-warning: #fbbf24` / `--status-warning-bg: rgba(245, 158, 11, 0.12)`
* **Forbidden Legacy Hexes:** Never introduce `#f7f9a6`, `#c3b4d9`, `#ff4500`, `#230638`, or `#10001c`.
* **Layout Tokens (`src/styles/tokens.css`):**
  * `--rail-width: 78px` (collapsed left rail)
  * `--rail-width-expanded: 236px` (expanded left rail)
  * `--right-rail-width: 316px` *(requested adjustment: widen to `360px` or `clamp(320px, 24vw, 380px)`)*

---

## 3. Shared Utilities & Contracts

* **Constants (`src/config/constants.js`):**
  * `APP_CONFIG`, `ROUTES` (`HOME`, `TASKS`, `CAMPAIGNS_MANAGE`, `MESSAGES`, `NOTIFICATIONS`, `SETTINGS`, etc.), `ROLES` (`GUEST`, `USER`, `SUPPORT`), `PLATFORMS`, `REGIONS`, `DISPUTE_STATUS` (`OPEN`, `FAVOR_PARTICIPANT`, `FAVOR_ADVERTISER`).
* **Formatters (`src/utils/formatters.js`):**
  * `formatTokens(amount)`
  * `formatRelativeTime(iso)`
  * `maskWalletAddress(addr)`
* **Security (`src/utils/security.js`):**
  * `sanitizeText(str)` — strip unsafe input before storing/displaying
  * `safeExternalUrl(url)` — validate external URLs; always pair with `target="_blank" rel="noopener noreferrer"`
  * `getSafeErrorMessage(err, fallback)` — safe user-facing error text
  * `createInFlightGuard()` — prevents double-submission on async mutations (keyed by action string, e.g., `send:${threadId}`, `resolve:${disputeId}`)
* **Static Data (`src/data/`):**
  * Exports include `STATIC_CURRENT_USER`, `STATIC_SUPPORT_USER`, plus campaign/chat/notification/dispute arrays.
  * **Rule:** Strictly read-only. Never mutate imported arrays/objects. Use local component state overlays (`overrides`, `readOverrides`, `addedMessagesByThread`) when simulating writes in static preview mode.
* **Services (`src/services/dataServices.js` & `src/services`):**
  * `getAuthBridge()` — exposes `logout()`, optional `getBalance()`, `exportWallet()`.
  * Defensive namespace imports (`import * as dataServices from '../../services/dataServices'`) used for:
    * `chatService` / `messageService`: `getThreads()`, `sendMessage(threadId, { body })`
    * `notificationService`: `getNotifications()`, `markRead(id)`, `markAllRead()`
    * `profileService` / `userService`: `updateProfile(payload)`
    * `disputeService`: `getDisputes()`, `resolveDispute(id, { decision, note })`

---

## 4. Redux State Contracts

### `src/features/auth/authSlice.js`

**State shape:**

```js
{
  status: 'guest' | 'authenticated',
  role: ROLES.GUEST | ROLES.USER | ROLES.SUPPORT,
  user: Object | null,
  profileCompleted: boolean,
  lastActivityAt: number | null,
  authModalOpen: boolean,
  authRedirectTo: string | null,
}
```

**Actions:** `openAuthModal`, `closeAuthModal`, `hydrateStaticSession`, `setAuthenticatedUser`, `updateProfileFields`, `touchActivity`, `signOut`.\
**Selectors:** `selectAuth`, `selectCurrentUser`, `selectIsAuthenticated`, `selectIsSupport`.

**Dev Bypass Pattern (recommended over selector-only mocks):** Initialize `initialState` directly to an authenticated session using `STATIC_SUPPORT_USER || STATIC_CURRENT_USER` when `APP_CONFIG.bypassAuthGuards === true` so `status`, `role`, `user`, and `profileCompleted` stay consistent across `RequireAuth`, `RequireCompletedProfile`, `RequireSupport`, and internal checks like `if (!isSupport)` in `DisputesPage.jsx`.

### `src/features/ui/uiSlice.js`

* Contains `railExpanded` (boolean) and toast queue (`pushToast({ message, tone })` where `tone` is `'success' | 'danger' | 'warning' | 'info'`).

### `src/features/feed/feedSlice.js`

* Provides `fetchFeed({})` and `selectFeed` (`{ items }`).

---

## 5. Module 8 File Map & Technical Details

All Module 8 files are implemented, responsive down to `360px`, and use safe optional slice selectors (`state.chat || {}`, `state.notifications || {}`, `state.disputes || {}`).

| Route | Guard | Files | Key Features |
| :--- | :--- | :--- | :--- |
| `/messages` | `RequireCompletedProfile` | `src/features/chat/chatHelpers.js`<br>`src/features/chat/MessagesPage.css`<br>`src/features/chat/MessagesPage.jsx` | Two-pane desktop inbox, slide-switch mobile view (`<= 768px`), campaign-scoped threads, search, unread filter, `?thread=` and `?campaign=` deep-link support, Enter-to-send composer, local overlay messages in static mode. |
| `/notifications` | `RequireCompletedProfile` | `src/features/notifications/notificationHelpers.js`<br>`src/features/notifications/NotificationsPage.css`<br>`src/features/notifications/NotificationsPage.jsx` | Category tabs (`all`, `unread`, `proof`, `campaign`, `dispute`, `message`), unread counters, mark one / mark all read, safe internal deep-link resolver. |
| `/settings` | `RequireCompletedProfile` | `src/features/settings/SettingsPage.css`<br>`src/features/settings/SettingsPage.jsx` | Profile & region editor, handle validation (`/^@?[a-zA-Z0-9._-]{2,32}$/`), per-platform social handles + follower counts, tier inference (`emerging`, `nano`, `micro`, `mid`, `unlinked`), Privy Base wallet display/copy/explorer link/export, notification switches, sign out. |
| `/support/disputes` | `RequireSupport` | `src/features/disputes/disputeHelpers.js`<br>`src/features/disputes/DisputesPage.css`<br>`src/features/disputes/DisputesPage.jsx` | Support-only role gate, dispute metrics bar, status tabs & search, proof & AI verification snapshot, linked campaign chat excerpt (last 5 messages), ruling form (`FAVOR_PARTICIPANT` / `FAVOR_ADVERTISER`), preview tx hash generation (`generatePreviewTxHash()`), BaseScan link (`getExplorerTxUrl()`). |

### Cross-Module Helper Dependencies

* `MessagesPage.jsx` imports `getInitials` (`../campaigns/advertiserHelpers`) and `PlatformBadge` (`../feed/PlatformBadge`).
* `SettingsPage.jsx` imports `formatCompactNumber` (`../campaigns/advertiserHelpers`) and `PlatformBadge` (`../feed/PlatformBadge`).
* `DisputesPage.jsx` imports `buildUserMap`, `extractStaticCollections` (`../campaigns/advertiserHelpers`), `extractStaticChat`, `groupFlatMessages`, `normalizeThread` (`../chat/chatHelpers`), `PlatformBadge` (`../feed/PlatformBadge`), and `generatePreviewTxHash`, `getExplorerTxUrl` (`../tasks/taskHelpers`).

### Cross-Route CSS Reuse Caveat

`DisputesPage.jsx` reuses classes defined in other feature stylesheets:

* `.queue-proof-link`, `.queue-shot-img`, `.queue-ai-box` (from `ReviewDrawer.css`)
* `.notif-tab-count` (from `NotificationsPage.css`)
* `.claim-tx-box` (from `ClaimRewardModal.css`)
* `.msg-search-icon`, `.msg-search-input` (from `MessagesPage.css`)

These work globally in Vite's current bundle, **but must be moved into `src/styles/global.css`** before introducing route-level `React.lazy()` code splitting.

---

## 6. Current Open Issues & Action Items

1. **Left Rail Starts Expanded Despite `railExpanded: false`:**

   * Verified that `railExpanded` is already `false` in `src/features/ui/uiSlice.js`.
   * Next model should inspect `src/layouts/AppShell.jsx` and `src/layouts/AppShell.css` for:
     * Inverted ternary applying `.shell-root--collapsed` when `railExpanded` is `true`.
     * A later `@media` rule overriding the collapsed column back to `var(--rail-width-expanded)`.
     * A mount `useEffect` or local `useState(true)` inside the nav rail component overriding Redux.
     * Stale Vite HMR state (verify with `Ctrl+Shift+R`).
   * Run: `grep -rnE -C 3 "railExpanded|toggleRailExpanded|shell-root|Collapse" src/layouts/ src/features/ui/uiSlice.js`

2. **Widen Right Rail:**

   * Update `--right-rail-width` in `src/styles/tokens.css` from `316px` to `360px` (or `clamp(320px, 24vw, 380px)`).
   * Check for hardcoded `316px`: `grep -rn "316px" src/`
   * Ensure center column still has comfortable width at `1280px` (`842px` with left rail collapsed + right rail `360px`).

3. **Auth Bypass Cleanup:**

   * Confirm `.env.local` is at `frontend/.env.local` with `VITE_BYPASS_GUARDS=true`.
   * Remove the duplicate `../../config/constants` import in `src/features/auth/authSlice.js`.
   * Set `VITE_BYPASS_GUARDS=false` (or remove the line) before live backend integration.

4. **Pre-Backend Build & Hex Audit:**

   ```bash
   cd /mnt/storage/FYP/Promotium_V2/frontend
   npm run build
   grep -rnE "#(f7f9a6|c3b4d9|ff4500|230638|10001c)" src/features/feed src/features/campaigns
   ```

---

## 7. Quick Handoff Prompt for Next Model

> "You are continuing work on the Promotium V2 React + Vite + Redux Toolkit frontend at `/mnt/storage/FYP/Promotium_V2/frontend`. Follow `AGENT.md` and `AGENTREPORT.md`. Keep `src/data/` strictly read-only, use Carbon Slate + Steel Indigo tokens from `src/styles/tokens.css` (no legacy hexes), and preserve all route guards behind `APP_CONFIG.bypassAuthGuards`. Immediate tasks: (1) fix the left rail rendering expanded when `railExpanded` is `false`, (2) widen `--right-rail-width` to `360px` or fluid clamp, (3) run `npm run build` and clear any legacy hex or import warnings before live backend integration."