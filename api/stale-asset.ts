import type { VercelRequest, VercelResponse } from '@vercel/node';

const STALE_ASSET_RECOVERY_JS = `(function () {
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

export default function handler(_req: VercelRequest, res: VercelResponse) {
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  return res.status(200).send(STALE_ASSET_RECOVERY_JS);
}
