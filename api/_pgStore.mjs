import pg from 'pg';

const { Pool } = pg;

/** @type {pg.Pool | null} */
let pool = null;
/** @type {boolean} */
let forceNoSsl = false;
/** @type {string | null} */
let activePoolUrl = null;
/** @type {Promise<void> | null} */
let tableReadyPromise = null;

/**
 * @param {Record<string, string | undefined>} [env]
 * @returns {boolean}
 */
export function hasPostgresConfig(env = process.env) {
  return Boolean(env?.DATABASE_URL?.trim());
}

/**
 * Собирает конфиг пула PostgreSQL для Timeweb Cloud и стандартных провайдеров.
 * Убирает sslmode из connectionString, чтобы он не конфликтовал с объектом ssl в node-postgres.
 *
 * @param {string} databaseUrl
 * @param {Record<string, string | undefined>} [env]
 * @param {{ disableSsl?: boolean }} [options]
 * @returns {pg.PoolConfig}
 */
export function buildPgPoolConfig(databaseUrl, env = process.env, options = {}) {
  const raw = String(databaseUrl || '').trim();
  let cleanUrl = raw;
  let sslModeDisabled = false;

  try {
    const parsed = new URL(raw);
    const sslMode = (parsed.searchParams.get('sslmode') || '').toLowerCase();
    if (sslMode === 'disable') {
      sslModeDisabled = true;
    }
    if (parsed.searchParams.has('sslmode')) {
      parsed.searchParams.delete('sslmode');
      cleanUrl = parsed.toString();
    }
  } catch {
    // Оставляем исходную строку как есть, если URL нестандартный
  }

  const envSslDisabled =
    String(env?.DATABASE_SSL || '').trim().toLowerCase() === 'false';
  const useSsl = !options.disableSsl && !sslModeDisabled && !envSslDisabled;

  return {
    connectionString: cleanUrl,
    ssl: useSsl ? { rejectUnauthorized: false } : false,
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  };
}

function getPool() {
  const url = process.env.DATABASE_URL?.trim() || '';
  if (!url) {
    throw new Error('DATABASE_URL is not configured');
  }
  if (!pool || activePoolUrl !== url) {
    if (pool) {
      void pool.end().catch(() => undefined);
    }
    pool = new Pool(buildPgPoolConfig(url, process.env, { disableSsl: forceNoSsl }));
    activePoolUrl = url;
    tableReadyPromise = null;
  }
  return pool;
}

function isSslUnsupportedError(err) {
  const msg = String(err?.message || '').toLowerCase();
  return msg.includes('does not support ssl connections');
}

async function queryWithSslFallback(sql, params) {
  try {
    return await getPool().query(sql, params);
  } catch (err) {
    if (!forceNoSsl && isSslUnsupportedError(err)) {
      forceNoSsl = true;
      const oldPool = pool;
      pool = null;
      tableReadyPromise = null;
      if (oldPool) {
        await oldPool.end().catch(() => undefined);
      }
      return await getPool().query(sql, params);
    }
    throw err;
  }
}

async function ensureTable() {
  if (!tableReadyPromise) {
    tableReadyPromise = queryWithSslFallback(`
      CREATE TABLE IF NOT EXISTS hhc_kv_store (
        store_key TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `)
      .then(() => undefined)
      .catch((err) => {
        tableReadyPromise = null;
        throw err;
      });
  }
  return tableReadyPromise;
}

/**
 * Читает JSON-объект хранилища по ключу из PostgreSQL.
 *
 * @param {string} storeKey
 * @returns {Promise<any | null>}
 */
export async function loadPgJson(storeKey) {
  await ensureTable();
  const res = await queryWithSslFallback(
    'SELECT payload FROM hhc_kv_store WHERE store_key = $1',
    [String(storeKey)]
  );
  if (!res.rows || res.rows.length === 0) return null;
  return res.rows[0].payload ?? null;
}

/**
 * Атомарно сохраняет JSON-объект хранилища в PostgreSQL (UPSERT).
 *
 * @param {string} storeKey
 * @param {unknown} payload
 * @returns {Promise<void>}
 */
export async function savePgJson(storeKey, payload) {
  await ensureTable();
  await queryWithSslFallback(
    `
      INSERT INTO hhc_kv_store (store_key, payload, updated_at)
      VALUES ($1, $2::jsonb, NOW())
      ON CONFLICT (store_key) DO UPDATE
      SET payload = EXCLUDED.payload, updated_at = NOW();
    `,
    [String(storeKey), JSON.stringify(payload)]
  );
}

/**
 * Проверяет подключение к PostgreSQL для /api/health (без утечки DATABASE_URL/пароля).
 *
 * @returns {Promise<{ ok: boolean; error?: string }>}
 */
export async function checkPgConnection() {
  try {
    await ensureTable();
    await queryWithSslFallback('SELECT 1 AS ok');
    return { ok: true };
  } catch (err) {
    const code = err && typeof err === 'object' && 'code' in err ? String(err.code || '') : '';
    const message = err instanceof Error ? err.message : 'connection_failed';
    const rawUrl = process.env.DATABASE_URL?.trim() || '';
    const safeMsg = rawUrl && message.includes(rawUrl) ? 'connection_failed' : message;
    return { ok: false, error: code || safeMsg };
  }
}

export async function closePgPool() {
  if (!pool) return;
  const current = pool;
  pool = null;
  activePoolUrl = null;
  tableReadyPromise = null;
  await current.end().catch(() => undefined);
}
