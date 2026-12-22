import type { Claim } from './models';

interface SessionPayload<TUser> {
  token?: unknown;
  user?: TUser;
}

interface ApiResponse {
  data?: unknown;
}

export interface VisitorSession<TUser> {
  token: string;
  user: TUser;
}

export async function establishVisitorSession<TUser>({
  request,
  saveSession,
  missingSessionMessage,
}: {
  request: () => Promise<unknown>;
  saveSession: (token: string, user: TUser) => Promise<void>;
  missingSessionMessage: string;
}): Promise<VisitorSession<TUser>> {
  const response = await request();
  const data = (response as ApiResponse | undefined)?.data;
  const session = data as SessionPayload<TUser> | undefined;

  if (
    !session ||
    typeof session.token !== 'string' ||
    !session.token.trim() ||
    !session.user ||
    typeof session.user !== 'object'
  ) {
    throw new Error(missingSessionMessage);
  }

  await saveSession(session.token, session.user);
  return { token: session.token, user: session.user };
}

export function getClaimFromResponse(response: unknown): Claim {
  const outer = response as ApiResponse | undefined;
  const data = outer && 'data' in outer ? outer.data : response;
  const payload = data as { claim?: unknown } | undefined;
  const claim = payload && typeof payload === 'object' && 'claim' in payload
    ? payload.claim
    : data;

  if (!claim || typeof claim !== 'object') {
    throw new Error('The server did not return a claim code.');
  }

  return claim as Claim;
}

export async function submitRewardRedemption(
  listingId: number | null,
  redeem: (input: { data: { listing_id: number } }) => Promise<unknown>,
): Promise<boolean> {
  if (!listingId) return false;
  await redeem({ data: { listing_id: listingId } });
  return true;
}
