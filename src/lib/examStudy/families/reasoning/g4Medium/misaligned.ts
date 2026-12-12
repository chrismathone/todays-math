import type { ReasoningCase } from "../types";
import { check, mark, medium, read } from "./common";

type Clue = readonly [
  multiplier: number,
  correctPlace: "일" | "십",
  written: number,
  comparison: "곱" | "차" | "부분 곱",
  direction: "크다" | "작다",
  bound: number,
];

// Both mistakes must actually be possible before the comparison is applied.
const clues: readonly Clue[] = [
  [23, "일", 660, "곱", "크다", 4000],
  [32, "일", 810, "곱", "작다", 8000],
  [34, "일", 728, "차", "크다", 3500],
  [42, "일", 726, "차", "작다", 6500],
  [52, "일", 882, "부분 곱", "크다", 9000],
  [13, "일", 612, "부분 곱", "작다", 1800],
  [24, "십", 8460, "곱", "크다", 6000],
  [43, "십", 8680, "곱", "작다", 7000],
  [31, "십", 4080, "차", "크다", 3600],
  [25, "십", 7140, "차", "작다", 3000],
  [21, "십", 5220, "부분 곱", "크다", 200],
  [61, "십", 9240, "부분 곱", "작다", 150],
];

function misaligned([
  multiplier,
  correctPlace,
  written,
  comparison,
  direction,
  bound,
]: Clue): ReasoningCase {
  const ones = correctPlace === "일";
  const other = ones ? "십" : "일";
  const t = Math.floor(multiplier / 10);
  const u = multiplier % 10;
  const kept = ones ? u : t;
  const total = ones ? written : written / 10;
  const both = t + u;
  const test =
    comparison === "곱"
      ? "바른 곱은"
      : comparison === "차"
        ? "바른 두 부분 곱의 차는"
        : `바르게 계산할 때 ${other}의 자리 숫자가 나타내는 값으로 곱한 부분 곱은`;
  const options = [kept, both].map((count, index) => {
    const n = total / count;
    check(Number.isInteger(n) && n >= 100 && n <= 999);
    const high = n * t * 10;
    const low = n * u;
    const product = high + low;
    const difference = high - low;
    const value =
      comparison === "곱"
        ? product
        : comparison === "차"
          ? difference
          : ones
            ? high
            : low;
    const verify =
      comparison === "차"
        ? ` 두 부분 곱의 차는 $${high}-${low}=${difference}$이다.`
        : "";
    return {
      n,
      product,
      value,
      high,
      low,
      omitted: index === 0,
      fits: direction === "크다" ? value > bound : value < bound,
      line: `세 자리 수가 $${n}$이면 $${n}\\times${u}=${low}$이고 $${n}\\times${10 * t}=${high}$이다. 바른 곱은 $${high}+${low}=${product}$이다.${verify}`,
    };
  });
  const valid = options.filter((o) => o.fits);
  check(valid.length === 1);
  const win = valid[0];
  const miss = options.find((o) => !o.fits)!;
  const { n, product, omitted } = win;
  const error = omitted
    ? `${other}의 자리 숫자로 곱한 줄을 빠뜨렸다`
    : `두 줄을 모두 ${correctPlace}의 자리에 맞추었다`;
  const answer = `${error}. 바른 곱은 $${product}$이다.`;
  const redo = omitted
    ? `$${n}\\times${ones ? u : t * 10}=${written}$`
    : ones
      ? `십의 자리 숫자 $${t}$로 곱한 $${n}\\times${t}=${n * t}$을 그대로 더하여 $${n * u}+${n * t}=${written}$`
      : `일의 자리 줄도 $${n * u}\\times10=${n * u * 10}$으로 읽어 $${n * t * 10}+${n * u * 10}=${written}$`;
  return {
    parameters: {
      multiplier,
      correctPlace,
      written,
      comparison,
      direction,
      bound,
    },
    branch: `${other}의 자리 줄을 ${omitted ? "빠뜨린 경우" : "다른 줄에 맞춘 경우"}`,
    content: `어떤 세 자리 수에 $${multiplier}$을 곱하는 세로셈에서 ${correctPlace}의 자리 숫자로 곱한 줄은 바르게 썼다. ${other}의 자리 숫자로 곱한 줄을 빠뜨렸거나, 그 줄의 맨 오른쪽 숫자를 ${correctPlace}의 자리에 맞추어 더했다. 이 실수 하나로 $${written}$을 얻었다.\n\n${test} $${bound}$보다 ${direction}. 어떤 실수를 했는지 밝히고, 바른 곱을 구하여 다른 실수로는 조건을 만족할 수 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `어느 실수를 했어도 남아 있는 줄의 맨 오른쪽 숫자는 모두 ${correctPlace}의 자리에 놓인다. ${ones ? `그러므로 $${written}$이 처음 세 자리 수의 몇 배인지 따져야 한다.` : `$${written}$은 $10$이 $${total}$개인 수이다. 십을 한 묶음으로 세어 묶음 수 $${total}$이 처음 세 자리 수의 몇 배인지 따져야 한다.`}`,
      `${other}의 자리 줄을 빠뜨렸다면 $${kept}$배만 남는다. 따라서 처음 수는 $${total}\\div${kept}=${options[0].n}$이다.`,
      `두 줄을 모두 ${correctPlace}의 자리에 맞추었다면 같은 자리끼리 더하므로 $${t}+${u}=${both}$배가 된다. 이때 처음 수는 $${total}\\div${both}=${options[1].n}$이다. 두 몫은 모두 세 자리 수이다.`,
      ...options.map((o) => o.line),
      `${test} $${bound}$보다 ${direction === "크다" ? "커야" : "작아야"} 한다. $${miss.n}$일 때는 $${miss.value}${direction === "크다" ? "<" : ">"}${bound}$이므로 맞지 않고, $${n}$일 때는 $${win.value}${direction === "크다" ? ">" : "<"}${bound}$이므로 맞는다.`,
      `처음 수를 $${n}$으로 놓고 잘못 계산한 과정을 되짚으면 ${redo}이므로 적어 놓은 결과와도 일치한다.`,
      `따라서 ${answer}`,
    ],
    methods: [
      mark(
        `${correctPlace}의 자리부터 읽은 $${total}$을 $${kept}$배인 경우와 $${both}$배인 경우로 나누어 처음 수 $${options[0].n}$과 $${options[1].n}$을 모두 구한다.`,
        `${other}의 자리 줄이 없으면 $${kept}$배만 남는다고 설명하거나 두 줄이 같은 자리에 있으면 $${both}$배라고 설명한다.`,
        `$${total}$에서 $${kept}$씩 또는 $${both}$씩 덜어 낼 때 몇 번씩 덜어야 남지 않는지 묶어 세어 처음 수를 찾는다.`,
        `두 줄을 ${correctPlace}의 자리에 맞추고도 십의 자리 숫자만 따로 $10$배 하여 더한다.`,
      ),
      mark(
        `두 경우에 비교할 값이 $${win.value}$과 $${miss.value}$임을 보이고 $${bound}$와 비교하여 처음 수를 $${n}$으로 정한다.`,
        `$${n}$의 두 부분 곱 $${win.high}$과 $${win.low}$을 구하지만 다른 경우를 제외하지 않는다.`,
        `두 경우의 바른 세로셈을 직접 써서 비교 조건을 확인하고, 남은 세로셈에 실수를 되풀이하여 $${written}$을 얻는다.`,
        `$${miss.n}$도 잘못 쓴 결과가 $${written}$이라는 이유만으로 바른 후보로 남긴다.`,
      ),
    ],
  };
}

export const misalignedFamily = medium({
  id: "reasoning-g4-misaligned-rows",
  section: "1-3-2 (세 자리 수)×(두 자리 수)의 계산",
  title: "빠뜨린 줄과 자리를 잘못 맞춘 줄",
  insight:
    "잘못된 답에 이르는 두 계산을 각각 거꾸로 풀고, 바른 부분 곱으로 주어진 크기 조건을 다시 판단해야 한다.",
  cases: clues.map(misaligned),
  solve(content, figure) {
    const [m, kept, other, aligned, wrong, clue, place, limit, relation] = read(
      content,
      /^어떤 세 자리 수에 \$([1-9][1-9])\$(?:을|를) 곱하는 세로셈에서 (일|십)의 자리 숫자로 곱한 줄은 바르게 썼다\. (일|십)의 자리 숫자로 곱한 줄을 빠뜨렸거나, 그 줄의 맨 오른쪽 숫자를 (일|십)의 자리에 맞추어 더했다\. 이 실수 하나로 \$([1-9]\d{2,3})\$(?:을|를) 얻었다\.\n\n(바른 곱은|바른 두 부분 곱의 차는|바르게 계산할 때 (일|십)의 자리 숫자가 나타내는 값으로 곱한 부분 곱은) \$([1-9]\d{1,4})\$보다 (크다|작다)\. 어떤 실수를 했는지 밝히고, 바른 곱을 구하여 다른 실수로는 조건을 만족할 수 없는 이유를 설명하시오\.$/,
      figure,
    );
    check(kept !== other && kept === aligned && (!place || place === other));
    // Run both erroneous column layouts forward, without solving by division.
    const matches: string[] = [];
    let possible = 0;
    for (let n = 100; n <= 999; n++) {
      const tensRow = n * Number(m[0]);
      const onesRow = n * Number(m[1]);
      const keptValue = kept === "일" ? onesRow : tensRow * 10;
      const movedValue = kept === "일" ? tensRow : onesRow * 10;
      if (+wrong !== keptValue && +wrong !== keptValue + movedValue) continue;
      possible++;
      const product = n * Number(m);
      const measure = place
        ? product - keptValue
        : clue.includes("차는")
          ? product - onesRow - onesRow
          : product;
      if (relation === "크다" ? measure <= +limit : measure >= +limit) continue;
      const reason =
        +wrong === keptValue
          ? `${other}의 자리 숫자로 곱한 줄을 빠뜨렸다`
          : `두 줄을 모두 ${aligned}의 자리에 맞추었다`;
      matches.push(`${reason}. 바른 곱은 $${product}$이다.`);
    }
    check(possible === 2 && matches.length === 1);
    return matches[0];
  },
});
