import fs from 'fs';
import path from 'path';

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
    const filePath = path.join(process.cwd(), fileName);
    const existing = await readJsonArray(filePath, logLabel);
    existing.push(record);
    const bounded = existing.length > maxRecords ? existing.slice(-maxRecords) : existing;
    await fs.promises.writeFile(filePath, JSON.stringify(bounded, null, 2));
    console.log(`[${logLabel}] Saved locally. Total stored: ${bounded.length}`);
    return true;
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
    const filePath = path.join(process.cwd(), fileName);
    list = (await readJsonArray(filePath, logLabel)).filter(
      (item): item is string => typeof item === 'string',
    );
    if (!list.includes(value)) {
      list.push(value);
      if (list.length > maxRecords) {
        list = list.slice(-maxRecords);
      }
      await fs.promises.writeFile(filePath, JSON.stringify(list, null, 2));
      console.log(`[${logLabel}] Added entry locally. Total count: ${list.length}`);
    }
    return { savedLocally: true, totalCount: list.length };
  } catch (fsError) {
    console.warn(`[${logLabel}] Could not update ${fileName} (read-only runtime):`, fsError);
    return { savedLocally: false, totalCount: list.length };
  }
}
