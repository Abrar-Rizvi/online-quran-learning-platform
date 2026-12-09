import { WidgetSkeleton } from "@/components/admin/dashboard/widget";

export default function FeesLoading() {
  return (
    <div className="mx-auto grid max-w-[1400px] gap-4 sm:grid-cols-2 xl:grid-cols-3" role="status">
      <span className="sr-only">Loading fee plans…</span>
      {[1, 2, 3].map((placeholder) => <WidgetSkeleton key={placeholder} bodyClassName="h-64" />)}
    </div>
  );
}
