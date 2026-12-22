import type { Metadata } from "next";
import { ForbiddenNotice } from "@/components/admin/forbidden";
import { WidgetCard, WidgetEmpty, WidgetError } from "@/components/admin/dashboard/widget";
import { Button } from "@/components/ui";
import { adminFetch } from "@/lib/admin-api";
import type { AdminStatePageSummary } from "@/lib/state-pages";

export const metadata: Metadata = { title: "Pages" };

export default async function AdminPages() {
  const result = await adminFetch<AdminStatePageSummary[]>("/admin/pages");
  if (!result.ok) {
    return result.status === 403 ? <ForbiddenNotice /> : <WidgetError title="Pages" retryHref="/admin/pages" />;
  }
  if (result.data.length === 0) {
    return <WidgetEmpty title="Pages" text="There are no state pages to edit." />;
  }

  return (
    <WidgetCard title="Pages">
      <ul className="divide-y divide-[var(--border)]">
        {result.data.map(({ id, title, slug, status }) => (
          <li key={id} className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0 last:pb-0">
            <div className="min-w-0">
              <p className="font-semibold text-[var(--text)]">{title}</p>
              <p className="mt-1 break-all text-sm text-[var(--text-muted)]">/{slug}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-[var(--green-50)] px-3 py-1 text-sm capitalize text-[var(--green-900)]">{status}</span>
              <Button href={`/admin/pages/${id}`} variant="secondary" size="sm" aria-label={`Edit ${title}`}>Edit</Button>
            </div>
          </li>
        ))}
      </ul>
    </WidgetCard>
  );
}
