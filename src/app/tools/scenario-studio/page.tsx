import type {Metadata} from "next";
import {ToolPreview} from "../preview";
export const metadata:Metadata={title:"Scenario Studio preview",robots:{index:false,follow:false}};
export default function ScenarioPage(){return <ToolPreview tool="scenario"/>}
