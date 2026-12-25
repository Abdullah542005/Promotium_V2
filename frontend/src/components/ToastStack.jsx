import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { dismissToast, selectUiState } from '../features/ui/uiSlice';
import './ToastStack.css';

const ICON_BY_TONE = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: AlertCircle,
};

function ToastItem({ toast }) {
  const dispatch = useDispatch();
  const Icon = ICON_BY_TONE[toast.tone] || Info;

  useEffect(() => {
    const timer = setTimeout(() => dispatch(dismissToast(toast.id)), 5000);
    return () => clearTimeout(timer);
  }, [toast.id, dispatch]);

  return (
    <div className={`toast toast--${toast.tone || 'info'}`} role="status">
      <Icon size={17} aria-hidden="true" />
      <p>{toast.message}</p>
      <button
        type="button"
        className="icon-btn icon-btn--sm"
        aria-label="Dismiss"
        onClick={() => dispatch(dismissToast(toast.id))}
      >
        <X size={15} />
      </button>
    </div>
  );
}

export function ToastStack() {
  const { toasts } = useSelector(selectUiState);
  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} />
      ))}
    </div>
  );
}
