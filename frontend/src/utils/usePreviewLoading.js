import { useEffect, useState } from 'react';
import { APP_CONFIG } from '../config/constants';

/**
 * Sample data arrives instantly, which hides the skeletons. This holds a page in
 * its loading state for a moment. It does nothing when previewDelayMs is 0.
 */
export function usePreviewLoading() {
  const [waiting, setWaiting] = useState(APP_CONFIG.previewDelayMs > 0);
  useEffect(() => {
    if (!waiting) return undefined;
    const timer = setTimeout(() => setWaiting(false), APP_CONFIG.previewDelayMs);
    return () => clearTimeout(timer);
  }, [waiting]);
  return waiting;
}
