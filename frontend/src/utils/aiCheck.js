/**
 * Automated proof checks arrive as `aiCheck: { verdict, confidence (0-1), flags }`.
 * Returns null when a proof has not been checked.
 */
export function normalizeAiCheck(raw) {
  const check = raw?.aiCheck;
  if (!check) return null;
  return {
    passed: check.verdict === 'valid',
    confidence: typeof check.confidence === 'number' ? Math.round(check.confidence * 100) : null,
    flags: Array.isArray(check.flags) ? check.flags : [],
  };
}
