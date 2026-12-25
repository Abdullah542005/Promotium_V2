// Sets the theme before first paint. Keep in step with src/utils/theme.js
// A separate file, because the security headers do not allow inline scripts.
(function () {
  var saved = null;
  try {
    saved = localStorage.getItem('promotium.theme');
  } catch {
    // Storage is blocked, so the default applies
  }
  var dark =
    saved === 'dark' || (saved === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
})();
