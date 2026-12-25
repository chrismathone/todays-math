import { fanFigure } from "../../../../middle/gap2/midF";
import type { ReasoningFamily } from "../types";
import {
  carry,
  fail,
  m,
  mark,
  need,
  readAll,
  seg,
  tri,
  r,
  type Case,
} from "./shared";

/**
 * 바깥 변 AB, BC, CD, DE, EF — 점 A 에서의 접선의 길이를 a, B..F 에서의 것을 b1..b5 라 하면
 * AB=a+b1, BC=b1+b2, …, AF=a+b5. 네 삼각형만 낸다(셋이면 끝변이 정해지지 않는다).
 * 좌우 대칭인 변의 줄, 닮은 줄, 객관식(M3-112) 목록의 줄은 두지 않았다.
 * 그림은 객관식과 같은 `fanFigure` — 볼록하게 그려지는 줄만 골랐다(1차 검토 fix-mid1b 6번 — 앞 판의 줄은
 * 부채꼴이 좁아 볼록하게 그려지지 않아 바꿨다).
 */
const SIDES = [
  [12, 7, 8, 9, 10],
  [15, 9, 7, 6, 5],
  [10, 6, 9, 11, 13],
  [14, 10, 8, 7, 4],
] as const;
/**
 * 셋이면 정할 수 없는 까닭의 두 예 — 점 A 에서의 접선의 길이 a 가 다른 두 도형(1차 검토 fix-mid1b 6번).
 * 모두 실제로 있는 도형이다(접선의 길이가 모두 양수 — `make` 가 확인한다).
 */
const EXAMPLES = [
  [8, 9],
  [10, 11],
  [6, 7],
  [8, 9],
] as const;

const CM = m`\,\mathrm{cm}`;
const NAMES = ["AB", "BC", "CD", "DE", "EF"] as const;
const prompt = (s: readonly number[]) =>
  m`그림과 같이 한 점 $${r("A")}$에서 그은 선분 $${seg("AB")}$, $${seg("AC")}$, $${seg("AD")}$, $${seg("AE")}$, $${seg("AF")}$가 이 차례로 놓여 네 삼각형 $${tri("ABC")}$, $${tri("ACD")}$, $${tri("ADE")}$, $${tri("AEF")}$를 이루고, 이웃한 두 삼각형의 내접원은 서로 외접한다. ${NAMES.map((n, i) => m`$${seg(n)}=${s[i]}${CM}$`).join(", ")}일 때, $${seg("AF")}$의 길이를 구하시오. 또 삼각형이 $${tri("ABC")}$, $${tri("ACD")}$, $${tri("ADE")}$ 셋뿐이라면 같은 방법으로 $${seg("AE")}$의 길이를 정할 수 없는 까닭을 설명하시오.`;
const PATTERN = new RegExp(
  NAMES.map(
    (n) => m`\\overline\{\\mathrm\{${n}\}\}=(\d+)\\,\\mathrm\{cm\}`,
  ).join(m`\$, \$`),
);

/** 교대로 더하고 뺀다 — AB-BC+CD-DE+EF */
const alt = (s: readonly number[]) =>
  s.reduce((acc, v, i) => acc + (i % 2 === 0 ? v : -v), 0);

/** 변의 줄 s 에서 a 를 정하면 접선의 길이 b1, b2, … — 하나라도 0 이하면 그런 도형이 없다. */
function tangentsOf(s: readonly number[], a: number): number[] | null {
  const b = [s[0]! - a];
  for (let i = 1; i < s.length; i += 1) b.push(s[i]! - b[i - 1]!);
  return a > 0 && b.every((x) => x > 0) ? b : null;
}

/** 볼록하게 그려지는 a 를 가운데부터 찾아 그린다. */
function figureOf(s: readonly number[]) {
  const can: number[] = [];
  for (let a = 1; a < s[0]!; a += 1) if (tangentsOf(s, a)) can.push(a);
  const mid = (can[0]! + can.at(-1)!) / 2;
  can.sort((u, v) => Math.abs(u - mid) - Math.abs(v - mid) || u - v);
  for (const a of can) {
    const got = fanFigure(a, tangentsOf(s, a)!);
    if (got) return got;
  }
  throw Error(`그려지는 도형이 없다: ${s.join(",")}`);
}

function make(s: readonly number[], i: number): Case {
  const af = alt(s);
  need(af > 0);
  const answer = m`$${seg("AF")}=${af}${CM}$`;
  const expr = s
    .map((v, j) => (j === 0 ? `${v}` : j % 2 ? `-${v}` : `+${v}`))
    .join("");
  // 셋이면: AB−BC+CD−DE = a − b4 만 알고 AE = a + b4 = 2a − (AB−BC+CD−DE)
  const four = alt(s.slice(0, 4));
  const [e1, e2] = EXAMPLES[i]!;
  for (const e of [e1, e2]) need(tangentsOf(s.slice(0, 4), e) !== null);
  const ae = (e: number) => 2 * e - four;
  const examples = m`예를 들어 $a=${e1}$이면 $${seg("AE")}=${ae(e1)}${CM}$, $a=${e2}$이면 $${seg("AE")}=${ae(e2)}${CM}$`;
  return {
    parameters: { sides: [...s] },
    branch: `끝변이 첫 변보다 ${af > s[0]! ? "김" : "짧음"} · 끝변 ${af}`,
    content: prompt(s),
    answer,
    figureSpec: figureOf(s),
    steps: [
      m`이웃한 두 삼각형, 예를 들어 $${tri("ABC")}$와 $${tri("ACD")}$의 내접원은 공통인 변 $${seg("AC")}$의 양쪽에 있고 둘 다 $${seg("AC")}$에 접하며 서로 외접하므로, 두 원의 접점은 $${seg("AC")}$ 위에 있다. 따라서 두 원은 $${seg("AC")}$ 위의 같은 점에서 $${seg("AC")}$에 접한다.`,
      m`한 점에서 원에 그은 두 접선의 길이는 같으므로, 점 $${r("A")}$에서 네 내접원에 그은 접선의 길이는 모두 같다. 이 길이를 $a$, 점 $${r("B")}$, $${r("C")}$, $${r("D")}$, $${r("E")}$, $${r("F")}$에서 그은 접선의 길이를 차례로 $b_{1}$, $b_{2}$, $b_{3}$, $b_{4}$, $b_{5}$라 한다.`,
      m`그러면 $${seg("AB")}=a+b_{1}$, $${seg("BC")}=b_{1}+b_{2}$, $${seg("CD")}=b_{2}+b_{3}$, $${seg("DE")}=b_{3}+b_{4}$, $${seg("EF")}=b_{4}+b_{5}$, $${seg("AF")}=a+b_{5}$이다.`,
      m`$${seg("AB")}-${seg("BC")}+${seg("CD")}-${seg("DE")}+${seg("EF")}=a+b_{5}$이므로 $${seg("AF")}=${expr}=${af}${CM}$이다.`,
      m`삼각형이 셋이면 $${seg("AB")}-${seg("BC")}+${seg("CD")}-${seg("DE")}=a-b_{4}=${four}$이고 $${seg("AE")}=a+b_{4}=2a-${four}$이다. 주어진 길이로는 $a-b_{4}$만 알 수 있고 $a$는 따로 정해지지 않는다. ${examples}로, 네 변의 길이가 같은데 $${seg("AE")}$가 다른 도형이 있으므로 $${seg("AE")}$의 길이를 정할 수 없다.`,
      m`따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        m`이웃한 내접원이 공통인 변의 양쪽에 있고 서로 외접하므로 그 변 위의 같은 점에서 접함을 밝히고, 점 $${r("A")}$에서의 접선의 길이 $a$가 네 원에서 같다고 놓는다.`,
        m`각 삼각형에서 접선의 길이로 변을 나타냈으나 공통인 변 위의 접점이 같은 까닭을 쓰지 않았다.`,
        m`두 삼각형씩 묶어 $${seg("AB")}+${seg("CD")}=${seg("BC")}+${seg("AD")}$와 같은 관계를 차례로 써도 된다.`,
        m`각 삼각형의 내접원마다 점 $${r("A")}$에서의 접선의 길이가 다르다고 보아 식을 세우지 못했다.`,
      ),
      mark(
        m`변의 길이를 교대로 더하고 빼어 $${seg("AF")}=${expr}=${af}${CM}$를 구하고, 셋일 때는 $a-b_{4}$만 알 수 있어 $a$에 따라 $${seg("AE")}$가 달라짐을 설명한다.`,
        carry(
          m`끝변의 길이는 바르게 구했으나 삼각형이 셋일 때의 까닭을 쓰지 않았거나 «미지수가 식보다 많다»고만 썼다.`,
        ),
        m`$a$와 $b_{1}$부터 차례로 문자를 지워 가며 $${seg("AF")}$를 구해도 되고, 셋일 때의 까닭은 $a$가 다른 두 도형을 들어 $${seg("AE")}$가 달라짐을 보여도 된다.`,
        m`주어진 변의 길이를 모두 더하거나 부호를 바꾸지 않고 계산했다.`,
      ),
    ],
  };
}

type Fig = {
  points: Record<string, [number, number]>;
  circles: Record<string, unknown>;
};
/** 그림의 다섯 바깥 변의 길이가 발문의 길이와 비례하는지 — 다른 그림이면 던진다. */
function checkFigure(s: readonly number[], figure: unknown) {
  const f = figure as Fig | undefined;
  need(Boolean(f?.points) && Object.keys(f?.circles ?? {}).length === 4);
  const P = (k: string) => f!.points[k];
  const ratios = NAMES.map((n, i) => {
    const [u, v] = [P(n[0]!), P(n[1]!)];
    need(Array.isArray(u) && Array.isArray(v));
    return Math.hypot(u![0] - v![0], u![1] - v![1]) / s[i]!;
  });
  need(ratios.every((x) => Math.abs(x / ratios[0]! - 1) < 2e-3));
}

export const chainedIncirclesReasoning: ReasoningFamily = {
  id: "reasoning-m3-gap4-chained-incircles",
  grade: "중3",
  section: "원의 접선",
  directSelectionOnly: true,
  geometryPoints: "ABCDEF",
  title: "한 꼭짓점을 공유하며 이어진 네 삼각형의 내접원",
  // 같은 계산의 객관식(M3-112)이 심화중이고 까닭 하나가 더해진 정도라 심화중(1차 검토 fix-mid1b 32번).
  difficulty: "심화중",
  insight:
    "외접하는 두 내접원이 공통인 변의 같은 점에 접한다는 것을 찾으면 한 꼭짓점에서의 접선의 길이가 모든 원에서 같아져, 변의 길이를 교대로 더하고 빼는 식이 된다.",
  cases: SIDES.map(make),
  solve(content, figure) {
    const s = readAll(content, PATTERN).map(Number);
    need(content === prompt(s));
    need(s.every((v) => v > 0));
    checkFigure(s, figure);
    const af = alt(s);
    if (af <= 0) fail();
    return m`$${seg("AF")}=${af}${CM}$`;
  },
  methodEvidence(content) {
    const s = readAll(content, PATTERN).map(Number);
    const expr = s
      .map((v, i) => (i === 0 ? `${v}` : i % 2 ? `-${v}` : `+${v}`))
      .join("");
    return [[m`$a$`], [m`${expr}=${alt(s)}`]];
  },
};
