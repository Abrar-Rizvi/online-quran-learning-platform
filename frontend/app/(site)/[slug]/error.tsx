"use client";

import { Button, Container } from "@/components/ui";

export default function StatePageError({ reset }: { reset: () => void }) {
  return (
    <Container className="py-16 text-center">
      <h1>Couldn&apos;t load this page</h1>
      <p className="mt-3 text-[var(--text-muted)]">Please try again in a moment.</p>
      <Button onClick={reset} className="mt-6">Try again</Button>
    </Container>
  );
}
