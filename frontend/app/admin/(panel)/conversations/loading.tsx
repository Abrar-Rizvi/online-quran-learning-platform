import { WidgetSkeleton } from "@/components/admin/dashboard/widget";

export default function ConversationsLoading() {
  return (
    <div className="mx-auto max-w-[1400px]" role="status">
      <span className="sr-only">Loading conversations…</span>
      <WidgetSkeleton bodyClassName="h-64" />
    </div>
  );
}
