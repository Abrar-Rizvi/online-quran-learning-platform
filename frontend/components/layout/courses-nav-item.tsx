"use client";

import Link from "next/link";
import type { CategoryKey } from "@/lib/courses";
import { NavDropdown, navDropdownLinkClasses, type NavDropdownPlacement } from "./nav-dropdown";

/** Static category menu. Each link's `?category=` key is resolved by the shared `matchesCategory` in lib/courses. */
const CATEGORY_LINKS: { label: string; category: Exclude<CategoryKey, "all"> }[] = [
  { label: "Courses For Children", category: "children" },
  { label: "Courses For Adults", category: "adults" },
  { label: "Courses For Females", category: "females" },
  { label: "Language Courses", category: "language" },
];

function ArrowRightIcon({ className }: { className?: string }) {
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
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

export function CoursesNavItem(props: NavDropdownPlacement) {
  return (
    <NavDropdown label="Courses" {...props}>
      <ul className="flex flex-col">
        {CATEGORY_LINKS.map(({ label, category }) => (
          <li key={category}>
            <Link
              href={`/courses?category=${category}`}
              className={navDropdownLinkClasses}
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
      <div className="my-1 h-px bg-[var(--border)]" />
      <Link
        href="/courses"
        className="flex items-center justify-between gap-2 rounded-[var(--radius-sm)] px-3 py-2 text-sm font-semibold text-[var(--green-700)] transition-colors hover:bg-[var(--green-50)] hover:text-[var(--green-800)] focus-visible:outline-3 focus-visible:outline-[var(--focus-ring-color)] focus-visible:outline-offset-2"
      >
        All Courses
        <ArrowRightIcon className="size-4 shrink-0" />
      </Link>
    </NavDropdown>
  );
}
