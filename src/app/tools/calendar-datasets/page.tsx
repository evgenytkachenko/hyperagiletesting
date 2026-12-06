import { buildMetadata } from "@/lib/metadata";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import DatasetStudio from "./studio.jsx";

const path = "/tools/calendar-datasets";
export const metadata = buildMetadata({title:"Calendar Eval Dataset Studio", description:"Author and review Trust Calendar cases, catch assessment leakage, and replay identical checks in your browser or Node.js.", path});
export default function Page() {
  return <><JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Trust Engineering Tools",path:"/tools"},{name:"Calendar Eval Dataset Studio",path}])}/><DatasetStudio/></>;
}
