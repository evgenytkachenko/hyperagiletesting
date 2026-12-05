import type {Metadata} from "next";
import {ToolPreview} from "../preview";
export const metadata:Metadata={title:"Hyper-Agile Rollout Lab",robots:{index:false,follow:false}};
export default function RolloutLabPage(){return <ToolPreview tool="rollout"/>}
