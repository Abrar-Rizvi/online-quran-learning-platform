import { SiteImage } from "@/components/site-image";
import { SITE_IMAGES } from "@/lib/site-images";
import { Container, Reveal } from "@/components/ui";
import { ImageReveal } from "./about-entrance";

const ABOUT = {
  sectionLabel: "About the academy",
  eyebrow: "Learn Quran Online, From Anywhere",
  heading: "Online Quran Academy for Kids and Adults in USA",
  intro:
    "Adan Online Academy is a US-based online Quran academy offering online Quran classes in the USA for kids and adults. With 11+ years of experience and 70+ qualified online Quran teachers, we help families learn Quran online in a way that is simple, accessible, and comfortable.",
  features: [
    "Qualified Male & Female Online Quran Tutors",
    "Live One-to-One Online Quran Classes",
    "Learn Quran Online in a Safe, Friendly Space",
  ],
  stats: [
    { value: "1000+", label: "Happy Students" },
    { value: "70+", label: "Qualified Teachers" },
    { value: "11+", label: "Years of Experience" },
    { value: "Worldwide", label: "Class Availability" },
  ],
  missionHeading: "Our Mission",
  missionParagraphs: [
    "At Adan Online Academy, our mission is to make online Quran classes in the USA accessible, flexible, and affordable for Muslim families. We help kids and adults build a stronger connection with the Quran through one-to-one lessons with a qualified online Quran tutor, planned around each student's goals and learning needs.",
    "As an online Quran academy, we bring together authentic Islamic teaching and modern technology, so students can learn Quran online from the comfort and privacy of home, wherever they live in the United States. With a dedicated online Quran teacher in every live lesson, each student gets focused guidance and learns at a comfortable pace.",
  ],
} as const;

function highlightPhrases(text: string, phrases: string[]) {
  if (phrases.length === 0) return text;
  const pattern = new RegExp(
    `(${phrases.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`,
    "g"
  );
  return text.split(pattern).map((part, i) =>
    phrases.includes(part) ? (
      <span key={i} className="font-semibold text-[var(--green-800)]">
        {part}
      </span>
    ) : (
      part
    )
  );
}

function CheckCircleIcon() {
  return (
    <svg
      className="size-5 shrink-0 text-[var(--green-500)]"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

export function About() {
  const headingId = "about-heading";

  return (
    <section
      id="about"
      aria-labelledby={headingId}
      className="scroll-mt-16 nav:scroll-mt-[72px] bg-[var(--bg)] py-16 lg:py-24"
    >
      <Container>
        {/* ── Block 1: text-left / image-right (image first on mobile) ── */}
        <div className="grid items-center gap-12 lg:grid-cols-[11fr_9fr] lg:gap-16">
          <ImageReveal className="mx-auto w-full max-w-[420px] lg:order-2 lg:max-w-none">
            <div
              className="relative overflow-hidden rounded-[var(--radius-lg)]"
              style={{ aspectRatio: "3/2" }}
            >
              <SiteImage
                {...SITE_IMAGES.aboutOne}
                fill
                sizes="(min-width: 1024px) 45vw, (min-width: 640px) 420px, 90vw"
                className="object-cover object-center"
              />
            </div>
          </ImageReveal>

          <div className="lg:order-1">
            <Reveal>
              <p
                className="text-[1.125rem] font-semibold tracking-[0.03em] text-[var(--green-800)]"
                style={{ fontFamily: "var(--font-heading)" }}
              >
                {ABOUT.sectionLabel}
              </p>
            </Reveal>

            <Reveal>
              <p className="mt-2 text-[0.78rem] font-bold uppercase tracking-[0.12em] text-[var(--gold-700)]">
                {ABOUT.eyebrow}
              </p>
            </Reveal>

            <Reveal delay={0.06}>
              <h2 id={headingId} className="mt-4" style={{ lineHeight: 1.15 }}>
                {ABOUT.heading}
              </h2>
            </Reveal>

            <Reveal delay={0.12}>
              <p className="mt-6 text-[1.0625rem] leading-[1.65] text-[var(--text-muted)]">
                {highlightPhrases(ABOUT.intro, [
                  "Adan Online Academy",
                  "simple, accessible, and comfortable",
                ])}
              </p>
            </Reveal>

            <ul className="mt-6 flex flex-col gap-3">
              {ABOUT.features.map((item, i) => (
                <li key={item}>
                  <Reveal staggerIndex={i} delay={0.18} className="flex items-center gap-2.5">
                    <CheckCircleIcon />
                    {item}
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* ── Stat strip ── */}
        <Reveal className="mt-16 lg:mt-24">
          {/* Tighter padding/gap and a fluid value size below sm keep "Worldwide" inside its tile down to 320px. */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-6 rounded-[var(--radius-lg)] bg-[var(--surface-alt)] p-5 sm:gap-8 sm:p-8 lg:grid-cols-4 lg:p-12">
            {ABOUT.stats.map((stat, i) => (
              <Reveal key={stat.label} staggerIndex={i} className="min-w-0 text-center">
                <span
                  className="block text-[clamp(1.25rem,6vw,2rem)] font-bold text-[var(--green-900)] sm:text-[2rem]"
                  style={{ fontFamily: "var(--font-heading)", lineHeight: 1.2 }}
                >
                  {stat.value}
                </span>
                <span className="mt-1 block text-sm text-[var(--text-muted)]">
                  {stat.label}
                </span>
              </Reveal>
            ))}
          </div>
        </Reveal>

        {/* ── Block 2: image-left / text-right ── */}
        <div className="mt-16 grid items-center gap-12 lg:mt-24 lg:grid-cols-[9fr_11fr] lg:gap-16">
          <ImageReveal className="mx-auto w-full max-w-[420px] lg:max-w-none">
            <div
              className="relative overflow-hidden rounded-[var(--radius-lg)]"
              style={{ aspectRatio: "3/2" }}
            >
              <SiteImage
                {...SITE_IMAGES.aboutTwo}
                fill
                sizes="(min-width: 1024px) 45vw, (min-width: 640px) 420px, 90vw"
                className="object-cover object-center"
              />
            </div>
          </ImageReveal>

          <div>
            <Reveal>
              <h2 style={{ lineHeight: 1.15 }}>{ABOUT.missionHeading}</h2>
            </Reveal>

            <Reveal delay={0.06}>
              <p className="mt-6 text-[1.0625rem] leading-[1.65] text-[var(--text-muted)]">
                {highlightPhrases(ABOUT.missionParagraphs[0], [
                  "Adan Online Academy",
                  "accessible, flexible, and affordable",
                ])}
              </p>
            </Reveal>

            <Reveal delay={0.12}>
              <p className="mt-4 text-[1.0625rem] leading-[1.65] text-[var(--text-muted)]">
                {ABOUT.missionParagraphs[1]}
              </p>
            </Reveal>
          </div>
        </div>
      </Container>
    </section>
  );
}
