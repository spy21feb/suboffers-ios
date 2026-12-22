import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createGoogleAuthUrl,
  exchangeGoogleCodeOnce,
  normalizeGoogleRole,
  parseGoogleCallback,
  parseGoogleSession,
  safeGoogleDestination,
} from './google-auth.ts';

const code = 'a'.repeat(64);
const callback = 'suboffers://auth/google/complete?role=visitor&next=%2F%28tabs%29';

test('Google auth URL keeps the role, native destination, and callback', () => {
  const url = new URL(
    createGoogleAuthUrl({
      apiBaseUrl: 'https://offer.saintsys.com',
      callbackUrl: callback,
      role: 'business',
      next: '/business',
    }),
  );

  assert.equal(url.origin, 'https://offer.saintsys.com');
  assert.equal(url.pathname, '/auth/google');
  assert.equal(url.searchParams.get('role'), 'business');
  assert.equal(url.searchParams.has('app'), false);
  assert.equal(url.searchParams.get('next'), '/business');
  assert.equal(url.searchParams.get('redirect_uri'), callback);
});

test('Google auth does not request the legacy web app callback', () => {
  const url = new URL(
    createGoogleAuthUrl({
      apiBaseUrl: 'https://offer.saintsys.com',
      callbackUrl: 'exp://127.0.0.1:8081/--/auth/google/complete?role=visitor&next=%2F%28tabs%29',
      role: 'visitor',
      next: '/(tabs)',
    }),
  );

  assert.equal(url.searchParams.has('app'), false);
  assert.match(url.searchParams.get('redirect_uri'), /^exp:\/\//);
});

test('unsafe destinations fall back to the correct account home', () => {
  assert.equal(safeGoogleDestination('//outside.example/path', 'visitor'), '/(tabs)');
  assert.equal(safeGoogleDestination('https://outside.example', 'business'), '/business');
  assert.equal(safeGoogleDestination('/app/#/', 'visitor'), '/(tabs)');
  assert.equal(safeGoogleDestination('/app/#/', 'business'), '/business');
  assert.equal(safeGoogleDestination('/business?tab=offers', 'business'), '/business?tab=offers');
  assert.equal(safeGoogleDestination('/listing/42', 'visitor'), '/listing/42');
  assert.equal(safeGoogleDestination('/premium', 'visitor'), '/premium');
  assert.equal(normalizeGoogleRole('business'), 'business');
  assert.equal(normalizeGoogleRole('unexpected'), 'visitor');
});

test('Google auth never sends the legacy /app page as a mobile destination', () => {
  const url = new URL(
    createGoogleAuthUrl({
      apiBaseUrl: 'https://offer.saintsys.com',
      callbackUrl: callback,
      role: 'visitor',
      next: '/app/#/',
    }),
  );

  assert.equal(url.searchParams.get('next'), '/(tabs)');
});

test('Google callback accepts only the expected return link and a short-lived code', () => {
  assert.equal(
    parseGoogleCallback(
      `suboffers://auth/google/complete?code=${code}&role=visitor`,
      'suboffers://auth/google/complete?role=visitor',
    ),
    code,
  );

  assert.throws(
    () =>
      parseGoogleCallback(
        `https://outside.example/callback?code=${code}`,
        'suboffers://auth/google/complete',
      ),
    /unexpected link/,
  );
  assert.throws(
    () =>
      parseGoogleCallback(
        'suboffers://auth/google/complete?code=not-a-valid-code',
        'suboffers://auth/google/complete',
      ),
    /expired/,
  );
});

test('Google session must contain a token and match the requested role', () => {
  assert.deepEqual(
    parseGoogleSession(
      { data: { token: 'secure-session-token', user: { id: 21, role: 'business' } } },
      'business',
    ),
    { token: 'secure-session-token', user: { id: 21, role: 'business' } },
  );
  assert.throws(
    () =>
      parseGoogleSession(
        { data: { token: 'visitor-token', user: { role: 'visitor' } } },
        'business',
      ),
    /not linked to a SubOffers business account/,
  );
  assert.throws(
    () => parseGoogleSession({ data: { user: { role: 'visitor' } } }, 'visitor'),
    /valid sign-in session/,
  );
});

test('duplicate Google callback events exchange and save a session only once', async () => {
  const uniqueCode = 'b'.repeat(64);
  let exchangeCount = 0;
  let saveCount = 0;
  const options = {
    code: uniqueCode,
    role: 'visitor',
    exchange: async () => {
      exchangeCount += 1;
      await Promise.resolve();
      return { data: { token: 'visitor-session', user: { role: 'visitor' } } };
    },
    saveSession: async () => {
      saveCount += 1;
    },
  };

  await Promise.all([exchangeGoogleCodeOnce(options), exchangeGoogleCodeOnce(options)]);
  await exchangeGoogleCodeOnce(options);

  assert.equal(exchangeCount, 1);
  assert.equal(saveCount, 1);
});
