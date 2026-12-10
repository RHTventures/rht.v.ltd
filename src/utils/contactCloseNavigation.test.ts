import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveContactCloseAction } from './contactCloseNavigation';

test('resolveContactCloseAction uses history-back when React Router has a prior in-app route', () => {
  assert.deepEqual(
    resolveContactCloseAction({
      historyIdx: 2,
      historyLength: 3,
      referrerUrl: '',
      currentOrigin: 'https://example.com',
    }),
    { kind: 'history-back' }
  );
});

test('resolveContactCloseAction returns same-origin referrer path when opened in fresh router stack', () => {
  assert.deepEqual(
    resolveContactCloseAction({
      historyIdx: 0,
      historyLength: 1,
      referrerUrl: 'https://example.com/Md.Rahat.Iqbal?section=profile',
      currentOrigin: 'https://example.com',
      currentPathname: '/contact',
    }),
    { kind: 'route', path: '/Md.Rahat.Iqbal?section=profile' }
  );
});

test('resolveContactCloseAction falls back to home when no prior page or external referrer exists', () => {
  assert.deepEqual(
    resolveContactCloseAction({
      historyIdx: 0,
      historyLength: 1,
      referrerUrl: 'https://external-site.example/links',
      currentOrigin: 'https://example.com',
    }),
    { kind: 'route', path: '/' }
  );

  assert.deepEqual(
    resolveContactCloseAction({
      historyIdx: 0,
      historyLength: 2,
      referrerUrl: 'https://example.com/contact',
      currentOrigin: 'https://example.com',
    }),
    { kind: 'route', path: '/' }
  );
});
