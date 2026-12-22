import { WidgetSkeleton } from "@/components/admin/dashboard/widget";

export default function PagesLoading() {
  return (
    <div role="status" aria-label="Loading pages">
      <WidgetSkeleton bodyClassName="h-48" />
    </div>
  );
}
