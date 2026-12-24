export function hasPostgresConfig(env?: Record<string, string | undefined>): boolean;
export function buildPgPoolConfig(
  databaseUrl: string,
  env?: Record<string, string | undefined>,
  options?: { disableSsl?: boolean }
): Record<string, unknown>;
export function loadPgJson<T = unknown>(storeKey: string): Promise<T | null>;
export function savePgJson(storeKey: string, payload: unknown): Promise<void>;
export function checkPgConnection(): Promise<{ ok: boolean; error?: string }>;
export function closePgPool(): Promise<void>;
