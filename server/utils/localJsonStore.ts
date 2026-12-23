import fs from 'fs';
import path from 'path';

const fileQueues = new Map<string, Promise<unknown>>();

function resolveSafeStorePath(fileName: string): string {
  const baseDir = path.resolve(process.cwd());
  const safeName = path.basename(fileName);
  const resolved = path.resolve(baseDir, safeName);
  if (!resolved.startsWith(baseDir + path.sep)) {
    throw new Error(`Invalid local store path: ${fileName}`);
  }
  return resolved;
}

function enqueueWrite<T>(filePath: string, task: () => Promise<T>): Promise<T> {
  const prev = fileQueues.get(filePath) ?? Promise.resolve();
  const next = prev.then(task, task);
  fileQueues.set(
    filePath,
    next.catch(() => undefined),
  );
  return next;
}

async function writeJsonAtomic(filePath: string, data: unknown): Promise<void> {
  const tempPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  await fs.promises.writeFile(tempPath, JSON.stringify(data, null, 2));
  await fs.promises.rename(tempPath, filePath);
}

async function readJsonArray(filePath: string, logLabel: string): Promise<unknown[]> {
  if (!fs.existsSync(filePath)) {
    return [];
  }
  try {
    const fileData = await fs.promises.readFile(filePath, 'utf-8');
    const parsed = JSON.parse(fileData);
    return Array.isArray(parsed) ? parsed : [];
  } catch (parseErr) {
    console.warn(`[${logLabel}] Error reading existing JSON file, resetting list:`, parseErr);
    return [];
  }
}

export async function appendJsonRecord(
  fileName: string,
  record: Record<string, unknown>,
  maxRecords: number,
  logLabel: string,
): Promise<boolean> {
  try {
    const filePath = resolveSafeStorePath(fileName);
    return await enqueueWrite(filePath, async () => {
      const existing = await readJsonArray(filePath, logLabel);
      existing.push(record);
      const bounded = existing.length > maxRecords ? existing.slice(-maxRecords) : existing;
      await writeJsonAtomic(filePath, bounded);
      console.log(`[${logLabel}] Saved locally. Total stored: ${bounded.length}`);
      return true;
    });
  } catch (fsError) {
    console.warn(`[${logLabel}] Could not write to ${fileName} (read-only runtime):`, fsError);
    return false;
  }
}

export async function appendUniqueJsonString(
  fileName: string,
  value: string,
  maxRecords: number,
  logLabel: string,
): Promise<{ savedLocally: boolean; totalCount: number }> {
  let list: string[] = [];
  try {
    const filePath = resolveSafeStorePath(fileName);
    return await enqueueWrite(filePath, async () => {
      list = (await readJsonArray(filePath, logLabel)).filter(
        (item): item is string => typeof item === 'string',
      );
      if (!list.includes(value)) {
        list.push(value);
        if (list.length > maxRecords) {
          list = list.slice(-maxRecords);
        }
        await writeJsonAtomic(filePath, list);
        console.log(`[${logLabel}] Added entry locally. Total count: ${list.length}`);
      }
      return { savedLocally: true, totalCount: list.length };
    });
  } catch (fsError) {
    console.warn(`[${logLabel}] Could not update ${fileName} (read-only runtime):`, fsError);
    return { savedLocally: false, totalCount: list.length };
  }
}
