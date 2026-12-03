import type { Metadata } from "next";
import { Suspense } from "react";
import { ConversationList } from "@/components/admin/conversations/conversation-list";
import { ConversationTranscript, TranscriptSkeleton } from "@/components/admin/conversations/conversation-transcript";
import { WidgetError } from "@/components/admin/dashboard/widget";
import { ForbiddenNotice } from "@/components/admin/forbidden";
import { Pagination } from "@/components/admin/ui/pagination";
import { getAdminConversations, requireOwnerRole, type AdminConversation } from "@/lib/admin-data";
import { formatAdminDateTime, parseApiDate } from "@/lib/admin-format";

export const metadata: Metadata = { title: "Conversations" };

const PAGE_SIZE = 25;
const ROUTE = "/admin/conversations";

function positiveInteger(value: string | string[] | undefined) {
  const number = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : 0;
  return Number.isSafeInteger(number) && number > 0 ? number : undefined;
}

function pageHref(page: number) {
  return page === 1 ? ROUTE : `${ROUTE}?page=${page}`;
}

export default async function AdminConversationsPage({ searchParams }: PageProps<"/admin/conversations">) {
  await requireOwnerRole();
  const { page: requestedPage, view } = await searchParams;
  const result = await getAdminConversations();

  if (!result.ok) {
    if (result.status === 403) return <ForbiddenNotice />;
    return <WidgetError title="Conversations" retryHref={pageHref(positiveInteger(requestedPage) ?? 1)} />;
  }

  const total = result.data.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(positiveInteger(requestedPage) ?? 1, totalPages);
  const start = (page - 1) * PAGE_SIZE;
  const closeHref = pageHref(page);
  const viewId = positiveInteger(view);
  const selected = result.data.find((conversation) => conversation.id === viewId);
  const formatRow = (conversation: AdminConversation) => ({
    id: conversation.id,
    started: formatAdminDateTime(parseApiDate(conversation.started_at)),
    lastActivity: formatAdminDateTime(parseApiDate(conversation.last_message_at)),
    messageCount: conversation.message_count,
  });

  const rows = result.data.slice(start, start + PAGE_SIZE).map(formatRow);
  const viewHref = (id: number) => `${closeHref}${page === 1 ? "?" : "&"}view=${id}`;

  return (
    <ConversationList
      total={total}
      start={start}
      rows={rows.map((row) => ({ ...row, href: viewHref(row.id) }))}
      viewId={viewId}
      active={selected ? formatRow(selected) : undefined}
      closeHref={closeHref}
      pagination={totalPages > 1 ? <Pagination page={page} totalPages={totalPages} hrefFor={pageHref} /> : null}
      transcript={selected && (
        <Suspense key={selected.id} fallback={<TranscriptSkeleton />}>
          <ConversationTranscript id={selected.id} retryHref={viewHref(selected.id)} />
        </Suspense>
      )}
    />
  );
}
