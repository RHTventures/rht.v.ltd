export const BOOT_RECOVERY_STORAGE_KEY = 'rht_boot_recovery_ts';
export const BOOT_RETRY_WINDOW_MS = 30_000;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const RECOVERABLE_ERROR_PATTERNS = [
  /failed to fetch dynamically imported module/i,
  /importing a module script failed/i,
  /error loading dynamically imported module/i,
  /outdated optimize dep/i,
  /loading chunk [\w-]+ failed/i,
  /failed to load module script/i,
];

/**
 * Identifies transient Vite / ES module / chunk loading failures that can be
 * cleanly resolved with a single fresh reload (e.g. cold boot or stale chunk).
 */
export function isRecoverableModuleError(errorLike: unknown): boolean {
  if (!errorLike) return false;
  const message =
    typeof errorLike === 'string'
      ? errorLike
      : errorLike instanceof Error
        ? errorLike.message
        : typeof errorLike === 'object' && 'message' in errorLike
          ? String((errorLike as { message?: unknown }).message || '')
          : String(errorLike);

  return RECOVERABLE_ERROR_PATTERNS.some((pattern) => pattern.test(message));
}

/**
 * Returns true if an automatic boot recovery reload is allowed right now.
 * Prevents infinite reload loops by enforcing a strict cooldown window.
 */
export function shouldAttemptBootReload(
  storage: Pick<StorageLike, 'getItem'> | null | undefined,
  nowMs: number = Date.now(),
  windowMs: number = BOOT_RETRY_WINDOW_MS
): boolean {
  if (!storage) return true;
  try {
    const raw = storage.getItem(BOOT_RECOVERY_STORAGE_KEY);
    if (!raw) return true;
    const lastAttempt = Number(raw);
    if (!Number.isFinite(lastAttempt) || lastAttempt <= 0) return true;
    return nowMs - lastAttempt >= windowMs;
  } catch {
    return false;
  }
}

/**
 * Records a recovery reload attempt and executes the reload callback at most once
 * per cooldown window. Returns true if reload was triggered, false if rate-limited.
 */
export function attemptSingleBootReload(
  storage: StorageLike | null | undefined,
  reloadFn: () => void,
  nowMs: number = Date.now()
): boolean {
  if (!shouldAttemptBootReload(storage, nowMs)) {
    return false;
  }
  try {
    storage?.setItem(BOOT_RECOVERY_STORAGE_KEY, String(nowMs));
  } catch {
    // Ignore private-browsing storage restrictions
  }
  reloadFn();
  return true;
}

declare global {
  interface Window {
    __RHT_APP_MOUNTED__?: boolean;
    __RHT_MARK_MOUNTED__?: () => void;
  }
}

/**
 * Signals to the inline HTML boot watchdog that React has mounted cleanly.
 */
export function markAppMounted(): void {
  if (typeof window === 'undefined') return;
  window.__RHT_APP_MOUNTED__ = true;
  if (typeof window.__RHT_MARK_MOUNTED__ === 'function') {
    window.__RHT_MARK_MOUNTED__();
  }
}
