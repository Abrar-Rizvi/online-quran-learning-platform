import type { PlanSchedule } from "./plans";

export interface AdminFeePlan extends PlanSchedule {
  fee: string | null;
  currency: string | null;
  is_active: boolean | null;
  course_plan_count: number;
  enrollment_count: number;
  inconsistent: boolean;
}

export interface FeePlanChanges {
  fee?: string;
  is_active?: boolean;
}

export function validateMonthlyFee(value: string): string | undefined {
  if (!/^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/.test(value)) {
    return "Enter a monthly fee with up to two decimal places.";
  }
  const amount = Number(value);
  if (amount <= 0 || amount > 10_000) return "Enter a fee greater than zero and no more than 10,000.";
}
