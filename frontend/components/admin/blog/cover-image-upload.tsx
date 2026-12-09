"use client";

import { useEffect, useRef, useState } from "react";
import { requestCoverUpload } from "@/app/admin/(panel)/blog/actions";
import { Button } from "@/components/ui";
import { isHttpUrl } from "@/lib/blog-rules";

const UPLOAD_URL = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/admin/blog/cover-image`;
const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPT = ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp";
const FAILED = "Couldn't upload the image. Try again or paste an image link.";

export function CoverImageUpload({
  disabled,
  onUploading,
  onSuccess,
}: {
  disabled: boolean;
  onUploading: (uploading: boolean) => void;
  onSuccess: (url: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const upload = useRef<AbortController | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);

  useEffect(() => () => upload.current?.abort(), []);

  async function start(file: File) {
    if (disabled || upload.current) return;
    setError("");
    setComplete(false);
    if (file.size === 0 || file.size > MAX_BYTES) {
      setError(file.size === 0 ? "Choose a non-empty image." : "Choose an image no larger than 5 MB.");
      return;
    }

    const controller = new AbortController();
    upload.current = controller;
    setUploading(true);
    setProgress(null);
    onUploading(true);
    try {
      const authorization = await requestCoverUpload().catch(() => ({ ok: false as const, message: FAILED }));
      if (controller.signal.aborted) return;
      if (!authorization.ok) {
        setError(authorization.message);
        return;
      }
      const url = await sendImage(file, authorization.token, controller.signal, setProgress);
      if (!controller.signal.aborted) {
        onSuccess(url);
        setComplete(true);
      }
    } catch (reason) {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : FAILED);
    } finally {
      upload.current = null;
      if (!controller.signal.aborted) {
        setUploading(false);
        onUploading(false);
      }
    }
  }

  const status = uploading
    ? progress === null ? "Preparing upload…" : progress === 100 ? "Processing image…" : "Uploading image…"
    : complete ? "Image uploaded." : "";

  return (
    <div className="space-y-2">
      <input
        ref={input}
        type="file"
        accept={ACCEPT}
        aria-label="Cover image file"
        hidden
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) void start(file);
        }}
      />
      <Button type="button" variant="secondary" className="min-h-11 w-full" disabled={disabled || uploading} onClick={() => input.current?.click()}>
        Upload from computer
      </Button>
      <p className="text-xs text-[var(--text-muted)]">JPG, PNG, or WebP up to 5 MB.</p>
      {uploading && (
        <progress
          aria-label="Cover image upload progress"
          value={progress === 100 ? undefined : progress ?? undefined}
          max={100}
          className="block h-2 w-full accent-[var(--green-700)]"
        />
      )}
      <div aria-live="polite" className="text-xs text-[var(--text-muted)]">
        {status && <p>{status}</p>}
      </div>
      {error && <p role="alert" className="text-xs font-medium text-[var(--error)]">{error}</p>}
    </div>
  );
}

function sendImage(file: File, token: string, signal: AbortSignal, onProgress: (percent: number) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    const abort = () => request.abort();
    signal.addEventListener("abort", abort, { once: true });
    request.onloadend = () => signal.removeEventListener("abort", abort);
    request.upload.onprogress = ({ loaded, total, lengthComputable }) => {
      if (lengthComputable) onProgress(Math.floor(loaded * 100 / total));
    };
    request.upload.onload = () => onProgress(100);
    request.onload = () => {
      const body = request.response as { url?: unknown; detail?: unknown } | null;
      if (request.status === 201 && typeof body?.url === "string" && body.url.startsWith("https://") && isHttpUrl(body.url)) {
        resolve(body.url);
      } else {
        reject(new Error(typeof body?.detail === "string" ? body.detail : FAILED));
      }
    };
    request.onerror = request.onabort = () => reject(new Error(FAILED));
    request.ontimeout = () => reject(new Error("Image upload timed out. Try again."));
    request.open("POST", UPLOAD_URL);
    request.responseType = "json";
    request.timeout = 90_000;
    request.setRequestHeader("Authorization", `Bearer ${token}`);
    request.setRequestHeader("Content-Type", "application/octet-stream");
    request.send(file);
  });
}
