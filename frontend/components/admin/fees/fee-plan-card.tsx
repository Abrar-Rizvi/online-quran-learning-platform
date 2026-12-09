"use client";

import { useId, useState, useTransition } from "react";
import { saveFeePlan } from "@/app/admin/(panel)/fees/actions";
import { formatPrice } from "@/components/courses/pricing-card";
import { Button, FormField } from "@/components/ui";
import { validateMonthlyFee, type AdminFeePlan, type FeePlanChanges } from "@/lib/admin-fees";
import { classesPerMonth, getPlanCopy } from "@/lib/courses";
import { cardClasses, WidgetTitle } from "../dashboard/widget";
import { DetailField } from "../ui/detail-list";
import { ConfirmDialog } from "../ui/confirm-dialog";
import { useToast } from "../ui/toast";

const focusRing = "focus-visible:outline-3 focus-visible:outline-[var(--focus-ring-color)] focus-visible:outline-offset-2";

function priceLabel(value: string, currency: string) {
  const { symbol, amount } = formatPrice(Number(value), currency);
  return `${symbol}${amount}`;
}

export function FeePlanCard({ plan }: { plan: AdminFeePlan }) {
  const id = useId();
  const toast = useToast();
  const [fee, setFee] = useState(plan.fee ?? "");
  const [visible, setVisible] = useState(plan.is_active);
  const [errors, setErrors] = useState<Partial<Record<keyof FeePlanChanges | "form", string>>>({});
  const [confirmation, setConfirmation] = useState<"fee" | "hide" | null>(null);
  const [pending, startTransition] = useTransition();

  const days = plan.days_per_week;
  const label = days === 2 ? "Weekend (Saturdays & Sundays)" : getPlanCopy(days).name;
  const currentFee = plan.fee !== null && plan.currency !== null ? priceLabel(plan.fee, plan.currency) : null;
  const amount = fee.trim();
  const feeError = validateMonthlyFee(amount);
  const feeChanged = plan.fee === null
    ? amount !== ""
    : feeError !== undefined || Number(amount) !== Number(plan.fee);
  const visibilityChanged = visible !== null && visible !== plan.is_active;
  const hiding = visibilityChanged && visible === false;
  const proposals: FeePlanChanges = {
    ...(feeChanged ? { fee: amount } : {}),
    ...(visibilityChanged ? { is_active: visible } : {}),
  };

  function save() {
    startTransition(async () => {
      try {
        const result = await saveFeePlan(days, proposals);
        if (result.ok) toast("Fee plan saved.");
        else setErrors({ [result.field ?? "form"]: result.message });
      } catch {
        setErrors({ form: "Couldn't save the fee plan. Please try again." });
      } finally {
        setConfirmation(null);
      }
    });
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || (!feeChanged && !visibilityChanged)) return;
    const error = feeChanged ? feeError : undefined;
    setErrors(error ? { fee: error } : {});
    if (error) {
      document.getElementById(`${id}-fee`)?.focus();
      return;
    }
    if (feeChanged) setConfirmation("fee");
    else if (hiding) setConfirmation("hide");
    else save();
  }

  const newFee = plan.currency ? priceLabel(amount, plan.currency) : amount;
  const enrollmentText = plan.enrollment_count === 1
    ? "1 existing enrollment keeps its current fee."
    : `${plan.enrollment_count} existing enrollments keep their current fee.`;

  return (
    <section className={`${cardClasses} h-full`} aria-labelledby={`${id}-heading`}>
      <WidgetTitle id={`${id}-heading`}>{label}</WidgetTitle>
      <dl className="mt-2 divide-y divide-[var(--border)]">
        <DetailField label="Current fee">{currentFee ? `${currentFee} per month` : "Varies by course"}</DetailField>
        <DetailField label="Classes per month">{classesPerMonth(days)}</DetailField>
        <DetailField label="Enrollments">{plan.enrollment_count}</DetailField>
        <DetailField label="Course plans">{plan.course_plan_count}</DetailField>
      </dl>
      {plan.inconsistent && (
        <p role="status" className="my-3 rounded-[var(--radius-sm)] bg-[var(--surface-alt)] p-3 text-sm text-[var(--text)]">
          This schedule has inconsistent settings across courses. Saving a field applies that value to every course plan in this schedule.
        </p>
      )}
      <form className="mt-4 space-y-4" onSubmit={submit} noValidate>
        <FormField label={plan.currency ? `Monthly fee (${plan.currency})` : "Monthly fee"} htmlFor={`${id}-fee`} error={errors.fee}>
          <input
            id={`${id}-fee`}
            inputMode="decimal"
            aria-invalid={Boolean(errors.fee)}
            value={fee}
            onChange={(event) => {
              setFee(event.currentTarget.value);
              setErrors({});
            }}
            disabled={pending}
            className={`h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border-input)] bg-[var(--surface)] px-3 text-[var(--text)] aria-invalid:border-[var(--error)] ${focusRing}`}
          />
        </FormField>
        <fieldset disabled={pending} aria-describedby={errors.is_active ? `${id}-visibility-error` : undefined}>
          <legend className="text-sm font-medium">Visibility</legend>
          {plan.is_active === null && <p className="text-sm text-[var(--text-muted)]">Visibility varies by course.</p>}
          <div className="flex flex-wrap gap-x-4">
            {([true, false] as const).map((value) => (
              <label key={String(value)} className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm">
                <input
                  type="radio"
                  name={`${id}-visible`}
                  checked={visible === value}
                  onChange={() => {
                    setVisible(value);
                    setErrors({});
                  }}
                  className={`size-4 accent-[var(--green-700)] ${focusRing}`}
                />
                {value ? "Visible on website" : "Hidden"}
              </label>
            ))}
          </div>
          {errors.is_active && <p id={`${id}-visibility-error`} role="alert" className="text-sm text-[var(--error)]">{errors.is_active}</p>}
        </fieldset>
        {errors.form && <p role="alert" className="text-sm text-[var(--error)]">{errors.form}</p>}
        <Button type="submit" className="min-h-11" loading={pending} disabled={!feeChanged && !visibilityChanged}>Save</Button>
      </form>
      <ConfirmDialog
        open={confirmation === "fee"}
        title="Save the new fee?"
        description={currentFee
          ? `New fee ${newFee} replaces ${currentFee} for new enrollments. ${enrollmentText}`
          : `New fee ${newFee} replaces the current amounts for new enrollments. ${enrollmentText}`}
        confirmLabel="Save new fee"
        cancelLabel="Keep current fee"
        pending={pending}
        onCancel={() => setConfirmation(null)}
        onConfirm={() => hiding ? setConfirmation("hide") : save()}
      />
      <ConfirmDialog
        open={confirmation === "hide"}
        title="Hide this plan?"
        description="This plan will disappear from the website and the enrollment form. Existing students keep their plan."
        confirmLabel="Hide plan"
        cancelLabel="Keep current visibility"
        tone="danger"
        pending={pending}
        onCancel={() => setConfirmation(null)}
        onConfirm={save}
      />
    </section>
  );
}
