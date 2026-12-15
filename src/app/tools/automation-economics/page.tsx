import {Container} from "@/components/Container";
import {buildMetadata} from "@/lib/metadata";
import {JsonLd} from "@/components/JsonLd";
import {breadcrumbJsonLd} from "@/lib/jsonld";
import Economics from "./economics-ui";
const path="/tools/automation-economics";
export const metadata=buildMetadata({title:"Test Automation ROI Planner",description:"Estimate test automation effort, payback and year-one value while distinguishing human time from machine runtime and accounting for maintenance.",path});
export default function Page(){return <Container className="py-12"><JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Tools",path:"/tools"},{name:"Test Automation ROI Planner",path}])}/><h1 className="font-serif text-4xl font-semibold">Test Automation ROI Planner</h1><Economics/><p className="mt-6"><a href="/tools/automation-strategy" className="underline">Plan the test portfolio first</a> · <a className="underline" href="/tools">All tools</a></p></Container>}
