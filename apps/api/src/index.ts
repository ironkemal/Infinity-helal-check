import { analyze, ENGINE_VERSION } from "@helal/engine";
import { ruleSet } from "@helal/rules";
import { createApp } from "./app";
import { createRepos } from "./repos";

const app = createApp({
  makeRepos: (env) => createRepos(env.DB),
  analyze: (input, settings) => analyze(input, ruleSet, settings),
  rulesVersion: ruleSet.version,
  engineVersion: ENGINE_VERSION,
});

export default app;
