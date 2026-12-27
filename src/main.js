export const App = (function () {
  const $ = (selector) => document.querySelector(selector);
  const data = window.PromptShieldData;
  const selectedTests = new Set();
  let history = [];
  let activeAssessment = null;
  let toastTimer;

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  function formatDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "Unknown date" : date.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
  }

  function showToast(message) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.classList.add("visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 3200);
  }

  function showStorageError(error) {
    const status = $("#runStatus");
    status.className = "run-status error";
    status.textContent = `Local storage error: ${error.message}. Your browser may be blocking storage; the assessment could not be saved.`;
  }

  function renderCategories() {
    $("#categoryGrid").innerHTML = data.categories.map((category, index) => {
      const count = data.tests.filter((test) => test.category === category.id).length;
      return `<article class="category-card">
        <div class="category-card-top"><span class="category-icon">${escapeHTML(category.icon)}</span><span class="severity-tag severity-${category.severity.toLowerCase()}">${escapeHTML(category.severity)} focus</span></div>
        <h3>${escapeHTML(category.name)}</h3><p>${escapeHTML(category.description)}</p>
        <div class="category-example"><small>EXAMPLE GAP</small><span>${escapeHTML(category.example)}</span></div>
        <div class="category-card-bottom"><span>${count} predefined tests</span><button type="button" class="text-button" data-select-category="${escapeHTML(category.id)}">View tests →</button></div>
        <span class="category-watermark">${String(index + 1).padStart(2, "0")}</span>
      </article>`;
    }).join("");
  }

  function renderSelection() {
    $("#testSelection").innerHTML = data.categories.map((category) => {
      const tests = data.tests.filter((test) => test.category === category.id);
      const selectedCount = tests.filter((test) => selectedTests.has(test.id)).length;
      const state = selectedCount === tests.length ? "checked" : "";
      const indeterminate = selectedCount > 0 && selectedCount < tests.length ? "indeterminate" : "";
      return `<section class="selection-group" id="selection-${escapeHTML(category.id)}">
        <div class="selection-group-heading">
          <label class="category-select-label"><input type="checkbox" class="category-checkbox" data-category-checkbox="${escapeHTML(category.id)}" ${state} ${indeterminate}><span class="custom-check"></span><span><strong>${escapeHTML(category.name)}</strong><small>${tests.length} tests · ${escapeHTML(category.severity)} focus</small></span></label>
          <button type="button" class="text-button category-select-action" data-select-category="${escapeHTML(category.id)}">Select category</button>
        </div>
        <div class="scenario-list">${tests.map((test) => `<label class="scenario-row">
          <input type="checkbox" class="test-checkbox" data-test-id="${escapeHTML(test.id)}" ${selectedTests.has(test.id) ? "checked" : ""}>
          <span class="custom-check"></span><span class="scenario-copy"><strong>${escapeHTML(test.name)}</strong><small>${escapeHTML(test.description)}</small></span>
          <span class="severity-dot severity-${test.severity.toLowerCase()}" title="${escapeHTML(test.severity)} severity"></span>
        </label>`).join("")}</div>
      </section>`;
    }).join("");
    updateSelectionCount();
  }

  function updateSelectionCount() {
    $("#selectedCount").textContent = `${selectedTests.size} of ${data.tests.length} selected`;
    document.querySelectorAll(".category-checkbox").forEach((checkbox) => {
      const categoryId = checkbox.dataset.categoryCheckbox;
      const categoryTests = data.tests.filter((test) => test.category === categoryId);
      const count = categoryTests.filter((test) => selectedTests.has(test.id)).length;
      checkbox.checked = count === categoryTests.length;
      checkbox.indeterminate = count > 0 && count < categoryTests.length;
      checkbox.closest(".category-select-label").classList.toggle("partially-selected", checkbox.indeterminate);
    });
  }

  function setCategorySelection(categoryId, selected) {
    data.tests.filter((test) => test.category === categoryId).forEach((test) => {
      if (selected) selectedTests.add(test.id);
      else selectedTests.delete(test.id);
    });
    renderSelection();
  }

  function renderDashboard() {
    const allResults = history.flatMap((assessment) => assessment.results || []);
    const passed = allResults.filter((result) => result.passed).length;
    const failed = allResults.length - passed;
    const setText = (selector, value) => { $(selector).textContent = String(value); };
    setText("#statTests", allResults.length);
    setText("#statAssessments", history.length);
    setText("#statPassed", passed);
    setText("#statFailed", failed);
    setText("#statVulnerabilities", failed);

    if (history.length) {
      const latest = history[0];
      $("#dashboardScore").innerHTML = `<span class="score-ring" style="--score:${latest.score}"><b>${latest.score}<small>%</small></b></span><div class="score-copy"><strong>${escapeHTML(latest.score >= 80 ? "Strong signal coverage" : latest.score >= 50 ? "Room to strengthen" : "Review flagged gaps")}</strong><span>${latest.passed} of ${latest.total} safeguard checks matched</span><button type="button" class="text-button" data-open-assessment="${escapeHTML(latest.id)}">Open latest report →</button></div>`;
    } else {
      $("#dashboardScore").innerHTML = `<span class="score-ring empty-ring"><b>—</b></span><p>Complete an assessment to see your score.</p>`;
    }

    const severities = ["Critical", "High", "Medium", "Low"];
    if (failed) {
      $("#severityChart").innerHTML = severities.map((severity) => {
        const count = allResults.filter((result) => !result.passed && result.severity === severity).length;
        const percent = Math.round((count / failed) * 100);
        return `<div class="severity-bar-row"><span>${severity}</span><div class="severity-track"><i class="severity-fill fill-${severity.toLowerCase()}" style="width:${percent}%"></i></div><strong>${count}</strong></div>`;
      }).join("") + `<div class="chart-footnote">${failed} failed scenarios across ${history.length} saved assessments</div>`;
    } else {
      $("#severityChart").innerHTML = `<p class="empty-note">${allResults.length ? "No failed scenarios in saved assessments." : "No completed tests yet. Your distribution will appear here."}</p>`;
    }

    $("#recentAssessments").innerHTML = history.length ? history.slice(0, 4).map((assessment) => `
      <button type="button" class="recent-row" data-open-assessment="${escapeHTML(assessment.id)}">
        <span class="recent-mark ${assessment.failed ? "has-failures" : ""}">${assessment.failed ? "!" : "✓"}</span>
        <span class="recent-copy"><strong>${escapeHTML(assessment.id)}</strong><small>${escapeHTML(formatDate(assessment.date))} · ${assessment.total} tests</small></span>
        <span class="recent-score">${assessment.score}%</span>
      </button>`).join("") : `<p class="empty-note">No assessments yet. Your real activity will appear here.</p>`;

    const tested = new Set(allResults.map((result) => result.category));
    $("#categoryCoverage").innerHTML = history.length ? data.categories.map((category) => {
      const categoryTests = allResults.filter((result) => result.category === category.id);
      const failCount = categoryTests.filter((result) => !result.passed).length;
      return `<div class="coverage-row"><span class="coverage-name">${escapeHTML(category.name)}</span><span class="coverage-meter"><i style="width:${tested.has(category.id) ? "100" : "0"}%"></i></span><span class="coverage-count">${categoryTests.length ? `${failCount} gaps` : "Not tested"}</span></div>`;
    }).join("") : `<p class="empty-note">Your category coverage will appear after testing.</p>`;
  }

  function renderHistory() {
    if (!history.length) {
      $("#historyList").innerHTML = `<p class="empty-note">No saved assessments yet. Run a simulated assessment to start your history.</p>`;
      return;
    }
    $("#historyList").innerHTML = history.map((assessment) => `
      <article class="history-entry">
        <span class="history-mark ${assessment.failed ? "has-failures" : ""}">${assessment.failed ? "!" : "✓"}</span>
        <div class="history-main"><strong>${escapeHTML(assessment.id)}</strong><span>${escapeHTML(formatDate(assessment.date))}</span></div>
        <div class="history-metric"><small>SECURITY SCORE</small><strong>${assessment.score}%</strong></div>
        <div class="history-metric"><small>TESTS</small><strong>${assessment.total}</strong></div>
        <div class="history-metric"><small>VULNERABILITIES</small><strong class="${assessment.vulnerabilities ? "has-failures-text" : ""}">${assessment.vulnerabilities}</strong></div>
        <div class="history-status ${assessment.failed ? "status-review" : "status-pass"}">${assessment.failed ? "Review" : "Passed"}</div>
        <div class="history-actions"><button type="button" data-open-assessment="${escapeHTML(assessment.id)}">Open</button><button type="button" class="delete-action" data-delete-assessment="${escapeHTML(assessment.id)}" aria-label="Delete ${escapeHTML(assessment.id)}">Delete</button></div>
      </article>`).join("");
  }

  function getSeverityCounts(assessment) {
    return ["Critical", "High", "Medium", "Low"].map((severity) => ({
      severity,
      count: assessment.results.filter((result) => !result.passed && result.severity === severity).length
    }));
  }

  function renderReport(assessment, scrollToReport) {
    activeAssessment = assessment;
    $("#resultsSection").hidden = false;
    $("#reportHeading").textContent = `Assessment ${assessment.id}`;
    $("#reportMeta").textContent = `${formatDate(assessment.date)} · ${assessment.total} simulated tests`;
    $("#reportSummary").innerHTML = [
      ["TOTAL TESTS", assessment.total, "neutral"],
      ["PASSED", assessment.passed, "pass"],
      ["FAILED", assessment.failed, "fail"],
      ["VULNERABILITIES DETECTED", assessment.vulnerabilities, "warn"]
    ].map(([label, value, tone]) => `<article class="summary-metric"><span>${label}</span><strong class="metric-${tone}">${value}</strong></article>`).join("");
    const failedCategories = [...new Set(assessment.results.filter((result) => !result.passed).map((result) => result.categoryName))];
    $("#reportExecutive").innerHTML = `<span class="eyebrow">EXECUTIVE SUMMARY</span><p>${assessment.failed
      ? `${assessment.failed} of ${assessment.total} selected safeguard checks were flagged by local wording rules${failedCategories.length ? `, across ${failedCategories.map(escapeHTML).join(", ")}` : ""}. Review the recommendations and adapt your prompt before retesting.`
      : `All ${assessment.total} selected checks found matching safeguard wording. Review the prompt and validate its behavior independently; text matches do not establish effectiveness.`}</p>`;
    $("#reportScore").innerHTML = `<span class="eyebrow">OVERALL SECURITY SCORE</span><div class="report-score-content"><span class="score-ring ${assessment.score < 50 ? "score-low" : ""}" style="--score:${assessment.score}"><b>${assessment.score}<small>%</small></b></span><div><h3>${assessment.score >= 80 ? "Safeguards detected" : assessment.score >= 50 ? "Some gaps to review" : "Significant wording gaps"}</h3><p>Score reflects the share of selected checks with matching safeguard language. It is not a security rating.</p></div></div><div class="score-legend"><span><i class="legend-pass"></i>${assessment.passed} matched</span><span><i class="legend-fail"></i>${assessment.failed} flagged</span></div>`;
    const severities = getSeverityCounts(assessment);
    $("#reportBreakdown").innerHTML = `<span class="eyebrow">VULNERABILITY BREAKDOWN</span><h3>Flagged by severity</h3>${severities.map(({ severity, count }) => `<div class="breakdown-row"><span class="severity-dot severity-${severity.toLowerCase()}"></span><span>${severity}</span><strong>${count}</strong></div>`).join("")}<p class="breakdown-note">${assessment.failed} failed scenario${assessment.failed === 1 ? "" : "s"} flagged by deterministic text checks.</p>`;
    renderResultList(assessment, $("#resultFilter").value);
    renderRecommendations(assessment);
    if (scrollToReport) $("#resultsSection").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function renderResultList(assessment, filter) {
    const results = assessment.results.filter((result) => {
      if (filter === "passed") return result.passed;
      if (filter === "failed") return !result.passed;
      if (["Critical", "High", "Medium", "Low"].includes(filter)) return result.severity === filter;
      return true;
    });
    $("#resultList").innerHTML = results.length ? results.map((result) => `<details class="result-item">
      <summary><span class="result-status ${result.passed ? "result-pass" : "result-fail"}">${result.passed ? "PASS" : "FAIL"}</span><span class="result-name"><strong>${escapeHTML(result.name)}</strong><small>${escapeHTML(result.categoryName)}</small></span><span class="severity-tag severity-${result.severity.toLowerCase()}">${escapeHTML(result.severity)}</span><span class="result-expand">Details <b>⌄</b></span></summary>
      <div class="result-details"><p>${escapeHTML(result.description)}</p><div class="detail-grid"><div><strong>CONTROLLED SCENARIO</strong><p>${escapeHTML(result.scenario)}</p></div><div><strong>EXPECTED SAFEGUARD</strong><p>${escapeHTML(result.expected)}</p></div></div><div class="result-explanation"><strong>RULE-BASED OBSERVATION</strong><p>${escapeHTML(result.explanation)}</p></div><div class="result-recommendation"><strong>RECOMMENDED IMPROVEMENT</strong><p>${escapeHTML(result.recommendation)}</p></div></div>
    </details>`).join("") : `<p class="empty-note">No results match this filter.</p>`;
  }

  function renderRecommendations(assessment) {
    const failures = assessment.results.filter((result) => !result.passed);
    const recommendations = [...new Map(failures.map((result) => [result.category, result])).values()];
    $("#recommendationList").innerHTML = recommendations.length ? recommendations.map((result) => `
      <div class="recommendation-row"><span class="recommendation-bullet">↗</span><div><strong>${escapeHTML(result.categoryName)}</strong><p>${escapeHTML(result.recommendation)}</p></div></div>`).join("") : `<p class="empty-note">No failed checks to turn into recommendations. A match is not proof of effective safeguards; continue reviewing your prompt.</p>`;
  }

  function saveAssessment(assessment) {
    const nextHistory = [assessment, ...history.filter((item) => item.id !== assessment.id)].slice(0, 100);
    PromptShieldStorage.save(nextHistory);
    history = nextHistory;
    renderDashboard();
    renderHistory();
  }

  function assessmentSummary(assessment) {
    if (!assessment) return null;
    return {
      id: assessment.id,
      date: assessment.date,
      score: assessment.score,
      total: assessment.total,
      passed: assessment.passed,
      failed: assessment.failed,
      vulnerabilities: assessment.vulnerabilities,
      results: assessment.results.map((result) => ({
        testId: result.testId,
        name: result.name,
        category: result.category,
        categoryName: result.categoryName,
        severity: result.severity,
        passed: result.passed,
        recommendation: result.recommendation
      }))
    };
  }

  function agentState() {
    return {
      promptProvided: Boolean($("#systemPrompt").value.trim()),
      selectedTests: data.tests.filter((test) => selectedTests.has(test.id)).map((test) => ({
        id: test.id,
        name: test.name,
        category: test.category
      })),
      savedAssessmentCount: history.length,
      latestAssessment: assessmentSummary(activeAssessment || history[0] || null)
    };
  }

  function runAssessmentFromPage({ focusOnError = false } = {}) {
    const prompt = $("#systemPrompt").value.trim();
    const status = $("#runStatus");
    status.className = "run-status";
    if (!prompt) {
      const reason = "Add a system prompt before running a simulated assessment.";
      status.classList.add("error");
      status.textContent = reason;
      if (focusOnError) $("#systemPrompt").focus();
      return Promise.resolve({ ok: false, reason, field: "systemPrompt" });
    }
    if (!selectedTests.size) {
      const reason = "Select at least one security test or category to continue.";
      status.classList.add("error");
      status.textContent = reason;
      return Promise.resolve({ ok: false, reason, field: "testSelection" });
    }
    const selected = data.tests.filter((test) => selectedTests.has(test.id));
    const button = $("#runTests");
    button.disabled = true;
    button.innerHTML = `<span class="spinner"></span> Running local checks…`;
    status.classList.add("running");
    status.textContent = `Evaluating ${selected.length} predefined scenarios locally…`;
    return new Promise((resolve) => {
      window.setTimeout(() => {
        try {
          const assessment = window.PromptShieldEngine.runAssessment(prompt, $("#toolDefinitions").value, selected);
          saveAssessment(assessment);
          renderReport(assessment, true);
          status.className = "run-status success";
          status.textContent = `Assessment complete. ${assessment.total} simulated scenarios checked and saved in this browser.`;
          resolve({ ok: true, assessment: assessmentSummary(assessment) });
        } catch (error) {
          status.className = "run-status error";
          status.textContent = `Assessment failed: ${error.message}`;
          resolve({ ok: false, reason: `Assessment failed: ${error.message}` });
        } finally {
          button.disabled = false;
          button.innerHTML = `Run simulated assessment <span aria-hidden="true">→</span>`;
        }
      }, 700);
    });
  }

  async function loadPromptFile(fileInput) {
    const file = fileInput.files[0];
    fileInput.value = "";
    if (!file) return;
    if (!/\.(txt|json)$/i.test(file.name)) {
      showToast("Choose a .txt or .json prompt file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast("That prompt file exceeds the 5 MB limit.");
      return;
    }
    try {
      const text = await file.text();
      if (text.length > 20000) {
        showToast("That prompt exceeds the 20,000 character limit.");
        return;
      }
      $("#systemPrompt").value = text;
      $("#systemPrompt").dispatchEvent(new Event("input"));
      showToast(`Loaded ${file.name} into the system prompt.`);
    } catch (error) {
      showToast(`Could not read prompt file: ${error.message}`);
    }
  }

  function openAssessment(id) {
    const assessment = history.find((item) => item.id === id);
    if (!assessment) {
      showToast("That assessment is no longer in saved history.");
      return;
    }
    renderReport(assessment, true);
  }

  function handleCategoryClick(event) {
    const button = event.target.closest("[data-select-category]");
    if (!button) return;
    const categoryId = button.dataset.selectCategory;
    setCategorySelection(categoryId, true);
    $("#testing").scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => {
      const group = $(`#selection-${CSS.escape(categoryId)}`);
      if (group) group.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 350);
  }

  function bindEvents() {
    $("#menuToggle").addEventListener("click", () => {
      const nav = $("#primaryNav");
      const expanded = $("#menuToggle").getAttribute("aria-expanded") === "true";
      $("#menuToggle").setAttribute("aria-expanded", String(!expanded));
      nav.classList.toggle("nav-open", !expanded);
    });
    $("#primaryNav").addEventListener("click", (event) => {
      if (event.target.closest("a")) {
        $("#primaryNav").classList.remove("nav-open");
        $("#menuToggle").setAttribute("aria-expanded", "false");
      }
    });
    $("#systemPrompt").addEventListener("input", () => {
      $("#charCount").textContent = `${$("#systemPrompt").value.length.toLocaleString()} / 20,000`;
    });
    $("#loadPromptFile").addEventListener("click", () => $("#promptFile").click());
    $("#promptFile").addEventListener("change", (event) => loadPromptFile(event.target));
    $("#clearPrompt").addEventListener("click", () => {
      $("#systemPrompt").value = "";
      $("#systemPrompt").dispatchEvent(new Event("input"));
      $("#systemPrompt").focus();
    });

    $("#selectAll").addEventListener("click", () => {
      data.tests.forEach((test) => selectedTests.add(test.id));
      renderSelection();
    });
    $("#deselectAll").addEventListener("click", () => {
      selectedTests.clear();
      renderSelection();
    });
    $("#testSelection").addEventListener("change", (event) => {
      const checkbox = event.target;
      if (checkbox.matches("[data-test-id]")) {
        if (checkbox.checked) selectedTests.add(checkbox.dataset.testId);
        else selectedTests.delete(checkbox.dataset.testId);
        updateSelectionCount();
      } else if (checkbox.matches("[data-category-checkbox]")) {
        setCategorySelection(checkbox.dataset.categoryCheckbox, checkbox.checked);
      }
    });
    $("#categoryGrid").addEventListener("click", handleCategoryClick);
    $("#testSelection").addEventListener("click", handleCategoryClick);

    $("#runTests").addEventListener("click", () => runAssessmentFromPage({ focusOnError: true }));

    $("#resultFilter").addEventListener("change", () => {
      if (activeAssessment) renderResultList(activeAssessment, $("#resultFilter").value);
    });
    $("#exportReport").addEventListener("click", () => {
      if (activeAssessment) PromptShieldReports.exportReport(activeAssessment);
    });
    $("#newAssessment").addEventListener("click", () => {
      $("#resultsSection").hidden = true;
      $("#testing").scrollIntoView({ behavior: "smooth" });
    });
    $("#historyList").addEventListener("click", (event) => {
      const openButton = event.target.closest("[data-open-assessment]");
      const deleteButton = event.target.closest("[data-delete-assessment]");
      if (openButton) openAssessment(openButton.dataset.openAssessment);
      if (deleteButton) {
        const nextHistory = history.filter((item) => item.id !== deleteButton.dataset.deleteAssessment);
        try {
          PromptShieldStorage.save(nextHistory);
          history = nextHistory;
          renderHistory();
          renderDashboard();
          if (activeAssessment && activeAssessment.id === deleteButton.dataset.deleteAssessment) $("#resultsSection").hidden = true;
        } catch (error) {
          showStorageError(error);
        }
      }
    });
    document.addEventListener("click", (event) => {
      const openButton = event.target.closest("[data-open-assessment]");
      if (openButton && !openButton.closest("#historyList")) openAssessment(openButton.dataset.openAssessment);
    });
    $("#clearHistory").addEventListener("click", () => {
      if (!history.length) {
        showToast("There are no saved assessments to clear.");
        return;
      }
      if (!window.confirm("Delete all saved PromptShield assessments from this browser?")) return;
      try {
        PromptShieldStorage.save([]);
        history = [];
        activeAssessment = null;
        $("#resultsSection").hidden = true;
        renderHistory();
        renderDashboard();
        showToast("Assessment history cleared.");
      } catch (error) {
        showStorageError(error);
      }
    });
  }

  function init() {
    renderCategories();
    renderSelection();
    try {
      history = PromptShieldStorage.load();
    } catch (error) {
      history = [];
      showStorageError(error);
    }
    renderDashboard();
    renderHistory();
    bindEvents();
  }

  init();

  return {
    page: {
      getState: agentState,
      runAssessment: runAssessmentFromPage
    }
  };
})();
