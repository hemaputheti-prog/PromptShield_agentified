import { App } from "./src/main.js";

class SiteActions {
  static registerActions(actions) {
    actions.register({
      name: "get_security_state",
      description: "Read whether a prompt is present, which predefined scenarios are selected, and the latest saved simulated assessment summary and recommendations. It never returns prompt text or tool definitions. Call before answering about test results or selected coverage. Changes nothing.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false
      },
      execute: SiteActions.getSecurityState
    });
    actions.register({
      name: "run_simulated_assessment",
      description: "Run PromptShield's existing deterministic text-pattern checks on the prompt and scenarios already selected in the page, then show and save the report locally. Call only when the visitor asks to run an assessment. Returns test outcomes and recommendations but never the prompt or tool descriptions. It does not contact or test a live agent.",
      effect: "write",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false
      },
      execute: SiteActions.runAssessment
    });
  }

  static getSecurityState() {
    return App.page.getState();
  }

  static runAssessment() {
    return App.page.runAssessment();
  }
}

export const registerActions = SiteActions.registerActions;
