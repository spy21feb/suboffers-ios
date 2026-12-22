export interface ApiEnvelope<T = Record<string, unknown>> {
  data: T;
  error?: unknown;
}

export interface City {
  id: number;
  name: string;
  latitude?: number | null;
  longitude?: number | null;
  coverage_radius_km?: number;
}

export interface Category {
  key: string;
  label: string;
}

export interface OfferTag {
  id: number;
  name: string;
}

export interface HeroSlide {
  id?: number;
  hero_setting_id?: number;
  listing_title?: string;
  listing_description?: string;
  image_url?: string | null;
  badge1_text?: string;
  badge2_text?: string;
  eyebrow_text?: string;
  heading_black?: string;
  heading_red?: string;
  heading_black2?: string;
}

export interface Offer {
  id: number;
  title: string;
  description?: string;
  category?: Category;
  city?: City;
  address?: string;
  image_url?: string | null;
  start_date?: string;
  end_date?: string;
  status?: string;
  is_featured?: boolean;
  can_claim?: boolean;
  claimed_today?: boolean;
  today_claim?: Claim;
  likes_count?: number;
  shares_count?: number;
  liked_by_me?: boolean;
  shared_today?: boolean;
  shares_today?: number;
  like_value?: string | number;
  business?: { id?: number; name?: string; venue_path?: string };
  tags?: OfferTag[];
}

export interface Claim {
  id?: number;
  claim_code?: string;
  qr_url?: string | null;
  status?: string;
  claimed_at?: string;
  created_at?: string;
  is_expired?: boolean | number;
  listing?: { id?: number; title?: string; city?: string };
}

export interface User {
  id?: number;
  role?: 'visitor' | 'business' | string;
  display_name?: string;
  email?: string;
  phone?: string;
  business_name?: string;
  is_business_active?: boolean;
}

export function apiData<T>(result: ApiEnvelope | undefined): T | undefined {
  return result?.data as T | undefined;
}

export function formatMoney(value: unknown): string {
  const amount = Number(value ?? 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function shortDate(value?: string): string {
  if (!value) return '';
  const normalized = /(?:Z|[+-]\d{2}:\d{2})$/i.test(value)
    ? value
    : value.replace(' ', 'T') + '+05:30';
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-IN', {
    month: 'short',
    day: 'numeric',
  }).format(date);
}
