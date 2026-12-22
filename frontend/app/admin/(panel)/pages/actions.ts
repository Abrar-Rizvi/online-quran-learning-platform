"use server";

import { revalidatePath, updateTag } from "next/cache";
import { adminFetch } from "@/lib/admin-api";
import { fieldFromError } from "@/lib/admin-errors";
import {
  isStatePageId,
  PAGE_LIMITS,
  STATE_PAGES_TAG,
  statePagePath,
  type AdminStatePage,
  type StatePageFields,
} from "@/lib/state-pages";

const fields = [...Object.keys(PAGE_LIMITS) as (keyof typeof PAGE_LIMITS)[], "status"] as const;

export async function saveStatePage(id: string, data: StatePageFields) {
  if (!isStatePageId(id)) return { ok: false as const, message: "Page not found." };

  const result = await adminFetch<AdminStatePage>(`/admin/pages/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
    redirectOnUnauthorized: false,
  });

  if (!result.ok) {
    return {
      ok: false as const,
      field: fieldFromError(result.status, result.detail, result.message, fields),
      message: result.status === 401
        ? "Your session expired. Sign in again to save changes."
        : result.message.replace(/^Value error, /, ""),
    };
  }

  updateTag(STATE_PAGES_TAG);
  revalidatePath(statePagePath(result.data.slug));
  revalidatePath("/sitemap.xml");
  revalidatePath("/admin/pages");
  revalidatePath(`/admin/pages/${id}`);
  revalidatePath("/admin/activity");
  return { ok: true as const, page: result.data };
}
