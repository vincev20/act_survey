export function validateQuestionSets(payload) {
  const safeSets = [];

  if (!payload || !Array.isArray(payload.sets)) {
    return safeSets;
  }

  payload.sets.forEach((set) => {
    if (!set || typeof set.id !== "string" || !Array.isArray(set.items) || set.items.length !== 4) {
      console.warn(`Skipping malformed set: ${set?.id ?? "unknown"}`);
      return;
    }

    const hasMalformedItem = set.items.some((item) => {
      return !item || typeof item.id !== "string" || typeof item.key !== "string";
    });

    if (hasMalformedItem) {
      console.warn(`Skipping malformed set: ${set.id}`);
      return;
    }

    safeSets.push(set);
  });

  return safeSets;
}

export function getSetAnswers(answers, setId) {
  return answers[setId] ?? {};
}

export function getRemainingCount(set, answers) {
  const assigned = new Set(
    set.items
      .map((item) => answers[item.id])
      .filter((value) => Number.isInteger(value))
  );

  return 4 - assigned.size;
}

export function isSetComplete(set, answers) {
  const values = set.items.map((item) => answers[item.id]).filter((value) => Number.isInteger(value));
  return values.length === 4 && new Set(values).size === 4;
}

export function getCompletedSetCount(sets, answers) {
  return sets.reduce((count, set) => {
    return count + (isSetComplete(set, getSetAnswers(answers, set.id)) ? 1 : 0);
  }, 0);
}

export function assignRank(currentAnswers, itemId, rank) {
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

export function getRankAvailability(set, answers, rank, currentItemId) {
  return set.items.some((item) => {
    return item.id !== currentItemId && answers[item.id] === rank;
  });
}

export function createInitialState() {
  return {
    currentSetIndex: 0,
    answers: {},
    tallyMap: {},
    comboMap: {},
    scores: [],
    locale: "en",
    strings: {},
    questions: [],
    languages: [],
    errorKey: "",
    results: null
  };
}
