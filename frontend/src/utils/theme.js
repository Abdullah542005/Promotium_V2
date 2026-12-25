const THEME_KEY = 'promotium.theme'; // also read by the inline script in index.html

export const THEME_OPTIONS = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'system', label: 'Match device' },
];

const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

export function getThemePreference() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return THEME_OPTIONS.some((option) => option.id === saved) ? saved : 'light';
  } catch {
    return 'light'; // Storage can be blocked by the browser
  }
}

function applyTheme(preference) {
  const dark = preference === 'dark' || (preference === 'system' && darkQuery.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
}

export function setThemePreference(preference) {
  try {
    localStorage.setItem(THEME_KEY, preference);
  } catch {
    // The theme still applies for this visit
  }
  applyTheme(preference);
}

/** Keeps "Match device" and other open tabs in step. Call once at startup. */
export function initTheme() {
  const sync = () => applyTheme(getThemePreference());
  sync();
  darkQuery.addEventListener('change', sync);
  window.addEventListener('storage', (event) => event.key === THEME_KEY && sync());
}
