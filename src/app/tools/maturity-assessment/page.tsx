import type {Metadata} from "next";
import {JsonLd} from "@/components/JsonLd";
import {breadcrumbJsonLd} from "@/lib/jsonld";
import Assessment from "./assessment-ui.jsx";

export const metadata: Metadata = {
  title: "Quality Engineering Maturity Assessment",
  description: "Assess the four Hyper-Agile quality engineering pillars and build an evidence-linked 30/60/90-day action plan.",
  alternates: {canonical: "/tools/maturity-assessment"},
};

export default function Page() {
  return <>
    <JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Trust Tools",path:"/tools"},{name:"Maturity Assessment",path:"/tools/maturity-assessment"}])}/>
    <Assessment/>
  </>;
}
