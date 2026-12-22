import { WidgetCard } from "@/components/admin/dashboard/widget";
import { Button } from "@/components/ui";

export default function AdminPageNotFound() {
  return (
    <WidgetCard title="Page not found">
      <Button href="/admin/pages" variant="link" className="self-start">Back to pages</Button>
    </WidgetCard>
  );
}
