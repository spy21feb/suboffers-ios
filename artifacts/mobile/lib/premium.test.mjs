import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  canRequestPremium,
  extractPremiumStatus,
  premiumStatusMessage,
  premiumStatusTitle,
} from './premium.ts';

test('extracts Premium status from the API response and its nested premium object', () => {
  assert.deepEqual(
    extractPremiumStatus({
      data: {
        premium: {
          status: 'pending',
          membership_number: 'SUB-123',
          expires_at: '2027-11-20',
        },
      },
    }),
    {
      status: 'pending',
      membership_number: 'SUB-123',
      expires_at: '2027-11-20',
    },
  );
  assert.equal(extractPremiumStatus({ data: { status: 'active' } })?.status, 'active');
  assert.equal(extractPremiumStatus({ data: {} }), undefined);
});

test('normalizes known membership states and permits requests only when appropriate', () => {
  assert.equal(extractPremiumStatus({ data: { premium: { status: 'under_review' } } })?.status, 'pending');
  assert.equal(extractPremiumStatus({ data: { premium: { status: 'approved' } } })?.status, 'active');
  assert.equal(canRequestPremium('none'), true);
  assert.equal(canRequestPremium('declined'), true);
  assert.equal(canRequestPremium('expired'), true);
  assert.equal(canRequestPremium('pending'), false);
  assert.equal(canRequestPremium('active'), false);
  assert.equal(canRequestPremium('unknown'), false);
});

test('provides clear status text for membership states', () => {
  assert.equal(premiumStatusTitle('pending'), 'Request under review');
  assert.match(premiumStatusMessage('pending'), /review your request/);
  assert.equal(premiumStatusTitle('active'), 'Membership active');
});
