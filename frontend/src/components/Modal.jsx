import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

const FOCUSABLE =
  'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]';

/**
 * Dialog, drawer or bottom sheet. Mount it to open and unmount it to close, so
 * local state always starts fresh. While `busy`, it cannot be dismissed.
 */
export function Modal({ title, description, variant = 'dialog', busy = false, onClose, onSubmit, footer, children }) {
  const titleId = useId();
  const panelRef = useRef(null);
  const latest = useRef({ busy, onClose });

  useEffect(() => {
    latest.current = { busy, onClose };
  });

  useEffect(() => {
    const panel = panelRef.current;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (!panel.contains(document.activeElement)) panel.focus();

    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !latest.current.busy) {
        latest.current.onClose();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = [...panel.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === panel)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !panel.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.();
    };
  }, []);

  const Panel = onSubmit ? 'form' : 'div';

  return createPortal(
    <div
      className={`overlay ${variant === 'dialog' ? '' : `overlay--${variant}`}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <Panel
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="dialog"
        onSubmit={onSubmit}
        noValidate={onSubmit ? true : undefined}
      >
        <div className="dialog-head">
          <div>
            <h2 id={titleId}>{title}</h2>
            {description && <p>{description}</p>}
          </div>
          <button type="button" className="icon-btn icon-btn--sm" aria-label="Close" disabled={busy} onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="dialog-body">{children}</div>
        {footer && <div className="dialog-foot">{footer}</div>}
      </Panel>
    </div>,
    document.body
  );
}
