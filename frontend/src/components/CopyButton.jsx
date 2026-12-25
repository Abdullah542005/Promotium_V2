import { useEffect, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Check, Copy } from 'lucide-react';
import { pushToast } from '../features/ui/uiSlice';

/** Icon-only by default. Pass children to render a labelled button. */
export function CopyButton({ value, label, className, children }) {
  const dispatch = useDispatch();
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);

  useEffect(() => () => clearTimeout(timer.current), []);

  if (!value) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      dispatch(pushToast({ message: 'Could not copy to the clipboard.', tone: 'warning' }));
    }
  };

  return (
    <button
      type="button"
      className={className || (children ? 'btn btn-secondary btn-sm' : 'icon-btn icon-btn--sm')}
      aria-label={children ? undefined : copied ? 'Copied' : label}
      title={children ? undefined : label}
      onClick={handleCopy}
    >
      {copied ? <Check size={14} color="var(--status-success)" /> : <Copy size={14} />}
      {children && (copied ? 'Copied' : children)}
    </button>
  );
}
