import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { getInitials } from '../utils/formatters';

export function Spinner({ label }) {
  return (
    <span className="spinner" role={label ? 'status' : undefined} aria-label={label} aria-hidden={label ? undefined : true} />
  );
}

export function PageLoader({ full = false }) {
  return (
    <div className={`page-loader ${full ? 'page-loader--full' : ''}`} role="status">
      <Spinner />
      <span>Loading…</span>
    </div>
  );
}

export function PageHeader({ title, description, children }) {
  return (
    <header className="page-header">
      <div>
        <h1 className="page-title">{title}</h1>
        {description && <p className="page-sub">{description}</p>}
      </div>
      {children && <div className="row">{children}</div>}
    </header>
  );
}

export function Badge({ tone = 'neutral', children }) {
  return <span className={`badge badge--${tone}`}>{children}</span>;
}

const AVATAR_HUES = 5;

export function Avatar({ name, initials, src, size }) {
  const hue = [...(name || '')].reduce((sum, char) => sum + char.charCodeAt(0), 0) % AVATAR_HUES;
  return (
    <span className={`avatar ${size ? `avatar--${size}` : ''}`} data-hue={hue} aria-hidden="true">
      {src ? <img src={src} alt="" /> : initials || getInitials(name)}
    </span>
  );
}

const NOTICE_ICON = { success: CheckCircle2, warning: AlertTriangle, danger: AlertTriangle };

export function Notice({ tone = 'info', title, children }) {
  const Icon = NOTICE_ICON[tone] || Info;
  return (
    <div className={`notice notice--${tone}`} role={tone === 'danger' ? 'alert' : undefined}>
      <Icon size={16} aria-hidden="true" />
      <div>
        {title && <strong>{title}</strong>}
        {children}
      </div>
    </div>
  );
}

/** Used for empty lists, failed requests and "not found" screens. */
export function EmptyState({ title, children, action, panel = true }) {
  return (
    <section className={panel ? 'panel empty' : 'empty'}>
      <h2>{title}</h2>
      {children && <p>{children}</p>}
      {action && <div className="row">{action}</div>}
    </section>
  );
}

export function ErrorState({ title, message, onRetry }) {
  return (
    <EmptyState
      title={title}
      action={
        onRetry && (
          <button type="button" className="btn btn-secondary" onClick={onRetry}>
            Try again
          </button>
        )
      }
    >
      {message || 'Something interrupted the request.'}
    </EmptyState>
  );
}

export function Tabs({ label, tabs, value, counts, onChange }) {
  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={value === tab.id}
          className="tab"
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
          {counts && <span className="tab-count">{counts[tab.id] || 0}</span>}
        </button>
      ))}
    </div>
  );
}

/** items: [{ label, value, note, highlight }], three at most. Pass loading to hold the layout while data arrives. */
export function Stats({ label, items, loading = false }) {
  return (
    <dl className="stats" aria-label={label}>
      {items.map((item) => (
        <div key={item.label} className="stat" data-highlight={Boolean(item.highlight)}>
          <dt>{item.label}</dt>
          <dd>{loading ? <Skeleton width="3.5rem" height="1.4rem" /> : item.value}</dd>
          {!loading && item.note && <dd className="stat-note">{item.note}</dd>}
        </div>
      ))}
    </dl>
  );
}

export function Segmented({ label, options, value, onChange }) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          role="radio"
          aria-checked={value === option.id}
          onClick={() => onChange(option.id)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Field({ id, label, hint, error, children }) {
  return (
    <div className="field">
      <label htmlFor={id} className="field-label">
        <span>{label}</span>
        {hint && <span className="field-hint">{hint}</span>}
      </label>
      {children}
      {error && (
        <span className="field-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

export function Skeleton({ width = '100%', height, circle = false }) {
  return (
    <span
      className="skeleton"
      aria-hidden="true"
      style={{ width, height, borderRadius: circle ? '50%' : undefined, flexShrink: circle ? 0 : undefined }}
    />
  );
}

/** Placeholder rows matching the list layout used across the app. */
export function ListSkeleton({ rows = 4, label = 'Loading', avatar = true, panel = true }) {
  return (
    <div className={panel ? 'panel' : undefined} role="status" aria-label={label}>
      {Array.from({ length: rows }, (_, idx) => (
        <div key={idx} className="skeleton-row">
          {avatar && <Skeleton width="36px" height="36px" circle />}
          <div className="skeleton-row-text">
            <Skeleton width={idx % 2 ? '52%' : '64%'} height="0.95rem" />
            <Skeleton width={idx % 2 ? '78%' : '70%'} />
          </div>
          <Skeleton width="76px" height="1.1rem" />
        </div>
      ))}
    </div>
  );
}
