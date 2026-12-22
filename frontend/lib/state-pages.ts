export const STATE_PAGES_TAG = "state-pages";

export const PAGE_LIMITS = {
  title: 200,
  intro: 600,
  body: 40_000,
  image_path: 2048,
  image_alt: 125,
  image_caption: 300,
  meta_title: 70,
  meta_description: 160,
} as const;

export interface StatePageSummary {
  slug: string;
  title: string;
  updated_at: string;
}

export type PageStatus = "draft" | "published";
export type StatePageFields = Record<keyof typeof PAGE_LIMITS, string> & { status: PageStatus };

export type StatePage = StatePageSummary & Omit<StatePageFields, "status">;

export interface AdminStatePageSummary extends StatePageSummary {
  id: number;
  status: PageStatus;
}

export type AdminStatePage = AdminStatePageSummary & StatePageFields;

export type StatePageList = { ok: true; pages: StatePageSummary[] } | { ok: false };

export function statePagePath(slug: string) {
  return `/${slug}`;
}

export function isStatePageId(id: string): boolean {
  return /^[1-9]\d{0,9}$/.test(id) && Number(id) <= 2_147_483_647;
}
