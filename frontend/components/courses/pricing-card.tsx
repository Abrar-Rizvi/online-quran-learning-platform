import { Button, Reveal } from "@/components/ui";
import {
  classesPerMonth,
  comparePlans,
  planCopy,
  planKey,
  planLabel,
  scheduleLabel,
  type PlanSchedule,
} from "@/lib/plans";
import { cn } from "@/lib/utils";

const BASE_FEATURES = [
  "One-to-one live classes",
  "Dedicated teacher",
  "Monthly progress report",
  "Male or female teacher",
] as const;

export function formatPrice(
  fee: number,
  currency: string,
): { amount: string; symbol: string } {
  const amount = fee % 1 === 0 ? String(fee) : fee.toFixed(2);
  const symbol = currency === "USD" ? "$" : "";
  if (currency !== "USD") {
    return { amount: `${amount} ${currency}`, symbol: "" };
  }
  return { amount, symbol };
}

export function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className ?? "size-5 shrink-0 text-[var(--green-500)]"}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

/** Filled green circle with a white tick, for the "What's Included" rows. */
function FeatureCheck() {
  return (
    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[var(--green-700)] text-white">
      <svg
        className="size-3"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="m5 12 5 5 9-10" />
      </svg>
    </span>
  );
}

export interface PricingPlan extends PlanSchedule {
  fee: number;
  currency: string;
}

interface PricingCardProps extends PricingPlan {
  courseSlug?: string;
}

const badgeClasses = "absolute -top-3 right-4 inline-flex items-center gap-1 rounded-[var(--radius-full)] px-3 py-1 text-[0.65rem] font-bold uppercase tracking-[0.1em]";

function isFeatured(plan: PlanSchedule) {
  return plan.plan_type === "standard" && plan.days_per_week === 5;
}

export function PricingCard({ courseSlug, ...plan }: PricingCardProps) {
  const { days_per_week, fee, currency } = plan;
  const featured = isFeatured(plan);
  const weekend = plan.plan_type === "weekend";
  const price = formatPrice(fee, currency);
  const copy = planCopy(plan);
  const features = [
    `${classesPerMonth(plan)} classes a month`,
    ...BASE_FEATURES,
    ...(featured ? ["Faster progress"] : []),
  ];
  const query = new URLSearchParams({ plan: planKey(plan), ...(courseSlug && { course: courseSlug }) });
  const enrollHref = `/enroll?${query}`;

  return (
    <article
      className={cn(
        "relative flex w-full flex-col rounded-[var(--radius-lg)] bg-[var(--surface)] transition-[translate,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-[var(--shadow-card-hover)]",
        featured
          ? "border-2 border-[var(--green-700)] shadow-[var(--shadow-card-hover)]"
          : weekend ? "border-2 border-[#B45309]" : "border border-[var(--border)]",
      )}
    >
      {(featured || weekend) && (
        <span className={cn(badgeClasses, weekend ? "bg-[#B45309] text-white" : "bg-[var(--gold-500)] text-[var(--green-950)]")}>
          {weekend && (
            <svg className="size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 22a7 7 0 0 0 7-7c0-3-1.5-5-3-6 0 2-1 3-2 3 0-4-2-7-5-10 1 4-1 7-3 10a7 7 0 0 0 6 10Z" />
            </svg>
          )}
          {weekend ? "WEEKEND OFFER" : "Best Progress"}
        </span>
      )}

      <div
        className={cn(
          "rounded-t-[calc(var(--radius-lg)-2px)] px-6 py-5",
          featured
            ? "bg-[var(--green-900)] text-white"
            : "bg-[var(--green-50)] text-[var(--green-900)]",
        )}
      >
        <h3
          className={cn("text-xl font-bold", featured ? "text-white!" : "text-[var(--green-900)]")}
          style={{ fontFamily: "var(--font-heading)" }}
        >
          {planLabel(plan)}
        </h3>
        {copy?.subtitle && (
          <p className={cn("mt-1 text-sm", featured ? "text-[var(--green-100)]" : "text-[var(--text-muted)]")}>
            {copy.subtitle}
          </p>
        )}
      </div>

      <div className="flex flex-1 flex-col p-6">
        <p className="text-sm text-[var(--text-muted)]">
          {scheduleLabel(plan)} · 30 minutes a class
        </p>

        <p className="mt-4 flex items-baseline gap-1.5">
          <span
            className="text-[2.75rem] font-bold text-[var(--green-900)]"
            style={{ fontFamily: "var(--font-heading)", lineHeight: 1 }}
          >
            {price.symbol}
            {price.amount}
          </span>
          <span className="text-sm font-medium text-[var(--text-muted)]">/ Per Month</span>
        </p>

        {copy?.description && (
          <p className="mt-4 text-sm leading-relaxed text-[var(--text-muted)]">
            {copy.description}
          </p>
        )}

        <p className="mt-6 text-[0.78rem] font-bold uppercase tracking-[0.12em] text-[var(--green-800)]">
          What&apos;s Included
        </p>
        <ul className="mt-2 divide-y divide-[var(--border)]">
          {features.map((feature) => (
            <li key={feature} className="flex items-center gap-3 py-2.5 text-sm">
              <FeatureCheck />
              {feature}
            </li>
          ))}
        </ul>

        <div className="mt-auto pt-6">
          <Button
            href={enrollHref}
            variant={featured ? "primary" : "secondary"}
            size="md"
            className="w-full"
          >
            {weekend ? "Choose Weekend" : `Choose ${days_per_week} days a week`}
          </Button>
        </div>
      </div>
    </article>
  );
}

const GRID_COLUMNS: Record<number, string> = {
  1: "max-w-sm grid-cols-1",
  2: "max-w-3xl grid-cols-1 sm:grid-cols-2",
};
const GRID_COLUMNS_MANY = "max-w-5xl grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";

/**
 * Shared layout for the homepage Fees section and the course detail page.
 * Standard plans appear by day count and Weekend appears last.
 */
export function PricingGrid({
  plans,
  courseSlug,
}: {
  plans: PricingPlan[];
  courseSlug?: string;
}) {
  const sorted = [...plans].sort(comparePlans);

  return (
    <div
      className={cn(
        "mx-auto grid items-stretch gap-6 md:gap-5 lg:gap-8",
        GRID_COLUMNS[sorted.length] ?? GRID_COLUMNS_MANY,
      )}
    >
      {sorted.map((plan, i) => {
        const featured = isFeatured(plan);
        return (
          <Reveal
            key={planKey(plan)}
            staggerIndex={i}
            // Featured card is slightly taller on desktop only; stacked cards stay flush on mobile/tablet.
            className={cn("flex", featured && sorted.length > 1 && "lg:-my-3")}
          >
            <PricingCard {...plan} courseSlug={courseSlug} />
          </Reveal>
        );
      })}
    </div>
  );
}
