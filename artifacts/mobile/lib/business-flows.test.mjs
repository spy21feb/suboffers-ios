import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildBusinessListingInput,
  getMissingBusinessListingFields,
  isBusinessClaimRedeemed,
  parseClaimCode,
  redeemBusinessClaim,
  saveBusinessListing,
} from './business-flows.ts';

const validListing = {
  title: 'Lunch special',
  category: 'food',
  city_id: 7,
  address: '12 Main Street',
  description: 'A weekday lunch offer',
  tags_csv: 'lunch',
  start_date: '2026-11-20 09:00',
  end_date: '2026-11-21 18:00',
  like_value: 0.25,
};

test('business listing validation accepts all required fields', () => {
  assert.deepEqual(getMissingBusinessListingFields(validListing), []);
});

test('business listing validation identifies every missing required field', () => {
  assert.deepEqual(
    getMissingBusinessListingFields({
      title: '',
      category: '',
      city_id: 0,
      address: '',
      description: '',
      start_date: '',
      end_date: '',
    }),
    ['title', 'category', 'city', 'address', 'description', 'start time', 'end time'],
  );
});

test('listing input includes a picked image and omits it when no image is selected', () => {
  const image = new Blob(['image bytes'], { type: 'image/jpeg' });
  assert.equal(buildBusinessListingInput(validListing, image).image, image);
  assert.equal('image' in buildBusinessListingInput(validListing), false);
});

test('creating a business listing saves data and refreshes business listing queries', async () => {
  const calls = [];
  const outcome = await saveBusinessListing({
    editingId: 0,
    body: validListing,
    create: async (body) => calls.push(['create', body]),
    update: async (id, body) => calls.push(['update', id, body]),
    invalidate: async () => calls.push(['invalidate']),
  });

  assert.equal(outcome, 'created');
  assert.deepEqual(calls, [['create', validListing], ['invalidate']]);
});

test('updating a business listing uses its ID and refreshes business listing queries', async () => {
  const calls = [];
  const outcome = await saveBusinessListing({
    editingId: 35,
    body: validListing,
    create: async (body) => calls.push(['create', body]),
    update: async (id, body) => calls.push(['update', id, body]),
    invalidate: async () => calls.push(['invalidate']),
  });

  assert.equal(outcome, 'updated');
  assert.deepEqual(calls, [['update', 35, validListing], ['invalidate']]);
});

test('a failed listing save does not invalidate queries or report success', async () => {
  let invalidated = false;
  await assert.rejects(
    saveBusinessListing({
      editingId: 35,
      body: validListing,
      create: async () => undefined,
      update: async () => {
        throw new Error('Offer could not be saved.');
      },
      invalidate: async () => {
        invalidated = true;
      },
    }),
    /could not be saved/,
  );
  assert.equal(invalidated, false);
});

test('manual claim lookup accepts a code or extracts one from a QR URL', () => {
  assert.equal(parseClaimCode('  ab12cd34  '), 'AB12CD34');
  assert.equal(parseClaimCode('https://offers.example/claim?code=xy-7654'), 'XY-7654');
  assert.equal(parseClaimCode('---'), '');
});

test('business claim redemption submits the claim ID and reports success', async () => {
  const verifiedIds = [];
  const redeemed = await redeemBusinessClaim(81, async (claimId) => {
    verifiedIds.push(claimId);
  });

  assert.equal(redeemed, true);
  assert.deepEqual(verifiedIds, [81]);
});

test('business claim redemption does not call the API without a claim ID', async () => {
  let called = false;
  const redeemed = await redeemBusinessClaim(undefined, async () => {
    called = true;
  });

  assert.equal(redeemed, false);
  assert.equal(called, false);
});

test('already-redeemed business claims are recognized and stay out of pending state', () => {
  assert.equal(isBusinessClaimRedeemed('verified'), true);
  assert.equal(isBusinessClaimRedeemed('pending'), false);
  assert.equal(isBusinessClaimRedeemed(undefined), false);
});
