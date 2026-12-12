import { sino } from "@/lib/elementary/format";
import type { ReasoningCase } from "../types";
import { range, readPrompt, requireResults, tuples } from "../upper/shared";
import { mark, sixth } from "./common";

type Clues = [pieces: number, result: number];
const named = (sides: number, count: number) =>
  `${sino(sides)}각기둥 $${count}$개`;

function build(sum: boolean, [pieces, result]: Clues): ReasoningCase {
  const bundles = pieces / 5;
  const bound = Math.floor(Math.sqrt(bundles));
  const small = range(1, bound);
  const factors = small.filter((i) => !(bundles % i));
  const misses = small.filter((i) => bundles % i);
  const products = factors.map((i) => `$${i}\\times${bundles / i}$`);
  const pairs = factors
    .flatMap((i) => {
      const j = bundles / i;
      return i === j
        ? [[i, j]]
        : [
            [i, j],
            [j, i],
          ];
    })
    .filter(([n]) => n >= 3)
    .sort(([a], [b]) => a - b);
  const rows = pairs.map(([n, m]) => {
    const faces = n + 2;
    const value = sum ? faces + m : Math.abs(faces - m);
    const operation = sum
      ? `${faces}+${m}`
      : `${Math.max(faces, m)}-${Math.min(faces, m)}`;
    return { n, m, value, expression: `$${operation}=${value}$` };
  });
  const matches = rows.filter((row) => row.value === result);
  const wrong = rows.find((row) => row.value !== result)!;
  const relation = sum ? "합" : "차";
  const answer = matches.map(({ n, m }) => named(n, m)).join(" 또는 ");
  return {
    parameters: { pieces, relation, result },
    branch: sum
      ? "면 수와 모형 수의 합으로 두 순서 찾기"
      : "면 수와 모형 수의 차로 순서 가리기",
    content: `막대와 연결구가 모두 $${pieces}$개 있다. 이 부품으로 모양과 크기가 같은 각기둥 모형을 만들었다. 각 모형의 모서리마다 막대 한 개씩, 꼭짓점마다 연결구 한 개씩을 써서 부품을 남기지 않았다.\n\n한 모형의 면 수와 만든 모형 수의 ${sum ? "합은" : "차는"} $${result}$이다. 가능한 각기둥의 이름과 만든 모형 수를 짝지어 모두 구하고, 빠진 경우가 없는 이유를 설명하시오.`,
    answer,
    steps: [
      "각기둥의 이름은 한 밑면의 변 수로 정해진다. 이 수를 기준으로 한 모형에 필요한 부품 수를 세면 모형을 몇 개 만들 수 있는지도 알 수 있다.",
      "모서리는 두 밑면에 각각 한 밑면의 변 수만큼 있고 두 밑면을 잇는 것도 그만큼 있다. 따라서 막대 수는 한 밑면의 변 수의 $3$배이다. 꼭짓점은 두 밑면에 있으므로 연결구 수는 한 밑면의 변 수의 $2$배이다.",
      `막대 $3$개와 연결구 $2$개를 한 묶음으로 보면 한 모형에는 한 밑면의 변 수만큼의 묶음이 필요하다. 한 묶음은 $3+2=5$개이므로 모두 $${pieces}\\div5=${bundles}$묶음이다. 따라서 한 밑면의 변 수와 모형 수를 곱하면 $${bundles}$이다.`,
      `두 수가 모두 $${bound + 1}$ 이상이면 곱이 $${bound + 1}\\times${bound + 1}=${(bound + 1) ** 2}$ 이상이라 너무 크다. 작은 쪽을 $1$부터 $${bound}$까지 차례로 확인하면 곱이 $${bundles}$인 식은 ${products.join(", ")}이다.${misses.length ? ` ${misses.map((v) => `$${bundles}=${v}\\times${Math.floor(bundles / v)}+${bundles % v}$`).join(", ")}이므로 나머지 수로는 나누어떨어지지 않는다.` : ""}`,
      `두 수의 자리를 바꾸어 놓는 경우도 살피되 밑면의 변은 적어도 $3$개여야 한다. 따라서 (한 밑면의 변 수, 모형 수)는 ${tuples(pairs)} 중 하나이다.`,
      `한 모형의 면은 옆면에 밑면 두 개를 보탠 것이다. 위 순서대로 면 수는 ${rows.map(({ n }) => `$${n}+2=${n + 2}$`).join(", ")}이다. 각 면 수와 해당 모형 수의 ${sum ? "합은" : "차는"} 차례로 ${rows.map((row) => row.expression).join(", ")}이다.`,
      ...matches.map(
        ({ n, m, expression }) =>
          `한 밑면의 변이 $${n}$개인 ${sino(n)}각기둥에는 막대 $${n}\\times3=${n * 3}$개와 연결구 $${n}\\times2=${n * 2}$개가 필요하다. $${m}$개를 만들면 부품은 $(${n * 3}+${n * 2})\\times${m}=${pieces}$개이고 면 수와 모형 수의 ${sum ? "합도" : "차도"} ${expression}이므로 조건에 맞는다.`,
      ),
      `따라서 가능한 경우는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `모서리와 꼭짓점의 수를 각각 한 밑면의 변 수의 $3$배와 $2$배로 세어 전체가 $${bundles}$묶음임을 보인다.`,
        "한 밑면의 변 수를 이용하여 막대 수 또는 연결구 수를 바르게 센다.",
        `막대 $${bundles * 3}$개와 연결구 $${bundles * 2}$개가 필요함을 한 기둥의 위아래와 옆 모서리를 묶어 보인다.`,
        "두 밑면의 꼭짓점을 잇는 모서리를 세지 않아 막대도 연결구와 같은 수만큼 필요하다고 한다.",
      ),
      mark(
        `곱이 $${bundles}$인 수의 짝에서 순서를 구별하고 밑면의 변 수가 $3$ 이상인 것만 남겨 ${tuples(pairs)}을 얻는다.`,
        `곱이 $${bundles}$인 두 수를 찾아 가능한 한 쌍을 쓴다.`,
        `삼각기둥부터 밑면의 변을 하나씩 늘려 부품 $${pieces}$개로 같은 모형을 남김없이 만들 수 있는지 확인한다.`,
        `한 밑면의 변이 $1$개이고 모형이 $${bundles}$개인 짝까지 후보에 넣는다.`,
      ),
      mark(
        `두 밑면을 포함하여 구한 면 수와 모형 수의 ${sum ? "합을" : "차를"} 조사해 $${result}$인 경우를 모두 고르고 부품 수를 검산한다.`,
        `한 모형의 면 수가 한 밑면의 변 수보다 $2$만큼 많음을 적용한다.`,
        `부품 수를 만족하는 각 모형에 밑면 두 개와 옆면을 그려 세고 모형 수와 함께 ${sum ? "합을" : "차를"} 구한다.`,
        `밑면의 변 수가 $${wrong.n}$이고 모형이 $${wrong.m}$개이면 ${sum ? "합이" : "차가"} $${wrong.value}$인데도 부품 수만 보고 고른다.`,
      ),
    ],
  };
}

export const framesFamily = sixth({
  id: "reasoning-g6-prism-frames",
  section: "1-2-2 각기둥의 이름과 구성 요소",
  title: "부품을 남기지 않고 만든 각기둥 모형",
  insight:
    "각기둥의 모서리와 꼭짓점을 한 밑면의 변 수에 맞추어 묶고, 곱을 이루는 두 수의 역할을 바꾸어 보며 면 수에 대한 단서로 가능한 모형을 가려야 한다.",
  cases: [
    ...(
      [
        [60, 9],
        [75, 10],
        [100, 11],
        [105, 12],
        [140, 13],
        [160, 14],
        [175, 14],
        [225, 16],
      ] satisfies Clues[]
    ).map((c) => build(true, c)),
    ...(
      [
        [80, 2],
        [90, 1],
        [70, 7],
        [135, 4],
        [120, 4],
        [165, 10],
        [195, 8],
        [220, 5],
      ] satisfies Clues[]
    ).map((c) => build(false, c)),
  ],
  solve(content, figure) {
    const [total, rule, value] = readPrompt(
      content,
      /^막대와 연결구가 모두 \$([1-9]\d{1,2})\$개 있다\. 이 부품으로 모양과 크기가 같은 각기둥 모형을 만들었다\. 각 모형의 모서리마다 막대 한 개씩, 꼭짓점마다 연결구 한 개씩을 써서 부품을 남기지 않았다\.\n\n한 모형의 면 수와 만든 모형 수의 (합은|차는) \$([1-9]\d?)\$이다\. 가능한 각기둥의 이름과 만든 모형 수를 짝지어 모두 구하고, 빠진 경우가 없는 이유를 설명하시오\.$/,
      figure,
    );
    // Grow a model one side at a time and repeatedly consume actual stock.
    const answers: string[] = [];
    for (let n = 3; n <= Number(total); n++) {
      const rods = n + n + n,
        connectors = n + n;
      if (rods + connectors > Number(total)) break;
      let stock = Number(total),
        count = 0;
      while (stock >= rods + connectors) {
        stock -= rods + connectors;
        count++;
      }
      if (stock) continue;
      const faces = n + 2;
      if (
        rule === "합은"
          ? faces + count === Number(value)
          : faces === count + Number(value) || count === faces + Number(value)
      )
        answers.push(named(n, count));
    }
    return requireResults(answers).join(" 또는 ");
  },
});
