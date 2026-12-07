import {JsonLd} from "@/components/JsonLd";
import {breadcrumbJsonLd} from "@/lib/jsonld";
import {buildMetadata} from "@/lib/metadata";
import {IncidentRoom} from "./room";

const path = "/tools/incident-room";
export const metadata = buildMetadata({
  title: "Incident Room: an interactive reliability tabletop",
  description: "Investigate a software or AI incident, choose a response, and take home a decision brief. Two hands-on scenarios from Hyper-Agile Testing.",
  path,
});

export default function IncidentRoomPage() {
  return <>
    <JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Trust Engineering Tools",path:"/tools"},{name:"Incident Room",path}])} />
    <IncidentRoom />
  </>;
}
