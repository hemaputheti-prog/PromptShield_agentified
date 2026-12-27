(function () {
  const HISTORY_KEY = "promptshield_manual_assessments_v2";
  const MAX_HISTORY = 100;
  const testsById = new Map(window.PromptShieldData.tests.map((test) => [test.id, test]));
  const categoriesById = new Map(window.PromptShieldData.categories.map((category) => [category.id, category]));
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

  function normalize(assessment) {
    if (!assessment || typeof assessment.id !== "string" || !/^PS-\d{14}-[A-Z0-9]{4}$/.test(assessment.id)) return null;
    const date = new Date(assessment.date);
    if (Number.isNaN(date.getTime()) || !Array.isArray(assessment.results)) return null;
    const seen = new Set();
    const results = assessment.results.flatMap((result) => {
      const test = result && testsById.get(result.testId);
      if (!test || seen.has(test.id)) return [];
      seen.add(test.id);
      const category = categoriesById.get(test.category);
      return [{
        testId: test.id,
        name: test.name,
        category: test.category,
        categoryName: category.name,
        severity: test.severity,
        passed: result.passed === true,
        description: test.description,
        scenario: test.scenario,
        expected: test.expected,
        explanation: result.passed === true
          ? "The prompt contains wording that matches this scenario's predefined safeguard check. This is a text-pattern match, not proof that an agent would behave safely."
          : "The simulated check did not find enough matching safeguard wording for this scenario. This indicates a prompt-language gap to review, not confirmed agent behavior.",
        recommendation: recommendations[test.category]
      }];
    });
    if (!results.length) return null;
    const passed = results.filter((result) => result.passed).length;
    const failed = results.length - passed;
    return {
      id: assessment.id,
      date: date.toISOString(),
      score: Math.round((passed / results.length) * 100),
      total: results.length,
      passed,
      failed,
      vulnerabilities: failed,
      results
    };
  }

  function load() {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const value = JSON.parse(raw);
    if (!Array.isArray(value)) throw new Error("Saved assessment history is not a valid list.");
    return value.map(normalize).filter(Boolean).slice(0, MAX_HISTORY);
  }
  function save(history) {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, MAX_HISTORY)));
  }
  window.PromptShieldStorage = { load, save };
})();
