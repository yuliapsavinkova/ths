import type { VercelRequest, VercelResponse } from '@vercel/node';
import { STALE_ASSET_RECOVERY_JS } from '../server/utils/staleAsset.ts';

export default function handler(_req: VercelRequest, res: VercelResponse) {
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  return res.status(200).send(STALE_ASSET_RECOVERY_JS);
}
