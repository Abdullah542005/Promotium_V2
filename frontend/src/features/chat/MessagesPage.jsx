import { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Search, Send } from 'lucide-react';
import { APP_CONFIG, ROUTES } from '../../config/constants';
import { Avatar, Badge, EmptyState, ErrorState, ListSkeleton, Skeleton, Spinner } from '../../components';
import { chatService } from '../../services/dataServices';
import { createInFlightGuard, getSafeErrorMessage, sanitizeText } from '../../utils/security';
import { selectCurrentUser } from '../auth/authSlice';
import { fetchFeed, selectFeed } from '../feed/feedSlice';
import { pushToast } from '../ui/uiSlice';
import { formatMessageTime, normalizeThread } from './chatHelpers';
import { fetchChatThreads, selectChatState } from './chatSlice';
import { usePreviewLoading } from '../../utils/usePreviewLoading';
import './MessagesPage.css';

function Conversation({ thread, onBack, onSend }) {
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const streamRef = useRef(null);
  const count = thread.messages.length;

  useEffect(() => {
    const stream = streamRef.current;
    stream.scrollTop = stream.scrollHeight;
  }, [count]);

  const handleSend = async (e) => {
    e?.preventDefault();
    const text = sanitizeText(draft);
    if (!text || sending) return;
    setSending(true);
    const sent = await onSend(thread, text);
    setSending(false);
    if (sent) setDraft('');
  };

  return (
    <>
      <header className="chat-head">
        <button type="button" className="icon-btn chat-back" aria-label="Back to conversations" onClick={onBack}>
          <ArrowLeft size={18} />
        </button>
        <Avatar name={thread.counterpartyName} />
        <div className="chat-head-text">
          <h2 className="truncate">{thread.counterpartyName}</h2>
          <p className="truncate">
            {thread.campaignId ? (
              <Link to={`/campaigns/${thread.campaignId}`} className="link">
                {thread.campaignTitle}
              </Link>
            ) : (
              thread.campaignTitle
            )}
          </p>
        </div>
        {thread.isDisputed && <Badge tone="warning">In dispute</Badge>}
      </header>

      <div className="chat-stream" ref={streamRef} aria-live="polite">
        {count === 0 && <p className="muted chat-none">No messages yet.</p>}
        {thread.messages.map((msg) => (
          <div key={msg.id} className="chat-msg" data-side={msg.isSystem ? 'system' : msg.isOwn ? 'own' : 'other'}>
            <p>{msg.text}</p>
            <span>
              {!msg.isOwn && !msg.isSystem && `${msg.senderName}, `}
              {formatMessageTime(msg.createdAt)}
            </span>
          </div>
        ))}
      </div>

      <form className="chat-composer" onSubmit={handleSend}>
        <textarea
          className="input"
          rows={1}
          maxLength={1000}
          placeholder="Write a message"
          aria-label="Message"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              handleSend();
            }
          }}
        />
        <button type="submit" className="btn btn-primary" disabled={sending || !draft.trim()} aria-label="Send">
          {sending ? <Spinner /> : <Send size={16} />}
        </button>
      </form>
    </>
  );
}

function ConversationSkeleton() {
  return (
    <>
      <div className="chat-head">
        <Skeleton width="36px" height="36px" circle />
        <div className="chat-head-text stack" style={{ gap: '0.45rem' }}>
          <Skeleton width="140px" />
          <Skeleton width="200px" />
        </div>
      </div>
      <div className="chat-stream">
        <Skeleton width="55%" height="2.6rem" />
        <Skeleton width="45%" height="2.6rem" />
        <Skeleton width="60%" height="2.6rem" />
      </div>
    </>
  );
}

export function MessagesPage() {
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const currentUser = useSelector(selectCurrentUser);
  const { items: feedItems, status: feedStatus } = useSelector(selectFeed);
  const { threads: rawThreads, messagesByThread, status, error } = useSelector(selectChatState);

  const previewLoading = usePreviewLoading();
  const [query, setQuery] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);
  // Preview changes live here so the sample data is never modified
  const [sentByThread, setSentByThread] = useState({});
  const [readIds, setReadIds] = useState([]);
  const [runOnce] = useState(createInFlightGuard);

  useEffect(() => {
    if (status === 'idle') dispatch(fetchChatThreads());
  }, [status, dispatch]);

  useEffect(() => {
    if (feedStatus === 'idle') dispatch(fetchFeed({}));
  }, [feedStatus, dispatch]);

  const threads = useMemo(() => {
    const campaigns = new Map(feedItems.map((c) => [String(c.id), c]));
    return rawThreads
      .map((raw) => {
        const withSent = {
          ...messagesByThread,
          [raw.id]: [...(messagesByThread[raw.id] || []), ...(sentByThread[raw.id] || [])],
        };
        const thread = normalizeThread(raw, campaigns, withSent, currentUser?.id);
        return readIds.includes(thread.id) ? { ...thread, unreadCount: 0 } : thread;
      })
      .sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime());
  }, [rawThreads, messagesByThread, feedItems, currentUser?.id, sentByThread, readIds]);

  // The URL decides what is open. On small screens that also decides which pane shows.
  const threadParam = searchParams.get('thread');
  const campaignParam = searchParams.get('campaign');
  const linked = threads.find((t) => t.id === threadParam || (campaignParam && t.campaignId === campaignParam));
  const active = linked || (campaignParam ? null : threads[0]);

  const q = query.trim().toLowerCase();
  const visible = threads.filter(
    (t) =>
      (!unreadOnly || t.unreadCount > 0) &&
      (!q || `${t.campaignTitle} ${t.counterpartyName} ${t.lastMessage}`.toLowerCase().includes(q))
  );
  const loading = previewLoading || status === 'idle' || (status === 'loading' && rawThreads.length === 0);

  const handleSend = async (thread, text) => {
    try {
      await runOnce(`send:${thread.id}`, async () => {
        if (APP_CONFIG.useStaticData) {
          const message = {
            id: `local-${Date.now()}`,
            senderId: currentUser?.id,
            senderName: currentUser?.displayName,
            body: text,
            sentAt: new Date().toISOString(),
            isOwn: true,
          };
          setSentByThread((prev) => ({ ...prev, [thread.id]: [...(prev[thread.id] || []), message] }));
          return;
        }
        if (typeof chatService.sendMessage !== 'function') throw new Error('Sending messages is not available yet.');
        await chatService.sendMessage(thread.id, { body: text });
        await dispatch(fetchChatThreads());
      });
      return true;
    } catch (err) {
      dispatch(pushToast({ message: getSafeErrorMessage(err, 'Your message was not sent.'), tone: 'danger' }));
      return false;
    }
  };

  if (status === 'failed') {
    return (
      <ErrorState
        title="Messages could not be loaded"
        message={error}
        onRetry={() => dispatch(fetchChatThreads())}
      />
    );
  }

  return (
    <div className="page">
      <h1 className="page-title">Messages</h1>
      <div className="panel chat" data-open={Boolean(linked || campaignParam)}>
        <aside className="chat-list" aria-label="Conversations">
          <div className="chat-list-top">
            <div className="search">
              <Search size={15} aria-hidden="true" />
              <input
                type="search"
                className="input"
                placeholder="Search messages"
                aria-label="Search messages"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <label className="chat-unread-filter">
              <input type="checkbox" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} />
              Unread only
            </label>
          </div>

          {loading ? (
            <ListSkeleton panel={false} rows={4} avatar={false} label="Loading conversations" />
          ) : visible.length === 0 ? (
            <p className="muted chat-none">
              {threads.length === 0 ? 'No conversations yet.' : 'No conversations match.'}
            </p>
          ) : (
            <ul>
              {visible.map((thread) => (
                <li key={thread.id}>
                  <button
                    type="button"
                    className="chat-thread"
                    aria-current={thread.id === active?.id}
                    onClick={() => {
                      setReadIds((prev) => [...prev, thread.id]);
                      setSearchParams({ thread: thread.id });
                    }}
                  >
                    <span className="row-between">
                      <strong className="truncate">{thread.counterpartyName}</strong>
                      <span className="chat-time">{thread.updatedLabel}</span>
                    </span>
                    <span className="truncate">{thread.campaignTitle}</span>
                    <span className="row-between">
                      <span className="truncate muted">{thread.lastMessage}</span>
                      {thread.unreadCount > 0 && (
                        <span className="count" aria-label={`${thread.unreadCount} unread`}>
                          {thread.unreadCount}
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <section className="chat-main" aria-label="Conversation">
          {loading ? (
            <ConversationSkeleton />
          ) : active ? (
            <Conversation key={active.id} thread={active} onBack={() => setSearchParams({})} onSend={handleSend} />
          ) : (
            <EmptyState
              panel={false}
              title={campaignParam ? 'No messages about this campaign' : 'No conversations yet'}
              action={
                campaignParam ? (
                  <button type="button" className="btn btn-secondary" onClick={() => setSearchParams({})}>
                    Show all messages
                  </button>
                ) : (
                  <Link to={ROUTES.HOME} className="btn btn-secondary">
                    Browse campaigns
                  </Link>
                )
              }
            >
              A conversation starts when an advertiser accepts a creator.
            </EmptyState>
          )}
        </section>
      </div>
    </div>
  );
}
