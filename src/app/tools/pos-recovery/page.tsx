import {buildMetadata} from "@/lib/metadata";
import {JsonLd} from "@/components/JsonLd";
import {breadcrumbJsonLd} from "@/lib/jsonld";
import RecoveryLab from "./recovery-lab";
const path = "/tools/pos-recovery";
export const metadata=buildMetadata({title:"POS Transaction Recovery Lab",description:"Simulate a store transaction interruption, reconcile durable effects and compare replay with idempotent recovery.",path});
export default function Page(){return <><JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Trust Engineering Tools",path:"/tools"},{name:"POS Transaction Recovery Lab",path}])}/><RecoveryLab/></>}
