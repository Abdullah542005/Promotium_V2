import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { ExternalLink, FileImage, Search } from 'lucide-react';
import { APP_CONFIG, DISPUTE_STATUS, ROUTES } from '../../config/constants';
import {
  Badge,
  EmptyState,
  ErrorState,
  Field,
  ListSkeleton,
  PageHeader,
  Skeleton,
  Spinner,
  Tabs,
  TxHash,
} from '../../components';
import { disputeService } from '../../services/dataServices';
import { formatRelativeTime, formatTokens } from '../../utils/formatters';
import { createInFlightGuard, getSafeErrorMessage, sanitizeText } from '../../utils/security';
import { generatePreviewTxHash } from '../../utils/transactions';
import { selectIsSupport } from '../auth/authSlice';
import { fetchFeed, selectFeed } from '../feed/feedSlice';
import { PlatformBadge } from '../feed/PlatformBadge';
import { AiCheckResult } from '../tasks/AiCheckResult';
import { pushToast } from '../ui/uiSlice';
import { DISPUTE_TABS, getDisputeMeta, normalizeDispute } from './disputeHelpers';
import { fetchDisputes, selectDisputesState } from './disputesSlice';
import { usePreviewLoading } from '../../utils/usePreviewLoading';
import './DisputesPage.css';

function RulingForm({ dispute, onResolve }) {
  const [ruling, setRuling] = useState('');
  const [note, setNote] = useState('');
  const [resolving, setResolving] = useState(false);
  const amount = formatTokens(dispute.amount);

  const options = [
    { id: DISPUTE_STATUS.FAVOR_PARTICIPANT, label: 'Pay the creator', hint: `${amount} goes to ${dispute.participant}` },
    {
      id: DISPUTE_STATUS.FAVOR_ADVERTISER,
      label: 'Return to the advertiser',
      hint: `${amount} goes back to ${dispute.advertiser}`,
    },
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanNote = sanitizeText(note, 500);
    if (!ruling || !cleanNote || resolving) return;
    setResolving(true);
    const resolved = await onResolve(dispute, ruling, cleanNote);
    if (!resolved) setResolving(false);
  };

  return (
    <form className="stack" onSubmit={handleSubmit}>
      <h3 className="section-title">Decision</h3>
      <div className="grid-2" role="radiogroup" aria-label="Decision">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={ruling === option.id}
            className="option"
            onClick={() => setRuling(option.id)}
          >
            {option.label}
            <small>{option.hint}</small>
          </button>
        ))}
      </div>
      <Field id="ruling-note" label="Explanation" hint="Both sides will see this">
        <textarea
          id="ruling-note"
          className="input"
          maxLength={500}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </Field>
      <div className="row-between">
        <span className="muted">This cannot be undone.</span>
        <button type="submit" className="btn btn-primary" disabled={resolving || !ruling || !note.trim()}>
          {resolving && <Spinner />}
          {resolving ? 'Saving…' : 'Confirm decision'}
        </button>
      </div>
    </form>
  );
}

function DisputeDetail({ dispute, onResolve }) {
  const meta = getDisputeMeta(dispute.status);
  return (
    <article className="panel dispute-detail">
      <header>
        <div className="row-between">
          <Badge tone={meta.tone}>{meta.label}</Badge>
          <span className="muted mono">{dispute.id}</span>
        </div>
        <h2>{dispute.campaignTitle}</h2>
        <div className="meta">
          {dispute.platform && <PlatformBadge platform={dispute.platform} />}
          <span>Opened {formatRelativeTime(dispute.openedAt)}</span>
        </div>
        <dl className="dispute-facts">
          <div>
            <dt>Held in escrow</dt>
            <dd>{formatTokens(dispute.amount)}</dd>
          </div>
          <div>
            <dt>Creator</dt>
            <dd>{dispute.participant}</dd>
          </div>
          <div>
            <dt>Advertiser</dt>
            <dd>{dispute.advertiser}</dd>
          </div>
        </dl>
      </header>

      <section>
        <h3 className="section-title">What happened</h3>
        <p>{dispute.reason}</p>
      </section>

      {dispute.instructions && (
        <section>
          <h3 className="section-title">Campaign instructions</h3>
          <p className="dispute-pre">{dispute.instructions}</p>
        </section>
      )}

      <section>
        <h3 className="section-title">Proof</h3>
        <div className="dispute-proof">
          {dispute.proofUrl && (
            <a href={dispute.proofUrl} target="_blank" rel="noopener noreferrer" className="link">
              <span className="truncate">{dispute.proofUrl.replace(/^https?:\/\//, '')}</span>
              <ExternalLink size={13} />
            </a>
          )}
          {dispute.proofPreviewUrl ? (
            <img src={dispute.proofPreviewUrl} alt="Submitted screenshot" />
          ) : (
            dispute.proofFileName && (
              <span>
                <FileImage size={14} />
                {dispute.proofFileName}
              </span>
            )
          )}
        </div>
        <AiCheckResult check={dispute.aiCheck} />
      </section>

      {dispute.chat.length > 0 && (
        <section>
          <h3 className="section-title">Messages</h3>
          <dl className="dispute-chat">
            {dispute.chat.map((entry, idx) => (
              <div key={idx}>
                <dt>{entry.sender}</dt>
                <dd>{entry.text}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section>
        {dispute.status === DISPUTE_STATUS.OPEN ? (
          <RulingForm dispute={dispute} onResolve={onResolve} />
        ) : (
          <>
            <h3 className="section-title">Decision</h3>
            <p>{dispute.resolutionNote}</p>
            <div className="meta">
              <span>{meta.label}</span>
              {dispute.resolvedAt && <span>{formatRelativeTime(dispute.resolvedAt)}</span>}
              {dispute.settlementTxHash && <TxHash hash={dispute.settlementTxHash} />}
            </div>
          </>
        )}
      </section>
    </article>
  );
}

function DisputeQueue() {
  const dispatch = useDispatch();
  const { items: feedItems, status: feedStatus } = useSelector(selectFeed);
  const { items, status, error } = useSelector(selectDisputesState);

  const previewLoading = usePreviewLoading();
  const [activeTab, setActiveTab] = useState('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState('');
  // Preview changes live here so the sample data is never modified
  const [overrides, setOverrides] = useState({});
  const [runOnce] = useState(createInFlightGuard);

  useEffect(() => {
    if (status === 'idle') dispatch(fetchDisputes());
  }, [status, dispatch]);

  useEffect(() => {
    if (feedStatus === 'idle') dispatch(fetchFeed({}));
  }, [feedStatus, dispatch]);

  const disputes = useMemo(() => {
    const campaigns = new Map(feedItems.map((c) => [String(c.id), c]));
    const isClosed = (d) => Number(d.status !== DISPUTE_STATUS.OPEN);
    return items
      .map((raw) => normalizeDispute(raw, campaigns, overrides[raw.id]))
      .sort(
        (a, b) =>
          isClosed(a) - isClosed(b) || new Date(a.openedAt || 0).getTime() - new Date(b.openedAt || 0).getTime()
      );
  }, [items, feedItems, overrides]);

  const counts = Object.fromEntries(
    DISPUTE_TABS.map((tab) => [tab.id, disputes.filter((d) => tab.id === 'all' || d.status === tab.id).length])
  );
  const q = query.trim().toLowerCase();
  const visible = disputes.filter(
    (d) =>
      (activeTab === 'all' || d.status === activeTab) &&
      (!q || `${d.campaignTitle} ${d.participant} ${d.advertiser} ${d.id}`.toLowerCase().includes(q))
  );
  const selected = visible.find((d) => d.id === selectedId) || visible[0];
  const loading = previewLoading || status === 'idle' || (status === 'loading' && items.length === 0);
  const escrowHeld = disputes.reduce((sum, d) => (d.status === DISPUTE_STATUS.OPEN ? sum + d.amount : sum), 0);

  const handleResolve = async (dispute, decision, note) => {
    try {
      await runOnce(`resolve:${dispute.id}`, async () => {
        if (APP_CONFIG.useStaticData) {
          await new Promise((resolve) => setTimeout(resolve, 650));
          setOverrides((prev) => ({
            ...prev,
            [dispute.id]: {
              status: decision,
              resolutionNote: note,
              settlementTxHash: generatePreviewTxHash(),
              resolvedAt: new Date().toISOString(),
            },
          }));
          return;
        }
        await disputeService.submitRuling(dispute.id, decision, note);
        await dispatch(fetchDisputes());
      });
      setSelectedId(dispute.id);
      dispatch(pushToast({ message: 'Decision recorded.', tone: 'success' }));
      return true;
    } catch (err) {
      dispatch(pushToast({ message: getSafeErrorMessage(err, 'The decision was not saved.'), tone: 'danger' }));
      return false;
    }
  };

  return (
    <div className="page">
      <PageHeader
        title="Disputes"
        description={
          loading || status === 'failed'
            ? undefined
            : `${counts[DISPUTE_STATUS.OPEN]} open, holding ${formatTokens(escrowHeld)} in escrow. Oldest first.`
        }
      >
        <div className="search">
          <Search size={15} aria-hidden="true" />
          <input
            type="search"
            className="input"
            placeholder="Search disputes"
            aria-label="Search disputes"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </PageHeader>

      <Tabs
        label="Filter disputes"
        tabs={DISPUTE_TABS}
        value={activeTab}
        counts={loading ? undefined : counts}
        onChange={setActiveTab}
      />

      {loading ? (
        <div className="dispute-grid">
          <ListSkeleton rows={3} avatar={false} label="Loading disputes" />
          <div className="panel panel-body stack">
            <Skeleton width="60%" height="1.3rem" />
            <Skeleton width="40%" />
            <Skeleton height="5rem" />
            <Skeleton height="5rem" />
          </div>
        </div>
      ) : status === 'failed' ? (
        <ErrorState title="Disputes could not be loaded" message={error} onRetry={() => dispatch(fetchDisputes())} />
      ) : !selected ? (
        <EmptyState title="No disputes here">{q && 'Try a different search.'}</EmptyState>
      ) : (
        <div className="dispute-grid">
          <ul className="panel dispute-list">
            {visible.map((item) => {
              const meta = getDisputeMeta(item.status);
              return (
                <li key={item.id}>
                  <button type="button" aria-current={item.id === selected.id} onClick={() => setSelectedId(item.id)}>
                    <strong>{item.campaignTitle}</strong>
                    <span>
                      {item.participant} and {item.advertiser}
                    </span>
                    <span className="row-between">
                      <span className="num">{formatTokens(item.amount)}</span>
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <DisputeDetail key={selected.id} dispute={selected} onResolve={handleResolve} />
        </div>
      )}
    </div>
  );
}

export function DisputesPage() {
  const isSupport = useSelector(selectIsSupport);
  if (!isSupport) {
    return (
      <EmptyState
        title="You do not have access to this page"
        action={
          <Link to={ROUTES.HOME} className="btn btn-primary">
            Browse campaigns
          </Link>
        }
      >
        Disputes are handled by the support team.
      </EmptyState>
    );
  }
  return <DisputeQueue />;
}
