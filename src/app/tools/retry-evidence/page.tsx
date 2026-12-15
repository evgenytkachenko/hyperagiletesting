import {Container} from "@/components/Container";
import {buildMetadata} from "@/lib/metadata";
import {JsonLd} from "@/components/JsonLd";
import {breadcrumbJsonLd} from "@/lib/jsonld";
import RetryEvidence from "./retry-ui";
const path="/tools/retry-evidence";
export const metadata=buildMetadata({title:"Retry Evidence Analyzer",description:"Analyze first-attempt failures and retry recovery without mistaking selective retries for proof of flaky tests.",path});
export default function Page(){return <Container className="py-12"><JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Tools",path:"/tools"},{name:"Retry Evidence Analyzer",path}])}/><h1 className="font-serif text-4xl font-semibold">Retry Evidence Analyzer</h1><RetryEvidence/><p className="mt-6"><a className="underline" href="/skills/flaky-test-investigator">Explore the Flaky Test Investigator skill</a> · <a className="underline" href="/tools">All tools</a></p></Container>}
