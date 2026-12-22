import Link from "next/link";
import Image from "next/image";
import { buildMetadata } from "@/lib/metadata";
import { Section } from "@/components/Section";
import { Container } from "@/components/Container";
import { BookCover } from "@/components/BookCover";
import { PreorderButton } from "@/components/PreorderButton";
import { BuyDirectCta } from "@/components/BuyDirectCta";
import { PillarGrid } from "@/components/PillarGrid";
import { PraiseSection } from "@/components/PraiseSection";
import { Headshot } from "@/components/Headshot";
import { VortexMotif } from "@/components/VortexMotif";
import { JsonLd } from "@/components/JsonLd";
import { bookJsonLd } from "@/lib/jsonld";
import { aiTrustCourse, book, ctaLabels, author } from "@/lib/config";

export const metadata = buildMetadata({
  title: "Hyper-Agile Testing | Build Confidence in What You Release",
  socialTitle: "Hyper-Agile Testing | Build Confidence in What You Release",
  description: "Learn modern quality engineering and AI trust engineering through hands-on labs, a free course, and the Hyper-Agile Testing framework.",
  path: "/",
});

const linkClass =
  "font-semibold text-ink-900 underline decoration-gold-500 decoration-2 underline-offset-4 hover:text-gold-600";
const linkClassOnDark =
  "font-semibold text-mist-300 underline decoration-gold-500 decoration-2 underline-offset-4 hover:text-gold-300";

// Short labels for the homepage In Practice teaser; full titles live in src/lib/inPractice.ts.
const inPracticeTeasers = [
  { slug: "release-risk-regression-planner", label: "Release Risk & Regression Planning" },
  { slug: "test-automation-draft-generator", label: "Automation Draft Generation" },
  { slug: "embedded-test-automation-orchestration", label: "Embedded Automation Orchestration" },
];

// Shorter teaser copy for the homepage pillar grid only — the canonical,
// manuscript-aligned descriptions in src/lib/content.ts (used by the
// Framework page) are unchanged.
const homepagePillarDescriptions = {
  "Risk-Based Validation Depth":
    "Validation depth adapts to risk, reach, release stage, and potential impact.",
  "Continuous Quality Signals":
    "Confidence grows through connected evidence from product intent to production.",
  "Enabled Ownership":
    "Reusable quality context enables the right people to act while decisions are still changeable.",
  "Informed Confidence":
    "Release decisions make validated behavior, remaining uncertainty, and accepted risk visible.",
};

export default function Home() {
  return (
    <>
      <JsonLd data={bookJsonLd} />

      {/* 1. Hero — full-bleed dark */}
      <section className="relative overflow-hidden bg-charcoal-950 text-paper" aria-labelledby="hero-heading">
        <VortexMotif className="pointer-events-none absolute -right-16 -top-10 h-48 w-48 opacity-25 sm:-right-10 sm:-top-32 sm:h-[520px] sm:w-[520px] sm:opacity-70" />
        <Container className="relative py-16 sm:py-20 lg:py-28">
          <div className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
            <div>
              <h1
                id="hero-heading"
                className="text-pretty font-serif text-4xl font-semibold leading-tight sm:text-5xl lg:text-[3.25rem]"
              >
                Build confidence in what you release.
              </h1>
              <p className="mt-6 max-w-xl text-pretty text-lg leading-relaxed text-mist-300">
                Learn how to design better tests, evaluate AI systems, and make release decisions you can explain. Practice with labs you can run yourself.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
                <a href="#learning-paths" className="inline-flex min-h-11 items-center rounded-md bg-gold-400 px-4 py-2 font-semibold text-charcoal-950 hover:bg-gold-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-400">Choose a learning path</a>
                <Link href="/practice" className={linkClassOnDark}>Browse practice resources</Link>
                <Link href="/book" className={linkClassOnDark}>Explore the book</Link>

              </div>
            </div>

            <div className="flex flex-col items-center gap-5 lg:items-start">
              <div className="w-44 sm:w-52 lg:w-56">
                <BookCover priority sizes="(min-width: 1024px) 224px, (min-width: 640px) 208px, 176px" />
              </div>
              <div className="text-center lg:text-left">
                <p className="font-serif text-lg font-semibold">{book.title}</p>
                <p className="text-mist-300">by {book.author}</p>
                {/* book.status, with the Springer Nature affiliate link inline */}
                <p className="mt-1 text-sm text-mist-400">
                  Published by {book.publisher} in {book.publicationDateDisplay}. Available on Amazon and
                  through{" "}
                  <span className="whitespace-nowrap">
                  <a
                    href={book.springerUrl}
                    target="_blank"
                    rel="sponsored noopener noreferrer"
                    title="Affiliate link"
                    className="underline decoration-mist-400 underline-offset-2 hover:text-gold-300"
                  >
                    Springer Nature<span className="sr-only"> (affiliate link)</span>
                  </a>
                  <span aria-hidden="true" title="Affiliate link" className="cursor-help">
                    *
                  </span>
                  </span>
                </p>
              </div>
            </div>
          </div>
        </Container>
      </section>

      <Section id="featured-course" size="compact" tone="paper" className="border-b border-paper-line" ariaLabelledby="featured-course-heading">
        <div className="grid items-center gap-6 rounded-xl border border-gold-500/40 bg-charcoal-900 p-5 text-paper sm:gap-8 sm:p-8 md:grid-cols-2 lg:gap-12 lg:p-10">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-widest text-gold-300">Free YouTube course · 32 lessons</p>
            <h2 id="featured-course-heading" className="mt-3 text-pretty font-serif text-3xl font-semibold sm:text-4xl lg:text-5xl">
              {aiTrustCourse.title}
            </h2>
            <p className="mt-4 max-w-prose text-pretty leading-relaxed text-mist-300">
              Learn to test AI features, set limits on what agents can do, and trace failures back to the decision that caused them. Use that evidence to decide what is ready to ship.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
              <a href={aiTrustCourse.welcomeUrl} className="inline-flex min-h-11 items-center rounded-md bg-gold-400 px-4 py-2 font-semibold text-charcoal-950 hover:bg-gold-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-400">Watch the welcome video</a>
              <a href={aiTrustCourse.youtubeUrl} className={`inline-flex min-h-11 items-center ${linkClassOnDark}`}>See all 32 lessons</a>
            </div>
          </div>
          <Image
            src="/images/ai-trust-engineering-foundations.webp"
            alt=""
            width={1200}
            height={675}
            className="h-auto w-full rounded-lg border border-charcoal-line"
          />
        </div>
      </Section>

      <Section id="ai-trust-engineering" size="compact" tone="paper" className="border-b border-paper-line" ariaLabelledby="learning-paths">
        <h2 id="learning-paths" className="scroll-mt-24 font-serif text-3xl font-semibold text-ink-900 sm:text-4xl">
          Where do you want to start?
        </h2>
        <p className="mt-3 max-w-prose text-ink-700">
          Start with one hands-on exercise, then follow the path that fits your work.
        </p>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <article aria-labelledby="modern-qe-path" className="min-w-0 rounded-lg border border-paper-line bg-white p-5 sm:p-6">
            <h3 id="modern-qe-path" className="font-serif text-2xl font-semibold text-ink-900">
              Modern Quality Engineering
            </h3>
            <p className="mt-3 max-w-prose leading-relaxed text-ink-700">
              Design tests that catch real defects, decide what to automate, and bring stronger evidence to release reviews.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
              <Link href="/tools/test-design-lab" className={`inline-flex min-h-11 items-center ${linkClass}`}>Try the test design lab</Link>
              <a href="/academy#automation" className={`inline-flex min-h-11 items-center ${linkClass}`}>Follow the test and automation path</a>
            </div>
          </article>
          <article aria-labelledby="ai-trust-path" className="min-w-0 rounded-lg border border-paper-line bg-white p-5 sm:p-6">
            <h3 id="ai-trust-path" className="font-serif text-2xl font-semibold text-ink-900">
              AI Trust Engineering
            </h3>
            <p className="mt-3 max-w-prose leading-relaxed text-ink-700">
              Run your first eval, see how an AI judge can get a grade wrong, and test the limits on what an agent can do.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
              <Link href="/courses" className={`inline-flex min-h-11 items-center ${linkClass}`}>See the course outline</Link>
              <a href="/labs/trust-calendar#L01" className={`inline-flex min-h-11 items-center ${linkClass}`}>Try your first AI eval</a>
            </div>
          </article>
        </div>
      </Section>

      <Section tone="dim" ariaLabelledby="start-heading">
        <h2 id="start-heading" className="font-serif text-3xl font-semibold text-ink-900 sm:text-4xl">Put it into practice</h2>
        <p className="mt-3 max-w-prose text-ink-700">Pick a starting point based on what you want to do.</p>
        <Link href="/casebook" className="group mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-charcoal-line bg-charcoal-900 p-5 text-paper sm:px-6">
          <span>
            <span className="block font-serif text-2xl font-semibold">Incident Casebook</span>
            <span className="mt-1 block max-w-2xl leading-relaxed text-mist-300">What would you test after an outage? Study three public incidents and compare your call with a quality agent.</span>
          </span>
          <span className="inline-flex min-h-11 items-center font-semibold text-gold-300 group-hover:underline">Open the casebook →</span>
        </Link>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {[
            ["Try a lab", "Operate a dispatch app, reproduce a sync bug, or try your first AI eval.", "/practice#try-a-lab"],
            ["Work through a case", "Practice a release decision or see how a quality engineering workflow fits together.", "/practice#work-through-a-case"],
            ["Use it with your team", "Find a rehearsal, a runnable test, or a template for your next review.", "/practice#use-it-with-your-team"],
          ].map(([title, detail, href]) => <article key={href} className="rounded-lg border border-paper-line bg-white p-5 sm:p-6">
            <h3 className="font-serif text-2xl font-semibold text-ink-900"><a className={linkClass} href={href}>{title}</a></h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-700">{detail}</p>
          </article>)}
        </div>
      </Section>

      {/* 2. Framework — split two-column with the pillars as the visual */}
      <Section tone="paper" ariaLabelledby="framework-heading">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <h2 id="framework-heading" className="text-pretty font-serif text-3xl font-semibold text-ink-900 sm:text-4xl">
              Hyper-Agile Quality Engineering™
            </h2>
            <p className="mt-5 text-pretty text-lg leading-relaxed text-ink-700">
              Hyper-Agile Quality Engineering™ is a risk-based operating
              model for building confidence continuously as AI-assisted
              delivery compresses the path from idea to release. It carries
              quality context forward, matches validation depth to risk, and
              turns production learning into better decisions in the next
              cycle.
            </p>
            <Link href="/framework" className={`mt-6 inline-block ${linkClass}`}>
              Read the full framework →
            </Link>
          </div>
          <PillarGrid descriptionOverrides={homepagePillarDescriptions} />
        </div>
        <p className="mx-auto mt-10 max-w-3xl text-pretty leading-relaxed text-ink-700">
          The pillars work as one system. Risk-Based Validation Depth
          determines how much rigor the change needs. Continuous Quality
          Signals accumulate the evidence. Enabled Ownership puts that
          context in the hands of people who can still change the work.
          Informed Confidence is the resulting ability to make and explain
          the release decision.
        </p>
      </Section>

      {/* 3. Quality Loop — centered narrow editorial teaser; the full ten-activity
          breakdown lives only on /quality-loop, not duplicated here. */}
      <Section tone="dim" ariaLabelledby="loop-heading">
        <div className="mx-auto max-w-2xl text-center">
          <h2 id="loop-heading" className="text-pretty font-serif text-3xl font-semibold text-ink-900 sm:text-4xl">
            Quality Knowledge Should Move With the Work
          </h2>
          <p className="mt-5 text-pretty text-lg leading-relaxed text-ink-700">
            Quality knowledge shouldn&rsquo;t reset at every handoff. The
            Hyper-Agile Quality Loop keeps ten connected activities moving
            from product intent to production learning.
          </p>
          <p className="mt-4 font-medium text-ink-900">
            The activities stay connected. The depth changes with risk.
          </p>
          <Link href="/quality-loop" className={`mt-4 inline-block ${linkClass}`}>
            Explore the Quality Loop →
          </Link>
        </div>

        {/* In Practice teaser — deliberately small; the architectures live on /in-practice. */}
        <div className="mx-auto mt-14 max-w-4xl border-t border-paper-line pt-12">
          <h2 id="in-practice-heading" className="text-center font-serif text-2xl font-semibold text-ink-900 sm:text-3xl">
            See Hyper-Agile Quality Engineering in Practice
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-pretty text-center leading-relaxed text-ink-700">
            The framework is technology-independent, but its principles can
            be implemented through very practical engineering systems.
            Explore conceptual reference patterns for risk-based release
            planning and AI-assisted test automation.
          </p>
          <ul className="mt-8 grid gap-4 sm:grid-cols-3">
            {inPracticeTeasers.map((teaser) => (
              <li key={teaser.slug}>
                <Link
                  href={`/in-practice/${teaser.slug}`}
                  className="group flex h-full items-center justify-between gap-3 rounded-lg border border-paper-line bg-white px-5 py-4 font-semibold text-ink-900 transition-colors hover:border-gold-500"
                >
                  {teaser.label}
                  <span aria-hidden="true" className="text-gold-600 transition-transform group-hover:translate-x-0.5">→</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-6 text-center">
            <Link href="/in-practice" className={linkClass}>
              Explore In Practice →
            </Link>
          </div>
        </div>
      </Section>

      {/* 4. Credibility band — testimonials, author, speaking, book facts */}
      <Section tone="paper" ariaLabelledby="praise-heading">
        <PraiseSection />

        <div className="mt-14 grid gap-10 border-t border-paper-line pt-10 sm:grid-cols-3">
          <div className="flex items-start gap-4">
            <div className="w-16 shrink-0">
              <Headshot />
            </div>
            <div>
              <p className="font-serif text-lg font-semibold text-ink-900">{author.name}</p>
              <p className="mt-1 text-sm text-ink-700">{author.professionalIdentity}</p>
              <p className="mt-2 text-sm leading-relaxed text-ink-700">
                His operating model draws on hands-on engineering leadership
                and Quality Engineering transformations.
              </p>
              <Link href="/about" className={`mt-2 inline-block text-sm ${linkClass}`}>
                About Evgeny →
              </Link>
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-ink-500">
              2026 Speaker
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink-700">
              Appearances include EuroSTAR Conference, EuroSTAR Global
              Series, and Software Quality Summit Raleigh.
            </p>
            <Link href="/speaking" className={`mt-2 inline-block text-sm ${linkClass}`}>
              View Speaking Engagements →
            </Link>
          </div>

          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-ink-500">
              The Book
            </p>
            <dl className="mt-2 space-y-1 text-sm text-ink-700">
              <div>
                <dt className="inline font-medium text-ink-900">Publisher: </dt>
                <dd className="inline">{book.publisher}</dd>
              </div>
              <div>
                <dt className="inline font-medium text-ink-900">ISBN: </dt>
                <dd className="inline">{book.isbn}</dd>
              </div>
              <div>
                <dt className="inline font-medium text-ink-900">Format: </dt>
                <dd className="inline">{book.formats.join(", ")}</dd>
              </div>
              <div>
                <dt className="inline font-medium text-ink-900">Status: </dt>
                <dd className="inline">{book.statusYear}</dd>
              </div>
            </dl>
            <Link href="/book" className={`mt-2 inline-block text-sm ${linkClass}`}>
              More about the book →
            </Link>
          </div>
        </div>
      </Section>

      {/* 5. Final CTA — full-bleed dark, single primary action */}
      <section className="bg-charcoal-950 text-paper" aria-labelledby="final-cta-heading">
        <Container className="flex flex-col items-center gap-8 py-16 text-center sm:py-20">
          <h2 id="final-cta-heading" className="text-pretty font-serif text-3xl font-semibold sm:text-4xl">
            Move Faster by Building Confidence Earlier
          </h2>
          <div className="flex flex-col items-center gap-3">
            <PreorderButton />
            <BuyDirectCta tone="dark" className="mt-2 items-center" />
          </div>
          <Link href="/framework" className={`text-sm ${linkClassOnDark}`}>
            {ctaLabels.exploreFramework}
          </Link>
        </Container>
      </section>
    </>
  );
}
