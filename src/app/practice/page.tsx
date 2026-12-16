import { Container } from "@/components/Container";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { buildMetadata } from "@/lib/metadata";
import { aiTrustCourse } from "@/lib/config";

const path = "/practice";
export const metadata = buildMetadata({
  title: "Practice Quality Engineering",
  path,
  description: "Reproduce a bug, work through a release decision, or bring a runnable test and a field guide back to your team.",
});

const paths = [
  {
    id: "try-a-lab",
    title: "Try a lab",
    description: "Use a working practice app. Find out what happened and run a check of your own.",
    start: { title: "The Vanishing Delivery", href: "/labs/vanishing-delivery", detail: "Operate a driver’s handheld and a dispatch board. Reproduce a sync bug and export a regression test." },
    more: [
      { title: "One receipt, two charges?", href: "/labs/retail/terminal" },
      { title: "Right total, wrong refund?", href: "/labs/retail/split-tender-return" },
      { title: "Was stock counted twice?", href: "/labs/retail/inventory" },
      { title: "One renewal, two shipments?", href: "/labs/retail/renewal" },
      { title: "Run your first AI eval", href: "/labs/trust-calendar#L01" },
      { title: "Browse the labs", href: "/labs" },
      { title: "Watch the AI Trust Engineering course", href: aiTrustCourse.youtubeUrl },
      { title: "See the course outline and exercises", href: "/courses" },
      { title: "Follow a free Academy learning path", href: "/academy" },
    ],
  },
  {
    id: "work-through-a-case",
    title: "Work through a case",
    description: "Use the available evidence to make a call, or see how a quality engineering workflow fits together.",
    start: { title: "The 20-Minute Release", href: "/missions/twenty-minute-release", detail: "You have time for two checks before review. Decide whether to hold, pilot, or roll out a fictional checkout release." },
    more: [
      { title: "The $48 Refund · Review an AI assistant", href: "/missions/refund-review" },
      { title: "Incident Casebook · Three outages, three agents", href: "/casebook" },
      { title: "Investigate a data migration", href: "/missions/same-count-wrong-data" },
      { title: "Browse Quality Missions", href: "/missions" },
      { title: "Explore reference patterns", href: "/in-practice" },
      { title: "See the project showcase", href: "/companion/showcase" },
    ],
  },
  {
    id: "use-it-with-your-team",
    title: "Use it with your team",
    description: "Take a runnable example, a workshop, or a template into your next quality review.",
    start: { title: "Run a team release rehearsal", href: "/companion/rehearsal", detail: "Give your team the same evidence, compare release decisions, and agree on what you would check differently next time." },
    more: [
      { title: "Open the Book Companion", href: "/companion" },
      { title: "Get the companion templates", href: "/companion#templates" },
      { title: "Plan a faster regression suite", href: "/tools/automation-strategy#regression-rehearsal" },
      { title: "Rehearse an AI rollout decision", href: "/courses#rollout-rehearsal" },
      { title: "Browse the quality tools", href: "/tools" },
      { title: "Explore reusable agent skills", href: "/skills" },
      { title: "Reproduce an AI evaluation benchmark", href: "/research" },
      { title: "Find runnable source projects", href: "/projects" },
      { title: "Read the quality engineering digest", href: "/newsletter" },
    ],
  },
] as const;

const link = "inline-flex min-h-11 items-center font-semibold text-ink-900 underline decoration-gold-600 decoration-2 underline-offset-4 hover:text-ink-700";
const darkLink = "inline-flex min-h-11 items-center text-gold-300 underline underline-offset-4 hover:text-paper";

export default function Practice(){
  return <>
    <JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Practice",path}])}/>
    <header className="border-b border-charcoal-line bg-charcoal-950 text-paper">
      <Container className="py-12 sm:py-16">
        <p className="text-xs font-bold uppercase tracking-widest text-gold-400">Hyper-Agile Testing</p>
        <h1 className="mt-3 font-serif text-5xl font-semibold sm:text-6xl">Practice</h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-mist-300">Reproduce a bug, work through a release decision, or find something to run with your team. Start with the kind of work you want to do.</p>
        <nav aria-label="Practice paths" className="mt-5 flex flex-wrap gap-x-6 gap-y-1 text-sm font-semibold">
          {paths.map(item=><a key={item.id} href={`#${item.id}`} className={darkLink}>{item.title} ↓</a>)}
        </nav>
      </Container>
    </header>
    <Container className="space-y-9 py-9 sm:py-12">
      <div className="grid items-stretch gap-5 lg:grid-cols-3">
        {paths.map((item,index)=><section key={item.id} id={item.id} aria-labelledby={`${item.id}-heading`} className="flex scroll-mt-24 flex-col rounded-xl border border-paper-line bg-white p-5 sm:p-6">
          <p className="text-xs font-bold uppercase tracking-widest text-ink-700">0{index+1}</p>
          <h2 id={`${item.id}-heading`} className="mt-2 font-serif text-2xl font-semibold">{item.title}</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-700">{item.description}</p>
          <div className="mt-5 flex-1 rounded-lg bg-paper-dim p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-ink-700">Start here</p>
            <h3 className="mt-1 font-serif text-xl font-semibold"><a href={item.start.href} className={link}>{item.start.title}</a></h3>
            <p className="mt-1 text-sm leading-relaxed text-ink-700">{item.start.detail}</p>
          </div>
          <ul className="mt-3 divide-y divide-paper-line text-sm">
            {item.more.map(resource=><li key={resource.href}><a className={link} href={resource.href}>{resource.title}</a></li>)}
          </ul>
        </section>)}
      </div>
      <section aria-labelledby="starting-point" className="grid gap-4 border-t border-paper-line pt-7 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <div>
          <h2 id="starting-point" className="font-serif text-2xl font-semibold">How it fits together</h2>
          <p className="mt-2 max-w-prose text-ink-700">The framework explains how to choose what to verify and how much evidence you need. The book goes deeper into the operating model. Everything on this page gives you a way to put that thinking to work.</p>
        </div>
        <div className="flex flex-wrap gap-x-5 text-sm"><a className={link} href="/framework">Explore the framework</a><a className={link} href="/book">See the book</a></div>
      </section>
    </Container>
  </>;
}
