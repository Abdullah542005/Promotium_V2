import { ExternalLink } from 'lucide-react';
import { APP_CONFIG } from '../config/constants';
import { maskWalletAddress } from '../utils/formatters';
import { getExplorerTxUrl } from '../utils/transactions';
import { CopyButton } from './CopyButton';

export function TxHash({ hash, simulated = APP_CONFIG.useStaticData }) {
  if (!hash) return null;
  // A simulated hash has nothing to open.
  const url = simulated ? null : getExplorerTxUrl(hash);
  return (
    <span className="row" style={{ gap: '0.15rem', flexWrap: 'nowrap', display: 'inline-flex' }}>
      <span className="mono">{maskWalletAddress(hash)}</span>
      <CopyButton value={hash} label="Copy transaction hash" />
      {url && (
        <a href={url} target="_blank" rel="noopener noreferrer" className="icon-btn icon-btn--sm" aria-label="View on BaseScan">
          <ExternalLink size={14} />
        </a>
      )}
    </span>
  );
}
