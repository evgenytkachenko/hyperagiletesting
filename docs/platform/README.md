# Hyper-Agile Engineering platform

The site and book companion remain on the existing Next.js static export. Start at `/tools`. The Engineering Lab links to the release workspace, Trust Calendar, the QE simulator, and the maturity assessment. Each work surface computes locally. The demos use synthetic facts or explicitly identified recorded outputs; none invoke a model or reach a real calendar or release system.

## Development and preview

```sh
npm ci
npm run test:tools
npm run test:labs
npm run test:companion
npm run build
npm run check:seo
PORT=8794 npm run preview:static
```

Open `http://127.0.0.1:8794/labs/trust-calendar#L01`, add the practice meeting, open the proposed times and trace, and run checks. Expand **Save or share** and choose **Download reproducible replay**. Import the file back into the browser, or replay it with the same engine in Node:

```sh
npm run replay:calendar -- --help
npm run replay:calendar -- after-45
npm run replay:calendar -- --from docs/platform/calendar-example-replay.json
```

## Replay contract and fixtures

The runner and browser import `src/labs/calendar-replay.mjs`. It uses the same `content.mjs` fixtures and pure `engine.mjs` functions as the workshop itself. The report carries the versioned scenario, synthetic provenance, virtual clock, declared independent expectations, supplied artifact, applied constraints, suggested slots, separate checks and learner notes. The policy result describes this synthetic case only; it is not a production approval.

Import accepts a known case and bounded text notes. It does not treat the saved evidence, status, rubric, or fingerprint as authority. It recomputes the substantive results. The stable fingerprint helps compare equivalent replays; it is not a cryptographic signature. Change the fixture version when changing existing canonical examples, and keep export time out of the reproducible payload.

When authoring checks, start with a correct control and a discriminating defect. For the calendar, verify date, duration, availability, boundaries and a nonempty proposal list independently of the transformed model output. Keep `after_last`, the deadline, and the final time list visible as distinct evidence. For more examples see [Labs fixture authoring](../labs/authoring.md) and `npm run validate:scenario`.

[Recording map](recording-map.json) maps competencies to the course’s current video numbering without replacing public Lab exercise IDs.
