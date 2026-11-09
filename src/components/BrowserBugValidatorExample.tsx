import { CtaButton } from "./CtaButton";
import { Section } from "./Section";

const repository = "https://github.com/evgenytkachenko/browser-bug-validator";
const linkClass =
  "inline-flex min-h-11 items-center font-semibold text-ink-900 underline decoration-gold-500 decoration-2 underline-offset-4 hover:text-ink-700 hover:decoration-ink-700";

const architecture = [
  {
    title: "Define the boundary",
    copy: "A report and relevant knowledge-base entries provide context. An operator-authored specification defines the allowed actions, fixed inputs, evidence checkpoints, and requirements. Page text cannot grant permission.",
  },
  {
    title: "Observe and choose",
    copy: "A Python orchestrator gives the local Ollama model the current observations and permitted actions. The model chooses one action at a time, then receives fresh evidence before deciding again.",
  },
  {
    title: "Act in a real browser",
    copy: "A bounded Playwright controller executes the allowed action against a disposable local fixture. It records browser observations and enforces request scope, action limits, and time budgets.",
  },
  {
    title: "Check before reporting",
    copy: "Code checks captured requirements and citations before accepting a final verdict. Missing evidence or a conflicting model claim leaves the result inconclusive. A separate evaluator checks actual effects and outcomes.",
  },
];

export function BrowserBugValidatorExample() {
  return (
    <Section
      tone="paper"
      id="browser-bug-validator"
      ariaLabelledby="browser-validator-heading"
      className="border-b border-paper-line"
    >
      <p className="text-sm font-semibold uppercase tracking-wide text-ink-700">
        Implemented research example
      </p>
      <h2 id="browser-validator-heading" className="mt-3 font-serif text-3xl font-semibold text-ink-900 sm:text-4xl">
        Browser Bug Validator
      </h2>
      <p className="mt-5 max-w-3xl text-lg leading-relaxed text-ink-700">
        An open-source research implementation by Evgeny Tkachenko that brings
        together a browser agent, controlled test applications, evaluations,
        and a recorded-trace viewer. It explores how a bug report can lead to
        observable actions and a reviewable result, with explicit limits on
        what the agent may do and what its evidence can establish.
      </p>
      <p className="mt-4 max-w-3xl leading-relaxed text-ink-700">
        The code is implemented; the applications and data are fictional.
        Workflows cover status persistence, search correctness, and invalid
        quantity validation on authorized local fixtures. This remains an
        unreliable research prototype, with no production deployment or
        arbitrary-website validation claim.
      </p>

      <div className="mt-8 flex flex-wrap gap-4">
        <CtaButton href={repository} variant="secondary" external>
          Explore the GitHub Project
        </CtaButton>
        <a
          href={`${repository}/blob/main/trace-viewer/README.md`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center justify-center rounded-full border border-ink-900 px-6 py-3 text-base font-semibold text-ink-900 transition-colors duration-150 hover:border-gold-600 hover:text-ink-700 focus-visible:text-ink-700"
        >
          Trace Viewer: Source &amp; Local Setup
        </a>
      </div>

      <div className="mt-12">
        <h3 className="font-serif text-2xl font-semibold text-ink-900">
          The Implemented Agent Architecture
        </h3>
        <p className="mt-3 max-w-3xl leading-relaxed text-ink-700">
          The v0.4 general loop repeats observe, decide, act, and observe.
          Model interpretation, browser execution, and deterministic evidence
          checks have separate responsibilities.
        </p>
        <ol className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {architecture.map((step, index) => (
            <li key={step.title} className="min-w-0 rounded-lg border border-paper-line bg-white p-5">
              <span className="text-sm font-semibold text-ink-500">0{index + 1}</span>
              <h4 className="mt-2 font-serif text-lg font-semibold text-ink-900">{step.title}</h4>
              <p className="mt-3 text-sm leading-relaxed text-ink-700">{step.copy}</p>
            </li>
          ))}
        </ol>
        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-ink-700">
          Operators still author and review each workflow&rsquo;s capabilities
          and requirements. These application-level controls are not a hardened
          sandbox for hostile code or sensitive data.
        </p>
        <a href={`${repository}/blob/main/docs/general-agent.md`} className={`mt-2 ${linkClass}`}>
          Read the architecture and capability contract
        </a>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <div className="min-w-0 rounded-lg border border-paper-line bg-white p-6 sm:p-8">
          <h3 className="font-serif text-2xl font-semibold text-ink-900">Evaluate the Whole System</h3>
          <p className="mt-4 leading-relaxed text-ink-700">
            Fresh fixture state, repeated trials, and an evaluator-owned
            outcome record separate the agent&rsquo;s claims from what actually
            happened. Code checks cover outcomes, side effects, scope, and
            evidence consistency. Failures and inconclusive results remain in
            the record.
          </p>
          <p className="mt-4 leading-relaxed text-ink-700">
            The v0.5 evaluation tooling adds a 17-task catalog, development
            golden checks, and an independent-judge and human-calibration
            workflow. Synthetic rubric examples and passing tooling tests do
            not establish calibrated judge accuracy or improved agent reliability.
          </p>
          <p className="mt-4 leading-relaxed text-ink-700">
            Token-free CI runs software checks and all 11 development tasks
            with a scripted policy, including real Chromium workflows and
            preflight refusal checks. That verifies the
            integration and controls, not the model&rsquo;s ability to choose
            the right actions. No blind holdout or human-calibrated semantic
            score is claimed.
          </p>
          <div className="mt-4 flex flex-col items-start gap-1">
            <a href={`${repository}/blob/main/docs/evaluation-foundation.md`} className={linkClass}>
              Read the evaluation design
            </a>
            <a href={`${repository}/blob/main/docs/ci-evaluations.md`} className={linkClass}>
              See what CI actually checks
            </a>
          </div>
        </div>

        <div className="min-w-0 rounded-lg border border-paper-line bg-paper-dim p-6 sm:p-8">
          <h3 className="font-serif text-2xl font-semibold text-ink-900">Measured Result and Limits</h3>
          <p className="mt-5 font-serif text-5xl font-semibold text-ink-900">5 of 16</p>
          <p className="mt-2 font-semibold text-ink-900">
            Full model/browser validation trials passed
          </p>
          <p className="mt-4 leading-relaxed text-ink-700">
            This is the recorded v0.4 development result for the configured
            local llama3.1:8b model. The broader 11/22 result includes six
            successful refusal/access controls. Those controls are useful,
            but they are not six more completed validation workflows.
          </p>
          <p className="mt-4 leading-relaxed text-ink-700">
            Ten completed workflows proposed verdicts that conflicted with
            captured requirements. The host rejected them as inconclusive.
            Another workflow attempted an out-of-scope request, which the
            controller blocked. These are retained failures, not successful
            validations.
          </p>
          <p className="mt-4 leading-relaxed text-ink-700">
            The small, repeatedly inspected development set does not estimate
            reliability on unseen applications. Later evaluation tooling,
            scripted CI, and the trace viewer do not replace this baseline.
          </p>
          <a href={`${repository}/blob/main/docs/final-validation.md`} className={`mt-4 ${linkClass}`}>
            Read the results, failures, and provenance
          </a>
        </div>
      </div>

      <div className="mt-6 rounded-lg border border-paper-line bg-white p-6 sm:p-8">
        <h3 className="font-serif text-2xl font-semibold text-ink-900">Inspect a Recorded Failure and Fix</h3>
        <div className="mt-4 grid gap-6 lg:grid-cols-2">
          <div className="space-y-4 leading-relaxed text-ink-700">
            <p>
              The local trace viewer compares three selected historical cases
              across v0.2 and v0.3: a persistence bug, a fixed application, and
              an input refusal. It puts model proposals, browser evidence,
              safeguarded final reports, and independent checks side by side.
            </p>
            <p>
              In the fixed-app example, v0.2 proposed a false positive despite
              evidence that the change persisted. A guard rejected it. v0.3
              checked model-extracted facts and mapped the result in code.
              The improvement came from a changed system contract, not proof
              that the model learned better verdict reasoning.
            </p>
          </div>
          <div className="space-y-4 leading-relaxed text-ink-700">
            <p>
              These traces show the older model-planned, bounded workflow,
              not the v0.4 action-by-action loop above. They contain recorded
              text and screenshot hashes, with no original screenshot pixels.
              They are selected development examples, not a new benchmark.
            </p>
            <p>
              The viewer&rsquo;s source is public on GitHub and runs locally
              without a model, API key, or backend. The interactive viewer is
              not hosted online.
            </p>
            <a href={`${repository}/blob/main/trace-viewer/README.md`} className={linkClass}>
              Get the viewer and local opening instructions
            </a>
          </div>
        </div>
      </div>
    </Section>
  );
}
