import { buildMetadata } from "@/lib/metadata";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import GuidedEval from "./guided-eval.jsx";

const path="/tools/eval-project";
export const metadata=buildMetadata({title:"Guided AI Eval Project",description:"Choose checks, build an assessment set and make an evidence-based decision for a synthetic calendar assistant.",path});
export default function Page(){
  return <><JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Trust Engineering Tools",path:"/tools"},{name:"Guided AI Eval Project",path}])}/><GuidedEval/></>;
}
