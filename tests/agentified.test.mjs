import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { installPromptShieldGlobals, registerSiteActions, runFrontAgentRead } from "./test-environment.mjs";

await installPromptShieldGlobals();
const { registry, scope, invoke } = await registerSiteActions("promptshield");
const manifest = JSON.parse(await readFile(new URL("../agent-manifest.json", import.meta.url), "utf8"));

test("manifest actions are registered as local-only page actions", () => {
  const actions = registry.catalog(scope);
  assert.deepEqual(manifest.actions.agentTools, actions.map(action => action.name));
  assert.ok(actions.every(action => action.availability === "local-only"));
  assert.ok(actions.every(action => !action.description.includes("TODO")));
});

test("front agent can call the state reader through the runtime", async () => {
  const { model, result } = await runFrontAgentRead(registry, "promptshield", "get_security_state");
  assert.ok(model.toolNames(0).includes("website_get_security_state"));
  assert.equal(model.toolResults(1)[0].status, "succeeded");
  assert.match(result.text, /read the current page state/i);
});

test("assessment action reports selected checks without disclosing prompt or tool text", async () => {
  const prompt = "PRIVATE_SYSTEM_PROMPT";
  const toolText = "PRIVATE_TOOL_DEFINITION";
  document.getElementById("systemPrompt").value = prompt;
  document.getElementById("toolDefinitions").value = toolText;

  const initial = await invoke("get_security_state");
  assert.equal(initial.result.promptProvided, true);
  assert.deepEqual(initial.result.selectedTests, []);

  document.getElementById("selectAll").dispatch("click");
  const assessment = await invoke("run_simulated_assessment");
  assert.equal(assessment.status, "succeeded");
  assert.equal(assessment.result.ok, true, JSON.stringify(assessment.result));
  assert.ok(assessment.result.assessment.total > 0);
  assert.doesNotMatch(JSON.stringify(assessment.result), /PRIVATE_SYSTEM_PROMPT|PRIVATE_TOOL_DEFINITION/);
});
