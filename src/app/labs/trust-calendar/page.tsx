import {JsonLd} from "@/components/JsonLd";
import {breadcrumbJsonLd} from "@/lib/jsonld";
import type {Metadata} from "next";
import Workspace from "@/labs/Workspace.jsx";

export const metadata:Metadata={
  title:"Trust Calendar Workbench",
  description:"Use prepared AI outputs, real deterministic scheduling, and executable checks to practice AI trust engineering.",
  alternates:{canonical:"/labs/trust-calendar"},
};
export default function TrustCalendar(){return <><JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Labs",path:"/labs"},{name:"Trust Calendar",path:"/labs/trust-calendar"}])}/><Workspace/></>;}
