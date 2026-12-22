"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { duration, easing } from "@/lib/motion";

const CLOSE_DELAY_MS = 200;

function ChevronIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export interface NavDropdownPlacement {
  variant: "desktop" | "mobile";
  onNavigate?: () => void;
}

export const navDropdownLinkClasses =
  "block rounded-[var(--radius-sm)] px-3 py-2 text-sm text-[var(--text)] transition-colors hover:bg-[var(--green-50)] hover:text-[var(--green-700)] focus-visible:outline-3 focus-visible:outline-[var(--focus-ring-color)] focus-visible:outline-offset-2";

export function NavDropdown({
  variant,
  onNavigate,
  label,
  children,
}: NavDropdownPlacement & {
  label: string;
  children: ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const panelId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function cancelScheduledClose() {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }

  function close() {
    cancelScheduledClose();
    setIsOpen(false);
  }

  function toggle() {
    cancelScheduledClose();
    setIsOpen((v) => !v);
  }

  function handleMouseEnter() {
    if (variant !== "desktop") return;
    cancelScheduledClose();
    setIsOpen(true);
  }

  function handleMouseLeave() {
    if (variant !== "desktop") return;
    cancelScheduledClose();
    closeTimer.current = setTimeout(() => {
      if (!containerRef.current?.contains(document.activeElement)) setIsOpen(false);
    }, CLOSE_DELAY_MS);
  }

  function handleLinkClick() {
    close();
    onNavigate?.();
  }

  // A hovered desktop panel can be dismissed even when focus is elsewhere.
  useEffect(() => {
    if (!isOpen) return;
    function handlePointerDown(e: PointerEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    function handleOutsideEscape(e: KeyboardEvent) {
      if (variant === "desktop" && e.key === "Escape" && !containerRef.current?.contains(document.activeElement)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleOutsideEscape);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleOutsideEscape);
    };
  }, [isOpen, variant]);

  // Clear any pending close timer on unmount.
  useEffect(() => {
    return () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    };
  }, []);

  // Hover-only pill, like the other nav links (no persistent "active" background).
  const triggerClasses = cn(
    "inline-flex items-center gap-1 rounded-[var(--radius-sm)] whitespace-nowrap text-base font-medium text-[var(--text)] transition-colors duration-150 hover:bg-[var(--green-50)] hover:text-[var(--green-700)] focus-visible:outline-3 focus-visible:outline-[var(--focus-ring-color)] focus-visible:outline-offset-2",
    variant === "desktop" ? "px-3 py-2" : "h-12 w-full justify-between px-4",
  );

  const containerProps = {
    ref: containerRef,
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        e.preventDefault();
        e.stopPropagation();
        close();
        triggerRef.current?.focus();
      }
    },
    onBlur: (e: React.FocusEvent<HTMLDivElement>) => {
      if (!e.currentTarget.contains(e.relatedTarget)) close();
    },
  };

  const trigger = (
    <button
      ref={triggerRef}
      type="button"
      onClick={toggle}
      aria-expanded={isOpen}
      aria-controls={isOpen ? panelId : undefined}
      className={triggerClasses}
    >
      {label}
      <ChevronIcon
        className={cn("size-4 shrink-0 transition-transform duration-150 motion-reduce:transition-none", isOpen && "rotate-180")}
      />
    </button>
  );

  const mobile = variant === "mobile";
  return (
    <div
      {...containerProps}
      className={mobile ? undefined : "relative"}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {trigger}
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            id={panelId}
            onClick={(event) => {
              if (event.target instanceof Element && event.target.closest("a[href]")) handleLinkClick();
            }}
            initial={mobile ? { height: 0, opacity: 0 } : { opacity: 0, y: -4 }}
            animate={mobile ? { height: "auto", opacity: 1 } : { opacity: 1, y: 0 }}
            exit={mobile ? { height: 0, opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: duration.fast, ease: [...easing.easeOut] }}
            className={mobile ? "overflow-hidden pl-4" : "absolute left-0 top-full z-50 w-72 pt-2"}
          >
            <div className={mobile
              ? "py-1"
              : "max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-2 shadow-[var(--shadow-floating)]"}>
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
