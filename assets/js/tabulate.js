function ensureTallies(questions, strings) {
  const tallyMap = {};

  questions.forEach((set) => {
    set.items.forEach((item) => {
      tallyMap[item.id] = {
        id: item.id,
        key: item.key,
        label: strings[item.key] ?? item.key,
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
  return codes[itemIndex] ?? "";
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

export function tabulateResults(questions, answers, strings) {
  const tallyMap = ensureTallies(questions, strings);
  const comboMap = {
    1: {},
    2: {},
    3: {},
    4: {}
  };
  const rankBuckets = {
    1: [],
    2: [],
    3: [],
    4: []
  };
  const codeSummaryMap = createCodeSummary();

  questions.forEach((set, setIndex) => {
    const setAnswers = answers[set.id] ?? {};

    set.items.forEach((item, itemIndex) => {
      const rank = setAnswers[item.id];

      if (!Number.isInteger(rank)) {
        return;
      }

      tallyMap[item.id][`rank${rank}`] += 1;
      rankBuckets[rank].push(item.id);

      const code = getCodeForItem(setIndex, itemIndex);
      if (codeSummaryMap[code]) {
        codeSummaryMap[code][`rank${rank}`] += 1;
        codeSummaryMap[code].total += rank;
      }
    });
  });

  [1, 2, 3, 4].forEach((rank) => {
    const bucket = rankBuckets[rank];

    for (let index = 0; index < bucket.length; index += 1) {
      for (let innerIndex = index + 1; innerIndex < bucket.length; innerIndex += 1) {
        const key = pairKey(bucket[index], bucket[innerIndex]);
        comboMap[rank][key] = (comboMap[rank][key] ?? 0) + 1;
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
    .map(([key, count]) => {
      const [leftId, rightId] = key.split("__");
      const leftItem = tallyMap[leftId];
      const rightItem = tallyMap[rightId];
      return {
        key,
        count,
        label: `${leftItem?.label ?? leftId} + ${rightItem?.label ?? rightId}`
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
