import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Check } from 'lucide-react';
import {
  APP_CONFIG,
  CAMPAIGN_STATUS,
  FOLLOWER_TIERS,
  PLATFORMS,
  PROOF_FORMATS,
  REGIONS,
  REVIEW_MODES,
  ROUTES,
} from '../../config/constants';
import { Field, LocalValue, Notice, PageHeader, Segmented, Skeleton, Spinner } from '../../components';
import { campaignService } from '../../services/dataServices';
import { formatFollowerRange, formatTokens, getPlatformLabel } from '../../utils/formatters';
import { getSafeErrorMessage, sanitizeText } from '../../utils/security';
import { selectCurrentUser } from '../auth/authSlice';
import { PlatformIcon } from '../feed/PlatformBadge';
import { pushToast } from '../ui/uiSlice';
import {
  INSTRUCTION_TEMPLATES,
  PLATFORM_FEE_RATE,
  computeEscrowMath,
  getDefaultDeadlineInput,
  toDeadlineInput,
  validateStep1,
  validateStep2,
} from './campaignValidation';
import { fetchMyCampaigns, selectCampaignsState } from './campaignsSlice';
import { DraftAssistant } from './DraftAssistant';
import { EscrowConfirmModal } from './EscrowConfirmModal';
import { usePreviewLoading } from '../../utils/usePreviewLoading';
import './CreateCampaignPage.css';

const FEE_LABEL = `Platform fee (${PLATFORM_FEE_RATE * 100}%)`;

const STEPS = ['Brief', 'Audience and budget', 'Review'];

const REVIEW_OPTIONS = [
  {
    id: REVIEW_MODES.MANUAL,
    label: 'I approve each proof',
    hint: 'Proofs are checked automatically, then wait for you.',
  },
  {
    id: REVIEW_MODES.AUTO,
    label: 'Approve automatically',
    hint: 'Proofs that pass the automated check are approved right away.',
  },
];

function toFormValues(campaign) {
  const values = {
    title: '',
    description: '',
    instructions: '',
    platform: 'x',
    platformName: '',
    proofFormat: 'link',
    reviewMode: REVIEW_MODES.MANUAL,
    region: 'Global',
    minFollowers: 1000,
    maxFollowers: 50000,
    slots: 20,
    rewardPerParticipant: 50,
    deadline: getDefaultDeadlineInput(),
  };
  if (!campaign) return values;
  Object.keys(values).forEach((key) => {
    if (campaign[key] !== undefined && campaign[key] !== null) values[key] = campaign[key];
  });
  if (campaign.deadline) values.deadline = toDeadlineInput(new Date(campaign.deadline));
  return values;
}

function CampaignForm({ savedDraft }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const currentUser = useSelector(selectCurrentUser);
  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [published, setPublished] = useState(false);
  const formRef = useRef(null);
  const [walletBalance, setWalletBalance] = useState(APP_CONFIG.useStaticData ? 1200 : 0);
  const [draft, setDraft] = useState(() => toFormValues(savedDraft));

  const math = computeEscrowMath(draft.slots, draft.rewardPerParticipant);
  const shortfall = Math.max(0, Number((math.totalRequired - walletBalance).toFixed(4)));
  const walletAddress = currentUser?.walletAddress || '';
  const tierId = FOLLOWER_TIERS.find(
    (t) => t.min === Number(draft.minFollowers) && t.max === Number(draft.maxFollowers)
  )?.id;

  // After a failed check, take the user to the first field that needs attention
  const showErrors = (found, atStep) => {
    setErrors(found);
    setStep(atStep);
    requestAnimationFrame(() => formRef.current?.querySelector('[aria-invalid="true"]')?.focus());
  };

  const update = (changes) => {
    setDraft((prev) => ({ ...prev, ...changes }));
    setErrors((prev) => Object.fromEntries(Object.entries(prev).filter(([key]) => !(key in changes))));
  };

  /** Props for a labelled text control bound to one draft field. */
  const bind = (key) => ({
    id: `cc-${key}`,
    className: 'input',
    value: draft[key],
    'aria-invalid': Boolean(errors[key]),
    onChange: (e) => update({ [key]: e.target.value }),
  });

  /** Moves to the first step with a problem. Returns true when all are valid. */
  const checkSteps = (upTo) => {
    const validators = [validateStep1, validateStep2];
    for (let i = 0; i < upTo; i += 1) {
      const found = validators[i](draft);
      if (Object.keys(found).length > 0) {
        showErrors(found, i + 1);
        return false;
      }
    }
    setErrors({});
    return true;
  };

  const goTo = (next) => {
    setStep(next);
    window.scrollTo(0, 0);
  };

  const handleNext = () => {
    if (checkSteps(step)) goTo(step + 1);
  };

  const buildPayload = (status) => ({
    title: sanitizeText(draft.title),
    description: sanitizeText(draft.description),
    instructions: sanitizeText(draft.instructions),
    platform: draft.platform,
    platformName: draft.platform === 'other' ? sanitizeText(draft.platformName, 30) : '',
    proofFormat: draft.proofFormat,
    reviewMode: draft.reviewMode,
    region: draft.region,
    minFollowers: Number(draft.minFollowers),
    maxFollowers: Number(draft.maxFollowers),
    slots: math.slots,
    rewardPerParticipant: math.rewardPerParticipant,
    deadline: new Date(draft.deadline).toISOString(),
    status,
  });

  const handleSaveDraft = async () => {
    const { title } = validateStep1(draft);
    const { deadline } = validateStep2(draft);
    if (title || deadline) {
      showErrors({ title, deadline }, title ? 1 : 2);
      return;
    }
    setSaving(true);
    try {
      if (!APP_CONFIG.useStaticData) await campaignService.createDraft(buildPayload(CAMPAIGN_STATUS.DRAFT));
      dispatch(
        pushToast(
          APP_CONFIG.useStaticData
            ? { message: 'This is a preview, so the draft was not saved.', tone: 'info' }
            : { message: 'Draft saved.', tone: 'success' }
        )
      );
    } catch (err) {
      dispatch(pushToast({ message: getSafeErrorMessage(err, 'The draft could not be saved.'), tone: 'danger' }));
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async ({ txHash, isStatic }) => {
    if (!isStatic) throw new Error('Publishing is not available yet.');
    setWalletBalance((prev) => Math.max(0, Number((prev - math.totalRequired).toFixed(4))));
    setPublished(true);
    return txHash;
  };

  const summary = [
    ['Platform', getPlatformLabel(draft.platform, draft.platformName)],
    ['Audience', formatFollowerRange(Number(draft.minFollowers), Number(draft.maxFollowers))],
    ['Region', draft.region],
    ['Proof', PROOF_FORMATS.find((f) => f.id === draft.proofFormat)?.label],
    ['Approval', REVIEW_OPTIONS.find((o) => o.id === draft.reviewMode)?.label],
    [
      'Deadline',
      draft.deadline &&
        new Date(draft.deadline).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }),
    ],
  ];

  return (
    <div className="page">
      <PageHeader title={savedDraft ? 'Finish your campaign' : 'Create a campaign'}>
        <button type="button" className="btn btn-secondary" disabled={saving} onClick={handleSaveDraft}>
          {saving && <Spinner />}
          Save draft
        </button>
      </PageHeader>

      <ol className="create-steps">
        {STEPS.map((label, idx) => {
          const number = idx + 1;
          return (
            <li key={label}>
              <button
                type="button"
                aria-current={step === number ? 'step' : undefined}
                data-done={step > number}
                disabled={number > step}
                onClick={() => goTo(number)}
              >
                <span>{step > number ? <Check size={14} /> : number}</span>
                {label}
              </button>
            </li>
          );
        })}
      </ol>

      {step === 1 && <DraftAssistant onDraft={update} />}

      <div className="create-grid">
        <section className="panel create-form" ref={formRef}>
          {step === 1 && (
            <>
              <Field id="cc-title" label="Title" hint={`${draft.title.length}/90`} error={errors.title}>
                <input {...bind('title')} type="text" maxLength={90} />
              </Field>

              <Field id="cc-description" label="Summary" error={errors.description}>
                <textarea {...bind('description')} placeholder="What are you promoting, and who is it for?" />
              </Field>

              <div className="field">
                <span className="field-label">Platform</span>
                <div className="create-platforms" role="radiogroup" aria-label="Platform">
                  {PLATFORMS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      role="radio"
                      aria-checked={draft.platform === p.id}
                      className="option"
                      onClick={() => update({ platform: p.id })}
                    >
                      <span className="platform">
                        <PlatformIcon platform={p.id} size={16} />
                        {p.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {draft.platform === 'other' && (
                <Field id="cc-platformName" label="Which platform?" error={errors.platformName}>
                  <input {...bind('platformName')} type="text" maxLength={30} placeholder="Snapchat, Threads, Pinterest" />
                </Field>
              )}

              <Field id="cc-instructions" label="Instructions for creators" error={errors.instructions}>
                <textarea
                  {...bind('instructions')}
                  rows={6}
                  placeholder={'1. What to post\n2. What to mention or tag\n3. How long to keep it live'}
                />
              </Field>
              <div className="row create-templates">
                <span className="field-hint">Start from an example:</span>
                {INSTRUCTION_TEMPLATES.map((tpl) => (
                  <button key={tpl.id} type="button" className="link" onClick={() => update({ instructions: tpl.text })}>
                    {tpl.label}
                  </button>
                ))}
              </div>

              <div className="field">
                <span className="field-label">Proof creators must submit</span>
                <Segmented
                  label="Proof creators must submit"
                  options={PROOF_FORMATS}
                  value={draft.proofFormat}
                  onChange={(proofFormat) => update({ proofFormat })}
                />
              </div>

              <div className="field">
                <span className="field-label">Approval</span>
                <div className="grid-2 create-approval" role="radiogroup" aria-label="Approval">
                  {REVIEW_OPTIONS.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={draft.reviewMode === option.id}
                      className="option"
                      onClick={() => update({ reviewMode: option.id })}
                    >
                      {option.label}
                      <small>{option.hint}</small>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="grid-2">
                <Field id="cc-region" label="Region" error={errors.region}>
                  <select {...bind('region')}>
                    {REGIONS.map((region) => (
                      <option key={region}>{region}</option>
                    ))}
                  </select>
                </Field>
                <Field id="cc-deadline" label="Deadline" error={errors.deadline}>
                  <input {...bind('deadline')} type="datetime-local" />
                </Field>
              </div>

              <div className="field">
                <span className="field-label">Audience size</span>
                <Segmented
                  label="Audience size"
                  options={FOLLOWER_TIERS}
                  value={tierId}
                  onChange={(next) => {
                    const tier = FOLLOWER_TIERS.find((t) => t.id === next);
                    update({ minFollowers: tier.min, maxFollowers: tier.max });
                  }}
                />
              </div>

              <div className="grid-2">
                <Field id="cc-minFollowers" label="Minimum followers" error={errors.minFollowers}>
                  <input {...bind('minFollowers')} type="number" min={0} />
                </Field>
                <Field id="cc-maxFollowers" label="Maximum followers" error={errors.maxFollowers}>
                  <input {...bind('maxFollowers')} type="number" min={1} />
                </Field>
              </div>

              <div className="grid-2">
                <Field id="cc-slots" label="Creators" hint="1 to 500" error={errors.slots}>
                  <input {...bind('slots')} type="number" min={1} max={500} />
                </Field>
                <Field
                  id="cc-rewardPerParticipant"
                  label="Reward per creator"
                  hint={APP_CONFIG.tokenSymbol}
                  error={errors.rewardPerParticipant}
                >
                  <input {...bind('rewardPerParticipant')} type="number" min={1} />
                </Field>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div>
                <h2>{draft.title}</h2>
                <p className="create-review-text">{draft.description}</p>
              </div>
              <div>
                <h3 className="field-label">Instructions</h3>
                <p className="create-review-text">{draft.instructions}</p>
              </div>
              <dl className="rows">
                {summary.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}

          <div className="row-between create-foot">
            {step > 1 ? (
              <button type="button" className="btn btn-secondary" onClick={() => goTo(step - 1)}>
                Back
              </button>
            ) : (
              <Link to={ROUTES.CAMPAIGNS_MANAGE} className="btn btn-secondary">
                Cancel
              </Link>
            )}
            {step < 3 ? (
              <button type="button" className="btn btn-primary" onClick={handleNext}>
                Continue
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={() => checkSteps(2) && setConfirming(true)}>
                Fund and publish
              </button>
            )}
          </div>
        </section>

        <aside className="panel panel-body create-cost">
          <h2 className="section-title">Cost</h2>
          <dl className="rows">
            <div>
              <dt>
                {math.slots} × {formatTokens(math.rewardPerParticipant)}
              </dt>
              <dd>{formatTokens(math.rewardPool)}</dd>
            </div>
            <div>
              <dt>{FEE_LABEL}</dt>
              <dd>{formatTokens(math.feeEstimate)}</dd>
            </div>
            <div className="rows-total">
              <dt>Total</dt>
              <dd>
                {formatTokens(math.totalRequired)}
                <LocalValue tokens={math.totalRequired} className="fiat create-fiat" />
              </dd>
            </div>
            <div>
              <dt>Your balance</dt>
              <dd>{formatTokens(walletBalance)}</dd>
            </div>
          </dl>
          {shortfall > 0 && !published ? (
            <Notice tone="warning">You need {formatTokens(shortfall)} more to publish.</Notice>
          ) : (
            <p className="muted">
              The total is held in escrow when you publish. You can withdraw rewards that are not used.
            </p>
          )}
        </aside>
      </div>

      {confirming && (
        <EscrowConfirmModal
          title={draft.title}
          math={math}
          walletAddress={walletAddress}
          walletBalance={walletBalance}
          shortfall={shortfall}
          onTopUp={(amount) => setWalletBalance((prev) => prev + amount)}
          // Once paid, leave the form so the same campaign cannot be paid for twice
          onClose={() => (published ? navigate(ROUTES.CAMPAIGNS_MANAGE) : setConfirming(false))}
          onConfirm={handlePublish}
        />
      )}
    </div>
  );
}

function FormSkeleton() {
  return (
    <div className="page" role="status" aria-label="Loading form">
      <Skeleton width="260px" height="1.8rem" />
      <div className="create-grid">
        <div className="panel create-form">
          <Skeleton height="38px" />
          <Skeleton height="84px" />
          <Skeleton height="96px" />
          <Skeleton height="130px" />
        </div>
        <div className="panel panel-body stack">
          <Skeleton width="40%" />
          <Skeleton />
          <Skeleton />
          <Skeleton height="2.5rem" />
        </div>
      </div>
    </div>
  );
}

export function CreateCampaignPage() {
  const dispatch = useDispatch();
  const previewLoading = usePreviewLoading();
  const [searchParams] = useSearchParams();
  const draftId = searchParams.get('draft');
  const { items, status } = useSelector(selectCampaignsState);

  useEffect(() => {
    if (draftId && status === 'idle') dispatch(fetchMyCampaigns());
  }, [draftId, status, dispatch]);

  if (previewLoading || (draftId && (status === 'idle' || status === 'loading'))) return <FormSkeleton />;

  const savedDraft = draftId
    ? items.find((c) => String(c.id) === draftId && c.status === CAMPAIGN_STATUS.DRAFT)
    : undefined;
  return <CampaignForm key={savedDraft?.id || 'new'} savedDraft={savedDraft} />;
}
