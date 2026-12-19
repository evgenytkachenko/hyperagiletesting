import { Container } from "@/components/Container";
import { JsonLd } from "@/components/JsonLd";
import { Section } from "@/components/Section";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { buildMetadata } from "@/lib/metadata";
import { aiTrustCourse } from "@/lib/config";
import course from "@/labs/course.json";

export const metadata = buildMetadata({
  title: aiTrustCourse.title,
  description: "A free, 32-lesson course on testing AI features, building agent guardrails, investigating failures with traces, and deciding when to ship.",
  path: "/courses",
});

const released = course.filter(lesson => lesson.release === "included");
const labGroups = [
  ["Start here", released.slice(0, 3)],
  ["Error analysis and eval design", released.slice(3, 8)],
  ["Statistics and reliability", released.slice(8)],
] as const;

const videoLessons = [
  [1, "Run your first AI eval", "sNWRKXMotQE"],
  [2, "Same request, different results", "vLbkZr_bf3c"],
  [3, "Same score, different evidence", "TgLjDENxlXg"],
  [4, "What accuracy misses", "37QwVCr9I0Y"],
  [5, "Choose a threshold", "bWEw8FzJJVw"],
  [6, "Find the failures an average hides", "NaPf5scPw6Q"],
  [7, "Compare versions on the same cases", "uTI4Q8az8Pk"],
  [8, "Build a judge that shows its evidence", "iGAHd42BzTA"],
  [9, "Find where your judge gets it wrong", "5-HOMAtLoko"],
  [10, "Check whether wording sways your judge", "aTklZmwnP4k"],
  [11, "Know when a case needs human review", "9dDuXmXrw7k"],
  [12, "Ask for a tool call you can check", "Bx5E59eU8CU"],
  [13, "Test the calendar rule without the model", "0E3kgLnKzDA"],
  [14, "Follow one decision through the trace", "QjLbFWzZz1Q"],
  [15, "Check what actually changed", "LjOxIaYoSxU"],
  [16, "Give the assistant only the access it needs", "1Vf25hGfr6Q"],
  [17, "Approve the exact action", "MSLRm0CSR6k"],
  [18, "Keep document text out of approval decisions", "yQEdq4AbCRI"],
  [19, "Recover without doing the same thing twice", "-EDZVMi7fT8"],
  [20, "Build an agent with clear limits", "cLxJG-AIn1E"],
  [21, "Give an agent instructions without giving it more access", "IAK7MSBpVo0"],
  [22, "Build agents with guardrails and regression tests", "9pU-wy4uJes"],
  [23, "Decide what should block an AI release", "YXw1111oXUo"],
  [24, "Investigate an AI failure in a trace", "wvqGLaGicH8"],
  [25, "Know when to stop an AI rollout", "ZdrjQmHTgaw"],
  [26, "Choose the right evals for an AI change", "j3xkmKi4uzc"],
  [27, "Make and record the release decision", "m5zh0Cy7mPA"],
  [28, "What red teaming adds to AI testing", "RR5zcm5-bjI"],
  [29, "Diagnose an AI failure in Langfuse", "9TqGCs61Mys"],
  [30, "Check an AI judge with DeepEval", "qBE0ixyhSOA"],
  [31, "Help an AI judge grade more reliably", "eT22p4Zz1Zw"],
  [32, "Make AI governance practical", "lpoJp7uTMOY"],
] as const;

const calendarRepo = "https://github.com/evgenytkachenko/trust-calendar";
const judgeRepo = "https://github.com/evgenytkachenko/judge-course-lab";

const courseTopics = [
  {
    id: "01", first: 1, last: 3, title: "Foundations of AI evals",
    description: "Check what a model understood and what the user saw. Run the same request more than once and learn how much weight to put on an eval score.",
    guide: [aiTrustCourse.localSetupUrl, "Set up Trust Calendar"],
  },
  {
    id: "02", first: 4, last: 7, title: "Make sense of eval results",
    description: "Choose a threshold your team can handle, find failures an average hides, and compare versions on the same cases.",
  },
  {
    id: "03", first: 8, last: 11, title: "Evaluate an AI judge",
    description: "Check the evidence behind a grade, see whether wording changes the verdict, and decide when to send a case to a person.",
    guide: [judgeRepo, "Set up Judge Lab"],
  },
  {
    id: "tool-workflows", first: 12, last: 19, title: "Test tool calls and guardrails",
    description: "Check what an assistant sends to a tool and what the tool actually changes. Test permissions, approvals, and retries.",
    guide: [calendarRepo + "#lessons-1219-tool-workflows-and-guardrails", "Follow the tool workflow labs"],
  },
  {
    id: "agent-foundations", first: 20, last: 24, title: "Build agents with clear limits",
    description: "Give an agent instructions without expanding its access. Test its limits, decide what should block a release, and trace a failure.",
    guide: [calendarRepo + "/blob/main/agent_foundations/README.md", "Follow the agent labs"],
  },
  {
    id: "release-decisions", first: 25, last: 27, title: "Make release decisions with evidence",
    description: "Decide when to stop a rollout. Run two versions on the same cases, then explain what would make you ship or hold a change.",
    guide: [calendarRepo + "/blob/main/agent_foundations/README.md#lessons-2527-operate-with-evidence", "Follow the release decision labs"],
  },
  {
    id: "robustness-tracing", first: 28, last: 29, title: "Probe weaknesses and trace failures",
    description: "See what red teaming adds to routine tests. Then read a Langfuse trace to find why an agent skipped a time it could have offered.",
    guide: [calendarRepo + "/blob/main/agent_foundations/LESSON-29.md#set-up-lesson-29", "Set up Langfuse for Lesson 29"],
  },
  {
    id: "judge-tools", first: 30, last: 31, title: "Use DeepEval and Ragas",
    description: "Use DeepEval to see where a judge grades incorrectly. Use Ragas to check which examples were retrieved, then measure whether those examples improve the grades.",
    guide: [judgeRepo + "#bonus-labs-evaluation-libraries-and-retrieval", "Follow the DeepEval and Ragas labs"],
  },
  {
    id: "governance", first: 32, last: 32, title: "Make AI governance practical",
    description: "Turn a privacy requirement into a check. Decide who is responsible for release and what they need to verify after launch.",
    guide: [calendarRepo + "#lesson-32-make-ai-governance-practical", "Open the governance worksheet"],
  },
] as const;

const practiceByLesson: Record<number, readonly [string, string]> = {
  5: ["/tools/threshold-lab", "Try the review-queue exercise"],
  6: ["/companion/eval-slices#course-slices", "Try the inbox-mix exercise"],
  10: [judgeRepo + "/blob/main/labs/judge-calibration.md", "Try the written judge calibration lab"],
};

const link = "inline-flex min-h-11 items-center font-semibold underline decoration-gold-600 decoration-2 underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4";
const panel = "min-w-0 rounded-lg border border-paper-line bg-white p-5 sm:p-6";

export default function Courses() {
  return <>
    <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Courses", path: "/courses" }])} />
    <section className="border-b border-charcoal-line bg-charcoal-950 text-paper" aria-labelledby="course-title">
      <Container className="grid gap-8 py-12 sm:py-16 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-center">
        <div>
          <a href="/practice#try-a-lab" className="mb-3 inline-flex min-h-11 items-center text-sm font-semibold text-gold-300 underline underline-offset-4">← Practice</a>
          <p className="text-xs font-bold uppercase tracking-widest text-gold-400">Free course · {videoLessons.length} lessons</p>
          <h1 id="course-title" className="mt-4 text-pretty font-serif text-4xl font-semibold sm:text-6xl">{aiTrustCourse.title}</h1>
          <p className="mt-5 max-w-2xl text-pretty text-lg leading-relaxed text-mist-300">Learn to test what an AI feature understood and what it actually did. Set limits on what agents can do, follow traces to see where a run went wrong, and use that evidence to decide when a change is ready to ship.</p>
          <p className="mt-3 max-w-2xl leading-relaxed text-mist-300">For quality engineers, developers, and anyone building software with AI or adding AI to a product.</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
            <a className="inline-flex min-h-11 items-center rounded-md bg-gold-400 px-4 py-2 font-semibold text-charcoal-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-400" href={aiTrustCourse.welcomeUrl}>Start with the welcome video</a>
            <a className={link + " text-gold-300"} href={aiTrustCourse.youtubeUrl}>View the full YouTube playlist</a>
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
      <p className="mt-3 max-w-3xl leading-relaxed text-ink-700">Watch at your own pace. The browser exercises and local labs are optional, and the course map links to the setup for the lessons that use them.</p>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <article className={panel}>
          <h3 className="font-serif text-2xl font-semibold">Try it in your browser</h3>
          <p className="mt-2 leading-relaxed text-ink-700">The browser labs need no account, model download, or API key. Run checks and compare your decisions with the worked examples.</p>
          <a className={link + " mt-2"} href="#browser-labs">Browse the interactive labs</a>
        </article>
        <article className={panel}>
          <h3 className="font-serif text-2xl font-semibold">Follow along locally</h3>
          <p className="mt-2 leading-relaxed text-ink-700">Run the Python demos on your computer. The live model examples use Llama through Ollama. To follow Lesson 29 in Langfuse Cloud, set up a practice project first.</p>
          <div className="mt-2 flex flex-wrap gap-x-5">
            <a className={link} href={aiTrustCourse.localSetupUrl}>Trust Calendar setup</a>
            <a className={link} href={judgeRepo}>Judge Lab setup</a>
          </div>
        </article>
      </div>
    </Section>

    <Section tone="dim" size="compact" ariaLabelledby="course-outline">
      <h2 id="course-outline" className="font-serif text-3xl font-semibold">Course map</h2>
      <p className="mt-3 max-w-3xl leading-relaxed text-ink-700">Follow the lessons in order or jump to a topic. Each lesson link opens its video on YouTube in the course playlist.</p>
      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {courseTopics.map(topic => <article key={topic.id} className={panel} aria-labelledby={`course-topic-${topic.id}`}>
          <p className="text-xs font-bold uppercase tracking-widest text-ink-700">{topic.first === topic.last ? `Lesson ${topic.first}` : `Lessons ${topic.first}–${topic.last}`}</p>
          <h3 id={`course-topic-${topic.id}`} className="mt-2 font-serif text-2xl font-semibold">{topic.title}</h3>
          <p className="mt-3 leading-relaxed text-ink-700">{topic.description}</p>
          <ol start={topic.first} className="mt-4 list-decimal space-y-1 pl-6 marker:text-ink-700">
            {videoLessons.slice(topic.first - 1, topic.last).map(([number, title, videoId]) => <li key={number} className="pl-1">
              <a className={link + " text-sm"} href={`https://www.youtube.com/watch?v=${videoId}&list=${aiTrustCourse.playlistId}`}>{title}</a>
              {practiceByLesson[number] && <div><a className={link + " text-sm font-normal"} href={practiceByLesson[number][0]}>{practiceByLesson[number][1]}</a></div>}
            </li>)}
          </ol>
          {"guide" in topic && <a className={link + " mt-3 border-t border-paper-line pt-2 text-sm"} href={topic.guide[0]}>{topic.guide[1]}</a>}
        </article>)}
      </div>
    </Section>

    <Section tone="dim" size="compact" ariaLabelledby="agent-mission">
      <p className="text-xs font-bold uppercase tracking-widest text-ink-700">Independent exercise · AI agent evaluation</p>
      <h2 id="agent-mission" className="mt-3 font-serif text-3xl font-semibold">The $48 Refund</h2>
      <p className="mt-3 max-w-3xl leading-relaxed text-ink-700">A support assistant claims it issued a refund. Check the customer’s permission and the actual outcome separately. Compare your calls with two rule-based investigators and take the review back to your team.</p>
      <a className={link+" mt-2"} href="/missions/refund-review">Try the refund mission →</a>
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
