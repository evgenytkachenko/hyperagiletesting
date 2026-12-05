import s from "./preview.module.css";
const tools={
  toolkit:{name:"Trust Toolkit",path:"/tools",description:"Compute reliability bounds, group repeated trials by task, calibrate a judge, and examine release evidence with six browser-only utilities."},
  workbench:{name:"Trust Engineering Workbench",path:"/tools/workbench",description:"Run fictional calendar scenarios, inspect recorded tool actions and state, and test whether your eval catches known defects. Save evidence locally and reopen it to recompute the result."},
  scenario:{name:"Scenario Studio",path:"/tools/scenario-studio",description:"Author a scheduling case and challenge your own checks with deliberately incorrect slots and valid alternatives."},
} as const;
export function ToolPreview({tool}:{tool:keyof typeof tools}){
  const item=tools[tool];
  const asset=`/tools-assets/${tool}.html`;
  return <section className={s.page}>
    <span className={s.mark}>Engineering tools · Review preview</span>
    <h1>{item.name}</h1>
    <p className={s.description}>{item.description} No model, account, or calendar connection is used. The examples are synthetic.</p>
    <nav aria-label="Trust tools" className={s.links}>
      <a href={asset} target="_blank" rel="noreferrer">Open full workspace</a>
      {Object.entries(tools).filter(([key])=>key!==tool).map(([key,other])=><a key={key} href={other.path}>{other.name}</a>)}
      <a href={tool==="toolkit"?"/labs/trust-calendar#L13":tool==="scenario"?"/labs/trust-calendar#L03":"/labs/trust-calendar#L08"}>Practice the related lesson</a>
    </nav>
    <iframe className={s.frame} title={item.name+" interactive workspace"} sandbox="allow-scripts allow-downloads" src={asset}/>
  </section>;
}
