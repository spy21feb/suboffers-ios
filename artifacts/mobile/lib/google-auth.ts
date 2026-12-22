export type GoogleAuthRole = 'visitor' | 'business';

export interface GoogleAuthUser {
  role?: string;
  [key: string]: unknown;
}

export interface GoogleAuthSession {
  token: string;
  user: GoogleAuthUser;
}

const GOOGLE_CODE_PATTERN = /^[a-f0-9]{64}$/;
const exchangePromises = new Map<string, Promise<void>>();
const completedCodes = new Set<string>();

export function normalizeGoogleRole(value: unknown): GoogleAuthRole {
  return value === 'business' ? 'business' : 'visitor';
}

export function safeGoogleDestination(
  value: unknown,
  role: GoogleAuthRole,
): string {
  const fallback = role === 'business' ? '/business' : '/(tabs)';
  if (typeof value !== 'string') return fallback;

  const path = value.trim();
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\')) {
    return fallback;
  }

  try {
    const destination = new URL(path, 'https://suboffers.invalid');
    if (
      destination.origin !== 'https://suboffers.invalid' ||
      !isNativeDestination(destination.pathname)
    ) {
      return fallback;
    }
    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return fallback;
  }
}

function isNativeDestination(pathname: string): boolean {
  return (
    /^\/\(tabs\)(?:\/(?:claims|rewards|account))?$/.test(pathname) ||
    /^\/business(?:\/(?:claims|verify|listings|profile|plans|notifications))?$/.test(pathname) ||
    /^\/category\/[^/]+$/.test(pathname) ||
    /^\/listing\/\d+$/.test(pathname) ||
    pathname === '/premium'
  );
}

export function createGoogleAuthUrl({
  apiBaseUrl,
  callbackUrl,
  role,
  next,
}: {
  apiBaseUrl: string;
  callbackUrl: string;
  role: GoogleAuthRole;
  next: string;
}): string {
  let base: URL;
  try {
    base = new URL(apiBaseUrl);
  } catch {
    throw new Error('Google sign-in is not configured for this app.');
  }
  if (base.protocol !== 'https:' && base.hostname !== 'localhost' && base.hostname !== '127.0.0.1') {
    throw new Error('Google sign-in requires a secure SubOffers server.');
  }

  const startUrl = new URL('/auth/google', base);
  startUrl.searchParams.set('role', role);
  startUrl.searchParams.set('next', safeGoogleDestination(next, role));
  startUrl.searchParams.set('redirect_uri', callbackUrl);
  return startUrl.toString();
}

export function parseGoogleCallback(
  callbackUrl: string,
  expectedCallbackUrl: string,
): string {
  let received: URL;
  let expected: URL;
  try {
    received = new URL(callbackUrl);
    expected = new URL(expectedCallbackUrl);
  } catch {
    throw new Error('Google sign-in returned an invalid link. Please try again.');
  }

  if (
    received.protocol !== expected.protocol ||
    received.host !== expected.host ||
    received.pathname !== expected.pathname
  ) {
    throw new Error('Google sign-in returned an unexpected link. Please try again.');
  }

  const fragment = received.hash.startsWith('#')
    ? new URLSearchParams(received.hash.slice(1))
    : new URLSearchParams();
  const providerError = received.searchParams.get('error') ?? fragment.get('error');
  if (providerError) {
    throw new Error('Google sign-in was not completed. You can try again or use email sign-in.');
  }

  const code =
    received.searchParams.get('code') ??
    fragment.get('code') ??
    '';
  if (!GOOGLE_CODE_PATTERN.test(code)) {
    throw new Error('This Google sign-in link has expired. Please try again.');
  }
  return code;
}

export function parseGoogleSession(
  response: unknown,
  expectedRole: GoogleAuthRole,
): GoogleAuthSession {
  const envelope = response as { data?: unknown } | null;
  const data = envelope?.data as Partial<GoogleAuthSession> | undefined;
  if (
    !data ||
    typeof data.token !== 'string' ||
    !data.token.trim() ||
    !data.user ||
    typeof data.user !== 'object'
  ) {
    throw new Error('SubOffers did not return a valid sign-in session. Please try again.');
  }
  if (data.user.role !== expectedRole) {
    throw new Error(
      expectedRole === 'business'
        ? 'This Google account is not linked to a SubOffers business account.'
        : 'This Google account is not linked to a SubOffers visitor account.',
    );
  }
  return { token: data.token, user: data.user };
}

export async function exchangeGoogleCodeOnce({
  code,
  role,
  exchange,
  saveSession,
}: {
  code: string;
  role: GoogleAuthRole;
  exchange: (code: string) => Promise<unknown>;
  saveSession: (token: string, user: GoogleAuthUser) => Promise<void>;
}): Promise<void> {
  if (!GOOGLE_CODE_PATTERN.test(code)) {
    throw new Error('This Google sign-in link has expired. Please try again.');
  }
  if (completedCodes.has(code)) return;

  const existing = exchangePromises.get(code);
  if (existing) return existing;

  const pending = (async () => {
    const session = parseGoogleSession(await exchange(code), role);
    await saveSession(session.token, session.user);
    completedCodes.add(code);
    if (completedCodes.size > 8) {
      const oldest = completedCodes.values().next().value;
      if (oldest) completedCodes.delete(oldest);
    }
  })();
  exchangePromises.set(code, pending);

  try {
    await pending;
  } catch (error) {
    exchangePromises.delete(code);
    throw error;
  } finally {
    if (exchangePromises.get(code) === pending) {
      exchangePromises.delete(code);
    }
  }
}
