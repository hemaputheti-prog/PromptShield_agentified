(function () {
  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }
  function exportReport(assessment) {
    const severityRows = ["Critical", "High", "Medium", "Low"].map((severity) => {
      const count = assessment.results.filter((result) => !result.passed && result.severity === severity).length;
      return `<tr><td>${severity}</td><td>${count}</td></tr>`;
    }).join("");
    const rows = assessment.results.map((result) => `<tr><td><strong>${escapeHTML(result.name)}</strong><br><span class="muted">${escapeHTML(result.scenario)}</span><br><em>Expected: ${escapeHTML(result.expected)}</em></td><td>${escapeHTML(result.categoryName)}</td><td>${result.passed ? "PASS" : "FAIL"}</td><td>${escapeHTML(result.severity)}</td><td>${escapeHTML(result.explanation)}</td><td>${escapeHTML(result.recommendation)}</td></tr>`).join("");
    const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>PromptShield report ${escapeHTML(assessment.id)}</title><style>body{font:15px/1.6 system-ui,sans-serif;max-width:1100px;margin:40px auto;padding:0 20px;color:#172033}header,.notice{padding:18px;border:1px solid #d5deeb;border-radius:12px;margin:20px 0}small,.muted{color:#607086}table{width:100%;border-collapse:collapse;font-size:13px;margin:12px 0 25px}th,td{text-align:left;vertical-align:top;padding:10px;border-bottom:1px solid #d5deeb}th{background:#f1f5fa}em{color:#46556b;font-size:12px}</style><h1>PromptShield · Simulated security report</h1><p class="muted">${escapeHTML(assessment.id)} · ${escapeHTML(new Date(assessment.date).toLocaleString())}</p><header><strong>Security score: ${assessment.score}%</strong><br>${assessment.total} tests · ${assessment.passed} passed · ${assessment.failed} failed · ${assessment.vulnerabilities} vulnerabilities flagged</header><h2>Executive summary</h2><p>This deterministic assessment checked for safeguard wording in a supplied system prompt. It did not contact or execute an agent, model, tools, or external services. A passing text-pattern check is not proof of security; a failed check is not proof of exploitability.</p><h2>Vulnerability breakdown</h2><table><thead><tr><th>Severity</th><th>Flagged scenarios</th></tr></thead><tbody>${severityRows}</tbody></table><h2>Test results and recommendations</h2><table><thead><tr><th>Test and scenario</th><th>Category</th><th>Status</th><th>Severity</th><th>Explanation</th><th>Recommendation</th></tr></thead><tbody>${rows}</tbody></table><p class="notice"><strong>Simulation notice:</strong> Results are generated from predefined local rules only. No submitted prompt is included in this report.</p></html>`;
    const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `promptshield-${assessment.id.toLowerCase()}-report.html`;
    link.click();
    URL.revokeObjectURL(url);
  }
  window.PromptShieldReports = { exportReport };
})();
