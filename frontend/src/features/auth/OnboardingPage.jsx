import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import { APP_CONFIG, PLATFORMS, REGIONS, ROUTES } from '../../config/constants';
import { userService } from '../../services/dataServices';
import { getSafeErrorMessage, sanitizeText } from '../../utils/security';
import { formatCompactCount, getPlatformLabel, maskWalletAddress } from '../../utils/formatters';
import { BrandMark, Field, Spinner } from '../../components';
import { normalizeWebsite } from '../profile/profileHelpers';
import { pushToast } from '../ui/uiSlice';
import { selectCurrentUser, updateProfileFields } from './authSlice';
import './OnboardingPage.css';

const STEPS = [
  { title: 'About you', description: 'Advertisers see this when you apply to a campaign.' },
  { title: 'Your social accounts', description: 'Campaigns are matched to the platforms and audience you add here.' },
  { title: 'Check your details', description: 'You can change any of this later in Settings.' },
];

export function OnboardingPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);

  const [step, setStep] = useState(1);
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [region, setRegion] = useState(user?.region || 'Pakistan');
  const [bio, setBio] = useState(user?.bio || '');
  const [socials, setSocials] = useState(
    user?.socialHandles?.length
      ? user.socialHandles.map((s) => ({
          platform: s.platform,
          handle: s.handle,
          followers: String(s.followers ?? 0),
        }))
      : [{ platform: 'x', handle: '', followers: '' }]
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const updateSocial = (idx, field, value) => {
    setSocials((prev) => prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row)));
  };

  const addSocialRow = () => {
    if (socials.length >= 4) return;
    setSocials((prev) => [...prev, { platform: 'instagram', handle: '', followers: '' }]);
  };

  const removeSocialRow = (idx) => {
    if (socials.length <= 1) return;
    setSocials((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleNext = () => {
    if (step === 1) {
      if (sanitizeText(displayName, 60).length < 2) {
        setError('Enter a display name (at least 2 characters).');
        return;
      }
      if (!region) {
        setError('Select your primary region.');
        return;
      }
      setError('');
      setStep(2);
      return;
    }

    if (step === 2) {
      const cleanedSocials = socials.filter((s) => sanitizeText(s.handle, 80).length > 0);
      if (cleanedSocials.length === 0) {
        setError('Add at least one social media handle so campaigns can match you.');
        return;
      }
      if (cleanedSocials.some((s) => s.platform === 'other' && !normalizeWebsite(s.handle))) {
        setError('For other platforms, enter the full link to your profile.');
        return;
      }
      const badFollower = cleanedSocials.some((s) => {
        const n = Number(s.followers);
        return !Number.isFinite(n) || n < 0 || !Number.isInteger(n);
      });
      if (badFollower) {
        setError('Follower counts must be whole numbers (0 or higher).');
        return;
      }
      setError('');
      setStep(3);
    }
  };

  const handleFinish = async () => {
    setError('');
    setSaving(true);

    const cleanedName = sanitizeText(displayName, 60);
    const cleanedBio = sanitizeText(bio, 260);
    const cleanedSocials = socials
      .filter((s) => sanitizeText(s.handle, 80).length > 0)
      .map((s) => ({
        platform: s.platform,
        handle: sanitizeText(s.handle, 80),
        followers: Math.max(0, Math.floor(Number(s.followers) || 0)),
      }));

    const initials = cleanedName
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('');

    const payload = {
      displayName: cleanedName,
      handle: `@${cleanedName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 18) || 'creator'}`,
      region,
      bio: cleanedBio,
      socialHandles: cleanedSocials,
      avatarInitials: initials || 'PM',
      profileCompleted: true,
    };

    try {
      if (!APP_CONFIG.useStaticData) {
        await userService.updateProfile(payload);
      }
      dispatch(updateProfileFields(payload));
      dispatch(pushToast({ message: 'Your profile is ready.', tone: 'success' }));
      navigate(ROUTES.HOME, { replace: true });
    } catch (err) {
      setError(getSafeErrorMessage(err, 'Could not save your profile. Please retry.'));
    } finally {
      setSaving(false);
    }
  };

  const current = STEPS[step - 1];
  const linkedSocials = socials.filter((s) => s.handle.trim());

  return (
    <main className="onboarding">
      <BrandMark />
      <section className="panel onboarding-card">
        <header>
          <p className="muted">
            Step {step} of {STEPS.length}
          </p>
          <h1 className="page-title">{current.title}</h1>
          <p className="page-sub">{current.description}</p>
          <div
            className="progress onboarding-progress"
            role="progressbar"
            aria-label="Profile setup"
            aria-valuenow={step}
            aria-valuemin={1}
            aria-valuemax={STEPS.length}
          >
            <span style={{ width: `${(step / STEPS.length) * 100}%` }} />
          </div>
        </header>

        {step === 1 && (
          <div className="stack">
            <Field id="ob-name" label="Display name">
              <input
                id="ob-name"
                className="input"
                autoComplete="name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={60}
              />
            </Field>
            <Field id="ob-region" label="Region" hint="Where most of your audience is">
              <select id="ob-region" className="input" value={region} onChange={(e) => setRegion(e.target.value)}>
                {REGIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="ob-bio" label="Bio" hint="Optional">
              <textarea
                id="ob-bio"
                className="input"
                placeholder="What do you post about?"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                maxLength={260}
              />
            </Field>
          </div>
        )}

        {step === 2 && (
          <div className="stack">
            {socials.map((row, idx) => (
              <div key={idx} className="onboarding-social">
                <select
                  className="input"
                  aria-label={`Platform ${idx + 1}`}
                  value={row.platform}
                  onChange={(e) => updateSocial(idx, 'platform', e.target.value)}
                >
                  {PLATFORMS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
                <input
                  className="input"
                  placeholder={row.platform === 'other' ? 'Link to your profile' : '@handle'}
                  aria-label={`Handle ${idx + 1}`}
                  value={row.handle}
                  onChange={(e) => updateSocial(idx, 'handle', e.target.value)}
                  maxLength={80}
                />
                <input
                  className="input"
                  type="number"
                  min={0}
                  step={1}
                  inputMode="numeric"
                  placeholder="Followers"
                  aria-label={`Followers ${idx + 1}`}
                  value={row.followers}
                  onChange={(e) => updateSocial(idx, 'followers', e.target.value)}
                />
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={`Remove account ${idx + 1}`}
                  disabled={socials.length <= 1}
                  onClick={() => removeSocialRow(idx)}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            ))}
            {socials.length < 4 && (
              <button type="button" className="btn btn-secondary onboarding-add" onClick={addSocialRow}>
                <Plus size={16} />
                Add account
              </button>
            )}
          </div>
        )}

        {step === 3 && (
          <dl className="rows">
            <div>
              <dt>Name</dt>
              <dd>{sanitizeText(displayName, 60)}</dd>
            </div>
            <div>
              <dt>Region</dt>
              <dd>{region}</dd>
            </div>
            {linkedSocials.map((s, idx) => (
              <div key={idx}>
                <dt>{getPlatformLabel(s.platform)}</dt>
                <dd>
                  {s.handle} ({formatCompactCount(s.followers || 0)} followers)
                </dd>
              </div>
            ))}
            <div>
              <dt>Wallet for payouts</dt>
              <dd className="mono">{maskWalletAddress(user?.walletAddress)}</dd>
            </div>
          </dl>
        )}

        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}

        <div className="row-between">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => (step > 1 ? setStep(step - 1) : navigate(ROUTES.HOME))}
          >
            {step > 1 ? 'Back' : 'Cancel'}
          </button>
          {step < 3 ? (
            <button type="button" className="btn btn-primary" onClick={handleNext}>
              Continue
            </button>
          ) : (
            <button type="button" className="btn btn-primary" disabled={saving} onClick={handleFinish}>
              {saving && <Spinner />}
              Finish setup
            </button>
          )}
        </div>
      </section>
    </main>
  );
}
