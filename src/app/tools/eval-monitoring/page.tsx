import { buildMetadata } from "@/lib/metadata";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import MonitoringLab from "./monitoring.jsx";

const path="/tools/eval-monitoring";
export const metadata=buildMetadata({title:"Eval Monitoring Lab",description:"Replay a synthetic AI inbox and tell delayed reviews, a changing traffic mix, and a drop within a group apart.",path});
export default function Page(){
  return <><JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Trust Engineering Tools",path:"/tools"},{name:"Eval Monitoring Lab",path}])}/><MonitoringLab/></>;
}
