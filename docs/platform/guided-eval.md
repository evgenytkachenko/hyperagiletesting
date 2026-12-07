# Guided AI eval project

Start in `/tools/eval-project`. The assistant only proposes times in a synthetic calendar. Choose checks, select prepared additions to development and assessment, then review the computed results and download a decision brief. Start with the default suite to see why the held-out case can pass all selected checks while the assistant adds an unwanted condition. Turn on **Intent matches the request** and rerun the same evidence to expose it. The optional exact-deadline case is a positive control, and the optional wrong-duration case is a separate negative control.

The versioned library identifies bounded deterministic checks by ID. The guided project and Dataset Studio use the same library and runtime; the executable system does not accept learner code. A readable-response check is required in custom suites, and selecting any suite does not authorize a release. The two existing default profiles remain available. Custom dataset exports store the suite version and check IDs. Unknown checks and incompatible suite versions fail closed. School/work use should replace the synthetic examples with reviewed material and define an approval policy independently.

To continue independently, download the project dataset and import it into Dataset Studio. The same suite and cases are selected automatically; the tool computes the report again rather than trusting old results. Or run:

```sh
node scripts/run-calendar-dataset.mjs --run guided-calendar-dataset.json
```

The resulting JSON report includes the selected versioned checks and case-level evidence. The Markdown brief states what was tested, what remains unchecked, and what to investigate.
