import { adminFetch } from "@/lib/admin-api";
import { formatAdminDateTime, parseApiDate } from "@/lib/admin-format";
import { cn } from "@/lib/utils";
import { Skeleton, WidgetEmpty } from "../dashboard/widget";
import { TranscriptUnavailable } from "./conversation-list";

interface AdminMessage {
  id: number;
  role: string;
  content: string;
  tool_called: string | null;
  registration_link_given: boolean;
  routed_to_whatsapp: boolean;
  created_at: string;
}

export function TranscriptSkeleton() {
  return (
    <div className="space-y-3" role="status">
      <span className="sr-only">Loading messages…</span>
      <Skeleton className="ml-auto h-16 w-3/4" />
      <Skeleton className="h-24 w-4/5" />
      <Skeleton className="ml-auto h-14 w-2/3" />
    </div>
  );
}

export async function ConversationTranscript({ id, retryHref }: { id: number; retryHref: string }) {
  const result = await adminFetch<AdminMessage[]>(`/admin/conversations/${id}/messages`);

  if (!result.ok) {
    if (result.status === 404) return <TranscriptUnavailable refresh />;
    return (
      <div className="rounded-[var(--radius-md)] bg-[var(--surface-alt)] px-4 py-6 text-center" role="status">
        <p className="text-sm text-[var(--error)]">Couldn&apos;t load the transcript.</p>
        <a
          href={retryHref}
          className="inline-flex min-h-11 items-center rounded-[var(--radius-sm)] px-2 text-sm font-medium text-[var(--green-700)] underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-[var(--focus-ring-color)] focus-visible:outline-offset-2"
        >
          Retry
        </a>
      </div>
    );
  }

  const messages = result.data.filter(({ role }) => role === "user" || role === "agent" || role === "assistant");
  if (messages.length === 0) {
    return <WidgetEmpty title="No messages yet." text="There are no visitor or assistant messages in this conversation." />;
  }

  return (
    <ol className="flex flex-col gap-4" aria-label="Chat transcript">
      {messages.map((message) => {
        const visitor = message.role === "user";
        const created = parseApiDate(message.created_at);

        return (
          <li
            key={message.id}
            className={cn(
              "w-fit min-w-0 max-w-[90%] space-y-2 rounded-[var(--radius-md)] border border-[var(--border)] px-3 py-2.5 text-sm",
              visitor ? "self-end bg-[var(--surface-alt)]" : "self-start bg-[var(--green-50)]",
            )}
          >
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="font-semibold text-[var(--green-900)]">{visitor ? "Visitor" : "Assistant"}</span>
              <time dateTime={created.toISOString()} className="text-xs text-[var(--text-muted)]">
                {formatAdminDateTime(created)}
              </time>
            </div>
            <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{message.content}</p>
            {(message.registration_link_given || message.routed_to_whatsapp) && (
              <ul className="flex flex-wrap gap-1.5 text-xs font-medium text-[var(--green-900)]" aria-label="Message actions">
                {message.registration_link_given && (
                  <li className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5">Registration link shared</li>
                )}
                {message.routed_to_whatsapp && (
                  <li className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5">Sent to WhatsApp</li>
                )}
              </ul>
            )}
          </li>
        );
      })}
    </ol>
  );
}
