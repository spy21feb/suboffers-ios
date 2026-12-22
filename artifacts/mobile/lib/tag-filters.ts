import type { OfferTag } from '@/lib/models';

function cityParameter(cityId: string | null): { city_id?: number } {
  const value = cityId ? Number(cityId) : undefined;
  return value && Number.isFinite(value) ? { city_id: value } : {};
}

export function buildTagFilters(cityId: string | null, category: string | null) {
  return {
    ...cityParameter(cityId),
    ...(category ? { category } : {}),
  };
}

export function buildFeaturedFilters(cityId: string | null, tagId: number | null) {
  return {
    ...cityParameter(cityId),
    ...(tagId !== null ? { tag_id: tagId } : {}),
  };
}

export function buildListingFilters({
  cityId,
  category,
  tagId,
  search,
}: {
  cityId: string | null;
  category: string | null;
  tagId: number | null;
  search: string;
}) {
  return {
    ...cityParameter(cityId),
    ...(category ? { category } : {}),
    ...(tagId !== null ? { tag_id: tagId } : {}),
    ...(search ? { q: search } : {}),
    page: 1,
    per_page: 24,
  };
}

export function reconcileSelectedTag(
  selectedTagId: number | null,
  availableTags: OfferTag[],
): { selectedTagId: number | null; invalidated: boolean } {
  if (selectedTagId === null) {
    return { selectedTagId: null, invalidated: false };
  }
  const remainsAvailable = availableTags.some(
    (tag) => Number(tag.id) === selectedTagId,
  );
  return remainsAvailable
    ? { selectedTagId, invalidated: false }
    : { selectedTagId: null, invalidated: true };
}
