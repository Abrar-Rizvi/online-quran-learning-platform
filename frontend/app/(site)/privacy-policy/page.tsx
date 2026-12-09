import type { Metadata } from "next";
import { Container, PageHeader } from "@/components/ui";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Privacy Policy",
  description:
    "Learn what information Adan Online Academy collects, how we use it, and how to contact us about your privacy.",
  path: "/privacy-policy",
});

export default function PrivacyPolicyPage() {
  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Privacy Policy" }]}
        heading="Privacy Policy"
        description="How we collect and use your information when you book a free trial, enroll, or chat with us."
      />

      <section className="bg-[var(--bg)] py-16 lg:py-24">
        <Container>
          <article className="md-prose mx-auto">
            <h2>Your privacy matters to us</h2>
            <p>
              Adan Online Academy respects the privacy of our students and their families. This page explains what information we collect, how we use it, and the choices you have.
            </p>

            <h2>Information we collect</h2>
            <p>
              When you book a free trial or enroll, we ask for your name, email address, phone or WhatsApp number, country, and preferred class time. If you use our chat assistant, we also keep the messages you send so we can help you better.
            </p>

            <h2>How we use your information</h2>
            <p>We use this information to:</p>
            <ul>
              <li>schedule your free trial and classes,</li>
              <li>contact you about your enrollment, including by email and WhatsApp,</li>
              <li>answer your questions about courses, fees, and registration.</li>
            </ul>

            <h2>We do not sell your information</h2>
            <p>
              We do not sell, rent, or trade your personal information to anyone. We share it only with trusted service providers who help us run the website and classes, and only as needed for that purpose.
            </p>

            <h2>Updates and offers</h2>
            <p>
              We may occasionally send you updates about the academy. You can opt out of these messages at any time by contacting us at{" "}
              <a href="mailto:info@quranclass.us">info@quranclass.us</a>.
            </p>

            <h2>Contact us</h2>
            <p>
              For any privacy question, or to ask us to view, correct, or delete your information, email us at{" "}
              <a href="mailto:info@quranclass.us">info@quranclass.us</a>.
            </p>
          </article>
        </Container>
      </section>
    </>
  );
}
