import { eulReul, iGa } from "../../../../middle/m2Josa";
import type { ReasoningFamily } from "../types";
import { carry, fail, m, mark, need, unit, type Case } from "./shared";

/**
 * M2-125 — 소금물에 물을 넣거나 소금물을 끓여 물을 증발시킬 때 농도의 조건을 일차부등식으로 세운다.
 * 단답은 «물을 1분에 몇 g씩 넣을 때 몇 분 후»만 묻고, 여기는 넣는 양 · 증발하는 양 · 증발하는 시간까지 넓혀
 * 소금의 양이 그대로인 까닭을 쓰게 한다. 경계가 되는 값은 모두 자연수로 떨어진다(시험이 본다).
 */
type Kind = "addTime" | "addAmount" | "boilAmount" | "boilTime";
type Spec = { kind: Kind; c0: number; W: number; rate: number; c1: number };
const SPECS: readonly Spec[] = [
  { kind: "addTime", c0: 14, W: 350, rate: 35, c1: 5 }, // 18분
  { kind: "boilAmount", c0: 6, W: 500, rate: 0, c1: 10 }, // 200 g
  { kind: "addAmount", c0: 8, W: 250, rate: 0, c1: 5 }, // 150 g
  { kind: "boilTime", c0: 4, W: 600, rate: 20, c1: 6 }, // 10분
];
const BRANCH: Record<Kind, string> = {
  addTime: "물을 일정하게 넣는 시간 · 농도 이하",
  addAmount: "넣는 물의 양 · 농도 이하",
  boilAmount: "증발시키는 물의 양 · 농도 이상",
  boilTime: "물이 일정하게 증발하는 시간 · 농도 이상",
};

const G = (n: number | string) => unit(n, "g");
const PCT = (n: number) => m`${n}\,\%`;
const isAdd = (k: Kind) => k === "addTime" || k === "addAmount";
const isTime = (k: Kind) => k === "addTime" || k === "boilTime";
const TAIL = "부등식을 세울 때 소금의 양을 그대로 둔 까닭을 설명하시오.";

function prompt({ kind, c0, W, rate, c1 }: Spec): string {
  const head = m`농도가 $${PCT(c0)}$인 소금물이 $${G(W)}$ 있다.`;
  if (kind === "addTime")
    return m`${head} 여기에 물을 $1$분에 $${G(rate)}$씩 넣을 때, 소금물의 농도가 $${PCT(c1)}$ 이하가 되는 것은 물을 넣기 시작한 지 적어도 몇 분 후부터인지 구하고, ${TAIL}`;
  if (kind === "boilTime")
    return m`${head} 이 소금물을 끓이면 물이 $1$분에 $${G(rate)}$씩 증발할 때, 소금물의 농도가 $${PCT(c1)}$ 이상이 되는 것은 끓이기 시작한 지 적어도 몇 분 후부터인지 구하고, ${TAIL}`;
  if (kind === "addAmount")
    return m`${head} 여기에 물을 넣어 소금물의 농도가 $${PCT(c1)}$ 이하가 되게 하려면 물을 적어도 몇 $\mathrm{g}$ 넣어야 하는지 구하고, ${TAIL}`;
  return m`${head} 이 소금물에서 물을 증발시켜 소금물의 농도가 $${PCT(c1)}$ 이상이 되게 하려면 물을 적어도 몇 $\mathrm{g}$ 증발시켜야 하는지 구하고, ${TAIL}`;
}
const HEAD = String.raw`^농도가 \$(\d+)\\,\\%\$인 소금물이 \$(\d+)\\,\\mathrm\{g\}\$ 있다\. `;
const PATTERNS: Record<Kind, RegExp> = {
  addTime: new RegExp(
    HEAD +
      String.raw`여기에 물을 \$1\$분에 \$(\d+)\\,\\mathrm\{g\}\$씩 넣을 때, 소금물의 농도가 \$(\d+)\\,\\%\$ 이하가 되는 것은 `,
  ),
  boilTime: new RegExp(
    HEAD +
      String.raw`이 소금물을 끓이면 물이 \$1\$분에 \$(\d+)\\,\\mathrm\{g\}\$씩 증발할 때, 소금물의 농도가 \$(\d+)\\,\\%\$ 이상이 되는 것은 `,
  ),
  addAmount: new RegExp(
    HEAD +
      String.raw`여기에 물을 넣어 소금물의 농도가 \$(\d+)\\,\\%\$ 이하가 되게 하려면 `,
  ),
  boilAmount: new RegExp(
    HEAD +
      String.raw`이 소금물에서 물을 증발시켜 소금물의 농도가 \$(\d+)\\,\\%\$ 이상이 되게 하려면 `,
  ),
};

function read(content: string): Spec {
  for (const kind of Object.keys(PATTERNS) as Kind[]) {
    const hit = PATTERNS[kind].exec(content);
    if (!hit) continue;
    const n = hit.slice(1).map(Number);
    const spec: Spec = isTime(kind)
      ? { kind, c0: n[0]!, W: n[1]!, rate: n[2]!, c1: n[3]! }
      : { kind, c0: n[0]!, W: n[1]!, rate: 0, c1: n[2]! };
    need(content === prompt(spec));
    need(spec.c0 > 0 && spec.c1 > 0 && spec.c0 < 100 && spec.c1 < 100);
    need(isAdd(kind) ? spec.c1 < spec.c0 : spec.c1 > spec.c0);
    return spec;
  }
  return fail();
}

/** 소금의 양 · 경계 — 부등식 $100s\le c_1(W\pm …)$ 의 해 */
function bound({ kind, c0, W, rate, c1 }: Spec) {
  const s100 = c0 * W; // 100 × 소금의 양
  const step = isTime(kind) ? rate : 1;
  // 넣을 때: 100s ≤ c1(W + step·x) → c1·step·x ≥ 100s − c1W
  // 뺄 때:  100s ≥ c1(W − step·x) → c1·step·x ≥ c1W − 100s
  const left = c1 * step;
  const right = isAdd(kind) ? s100 - c1 * W : c1 * W - s100;
  return { s100, step, left, right };
}

function make(spec: Spec, i: number): Case {
  const { kind, c0, W, rate, c1 } = spec;
  const { s100, step, left, right } = bound(spec);
  if (s100 % 100 !== 0 || right <= 0 || right % left !== 0) fail();
  const s = s100 / 100;
  const k = right / left;
  if (!isAdd(kind) && step * k >= W) fail();
  const add = isAdd(kind);
  const time = isTime(kind);
  const what = time ? m`${k}` : G(k);
  const answer = time ? m`$${k}$분` : m`$${G(k)}$`;
  const amount = add
    ? time
      ? m`(${W}+${rate}x)`
      : m`(${W}+x)`
    : time
      ? m`(${W}-${rate}x)`
      : m`(${W}-x)`;
  const xIs = time
    ? add
      ? "물을 넣기 시작한 지 $x$분 후"
      : "끓이기 시작한 지 $x$분 후"
    : add
      ? "물을 $x\\,\\mathrm{g}$ 넣으면"
      : "물을 $x\\,\\mathrm{g}$ 증발시키면";
  const sign = add ? "\\le" : "\\ge";
  const ineq = m`${s}${sign} \dfrac{${c1}}{100}\times ${amount}`;
  const expanded = add
    ? m`${s100}\le ${c1 * W}+${left}x`
    : m`${s100}\ge ${c1 * W}-${left}x`;
  const change = add ? "넣은 물만큼 늘어" : "증발한 물만큼 줄어";
  const kept = add
    ? "물을 넣어도 소금은 늘거나 줄지 않으므로"
    : "물이 증발해도 소금은 함께 날아가지 않으므로";
  const conclusion = time
    ? m`따라서 ${add ? "물을 넣기" : "끓이기"} 시작한 지 적어도 $${k}$분 후부터이다.`
    : m`따라서 물을 적어도 $${G(k)}$ ${add ? "넣어야" : "증발시켜야"} 한다.`;
  return {
    parameters: { kind, c0, W, rate, c1 },
    branch: BRANCH[kind],
    content: prompt(spec),
    answer,
    steps: [
      m`처음 소금물에 들어 있는 소금의 양은 $\dfrac{${c0}}{100}\times ${W}=${s}$이므로 $${G(s)}$이다.`,
      m`${kept} 소금의 양은 $${G(s)}$ 그대로이고, 소금물의 양만 ${change} ${xIs} 소금물의 양은 $${G(amount)}$이다.`,
      m`농도가 $${PCT(c1)}$ ${add ? "이하" : "이상"}이려면 소금 $${G(s)}$이 소금물의 $\dfrac{${c1}}{100}$ ${add ? "이하" : "이상"}이어야 하므로 $${ineq}$이다.`,
      m`양변에 $100$을 곱하면 $${expanded}$, $${left}x\ge ${right}$이므로 $x\ge ${k}$이다.`,
      conclusion,
    ],
    methods: [
      mark(
        m`물을 ${add ? "넣어도" : "증발시켜도"} 소금의 양 $${G(s)}$은 그대로이고 소금물의 양만 $${G(amount)}$으로 바뀜을 밝혀 부등식 $${ineq}$를 세운다.`,
        m`소금의 양이 그대로인 까닭과 부등식 가운데 하나만 바르게 썼다.`,
        m`농도의 식 $\dfrac{${s}}{${amount.slice(1, -1)}}\times 100${sign} ${c1}$${eulReul(c1)} 세운 뒤 양변에 소금물의 양을 곱해도 된다.`,
        add
          ? m`넣은 물의 양을 소금물의 양에서 빼서 $${time ? m`(${W}-${rate}x)` : m`(${W}-x)`}$로 썼다.`
          : m`증발한 물의 양을 소금물의 양에 더해 $${time ? m`(${W}+${rate}x)` : m`(${W}+x)`}$로 썼다.`,
      ),
      mark(
        m`양변에 $100$을 곱해 부등식을 풀어 $x\ge ${k}$${eulReul(k)} 얻고, 이를 만족하는 가장 작은 값이 $${what}$${time ? "분" : ""}임을 밝힌다.`,
        carry(
          m`부등식은 풀었으나 $x\ge ${k}$에서 구하는 값을 가장 작은 값으로 고르지 않았다.`,
        ),
        m`$x=${k}$일 때 농도가 정확히 $${PCT(c1)}$이고, 이보다 ${time ? "짧으면" : "적으면"} 농도가 조건에 맞지 않음을 보여도 된다.`,
        m`부등호의 방향을 바꾸어 $x\le ${k}$${iGa(k) === "이" ? "이라" : "라"} 했다.`,
      ),
    ],
  };
}

export const saltWaterReasoning: ReasoningFamily = {
  id: "reasoning-m2-gap4-salt-water-dilute",
  grade: "중2",
  section: "일차부등식의 활용(농도)",
  directSelectionOnly: true,
  title: "물을 넣거나 증발시킨 소금물의 농도 조건으로 부등식 세우기",
  difficulty: "응용",
  insight:
    "물을 넣거나 증발시켜도 소금의 양은 그대로이고 소금물의 양만 바뀐다는 것을 써서, 소금의 양이 소금물의 일정한 비율 이하나 이상이라는 일차부등식을 세운다.",
  cases: SPECS.map(make),
  solve(content, figure) {
    need(!figure);
    const spec = read(content);
    const { kind, c0, W, rate, c1 } = spec;
    // x 를 하나씩 대어 농도가 처음으로 조건에 맞는 자리를 찾는다
    const step = isTime(kind) ? rate : 1;
    for (let x = 1; x <= 100000; x += 1) {
      const water = isAdd(kind) ? W + step * x : W - step * x;
      need(water > 0);
      const ok = isAdd(kind) ? c0 * W <= c1 * water : c0 * W >= c1 * water;
      if (ok) return isTime(kind) ? m`$${x}$분` : m`$${G(x)}$`;
    }
    return fail();
  },
  methodEvidence(content) {
    const spec = read(content);
    const { kind, c0, W, rate, c1 } = spec;
    const s = (c0 * W) / 100;
    const add = isAdd(kind);
    const sign = add ? "\\le" : "\\ge";
    const step = isTime(kind) ? m`${rate}x` : "x";
    const { left, right } = bound(spec);
    return [
      [m`${s}${sign} \dfrac{${c1}}{100}\times (${W}${add ? "+" : "-"}${step})`],
      [m`x\ge ${right / left}$`],
    ];
  },
};
