import type { ReasoningCase } from "../types";
import { gcd } from "../middle/shared";
import { fraction, mark, medium, read } from "./common";

const measurements = [
  [6, 12, 14, "표시", 6, "긴 변 제외"],
  [12, 15, 21, "표시", 20, "확대"],
  [10, 15, 20, "표시", 12, "축소"],
  [6, 10, 12, "표시", 6, "자연수"],
  [6, 21, 24, "합", 30, "긴 변 제외"],
  [12, 15, 24, "합", 36, "확대"],
  [8, 20, 24, "합", 33, "축소"],
  [6, 10, 14, "합", 24, "자연수"],
  [6, 8, 9, "차", 3, "긴 변 제외"],
  [8, 12, 14, "차", 6, "확대"],
  [8, 16, 20, "차", 6, "축소"],
  [5, 6, 9, "차", 6, "자연수"],
] as const;
const intro = "삼각형 가와 닮은 삼각형 나의 한 변에만 별표를 했다";
const ask =
  "가능한 가와 나의 닮음비를 모두 구하고, 각각 나의 세 변의 길이를 짧은 것부터 써서 조건에 맞는지 확인한 뒤 다른 경우가 없는 이유를 설명하시오";

function make([
  a,
  b,
  c,
  record,
  p,
  rule,
]: (typeof measurements)[number]): ReasoningCase {
  const sides = [a, b, c];
  const fact =
    record === "표시"
      ? "별표가 있는 변의 길이"
      : record === "합"
        ? "별표가 없는 두 변의 길이의 합"
        : "별표가 없는 두 변의 길이의 차";
  const condition =
    rule === "긴 변 제외"
      ? "나의 가장 긴 변에는 별표가 없다"
      : rule === "자연수"
        ? "나의 세 변의 길이는 모두 자연수이다"
        : `삼각형 나는 가를 ${rule}한 것으로 대응변의 길이가 모두 가보다 ${rule === "확대" ? "길다" : "짧다"}`;
  const relation =
    record === "표시"
      ? "별표가 있는 변의 길이로 두 삼각형의 대응변의 비를 구하면 된다."
      : `대응변의 길이가 모두 같은 배로 변하므로 두 변의 길이의 ${record === "합" ? "합도" : "차도"} 같은 배로 변한다. 두 길이 $x$, $y$에서 $x>y$이고 길이가 각각 양수 $k$배가 되면 $kx${record === "합" ? "+" : "-"}ky=k(x${record === "합" ? "+" : "-"}y)$이기 때문이다.`;
  const reasoning: string[] = [],
    answers: string[] = [];
  const checks: string[] = [];
  for (const [i, side] of sides.entries()) {
    const [u, v] = sides.filter((s) => s !== side);
    const d = record === "표시" ? side : record === "합" ? u + v : v - u;
    const scale = fraction(p, d);
    const divisor = gcd(p, d);
    const ratio = `${d / divisor}:${p / divisor}`;
    const calculation =
      record === "표시"
        ? `$${side}$`
        : record === "합"
          ? `$${u}+${v}=${d}$`
          : `$${v}-${u}=${d}$`;
    const start = `별표가 있는 변이 삼각형 가에서 길이가 $${side}$인 변에 대응하면 가에서 ${fact}에 해당하는 값은 ${calculation}이다. 따라서 가와 나의 닮음비는 $${d}:${p}${divisor > 1 ? `=${ratio}` : ""}$이다.`;
    const reject =
      rule === "긴 변 제외" && i === 2
        ? "가장 긴 변끼리 대응하므로 나의 가장 긴 변에 별표가 생겨 조건에 맞지 않는다."
        : (rule === "확대" && p <= d) || (rule === "축소" && p >= d)
          ? `이때 대응변의 길이는 ${p === d ? "그대로이다" : p < d ? "오히려 짧아진다" : "오히려 길어진다"}. 그러므로 ${rule} 조건에 맞지 않는다.`
          : null;
    if (reject) {
      reasoning.push(`${start} ${reject}`);
      continue;
    }
    const invalid = sides.find((s) => (s * p) % d !== 0);
    if (rule === "자연수" && invalid !== undefined) {
      reasoning.push(
        `${start} 길이 $${invalid}$인 변이 $${invalid}\\times ${scale}=${fraction(invalid * p, d)}$인 변에 대응하므로 세 변의 길이가 모두 자연수일 수 없다.`,
      );
      continue;
    }
    const lengths = sides.map((s) => (s * p) / d);
    const triple = `$(${lengths.join(",")})$`;
    const computations = sides.map(
      (s, index) => `$${s}\\times ${scale}=${lengths[index]}$`,
    );
    reasoning.push(
      `${start} ${d === p ? "두 삼각형의 크기가 같으므로 세 변의 길이는 그대로" : `가의 세 변의 길이에 각각 $${scale}$을 곱하면 ${computations.join(", ")}이므로 나의 세 변의 길이는`} ${triple}이다.`,
    );
    const [small, big] = lengths.filter((_, index) => index !== i);
    checks.push(
      record === "표시"
        ? `${triple}에서 ${["가장 짧은", "가운데 길이의", "가장 긴"][i]} 변의 길이는 $${lengths[i]}$이다`
        : `${triple}에서 별표가 없는 두 변의 길이의 ${record === "합" ? `합은 $${small}+${big}=${p}$` : `차는 $${big}-${small}=${p}$`}이다`,
    );
    answers.push(`$${ratio}$일 때 ${triple}`);
  }
  const answer = answers.join(", ");
  return {
    parameters: { a, b, c, record, p, rule },
    branch:
      record === "표시"
        ? "표시한 한 변으로 비교"
        : record === "합"
          ? "표시하지 않은 두 변의 합으로 비교"
          : "표시하지 않은 두 변의 차로 비교",
    content: `삼각형 가의 세 변의 길이는 $${a}$, $${b}$, $${c}$이다. ${intro}. 나에서 ${fact}${record === "합" ? "은" : "는"} $${p}$이다. ${condition}. ${ask}.`,
    answer,
    steps: [
      "닮은 두 삼각형에서는 대응변의 길이의 비가 같다. 따라서 변의 길이 순서도 그대로이다. 별표가 어느 변에 대응하는지 주어지지 않았으므로 짧은 변, 가운데 길이의 변, 긴 변으로 나눈다.",
      relation,
      ...reasoning,
      `${checks.join(". ")}. 모두 가의 세 변을 같은 비율로 바꾸어 얻었으므로 실제로 가와 닮은 삼각형을 만들 수 있다.`,
      `별표가 있을 수 있는 세 변을 모두 조사했고, 매번 닮음비가 하나로 정해진다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `별표에 대응하는 변을 $${a}$, $${b}$, $${c}$로 나누고 ${fact}의 비가 닮음비인 이유를 밝혔다.`,
        `별표에 대응하는 변이 하나로 정해지지 않을 수 있음을 지적했다.`,
        `나의 세 변의 길이를 $${a}x$, $${b}x$, $${c}x$로 두고 표시할 변에 따라 식을 나누었다.`,
        record === "표시"
          ? "표시된 변이 반드시 가장 짧은 변이라고 가정했다."
          : `두 변의 ${record}인 $${p}$을 한 변의 길이로 보았다.`,
      ),
      mark(
        `각 대응에서 가와 나 순으로 비를 구하고 ‘${condition}’라는 조건을 적용해 후보를 가렸다.`,
        `한 대응에서 $${p}$에 해당하는 가의 값을 구하고 닮음비를 세웠다.`,
        `나의 각 길이에 얼마를 곱하면 가의 길이가 되는지 거꾸로 구해 각 조건과 맞는지 판단했다.`,
        rule === "자연수"
          ? "세 변이 자연수라는 것을 배율도 반드시 자연수라는 뜻으로 해석했다."
          : rule === "긴 변 제외"
            ? "길이의 순서가 바뀔 수 있다고 보고 가장 긴 변에도 표시했다."
            : `나와 가의 비를 가와 나의 비로 잘못 읽어 ${rule} 방향을 잘못 정했다.`,
      ),
      mark(
        `남은 ${answers.length === 1 ? "한" : "두"} 경우에서 세 길이를 구하고 ${fact}${record === "합" ? "과" : "와"} 실제 닮음을 확인했다.`,
        `남은 경우 중 하나에서 나의 세 변의 길이를 모두 구했다.`,
        `얻은 세 길이를 각각 가의 세 변과 비교해 같은 비임을 확인하고 별표를 직접 붙여 $${p}$을 확인했다.`,
        "한 변의 비만 맞추고 다른 두 변에는 길이의 차를 그대로 더했다.",
      ),
    ],
  };
}

export const markedTriangle = medium({
  id: "reasoning-m2-marked-triangle",
  section: "닮은 도형",
  title: "별표를 붙인 변의 자리로 가능한 닮음비 찾기",
  insight:
    "표시한 변에 어느 변이 대응하는지에 따라 같은 기록으로 서로 다른 닮음비가 나온다. 길이의 순서와 추가 조건을 함께 확인해야 한다.",
  cases: measurements.map(make),
  solve(content, figure) {
    const [[a, b, c], , [label, reading], [condition]] = read(
      content,
      figure,
      /삼각형 가의 세 변의 길이는 \$(\d{1,2})\$, \$(\d{1,2})\$, \$(\d{1,2})\$이다/,
      intro,
      /나에서 (별표가 있는 변의 길이는|별표가 없는 두 변의 길이의 합은|별표가 없는 두 변의 길이의 차는) \$(\d{1,2})\$이다/,
      /(나의 가장 긴 변에는 별표가 없다|나의 세 변의 길이는 모두 자연수이다|삼각형 나는 가를 확대한 것으로 대응변의 길이가 모두 가보다 길다|삼각형 나는 가를 축소한 것으로 대응변의 길이가 모두 가보다 짧다)/,
      ask,
    );
    const original = [a, b, c].map(Number).sort((x, y) => x - y);
    const [short, middle, long] = original;
    if (short + middle <= long) throw Error("세 변의 길이를 확인하세요.");
    // The reading is a positive integer. In lowest terms the numerator
    // of copy/original divides this reading and the denominator divides a
    // side, sum or difference of sides. Search this grid by cross products.
    const allowed = new Map<number, string>();
    const p = Number(reading);
    for (let top = 1; top <= p; top++) {
      if (p % top !== 0) continue;
      for (let bottom = 1; bottom <= middle + long; bottom++) {
        if (gcd(top, bottom) !== 1) continue;
        if (condition.includes("확대") && top <= bottom) continue;
        if (condition.includes("축소") && top >= bottom) continue;
        const scaled = original.map((s) => s * top);
        if (condition.includes("자연수") && scaled.some((s) => s % bottom))
          continue;
        for (let position = 0; position < 3; position++) {
          if (original[position] === long && condition.includes("별표"))
            continue;
          const x = scaled[(position + 1) % 3],
            y = scaled[(position + 2) % 3];
          const actual = label.endsWith("합은")
            ? x + y
            : label.endsWith("차는")
              ? Math.abs(x - y)
              : scaled[position];
          if (actual !== p * bottom) continue;
          allowed.set(
            position,
            `$${bottom}:${top}$일 때 $(${scaled.map((v) => fraction(v, bottom)).join(",")})$`,
          );
        }
      }
    }
    if (!allowed.size) throw Error("가능한 닮음비가 없습니다.");
    return [
      ...new Set(
        [...allowed].sort(([i], [j]) => i - j).map(([, value]) => value),
      ),
    ].join(", ");
  },
});
