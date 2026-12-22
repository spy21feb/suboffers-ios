import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  establishVisitorSession,
  getClaimFromResponse,
  submitRewardRedemption,
} from './visitor-flows.ts';

test('sign-in stores a valid session and returns its user', async () => {
  const user = { id: 12, role: 'visitor' };
  const saved = [];

  const session = await establishVisitorSession({
    request: async () => ({ data: { token: 'visitor-token', user } }),
    saveSession: async (token, savedUser) => {
      saved.push({ token, user: savedUser });
    },
    missingSessionMessage: 'Invalid sign-in session.',
  });

  assert.deepEqual(session, { token: 'visitor-token', user });
  assert.deepEqual(saved, [{ token: 'visitor-token', user }]);
});

test('registration stores a valid account session', async () => {
  const user = { id: 38, role: 'visitor', display_name: 'A Visitor' };
  let savedToken;

  const session = await establishVisitorSession({
    request: async () => ({ data: { token: 'new-account-token', user } }),
    saveSession: async (token) => {
      savedToken = token;
    },
    missingSessionMessage: 'Invalid registration session.',
  });

  assert.equal(session.user.display_name, 'A Visitor');
  assert.equal(savedToken, 'new-account-token');
});

test('sign-in API errors stay visible and do not save a session', async () => {
  let saved = false;

  await assert.rejects(
    establishVisitorSession({
      request: async () => {
        throw new Error('Incorrect email or password.');
      },
      saveSession: async () => {
        saved = true;
      },
      missingSessionMessage: 'Invalid sign-in session.',
    }),
    /Incorrect email or password/,
  );
  assert.equal(saved, false);
});

test('registration rejects an incomplete server session', async () => {
  let saved = false;

  await assert.rejects(
    establishVisitorSession({
      request: async () => ({ data: { token: '', user: { id: 38 } } }),
      saveSession: async () => {
        saved = true;
      },
      missingSessionMessage: 'The server did not return a valid account session.',
    }),
    /valid account session/,
  );
  assert.equal(saved, false);
});

test('registration API errors stay visible and do not save a session', async () => {
  let saved = false;

  await assert.rejects(
    establishVisitorSession({
      request: async () => {
        throw new Error('This email is already registered.');
      },
      saveSession: async () => {
        saved = true;
      },
      missingSessionMessage: 'Invalid registration session.',
    }),
    /already registered/,
  );
  assert.equal(saved, false);
});

test('claim responses expose the claim code from the API envelope', () => {
  const claim = getClaimFromResponse({
    data: {
      claim: {
        id: 91,
        claim_code: 'NJ-7K2P',
        qr_url: 'https://example.test/claim.png',
      },
    },
  });

  assert.equal(claim.claim_code, 'NJ-7K2P');
  assert.equal(claim.qr_url, 'https://example.test/claim.png');
});

test('claim responses without claim data fail rather than showing an empty claim', () => {
  assert.throws(
    () => getClaimFromResponse({ data: { claim: null } }),
    /did not return a claim code/,
  );
});

test('reward redemption submits the selected offer and reports success', async () => {
  const submitted = [];

  const result = await submitRewardRedemption(24, async ({ data }) => {
    submitted.push(data.listing_id);
    return { data: { redemption: { id: 4 } } };
  });

  assert.equal(result, true);
  assert.deepEqual(submitted, [24]);
});

test('reward redemption reports API failures without claiming success', async () => {
  await assert.rejects(
    submitRewardRedemption(24, async () => {
      throw new Error('Insufficient njoyMoney balance.');
    }),
    /Insufficient njoyMoney balance/,
  );
});

test('reward redemption does not call the API without a selected offer', async () => {
  let called = false;

  const result = await submitRewardRedemption(null, async () => {
    called = true;
  });

  assert.equal(result, false);
  assert.equal(called, false);
});
