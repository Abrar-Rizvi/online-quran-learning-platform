"use server";

import { revalidatePath } from "next/cache";
import { adminFetch } from "@/lib/admin-api";
import { requireOwnerRole } from "@/lib/admin-data";

export async function deleteConversations(ids: number[]) {
  await requireOwnerRole();
  if (!Array.isArray(ids) || ids.length === 0 || ids.some((id) => !Number.isSafeInteger(id) || id <= 0)) {
    return null;
  }

  const deleted: number[] = [];
  const alreadyDeleted: number[] = [];
  const failed: { id: number; status: number }[] = [];

  try {
    for (const id of new Set(ids)) {
      const result = await adminFetch<void>(`/admin/conversations/${id}`, { method: "DELETE" });
      if (result.ok) deleted.push(id);
      else if (result.status === 404) alreadyDeleted.push(id);
      else failed.push({ id, status: result.status });
    }
  } finally {
    revalidatePath("/admin/conversations");
  }

  return { deleted, alreadyDeleted, failed };
}
