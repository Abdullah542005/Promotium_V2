import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { APP_CONFIG, PLATFORMS, REGIONS, ROUTES } from '../../config/constants';
import { Field, ListSkeleton, PageHeader, RatesCredit, Segmented, Spinner } from '../../components';
import { userService } from '../../services/dataServices';
import { formatTokens, getProfilePath } from '../../utils/formatters';
import { getSafeErrorMessage, sanitizeText } from '../../utils/security';
import { CURRENCIES, setCurrencyChoice, useCurrency } from '../../utils/currency';
import { THEME_OPTIONS, getThemePreference, setThemePreference } from '../../utils/theme';
import { usePreviewLoading } from '../../utils/usePreviewLoading';
import { selectCurrentUser, selectIsTestUser, updateProfileFields } from '../auth/authSlice';
import { useSignOut } from '../auth/useSignOut';
import { PlatformBadge } from '../feed/PlatformBadge';
import { normalizeWebsite } from '../profile/profileHelpers';
import { pushToast } from '../ui/uiSlice';
import './SettingsPage.css';

const HANDLE_RE = /^@?[a-zA-Z0-9._-]{2,32}$/;

const ALERTS = [
  { key: 'proofAlerts', label: 'Proofs and payouts', hint: 'A proof is approved, needs a fix, or is ready to claim' },
  { key: 'disputeAlerts', label: 'Disputes', hint: 'Support asks for something or makes a decision' },
  { key: 'chatAlerts', label: 'Messages', hint: 'Someone writes to you about a campaign' },
  { key: 'campaignMatches', label: 'New matches', hint: 'A new campaign fits your region and audience' },
];

function toSocialFields(handles = []) {
  return Object.fromEntries(
    PLATFORMS.map(({ id }) => {
      const saved = handles.find((entry) => entry.platform === id);
      return [id, { handle: saved?.handle || '', followers: saved ? String(saved.followers ?? '') : '' }];
    })
  );
}

function Section({ title, description, children }) {
  return (
    <section className="settings-section">
      <div>
        <h2 className="section-title">{title}</h2>
        <p className="muted">{description}</p>
      </div>
      <div className="stack">{children}</div>
    </section>
  );
}

function SettingsForm({ user }) {
  const dispatch = useDispatch();
  const signOut = useSignOut();

  const [profile, setProfile] = useState({
    displayName: user?.displayName || '',
    handle: user?.handle || '',
    region: user?.region || REGIONS[0],
    bio: user?.bio || '',
    website: user?.website || '',
  });
  const [socials, setSocials] = useState(() => toSocialFields(user?.socialHandles));
  const [alerts, setAlerts] = useState(() => ({
    ...Object.fromEntries(ALERTS.map(({ key }) => [key, true])),
    ...user?.notificationPrefs,
  }));
  const [theme, setTheme] = useState(getThemePreference);
  const currency = useCurrency(user?.region);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  const isTestUser = useSelector(selectIsTestUser);
  // Without a backend, only Privy accounts have somewhere to keep changes
  const savedMessage = !APP_CONFIG.useStaticData
    ? 'Settings saved.'
    : APP_CONFIG.useStaticAuth || isTestUser
      ? 'Saved until you reload the page.'
      : 'Settings saved on this device.';
  const notify = (message, tone) => dispatch(pushToast({ message, tone }));

  const bind = (key) => ({
    id: `set-${key}`,
    className: 'input',
    value: profile[key],
    'aria-invalid': Boolean(errors[key]),
    onChange: (e) => {
      setProfile((prev) => ({ ...prev, [key]: e.target.value }));
      setDirty(true);
    },
  });

  const updateSocial = (id, field, value) => {
    setSocials((prev) => ({ ...prev, [id]: { ...prev[id], [field]: value } }));
    setDirty(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;

    const found = {};
    const handle = profile.handle.trim();
    if (!profile.displayName.trim()) found.displayName = 'Enter a display name.';
    if (handle && !HANDLE_RE.test(handle)) {
      found.handle = 'Use 2 to 32 letters, numbers, dots, underscores or hyphens.';
    }

    const website = normalizeWebsite(sanitizeText(profile.website, 200));
    if (website === null) found.website = 'Enter a web address, such as yourshop.pk.';

    const socialHandles = [];
    Object.entries(socials).forEach(([platform, entry]) => {
      const socialHandle = sanitizeText(entry.handle, 160);
      const followers = Number(entry.followers || 0);
      if (!Number.isInteger(followers) || followers < 0) {
        found[platform] = 'Enter a whole number of followers.';
      } else if (platform === 'other' && socialHandle && !normalizeWebsite(socialHandle)) {
        found[platform] = 'Enter the full link to your profile.';
      } else if (socialHandle) {
        socialHandles.push({ platform, handle: socialHandle, followers });
      } else if (followers > 0) {
        found[platform] = 'Enter the handle for this account.';
      }
    });

    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const payload = {
      displayName: sanitizeText(profile.displayName, 60),
      handle: handle && !handle.startsWith('@') ? `@${handle}` : handle,
      region: profile.region,
      bio: sanitizeText(profile.bio, 240),
      website,
      socialHandles,
      notificationPrefs: alerts,
    };

    setSaving(true);
    try {
      if (!APP_CONFIG.useStaticData) await userService.updateProfile(payload);
      // Campaign matching reads the profile from the session, so keep it current
      dispatch(updateProfileFields(payload));
      setDirty(false);
      notify(savedMessage, 'success');
    } catch (err) {
      notify(getSafeErrorMessage(err, 'Your settings could not be saved.'), 'danger');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="page" onSubmit={handleSave} noValidate>
      <PageHeader title="Settings">
        {user?.handle && (
          <Link to={getProfilePath(user.handle)} className="btn btn-secondary">
            View public profile
          </Link>
        )}
      </PageHeader>

      <div className="panel">
        <Section title="Appearance" description="Saved on this device.">
          <Segmented
            label="Theme"
            options={THEME_OPTIONS}
            value={theme}
            onChange={(next) => {
              setTheme(next);
              setThemePreference(next);
            }}
          />
        </Section>

        <Section title="Currency" description="Rewards are paid in tokens. This sets the estimate shown beside them. Saved on this device.">
          <div className="grid-2">
            <Field id="set-currency" label="Show values in">
              <select
                id="set-currency"
                className="input"
                value={currency.choice}
                onChange={(e) => setCurrencyChoice(e.target.value)}
              >
                <option value="auto">Automatic, from your region ({currency.automatic})</option>
                {CURRENCIES.map(({ code, label }) => (
                  <option key={code} value={code}>
                    {label} ({code})
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <p className="muted">
            {formatTokens(100)} {currency.format(100)}.{' '}
            <RatesCredit updatedAt={currency.updatedAt} />
          </p>
        </Section>

        <Section title="Profile" description="Shown on your public profile. Your email is never shown.">
          <div className="grid-2">
            <Field id="set-displayName" label="Display name" error={errors.displayName}>
              <input {...bind('displayName')} maxLength={60} autoComplete="name" />
            </Field>
            <Field id="set-handle" label="Username" error={errors.handle}>
              <input {...bind('handle')} maxLength={33} placeholder="@username" />
            </Field>
            <Field id="set-region" label="Region">
              <select {...bind('region')}>
                {REGIONS.map((region) => (
                  <option key={region}>{region}</option>
                ))}
              </select>
            </Field>
            <Field id="set-email" label="Email">
              <input id="set-email" className="input" value={user?.email || ''} disabled />
            </Field>
          </div>
          <Field id="set-bio" label="Bio" hint="Optional">
            <textarea {...bind('bio')} maxLength={240} placeholder="What do you post about?" />
          </Field>
        </Section>

        <Section
          title="Links"
          description="Shown as icons on your profile. Campaigns are matched to your social accounts. Leave a row empty if you do not use it."
        >
          <Field id="set-website" label="Website" hint="Optional" error={errors.website}>
            <input {...bind('website')} type="url" inputMode="url" placeholder="yourshop.pk" maxLength={200} />
          </Field>
          <div className="settings-socials">
            {PLATFORMS.map(({ id, label }) => (
              <div key={id}>
                <div className="settings-social">
                  <PlatformBadge platform={id} />
                  <input
                    type="text"
                    className="input"
                    aria-label={`${label} handle`}
                    placeholder={id === 'other' ? 'Link to your profile' : '@handle'}
                    value={socials[id].handle}
                    onChange={(e) => updateSocial(id, 'handle', e.target.value)}
                  />
                  <input
                    type="number"
                    min="0"
                    inputMode="numeric"
                    className="input"
                    aria-label={`${label} followers`}
                    placeholder="Followers"
                    value={socials[id].followers}
                    onChange={(e) => updateSocial(id, 'followers', e.target.value)}
                  />
                </div>
                {errors[id] && (
                  <span className="field-error" role="alert">
                    {errors[id]}
                  </span>
                )}
              </div>
            ))}
          </div>
        </Section>

        <Section title="Notifications" description="Choose what you hear about.">
          <div>
            {ALERTS.map(({ key, label, hint }) => (
              <label key={key} className="settings-alert">
                <span>
                  {label}
                  <small>{hint}</small>
                </span>
                <input
                  type="checkbox"
                  role="switch"
                  className="switch"
                  checked={alerts[key]}
                  onChange={(e) => {
                    setAlerts((prev) => ({ ...prev, [key]: e.target.checked }));
                    setDirty(true);
                  }}
                />
              </label>
            ))}
          </div>
        </Section>

        <Section
          title="Session"
          description={isTestUser ? 'You are using the test account.' : `You are signed out after ${Math.round(APP_CONFIG.inactivityTimeoutMs / 3600000)} hours without activity.`}
        >
          <div>
            {isTestUser ? (
              <Link to={ROUTES.LOGIN} className="btn btn-secondary">
                Sign in with email
              </Link>
            ) : (
              <button type="button" className="btn btn-danger" onClick={signOut}>
                Sign out
              </button>
            )}
          </div>
        </Section>
      </div>

      {dirty && (
        <div className="settings-save">
          <span>You have unsaved changes</span>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving && <Spinner />}
            Save changes
          </button>
        </div>
      )}
    </form>
  );
}

export function SettingsPage() {
  const user = useSelector(selectCurrentUser);
  const previewLoading = usePreviewLoading();
  if (previewLoading) {
    return (
      <div className="page">
        <PageHeader title="Settings" />
        <ListSkeleton rows={6} avatar={false} label="Loading settings" />
      </div>
    );
  }
  return <SettingsForm key={user?.id || 'none'} user={user} />;
}
