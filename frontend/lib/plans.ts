export type PlanType = "standard" | "weekend";

export interface PlanSchedule {
  days_per_week: number;
  plan_type: PlanType;
}

export function planKey(plan: PlanSchedule): string {
  return `${plan.days_per_week}-${plan.plan_type}`;
}

export function comparePlans(a: PlanSchedule, b: PlanSchedule): number {
  if (a.plan_type !== b.plan_type) return a.plan_type === "weekend" ? 1 : -1;
  return a.days_per_week - b.days_per_week;
}

export function parsePlanKey(value: string | string[] | undefined): string | undefined {
  if (typeof value !== "string") return;
  if (/^[1-7]-(standard|weekend)$/.test(value)) return value;
  if (/^[1-7]$/.test(value)) return value === "2" ? "2-weekend" : `${value}-standard`;
}

export function planLabel(plan: PlanSchedule): string {
  return plan.plan_type === "weekend" ? "Weekend Plan" : `${plan.days_per_week} Days a Week`;
}

export function scheduleLabel(plan: PlanSchedule): string {
  return plan.plan_type === "weekend" ? "Saturdays & Sundays" : `${plan.days_per_week} days a week`;
}

export function classesPerMonth(plan: PlanSchedule): number {
  return plan.days_per_week * 4;
}

const PLAN_COPY: Record<string, { subtitle: string; description: string }> = {
  "2-standard": {
    subtitle: "Two classes each week",
    description: "A two-day schedule for families who prefer fewer class days each week.",
  },
  "3-standard": {
    subtitle: "Steady weekly progress",
    description: "A balanced schedule for consistent, manageable progress.",
  },
  "4-standard": {
    subtitle: "Four classes each week",
    description: "A four-day option for families who want a schedule between three and five days.",
  },
  "5-standard": {
    subtitle: "Best value, faster progress",
    description: "Our most popular plan for students who want faster, consistent progress.",
  },
  "6-standard": {
    subtitle: "Six classes each week",
    description: "A six-day schedule for students who want class on most days of the week.",
  },
  "2-weekend": {
    subtitle: "Great for busy weekends",
    description: "A light, flexible option for families who prefer weekend-only sessions.",
  },
};

export function planCopy(plan: PlanSchedule) {
  return PLAN_COPY[planKey(plan)];
}
