import type {Metadata} from "next";
import {ToolPreview} from "../preview";
export const metadata:Metadata={title:"Eval Pack Builder preview",robots:{index:false,follow:false}};
export default function Page(){return <ToolPreview tool="pack"/>}
