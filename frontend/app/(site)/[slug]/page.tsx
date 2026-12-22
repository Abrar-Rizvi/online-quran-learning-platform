import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MarkdownContent } from "@/components/markdown/markdown-content";
import { TrialRequestForm } from "@/components/trial/trial-request-form";
import { Button, Container, PageHeader } from "@/components/ui";
import { getStatePage, getStatePages } from "@/lib/public-state-pages";
import { pageMetadata } from "@/lib/seo";
import { statePagePath } from "@/lib/state-pages";

export async function generateMetadata({ params }: PageProps<"/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const page = await getStatePage(slug);
  if (!page) notFound();
  return pageMetadata({
    title: page.meta_title || page.title,
    description: page.meta_description || page.intro,
    path: statePagePath(page.slug),
  });
}

const linksHeading = "Explore Quran Classes in USA States";
const sidebarClasses = "rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-6";

async function OtherStatePages({ slug }: { slug: string }) {
  const result = await getStatePages();
  const pages = result.ok ? result.pages.filter((page) => page.slug !== slug) : [];

  return (
    <section className={sidebarClasses} aria-labelledby="other-state-pages">
      <h2 id="other-state-pages" className="text-xl font-bold text-[var(--green-900)]">{linksHeading}</h2>
      {pages.length ? (
        <ul className="mt-3 divide-y divide-[var(--border)]">
          {pages.map((page) => (
            <li key={page.slug}>
              <Link href={statePagePath(page.slug)} className="block py-2.5 text-sm font-medium text-[var(--green-800)] hover:underline focus-visible:outline-2 focus-visible:outline-[var(--focus-ring-color)]">
                {page.title}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-[var(--text-muted)]" role="status">
          {result.ok ? "No other state pages are published yet." : "State links are temporarily unavailable."}
        </p>
      )}
    </section>
  );
}

export default async function StateLandingPage({ params }: PageProps<"/[slug]">) {
  const { slug } = await params;
  const page = await getStatePage(slug);
  if (!page) notFound();

  return (
    <>
      <PageHeader breadcrumbs={[{ label: "Home", href: "/" }, { label: page.title }]} heading={page.title} />

      <Container className="grid items-start gap-8 pt-10 sm:pt-12 lg:grid-cols-[minmax(0,1fr)_minmax(19rem,24rem)] lg:gap-10">
        <article className="min-w-0 flow-root">
          <p className="mb-6 text-lg leading-relaxed text-[var(--text)]">{page.intro}</p>
          <figure className="mb-6 md:float-right md:mb-4 md:ml-6 md:w-[42%]">
            <Image
              src={page.image_path}
              alt={page.image_alt}
              width={800}
              height={1000}
              unoptimized
              className="h-auto w-full rounded-[var(--radius-md)]"
            />
            {page.image_caption && (
              <figcaption className="mt-2 text-sm text-[var(--text-muted)]">{page.image_caption}</figcaption>
            )}
          </figure>
          <MarkdownContent className="md-prose-full">{page.body}</MarkdownContent>
        </article>

        <aside className="min-w-0 space-y-6" aria-label="Trial booking and related state pages">
          <TrialRequestForm />
          <Suspense fallback={<p className={sidebarClasses} role="status">Loading state links…</p>}>
            <OtherStatePages slug={page.slug} />
          </Suspense>
        </aside>
      </Container>

      <Container className="relative z-10 mt-10 translate-y-4 lg:mt-12">
        <section
          aria-labelledby="state-contact"
          className="flex flex-col gap-5 rounded-[var(--radius-lg)] border border-[var(--gold-300)] bg-[var(--green-50)] p-6 shadow-[var(--shadow-floating)] sm:p-8 md:flex-row md:items-center md:justify-between"
        >
          <div>
            <h2 id="state-contact" className="text-2xl font-bold text-[var(--green-900)]">Contact Us</h2>
            <p className="mt-2 text-[var(--text)]">Have questions? We&apos;re here to guide you on your Quran learning journey.</p>
          </div>
          <Button href="/enroll" className="shrink-0 md:self-center">Start Your Journey</Button>
        </section>
      </Container>
    </>
  );
}
