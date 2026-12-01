"use client";

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Button, Container } from "@/components/ui";
import { cn } from "@/lib/utils";

export function ReadMore({
  children,
  extra,
}: {
  children?: ReactNode;
  extra?: ReactNode;
}) {
  const [expanded, setExpanded] = useState<boolean | null>(null);
  const id = useId();
  const sectionRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement | HTMLAnchorElement>(null);

  useLayoutEffect(() => {
    if (expanded === null) return;
    toggleRef.current?.focus({ preventScroll: true });
    if (!expanded) {
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      sectionRef.current?.scrollIntoView({
        block: "start",
        behavior: reducedMotion ? "instant" : "smooth",
      });
    }
  }, [expanded]);

  const toggle = extra && (
    <Button
      ref={toggleRef}
      type="button"
      variant="secondary"
      aria-expanded={expanded === true}
      aria-controls={id}
      onClick={() => setExpanded(!expanded)}
      className="motion-reduce:transition-none [&:not(:first-child)]:mt-5 [@media(scripting:none)]:hidden"
    >
      {expanded ? "Read less" : "Read more"}
    </Button>
  );

  return (
    // Include the sticky navbar's bottom border at both header sizes.
    <section ref={sectionRef} className="scroll-mt-[calc(4rem+1px)] bg-[var(--bg)] pt-8 pb-16 lg:pt-12 lg:pb-24 nav:scroll-mt-[73px]">
      <Container>
        <div className="mx-auto lg:w-3/4">
          {children}
          {!expanded && toggle}
          {extra && (
            <div
              id={id}
              inert={!expanded}
              aria-hidden={!expanded}
              className={cn(
                "-mx-2 grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
              )}
            >
              <div className="min-h-0 overflow-hidden">
                <div className={cn("px-2 pb-2", children && "pt-5")}>
                  {extra}
                  {expanded && toggle}
                </div>
              </div>
            </div>
          )}
        </div>
      </Container>
    </section>
  );
}
