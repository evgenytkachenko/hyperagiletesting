import { buildMetadata } from "@/lib/metadata";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import Workshop from "./workshop.jsx";

const path = "/tools/eval-workshop";
const title = "Team AI Eval Workshop";
export const metadata = buildMetadata({ title, description: "Run a 30-minute team AI evaluation workshop with repeatable calendar evidence, a facilitator guide and an exportable decision brief.", path });

export default function Page() {
  return <><JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Trust Engineering Tools", path: "/tools" }, { name: title, path }])} /><Workshop /></>;
}
