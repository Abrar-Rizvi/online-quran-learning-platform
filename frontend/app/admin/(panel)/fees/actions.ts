"use server";

import { revalidatePath, updateTag } from "next/cache";
import { adminFetch } from "@/lib/admin-api";
import { requireOwnerRole } from "@/lib/admin-data";
import { fieldFromError } from "@/lib/admin-errors";
import { validateMonthlyFee, type AdminFeePlan, type FeePlanChanges } from "@/lib/admin-fees";
import { FEE_PLANS_TAG } from "@/lib/api";
import type { PlanType } from "@/lib/plans";

type Field = keyof FeePlanChanges;
type SaveResult = { ok: true } | { ok: false; field?: Field; message: string };

export async function saveFeePlan(days: number, planType: PlanType, changes: FeePlanChanges): Promise<SaveResult> {
  await requireOwnerRole();
  if (!Number.isInteger(days) || (planType !== "standard" && planType !== "weekend") || !changes) {
    return { ok: false, message: "Invalid fee plan." };
  }
  if (changes.fee !== undefined) {
    const error = typeof changes.fee === "string" ? validateMonthlyFee(changes.fee) : "Enter a valid monthly fee.";
    if (error) return { ok: false, field: "fee", message: error };
  }
  const result = await adminFetch<AdminFeePlan>(`/admin/fee-plans/${days}/${planType}`, {
    method: "PATCH",
    body: JSON.stringify(changes),
  });
  if (!result.ok) {
    return {
      ok: false,
      field: result.status === 400 && changes.is_active === false
        ? "is_active"
        : fieldFromError(result.status, result.detail, result.message, ["fee", "is_active"] as const),
      message: result.message,
    };
  }

  updateTag(FEE_PLANS_TAG);
  revalidatePath("/");
  revalidatePath("/courses/[slug]", "page");
  revalidatePath("/enroll");
  revalidatePath("/admin/fees");
  revalidatePath("/admin/trial-requests");
  revalidatePath("/admin/activity");
  return { ok: true };
}
