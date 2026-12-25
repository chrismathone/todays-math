import { eulReul, euroRo } from "../../../../middle/m2Josa";
import type { ReasoningFamily } from "../types";
import { carry, fail, fracTex, gcd, m, mark, need, type Case } from "./shared";

/**
 * M2-130 — 사 온 물건 가운데 일부를 팔 수 없게 되었을 때 나머지를 팔아 이익을 얻는 판매 가격의 최솟값.
 * 판매 가격은 «10원 단위»로 정한다고 발문에 적어 답이 갈리지 않게 한다. 부등식의 해가 10원 단위로 떨어지지 않아
 * 올려야 하는 까닭을 기준에 두고, 부등식을 맞게 푼 뒤 올림만 틀린 답은 이 기준에서 한 번만 깎는다.
 */
const ITEMS = [
  { name: "컵", cnt: "개", verb: "깨져서", topic: "은", subj: "이" },
  { name: "사과", cnt: "개", verb: "상해서", topic: "는", subj: "가" },
  { name: "공책", cnt: "권", verb: "찢어져서", topic: "은", subj: "이" },
  { name: "달걀", cnt: "개", verb: "깨져서", topic: "은", subj: "이" },
] as const;

/** loss: 팔 수 없는 개수(count) 또는 백분율(rate) · goal: 이익률(%) 또는 이익 금액(원) */
type Spec = {
  item: number;
  N: number;
  c: number;
  loss: "count" | "rate";
  L: number;
  goal: "pct" | "won";
  G: number;
};
const SPECS: readonly Spec[] = [
  { item: 0, N: 160, c: 600, loss: "count", L: 15, goal: "pct", G: 20 }, // 800원
  { item: 1, N: 450, c: 180, loss: "rate", L: 4, goal: "pct", G: 25 }, // 240원
  { item: 2, N: 240, c: 700, loss: "count", L: 12, goal: "won", G: 30000 }, // 870원
  { item: 3, N: 600, c: 250, loss: "rate", L: 5, goal: "won", G: 40000 }, // 340원
];
const BRANCH = [
  "팔 수 없는 개수 · 이익률",
  "팔 수 없는 비율 · 이익률",
  "팔 수 없는 개수 · 이익 금액",
  "팔 수 없는 비율 · 이익 금액",
];

const objectOf = (cnt: string) => (cnt === "권" ? "을" : "를");
const subjectOf = (cnt: string) => (cnt === "권" ? "이" : "가");

function prompt(s: Spec): string {
  const it = ITEMS[s.item]!;
  const lost =
    s.loss === "count"
      ? m`$${s.L}$${it.cnt}${subjectOf(it.cnt)}`
      : m`$${s.L}\,\%$가`;
  const goal =
    s.goal === "pct"
      ? m`전체 구입 금액의 $${s.G}\,\%$ 이상의 이익`
      : m`$${s.G}$원 이상의 이익`;
  return m`어느 가게에서 ${it.name} $${s.N}$${it.cnt}${objectOf(it.cnt)} 한 ${it.cnt}에 $${s.c}$원씩 사 왔는데, 그중 ${lost} ${it.verb} 팔 수 없게 되었다. 나머지를 모두 같은 가격에 팔아 ${goal}을 얻으려고 한다. 판매 가격을 $10$원 단위로 정할 때, 한 ${it.cnt}의 판매 가격은 적어도 몇 원으로 정해야 하는지 구하고, 그 가격으로 정한 까닭을 설명하시오.`;
}
const PATTERN =
  /^어느 가게에서 (\S+) \$(\d+)\$(개|권)[을를] 한 (?:개|권)에 \$(\d+)\$원씩 사 왔는데, 그중 (?:\$(\d+)\$(?:개|권)[이가]|\$(\d+)\\,\\%\$가) \S+ 팔 수 없게 되었다\. 나머지를 모두 같은 가격에 팔아 (?:전체 구입 금액의 \$(\d+)\\,\\%\$|\$(\d+)\$원) 이상의 이익을 얻으려고 한다\. 판매 가격을 \$10\$원 단위로 정할 때, 한 (?:개|권)의 판매 가격은 적어도 몇 원으로 정해야 하는지 구하고, 그 가격으로 정한 까닭을 설명하시오\.$/;

function read(content: string): Spec {
  const g = PATTERN.exec(content);
  need(!!g);
  const item = ITEMS.findIndex((x) => x.name === g![1] && x.cnt === g![3]);
  need(item >= 0);
  const spec: Spec = {
    item,
    N: Number(g![2]),
    c: Number(g![4]),
    loss: g![5] ? "count" : "rate",
    L: Number(g![5] ?? g![6]),
    goal: g![7] ? "pct" : "won",
    G: Number(g![7] ?? g![8]),
  };
  need(content === prompt(spec));
  need(spec.N > 0 && spec.c > 0 && spec.L > 0 && spec.G > 0);
  return spec;
}

function amounts(s: Spec) {
  const k = s.loss === "count" ? s.L : (s.N * s.L) / 100;
  if (!Number.isInteger(k) || k >= s.N) fail();
  const n = s.N - k;
  const cost = s.N * s.c;
  const profit = s.goal === "pct" ? (cost * s.G) / 100 : s.G;
  if (!Number.isInteger(profit)) fail();
  return { k, n, cost, profit, need: cost + profit };
}

/**
 * 경계 `p/q` 의 소수 표기 — 끝나는 소수(기약분수의 분모가 2 와 5 만)면 끝까지 쓰고 줄임표를 붙이지 않는다.
 * 끝나지 않으면 소수 첫째 자리까지 내려 쓰고 `\cdots` 를 붙인다. `last` 는 조사를 고를 끝자리 수.
 */
export function boundaryDecimal(
  p: number,
  q: number,
): { tex: string; last: number; finite: boolean } {
  const g = gcd(p, q);
  let d = q / g;
  let twos = 0;
  let fives = 0;
  while (d % 2 === 0) ((d /= 2), (twos += 1));
  while (d % 5 === 0) ((d /= 5), (fives += 1));
  if (d === 1) {
    const places = Math.max(twos, fives);
    const scaled = (p * 10 ** places) / q;
    const whole = Math.floor(scaled / 10 ** places);
    const frac = String(scaled % 10 ** places).padStart(places, "0");
    const tex = places ? `${whole}.${frac}` : String(whole);
    return { tex, last: Number(tex.slice(-1)), finite: true };
  }
  const tenth = Math.floor((p * 10) / q);
  const tex = `${Math.floor(tenth / 10)}.${tenth % 10}\\cdots`;
  return { tex, last: tenth % 10, finite: false };
}

function make(spec: Spec, i: number): Case {
  const it = ITEMS[spec.item]!;
  const { k, n, cost, profit, need: total } = amounts(spec);
  if (total % n === 0) fail(); // 나누어떨어지면 올릴 까닭이 없다
  const q = total / n;
  const ans = Math.ceil(q / 10) * 10;
  if (ans - q < 1) fail(); // 경계가 10원 단위 바로 아래면 올림이 드러나지 않는다
  const below = ans - 10;
  const g = gcd(total, n);
  const qTex = fracTex(total, n);
  const { tex: dec, last: decLast } = boundaryDecimal(total, n);
  const sold =
    spec.loss === "count"
      ? m`팔 수 있는 ${it.name}${it.topic} $${spec.N}-${k}=${n}$(${it.cnt})이다.`
      : m`팔 수 없는 ${it.name}${it.topic} $${spec.N}\times \dfrac{${spec.L}}{100}=${k}$(${it.cnt})이므로 팔 수 있는 ${it.name}${it.topic} $${spec.N}-${k}=${n}$(${it.cnt})이다.`;
  const needText =
    spec.goal === "pct"
      ? m`$${cost}\times \dfrac{${100 + spec.G}}{100}=${total}$(원)`
      : m`$${cost}+${spec.G}=${total}$(원)`;
  return {
    parameters: { ...spec },
    branch: BRANCH[i]!,
    content: prompt(spec),
    answer: m`$${ans}$원`,
    steps: [
      sold,
      m`전체 구입 금액은 $${spec.N}\times ${spec.c}=${cost}$(원)이므로 판매 금액이 ${needText} 이상이어야 한다.`,
      m`한 ${it.cnt}의 판매 가격을 $x$원이라 하면 $${n}x\ge ${total}$이므로 $x\ge ${qTex}=${dec}$이다.`,
      m`판매 가격은 이 해 가운데 $10$원 단위인 값이어야 한다. $${below}$원이면 $${n}\times ${below}=${n * below}$${euroRo(n * below)} $${total}$원보다 적어 이익이 모자라고, $${ans}$원이면 $${n}\times ${ans}=${n * ans}$${euroRo(n * ans)} $${total}$원 이상이다.`,
      m`따라서 판매 가격은 적어도 $${ans}$원으로 정해야 한다.`,
    ],
    methods: [
      mark(
        m`팔 수 있는 ${it.name}${it.subj} $${n}$${it.cnt}이고 판매 금액이 $${total}$원 이상이어야 함을 밝혀 부등식 $${n}x\ge ${total}$${eulReul(total)} 세운다.`,
        m`부등식의 꼴은 바르나 팔 수 있는 ${it.name}의 수와 필요한 판매 금액 가운데 하나를 잘못 구했다.`,
        m`이익을 따로 두어 $${n}x-${cost}\ge ${profit}$${euroRo(profit)} 세워도 된다.`,
        m`팔 수 없는 $${k}$${it.cnt}${objectOf(it.cnt)} 빼지 않고 $${spec.N}x\ge ${total}$${euroRo(total)} 식을 세웠다.`,
      ),
      mark(
        m`부등식을 풀어 $x\ge ${qTex}$${eulReul(total / g)} 얻고, $10$원 단위 가격 가운데 이 해에 드는 가장 작은 값이 $${ans}$원이며 $${below}$원이면 이익이 모자람을 밝힌다.`,
        carry(
          m`부등식은 바르게 풀었으나 $10$원 단위 가격을 정하는 까닭을 쓰지 않았다. 까닭을 쓰고 마지막 올림만 틀려 $${below}$원이라 한 답안은 답의 점수에서만 빼고 이 기준의 점수는 모두 준다.`,
        ),
        m`$10$원 단위 가격을 차례로 대어 판매 금액이 처음으로 $${total}$원 이상이 되는 값을 찾아도 된다.`,
        m`부등식의 해의 경계 $${dec}$${eulReul(decLast)} $10$원 단위로 바꾸지 않고 그대로 답했다.`,
      ),
    ],
  };
}

export const sellPriceReasoning: ReasoningFamily = {
  id: "reasoning-m2-gap4-unsellable-sale-price",
  grade: "중2",
  section: "일차부등식의 활용(수, 평균, 정가)",
  directSelectionOnly: true,
  title: "팔 수 없는 것을 뺀 판매 가격을 10원 단위로 정하기",
  difficulty: "응용",
  insight:
    "팔 수 있는 개수와 필요한 판매 금액으로 일차부등식을 세워 풀고, 해가 $10$원 단위로 떨어지지 않으면 해에 드는 $10$원 단위 값 가운데 가장 작은 것으로 올려 정한다.",
  cases: SPECS.map(make),
  solve(content, figure) {
    need(!figure);
    const s = read(content);
    const k = s.loss === "count" ? s.L : (s.N * s.L) / 100;
    need(Number.isInteger(k) && k < s.N);
    const sell = s.N - k;
    const cost = s.N * s.c;
    const goal = s.goal === "pct" ? cost + (cost * s.G) / 100 : cost + s.G;
    // 10원 단위 가격을 차례로 대어 본다
    for (let x = 10; x <= 1000000; x += 10)
      if (sell * x >= goal) return m`$${x}$원`;
    return fail();
  },
  methodEvidence(content) {
    const s = read(content);
    const { n, need: total } = amounts(s);
    return [[m`${n}x\ge ${total}`], [m`x\ge ${fracTex(total, n)}`]];
  },
};
