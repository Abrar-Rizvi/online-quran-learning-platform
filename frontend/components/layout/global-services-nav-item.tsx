"use client";

import Link from "next/link";
import { statePagePath, type StatePageList } from "@/lib/state-pages";
import { NavDropdown, navDropdownLinkClasses, type NavDropdownPlacement } from "./nav-dropdown";

export function GlobalServicesNavItem({
  label,
  result,
  pathname,
  ...placement
}: NavDropdownPlacement & {
  label: string;
  result: StatePageList | null;
  pathname: string;
}) {
  return (
    <NavDropdown label={label} {...placement}>
      {result?.ok && result.pages.length > 0 ? (
        <ul>
          {result.pages.map(({ slug, title }) => {
            const href = statePagePath(slug);
            return (
              <li key={slug}>
                <Link
                  href={href}
                  aria-current={pathname === href ? "page" : undefined}
                  className={navDropdownLinkClasses}
                >
                  {title}
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p role="status" className="px-3 py-2 text-sm text-[var(--text-muted)]">
          {result === null ? "Loading state pages…" : result.ok ? "No state pages are published yet." : "State pages are temporarily unavailable."}
        </p>
      )}
    </NavDropdown>
  );
}
