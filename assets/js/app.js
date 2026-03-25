import { assignRank, createInitialState, validateQuestionSets } from "./engine.js";
import { DEFAULT_LOCALE, loadLanguages, loadTranslations } from "./i18n.js";
import { renderApp } from "./render.js";
import { tabulateResults } from "./tabulate.js";

const state = createInitialState();
const root = document.querySelector("#app");

async function fetchQuestions() {
  const response = await fetch("./data/questions.json");
  if (!response.ok) {
    throw new Error("Failed to load questions.");
  }

  return response.json();
}

function syncDocument(strings) {
  document.documentElement.lang = state.locale;
  document.documentElement.dir = strings.dir ?? "ltr";
  document.title = strings.nav_title ?? "";
}

function redraw() {
  renderApp(root, state, {
    onLanguageChange: handleLanguageChange,
    onRankSelect: handleRankSelect,
    onPrev: handlePrev,
    onNext: handleNext,
    onRestart: handleRestart
  });
}

function recalculateResults() {
  state.results = tabulateResults(state.questions, state.answers, state.strings);
  state.tallyMap = state.results.tallyMap;
  state.comboMap = state.results.comboMap;
  state.scores = state.results.scores;
}

function handleRankSelect(itemId, rank) {
  const set = state.questions[state.currentSetIndex];
  const currentAnswers = state.answers[set.id] ?? {};
  state.answers = {
    ...state.answers,
    [set.id]: assignRank(currentAnswers, itemId, rank)
  };

  state.results = null;
  redraw();
}

function handlePrev() {
  if (state.currentSetIndex === 0) {
    return;
  }

  state.currentSetIndex -= 1;
  redraw();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function handleNext() {
  const isLastSet = state.currentSetIndex === state.questions.length - 1;

  if (!isLastSet) {
    state.currentSetIndex += 1;
    state.results = null;
    redraw();
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }

  recalculateResults();
  redraw();
  document.querySelector("#results")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function handleRestart() {
  state.currentSetIndex = 0;
  state.answers = {};
  state.tallyMap = {};
  state.comboMap = {};
  state.scores = [];
  state.results = null;
  redraw();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function handleLanguageChange(locale) {
  state.locale = locale;
  state.strings = await loadTranslations(locale);
  syncDocument(state.strings);

  if (state.results) {
    recalculateResults();
  }

  redraw();
}

async function initialize() {
  try {
    const [languages, questionPayload] = await Promise.all([loadLanguages(), fetchQuestions()]);
    state.languages = Array.isArray(languages.languages) ? languages.languages : [];
    state.questions = validateQuestionSets(questionPayload);
    if (state.questions.length === 0) {
      throw new Error("No valid question sets were found.");
    }
    state.locale = DEFAULT_LOCALE;
    state.strings = await loadTranslations(state.locale);
    state.errorKey = "";
    syncDocument(state.strings);
    redraw();
  } catch (error) {
    console.error(error);
    state.locale = DEFAULT_LOCALE;
    state.strings = await loadTranslations(DEFAULT_LOCALE).catch(() => ({
      dir: "ltr"
    }));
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
    redraw();
  }
}

initialize();
