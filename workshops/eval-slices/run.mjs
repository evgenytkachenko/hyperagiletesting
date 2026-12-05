import { readFileSync } from "node:fs";
import { score } from "./score.mjs";
console.log(JSON.stringify(score(JSON.parse(readFileSync(new URL("./cases.json", import.meta.url), "utf8"))), null, 2));
