import type { BusinessListingInput } from '@workspace/api-client-react';

export type BusinessListingRequiredFields = Pick<
  BusinessListingInput,
  'title' | 'category' | 'city_id' | 'address' | 'description' | 'start_date' | 'end_date'
>;

export function getMissingBusinessListingFields(
  fields: BusinessListingRequiredFields,
): string[] {
  const requiredFields: Array<[string, string | number]> = [
    ['title', fields.title],
    ['category', fields.category],
    ['city', fields.city_id],
    ['address', fields.address],
    ['description', fields.description],
    ['start time', fields.start_date],
    ['end time', fields.end_date],
  ];
  return requiredFields.filter(([, value]) => !value).map(([label]) => label);
}

export function buildBusinessListingInput(
  fields: Omit<BusinessListingInput, 'image'>,
  image?: Blob,
): BusinessListingInput {
  return image ? { ...fields, image } : fields;
}

export async function saveBusinessListing({
  editingId,
  body,
  create,
  update,
  invalidate,
}: {
  editingId: number;
  body: BusinessListingInput;
  create: (body: BusinessListingInput) => Promise<unknown>;
  update: (id: number, body: BusinessListingInput) => Promise<unknown>;
  invalidate: () => Promise<unknown>;
}): Promise<'created' | 'updated'> {
  if (editingId) {
    await update(editingId, body);
  } else {
    await create(body);
  }
  await invalidate();
  return editingId ? 'updated' : 'created';
}

export function parseClaimCode(value: string): string {
  const trimmed = value.trim();
  try {
    const url = new URL(trimmed);
    const queryCode = url.searchParams.get('code');
    if (queryCode) return queryCode.trim().toUpperCase();
  } catch {
    // QR values can also be plain claim codes rather than URLs.
  }
  const match = trimmed.toUpperCase().match(/[A-Z0-9]{4,16}/);
  return match?.[0] ?? '';
}

export function isBusinessClaimRedeemed(status: string | undefined): boolean {
  return status === 'verified';
}

export async function redeemBusinessClaim(
  claimId: number | undefined,
  verify: (claimId: number) => Promise<unknown>,
): Promise<boolean> {
  if (!claimId) return false;
  await verify(claimId);
  return true;
}
