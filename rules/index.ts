import additives from "./additives.json";
import ingredients from "./ingredients.json";
import versionFile from "./version.json";
import type { Rule, RuleSet } from "../packages/engine/src/types";

export const ruleSet: RuleSet = {
  version: versionFile.version,
  rules: [...(additives.rules as unknown as Rule[]), ...(ingredients.rules as unknown as Rule[])],
};
