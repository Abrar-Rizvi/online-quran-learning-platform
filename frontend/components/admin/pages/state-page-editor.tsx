"use client";

import Image from "next/image";
import { useState, useTransition, type FormEvent } from "react";
import { saveStatePage } from "@/app/admin/(panel)/pages/actions";
import { ContentEditor } from "@/components/admin/blog/content-editor";
import { WidgetCard } from "@/components/admin/dashboard/widget";
import { Button, FormField, inputClasses } from "@/components/ui";
import { localImagePath } from "@/lib/image-alts";
import {
  PAGE_LIMITS,
  statePagePath,
  type AdminStatePage,
  type PageStatus,
  type StatePageFields,
} from "@/lib/state-pages";
import { cn } from "@/lib/utils";

type TextField = keyof typeof PAGE_LIMITS;
type FieldErrors = Partial<Record<keyof StatePageFields, string>>;

const required = ["title", "intro", "body", "image_path", "image_alt"] as const;
const textFields = Object.keys(PAGE_LIMITS) as TextField[];

function getFields(page: AdminStatePage): StatePageFields {
  const text = Object.fromEntries(textFields.map((field) => [field, page[field]])) as Record<TextField, string>;
  return { ...text, status: page.status };
}

function ImagePreview({ path, alt }: { path: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  return failed ? (
    <p role="status" className="text-sm text-[var(--error)]">The image could not be loaded. Check the file path.</p>
  ) : (
    <Image
      src={path}
      alt={alt || "Page image preview"}
      width={320}
      height={240}
      unoptimized
      className="h-auto max-h-56 w-auto max-w-full rounded-[var(--radius-md)]"
      onError={() => setFailed(true)}
    />
  );
}

export function StatePageEditor({ page }: { page: AdminStatePage }) {
  const [fields, setFields] = useState(() => getFields(page));
  const [savedStatus, setSavedStatus] = useState(page.status);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const rawPath = fields.image_path.trim();
  const previewPath = rawPath.startsWith("/images/") && !/[?#]/.test(rawPath)
    ? localImagePath(rawPath)
    : undefined;

  function change<K extends keyof StatePageFields>(field: K, value: StatePageFields[K]) {
    setFields((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: undefined }));
    setFeedback(null);
  }

  function focus(field: keyof StatePageFields) {
    requestAnimationFrame(() => document.getElementById(`page-${field}`)?.focus());
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);
    const next: FieldErrors = {};

    for (const field of required) {
      if (!fields[field].trim()) next[field] = "This field is required.";
    }
    for (const field of textFields) {
      if ([...fields[field].trim()].length > PAGE_LIMITS[field]) {
        next[field] = `Use ${PAGE_LIMITS[field]} characters or fewer.`;
      }
    }
    if (rawPath && !previewPath) next.image_path = "Enter a local file path under /images/.";

    setErrors(next);
    const first = Object.keys(next)[0] as keyof StatePageFields | undefined;
    if (first) {
      focus(first);
      return;
    }

    startTransition(async () => {
      try {
        const result = await saveStatePage(String(page.id), fields);
        if (result.ok) {
          setFields(getFields(result.page));
          setSavedStatus(result.page.status);
          setFeedback({ ok: true, message: "Page saved." });
        } else {
          setFeedback({ ok: false, message: result.field ? "Check the highlighted field." : result.message });
          if (result.field) {
            setErrors({ [result.field]: result.message });
            focus(result.field);
          }
        }
      } catch {
        setFeedback({ ok: false, message: "Couldn’t save the page. Please try again." });
      }
    });
  }

  function textField(field: Exclude<TextField, "body">, label: string, multiline = false, counter = false) {
    const id = `page-${field}`;
    const props = {
      id,
      value: fields[field],
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => change(field, event.target.value),
      "aria-invalid": Boolean(errors[field]),
      "aria-describedby": counter ? `${id}-count` : undefined,
      className: cn(inputClasses, multiline && "h-auto min-h-24 resize-y py-3"),
    };
    return (
      <FormField htmlFor={id} label={label} required={required.some((key) => key === field)} error={errors[field]}>
        {multiline ? <textarea {...props} rows={3} /> : <input {...props} />}
        {counter && (
          <p id={`${id}-count`} className="mt-1 text-xs text-[var(--text-muted)]">
            {[...fields[field].trim()].length} / {PAGE_LIMITS[field]} characters
          </p>
        )}
      </FormField>
    );
  }

  return (
    <WidgetCard title="Edit page">
      <form noValidate onSubmit={submit} className="min-w-0">
        <fieldset disabled={pending} className="min-w-0 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Slug" htmlFor="page-slug">
              <input id="page-slug" readOnly value={page.slug} className={inputClasses} />
            </FormField>
            <FormField label="Status" htmlFor="page-status" error={errors.status}>
              <select
                id="page-status"
                value={fields.status}
                onChange={(event) => change("status", event.target.value as PageStatus)}
                className={inputClasses}
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </FormField>
          </div>
          {textField("title", "Title")}
          {textField("intro", "Intro", true)}

          <div>
            <ContentEditor
              id="page-body"
              value={fields.body}
              onChange={(value) => change("body", value)}
              title={fields.title}
              error={errors.body}
              readOnly={pending}
              describedBy={errors.body ? "page-body-error" : undefined}
            />
            {errors.body && <p id="page-body-error" className="mt-1 text-xs text-[var(--error)]" role="alert">{errors.body}</p>}
          </div>

          <div className="space-y-4">
            {textField("image_path", "Image path")}
            {previewPath && <ImagePreview key={previewPath} path={previewPath} alt={fields.image_alt} />}
            {textField("image_alt", "Image alt text")}
            {textField("image_caption", "Image caption")}
          </div>
          {textField("meta_title", "Meta title", false, true)}
          {textField("meta_description", "Meta description", true, true)}
        </fieldset>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button type="submit" loading={pending}>{pending ? "Saving…" : "Save page"}</Button>
          <Button href="/admin/pages" variant="secondary">Back to pages</Button>
          {savedStatus === "published" && <Button href={statePagePath(page.slug)} variant="link">View published page</Button>}
        </div>
        {feedback && (
          <p role={feedback.ok ? "status" : "alert"} className={cn("mt-3 text-sm", feedback.ok ? "text-[var(--green-800)]" : "text-[var(--error)]")}>
            {feedback.message}
          </p>
        )}
      </form>
    </WidgetCard>
  );
}
