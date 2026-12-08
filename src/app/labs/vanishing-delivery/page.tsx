import {Container} from "@/components/Container";
import {JsonLd} from "@/components/JsonLd";
import {breadcrumbJsonLd} from "@/lib/jsonld";
import {buildMetadata} from "@/lib/metadata";
import DispatchLab from "./dispatch-lab";
import styles from "./dispatch.module.css";

const path="/labs/vanishing-delivery";
const title="The Vanishing Delivery";
export const metadata=buildMetadata({title,path,description:"Operate a fictional dispatch app, replay an offline sync failure, and write a regression check that runs on two builds."});

export default function Page(){
  return <>
    <JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Labs",path:"/labs"},{name:title,path}])}/>
    <header className={styles.hero}>
      <Container className="py-9 sm:py-12">
        <a href="/labs" className={styles.back}>← Hyper-Agile Labs</a>
        <p className={styles.eyebrow}>Failure Lab / Field systems</p>
        <h1>{title}</h1>
        <p className={styles.intro}>A driver says the parcel was delivered. Dispatch says it’s still on the road. Operate both views, find where they disagree, and make the bug reproducible.</p>
        <p className={styles.meta}>Browser sandbox · No account · No live systems</p>
      </Container>
    </header>
    <Container className="py-7 sm:py-9"><DispatchLab/></Container>
  </>;
}
