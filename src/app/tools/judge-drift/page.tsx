import {JsonLd} from "@/components/JsonLd";
import {breadcrumbJsonLd} from "@/lib/jsonld";
import {buildMetadata} from "@/lib/metadata";
import {JudgeDrift} from "./lab";

const path = "/tools/judge-drift";
export const metadata = buildMetadata({
  title:"Judge Drift Lab: Did the assistant improve or did the grader change?",
  description:"Compare two AI judges on identical replies. Uncover critical false approvals, then bring your own paired results and export a review brief.",
  path,
});

export default function Page() {
  return <>
    <JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Trust Engineering Tools",path:"/tools"},{name:"Judge Drift Lab",path}])}/>
    <JudgeDrift/>
  </>;
}
