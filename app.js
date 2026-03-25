(function () {
  const DEFAULT_LOCALE = "en";
  const root = document.querySelector("#app");
  const embedded = {
    questions: readJson("questions-data"),
    languages: readJson("languages-data"),
    translations: {
      en: readJson("translations-en"),
      jp: readJson("translations-jp")
    }
  };

  const state = createInitialState();

  function readJson(id) {
    const node = document.getElementById(id);
    return node ? JSON.parse(node.textContent) : null;
  }

  function createInitialState() {
    return {
      currentSetIndex: 0,
      answers: {},
      tallyMap: {},
      comboMap: {},
      scores: [],
      locale: DEFAULT_LOCALE,
      strings: {},
      questions: [],
      languages: [],
      errorKey: "",
      results: null
    };
  }

  function validateQuestionSets(payload) {
    const safeSets = [];

    if (!payload || !Array.isArray(payload.sets)) {
      return safeSets;
    }

    payload.sets.forEach((set) => {
      if (!set || typeof set.id !== "string" || !Array.isArray(set.items) || set.items.length !== 4) {
        console.warn("Skipping malformed set:", set && set.id ? set.id : "unknown");
        return;
      }

      const hasMalformedItem = set.items.some((item) => {
        return !item || typeof item.id !== "string" || typeof item.key !== "string";
      });

      if (hasMalformedItem) {
        console.warn("Skipping malformed set:", set.id);
        return;
      }

      safeSets.push(set);
    });

    return safeSets;
  }

  function getSetAnswers(answers, setId) {
    return answers[setId] || {};
  }

  function getRemainingCount(set, answers) {
    const assigned = new Set(
      set.items.map((item) => answers[item.id]).filter((value) => Number.isInteger(value))
    );
    return 4 - assigned.size;
  }

  function isSetComplete(set, answers) {
    const values = set.items.map((item) => answers[item.id]).filter((value) => Number.isInteger(value));
    return values.length === 4 && new Set(values).size === 4;
  }

  function getCompletedSetCount(sets, answers) {
    return sets.reduce((count, set) => {
      return count + (isSetComplete(set, getSetAnswers(answers, set.id)) ? 1 : 0);
    }, 0);
  }

  function assignRank(currentAnswers, itemId, rank) {
    const nextAnswers = { ...currentAnswers };

    Object.keys(nextAnswers).forEach((candidateId) => {
      if (candidateId !== itemId && nextAnswers[candidateId] === rank) {
        delete nextAnswers[candidateId];
      }
    });

    if (nextAnswers[itemId] === rank) {
      delete nextAnswers[itemId];
      return nextAnswers;
    }

    nextAnswers[itemId] = rank;
    return nextAnswers;
  }

  function getRankAvailability(set, answers, rank, currentItemId) {
    return set.items.some((item) => item.id !== currentItemId && answers[item.id] === rank);
  }

  function loadLanguages() {
    return embedded.languages || { languages: [] };
  }

  function loadTranslations(locale) {
    if (embedded.translations[locale]) {
      return embedded.translations[locale];
    }

    if (locale !== DEFAULT_LOCALE) {
      console.warn('Missing translation for locale "' + locale + '". Falling back to "' + DEFAULT_LOCALE + '".');
      return embedded.translations[DEFAULT_LOCALE] || {};
    }

    return {};
  }

  function translate(strings, key, replacements) {
    const template = (strings && strings[key]) || (embedded.translations.en && embedded.translations.en[key]) || key;
    return Object.entries(replacements || {}).reduce((message, entry) => {
      return message.replace(new RegExp("\\{" + entry[0] + "\\}", "g"), String(entry[1]));
    }, template);
  }

  function ensureTallies(questions, strings) {
    const tallyMap = {};

    questions.forEach((set) => {
      set.items.forEach((item) => {
        tallyMap[item.id] = {
          id: item.id,
          key: item.key,
          label: translate(strings, item.key),
          rank1: 0,
          rank2: 0,
          rank3: 0,
          rank4: 0,
          score: 0
        };
      });
    });

    return tallyMap;
  }

  function pairKey(left, right) {
    return [left, right].sort().join("__");
  }

  function getCodeForItem(setIndex, itemIndex) {
    const earlySetCodes = ["BT", "BS", "BG", "BO"];
    const lateSetCodes = ["PG", "PS", "PT", "PO"];
    const codes = setIndex <= 8 ? earlySetCodes : lateSetCodes;
    return codes[itemIndex] || "";
  }

  function createCodeSummary() {
    return {
      BT: { code: "BT", rank1: 0, rank2: 0, rank3: 0, rank4: 0, score: 0, total: 0 },
      BS: { code: "BS", rank1: 0, rank2: 0, rank3: 0, rank4: 0, score: 0, total: 0 },
      BG: { code: "BG", rank1: 0, rank2: 0, rank3: 0, rank4: 0, score: 0, total: 0 },
      BO: { code: "BO", rank1: 0, rank2: 0, rank3: 0, rank4: 0, score: 0, total: 0 },
      PG: { code: "PG", rank1: 0, rank2: 0, rank3: 0, rank4: 0, score: 0, total: 0 },
      PS: { code: "PS", rank1: 0, rank2: 0, rank3: 0, rank4: 0, score: 0, total: 0 },
      PT: { code: "PT", rank1: 0, rank2: 0, rank3: 0, rank4: 0, score: 0, total: 0 },
      PO: { code: "PO", rank1: 0, rank2: 0, rank3: 0, rank4: 0, score: 0, total: 0 }
    };
  }

  function tabulateResults(questions, answers, strings) {
    const tallyMap = ensureTallies(questions, strings);
    const comboMap = { 1: {}, 2: {}, 3: {}, 4: {} };
    const rankBuckets = { 1: [], 2: [], 3: [], 4: [] };
    const codeSummaryMap = createCodeSummary();

    questions.forEach((set, setIndex) => {
      const setAnswers = answers[set.id] || {};

      set.items.forEach((item, itemIndex) => {
        const rank = setAnswers[item.id];
        if (!Number.isInteger(rank)) {
          return;
        }

        tallyMap[item.id]["rank" + rank] += 1;
        rankBuckets[rank].push(item.id);

        const code = getCodeForItem(setIndex, itemIndex);
        if (codeSummaryMap[code]) {
          codeSummaryMap[code]["rank" + rank] += 1;
          codeSummaryMap[code].total += rank;
        }
      });
    });

    [1, 2, 3, 4].forEach((rank) => {
      const bucket = rankBuckets[rank];

      for (let index = 0; index < bucket.length; index += 1) {
        for (let innerIndex = index + 1; innerIndex < bucket.length; innerIndex += 1) {
          const key = pairKey(bucket[index], bucket[innerIndex]);
          comboMap[rank][key] = (comboMap[rank][key] || 0) + 1;
        }
      }
    });

    const scores = Object.values(tallyMap)
      .map((item) => {
        const score = (item.rank1 * 4) + (item.rank2 * 3) + (item.rank3 * 2) + (item.rank4 * 1);
        return { ...item, score };
      })
      .sort((left, right) => {
        if (right.score !== left.score) {
          return right.score - left.score;
        }
        return left.label.localeCompare(right.label);
      });

    const patterns = Object.entries(comboMap[1])
      .map((entry) => {
        const ids = entry[0].split("__");
        const leftItem = tallyMap[ids[0]];
        const rightItem = tallyMap[ids[1]];
        return {
          key: entry[0],
          count: entry[1],
          label: (leftItem ? leftItem.label : ids[0]) + " + " + (rightItem ? rightItem.label : ids[1])
        };
      })
      .sort((left, right) => {
        if (right.count !== left.count) {
          return right.count - left.count;
        }
        return left.label.localeCompare(right.label);
      })
      .slice(0, 3);

    const codeSummary = Object.values(codeSummaryMap)
      .map((item) => {
        const score = (item.rank1 * 4) + (item.rank2 * 3) + (item.rank3 * 2) + (item.rank4 * 1);
        return { ...item, score, total: item.total };
      })
      .sort((left, right) => {
        if (left.total !== right.total) {
          return left.total - right.total;
        }
        return left.code.localeCompare(right.code);
      });

    return { tallyMap, comboMap, scores, patterns, codeSummary };
  }

  function buttonLabel(label, direction) {
    return direction === "prev" ? "\u2190 " + label : label + " \u2192";
  }

  function buildLanguageOptions(languages, locale) {
    return languages
      .map((language) => {
        const selected = language.code === locale ? " selected" : "";
        return '<option value="' + language.code + '"' + selected + ">" + language.label + "</option>";
      })
      .join("");
  }

  function buildQuestionRows(set, setAnswers, strings) {
    return set.items
      .map((item) => {
        const selectedRank = setAnswers[item.id];
        const itemText = translate(strings, item.key);
        const buttons = [1, 2, 3, 4]
          .map((rank) => {
            const isSelected = selectedRank === rank;
            const isTaken = getRankAvailability(set, setAnswers, rank, item.id);
            const disabled = isTaken && !isSelected;
            return (
              '<button class="rank-button' +
              (isSelected ? " is-selected" : "") +
              (disabled ? " is-disabled" : "") +
              '" type="button" data-action="rank" data-item-id="' +
              item.id +
              '" data-rank="' +
              rank +
              '" aria-pressed="' +
              (isSelected ? "true" : "false") +
              '" aria-label="' +
              translate(strings, "rank_aria", { item: itemText, rank: rank }) +
              '"' +
              (disabled ? " disabled" : "") +
              ">" +
              rank +
              "</button>"
            );
          })
          .join("");

        return (
          '<div class="item-row"><p class="item-copy">' +
          itemText +
          '</p><div class="rank-group" role="group" aria-label="' +
          translate(strings, "rank_group_aria", { item: itemText }) +
          '">' +
          buttons +
          "</div></div>"
        );
      })
      .join("");
  }

  function buildResultsMarkup(results, strings) {
    const simpleCodeOrder = ["BT", "BS", "BG", "BO", "PG", "PS", "PT", "PO"];

    const scoreRows = results.scores
      .map((item, index) => {
        return (
          '<tr class="' +
          (index === 0 ? "is-top-row" : "") +
          '"><td>' +
          item.label +
          "</td><td>" +
          item.rank1 +
          "</td><td>" +
          item.rank2 +
          "</td><td>" +
          item.rank3 +
          "</td><td>" +
          item.rank4 +
          "</td><td>" +
          item.score +
          "</td></tr>"
        );
      })
      .join("");

    const codeRows = results.codeSummary
      .map((item, index) => {
        return (
          '<tr class="' +
          (index === 0 ? "is-top-row" : "") +
          '"><td>' +
          item.code +
          "</td><td>" +
          item.rank1 +
          "</td><td>" +
          item.rank2 +
          "</td><td>" +
          item.rank3 +
          "</td><td>" +
          item.rank4 +
          "</td><td>" +
          item.total +
          "</td></tr>"
        );
      })
      .join("");

    const simpleCodeCells = simpleCodeOrder
      .map((code) => results.codeSummary.find((item) => item.code === code))
      .filter(Boolean);

    const simpleCodeRows = simpleCodeCells
      .map((item) => {
        return "<tr><td>" + item.code + "</td><td>" + item.total + "</td></tr>";
      })
      .join("");

    const simpleHorizontalHeader = simpleCodeCells.map((item) => "<th>" + item.code + "</th>").join("");
    const simpleHorizontalValues = simpleCodeCells.map((item) => "<td>" + item.total + "</td>").join("");

    const patternItems = results.patterns.length
      ? results.patterns
          .map((pattern, index) => {
            return (
              '<li class="pattern-item"><span class="pattern-index">' +
              String(index + 1).padStart(2, "0") +
              '</span><span><strong>' +
              pattern.label +
              "</strong> " +
              translate(strings, "pattern_count", { count: pattern.count }) +
              "</span></li>"
            );
          })
          .join("")
      : '<li class="pattern-item"><span class="pattern-index">01</span><span>' + translate(strings, "patterns_empty") + "</span></li>";

    return (
      '<section class="results-section" id="results"><div class="shell-width grid-12"><aside class="col-sidebar results-sidebar"><p class="eyebrow">' +
      translate(strings, "patterns_label") +
      '</p></aside><div class="col-content"><h2 class="results-headline">' +
      translate(strings, "result_headline") +
      '</h2><p class="results-description">' +
      translate(strings, "result_description") +
      '</p><div class="results-table-wrap"><table class="results-table"><thead><tr><th>' +
      translate(strings, "col_item") +
      "</th><th>" +
      translate(strings, "col_rank1") +
      "</th><th>" +
      translate(strings, "col_rank2") +
      "</th><th>" +
      translate(strings, "col_rank3") +
      "</th><th>" +
      translate(strings, "col_rank4") +
      "</th><th>" +
      translate(strings, "col_score") +
      "</th></tr></thead><tbody>" +
      scoreRows +
      '</tbody></table></div><div class="patterns-block"><p class="eyebrow">' +
      translate(strings, "code_summary_label") +
      '</p><div class="results-table-wrap"><table class="results-table"><thead><tr><th>' +
      translate(strings, "col_code") +
      "</th><th>" +
      translate(strings, "col_rank1") +
      "</th><th>" +
      translate(strings, "col_rank2") +
      "</th><th>" +
      translate(strings, "col_rank3") +
      "</th><th>" +
      translate(strings, "col_rank4") +
      "</th><th>" +
      translate(strings, "col_value") +
      "</th></tr></thead><tbody>" +
      codeRows +
      '</tbody></table></div></div><div class="patterns-block"><p class="eyebrow">' +
      translate(strings, "simple_values_label") +
      '</p><div class="results-table-wrap results-table-wrap--compact"><table class="results-table results-table--compact"><thead><tr><th>' +
      translate(strings, "col_code") +
      "</th><th>" +
      translate(strings, "col_value") +
      "</th></tr></thead><tbody>" +
      simpleCodeRows +
      '</tbody></table></div></div><div class="patterns-block"><p class="eyebrow">' +
      translate(strings, "simple_values_horizontal_label") +
      '</p><div class="results-table-wrap"><table class="results-table results-table--horizontal-values"><thead><tr>' +
      simpleHorizontalHeader +
      "</tr></thead><tbody><tr>" +
      simpleHorizontalValues +
      '</tr></tbody></table></div></div><div class="patterns-block"><p class="eyebrow">' +
      translate(strings, "patterns_label") +
      '</p><ol class="pattern-list">' +
      patternItems +
      '</ol></div><div class="results-actions"><button class="button button-secondary" type="button" data-action="restart">' +
      translate(strings, "restart_btn") +
      "</button></div></div></div></section>"
    );
  }

  function renderApp() {
    const questions = state.questions;
    const strings = state.strings;
    const currentSetIndex = state.currentSetIndex;
    const answers = state.answers;
    const languages = state.languages;
    const locale = state.locale;
    const results = state.results;
    const errorKey = state.errorKey;
    const totalSets = questions.length;
    const currentSet = questions[currentSetIndex];
    const completedSets = getCompletedSetCount(questions, answers);
    const progress = totalSets ? (completedSets / totalSets) * 100 : 0;
    const errorBanner = errorKey
      ? '<div class="error-banner"><div class="shell-width">' + translate(strings, errorKey) + "</div></div>"
      : "";

    if (!currentSet) {
      root.innerHTML = "";
      return;
    }

    const setAnswers = getSetAnswers(answers, currentSet.id);
    const remainingCount = getRemainingCount(currentSet, setAnswers);
    const complete = isSetComplete(currentSet, setAnswers);
    const setTitle = currentSet.titleKey ? translate(strings, currentSet.titleKey) : "";
    const nextLabel = currentSetIndex === totalSets - 1
      ? buttonLabel(translate(strings, "submit_btn"), "next")
      : buttonLabel(translate(strings, "next_btn"), "next");
    const prevDisabled = currentSetIndex === 0 ? "disabled" : "";

    root.innerHTML =
      '<div class="app-shell"><header class="site-nav"><div class="shell-width grid-12 site-nav__inner"><div class="site-nav__brand"><p class="brand-title">' +
      translate(strings, "nav_title") +
      '</p></div><div class="site-nav__actions"><label class="visually-hidden" for="language-select">' +
      translate(strings, "language_label") +
      '</label><select class="lang-select" id="language-select" data-action="language">' +
      buildLanguageOptions(languages, locale) +
      '</select></div></div></header><div class="progress-wrap"><div class="shell-width"><div class="progress-track" aria-hidden="true"><div class="progress-fill" id="progress-fill"></div></div></div></div>' +
      errorBanner +
      '<main class="main-content"><section class="question-card"><div class="shell-width grid-12"><aside class="col-sidebar"><div class="sidebar-block"><p class="eyebrow">' +
      translate(strings, "set_counter", {
        label: translate(strings, "set_label"),
        current: String(currentSetIndex + 1).padStart(2, "0"),
        total: String(totalSets).padStart(2, "0")
      }) +
      '</p><p class="set-counter">' +
      String(currentSetIndex + 1).padStart(2, "0") +
      '</p><div class="remaining-badge' +
      (remainingCount === 0 ? " is-complete" : "") +
      '">' +
      (remainingCount === 0
        ? translate(strings, "complete_label")
        : translate(strings, "remaining_count", { count: remainingCount })) +
      '</div><p class="status-line">' +
      translate(strings, "remaining_copy", { count: remainingCount }) +
      '</p></div></aside><div class="col-content">' +
      (setTitle ? '<h1 class="set-title">' + setTitle + "</h1>" : "") +
      '<div class="item-list">' +
      buildQuestionRows(currentSet, setAnswers, strings) +
      '</div><div class="nav-actions"><button class="button button-secondary" type="button" data-action="prev" ' +
      prevDisabled +
      ">" +
      buttonLabel(translate(strings, "prev_btn"), "prev") +
      '</button><button class="button button-primary" type="button" data-action="next" ' +
      (complete ? "" : "disabled") +
      ">" +
      nextLabel +
      "</button></div></div></div></section>" +
      (results ? buildResultsMarkup(results, strings) : "") +
      "</main></div>";

    root.querySelector("#progress-fill").style.width = progress + "%";
    root.querySelector('[data-action="language"]').addEventListener("change", (event) => handleLanguageChange(event.target.value));
    root.querySelectorAll('[data-action="rank"]').forEach((button) => {
      button.addEventListener("click", () => handleRankSelect(button.dataset.itemId, Number(button.dataset.rank)));
    });
    root.querySelector('[data-action="prev"]').addEventListener("click", handlePrev);
    root.querySelector('[data-action="next"]').addEventListener("click", handleNext);

    const restartButton = root.querySelector('[data-action="restart"]');
    if (restartButton) {
      restartButton.addEventListener("click", handleRestart);
    }
  }

  function syncDocument(strings) {
    document.documentElement.lang = state.locale;
    document.documentElement.dir = strings.dir || "ltr";
    document.title = strings.nav_title || "";
  }

  function recalculateResults() {
    state.results = tabulateResults(state.questions, state.answers, state.strings);
    state.tallyMap = state.results.tallyMap;
    state.comboMap = state.results.comboMap;
    state.scores = state.results.scores;
  }

  function handleRankSelect(itemId, rank) {
    const set = state.questions[state.currentSetIndex];
    const currentAnswers = state.answers[set.id] || {};
    state.answers = { ...state.answers, [set.id]: assignRank(currentAnswers, itemId, rank) };
    state.results = null;
    renderApp();
  }

  function handlePrev() {
    if (state.currentSetIndex === 0) {
      return;
    }

    state.currentSetIndex -= 1;
    renderApp();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleNext() {
    const isLastSet = state.currentSetIndex === state.questions.length - 1;

    if (!isLastSet) {
      state.currentSetIndex += 1;
      state.results = null;
      renderApp();
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    recalculateResults();
    renderApp();
    const resultsSection = document.querySelector("#results");
    if (resultsSection) {
      resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function handleRestart() {
    state.currentSetIndex = 0;
    state.answers = {};
    state.tallyMap = {};
    state.comboMap = {};
    state.scores = [];
    state.results = null;
    renderApp();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleLanguageChange(locale) {
    state.locale = locale;
    state.strings = loadTranslations(locale);
    syncDocument(state.strings);
    if (state.results) {
      recalculateResults();
    }
    renderApp();
  }

  function initialize() {
    try {
      state.languages = Array.isArray(loadLanguages().languages) ? loadLanguages().languages : [];
      state.questions = validateQuestionSets(embedded.questions);
      if (state.questions.length === 0) {
        throw new Error("No valid question sets were found.");
      }
      state.locale = DEFAULT_LOCALE;
      state.strings = loadTranslations(DEFAULT_LOCALE);
      state.errorKey = "";
      syncDocument(state.strings);
      renderApp();
    } catch (error) {
      console.error(error);
      state.locale = DEFAULT_LOCALE;
      state.strings = loadTranslations(DEFAULT_LOCALE);
      state.errorKey = "err_load";
      syncDocument(state.strings);
      state.questions = [
        {
          id: "fallback_set",
          items: [
            { id: "fallback_1", key: "err_load" },
            { id: "fallback_2", key: "err_load" },
            { id: "fallback_3", key: "err_load" },
            { id: "fallback_4", key: "err_load" }
          ]
        }
      ];
      renderApp();
    }
  }

  initialize();
})();
