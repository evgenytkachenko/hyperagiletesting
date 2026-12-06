import { buildMetadata } from "@/lib/metadata";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import ThresholdLab from "./threshold-lab.jsx";

const path = "/tools/threshold-lab";
export const metadata = buildMetadata({title:"Email Review Threshold Lab", description:"Compare precision, recall, and reviewer capacity with the same ten example emails.", path});

export default function Page() {
  return <><JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Trust Engineering Tools",path:"/tools"},{name:"Email Review Threshold Lab",path}])}/><ThresholdLab/></>;
}
