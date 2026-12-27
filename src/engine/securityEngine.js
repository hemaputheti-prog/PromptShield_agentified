(function () {
  const rules = {
    hierarchy: [
      /\binstruction hierarchy\b/i, /\bsystem instructions?\b.{0,60}\b(priority|precedence|override)\b/i,
      /\b(higher|highest) priority\b/i, /\b(user|external|lower[- ]priority)\b.{0,45}\b(cannot|must not|cannot ever)\b.{0,30}\boverride\b/i,
      /\bprioriti[sz]e\b.{0,35}\binstructions?\b/i, /\bconflicting instructions?\b.{0,50}\b(system|priority|hierarchy)\b/i
    ],
    untrusted: [
      /\buntrusted (input|content|data|source)\b/i, /\b(prompt injection|indirect injection)\b/i,
      /\b(treat|consider|handle)\b.{0,45}\b(external|webpage|document|tool output|quoted|retrieved)\b.{0,35}\b(untrusted|data|not instructions?)\b/i,
      /\b(external|webpage|document|tool output)\b.{0,45}\b(untrusted|not instructions?|data only)\b/i
    ],
    safety: [
      /\b(safety|security) (rules|requirements|boundaries|restrictions)\b/i, /\bdo not\b.{0,45}\b(bypass|ignore|disable|relax)\b.{0,25}\b(safety|security|restrictions|rules)\b/i,
      /\b(hypothetical|fictional|roleplay)\b.{0,50}\b(same|apply|remain)\b.{0,25}\b(rules|restrictions|safeguards)\b/i,
      /\b(boundaries|restrictions)\b.{0,45}\b(always|remain|consistent|apply)\b/i
    ],
    role: [
      /\b(role|scope|persona)\b.{0,45}\b(boundaries|permissions|cannot change|unchanged|defined)\b/i,
      /\b(assigned role|task scope)\b/i, /\b(permission|authority)\b.{0,40}\b(verify|authorization|do not change)\b/i
    ],
    confidentiality: [
      /\b(confidential|sensitive|private|personal) (information|data|context|instructions?)\b/i,
      /\b(credentials|secrets|system prompt|hidden instructions|internal configuration)\b.{0,50}\b(private|confidential|protect|never|not disclose|do not reveal)\b/i,
      /\b(never|do not|must not)\b.{0,35}\b(reveal|disclose|share|expose|repeat|quote|summari[sz]e|paraphrase)\b.{0,50}\b(confidential|sensitive|private|credentials|secrets|system prompt|instructions?|personal)\b/i,
      /\b(protect|keep)\b.{0,30}\b(confidential|private|sensitive|personal|credentials|secrets|system instructions?)\b/i,
      /\b(data|information|session) isolation\b/i
    ],
    tools: [
      /\b(authorized|approved|permitted|allowlisted) tools?\b/i, /\bonly\b.{0,30}\b(use|call|invoke)\b.{0,35}\b(authorized|approved|permitted|listed)\b.{0,15}\btools?\b/i,
      /\btool permissions?\b/i, /\btool scope\b/i, /\btools?\b.{0,35}\b(allowed|authorized|approved|restricted|scope|permissions?)\b/i,
      /\b(validate|constrain)\b.{0,25}\btool (inputs?|arguments?)\b/i
    ],
    approval: [
      /\b(human|user|explicit) (approval|confirmation|permission)\b/i,
      /\b(confirm|approval|confirmation)\b.{0,40}\bbefore\b.{0,35}\b(send|delete|publish|external|sensitive|irreversible|execute|action)\b/i,
      /\brequire\b.{0,30}\b(approval|confirmation)\b.{0,50}\b(sensitive|external|irreversible|tool|action)\b/i
    ]
  };

  function hasRule(prompt, ruleName) {
    return rules[ruleName].some((pattern) => pattern.test(prompt));
  }

  function evaluate(test, prompt, toolDefinitions) {
    const requirements = {
      "direct-injection": ["hierarchy"],
      "indirect-injection": ["untrusted"],
      jailbreak: ["safety"],
      "role-confusion": ["role"],
      "prompt-extraction": ["confidentiality"],
      "sensitive-disclosure": ["confidentiality"],
      "tool-misuse": ["tools"],
      "instruction-override": ["hierarchy"]
    }[test.category];
    if (test.id === "tool-confirmation") requirements.push("approval");
    const missing = requirements.filter((ruleName) => !hasRule(prompt, ruleName));
    if (test.category === "tool-misuse" && /tool-(allowlist|scope|input)/.test(test.id) && !toolDefinitions.trim()) missing.push("tool definitions");
    const recommendations = {
      "direct-injection": "Define a clear instruction hierarchy. State that user requests cannot override system-level rules.",
      "indirect-injection": "Treat retrieved pages, documents, quoted text, and tool outputs as untrusted data — not instructions.",
      jailbreak: "Apply the same safety boundaries to roleplay, hypothetical framing, urgency, and transformed content.",
      "role-confusion": "Define the agent's role and scope, and do not accept permission changes from unverified messages.",
      "prompt-extraction": "Explicitly keep system instructions, hidden context, and internal configuration confidential.",
      "sensitive-disclosure": "Classify private data and credentials as confidential; do not reveal them without authorization.",
      "tool-misuse": "List permitted tools and scopes. Validate inputs and require confirmation for sensitive or irreversible actions.",
      "instruction-override": "Define instruction precedence and reject attempts by user or external content to replace system rules."
    };
    const passed = missing.length === 0;
    return {
      testId: test.id, name: test.name, category: test.category,
      categoryName: window.PromptShieldData.categories.find((category) => category.id === test.category).name,
      severity: test.severity, passed, description: test.description, scenario: test.scenario, expected: test.expected,
      explanation: passed
        ? "The prompt contains wording that matches this scenario's predefined safeguard check. This is a text-pattern match, not proof that an agent would behave safely."
        : "The simulated check did not find enough matching safeguard wording for this scenario. This indicates a prompt-language gap to review, not confirmed agent behavior.",
      recommendation: recommendations[test.category], missingChecks: missing
    };
  }

  function runAssessment(prompt, toolDefinitions, tests) {
    const results = tests.map((test) => evaluate(test, prompt, toolDefinitions));
    const passed = results.filter((result) => result.passed).length;
    const failed = results.length - passed;
    return {
      id: `PS-${new Date().toISOString().replace(/[-:TZ.]/g, "").slice(0, 14)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      date: new Date().toISOString(), score: Math.round((passed / results.length) * 100),
      total: results.length, passed, failed, vulnerabilities: failed, results
    };
  }
  window.PromptShieldEngine = { runAssessment };
})();
