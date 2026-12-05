import type {Metadata} from "next";
import {ToolPreview} from "../preview";
export const metadata:Metadata={title:"Trust Engineering Workbench",robots:{index:false,follow:false}};
export default function WorkbenchPage(){return <ToolPreview tool="workbench"/>}
