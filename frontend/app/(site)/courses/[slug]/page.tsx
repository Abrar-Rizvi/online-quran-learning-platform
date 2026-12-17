import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteImage } from "@/components/site-image";
import type { Metadata } from "next";
import { Badge, Button, Container, Reveal } from "@/components/ui";
import { CourseArt } from "@/components/courses/course-art";
import { CourseDetailTabs } from "@/components/courses/course-detail-tabs";
import { CheckIcon, formatPrice, PricingGrid } from "@/components/courses/pricing-card";
import { ReadMore } from "@/components/courses/read-more";
import { MarkdownContent } from "@/components/markdown/markdown-content";
import { fetchCourseDetail } from "@/lib/api";
import { COURSE_JOINING_STEPS } from "@/lib/course-joining-steps";
import { getCourseMarkdown } from "@/lib/course-markdown";
import { courseSearchSnippet } from "@/lib/course-seo";
import {
  findCourseBySlug,
  getCourseArtTone,
  getCourseImage,
  getPublicCourses,
  isPublicCourse,
  LEGACY_QAIDA_SLUG,
  NOORANI_QAIDA_SLUG,
} from "@/lib/courses";
import { classesPerMonth, comparePlans, planKey, planLabel } from "@/lib/plans";
import { courseImageAlt } from "@/lib/site-images";
import { resolveImageAlt } from "@/lib/image-alts";
import { getPublicImageAlts } from "@/lib/public-image-alts";
import { pageMetadata } from "@/lib/seo";

const COURSE_FEATURES = [
  { label: "Class type", value: "One-to-one live" },
  { label: "Class length", value: "30 minutes" },
  { label: "Teacher", value: "Male or female, dedicated" },
  { label: "Progress report", value: "Monthly" },
  { label: "Free trial", value: "Yes, no card needed" },
  { label: "Registration fee", value: "None" },
  { label: "Time zones", value: "All US, Canada, UK" },
  { label: "Classroom", value: "Zoom, Teams" },
];

const INCLUDED_FEATURES = [
  "One-to-one live classes",
  "Dedicated teacher",
  "Monthly progress report",
  "Male or female teacher",
] as const;

interface CourseDetailPageProps {
  params: Promise<{ slug: string }>;
}

/** Hidden (short) courses resolve to null, exactly like an unknown slug: the page 404s and gets no metadata. */
async function resolveCourse(slug: string) {
  // The redirect cache can see the rename before the catalog cache refreshes.
  const fresh = slug === NOORANI_QAIDA_SLUG || slug === LEGACY_QAIDA_SLUG;
  const courses = await getPublicCourses(fresh);
  const match = findCourseBySlug(courses, slug);
  if (!match) return null;
  const course = await fetchCourseDetail(match.id, fresh);
  return course?.slug === slug && isPublicCourse(course) ? course : null;
}

export async function generateMetadata({
  params,
}: CourseDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const course = await resolveCourse(slug);
  if (!course) return {};
  const { customTitle, description } = courseSearchSnippet(course);
  const metadata = pageMetadata({ title: course.name, description, path: `/courses/${course.slug}` });
  if (customTitle) {
    metadata.title = { absolute: customTitle };
    metadata.openGraph = { ...metadata.openGraph, title: customTitle };
    metadata.twitter = { ...metadata.twitter, title: customTitle };
  }
  const imageSrc = getCourseImage(course);
  if (!imageSrc) return metadata;
  // The optimizer's 1200px version, not the raw file: some course photos exceed X's 5 MB card limit.
  const images = [{
    url: `/_next/image?url=${encodeURIComponent(imageSrc)}&w=1200&q=75`,
    alt: resolveImageAlt(imageSrc, courseImageAlt(course.name), await getPublicImageAlts()),
  }];
  return {
    ...metadata,
    openGraph: { ...metadata.openGraph, images },
    twitter: { ...metadata.twitter, images },
  };
}

export default async function CourseDetailPage({ params }: CourseDetailPageProps) {
  const { slug } = await params;
  const course = await resolveCourse(slug);

  if (!course) notFound();

  const imageSrc = getCourseImage(course);
  const { lead, extra, heading } = getCourseMarkdown(course.seo_content ?? "");
  const CourseName = heading ? "p" : "h1";
  const plans = course.course_plans
    .map((plan) => ({
      days_per_week: plan.days_per_week,
      plan_type: plan.plan_type,
      fee: parseFloat(plan.fee),
      currency: plan.currency,
    }))
    .sort(comparePlans);

  return (
    <>
      <section className="bg-[var(--bg)] pt-8 pb-5 lg:pt-12 lg:pb-6">
        <Container>
          <nav aria-label="Breadcrumb" className="mb-5 text-sm text-[var(--text-muted)]">
            <ol className="flex items-baseline gap-1.5">
              <li><Link href="/" className="underline-offset-4 hover:underline">Home</Link></li>
              <li aria-hidden="true">/</li>
              <li><Link href="/courses" className="underline-offset-4 hover:underline">Courses</Link></li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="min-w-0 truncate">{course.name}</li>
            </ol>
          </nav>

          <div className="grid gap-5 lg:grid-cols-2 lg:gap-8">
            <div className="relative aspect-3/2 overflow-hidden rounded-[var(--radius-lg)] lg:aspect-auto">
              {imageSrc ? (
                <SiteImage
                  src={imageSrc}
                  alt={courseImageAlt(course.name)}
                  fill
                  sizes="(min-width: 1200px) 552px, (min-width: 1024px) 50vw, 100vw"
                  preload
                  className="object-cover object-center"
                />
              ) : (
                <CourseArt
                  courseId={course.id}
                  tone={getCourseArtTone(course.id)}
                  variant="detailed"
                  className="absolute! inset-0"
                />
              )}
            </div>

            <div className="flex min-h-[28rem] min-w-0 flex-col rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 lg:min-h-[30rem]">
              <div className="shrink-0">
                <CourseName
                  className="wrap-anywhere text-balance"
                  style={{
                    fontFamily: "var(--font-heading)",
                    color: "var(--heading-color)",
                    fontSize: "clamp(1.75rem, 3vw, 2.5rem)",
                    fontWeight: 600,
                    lineHeight: 1.2,
                  }}
                >
                  {course.name}
                </CourseName>
                {course.category && <Badge variant="green" className="mt-2">{course.category}</Badge>}
              </div>

              <CourseDetailTabs
                key={course.slug}
                tabs={[
                  {
                    label: "Features",
                    content: (
                      <dl className="divide-y divide-[var(--border)] text-sm sm:text-base">
                        {COURSE_FEATURES.map(({ label, value }) => (
                          <div key={label} className="flex justify-between gap-4 py-2 first:pt-0 last:pb-0">
                            <dt className="font-semibold">{label}</dt>
                            <dd className="text-right text-[var(--text-muted)]">{value}</dd>
                          </div>
                        ))}
                      </dl>
                    ),
                  },
                  {
                    label: "Description",
                    content: (
                      <p className="wrap-anywhere whitespace-pre-line leading-relaxed text-[var(--text-muted)]">
                        {course.description || "A description is currently unavailable."}
                      </p>
                    ),
                  },
                  {
                    label: "Plans & Fees",
                    content: plans.length ? (
                      <dl className="divide-y divide-[var(--border)]">
                        {plans.map((plan) => {
                          const { amount, symbol } = formatPrice(plan.fee, plan.currency);
                          return (
                            <div key={planKey(plan)} className="flex justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
                              <dt>
                                <span className="block font-bold">{planLabel(plan)}</span>
                                <span className="text-sm text-[var(--text-muted)]">
                                  {classesPerMonth(plan)} classes per month
                                </span>
                              </dt>
                              <dd className="text-right">
                                <span className="font-semibold">{symbol}{amount}</span>
                                <span className="text-sm text-[var(--text-muted)]"> / month</span>
                              </dd>
                            </div>
                          );
                        })}
                      </dl>
                    ) : <p className="text-[var(--text-muted)]">No plans are currently available.</p>,
                  },
                  {
                    label: "How It Works",
                    content: (
                      <ol className="list-decimal space-y-2.5 pl-5 marker:font-semibold">
                        {COURSE_JOINING_STEPS.map((step) => <li key={step}>{step}</li>)}
                      </ol>
                    ),
                  },
                ]}
              />

              <div className="shrink-0 border-t border-[var(--border)] pt-4">
                <Button href={`/enroll?course=${course.slug}`} variant="primary" size="md" className="w-full">
                  Enroll now
                </Button>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {(lead || extra) && (
        <ReadMore
          extra={extra ? (
            <MarkdownContent className="md-prose-full" h1Offset={heading?.extraOffset}>{extra}</MarkdownContent>
          ) : undefined}
        >
          {lead && (
            <MarkdownContent className="md-prose-full" h1Offset={heading?.leadOffset}>{lead}</MarkdownContent>
          )}
        </ReadMore>
      )}

      <section className="bg-[var(--surface-alt)] py-16 lg:py-24">
        <Container>
          <Reveal>
            <h2 className="text-center">What&apos;s included</h2>
          </Reveal>

          <Reveal delay={0.06}>
            <ul className="mx-auto mt-8 grid max-w-2xl grid-cols-1 gap-3 sm:grid-cols-2">
              {INCLUDED_FEATURES.map((value) => (
                <li
                  key={value}
                  className="flex items-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-4 text-sm"
                >
                  <CheckIcon className="size-5 shrink-0 text-[var(--green-500)]" />
                  {value}
                </li>
              ))}
            </ul>
          </Reveal>
        </Container>
      </section>

      {plans.length > 0 && (
        <section className="bg-[var(--bg)] py-16 lg:py-24">
          <Container>
            <Reveal>
              <h2 className="text-center">Plans &amp; pricing</h2>
            </Reveal>

            <div className="mt-10">
              <PricingGrid plans={plans} courseSlug={course.slug} />
            </div>
          </Container>
        </section>
      )}

      <section className="bg-[var(--surface-alt)] py-16 lg:py-24">
        <Container>
          <Reveal>
            <div className="mx-auto flex max-w-xl flex-col gap-3 sm:flex-row sm:justify-center">
              <Button
                href={`/enroll?course=${course.slug}`}
                variant="primary"
                size="md"
                className="w-full sm:w-auto"
              >
                Enroll now
              </Button>
              <Button
                href="/book-free-trial"
                variant="secondary"
                size="md"
                className="w-full sm:w-auto"
              >
                Book free trial
              </Button>
            </div>
          </Reveal>
        </Container>
      </section>
    </>
  );
}
