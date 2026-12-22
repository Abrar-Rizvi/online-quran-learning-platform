import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WidgetError } from "@/components/admin/dashboard/widget";
import { ForbiddenNotice } from "@/components/admin/forbidden";
import { StatePageEditor } from "@/components/admin/pages/state-page-editor";
import { adminFetch } from "@/lib/admin-api";
import { isStatePageId, type AdminStatePage } from "@/lib/state-pages";

export const metadata: Metadata = { title: "Edit page" };

export default async function AdminEditPage({ params }: PageProps<"/admin/pages/[id]">) {
  const { id } = await params;
  if (!isStatePageId(id)) notFound();

  const result = await adminFetch<AdminStatePage>(`/admin/pages/${id}`);
  if (!result.ok) {
    if (result.status === 404) notFound();
    if (result.status === 403) return <ForbiddenNotice />;
    return <WidgetError title="Edit page" retryHref={`/admin/pages/${id}`} />;
  }

  return <StatePageEditor key={result.data.id} page={result.data} />;
}
