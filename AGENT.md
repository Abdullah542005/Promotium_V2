# AGENT.md — Promotium V2 Frontend

Guidelines and architectural context for AI coding agents and contributors working in `/frontend`.

---

## 1. Project Overview

Promotium V2 is a React + Vite + Redux Toolkit web application for campaign-based creator promotions with escrow payouts on Base (Mainnet `8453` / Sepolia `84532`).

* **Core stack:** React, React Router, Redux Toolkit, Vite, Lucide Icons
* **Styling:** Vanilla CSS with CSS custom properties (`src/styles/tokens.css`, `src/styles/global.css`)
* **Theme:** Shared by the landing page and the app: indigo `#23003F`, orange `#F94500`, lavender `#BCACCE`, yellow `#FFFDB4`. Bricolage Grotesque for headings, DM Sans for text, 8/10/18px radii. The app is white by default with indigo and orange as its only strong colours; status colours are for status. Dark mode is chosen in Settings and switched with `data-theme` on `<html>`. The bright orange is for decoration; anything with white text on it uses `--accent-primary`, which has enough contrast. Hover lifts are fine. No entrance animations inside the app (the landing page has its own).
* **Entry points:** One build serves both. `/` is the landing page and `/app` is the application (`APP_BASE` in `src/config/constants.js`, used as the router basename). Old links such as `/tasks` redirect to `/app/tasks`. The host must rewrite unknown paths to `index.html`.
* **Responsive floor:** Must remain usable down to `360px` width without horizontal overflow

---

## 2. Directory Structure

```text
frontend/
├── .env / .env.local              # Next to package.json, NOT inside src/. Ignored by git; copy .env.example
├── package.json
├── vite.config.js
└── src/
    ├── main.jsx                   # Picks the landing page or the app from the path
    ├── app/
    │   ├── providers.jsx          # Redux store, and the Privy session when an app ID is set
    │   └── routes.jsx             # App routes + RequireAuth / RequireCompletedProfile / RequireSupport guards
    ├── config/
    │   └── constants.js           # APP_CONFIG, ROUTES, ROLES, PLATFORMS, REGIONS, DISPUTE_STATUS
    ├── data/                      # Read-only static preview seed data (NEVER mutate at runtime)
    ├── layouts/
    │   ├── AppShell.jsx           # 3-column layout (left nav rail, main outlet, right rail)
    │   ├── TipCards.jsx           # How-to cards at the top of the right rail
    │   └── AppShell.css
    ├── services/
    │   ├── connectors/            # privyConnector.js: how the app talks to Privy
    │   ├── templateDraft.js       # Campaign drafts for the preview (a template, not AI)
    │   └── dataServices.js        # Backend API service adapters
    ├── styles/
    │   ├── tokens.css             # Design tokens (--rail-width, --right-rail-width, colors, typography)
    │   └── global.css             # Shared utility classes (.panel, .btn, .badge, .rows, .mono, .skeleton, etc.)
    ├── utils/
    │   ├── formatters.js          # formatTokens, formatRelativeTime, maskWalletAddress
    │   ├── currency.js            # Token values in the member's currency, with daily exchange rates
    │   ├── theme.js               # Light / dark / match device
    │   ├── usePreviewLoading.js   # Holds skeletons on screen while using sample data
    │   └── security.js            # sanitizeText, safeExternalUrl, getSafeErrorMessage, createInFlightGuard
    └── features/
        ├── auth/                  # authSlice.js, auth guards, login/onboarding, PrivySession.jsx
        ├── campaigns/             # Campaign creation, advertiser management, ReviewDrawer
        ├── chat/                  # MessagesPage.jsx (/messages)
        ├── disputes/              # DisputesPage.jsx (/support/disputes) — support role only
        ├── feed/                  # Explore feed, PlatformBadge
        ├── landing/               # Public landing page. All its CSS is nested under .landing
        ├── notifications/         # NotificationsPage.jsx (/notifications)
        ├── profile/               # Public profile (/u/:handle)
        ├── reviews/               # Star ratings, review form and list
        ├── wallet/                # WalletPage.jsx (/wallet), DepositModal, WithdrawModal (/wallet?action=withdraw)
        ├── settings/              # SettingsPage.jsx (/settings), including the theme choice
        ├── tasks/                 # Promoter tasks & ClaimRewardModal
        └── ui/                    # uiSlice.js (railExpanded, toasts)
```

---

## 3. Environment & Dev Flags

* **`.env.local` location:** Always in `frontend/` (same directory as `package.json` and `vite.config.js`). Vite silently ignores `.env` files placed inside `src/`.
* **Restart required:** Stop (`Ctrl+C`) and re-run `npm run dev` whenever `.env.local` changes.
* **Dev auth bypass:**

  ```env
  VITE_BYPASS_GUARDS=true
  ```

  Consumed in `src/config/constants.js` as:

  ```js
  bypassAuthGuards:
    useStaticData &&
    import.meta.env.VITE_BYPASS_GUARDS === 'true',
  ```

  Every page then opens with a test account (`isTestUser` in `authSlice.js`), and signing in with email replaces it. It works in any build that uses sample data, so testers can open the Netlify site. `VITE_USE_STATIC_DATA=false` always turns it off. To re-enable real auth, set `VITE_BYPASS_GUARDS=false` or remove the line and restart Vite.

* **Sign-in (Privy):** Set `VITE_PRIVY_APP_ID` (or `PRIVY_APP_ID`) and Privy turns on. The preview accounts on the login page are then hidden. Without an app ID the app uses preview accounts. Sign-in is by email code only, with no external wallets. `PrivySession.jsx` reuses the member's existing Privy wallet and creates one only if there is none.
* **Privy app secret:** Backend only. Never give it a `VITE_` prefix: those values are public. The build stops if it finds one.
* **Netlify:** `.env` is not in git, so the public settings for the test site are in `netlify.toml`. `frontend/public/_headers` holds the security headers: a new outside service must be added to `connect-src` there, or it is blocked on the live site only. Inline scripts are blocked too.
* **Skeleton delay:** `previewDelayMs` in `src/config/constants.js` holds loading states for 700 ms while sample data is on. Set it to `0` to remove the delay. It is already `0` with live data.

---

## 4. Coding & Architecture Rules

1. **Static Data Is Strictly Read-Only**

   * Businesses and people in `src/data/` are invented Pakistani ones. Do not use real brands. Handles end in `_demo`.
   * Sample campaigns made by the demo member are shown as the signed-in member's own (`forViewer` in `dataServices.js`).
   * Never mutate arrays or objects imported from `src/data/`.
   * When simulating writes in static preview mode (`APP_CONFIG.useStaticData === true`), store changes in local component state overlays (e.g., `overrides`, `readOverrides`, `addedMessagesByThread`).

2. **Safe Imports & Selectors**

   * Prefer defensive namespace imports (`import * as staticData from '../../data'`, `import * as dataServices from '../../services/dataServices'`) when export shapes may vary across branches.
   * Always fall back safely when reading optional Redux slices (e.g., `state.chat || {}`).

3. **Security & Validation**

   * Sanitize user-entered text with `sanitizeText()` before storing or displaying.
   * Validate external links with `safeExternalUrl()` and always add `target="_blank" rel="noopener noreferrer"`.
   * Use `createInFlightGuard()` for async mutations (sending messages, resolving disputes, claiming rewards) to prevent double-submission.
   * Display user-facing errors with `getSafeErrorMessage()`.

4. **Styling Conventions**

   * Always use CSS variables from `src/styles/tokens.css` without hardcoded colour fallbacks. Build pages from the shared pieces in `src/components/` (`PageHeader`, `Tabs`, `Stats`, `Modal`, `TransactionModal`, `EmptyState`, `ErrorState`, `ListSkeleton`).
   * **No raw hexes in pages:** Colours belong in `tokens.css`. Platform logos and the landing page are the only exceptions.
   * Check both themes when changing a colour.
   * Keep layout tokens centralized in `src/styles/tokens.css` (e.g., `--rail-width`, `--rail-width-expanded`, `--right-rail-width`).
   * Verify no CSS classes rely on accidental cross-route imports because pages are code split with `React.lazy()`. Treat a slice's `idle` status as loading and show a skeleton.

5. **Privacy**

   * Public pages read members through `toPublicProfile()`. It must never return an email, wallet address, balance or earnings.

6. **Money and platforms**

   * Show token amounts with `formatTokens()` and their value with `<LocalValue tokens={…} />` or `useLocalValue()`. Never write a fixed `$`.
   * The currency follows the choice in Settings, then the profile region, then the device's time zone. Rates come from open.er-api.com once a day, and its credit link in Settings and Wallet must stay.
   * `platform: 'other'` covers every other network. The campaign's `platformName` says which one, so pass it to `PlatformBadge` and `getPlatformLabel`.

7. **Two sides of My campaigns**

   * `/campaigns` is what the member created (advertiser) and `/tasks` is what they joined (promoter). Both share `MyCampaignsHeader`. Keep the two apart.
   * Campaign cards in the feed use small icons and text. Escrow figures belong in the review drawer.

8. **Role & Auth Checks**

   * Use constants from `ROLES` (`ROLES.GUEST`, `ROLES.USER`, `ROLES.SUPPORT`) instead of hardcoded strings.
   * Keep `authSlice` state internally consistent (`status`, `role`, `user`, `profileCompleted`) rather than patching only selectors.

---

## 5. Common Verification Commands

Run from `frontend/`:

```bash
# Start local dev server
npm run dev

# Production build check (verifies imports, case-sensitivity, syntax)
npm run build

# Lint
npx eslint .

# Inspect left rail state/toggle references
grep -rnE "railExpanded|toggleRailExpanded|rail-width|Collapse" src/layouts/ src/features/ui/uiSlice.js
```

---

## 6. Agent Workflow Expectations

* Make minimal, targeted edits that preserve existing routes, Redux slice contracts, and naming conventions.
* Do not remove route guards (`RequireAuth`, `RequireCompletedProfile`, `RequireSupport`); gate test-only bypasses behind `APP_CONFIG.bypassAuthGuards`.
* When modifying UI layout or colors, check mobile breakpoints (`<= 768px`, `<= 560px`, and `360px` width).
* Run `npm run build` after structural changes to confirm there are no broken imports or build errors.