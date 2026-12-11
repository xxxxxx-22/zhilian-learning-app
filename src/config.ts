export type StorageAdapter = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
};

export const STORAGE_KEYS = {
  serverUrl: 'zhilian.server_url.v1',
  account: 'zhilian.account.v1',
  modePreference: 'zhilian.mode_pref.v1',
} as const;

export type AppMode = 'online' | 'offline';
export type StoredAccount = { token: string; name: string; serverUrl: string };
export type ServerState = { serverUrl: string; isCustom: boolean };

const INVALID_URL = '请输入有效的服务地址，例如 http://192.168.1.10:8000';

export function normalizeServerUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) && !/^https?:\/\//i.test(trimmed)) throw new Error(INVALID_URL);
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error(INVALID_URL);
  }
  if ((parsed.protocol !== 'http:' && parsed.protocol !== 'https:') || !parsed.hostname) {
    throw new Error(INVALID_URL);
  }
  return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '');
}

export function isLoopbackHost(url: string): boolean {
  try {
    const { hostname } = new URL(/^https?:\/\//i.test(url) ? url : `http://${url}`);
    return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]' || hostname === '::1';
  } catch {
    return false;
  }
}

function safeNormalize(raw: string): string {
  try {
    return normalizeServerUrl(raw);
  } catch {
    return '';
  }
}

export function resolveDefaultServerUrl(envApiUrl: string, webOrigin?: string): string {
  const fromEnv = safeNormalize(envApiUrl);
  if (fromEnv) return fromEnv;
  const fromWeb = safeNormalize(webOrigin ?? '');
  if (!fromWeb) return '';
  try {
    const parsed = new URL(fromWeb);
    if (!isLoopbackHost(fromWeb) || parsed.port === '8000') return fromWeb;
  } catch {}
  return '';
}

async function safeGet(storage: StorageAdapter, key: string): Promise<string | null> {
  try {
    return await storage.getItem(key);
  } catch {
    return null;
  }
}

export async function loadInitialServer(
  storage: StorageAdapter,
  envApiUrl: string,
): Promise<ServerState & { mode: AppMode }> {
  const saved = safeNormalize((await safeGet(storage, STORAGE_KEYS.serverUrl)) ?? '');
  const preference = await safeGet(storage, STORAGE_KEYS.modePreference);
  const serverUrl = saved || safeNormalize(envApiUrl);
  const mode: AppMode = preference === 'offline' ? 'offline' : serverUrl ? 'online' : 'offline';
  return { serverUrl, isCustom: Boolean(saved), mode };
}

export async function saveServerConfig(
  storage: StorageAdapter,
  rawUrl: string,
  envApiUrl: string,
): Promise<ServerState> {
  const normalized = normalizeServerUrl(rawUrl);
  if (!normalized) throw new Error('请输入服务地址。');
  const isCustom = normalized !== safeNormalize(envApiUrl);
  if (isCustom) await storage.setItem(STORAGE_KEYS.serverUrl, normalized);
  else await storage.removeItem(STORAGE_KEYS.serverUrl);
  await storage.setItem(STORAGE_KEYS.modePreference, 'online');
  return { serverUrl: normalized, isCustom };
}

export async function clearCustomServer(storage: StorageAdapter, envApiUrl: string): Promise<ServerState> {
  await storage.removeItem(STORAGE_KEYS.serverUrl);
  return { serverUrl: safeNormalize(envApiUrl), isCustom: false };
}

export async function saveModePreference(storage: StorageAdapter, mode: AppMode): Promise<void> {
  await storage.setItem(STORAGE_KEYS.modePreference, mode);
}

export async function loadStoredAccount(storage: StorageAdapter, serverUrl: string): Promise<StoredAccount | null> {
  const raw = await safeGet(storage, STORAGE_KEYS.account);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    const valid = ['token', 'name', 'serverUrl'].every(key => typeof parsed?.[key] === 'string' && parsed[key]);
    return valid && parsed.serverUrl === serverUrl
      ? { token: parsed.token, name: parsed.name, serverUrl: parsed.serverUrl }
      : null;
  } catch {
    return null;
  }
}

export async function saveStoredAccount(storage: StorageAdapter, account: StoredAccount): Promise<void> {
  await storage.setItem(STORAGE_KEYS.account, JSON.stringify(account));
}

export async function clearStoredAccount(storage: StorageAdapter): Promise<void> {
  await storage.removeItem(STORAGE_KEYS.account);
}
