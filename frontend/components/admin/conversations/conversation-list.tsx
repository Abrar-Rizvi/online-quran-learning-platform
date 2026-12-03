"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition, type ReactNode } from "react";
import { deleteConversations } from "@/app/admin/(panel)/conversations/actions";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";
import { cardClasses, WidgetEmpty } from "../dashboard/widget";
import { ConfirmDialog } from "../ui/confirm-dialog";
import { DetailField } from "../ui/detail-list";
import { Sheet } from "../ui/sheet";
import { useToast } from "../ui/toast";

interface ConversationSummary {
  id: number;
  started: string;
  lastActivity: string;
  messageCount: number;
}

interface ConversationRow extends ConversationSummary {
  href: string;
}

const focusRing = "focus-visible:outline-3 focus-visible:outline-[var(--focus-ring-color)] focus-visible:outline-offset-2";
const dangerOutline =
  "[--btn-secondary-fg:var(--error)] [--btn-secondary-border:var(--error)] [--btn-secondary-hover:var(--error-bg)] [--btn-secondary-active:var(--error-bg)] [--focus-ring-color:var(--error)]";

function ConversationCheckbox({
  label,
  checked,
  mixed = false,
  disabled,
  onChange,
}: {
  label: string;
  checked: boolean;
  mixed?: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = mixed;
  }, [mixed]);

  return (
    <label className={cn("relative z-10 inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-sm)] px-3 text-sm has-disabled:opacity-60", !disabled && "cursor-pointer")}>
      <input
        ref={ref}
        type="checkbox"
        aria-label={label}
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.currentTarget.checked)}
        className={cn("size-5 accent-[var(--green-700)]", !disabled && "cursor-pointer", focusRing)}
      />
      {label === "Select all on this page" && label}
    </label>
  );
}

function ConversationLink({ row }: { row: ConversationRow }) {
  return (
    <Link
      href={row.href}
      prefetch={false}
      scroll={false}
      data-view-trigger={row.id}
      aria-label={`View conversation #${row.id}`}
      className={cn("inline-flex min-h-11 items-center rounded-[var(--radius-sm)] px-1 font-semibold text-[var(--green-800)] hover:underline after:absolute after:inset-0", focusRing)}
    >
      #{row.id}
    </Link>
  );
}

function DeleteIconButton({ id, disabled, onClick }: { id: number; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={`Delete conversation #${id}`}
      disabled={disabled}
      onClick={onClick}
      className={cn("relative z-10 inline-flex size-11 cursor-pointer items-center justify-center rounded-[var(--radius-sm)] text-[var(--error)] hover:bg-[var(--error-bg)] disabled:cursor-not-allowed disabled:opacity-60", focusRing)}
    >
      <svg aria-hidden="true" className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5" />
      </svg>
    </button>
  );
}

export function TranscriptUnavailable({ refresh = false }: { refresh?: boolean }) {
  const router = useRouter();
  const requested = useRef(false);
  useEffect(() => {
    if (refresh && !requested.current) {
      requested.current = true;
      router.refresh();
    }
  }, [refresh, router]);

  return <p role="status" className="rounded-[var(--radius-md)] bg-[var(--surface-alt)] px-4 py-6 text-sm">This conversation no longer exists. It may have already been deleted.</p>;
}

export function ConversationList({
  total,
  start,
  rows,
  viewId,
  active,
  closeHref,
  pagination,
  transcript,
}: {
  total: number;
  start: number;
  rows: ConversationRow[];
  viewId?: number;
  active?: ConversationSummary;
  closeHref: string;
  pagination: ReactNode;
  transcript: ReactNode;
}) {
  const router = useRouter();
  const toast = useToast();
  const sheetTitle = useId();
  const closeSheet = useRef<(() => void) | null>(null);
  const [selected, setSelected] = useState(() => new Set<number>());
  const [confirm, setConfirm] = useState<number[]>([]);
  const [notice, setNotice] = useState("");
  const [pending, startTransition] = useTransition();

  const pageIds = rows.map(({ id }) => id);
  const selectedOnPage = pageIds.filter((id) => selected.has(id)).length;
  const allOnPage = pageIds.length > 0 && selectedOnPage === pageIds.length;
  const single = confirm.length === 1;

  function select(ids: number[], checked: boolean) {
    setSelected((previous) => {
      const next = new Set(previous);
      for (const id of ids) {
        if (checked) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }

  function close() {
    router.replace(closeHref, { scroll: false });
    requestAnimationFrame(() => {
      const trigger = Array.from(document.querySelectorAll<HTMLElement>(`[data-view-trigger="${viewId}"]`))
        .find((element) => element.getClientRects().length > 0);
      (trigger ?? document.getElementById("conversations-heading"))?.focus();
    });
  }

  function remove() {
    if (pending) return;
    setNotice("");
    startTransition(async () => {
      try {
        const result = await deleteConversations(confirm);
        if (!result) {
          toast("Couldn't delete the selected conversations. Please try again.", "error");
          return;
        }

        const { deleted, alreadyDeleted, failed } = result;
        const removed = [...deleted, ...alreadyDeleted];
        select(removed, false);
        if (viewId && removed.includes(viewId)) {
          if (closeSheet.current) closeSheet.current();
          else close();
        }

        if (single) {
          if (failed.length) {
            const reason = failed[0].status || "connection error";
            toast(`Couldn't delete conversation #${confirm[0]} (${reason}).`, "error");
          } else {
            toast(alreadyDeleted.length ? "Conversation was already deleted." : "Conversation deleted.");
          }
          return;
        }

        const summary = [
          `Deleted ${deleted.length} of ${confirm.length}.`,
          alreadyDeleted.length ? `${alreadyDeleted.length} already deleted.` : "",
          failed.length ? `${failed.length} failed: ${failed.map(({ id, status }) => `#${id} (${status || "connection error"})`).join(", ")}.` : "",
        ].filter(Boolean).join(" ");
        if (failed.length) setNotice(summary);
        else toast(summary);
      } catch {
        toast("Couldn't confirm the deletion. Check the list before trying again.", "error");
        router.refresh();
      } finally {
        setConfirm([]);
      }
    });
  }

  function rowControls(id: number) {
    return (
      <>
        <ConversationCheckbox
          label={`Select conversation #${id}`}
          checked={selected.has(id)}
          disabled={pending}
          onChange={(checked) => select([id], checked)}
        />
        <DeleteIconButton id={id} disabled={pending} onClick={() => setConfirm([id])} />
      </>
    );
  }

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-5">
      <h2 id="conversations-heading" tabIndex={-1} className="sr-only">Conversation list</h2>
      <section className={cn(cardClasses, "p-0 sm:p-0")} aria-labelledby="conversations-heading">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-[var(--border)] px-4 py-3 sm:px-5">
          <p className="text-sm text-[var(--text-muted)] tabular-nums">
            {total} {total === 1 ? "conversation" : "conversations"}
          </p>
          {rows.length > 0 && (
            <ConversationCheckbox
              label="Select all on this page"
              checked={allOnPage}
              mixed={selectedOnPage > 0 && !allOnPage}
              disabled={pending}
              onChange={(checked) => select(pageIds, checked)}
            />
          )}
        </div>

        {selected.size > 0 && (
          <div className="flex justify-end border-b border-[var(--border)] bg-[var(--surface-alt)] px-4 py-2 sm:px-5">
            <Button
              variant="secondary"
              size="sm"
              className={cn("min-h-11", dangerOutline)}
              disabled={pending}
              onClick={() => setConfirm([...selected])}
            >
              Delete selected ({selected.size})
            </Button>
          </div>
        )}
        <div role="status" aria-live="polite">
          {notice && <p className="border-b border-[var(--border)] bg-[var(--error-bg)] px-4 py-3 text-sm text-[var(--error)] sm:px-5">{notice}</p>}
        </div>

        <div className="p-4 sm:p-5">
          {total === 0 ? (
            <WidgetEmpty title="No conversations yet." text="Chats from the website assistant will appear here." />
          ) : (
            <>
              <ul className="flex flex-col gap-3 lg:hidden">
                {rows.map((row) => (
                  <li key={row.id} className="relative rounded-[var(--radius-md)] border border-[var(--border)] px-4 pb-3">
                    <div className="flex flex-wrap items-center justify-between">
                      <p className="text-sm">Conversation <ConversationLink row={row} /></p>
                      <div className="flex items-center">{rowControls(row.id)}</div>
                    </div>
                    <dl className="divide-y divide-[var(--border)] text-sm">
                      <DetailField label="Started">{row.started}</DetailField>
                      <DetailField label="Last activity">{row.lastActivity}</DetailField>
                      <DetailField label="Messages">{row.messageCount}</DetailField>
                    </dl>
                  </li>
                ))}
              </ul>

              <div className="relative -mx-2 hidden overflow-x-auto lg:block">
                <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-xs uppercase tracking-wide text-[var(--text-muted)]">
                      <th scope="col" className="w-12 px-2 pb-2.5"><span className="sr-only">Select</span></th>
                      <th scope="col" className="px-2 pb-2.5 font-medium">Conversation #</th>
                      <th scope="col" className="px-2 pb-2.5 font-medium">Started</th>
                      <th scope="col" className="px-2 pb-2.5 font-medium">Last activity</th>
                      <th scope="col" className="px-2 pb-2.5 font-medium">Messages</th>
                      <th scope="col" className="px-2 pb-2.5"><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)] tabular-nums">
                    {rows.map((row) => (
                      <tr key={row.id} className="relative hover:bg-[var(--bg)]">
                        <td className="px-2 py-1">
                          <ConversationCheckbox label={`Select conversation #${row.id}`} checked={selected.has(row.id)} disabled={pending} onChange={(checked) => select([row.id], checked)} />
                        </td>
                        <th scope="row" className="px-2 py-1 font-medium"><ConversationLink row={row} /></th>
                        <td className="px-2 py-1 whitespace-nowrap">{row.started}</td>
                        <td className="px-2 py-1 whitespace-nowrap">{row.lastActivity}</td>
                        <td className="px-2 py-1">{row.messageCount}</td>
                        <td className="px-2 py-1 text-right">
                          <DeleteIconButton id={row.id} disabled={pending} onClick={() => setConfirm([row.id])} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
        {pagination && (
          <div className="space-y-2 border-t border-[var(--border)] p-4 sm:p-5">
            <p className="text-sm text-[var(--text-muted)] tabular-nums">Showing {start + 1}–{start + rows.length} of {total}</p>
            {pagination}
          </div>
        )}
      </section>

      {viewId && (
        <Sheet key={viewId} titleId={sheetTitle} title={`Conversation #${viewId}`} onClose={close} closeRef={closeSheet}>
          {active ? (
            <>
              <div className="mb-5 space-y-3 border-b border-[var(--border)] pb-4">
                <dl className="divide-y divide-[var(--border)]">
                  <DetailField label="Started">{active.started}</DetailField>
                  <DetailField label="Last activity">{active.lastActivity}</DetailField>
                  <DetailField label="Messages">{active.messageCount}</DetailField>
                </dl>
                <Button variant="secondary" size="sm" className={cn("min-h-11", dangerOutline)} disabled={pending} onClick={() => setConfirm([viewId])}>
                  Delete conversation
                </Button>
              </div>
              {transcript}
            </>
          ) : <TranscriptUnavailable />}
        </Sheet>
      )}

      <ConfirmDialog
        open={confirm.length > 0}
        title={single ? `Delete conversation #${confirm[0]}?` : `Delete ${confirm.length} conversations?`}
        description="The conversation messages will be permanently deleted. This cannot be undone."
        confirmLabel={single ? "Delete conversation" : `Delete ${confirm.length} conversations`}
        cancelLabel={single ? "Keep conversation" : "Keep them"}
        tone="danger"
        pending={pending}
        onConfirm={remove}
        onCancel={() => setConfirm([])}
      />
    </div>
  );
}
