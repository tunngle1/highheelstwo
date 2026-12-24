import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

/**
 * Лениво вычисляет путь к JSON-файлу хранилища, чтобы всегда учитывать
 * HHC_DATA_DIR и VERCEL после загрузки .env.
 *
 * @param {string} filename
 * @returns {string}
 */
export function resolveDataFilePath(filename) {
  if (process.env.HHC_DATA_DIR?.trim()) {
    return path.resolve(process.env.HHC_DATA_DIR.trim(), filename);
  }
  if (process.env.VERCEL) {
    return path.resolve('/tmp', 'high-heels-club-data', filename);
  }
  return path.resolve(process.cwd(), 'data', filename);
}

/**
 * Атомарная запись JSON на диск: запись во временный файл + rename.
 * Защищает данные от обнуления при параллельных запросах или перезапуске процесса.
 *
 * @param {string} filePath
 * @param {unknown} data
 * @returns {Promise<void>}
 */
export async function writeJsonAtomic(filePath, data) {
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmpPath, filePath);
}
