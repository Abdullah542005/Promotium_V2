import { Notice } from '../../components';

export function AiCheckResult({ check }) {
  if (!check) return null;
  const confidence = check.confidence === null ? '' : ` (${check.confidence}% confidence)`;
  if (check.passed) return <p className="muted small">Automated check passed{confidence}</p>;
  return (
    <Notice tone="warning" title={`Automated check found a problem${confidence}`}>
      {check.flags.join('. ')}
    </Notice>
  );
}
