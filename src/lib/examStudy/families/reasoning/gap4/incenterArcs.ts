import { incenterArcFigure } from "../../../../middle/gap2/midF";
import type { ReasoningFamily } from "../types";
import {
  ang,
  arc,
  carry,
  deg,
  fail,
  frac,
  line,
  m,
  mark,
  need,
  r,
  seg,
  tri,
  type Case,
} from "./shared";

/**
 * 네 꼴(1차 검토 fix-mid1b 22번 — 각만 다르고 묻는 판단이 같던 넷을 갈랐다).
 *  · ratio — ∠BAC 를 주고 두 호의 합이 둘레의 몇 배인지(서5 그대로)
 *  · bic   — ∠BIC 를 주고 같은 것을 묻는다
 *  · angle — 반지름과 두 호의 길이의 합을 주고 ∠BAC 와 그 까닭(그림에 각을 적지 않는다)
 *  · paq   — 점 A 를 지나는 호 PQ 의 길이와 «호 AQ 와 호 CQ 가 같은 까닭»
 * 객관식·단답(M3-111)의 각과 겹치지 않는다. 그림은 객관식과 같은 `arcFigure`.
 */
type Form =
  | { kind: "ratio"; A: number }
  | { kind: "bic"; A: number }
  | { kind: "angle"; A: number; R: number }
  | { kind: "paq"; A: number; R: number };
const FORMS: readonly Form[] = [
  { kind: "ratio", A: 48 },
  { kind: "bic", A: 100 },
  { kind: "angle", A: 72, R: 5 },
  // 108° 는 그림에서 각 글자가 Q 이름과 붙고, 홀수 각은 원주각의 합이 소수가 되며,
  // 90° 는 원주각의 합을 ∠A 의 절반으로 잘못 보아도 45° 로 같아 정답이 나와(fix-mid1b 재검토) 54° 로 했다
  { kind: "paq", A: 54, R: 10 },
];

const CM = m`\,\mathrm{cm}`;
const PI = m`\pi`;
/** 원주율이 붙은 길이 — `3\pi` · `\dfrac{31}{5}\pi` · `\pi` */
const piLen = (p: number, q: number) => {
  const t = frac(p, q);
  return `${t === "1" ? "" : t}${PI}`;
};
/** 두 호의 길이의 합(= 점 A 를 지나는 호 PQ 의 길이) — 2πR(180−A)/360 */
const arcSum = (A: number, R: number) => piLen(R * (180 - A), 180);

const lines = m`두 직선 $${line("BI")}$, $${line("CI")}$가 원 $${r("O")}$와 만나는 점 중 $${r("B")}$, $${r("C")}$가 아닌 점을 각각 $${r("Q")}$, $${r("P")}$라 하자.`;
const twoArcs = m`점 $${r("C")}$를 포함하지 않는 호 $${arc("PA")}$와 점 $${r("B")}$를 포함하지 않는 호 $${arc("CQ")}$`;
const uniquely = m`$${ang("ABC")}$와 $${ang("ACB")}$의 크기를 몰라도 답이 하나로 정해지는 까닭을 설명하시오.`;

function prompt(f: Form): string {
  switch (f.kind) {
    case "ratio":
      return m`그림과 같이 원 $${r("O")}$에 내접하는 $${tri("ABC")}$에서 $${ang("BAC")}=${deg(f.A)}$이다. $${tri("ABC")}$의 내심을 $${r("I")}$라 하고, ${lines} ${twoArcs}의 길이의 합은 원 $${r("O")}$의 둘레의 몇 배인지 구하고, ${uniquely}`;
    case "bic":
      return m`그림과 같이 원 $${r("O")}$에 내접하는 $${tri("ABC")}$의 내심을 $${r("I")}$라 할 때 $${ang("BIC")}=${deg(90 + f.A / 2)}$이다. ${lines} ${twoArcs}의 길이의 합은 원 $${r("O")}$의 둘레의 몇 배인지 구하고, ${uniquely}`;
    case "angle":
      return m`그림과 같이 반지름의 길이가 $${f.R}${CM}$인 원 $${r("O")}$에 내접하는 $${tri("ABC")}$의 내심을 $${r("I")}$라 하고, ${lines} ${twoArcs}의 길이의 합이 $${arcSum(f.A, f.R)}${CM}$일 때, $${ang("BAC")}$의 크기를 구하고 $${ang("ABC")}$와 $${ang("ACB")}$의 크기를 몰라도 $${ang("BAC")}$의 크기가 하나로 정해지는 까닭을 설명하시오.`;
    case "paq":
      return m`그림과 같이 반지름의 길이가 $${f.R}${CM}$인 원 $${r("O")}$에 내접하는 $${tri("ABC")}$에서 $${ang("BAC")}=${deg(f.A)}$이다. $${tri("ABC")}$의 내심을 $${r("I")}$라 하고, ${lines} 점 $${r("A")}$를 지나는 호 $${arc("PQ")}$의 길이를 구하고, 점 $${r("B")}$를 포함하지 않는 호 $${arc("AQ")}$와 호 $${arc("CQ")}$의 길이가 같은 까닭을 설명하시오.`;
  }
}

function answerOf(f: Form): string {
  if (f.kind === "ratio" || f.kind === "bic")
    return m`$${frac(180 - f.A, 360)}$배`;
  if (f.kind === "angle") return m`$${ang("BAC")}=${deg(f.A)}$`;
  return m`$${arcSum(f.A, f.R)}${CM}$`;
}

/** 두 원주각 ∠PCA, ∠CBQ 가 각각 ∠C, ∠B 의 절반인 까닭 */
const bisect = m`$${r("I")}$는 내심이므로 $${seg("CI")}$는 $${ang("ACB")}$의 이등분선 위에 있고 $${seg("BI")}$는 $${ang("ABC")}$의 이등분선 위에 있다. 따라서 $${ang("PCA")}=\dfrac{1}{2}${ang("ACB")}$, $${ang("CBQ")}=${ang("ABQ")}=\dfrac{1}{2}${ang("ABC")}$이다.`;
const inscribed = m`$${ang("PCA")}$는 점 $${r("C")}$를 포함하지 않는 호 $${arc("PA")}$에 대한 원주각이고, $${ang("CBQ")}$는 점 $${r("B")}$를 포함하지 않는 호 $${arc("CQ")}$에 대한 원주각이다.`;
/** 1차 검토(fix-mid1b 11번)가 넣으라 한 짧은 풀이 — P, Q 가 두 호를 이등분한다 */
const halvesAlt = m`$${r("P")}$, $${r("Q")}$는 점 $${r("C")}$를 포함하지 않는 호 $${arc("AB")}$와 점 $${r("B")}$를 포함하지 않는 호 $${arc("AC")}$를 각각 이등분하므로, 두 호의 합은 점 $${r("A")}$를 지나는 호 $${arc("BC")}$의 절반이라고 풀어도 된다.`;
/** 1차 검토(fix-mid1b 10번) — 끝까지 계산되어 다른 답이 나오는 실수 */
const bothHalfA = m`두 원주각을 모두 $${ang("BAC")}$의 절반으로 보았다.`;

function make(f: Form): Case {
  const { A } = f;
  const half = (180 - A) / 2;
  const central = 180 - A;
  const answer = answerOf(f);
  const figureSpec = incenterArcFigure(
    A,
    f.kind === "ratio" || f.kind === "paq"
      ? { kind: "A", label: `${A}°` }
      : f.kind === "bic"
        ? { kind: "BIC", label: `${90 + A / 2}°` }
        : { kind: "none" },
    f.kind === "paq" ? "paq" : "two",
  );
  const parameters: Record<string, string | number> = {
    form: f.kind,
    angleA: A,
  };
  if ("R" in f) parameters.radius = f.R;
  const base = {
    parameters,
    content: prompt(f),
    answer,
    figureSpec,
  };
  if (f.kind === "ratio" || f.kind === "bic") {
    const first =
      f.kind === "bic"
        ? [
            m`$${tri("IBC")}$에서 $${ang("IBC")}+${ang("ICB")}=${deg(180)}-${deg(90 + A / 2)}=${deg(half)}$이고, $${r("I")}$는 내심이므로 $${ang("ABC")}+${ang("ACB")}=2\times${deg(half)}=${deg(central)}$이다. 따라서 $${ang("BAC")}=${deg(A)}$이다.`,
          ]
        : [];
    return {
      ...base,
      branch:
        f.kind === "bic"
          ? `∠BIC 로 ∠A 를 찾는 경우 · 중심각의 합 ${central}도`
          : `∠A 를 주는 경우 · 중심각의 합 ${central}도`,
      steps: [
        ...first,
        bisect,
        inscribed,
        m`두 원주각의 크기의 합은 $\dfrac{1}{2}(${ang("ABC")}+${ang("ACB")})=\dfrac{1}{2}\times(${deg(180)}-${deg(A)})=${deg(half)}$이다.`,
        m`원주각의 크기는 중심각의 크기의 $\dfrac{1}{2}$이므로 두 호에 대한 중심각의 크기의 합은 $${deg(central)}$이다. 한 원에서 호의 길이는 중심각의 크기에 정비례하므로 두 호의 길이의 합은 둘레의 $\dfrac{${central}}{360}=${frac(central, 360)}$(배)이다.`,
        m`$${ang("ABC")}$와 $${ang("ACB")}$는 각각 정해지지 않지만 풀이에는 두 각의 합 $${deg(180)}-${deg(A)}$만 쓰이므로 답이 하나로 정해진다. 따라서 답은 ${answer}이다.`,
      ],
      methods: [
        mark(
          f.kind === "bic"
            ? m`$${ang("BIC")}$에서 $${ang("ABC")}+${ang("ACB")}=${deg(central)}$를 구하고, 두 호에 대한 원주각 $${ang("PCA")}$, $${ang("CBQ")}$의 합을 $\dfrac{1}{2}(${ang("ABC")}+${ang("ACB")})=${deg(half)}$로 구한다.`
            : m`두 호에 대한 원주각을 $${ang("PCA")}$, $${ang("CBQ")}$로 찾고 그 합을 $\dfrac{1}{2}(${ang("ABC")}+${ang("ACB")})=${deg(half)}$로 구한다.`,
          m`각의 이등분선으로 두 원주각 가운데 하나를 바르게 나타냈다.`,
          halvesAlt,
          bothHalfA,
        ),
        mark(
          m`중심각의 합 $${deg(central)}$를 $${deg(360)}$로 나누어 둘레의 $${frac(central, 360)}$배임을 밝히고, 두 각의 합만 쓰여 답이 하나임을 설명한다.`,
          carry(
            m`중심각의 합은 구했으나 둘레에 대한 비로 바꾸지 못했거나 답이 하나인 까닭을 쓰지 않았다.`,
          ),
          m`반지름을 $r$로 두고 두 호의 길이의 합을 $2\pi r$로 나누어도 된다.`,
          m`원주각의 합 $${deg(half)}$를 그대로 중심각으로 써서 절반의 값을 답했다.`,
        ),
      ],
    };
  }
  if (f.kind === "angle") {
    const L = arcSum(A, f.R);
    return {
      ...base,
      branch: `두 호의 길이로 ∠A 를 거꾸로 찾는 경우 · 중심각의 합 ${central}도`,
      steps: [
        bisect,
        inscribed,
        m`두 원주각의 크기의 합은 $\dfrac{1}{2}(${ang("ABC")}+${ang("ACB")})=\dfrac{1}{2}\times(${deg(180)}-${ang("BAC")})$이다.`,
        m`원주각의 크기는 중심각의 크기의 $\dfrac{1}{2}$이므로 두 호에 대한 중심각의 크기의 합은 $${deg(180)}-${ang("BAC")}$이다.`,
        m`두 호의 길이의 합은 $2\pi\times${f.R}\times\dfrac{${deg(180)}-${ang("BAC")}}{${deg(360)}}=${L}$이므로 $${deg(180)}-${ang("BAC")}=${deg(central)}$이다.`,
        m`$${ang("ABC")}$와 $${ang("ACB")}$는 각각 정해지지 않지만 두 호의 길이의 합은 두 각의 합, 곧 $${deg(180)}-${ang("BAC")}$만으로 정해지므로 $${ang("BAC")}$가 하나로 정해진다. 따라서 답은 ${answer}이다.`,
      ],
      methods: [
        mark(
          m`두 호에 대한 원주각 $${ang("PCA")}$, $${ang("CBQ")}$의 합이 $\dfrac{1}{2}(${deg(180)}-${ang("BAC")})$이고 중심각의 합이 $${deg(180)}-${ang("BAC")}$임을 밝힌다.`,
          m`각의 이등분선으로 두 원주각 가운데 하나를 바르게 나타냈다.`,
          halvesAlt,
          bothHalfA,
        ),
        mark(
          m`$2\pi\times${f.R}\times\dfrac{${deg(180)}-${ang("BAC")}}{${deg(360)}}=${L}$에서 $${deg(180)}-${ang("BAC")}=${deg(central)}$, $${ang("BAC")}=${deg(A)}$를 구하고, 두 각의 합만 쓰여 하나로 정해짐을 설명한다.`,
          carry(
            m`중심각의 합은 구했으나 $${ang("BAC")}$로 바꾸지 못했거나 하나로 정해지는 까닭을 쓰지 않았다.`,
          ),
          m`두 호의 길이의 합이 둘레의 몇 배인지 먼저 구해 중심각의 합을 얻어도 된다.`,
          m`중심각의 합 $${deg(central)}$를 그대로 $${ang("BAC")}$로 답했다.`,
        ),
      ],
    };
  }
  // paq
  const L = arcSum(A, f.R);
  return {
    ...base,
    branch: `점 A 를 지나는 호 PQ 의 길이 · 중심각 ${central}도`,
    steps: [
      bisect,
      m`$${ang("ABQ")}$와 $${ang("CBQ")}$는 각각 점 $${r("B")}$를 포함하지 않는 호 $${arc("AQ")}$와 호 $${arc("CQ")}$에 대한 원주각이고 크기가 같다. 한 원에서 크기가 같은 원주각에 대한 호의 길이는 같으므로 두 호 $${arc("AQ")}$, $${arc("CQ")}$의 길이는 같다.`,
      m`점 $${r("A")}$를 지나는 호 $${arc("PQ")}$는 점 $${r("C")}$를 포함하지 않는 호 $${arc("PA")}$와 호 $${arc("AQ")}$를 합친 것이고, 두 호에 대한 원주각은 $${ang("PCA")}=\dfrac{1}{2}${ang("ACB")}$, $${ang("ABQ")}=\dfrac{1}{2}${ang("ABC")}$이다.`,
      m`두 원주각의 크기의 합은 $\dfrac{1}{2}(${deg(180)}-${deg(A)})=${deg(half)}$이므로 호 $${arc("PQ")}$에 대한 중심각의 크기는 $${deg(central)}$이다.`,
      m`호 $${arc("PQ")}$의 길이는 $2\pi\times${f.R}\times\dfrac{${central}}{360}=${L}${CM}$이다.`,
      m`따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        m`$${ang("ABQ")}=${ang("CBQ")}$이므로 크기가 같은 원주각에 대한 두 호 $${arc("AQ")}$, $${arc("CQ")}$의 길이가 같음을 설명한다.`,
        m`$${seg("BQ")}$가 $${ang("ABC")}$의 이등분선 위에 있음은 썼으나 두 호가 같아지는 까닭(같은 크기의 원주각)을 쓰지 않았다.`,
        m`$${r("O")}$와 $${r("A")}$, $${r("Q")}$, $${r("C")}$를 이어 두 호에 대한 중심각이 모두 $${ang("ABC")}$임을 보여도 된다.`,
        m`두 호가 같은 까닭을 $${tri("ABQ")}$와 $${tri("CBQ")}$가 합동이기 때문이라고 썼다(두 삼각형은 합동이 아니다).`,
      ),
      mark(
        m`호 $${arc("PQ")}$에 대한 원주각의 합 $\dfrac{1}{2}(${ang("ABC")}+${ang("ACB")})=${deg(half)}$에서 중심각 $${deg(central)}$를 구하고, 길이 $${L}${CM}$를 구한다.`,
        carry(m`중심각은 구했으나 호의 길이로 바꾸지 못했다.`),
        m`호 $${arc("AQ")}$와 호 $${arc("CQ")}$가 같으므로 호 $${arc("PQ")}$의 길이가 두 호 $${arc("PA")}$, $${arc("CQ")}$의 길이의 합과 같다고 보고 구해도 된다.`,
        m`원주각의 합 $${deg(half)}$를 그대로 중심각으로 써서 절반의 길이를 답했다.`,
      ),
    ],
  };
}

type Fig = {
  points: Record<string, unknown>;
  angles?: Record<string, { label: string }>;
  arcs?: Record<string, unknown>;
};
const xy = (p: unknown): [number, number] => {
  if (Array.isArray(p)) return [Number(p[0]), Number(p[1])];
  const o = p as { x?: number; y?: number } | undefined;
  need(o?.x !== undefined && o?.y !== undefined);
  return [o!.x!, o!.y!];
};
/** 그림의 ∠BAC · 적은 각 · 강조한 호가 발문과 같은지 — 다른 그림이면 던진다. */
function checkFigure(f: Form, figure: unknown) {
  const g = figure as Fig | undefined;
  need(Boolean(g?.points));
  const [A, B, C] = ["A", "B", "C"].map((k) => xy(g!.points[k]));
  const u = [B![0] - A![0], B![1] - A![1]] as const;
  const v = [C![0] - A![0], C![1] - A![1]] as const;
  const cos =
    (u[0] * v[0] + u[1] * v[1]) /
    (Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]));
  need(Math.abs((Math.acos(cos) * 180) / Math.PI - f.A) < 0.5);
  const labels = Object.values(g!.angles ?? {}).map((a) => a.label);
  if (f.kind === "ratio" || f.kind === "paq")
    need(labels.length === 1 && labels[0] === `${f.A}°`);
  else if (f.kind === "bic")
    need(labels.length === 1 && labels[0] === `${90 + f.A / 2}°`);
  // 거꾸로 ∠A 를 묻는 꼴에는 각을 적지 않는다
  else need(labels.length === 0);
  const hi = Object.keys(g!.arcs ?? {})
    .sort()
    .join(",");
  need(hi === (f.kind === "paq" ? "arcAQ,arcPA" : "arcCQ,arcPA"));
}

/** 발문을 읽어 꼴과 수를 되찾는다 — 발문 전체가 같은 것이 정확히 하나여야 한다. */
function readForm(content: string): Form {
  const hits: Form[] = [];
  const A = /\\angle\\mathrm\{BAC\}=(\d+)\^\{\\circ\}\$이다/.exec(content);
  const I = /\\angle\\mathrm\{BIC\}=(\d+)\^\{\\circ\}\$이다/.exec(content);
  const R = /반지름의 길이가 \$(\d+)\\,\\mathrm\{cm\}\$인 원/.exec(content);
  if (A) hits.push({ kind: "ratio", A: Number(A[1]) });
  if (I) hits.push({ kind: "bic", A: 2 * (Number(I[1]) - 90) });
  if (R && A) hits.push({ kind: "paq", A: Number(A[1]), R: Number(R[1]) });
  if (R && !A)
    // 두 호의 길이의 합으로 ∠A 를 거꾸로 찾는다 — 0° < A < 180° 를 모두 견준다
    for (let a = 1; a < 180; a += 1)
      hits.push({ kind: "angle", A: a, R: Number(R[1]) });
  const ok = hits.filter((f) => content === prompt(f));
  if (ok.length !== 1) fail();
  return ok[0]!;
}

export const incenterArcsReasoning: ReasoningFamily = {
  id: "reasoning-m3-gap4-incenter-bisector-arcs",
  grade: "중3",
  section: "원주각",
  directSelectionOnly: true,
  geometryPoints: "ABCIOPQ",
  title: "내심을 지나는 두 이등분선이 외접원에서 자르는 호",
  difficulty: "심화중",
  insight:
    "두 이등분선이 만드는 원주각이 각각 이웃한 각의 절반이라는 것을 찾으면, 나머지 두 각을 몰라도 그 합만으로 두 호의 중심각의 합이 정해진다.",
  cases: FORMS.map(make),
  solve(content, figure) {
    const f = readForm(content);
    need(f.A > 0 && f.A < 180);
    if ("R" in f) need(f.R > 0);
    checkFigure(f, figure);
    return answerOf(f);
  },
  methodEvidence(content) {
    const f = readForm(content);
    const half = (180 - f.A) / 2;
    const central = 180 - f.A;
    if (f.kind === "angle")
      return [
        [m`$${deg(180)}-${ang("BAC")}$`],
        [m`=${deg(central)}$`, m`$${ang("BAC")}=${deg(f.A)}$`],
      ];
    if (f.kind === "paq")
      return [
        [m`$${ang("ABQ")}`],
        [m`=${deg(half)}$`, m`$${arcSum(f.A, f.R)}${CM}$`],
      ];
    return [
      [m`=${deg(half)}$`],
      [m`$${deg(central)}$`, m`$${frac(central, 360)}$`],
    ];
  },
};
