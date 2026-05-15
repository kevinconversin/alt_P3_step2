import fs from "fs";
import inputData from "./inputs/input5.json" with { type: "json" };
import { planifyLab } from "./planner.js";

const result = planifyLab(inputData as unknown as any);
const outFile = "planning_result.json";
fs.writeFileSync(outFile, JSON.stringify(result, null, 2), "utf8");
console.log(`Wrote planning result to ${outFile}`);
