import "server-only";

import { cache } from "react";
import { STATE_PAGES_TAG, type StatePage, type StatePageList } from "./state-pages";

const API_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export const getStatePages = cache(async (fresh = false): Promise<StatePageList> => {
  try {
    const res = await fetch(`${API_URL}/pages`, {
      ...(fresh
        ? { cache: "no-store" }
        : { next: { tags: [STATE_PAGES_TAG], revalidate: 300 } }),
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const pages: unknown = await res.json();
      if (Array.isArray(pages)) return { ok: true, pages };
    }
  } catch {
    // An unavailable index should never prevent visitors from using the site navigation.
  }
  return { ok: false };
});

export const getStatePage = cache(async (slug: string): Promise<StatePage | null> => {
  if (!/^online-quran-classes-in-[a-z]+(?:-[a-z]+)*$/.test(slug)) return null;
  // Check publication on each public request. React shares the result with metadata.
  const res = await fetch(`${API_URL}/pages/${encodeURIComponent(slug)}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(4000),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("Could not load the state page");
  return res.json() as Promise<StatePage>;
});
