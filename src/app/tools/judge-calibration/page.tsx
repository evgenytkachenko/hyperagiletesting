import type {Metadata} from "next";
import {ToolPreview} from "../preview";
export const metadata:Metadata={title:"Judge Calibration Lab",robots:{index:false,follow:false}};
export default function Page(){return <ToolPreview tool="judge"/>}
