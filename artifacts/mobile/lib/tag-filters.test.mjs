import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildFeaturedFilters,
  buildListingFilters,
  buildTagFilters,
  reconcileSelectedTag,
} from './tag-filters.ts';

test('builds city and category filters for available tags', () => {
  assert.deepEqual(buildTagFilters('4', 'dining'), {
    city_id: 4,
    category: 'dining',
  });
  assert.deepEqual(buildTagFilters(null, null), {});
});

test('passes selected tag, category, city, and search into listing requests', () => {
  assert.deepEqual(
    buildListingFilters({
      cityId: '4',
      category: 'dining',
      tagId: 9,
      search: 'coffee',
    }),
    {
      city_id: 4,
      category: 'dining',
      tag_id: 9,
      q: 'coffee',
      page: 1,
      per_page: 24,
    },
  );
});

test('filters featured offers by city and selected tag', () => {
  assert.deepEqual(buildFeaturedFilters('4', 9), { city_id: 4, tag_id: 9 });
  assert.deepEqual(buildFeaturedFilters(null, null), {});
});

test('keeps the active tag when it is still available for the current filters', () => {
  assert.deepEqual(
    reconcileSelectedTag(7, [{ id: 7, name: 'Coffee' }, { id: 8, name: 'Dining' }]),
    { selectedTagId: 7, invalidated: false },
  );
});

test('clears an active tag when it is unavailable for the current filters', () => {
  assert.deepEqual(
    reconcileSelectedTag(7, [{ id: 8, name: 'Dining' }]),
    { selectedTagId: null, invalidated: true },
  );
});

test('keeps All tags selected when no tag is active', () => {
  assert.deepEqual(reconcileSelectedTag(null, []), {
    selectedTagId: null,
    invalidated: false,
  });
});
