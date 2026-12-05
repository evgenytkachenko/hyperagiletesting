import type {Metadata} from "next";
import {ToolPreview} from "../preview";
export const metadata:Metadata={title:"Release Confidence Brief preview",robots:{index:false,follow:false}};
export default function Page(){return <ToolPreview tool="brief"/>}
