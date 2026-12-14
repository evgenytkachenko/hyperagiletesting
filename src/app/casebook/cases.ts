export type CaseId = "activation" | "refresh" | "backlog";

export type Case = {
  id: CaseId;
  number: string;
  topic: string;
  headline: string;
  org: string;
  date: string;
  report: string;
  followUp: string;
  reading: string;
  evidence: string[];
  question: string;
  rule: string;
  test: string;
  owner: string;
  challenge: string;
  takeaway: string;
};

export const cases: Case[] = [
  {
    id: "activation",
    number: "01",
    topic: "Canary coverage",
    headline: "A policy triggered code shipped two weeks earlier.",
    org: "Google Cloud",
    date: "12 June 2025",
    report: "https://status.cloud.google.com/incidents/ow5i3PPK96RduMcb1SsW",
    followUp: "https://sre.google/workbook/canarying-releases/",
    reading: "Google SRE on representative canaries",
    evidence: [
      "On May 29, Google began rolling out new quota checks region by region. The release never exercised one path. That path needed a particular policy change.",
      "On June 12, a policy with blank fields spread across regions in seconds. It reached the dormant code. Service Control processes repeatedly crashed, and customers saw API errors.",
    ],
    question: "What if we doubled the pilot traffic and still never exercised the changed path?",
    rule: "Before expanding the pilot, require at least 10 requests through the blank-field path under the new policy, with zero errors.",
    test: "Send a blank field, an omitted field and a valid value to the same build. Record the active policy ID and which branch handled each request. Repeat the blank-field case to meet the coverage floor, then check the response against the intended behavior.",
    owner: "Ask the service owner to bring the activation timestamp. Ask QE to bring a trace from the changed branch. Match the build, policy and pilot cohort before expanding.",
    challenge: "Ten identical requests can exercise one path ten times and miss every other edge case. Which input would you vary next?",
    takeaway: "A coverage floor tells us the branch ran. It cannot establish that the answer was correct.",
  },
  {
    id: "refresh",
    number: "02",
    topic: "Configuration limits",
    headline: "A healthy refresh can hide a failure.",
    org: "Cloudflare",
    date: "18 November 2025",
    report: "https://blog.cloudflare.com/18-november-2025-outage/",
    followUp: "https://blog.cloudflare.com/code-orange-fail-small-complete/",
    reading: "Cloudflare’s 2026 follow-up",
    evidence: [
      "A change in database permissions introduced duplicate entries in a generated feature file. The file exceeded a reader’s 200-feature limit. Requests began failing across the network.",
      "The generator ran every five minutes during a gradual database update. Depending on which part of the cluster answered, it could publish a good file or a bad one. An apparently healthy interval could end at the next refresh.",
    ],
    question: "If you only checked the last version, which failure would disappear?",
    rule: "Use a reader limited to 64 entries. Apply v1 at 64, reject v2 at 65 while keeping v1 active, then apply v3 at 64. No restarts are allowed.",
    test: "Run all three refreshes against the same reader. After each one, query the active version and record the change in its restart counter. Also send a request that distinguishes the old settings from the new ones.",
    owner: "Have the producer team capture the generated file and the consumer team record the active version after every reload. Agree on which side stops publication if their limits differ.",
    challenge: "The reader reports the correct version. What request would prove it is actually serving the corresponding behavior?",
    takeaway: "A final health check can miss an interruption between two valid versions. Preserve the intermediate observation.",
  },
  {
    id: "backlog",
    number: "03",
    topic: "Recovery and delivery",
    headline: "The network was back in 43 seconds.",
    org: "GitHub",
    date: "21 October 2018",
    report: "https://github.blog/news-insights/company-news/oct21-post-incident-analysis/",
    followUp: "https://aws.amazon.com/builders-library/avoiding-insurmountable-queue-backlogs/",
    reading: "Amazon on queue backlogs",
    evidence: [
      "A brief loss of connectivity triggered a database failover. GitHub paused webhook delivery and Pages builds to protect data integrity. Degraded service lasted 24 hours and 11 minutes.",
      "More than five million webhook events accumulated. When processing resumed, roughly 200,000 payloads had already exceeded an internal time limit and were dropped. GitHub paused processing and extended that limit.",
    ],
    question: "A new job arrived on time. What happened to the oldest job that was already waiting?",
    rule: "At resumption, three jobs are waiting. Each original ID needs a receiver receipt within 60 seconds, including the 60th second. An expiry fails the check.",
    test: "Pause the consumer in a test environment. Queue jobs at different times so one approaches expiry. Record the IDs still waiting at restart. Compare that list with receiver receipts and terminal outcomes while new traffic continues.",
    owner: "Ask operations for the waiting IDs and the integration owner for receiver timestamps. Put any unmatched jobs on a reconciliation list before declaring delivery recovered.",
    challenge: "If a partner cannot supply receipts, what can you honestly report about delivery? What would make a replay safe?",
    takeaway: "Queue depth can fall when work expires. A sender’s empty queue cannot establish what a receiver got.",
  },
];
