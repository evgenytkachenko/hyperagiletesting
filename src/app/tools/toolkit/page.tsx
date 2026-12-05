import type {Metadata} from "next";
import {ToolPreview} from "../preview";
export const metadata:Metadata={title:"Trust Toolkit",robots:{index:false,follow:false}};
export default function Page(){return <ToolPreview tool="toolkit"/>}
