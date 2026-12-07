import s from "./preview.module.css";
export const tools={
  pack:{name:"Eval Pack Builder",path:"/tools/eval-pack-builder",stage:"Design the checks",description:"Write down what success looks like, then build boundary cases and negative controls you can run outside the browser.",lesson:"L03"},
  judge:{name:"Judge Calibration Lab",path:"/tools/judge-calibration",stage:"Calibrate the grader",description:"See which answers a judge would wrongly approve or reject. Choose a threshold on one set and check it on a separate holdout.",lesson:"L07"},
  regression:{name:"AI Eval Regression Workbench",path:"/tools/eval-regression",stage:"Compare changes",description:"Match baseline and candidate runs by case ID. See what got worse, what improved, and where the evidence cannot be compared.",lesson:"L11"},
  brief:{name:"Release Confidence Brief",path:"/tools/release-confidence",stage:"Review release evidence",description:"Bring Playwright and k6 summaries together. Separate test failures, threshold breaches, and missing evidence before a release decision.",lesson:"L12"},
  rollout:{name:"Hyper-Agile Rollout Lab",path:"/tools/rollout-lab",stage:"Rehearse a rollout",description:"Make the call at 5%, 25%, and 100% exposure. See how a healthy average can hide a customer-group regression, then export your decision.",lesson:"L12"},
  toolkit:{name:"Trust Toolkit",path:"/tools/toolkit",stage:"Calculate",description:"Analyze repeated trials, calibrated judges, and release evidence with six metrics utilities.",lesson:"L13"},
  workbench:{name:"Trust Engineering Workbench",path:"/tools/workbench",stage:"Inspect traces",description:"Replay synthetic calendar tool actions and test whether the eval catches known defects.",lesson:"L08"},
  scenario:{name:"Scenario Studio",path:"/tools/scenario-studio",stage:"Challenge assertions",description:"Design a scheduling case and see whether your checks reject deliberately incorrect slots.",lesson:"L03"},
} as const;
export type ToolId=keyof typeof tools;
export function ToolPreview({tool}:{tool:ToolId}){
  const item=tools[tool];
  const asset=`/tools-assets/${tool}.html`;
  return <section className={s.page}>
    <span className={s.mark}>Hyper-Agile Trust Tools · Public beta</span>
    <h1>{item.name}</h1>
    <p className={s.description}>{item.description}</p>
    <nav aria-label="Workspace links" className={s.links}>
      <a href="/tools">All trust tools</a>
      <a href={asset} target="_blank" rel="noreferrer">Open full workspace (new tab)</a>
      <a href={asset} download>Download offline HTML</a>
      {tool==="judge"&&<a href="/tools/judge-drift">Compare two judge versions on fixed replies</a>}
      {tool==="pack"&&<a href={tools.regression.path}>Compare exported runs</a>}
      {tool==="regression"&&<a href={tools.pack.path}>Build a labeled eval pack</a>}
      <a href={`/labs/trust-calendar#${item.lesson}`}>Practice in Trust Calendar</a>
    </nav>
    <p className={s.privacy}>Analysis stays in your browser. Start with the synthetic demo or use sanitized files. Exported reports may contain imported evidence.</p>
    <iframe className={s.frame} title={item.name+" interactive workspace"} sandbox="allow-scripts allow-downloads" src={asset}/>
  </section>;
}
