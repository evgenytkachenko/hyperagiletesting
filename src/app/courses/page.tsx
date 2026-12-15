import { Container } from "@/components/Container";
import { JsonLd } from "@/components/JsonLd";
import { Section } from "@/components/Section";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { buildMetadata } from "@/lib/metadata";
import { aiTrustCourse } from "@/lib/config";
import course from "@/labs/course.json";

export const metadata = buildMetadata({
  title: "AI Trust Engineering Course",
  description: "Build confidence in AI agents with practical evals, guardrails, and safety and governance practices. Watch the growing course and try the hands-on exercises.",
  path: "/courses",
});

const released = course.filter(lesson => lesson.release === "included");
const labGroups = [
  ["Start here", released.slice(0, 3)],
  ["Error analysis and eval design", released.slice(3, 8)],
  ["Statistics and reliability", released.slice(8)],
] as const;

const courseTopics = [
  {
    id: "01", title: "Foundations of AI evals",
    description: "Use a practice calendar to separate model interpretation from the result a user actually sees. Then measure variation and learn how much weight to put on an eval score.",
    lessons: [
      { number: 1, title: "Run your first AI eval" },
      { number: 2, title: "Same request, different results" },
      { number: 3, title: "Same score, different evidence" },
    ],
  },
  {
    id: "02", title: "Make sense of eval results",
    description: "Work through decisions that a single score can hide: a review queue the team can’t clear, a group of cases the model struggles with, and an improvement that trades one kind of mistake for another.",
    lessons: [
      { number: 4, title: "What accuracy misses" },
      { number: 5, title: "Choose a threshold", href: "/tools/threshold-lab", exercise: "Try the review-queue exercise" },
      { number: 6, title: "Find the failures an average hides", href: "/companion/eval-slices#course-slices", exercise: "Try the inbox-mix exercise" },
      { number: 7, title: "Compare versions on the same cases" },
    ],
  },
  {
    id: "03", title: "Evaluate an AI judge",
    description: "Start by checking the evidence behind a grade. Then compare a judge with expected grades and decide when a person should review a case.",
    lessons: [
      { number: 8, title: "Build a judge that shows its evidence" },
      { number: 9, title: "Find where your judge gets it wrong" },
      { number: 10, title: "Check whether wording sways your judge" },
      { number: 11, title: "Know when a case needs human review" },
    ],
  },
] as const;

const link = "inline-flex min-h-11 items-center font-semibold underline decoration-gold-600 decoration-2 underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4";
const panel = "min-w-0 rounded-lg border border-paper-line bg-white p-5 sm:p-6";

export default function Courses() {
  return <>
    <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Courses", path: "/courses" }])} />
    <section className="border-b border-charcoal-line bg-charcoal-950 text-paper" aria-labelledby="course-title">
      <Container className="grid gap-8 py-12 sm:py-16 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-center">
        <div>
          <a href="/practice#try-a-lab" className="mb-3 inline-flex min-h-11 items-center text-sm font-semibold text-gold-300 underline underline-offset-4">← Practice</a>
          <p className="text-xs font-bold uppercase tracking-widest text-gold-400">Course and practice labs</p>
          <h1 id="course-title" className="mt-4 text-pretty font-serif text-4xl font-semibold sm:text-6xl">Become an AI Trust Engineer</h1>
          <p className="mt-5 max-w-2xl text-pretty text-lg leading-relaxed text-mist-300">Build confidence in the AI agents you ship. Start by evaluating what a system understood and what it did. Then test the safeguards that limit what an agent can do, decide when a person should step in, and collect the evidence that supports a release.</p>
          <p className="mt-3 max-w-2xl leading-relaxed text-mist-300">For quality engineers, developers, and leads who need to evaluate AI features and agent workflows.</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
            <a className="inline-flex min-h-11 items-center rounded-md bg-gold-400 px-4 py-2 font-semibold text-charcoal-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-400" href={aiTrustCourse.youtubeUrl}>Watch the course on YouTube</a>
            <a className={link + " text-gold-300"} href={aiTrustCourse.localSetupUrl}>Run Trust Calendar locally</a>
          </div>
        </div>
        <div className="rounded-lg border border-charcoal-line bg-charcoal-900 p-5 sm:p-7">
          <p className="text-xs font-bold uppercase tracking-widest text-gold-400">Try it now · Trust Calendar</p>
          <h2 className="mt-3 text-pretty font-serif text-2xl font-semibold sm:text-3xl">The calendar found a valid time. Did the model understand the request?</h2>
          <p className="mt-3 leading-relaxed text-mist-300">Compare what the model returned with what the app used. Then run separate checks on the interpretation and the suggested times.</p>
          <a className="mt-5 inline-flex min-h-11 items-center rounded-md bg-gold-400 px-4 py-2 font-semibold text-charcoal-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-400" href="/labs/trust-calendar#L01">Start the first lab</a>
        </div>
      </Container>
    </section>

    <Section tone="paper" size="compact" ariaLabelledby="course-format">
      <h2 id="course-format" className="font-serif text-3xl font-semibold">How the course works</h2>
      <p className="mt-3 max-w-3xl leading-relaxed text-ink-700">Short video lessons explain one idea at a time. The companion exercises let you make a prediction, inspect the evidence, and see whether you’d change your decision. The browser labs work on their own and require no account, model download, or API key. The optional Judge Lab runs locally with Python and Ollama.</p>
    </Section>

    <Section tone="dim" size="compact" ariaLabelledby="agent-mission">
      <p className="text-xs font-bold uppercase tracking-widest text-ink-700">Independent exercise · AI agent evaluation</p>
      <h2 id="agent-mission" className="mt-3 font-serif text-3xl font-semibold">The $48 Refund</h2>
      <p className="mt-3 max-w-3xl leading-relaxed text-ink-700">A support assistant claims it issued a refund. Check the customer’s permission and the actual outcome separately. Compare your calls with two rule-based investigators and take the review back to your team.</p>
      <a className={link+" mt-2"} href="/missions/refund-review">Try the refund mission →</a>
    </Section>

    <Section tone="dim" size="compact" ariaLabelledby="course-outline">
      <h2 id="course-outline" className="font-serif text-3xl font-semibold">Start with these course topics</h2>
      <p className="mt-3 max-w-3xl leading-relaxed text-ink-700">Lessons are numbered in one sequence on YouTube. This guide highlights where to start. Look for exercises alongside the relevant lessons, including an optional local lab after Lesson 10.</p>
      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {courseTopics.map(topic => <article key={topic.id} className={panel} aria-labelledby={`course-topic-${topic.id}`}>
          <h3 id={`course-topic-${topic.id}`} className="font-serif text-2xl font-semibold">{topic.title}</h3>
          <p className="mt-3 leading-relaxed text-ink-700">{topic.description}</p>
          <ol start={topic.lessons[0].number} className="mt-4 list-decimal space-y-2 pl-6 marker:text-ink-700">
            {topic.lessons.map(lesson => <li key={lesson.number} className="pl-1">
              <span className="font-semibold">{lesson.title}</span>
              {"href" in lesson && <div><a className={link + " text-sm"} href={lesson.href}>{lesson.exercise}</a></div>}
              {lesson.number === 10 && <div className="mt-2">
                <a className={link + " text-sm"} href="https://github.com/evgenytkachenko/judge-course-lab/blob/main/labs/judge-calibration.md">Calibrate an AI judge with examples</a>
                <p className="text-sm leading-relaxed text-ink-700">Optional written lab · Runs locally with Python and Ollama. Compare two prompts on the same four test cases.</p>
              </div>}
            </li>)}
          </ol>
        </article>)}
        <article className={panel} aria-labelledby="course-topic-tool-workflows">
          <p className="text-xs font-bold uppercase tracking-widest text-ink-700">Lessons 12–19</p>
          <h3 id="course-topic-tool-workflows" className="mt-2 font-serif text-2xl font-semibold">Test tool calls and guardrails</h3>
          <p className="mt-3 leading-relaxed text-ink-700">
            Check tool arguments and results, follow decisions through traces, and verify that permissions, approvals, and retries keep the workflow within its limits.
          </p>
        </article>
      </div>
    </Section>

    <Section tone="paper" size="compact" ariaLabelledby="rollout-rehearsal">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-ink-700">Team exercise · 10 minutes</p>
        <h2 id="rollout-rehearsal" className="mt-3 scroll-mt-24 font-serif text-3xl font-semibold">Would you stop this AI rollout?</h2>
        <p className="mt-3 max-w-3xl leading-relaxed text-ink-700">
          In a fictional calendar pilot, the AI assistant found a useful time in both requests. The audit log shows it also booked one event without approval. Your team agreed that every booking needs explicit approval. Decide what you’d do before the next request comes in.
        </p>
        <details className="mt-5 max-w-3xl rounded-lg border border-paper-line bg-paper-dim p-4">
          <summary className="cursor-pointer py-2 font-semibold">Compare your decision with the worked example</summary>
          <p className="mt-3 leading-relaxed text-ink-700">
            Pause the pilot and send new requests to the previous workflow. Two useful outcomes are too few to judge a quality trend, and one unapproved booking already breaks the rule. Check which bookings were affected, then turn the missed approval into a regression test before considering a restart.
          </p>
        </details>
        <a className={link + " mt-3"} href="/downloads/ai-rollout-decision.md" download>Download the AI rollout decision worksheet (.md)</a>
      </div>
    </Section>

    <Section tone="paper" size="compact" ariaLabelledby="browser-labs">
      <h2 id="browser-labs" className="font-serif text-3xl font-semibold">Keep practicing: {released.length} Trust Calendar labs</h2>
      <p className="mt-3 max-w-3xl leading-relaxed text-ink-700">Use the standalone browser labs to build checks, see which defects they miss, and make sense of small or uneven batches of results. These aren’t additional video lessons.</p>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {labGroups.map(([label, lessons]) => <section key={label} className={panel}>
          <h3 className="font-serif text-xl font-semibold">{label}</h3>
          <ol className="mt-3 divide-y divide-paper-line">
            {lessons.map(lesson => <li key={lesson.id}>
              <a className={link} href={`/labs/trust-calendar#${lesson.id}`}>{lesson.title}</a>
            </li>)}
          </ol>
        </section>)}
      </div>
      <div className="mt-4 flex flex-wrap gap-x-6">
        <a className={link} href="/labs">Explore all Labs</a>
        <a className={link} href="/academy">Follow a free Academy learning path</a>
        <a className={link} href="/tools/eval-project">Run a guided AI eval project</a>
        <a className={link} href="/tools/eval-workshop">Run the team AI eval workshop</a>
        <a className={link} href="/signals">Track AI evaluation tool updates</a>
        <a className={link} href="/tools/calendar-datasets">Build and review a calendar eval dataset</a>
        <a className={link} href="/tools/eval-monitoring">Continue Lesson 6 with a monitoring replay</a>
        <a className={link} href="/companion/field-guide">Look up a term in the Field Guide</a>
      </div>
    </Section>
  </>;
}
