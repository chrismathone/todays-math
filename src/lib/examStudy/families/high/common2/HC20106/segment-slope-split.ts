/**
 * 6-10 m 꼴 직선이 선분과 만나는 m 의 범위 — 두 구간 (심화하 · 객관식 · 그림 없음 — 그림이 경우를 보여 준다). 설계 §2.
 *
 * 묶음 «정점을 지나는 직선과 선분». 판단 둘: ① 정점을 찾아 두 끝점까지의 기울기를 구한다 ② 두 끝점이 정점의 한쪽이면 두 기울기
 * 사이, 양쪽이면 정점을 지나는 세로선(기울기가 없어 주어진 식으로 나타낼 수 없다)이 선분을 지나므로 «m≤α 또는 m≥β».
 * 갈래는 «두 구간»(두 끝점이 정점의 양쪽) 하나다. 설계의 «한 구간» 갈래는 묶음의 바탕(6-9 — 두 기울기 사이)과 답이 같아
 * 더해지는 판단이 답을 바꾸지 않는다(차시 검사 «묶음»). 갈래가 하나라 열의 절반(다섯)까지다. 끝점이 정점의 바로 위 · 아래인
 * 것도 6-9 의 것이라 두지 않는다.
 * 막을 오해(`drop`): 늘 두 기울기 사이로 — 보기에 넣고, 정답과 다르다.
 * 오답 보기(실수를 끝까지 계산한 범위): 정점의 부호를 바꿈 · 끝점을 지나는 직선을 빼어 등호를 뺌 · 정점의 두 좌표를 맞바꿈 ·
 * 기울기를 x좌표의 차 / y좌표의 차로 뒤집음.
 * 검산(`check`)은 6-9 와 같다: 두 끝점에서 식의 값의 곱이 0 이하인 m 을 m 의 부등식으로 푼다(기울기의 공식을 쓰지 않는다).
 * 같은 수: 6-9 와 같은 열쇠(`ms:`)를 나눠 쓴다.
 */
import type { Pt } from "../../plot";
import { spec, type Wrong } from "../../spec";
import { close, denOf, ft, pick, scrub, span } from "./kit";
import { num } from "./read";
import {
  checkRange,
  fixedStep,
  mLine,
  rangeOf,
  rangeText,
  segmentKey,
  slopeStep,
  type Range,
} from "./segment-slope-range";

const KEY = "segment-slope-split";
/** 정점 P · 끝점 A · 끝점 B */
type Args = [
  p: number,
  q: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
];
const BRANCH = "두 구간(두 끝점이 정점의 양쪽)";

/** 기울기를 x좌표의 차 / y좌표의 차로 뒤집어 읽은 범위(같은 짜임에서 두 기울기만 뒤집는다) */
function inverted(P: Pt, A: Pt, B: Pt, r: Range): Range {
  if (r.kind !== "between" && r.kind !== "out") return { kind: "other" };
  const inv = (X: Pt) =>
    close(X[1], P[1]) ? NaN : (X[0] - P[0]) / (X[1] - P[1]);
  const [u, v] = [inv(A), inv(B)];
  if (!Number.isFinite(u) || !Number.isFinite(v) || close(u, v))
    return { kind: "other" };
  return { kind: r.kind, lo: Math.min(u, v), hi: Math.max(u, v) };
}
/** 끝점을 빼어 등호를 뺀 글 */
const strict = (t: string) => t.replace(/\\le /g, "<").replace(/\\ge /g, ">");

function parts(...[p, q, ax, ay, bx, by]: Args) {
  const P: Pt = [p, q];
  const A: Pt = [ax, ay];
  const B: Pt = [bx, by];
  const r = rangeOf(P, A, B);
  const other: Range =
    r.kind === "between"
      ? { kind: "out", lo: r.lo, hi: r.hi }
      : r.kind === "out"
        ? { kind: "between", lo: r.lo, hi: r.hi }
        : r;
  const slips: { r: Range | string; why: string }[] = [
    {
      r: other,
      why:
        r.kind === "out"
          ? "두 끝점이 점 $\\mathrm{P}$의 양쪽에 있는 것을 보지 않고 두 기울기 사이로 보았다."
          : "두 끝점이 점 $\\mathrm{P}$의 한쪽에 있는데 두 기울기의 바깥으로 보았다.",
    },
    {
      r: rangeOf([-p, -q], A, B),
      why: `정점을 $(${ft(-p)}, ${ft(-q)})$으로 읽어 그 점에서 두 끝점까지의 기울기로 범위를 정했다.`,
    },
    {
      r: strict(rangeText(r)),
      why: "끝점을 지나는 직선도 선분과 만나는데 이를 빼어 등호를 붙이지 않았다.",
    },
    {
      r: rangeOf([q, p], A, B),
      why: `정점의 두 좌표를 맞바꾸어 $(${ft(q)}, ${ft(p)})$로 보고 두 끝점까지의 기울기로 범위를 정했다.`,
    },
    {
      r: inverted(P, A, B, r),
      why: "두 끝점까지의 기울기를 $x$좌표의 차를 $y$좌표의 차로 나누어 구해 범위를 정했다.",
    },
  ];
  return { P, A, B, r, slips };
}
const textOf = (r: Range | string) =>
  typeof r === "string" ? r : rangeText(r);

/** 정답과 다르고 서로 다른 오답 보기(앞의 것이 먼저) */
function distinct(...a: Args) {
  const { r, slips } = parts(...a);
  const seen = [rangeText(r)];
  return slips.filter((s) => {
    const t = textOf(s.r);
    if (!t || seen.includes(t)) return false;
    seen.push(t);
    return true;
  });
}

function bad(...a: Args): string | false {
  const [p, q, ax, , bx] = a;
  if (!p || !q || Math.abs(p) === Math.abs(q))
    return "정점이 축 위에 있거나 두 좌표의 절댓값이 같다";
  if (ax === p || bx === p)
    return "끝점이 정점의 바로 위 · 아래다(6-9 의 갈래)";
  if (ax >= bx) return "끝점의 차례를 하나로";
  if ((ax - p) * (bx - p) > 0)
    return "두 끝점이 정점의 한쪽이다(한 구간 — 6-9 의 것)";
  const { P, A, B, r, slips } = parts(...a);
  if (r.kind !== "between" && r.kind !== "out") return "범위가 서지 않는다";
  const slope = (X: Pt) => (X[1] - P[1]) / (X[0] - P[0]);
  const s = [slope(A), slope(B)];
  const nice = (v: number) => denOf(v) <= 3 && Math.abs(v) <= 5;
  return (
    (!s.every(nice) && "기울기가 복잡하다") ||
    (s.some((v) => close(v, 0)) && "끝점의 기울기가 0 이다") ||
    (textOf(slips[1]!.r) === "" &&
      "정점의 부호를 바꿔 읽으면 범위가 서지 않는다") ||
    (slips.some((x) => textOf(x.r) === rangeText(r)) &&
      "실수대로 풀어도 정답이다") ||
    (distinct(...a).length < 4 && "서로 다른 오답이 넷이 안 된다")
  );
}

function* candidates(): Generator<Args> {
  for (const p of span(-3, 3))
    for (const q of span(-3, 3)) {
      if (!p || !q) continue;
      for (const ax of span(-5, 5))
        for (const ay of span(-5, 5))
          for (const bx of span(ax + 1, 5))
            for (const by of span(-5, 5)) yield [p, q, ax, ay, bx, by];
    }
}
let pool: Args[] | undefined;
const all = () =>
  (pool ??= pick(
    [...candidates()].filter((a) => !bad(...a)),
    KEY,
    3000,
  ));

export const segmentSlopeSplit = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "심화하",
  title: "m 꼴 직선이 선분과 만나는 m의 값의 범위 — 두 구간",
  ability: "understanding",
  plan: "주어진 식을 정리해 정점과 기울기 m을 찾고, 두 끝점까지의 기울기를 구한 뒤, 두 끝점이 정점의 한쪽이면 두 기울기 사이, 양쪽이면 정점을 지나는 세로선이 선분을 지나므로 두 기울기의 바깥으로 범위를 정한다.",
  why: "정점을 찾는 판단과, 두 끝점이 정점의 한쪽인지 양쪽인지로 범위가 한 구간인지 두 구간인지를 가르는 판단이 얽힌다. 양쪽이면 선분과 만나는 세로선은 기울기가 없어 주어진 식으로 나타낼 수 없다.",
  concepts: [3],
  pre: [],
  bundle: "정점을 지나는 직선과 선분",
  prompt: `두 점 $\\mathrm{A}(@, @)$, $\\mathrm{B}(@, @)$에 대하여 직선 $@=0$이 선분 $\\overline{\\mathrm{AB}}$와 만나도록 하는 실수 $m$의 값의 범위는?`,
  args: [],
  more: {
    domain:
      "정점은 좌표가 0 이 아니고 두 좌표의 절댓값이 다른 -3 ~ 3 의 정수. 끝점은 -5 ~ 5 의 정수이고 정점과 x좌표가 다르다. 직선은 mx-y-pm+q=0 꼴",
    when: "두 끝점이 정점과 한 직선 위에 있지 않다. 끝점까지의 기울기는 0 이 아니고 분모 3 이하 · 절댓값 5 이하. 다섯 보기가 서로 다르다.",
    branch: BRANCH,
    load: "기울기의 분모 3 이하 · 절댓값 5 이하",
    each: all,
    test: (...a) => bad(...a),
    twin: (p, q) => [`P:${p},${q}`],
    same: (...a) => {
      const { P, A, B } = parts(...a);
      return [segmentKey(P, A, B)];
    },
    // 갈래가 하나라 그 절반(다섯)에서 멈춘다.
    count: 10,
    drop: (...a) => {
      // 묶음의 바탕(6-9 — 두 기울기 사이)만 한 범위
      const { r } = parts(...a);
      return r.kind === "between" || r.kind === "out"
        ? `$${ft(r.lo)}\\le m\\le ${ft(r.hi)}$`
        : "";
    },
    audit(...a) {
      // 다른 길: 범위 안의 기울기로 그은 직선은 선분과 만나고, 범위 밖의 기울기로 그은 직선은 만나지 않는다
      const { P, A, B, r } = parts(...a);
      if (r.kind !== "between" && r.kind !== "out") return "범위가 서지 않는다";
      const meets = (m: number) => {
        const f = (X: Pt) => m * (X[0] - P[0]) - (X[1] - P[1]);
        return f(A) * f(B) <= 1e-9;
      };
      const [lo, hi] = [r.lo, r.hi];
      const inside = meets((lo + hi) / 2);
      const outside =
        meets(hi + 0.5) &&
        meets(lo - 0.5) &&
        meets(hi + 100) &&
        meets(lo - 100);
      if (r.kind === "between")
        return inside && !meets(hi + 0.5) && !meets(lo - 0.5)
          ? false
          : "한 구간이 맞지 않는다";
      return !inside && outside ? false : "두 구간이 맞지 않는다";
    },
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const { P, A, B, r } = parts(...a);
    if (r.kind !== "between" && r.kind !== "out")
      throw Error("범위가 서지 않는다");
    const [p] = P;
    const wrong: Wrong[] = distinct(...a)
      .slice(0, 4)
      .map((s) => [textOf(s.r), s.why]);
    const slopeA = (A[1] - P[1]) / (A[0] - P[0]);
    const slopeB = (B[1] - P[1]) / (B[0] - P[0]);
    const side = (X: Pt) => (X[0] > p ? "오른쪽" : "왼쪽");
    const third =
      r.kind === "between"
        ? `두 점 $\\mathrm{A}$, $\\mathrm{B}$가 모두 점 $\\mathrm{P}$의 ${side(A)}에 있으므로, 점 $\\mathrm{P}$를 지나는 직선은 기울기가 $${ft(slopeA)}$와 $${ft(slopeB)}$ 사이(두 값 포함)일 때 선분 $\\overline{\\mathrm{AB}}$와 만난다.`
        : `점 $\\mathrm{A}$는 점 $\\mathrm{P}$의 ${side(A)}, 점 $\\mathrm{B}$는 ${side(B)}에 있으므로 점 $\\mathrm{P}$를 지나는 세로선 $x=${ft(p)}$가 선분 $\\overline{\\mathrm{AB}}$와 만난다. 이 직선은 기울기가 없어 주어진 식으로 나타낼 수 없다. 점 $\\mathrm{P}$를 지나는 직선을 직선 $\\mathrm{PA}$에서 이 세로선을 지나 직선 $\\mathrm{PB}$까지 돌리면 기울기는 한쪽 값에서 한없이 커지거나 작아졌다가 반대쪽에서 다른 값으로 돌아오므로, 선분과 만나는 기울기는 두 값 $${ft(r.lo)}$, $${ft(r.hi)}$의 바깥(두 값 포함)이다.`;
    return scrub({
      branch: BRANCH,
      slots: [ft(A[0]), ft(A[1]), ft(B[0]), ft(B[1]), mLine(P).text],
      answer: rangeText(r),
      steps: [
        fixedStep(P),
        `${slopeStep(P, A, "A")}, ${slopeStep(P, B, "B")}이다.`,
        third,
        `따라서 ${rangeText(r)}이다.`,
      ],
      wrong,
    });
  },
  check([ax, ay, bx, by, text]) {
    return checkRange(text!, [num(ax!), num(ay!)], [num(bx!), num(by!)]);
  },
});
