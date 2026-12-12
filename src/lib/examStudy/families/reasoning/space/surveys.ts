import type { ReasoningCase, ReasoningFamily } from "../types";
import { numbers, readPrompt, requireResults, tuples } from "./shared";

type Survey = readonly [
  garam: number,
  hanbit: number,
  total: number,
  gap: number,
];

function share(rate: number) {
  let factor = 100;
  while (rate % factor || 100 % factor) factor--;
  return { all: 100 / factor, swim: rate / factor };
}

function writeSurvey(
  totalOf: "participants" | "swimmers",
  [garam, hanbit, total, gap]: Survey,
): ReasoningCase {
  const whole = totalOf === "participants";
  const a = share(garam);
  const b = share(hanbit);
  const base = whole ? "all" : "swim";
  const other = whole ? "swim" : "all";
  const known = whole ? "설문 참여자" : "수영을 고른 학생";
  const unknown = whole ? "수영을 고른 학생" : "설문 참여자";
  const trials = [];
  for (let first = a[base]; first < total; first += a[base]) {
    if ((total - first) % b[base] !== 0) continue;
    const pair = [first, total - first];
    const converted = [
      (first / a[base]) * a[other],
      ((total - first) / b[base]) * b[other],
    ];
    const votes = whole ? converted : pair;
    trials.push({
      pair,
      converted,
      votes,
      difference: Math.abs(converted[0] - converted[1]),
    });
  }
  const valid = requireResults(trials.filter((t) => t.difference === gap));
  const invalid = trials.find((t) => t.difference !== gap)!;
  const correct = valid.filter(({ votes }) => votes[0] > votes[1]).length;
  const verdict =
    correct === 0
      ? "항상 틀림"
      : correct === valid.length
        ? "항상 맞음"
        : "경우에 따라 다름";
  const answer = `${numbers(
    valid.map((t) => t.votes[0]),
    "명",
  )} (${verdict})`;
  const example = trials[0];
  const before = [];
  for (let first = a[base]; first < example.pair[0]; first += a[base]) {
    before.push(`$${total}-${first}=${total - first}$명`);
  }
  const opening = before.length
    ? `한빛초에 남는 ${before.join(", ")}은 $${b[base]}$명씩 묶으면 나머지가 생긴다. `
    : "";
  const jump = trials[1].pair[0] - example.pair[0];
  const larger = Math.max(a[base], b[base]);
  const smaller = Math.min(a[base], b[base]);
  const multiples = Array.from(
    { length: jump / larger },
    (_, i) => larger * (i + 1),
  );
  const whyJump =
    multiples.length === 1
      ? `$${larger}\\div${smaller}=${larger / smaller}$이므로 두 수의 최소공배수는 $${jump}$이다.`
      : `$${larger}$의 배수를 작은 수부터 ${numbers(multiples)}까지 쓰면 이 중 $${smaller}$의 배수는 $${jump}$뿐이다. 따라서 최소공배수는 $${jump}$이다.`;
  const checks = trials.map(
    ({ pair: [x, y], converted: [s, t], difference }) => {
      const amounts = `가람초 $${x}\\div${a[base]}\\times${a[other]}=${s}$명, 한빛초 $${y}\\div${b[base]}\\times${b[other]}=${t}$명`;
      const result =
        difference === gap
          ? "조건에 맞는다."
          : `$${gap}$명 차이가 되지 않는다.`;
      return `${tuples([[x, y]])}일 때 ${unknown} 수는 ${amounts}이다. 차이는 $${Math.max(s, t)}-${Math.min(s, t)}=${difference}$명이므로 ${result}`;
    },
  );
  const confirm = valid.map(({ pair, converted, votes: [x, y] }) => {
    const [left, right] = whole ? pair : converted;
    const outcome =
      x > y
        ? "가람초가 더 많다."
        : x < y
          ? "한빛초가 더 많다."
          : "두 학교가 같다. 같은 경우에도 지우의 말은 틀리다.";
    return `참여자 수가 ${tuples([[left, right]])}일 때 두 비율은 $\\frac{${x}}{${left}}=${garam}\\%$, $\\frac{${y}}{${right}}=${hanbit}\\%$이고 ${known} 수도 합쳐서 $${pair[0]}+${pair[1]}=${total}$명이다. 수영을 고른 학생 수는 ${tuples([[x, y]])}이므로 ${outcome}`;
  });
  const votes = tuples(valid.map((t) => t.votes));
  const units = tuples([
    [a.all, a.swim],
    [b.all, b.swim],
  ]);
  const wrongConclusion =
    correct !== valid.length
      ? `가람초의 비율이 $${garam}\\%$로 더 높다는 이유만으로 실제 인원도 항상 더 많다고 했다.`
      : `비율만으로는 인원수를 모른다는 이유로 $${gap}$명 차이까지 따져 보지 않고 지우의 말을 판단할 수 없다고 했다.`;

  return {
    parameters: whole
      ? { garam, hanbit, participantSum: total, swimmerGap: gap }
      : { garam, hanbit, swimmerSum: total, participantGap: gap },
    branch: totalOf,
    content: `가람초와 한빛초 학생들이 설문에서 배우고 싶은 운동을 한 가지씩 골랐어요. 수영을 고른 비율은 가람초 띠그래프에 $${garam}\\%$, 한빛초 원그래프에 $${hanbit}\\%$로 표시되어 있어요. 두 비율은 어림하지 않은 값이에요.\n\n두 학교를 합치면 ${known}${whole ? "는" : "은"} $${total}$명이에요. ${unknown} 수는 두 학교가 $${gap}$명 차이 나요.\n\n지우가 “수영을 고른 학생은 가람초가 더 많아.”라고 했어요. 가람초에서 몇 명이 수영을 골랐을까요? 가능한 인원을 모두 찾아 지우의 말이 항상 맞는지, 항상 틀리는지, 경우에 따라 달라지는지 설명하세요.`,
    answer,
    steps: [
      "두 그래프에서 전체는 각각 그 학교의 설문 참여자이다. 학교마다 참여자 수가 다를 수 있으므로 비율의 크기만으로는 실제 인원수를 비교할 수 없다.",
      `수영을 고른 비율을 기약분수로 나타내면 가람초는 $${garam}\\%=\\frac{${garam}}{100}=\\frac{${a.swim}}{${a.all}}$, 한빛초는 $${hanbit}\\%=\\frac{${hanbit}}{100}=\\frac{${b.swim}}{${b.all}}$이다. 수영을 고른 학생 수와 전체 참여자 수의 비를 가장 간단한 자연수의 비로 나타내면 각 기약분수의 분자와 분모의 비가 된다. 따라서 학교별로 분자와 분모에 같은 자연수를 곱한 경우만 살펴보면 된다.`,
      `가람초에서는 참여자 $${a.all}$명당 $${a.swim}$명, 한빛초에서는 참여자 $${b.all}$명당 $${b.swim}$명이 수영을 골랐다. 두 학교에서 ${known}${whole ? "는" : "은"} 모두 $${total}$명이다. 이때 가람초 인원은 $${a[base]}$명씩, 한빛초 인원은 $${b[base]}$명씩 남김없이 묶을 수 있어야 한다.`,
      `가람초 인원을 $${a[base]}$명부터 $${a[base]}$명씩 늘리며 $${total}$명에서 빼 본다. ${opening}가람초가 $${example.pair[0]}$명일 때 처음으로 한빛초의 $${total}-${example.pair[0]}=${example.pair[1]}$명도 묶음에 맞는다.`,
      `합을 그대로 두려면 가람초에 더한 만큼 한빛초에서 빼야 한다. 이때 늘리거나 줄이는 인원은 두 학교에서 모두 묶음으로 나뉘어야 하므로 두 묶음 크기의 공배수이다. ${whyJump}`,
      `가람초 인원을 $${jump}$명씩 늘려 가며 (가람초, 한빛초) 순서로 쓰면 ${tuples(trials.map((t) => t.pair))}뿐이다. 한 번 더 늘리면 한빛초에 한 명도 남길 수 없다.`,
      `각 쌍에서 ${unknown} 수를 구하려면 학교별로 한 묶음의 ${known} 수로 나누어 묶음 수를 구하고, 한 묶음의 ${unknown} 수를 곱한다. 어느 학교가 더 많은지는 정해지지 않았으므로 큰 수에서 작은 수를 뺀다.`,
      ...checks,
      ...confirm,
      `합과 차이에 모두 맞는 경우를 빠짐없이 비교한 결과, 가람초에서 수영을 고른 학생 수와 지우의 말에 대한 판단은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `두 비율을 가장 간단히 나타내어 참여자 수와 수영을 고른 학생 수가 각각 ${units}의 자연수 배인 이유를 밝혔다.`,
        partial: `가람초에서 $${a.all}$명당 $${a.swim}$명이 수영을 고른다는 관계를 바르게 구했다.`,
        alternative: `참여자 수를 한 명씩 늘려 수영을 고른 학생 수가 처음으로 자연수가 되는 때가 각각 $${a.all}$명, $${b.all}$명이고 그 간격으로 되풀이됨을 보였다.`,
        error: `$${garam}\\%$와 $${hanbit}\\%$를 보고 두 학교의 설문 참여자가 각각 $100$명으로 정해져 있다고 보았다.`,
      },
      {
        full: `합이 $${total}$명인 ${known} 수를 빠짐없이 찾고, ${unknown} 수로 바꾸어 차이가 $${gap}$명인 ${tuples(valid.map((t) => t.converted))}만 남겼다.`,
        partial: `${known} 수가 ${tuples([example.pair])}일 때 ${unknown} 수가 ${tuples([example.converted])}임을 구했다.`,
        alternative: `한빛초의 ${unknown} 수를 $${b[other]}$명씩 늘리며 가람초가 $${gap}$명 많거나 적은 두 경우를 각각 ${known} 수로 바꿔 합이 $${total}$명인지 확인했다.`,
        error: `${tuples([invalid.pair])}처럼 합만 맞고 ${unknown} 수의 차이가 $${invalid.difference}$명인 경우를 남겼다.`,
      },
      {
        full: `수영을 고른 인원 ${votes}에서 각 학교의 실제 인원수를 비교해 ‘${verdict}’이라고 판단했다.`,
        partial: `조건에 맞는 한 경우에 가람초에서 수영을 고른 학생이 $${valid[0].votes[0]}$명임을 밝혔지만 두 학교를 비교하지 않았다.`,
        alternative: `각 경우에 수영을 고른 학생 수를 두 학교에서 합한 뒤, 그 절반보다 가람초 인원이 많은지 확인하여 ‘${verdict}’이라는 결론을 얻었다.`,
        error: wrongConclusion,
      },
    ],
  };
}

// Work directly with integer headcounts and the two printed percentages.
// With a known difference of school sizes both directions must be tried.
const solve: ReasoningFamily["solve"] = (content, figure) => {
  const [p, q, participants, selectionGap, selections, schoolGap] = readPrompt(
    content,
    /^가람초와 한빛초 학생들이 설문에서 배우고 싶은 운동을 한 가지씩 골랐어요\. 수영을 고른 비율은 가람초 띠그래프에 \$([1-9]\d?)\\%\$, 한빛초 원그래프에 \$([1-9]\d?)\\%\$로 표시되어 있어요\. 두 비율은 어림하지 않은 값이에요\.\n\n두 학교를 합치면 (?:설문 참여자는 \$([1-9]\d{0,2})\$명이에요\. 수영을 고른 학생 수는 두 학교가 \$([1-9]\d{0,2})\$명|수영을 고른 학생은 \$([1-9]\d{0,2})\$명이에요\. 설문 참여자 수는 두 학교가 \$([1-9]\d{0,2})\$명) 차이 나요\.\n\n지우가 “수영을 고른 학생은 가람초가 더 많아\.”라고 했어요\. 가람초에서 몇 명이 수영을 골랐을까요\? 가능한 인원을 모두 찾아 지우의 말이 항상 맞는지, 항상 틀리는지, 경우에 따라 달라지는지 설명하세요\.$/,
    figure,
  ).map(Number);
  const counts = new Set<number>();
  const conclusions = new Set<boolean>();
  const limit = participants || (100 * selections) / p;
  for (let x = 1; x < limit; x++) {
    const first = (x * p) / 100;
    if (!Number.isInteger(first)) continue;
    for (const y of participants
      ? [participants - x]
      : [x + schoolGap, x - schoolGap]) {
      const second = (y * q) / 100;
      if (y <= 0 || !Number.isInteger(second)) continue;
      if (
        participants
          ? Math.abs(first - second) !== selectionGap
          : first + second !== selections
      )
        continue;
      counts.add(first);
      conclusions.add(first > second);
    }
  }
  const judgement =
    conclusions.size > 1
      ? "경우에 따라 다름"
      : conclusions.has(true)
        ? "항상 맞음"
        : "항상 틀림";
  return `${numbers(requireResults([...counts]), "명")} (${judgement})`;
};

const participants: readonly Survey[] = [
  [20, 15, 105, 7],
  [35, 25, 144, 12],
  [40, 30, 70, 7],
  [75, 45, 112, 12],
  [30, 25, 114, 10],
  [32, 20, 155, 8],
  [20, 12, 135, 5],
  [70, 65, 150, 3],
];
const swimmers: readonly Survey[] = [
  [45, 30, 60, 50],
  [60, 40, 45, 25],
  [70, 40, 88, 55],
  [75, 45, 60, 16],
  [56, 40, 88, 40],
  [75, 40, 26, 19],
  [40, 30, 36, 15],
  [24, 12, 48, 100],
];

export const surveys: ReasoningFamily = {
  id: "reasoning-g6-survey-graphs",
  grade: "초6",
  section: "1-5-5 여러 가지 그래프 비교하기",
  title: "두 학교의 운동 선호도 조사",
  difficulty: "심화중",
  insight:
    "서로 다른 전체에 대한 백분율을 인원수의 묶음으로 바꾸고, 합과 방향을 모르는 차이를 모두 만족하는지 확인해야 실제 인원수를 비교할 수 있다.",
  cases: [
    ...participants.map((row) => writeSurvey("participants", row)),
    ...swimmers.map((row) => writeSurvey("swimmers", row)),
  ],
  solve,
};
