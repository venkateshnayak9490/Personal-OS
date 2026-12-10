// Runs before the app loads so the page never flashes the wrong theme.
// Keep in sync with src/app/theme.ts (storage key + values).
(function () {
  var pref = 'light';
  try {
    var saved = localStorage.getItem('pos-theme');
    if (saved === 'light' || saved === 'dark' || saved === 'system') pref = saved;
  } catch (e) {
    /* storage unavailable: use default */
  }
  try {
    if (localStorage.getItem('pos-plain') === '1') document.documentElement.classList.add('plain');
  } catch (e) {
    /* storage unavailable: show the sky */
  }
  var dark = pref === 'dark' || (pref === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  var root = document.documentElement;
  root.classList.toggle('dark', dark);
  root.style.colorScheme = dark ? 'dark' : 'light';
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', dark ? '#061415' : '#e2f2ed');
})();
