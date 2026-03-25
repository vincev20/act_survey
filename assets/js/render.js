import { getCompletedSetCount, getRankAvailability, getRemainingCount, getSetAnswers, isSetComplete } from "./engine.js";
import { translate } from "./i18n.js";

function buttonLabel(label, direction) {
  if (direction === "prev") {
    return `\u2190 ${label}`;
  }

  return `${label} \u2192`;
}

function buildLanguageOptions(languages, locale) {
  return languages
    .map((language) => {
      const selected = language.code === locale ? " selected" : "";
      return `<option value="${language.code}"${selected}>${language.label}</option>`;
    })
    .join("");
}

function buildQuestionRows(set, setAnswers, strings) {
  return set.items
    .map((item) => {
      const selectedRank = setAnswers[item.id];
      const itemText = strings[item.key] ?? item.key;
      const buttons = [1, 2, 3, 4]
        .map((rank) => {
          const isSelected = selectedRank === rank;
          const isTaken = getRankAvailability(set, setAnswers, rank, item.id);
          const disabled = isTaken && !isSelected;

          return `
            <button
              class="rank-button${isSelected ? " is-selected" : ""}${disabled ? " is-disabled" : ""}"
              type="button"
              data-action="rank"
              data-item-id="${item.id}"
              data-rank="${rank}"
              aria-pressed="${isSelected ? "true" : "false"}"
              aria-label="${translate(strings, "rank_aria", { item: itemText, rank })}"
              ${disabled ? "disabled" : ""}
            >${rank}</button>
          `;
        })
        .join("");

      return `
        <div class="item-row">
          <p class="item-copy">${itemText}</p>
          <div class="rank-group" role="group" aria-label="${translate(strings, "rank_group_aria", { item: itemText })}">
            ${buttons}
          </div>
        </div>
      `;
    })
    .join("");
}

function buildResultsMarkup(results, strings) {
  const simpleCodeOrder = ["BT", "BS", "BG", "BO", "PG", "PS", "PT", "PO"];
  const scoreRows = results.scores
    .map((item, index) => {
      return `
        <tr class="${index === 0 ? "is-top-row" : ""}">
          <td>${item.label}</td>
          <td>${item.rank1}</td>
          <td>${item.rank2}</td>
          <td>${item.rank3}</td>
          <td>${item.rank4}</td>
          <td>${item.score}</td>
        </tr>
      `;
    })
    .join("");

  const codeRows = results.codeSummary
    .map((item, index) => {
      return `
        <tr class="${index === 0 ? "is-top-row" : ""}">
          <td>${item.code}</td>
          <td>${item.rank1}</td>
          <td>${item.rank2}</td>
          <td>${item.rank3}</td>
          <td>${item.rank4}</td>
          <td>${item.total}</td>
        </tr>
      `;
    })
    .join("");

  const simpleCodeRows = simpleCodeOrder
    .map((code) => results.codeSummary.find((item) => item.code === code))
    .filter(Boolean)
    .map((item) => {
      return `
        <tr>
          <td>${item.code}</td>
          <td>${item.total}</td>
        </tr>
      `;
    })
    .join("");

  const simpleCodeCells = simpleCodeOrder
    .map((code) => results.codeSummary.find((item) => item.code === code))
    .filter(Boolean);

  const simpleHorizontalHeader = simpleCodeCells
    .map((item) => `<th>${item.code}</th>`)
    .join("");

  const simpleHorizontalValues = simpleCodeCells
    .map((item) => `<td>${item.total}</td>`)
    .join("");

  const patternItems = results.patterns.length
    ? results.patterns
        .map((pattern, index) => {
          return `
            <li class="pattern-item">
              <span class="pattern-index">${String(index + 1).padStart(2, "0")}</span>
              <span><strong>${pattern.label}</strong> ${translate(strings, "pattern_count", { count: pattern.count })}</span>
            </li>
          `;
        })
        .join("")
    : `<li class="pattern-item"><span class="pattern-index">01</span><span>${translate(strings, "patterns_empty")}</span></li>`;

  return `
    <section class="results-section" id="results">
      <div class="shell-width grid-12">
        <aside class="col-sidebar results-sidebar">
          <p class="eyebrow">${translate(strings, "patterns_label")}</p>
        </aside>
        <div class="col-content">
          <h2 class="results-headline">${translate(strings, "result_headline")}</h2>
          <p class="results-description">${translate(strings, "result_description")}</p>
          <div class="results-table-wrap">
            <table class="results-table">
              <thead>
                <tr>
                  <th>${translate(strings, "col_item")}</th>
                  <th>${translate(strings, "col_rank1")}</th>
                  <th>${translate(strings, "col_rank2")}</th>
                  <th>${translate(strings, "col_rank3")}</th>
                  <th>${translate(strings, "col_rank4")}</th>
                  <th>${translate(strings, "col_score")}</th>
                </tr>
              </thead>
              <tbody>
                ${scoreRows}
              </tbody>
            </table>
          </div>
          <div class="patterns-block">
            <p class="eyebrow">${translate(strings, "code_summary_label")}</p>
            <div class="results-table-wrap">
              <table class="results-table">
                <thead>
                  <tr>
                    <th>${translate(strings, "col_code")}</th>
                    <th>${translate(strings, "col_rank1")}</th>
                    <th>${translate(strings, "col_rank2")}</th>
                    <th>${translate(strings, "col_rank3")}</th>
                    <th>${translate(strings, "col_rank4")}</th>
                    <th>${translate(strings, "col_score")}</th>
                  </tr>
                </thead>
                <tbody>
                  ${codeRows}
                </tbody>
              </table>
            </div>
          </div>
          <div class="patterns-block">
            <p class="eyebrow">${translate(strings, "simple_values_label")}</p>
            <div class="results-table-wrap results-table-wrap--compact">
              <table class="results-table results-table--compact">
                <thead>
                  <tr>
                    <th>${translate(strings, "col_code")}</th>
                    <th>${translate(strings, "col_value")}</th>
                  </tr>
                </thead>
                <tbody>
                  ${simpleCodeRows}
                </tbody>
              </table>
            </div>
          </div>
          <div class="patterns-block">
            <p class="eyebrow">${translate(strings, "simple_values_horizontal_label")}</p>
            <div class="results-table-wrap">
              <table class="results-table results-table--horizontal-values">
                <thead>
                  <tr>
                    ${simpleHorizontalHeader}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    ${simpleHorizontalValues}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          <div class="patterns-block">
            <p class="eyebrow">${translate(strings, "patterns_label")}</p>
            <ol class="pattern-list">
              ${patternItems}
            </ol>
          </div>
          <div class="results-actions">
            <button class="button button-secondary" type="button" data-action="restart">
              ${translate(strings, "restart_btn")}
            </button>
          </div>
        </div>
      </div>
    </section>
  `;
}

export function renderApp(root, state, callbacks) {
  const { questions, strings, currentSetIndex, answers, languages, locale, results, errorKey } = state;
  const totalSets = questions.length;
  const currentSet = questions[currentSetIndex];
  const completedSets = getCompletedSetCount(questions, answers);
  const progress = totalSets ? (completedSets / totalSets) * 100 : 0;
  const errorBanner = errorKey
    ? `
      <div class="error-banner">
        <div class="shell-width">${translate(strings, errorKey)}</div>
      </div>
    `
    : "";

  if (!currentSet) {
    root.innerHTML = "";
    return;
  }

  const setAnswers = getSetAnswers(answers, currentSet.id);
  const remainingCount = getRemainingCount(currentSet, setAnswers);
  const isComplete = isSetComplete(currentSet, setAnswers);
  const setTitle = currentSet.titleKey ? translate(strings, currentSet.titleKey) : "";
  const nextLabel = currentSetIndex === totalSets - 1
    ? buttonLabel(translate(strings, "submit_btn"), "next")
    : buttonLabel(translate(strings, "next_btn"), "next");
  const prevDisabled = currentSetIndex === 0 ? "disabled" : "";

  root.innerHTML = `
    <div class="app-shell">
      <header class="site-nav">
        <div class="shell-width grid-12 site-nav__inner">
          <div class="site-nav__brand">
            <p class="brand-title">${translate(strings, "nav_title")}</p>
          </div>
          <div class="site-nav__actions">
            <label class="visually-hidden" for="language-select">${translate(strings, "language_label")}</label>
            <select class="lang-select" id="language-select" data-action="language">
              ${buildLanguageOptions(languages, locale)}
            </select>
          </div>
        </div>
      </header>
      <div class="progress-wrap">
        <div class="shell-width">
          <div class="progress-track" aria-hidden="true">
            <div class="progress-fill" id="progress-fill"></div>
          </div>
        </div>
      </div>
      ${errorBanner}
      <main class="main-content">
        <section class="question-card">
          <div class="shell-width grid-12">
            <aside class="col-sidebar">
              <div class="sidebar-block">
                <p class="eyebrow">${translate(strings, "set_counter", {
                  label: translate(strings, "set_label"),
                  current: String(currentSetIndex + 1).padStart(2, "0"),
                  total: String(totalSets).padStart(2, "0")
                })}</p>
                <p class="set-counter">${String(currentSetIndex + 1).padStart(2, "0")}</p>
                <div class="remaining-badge${remainingCount === 0 ? " is-complete" : ""}">
                  ${remainingCount === 0
                    ? translate(strings, "complete_label")
                    : translate(strings, "remaining_count", { count: remainingCount })}
                </div>
                <p class="status-line">${translate(strings, "remaining_copy", { count: remainingCount })}</p>
              </div>
            </aside>
            <div class="col-content">
              ${setTitle ? `<h1 class="set-title">${setTitle}</h1>` : ""}
              <div class="item-list">
                ${buildQuestionRows(currentSet, setAnswers, strings)}
              </div>
              <div class="nav-actions">
                <button class="button button-secondary" type="button" data-action="prev" ${prevDisabled}>
                  ${buttonLabel(translate(strings, "prev_btn"), "prev")}
                </button>
                <button class="button button-primary" type="button" data-action="next" ${isComplete ? "" : "disabled"}>
                  ${nextLabel}
                </button>
              </div>
            </div>
          </div>
        </section>
        ${results ? buildResultsMarkup(results, strings) : ""}
      </main>
    </div>
  `;

  root.querySelector("#progress-fill")?.style.setProperty("width", `${progress}%`);

  root.querySelector('[data-action="language"]')?.addEventListener("change", (event) => {
    callbacks.onLanguageChange(event.target.value);
  });

  root.querySelectorAll('[data-action="rank"]').forEach((button) => {
    button.addEventListener("click", () => {
      callbacks.onRankSelect(button.dataset.itemId, Number(button.dataset.rank));
    });
  });

  root.querySelector('[data-action="prev"]')?.addEventListener("click", callbacks.onPrev);
  root.querySelector('[data-action="next"]')?.addEventListener("click", callbacks.onNext);
  root.querySelector('[data-action="restart"]')?.addEventListener("click", callbacks.onRestart);
}
