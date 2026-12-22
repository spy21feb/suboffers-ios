export type PremiumStatusKind =
  | 'none'
  | 'pending'
  | 'active'
  | 'declined'
  | 'expired'
  | 'unknown';

export interface PremiumMembershipStatus {
  status: PremiumStatusKind;
  membership_number?: string;
  expires_at?: string;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : undefined;
}

function normalizeStatus(value: unknown): PremiumStatusKind {
  if (typeof value !== 'string' || !value.trim()) return 'none';
  const status = value.trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (['none', 'inactive', 'not_requested'].includes(status)) return 'none';
  if (['pending', 'requested', 'request_sent', 'under_review'].includes(status)) return 'pending';
  if (['active', 'approved'].includes(status)) return 'active';
  if (['declined', 'rejected'].includes(status)) return 'declined';
  if (['expired', 'ended'].includes(status)) return 'expired';
  return 'unknown';
}

export function extractPremiumStatus(response: unknown): PremiumMembershipStatus | undefined {
  const envelope = asRecord(response);
  const data = asRecord(envelope?.data) ?? envelope;
  if (!data) return undefined;
  const membership = asRecord(data.premium) ?? data;
  if (typeof membership.status !== 'string') return undefined;

  return {
    status: normalizeStatus(membership.status),
    membership_number:
      typeof membership.membership_number === 'string'
        ? membership.membership_number
        : undefined,
    expires_at: typeof membership.expires_at === 'string' ? membership.expires_at : undefined,
  };
}

export function canRequestPremium(status: PremiumStatusKind): boolean {
  return status === 'none' || status === 'declined' || status === 'expired';
}

export function premiumStatusTitle(status: PremiumStatusKind): string {
  switch (status) {
    case 'active':
      return 'Membership active';
    case 'pending':
      return 'Request under review';
    case 'declined':
      return 'Request not approved';
    case 'expired':
      return 'Membership ended';
    case 'none':
      return 'Not a member yet';
    default:
      return 'Status unavailable';
  }
}

export function premiumStatusMessage(status: PremiumStatusKind): string {
  switch (status) {
    case 'active':
      return 'Your Premium membership is active.';
    case 'pending':
      return 'The Sales team will review your request. Premium starts only after approval.';
    case 'declined':
      return 'Your previous request was not approved. You can submit a new request.';
    case 'expired':
      return 'Your Premium period has ended. You can request activation again.';
    case 'none':
      return 'No membership request has been sent yet.';
    default:
      return 'We could not read your membership status. Refresh to try again.';
  }
}
