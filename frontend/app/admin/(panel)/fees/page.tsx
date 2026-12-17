import type { Metadata } from "next";
import { FeePlanCard } from "@/components/admin/fees/fee-plan-card";
import { WidgetEmpty, WidgetError, cardClasses } from "@/components/admin/dashboard/widget";
import { ForbiddenNotice } from "@/components/admin/forbidden";
import { adminFetch } from "@/lib/admin-api";
import { requireOwnerRole } from "@/lib/admin-data";
import type { AdminFeePlan } from "@/lib/admin-fees";
import { comparePlans, planKey } from "@/lib/plans";

export const metadata: Metadata = { title: "Fees" };

export default async function AdminFeesPage() {
  await requireOwnerRole();
  const result = await adminFetch<AdminFeePlan[]>("/admin/fee-plans");
  if (!result.ok) {
    return result.status === 403 ? <ForbiddenNotice /> : <WidgetError title="Fees" retryHref="/admin/fees" />;
  }

  return (
    <div className="mx-auto max-w-[1400px]">
      {result.data.length > 0 ? (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[...result.data].sort(comparePlans).map((plan) => (
            <li key={planKey(plan)}>
              <FeePlanCard key={JSON.stringify([plan.fee, plan.currency, plan.is_active])} plan={plan} />
            </li>
          ))}
        </ul>
      ) : (
        <div className={cardClasses}>
          <WidgetEmpty title="No fee plans yet." text="Fee plans will appear once courses have schedules." />
        </div>
      )}
    </div>
  );
}
