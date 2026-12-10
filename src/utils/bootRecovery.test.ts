import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOOT_RECOVERY_STORAGE_KEY,
  BOOT_RETRY_WINDOW_MS,
  attemptSingleBootReload,
  isRecoverableModuleError,
  shouldAttemptBootReload,
  type StorageLike,
} from './bootRecovery';

function createMemoryStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

test('shouldAttemptBootReload allows first attempt and blocks immediate repeat within cooldown', () => {
  const storage = createMemoryStorage();
  const t0 = 1_700_000_000_000;

  assert.equal(shouldAttemptBootReload(storage, t0), true);

  let reloads = 0;
  const triggeredFirst = attemptSingleBootReload(storage, () => {
    reloads += 1;
  }, t0);
  assert.equal(triggeredFirst, true);
  assert.equal(reloads, 1);
  assert.equal(storage.getItem(BOOT_RECOVERY_STORAGE_KEY), String(t0));

  // Within cooldown window -> must NOT reload again (prevents infinite loop)
  const triggeredSecond = attemptSingleBootReload(storage, () => {
    reloads += 1;
  }, t0 + 5_000);
  assert.equal(triggeredSecond, false);
  assert.equal(reloads, 1);

  // After cooldown expires -> allowed again
  const triggeredAfterWindow = attemptSingleBootReload(storage, () => {
    reloads += 1;
  }, t0 + BOOT_RETRY_WINDOW_MS + 1);
  assert.equal(triggeredAfterWindow, true);
  assert.equal(reloads, 2);
});

test('shouldAttemptBootReload handles malformed storage values safely', () => {
  const storage = createMemoryStorage();
  storage.setItem(BOOT_RECOVERY_STORAGE_KEY, 'not-a-timestamp');
  assert.equal(shouldAttemptBootReload(storage, 100_000), true);
});

test('isRecoverableModuleError matches transient Vite and dynamic module failures only', () => {
  assert.equal(
    isRecoverableModuleError(new Error('Failed to fetch dynamically imported module: /src/App.tsx')),
    true
  );
  assert.equal(
    isRecoverableModuleError('TypeError: Importing a module script failed.'),
    true
  );
  assert.equal(
    isRecoverableModuleError('504 (Outdated Optimize Dep)'),
    true
  );
  assert.equal(
    isRecoverableModuleError('Loading chunk vendor-123 failed'),
    true
  );
  assert.equal(
    isRecoverableModuleError(new Error('Cannot read properties of undefined')),
    false
  );
  assert.equal(isRecoverableModuleError(null), false);
});
