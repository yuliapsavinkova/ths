export const STALE_ASSET_RECOVERY_JS = `(function () {
  var now = Date.now();
  var key = 'yulia_asset_reload_ts';
  try {
    var prev = Number(window.sessionStorage.getItem(key) || '0');
    if (now - prev < 30000) return;
    window.sessionStorage.setItem(key, String(now));
  } catch (_e) {}
  try {
    var url = new URL(window.location.href);
    var v = Number(url.searchParams.get('_v') || '0');
    if (v && now - v < 30000) return;
    url.searchParams.set('_v', String(now));
    window.location.replace(url.toString());
  } catch (_e2) {}
})();
`;
