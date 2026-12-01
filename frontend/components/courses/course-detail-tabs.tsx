"use client";

import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export function CourseDetailTabs({ tabs }: {
  tabs: { label: string; content: ReactNode }[];
}) {
  const id = useId();
  const [activeTab, setActiveTab] = useState(0);

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;
    switch (event.key) {
      case "ArrowLeft":
        next = (index - 1 + tabs.length) % tabs.length;
        break;
      case "ArrowRight":
        next = (index + 1) % tabs.length;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = tabs.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    setActiveTab(next);
    document.getElementById(`${id}-tab-${next}`)?.focus();
  }

  return (
    <>
      <div
        role="tablist"
        aria-label="Course information"
        className="mt-4 grid shrink-0 grid-cols-2 border-b border-[var(--border)] sm:grid-cols-4"
      >
        {tabs.map(({ label }, index) => (
          <button
            key={label}
            type="button"
            role="tab"
            id={`${id}-tab-${index}`}
            aria-controls={`${id}-panel-${index}`}
            aria-selected={index === activeTab}
            tabIndex={index === activeTab ? 0 : -1}
            onClick={() => setActiveTab(index)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={cn(
              "cursor-pointer border-b-2 px-1 py-2.5 text-sm leading-tight font-semibold outline-offset-[-3px] hover:text-[var(--heading-color)] focus-visible:outline-2 focus-visible:outline-[var(--green-500)]",
              index === activeTab
                ? "border-[var(--green-500)] text-[var(--heading-color)]"
                : "border-transparent text-[var(--text-muted)]",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="relative min-h-32 flex-1">
        {tabs.map(({ label, content }, index) => (
          <div
            key={label}
            role="tabpanel"
            id={`${id}-panel-${index}`}
            aria-labelledby={`${id}-tab-${index}`}
            tabIndex={0}
            hidden={index !== activeTab}
            className="absolute inset-0 overflow-y-auto overscroll-contain py-4 pr-2 [scrollbar-gutter:stable] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--green-500)]"
          >
            {content}
          </div>
        ))}
      </div>
    </>
  );
}
