import { eulReul } from "../../../../middle/m2Josa";
import type { ReasoningFamily } from "../types";
import { carry, fail, m, mark, need, type Case } from "./shared";

/**
 * M1-175 — 같은 상자들에 사과와 귤을 담을 때의 과부족을 하나의 일차방정식으로 잇는다(중1 — 연립방정식을 쓰지 않는다).
 * 상자의 수를 미지수로 두든 사과의 수를 미지수로 두든 만점이다. 꼴 넷 — 두 물건의 합 · 차가 주어진 것,
 * 사과만으로 상자의 수를 정한 뒤 귤이 남거나 모자라는 것.
 */
type Kind = "total" | "diff" | "left" | "short";
type Spec = {
  kind: Kind;
  /** 사과: 한 상자에 p 개씩이면 r 개 남음(total · diff) / p 개씩이면 r 개 남고 q 개씩이면 s 개 모자람(left · short) */
  p: number;
  r: number;
  q: number;
  s: number;
  /** total · diff — 합 또는 차 / left · short — 귤이 사과보다 많은(+) · 적은(−) 수 */
  T: number;
  /** left · short — 귤을 한 상자에 담는 수 */
  u: number;
};
const SPECS: readonly Spec[] = [
  { kind: "total", p: 6, r: 5, q: 4, s: 8, T: 87, u: 0 }, // 사과 59
  { kind: "diff", p: 5, r: 2, q: 3, s: 6, T: 22, u: 0 }, // 사과 37
  { kind: "left", p: 3, r: 5, q: 6, s: 7, T: 9, u: 5 }, // 귤 6개 남음
  { kind: "short", p: 4, r: 1, q: 6, s: 9, T: -4, u: 4 }, // 귤 3개 모자람
];
const BRANCH: Record<Kind, string> = {
  total: "두 물건의 수의 합",
  diff: "두 물건의 수의 차",
  left: "사과로 상자의 수를 정한 뒤 귤이 남음",
  short: "사과로 상자의 수를 정한 뒤 귤이 모자람",
};
const TAIL = "그 과정을 설명하시오.";

function prompt(s: Spec): string {
  if (s.kind === "total" || s.kind === "diff") {
    const cond =
      s.kind === "total"
        ? m`사과와 귤이 모두 $${s.T}$개일 때`
        : m`사과가 귤보다 $${s.T}$개 많을 때`;
    return m`사과와 귤을 같은 상자들에 나누어 담으려고 한다. 사과를 한 상자에 $${s.p}$개씩 담으면 사과가 $${s.r}$개 남고, 귤을 한 상자에 $${s.q}$개씩 담으면 귤이 $${s.s}$개 모자란다. ${cond}, 사과는 몇 개인지 구하고, ${TAIL}`;
  }
  const rel = s.T > 0 ? m`$${s.T}$개 많다` : m`$${-s.T}$개 적다`;
  const ask = s.kind === "left" ? "남는지" : "모자라는지";
  return m`사과를 상자들에 나누어 담는데, 한 상자에 $${s.p}$개씩 담으면 사과가 $${s.r}$개 남고, $${s.q}$개씩 담으면 사과가 $${s.s}$개 모자란다. 귤은 사과보다 ${rel}. 같은 상자들에 귤을 한 상자에 $${s.u}$개씩 담으면 귤은 몇 개가 ${ask} 구하고, ${TAIL}`;
}
const PAIR =
  /^사과와 귤을 같은 상자들에 나누어 담으려고 한다\. 사과를 한 상자에 \$(\d+)\$개씩 담으면 사과가 \$(\d+)\$개 남고, 귤을 한 상자에 \$(\d+)\$개씩 담으면 귤이 \$(\d+)\$개 모자란다\. 사과(와 귤이 모두|가 귤보다) \$(\d+)\$개(?:일| 많을) 때, /;
const LINK =
  /^사과를 상자들에 나누어 담는데, 한 상자에 \$(\d+)\$개씩 담으면 사과가 \$(\d+)\$개 남고, \$(\d+)\$개씩 담으면 사과가 \$(\d+)\$개 모자란다\. 귤은 사과보다 \$(\d+)\$개 (많|적)다\. 같은 상자들에 귤을 한 상자에 \$(\d+)\$개씩 담으면 귤은 몇 개가 (남는지|모자라는지) /;

function read(content: string): Spec {
  let spec: Spec | undefined;
  const a = PAIR.exec(content);
  if (a) {
    const [p, r, q, s] = [a[1], a[2], a[3], a[4]].map(Number) as number[];
    spec = {
      kind: a[5] === "와 귤이 모두" ? "total" : "diff",
      p: p!,
      r: r!,
      q: q!,
      s: s!,
      T: Number(a[6]),
      u: 0,
    };
  }
  const b = LINK.exec(content);
  if (b) {
    const [p, r, q, s, d] = [b[1], b[2], b[3], b[4], b[5]].map(
      Number,
    ) as number[];
    spec = {
      kind: b[8] === "남는지" ? "left" : "short",
      p: p!,
      r: r!,
      q: q!,
      s: s!,
      T: b[6] === "많" ? d! : -d!,
      u: Number(b[7]),
    };
  }
  need(!!spec);
  need(content === prompt(spec!));
  need(spec!.p > 0 && spec!.q > 0);
  return spec!;
}

/** 상자의 수 · 사과 · 귤 · 답(사과의 수 또는 귤의 과부족) */
function solveBoxes(s: Spec) {
  let x: number;
  if (s.kind === "total" || s.kind === "diff") {
    // total: (px+r)+(qx−s)=T · diff: (px+r)−(qx−s)=T
    const k = s.kind === "total" ? s.p + s.q : s.p - s.q;
    const c = s.kind === "total" ? s.r - s.s : s.r + s.s;
    if (k <= 0 || (s.T - c) % k !== 0) fail();
    x = (s.T - c) / k;
  } else {
    // px+r = qx−s
    if (s.q <= s.p || (s.r + s.s) % (s.q - s.p) !== 0) fail();
    x = (s.r + s.s) / (s.q - s.p);
  }
  const apple = s.p * x + s.r;
  const orange =
    s.kind === "total" || s.kind === "diff" ? s.q * x - s.s : apple + s.T;
  if (x <= 0 || orange <= 0) fail();
  return { x, apple, orange };
}

function make(spec: Spec, i: number): Case {
  const { kind, p, r, q, s, T, u } = spec;
  const { x, apple, orange } = solveBoxes(spec);
  const pair = kind === "total" || kind === "diff";
  if (pair) {
    const sum = kind === "total";
    const eq = sum
      ? m`(${p}x+${r})+(${q}x-${s})=${T}`
      : m`(${p}x+${r})-(${q}x-${s})=${T}`;
    const k = sum ? p + q : p - q;
    const c = sum ? r - s : r + s;
    const lhs = c < 0 ? m`${k}x-${-c}` : m`${k}x+${c}`;
    return {
      parameters: { ...spec },
      branch: BRANCH[kind],
      content: prompt(spec),
      answer: m`$${apple}$개`,
      steps: [
        m`상자를 $x$개라 하면 사과는 한 상자에 $${p}$개씩 담고 $${r}$개가 남으므로 $(${p}x+${r})$개이다.`,
        m`귤은 한 상자에 $${q}$개씩 담으면 $${s}$개가 모자라므로 $${q}x$개보다 $${s}$개 적은 $(${q}x-${s})$개이다.`,
        m`${sum ? m`사과와 귤이 모두 $${T}$개이므로` : m`사과가 귤보다 $${T}$개 많으므로`} $${eq}$이다.`,
        m`정리하면 $${lhs}=${T}$, $${k}x=${T - c}$이므로 $x=${x}$이다.`,
        m`따라서 사과는 $${p}\times ${x}+${r}=${apple}$(개)이다.`,
      ],
      methods: [
        mark(
          m`상자의 수를 $x$로 두고 사과를 $(${p}x+${r})$개, 귤을 $(${q}x-${s})$개로 나타내어 방정식 $${eq}$${eulReul(T)} 세운다.`,
          m`사과와 귤의 수 가운데 하나만 바르게 나타냈다.`,
          m`사과의 수를 $x$개로 두면 상자는 $\dfrac{x-${r}}{${p}}$개, 귤은 $\left(${q}\times \dfrac{x-${r}}{${p}}-${s}\right)$개이므로 이것으로 방정식을 세워도 만점이다.`,
          m`귤이 모자라는 것을 남는 것으로 보아 $(${q}x+${s})$개로 썼다.`,
        ),
        mark(
          m`방정식을 풀어 상자의 수 $x=${x}$${eulReul(x)} 구하고 사과의 수 $${p}\times ${x}+${r}=${apple}$(개)를 구한다.`,
          carry(m`$x$의 값은 구했으나 사과의 수를 구하는 계산에서 틀렸다.`),
          m`귤의 수 $${q}\times ${x}-${s}=${orange}$(개)를 먼저 구하고 ${sum ? m`$${T}-${orange}=${apple}$` : m`$${orange}+${T}=${apple}$`}(개)로 구해도 된다. 사과의 수를 미지수로 둔 풀이는 그 방정식을 바르게 풀면 이 기준의 점수를 모두 준다.`,
          m`상자의 수 $${x}$${eulReul(x)} 사과의 수로 답했다.`,
        ),
      ],
    };
  }
  const left = kind === "left";
  const needed = u * x;
  const gap = left ? orange - needed : needed - orange;
  if (gap <= 0) fail();
  // 사과로 견주는 실수의 결과
  const wrongGap = apple - needed;
  const wrong =
    wrongGap > 0 ? m`$${wrongGap}$개가 남는다` : m`$${-wrongGap}$개가 모자란다`;
  return {
    parameters: { ...spec },
    branch: BRANCH[kind],
    content: prompt(spec),
    answer: m`$${gap}$개`,
    steps: [
      m`상자를 $x$개라 하면 사과의 수는 $${p}$개씩 담을 때 $(${p}x+${r})$개, $${q}$개씩 담을 때 $(${q}x-${s})$개이다.`,
      m`사과의 수는 같으므로 $${p}x+${r}=${q}x-${s}$, $${q - p}x=${r + s}$, $x=${x}$이다.`,
      m`사과는 $${p}\times ${x}+${r}=${apple}$(개)이고, 귤은 사과보다 $${Math.abs(T)}$개 ${T > 0 ? "많으므로" : "적으므로"} $${apple}${T > 0 ? "+" : "-"}${Math.abs(T)}=${orange}$(개)이다.`,
      m`귤을 $${x}$개의 상자에 $${u}$개씩 담으려면 $${u}\times ${x}=${needed}$(개)가 필요하다.`,
      left
        ? m`따라서 귤은 $${orange}-${needed}=${gap}$(개)가 남는다.`
        : m`따라서 귤은 $${needed}-${orange}=${gap}$(개)가 모자란다.`,
    ],
    methods: [
      mark(
        m`상자의 수를 $x$로 두고 사과의 수를 두 가지로 나타내어 방정식 $${p}x+${r}=${q}x-${s}$${eulReul(s)} 세우고 $x=${x}$${eulReul(x)} 구한다.`,
        m`사과의 수를 두 가지로 나타냈으나 두 식이 같다고 놓지 않았거나, 방정식을 푸는 계산에서 틀렸다.`,
        m`사과의 수를 $x$개로 두면 상자의 수는 $\dfrac{x-${r}}{${p}}$와 $\dfrac{x+${s}}{${q}}$로 같으므로 이 방정식을 풀어 사과 $${apple}$개를 구해도 만점이다.`,
        m`모자라는 $${s}$개를 더해 사과의 수를 $(${q}x+${s})$개로 썼다.`,
      ),
      mark(
        m`사과 $${apple}$개에서 귤 $${orange}$개를 구하고, $${x}$개의 상자에 $${u}$개씩 담는 데 필요한 $${u}\times ${x}=${needed}$(개)와 견주어 $${gap}$개가 ${left ? "남음" : "모자람"}을 구한다.`,
        carry(m`귤의 수는 구했으나 상자에 담는 데 필요한 수를 구하지 않았다.`),
        m`귤을 상자의 수로 나타낸 $(${p}x+${r}${T > 0 ? "+" : "-"}${Math.abs(T)})$개에 $x=${x}$${eulReul(x)} 넣어 귤의 수를 구해도 된다.`,
        m`귤의 수를 구하지 않고 사과 $${apple}$개로 견주어 ${wrong}고 했다.`,
      ),
    ],
  };
}

export const boxShareReasoning: ReasoningFamily = {
  id: "reasoning-m1-gap4-two-goods-surplus-shortage",
  grade: "중1",
  section: "일차방정식의 활용(나이, 과부족, 예금)",
  directSelectionOnly: true,
  title: "같은 상자에 담는 두 물건의 과부족을 하나의 방정식으로 잇기",
  difficulty: "응용",
  insight:
    "상자의 수가 같다는 것을 써서 두 물건의 수를 한 미지수로 나타내고, 남는 수는 더하고 모자라는 수는 빼서 하나의 일차방정식으로 잇는다.",
  cases: SPECS.map(make),
  solve(content, figure) {
    need(!figure);
    const s = read(content);
    // 상자의 수를 하나씩 대어 본다
    const hits: string[] = [];
    for (let b = 1; b <= 500; b += 1) {
      const apple = s.p * b + s.r;
      if (s.kind === "total" || s.kind === "diff") {
        const orange = s.q * b - s.s;
        if (orange <= 0) continue;
        const ok =
          s.kind === "total" ? apple + orange === s.T : apple - orange === s.T;
        if (ok) hits.push(m`$${apple}$개`);
      } else {
        if (apple !== s.q * b - s.s) continue;
        const orange = apple + s.T;
        const rest = orange - s.u * b;
        if (s.kind === "left" && rest > 0) hits.push(m`$${rest}$개`);
        if (s.kind === "short" && rest < 0) hits.push(m`$${-rest}$개`);
      }
    }
    need(hits.length === 1);
    return hits[0]!;
  },
  methodEvidence(content) {
    const s = read(content);
    const { x } = solveBoxes(s);
    if (s.kind === "total")
      return [[m`(${s.p}x+${s.r})+(${s.q}x-${s.s})=${s.T}`], [m`x=${x}$`]];
    if (s.kind === "diff")
      return [[m`(${s.p}x+${s.r})-(${s.q}x-${s.s})=${s.T}`], [m`x=${x}$`]];
    return [
      [m`${s.p}x+${s.r}=${s.q}x-${s.s}`],
      [m`${s.u}\times ${x}=${s.u * x}`],
    ];
  },
};
