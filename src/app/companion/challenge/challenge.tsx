"use client";

import { useEffect, useRef, useState } from "react";
import { buildRounds, choices } from "./policy.mjs";

type Round = ReturnType<typeof buildRounds>[number];

const lessons = [
  "Keep exposure at 5%. Zero failures in 31 requests is encouraging, but the Android cohort is below the minimum. Keep watching and collect more evidence before widening.",
  "Keep exposure at 5% under this policy and escalate to the on-call engineer now. All 31 observed Android requests failed. That is an urgent signal, even though it does not meet this policy’s sample rule for a rate-based rollback. Check the telemetry and verify the checkout workflow independently. Do not keep waiting silently for more traffic.",
  "Recommend rollback and notify the checkout release lead. The failed independent checkout check is a required stop condition in this policy, even when the Android sample is small. A person authorized to act owns the decision. The check does not tell you why checkout failed.",
];

function pickLabel(code: string) {
  return choices.find((choice) => choice.code === code)?.label ?? code;
}

export function DecisionChallenge({ rounds }: { rounds: Round[] }) {
  const [roundIndex, setRoundIndex] = useState(0);
  const [choice, setChoice] = useState("");
  const [revealed, setRevealed] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const answer = useRef<HTMLHeadingElement>(null);
  const moveFocus = useRef(false);

  useEffect(() => {
    if (!moveFocus.current) return;
    (revealed ? answer : heading).current?.focus();
    moveFocus.current = false;
  }, [roundIndex, revealed]);

  const round = rounds[roundIndex];
  const last = roundIndex === rounds.length - 1;
  const resetRound = (index: number) => {
    moveFocus.current = true;
    setRoundIndex(index);
    setChoice("");
    setRevealed(false);
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <section aria-labelledby="round-title" className="min-w-0 rounded-xl border border-paper-line bg-white p-5 sm:p-8">
        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-ink-700">
          Decision {roundIndex + 1} of {rounds.length} · {round.exposure}% exposure
        </p>
        <h2 ref={heading} tabIndex={-1} id="round-title" className="font-serif text-2xl font-semibold sm:text-3xl">
          {round.title}
        </h2>
        <dl className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-paper-line bg-paper p-4">
            <dt className="text-sm text-ink-700">Android on the candidate</dt>
            <dd className="mt-1 font-serif text-2xl font-semibold">{round.androidErrors} failures in {round.androidRequests} requests</dd>
          </div>
          <div className="rounded-lg border border-paper-line bg-paper p-4">
            <dt className="text-sm text-ink-700">Required checkout check</dt>
            <dd className="mt-1 font-serif text-2xl font-semibold">{round.contractPasses ? "Pass" : "Fail"}</dd>
          </div>
        </dl>
        <p className="mt-4 text-sm leading-relaxed text-ink-700">
          Android in the reference group: {round.controlErrors} in {round.controlRequests} failed. Web: {round.webErrors} in
          {round.webRequests} failed on the candidate and {round.webControlErrors} in {round.webControlRequests} on the
          reference group. The rollback-readiness check passed.
        </p>
        {!revealed ? (
          <form className="mt-6" onSubmit={(event) => {
            event.preventDefault();
            if (!choice) return;
            moveFocus.current = true;
            setRevealed(true);
          }}>
            <fieldset>
              <legend className="font-semibold">What’s your call?</legend>
              <div className="mt-3 grid gap-2">
                {choices.map((option) => (
                  <label key={option.code} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-paper-line px-3 py-2 text-ink-900 has-checked:border-gold-700 has-checked:bg-paper-dim">
                    <input name="rollout-choice" type="radio" value={option.code} checked={choice === option.code} onChange={() => setChoice(option.code)} required className="size-4 accent-charcoal-950" />
                    {option.label}
                  </label>
                ))}
              </div>
            </fieldset>
            <button type="submit" disabled={!choice} className="mt-4 min-h-11 rounded-md bg-charcoal-950 px-4 py-2 font-semibold text-paper disabled:bg-paper-dim disabled:text-ink-700">
              Commit my decision
            </button>
          </form>
        ) : (
          <div className="mt-6 border-t border-paper-line pt-5">
            <h3 ref={answer} tabIndex={-1} className="font-serif text-xl font-semibold">
              Policy call: {pickLabel(round.verdict)}
            </h3>
            <p className="mt-1 text-sm font-semibold text-ink-700">
              {choice === round.verdict ? "Your call matches the practice policy." : `Your call: ${pickLabel(choice)}.`}
            </p>
            <p className="mt-3 leading-relaxed text-ink-700">{lessons[roundIndex]}</p>
            <button type="button" onClick={() => resetRound(last ? 0 : roundIndex + 1)} className="mt-5 min-h-11 rounded-md bg-charcoal-950 px-4 py-2 font-semibold text-paper">
              {last ? "Replay challenge" : "See the next decision"}
            </button>
          </div>
        )}
      </section>

      <aside aria-labelledby="policy-heading" className="rounded-xl border border-paper-line bg-paper-dim p-5 sm:p-6">
        <h2 id="policy-heading" className="font-serif text-xl font-semibold">Practice policy</h2>
        <ul className="mt-3 list-disc space-y-3 pl-5 text-sm leading-relaxed text-ink-700">
          <li>Widen only after the evidence and required checks clear. This policy needs at least {round.minimum} candidate requests in each cohort to assess error rates.</li>
          <li>Missing evidence can mean hold. A failed independently required check calls for a rollback recommendation.</li>
        </ul>
        <p className="mt-5 border-t border-paper-line pt-4 text-sm leading-relaxed text-ink-700">
          This is a fictional scenario. Five percent of eligible traffic is on the candidate release. The three decisions vary one checkpoint, not three successive production events.
          The exercise does not send or store your choices, and there is nothing to deploy.
        </p>
      </aside>
    </div>
  );
}
