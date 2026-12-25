/**
 * 6-11 정점을 지나는 직선이 다른 직선과 제1사분면에서 만나는 m 의 범위 (심화하 · 단답형 · 그림 없음). 설계 §2 · 총괄의 답 1.
 *
 * 묶음 «정점을 지나는 직선과 선분». 판단 둘: ① 정점을 찾는다 ② 다른 직선(두 절편이 모두 양수)과 제1사분면에서 만남 = 두 절편을
 * 잇는 선분에서 두 끝점을 뺀 부분과 만남(끝점은 축 위라 제1사분면이 아니다 — 부등호에 등호가 없다). 정점을 지나는 세로선이
 * 그 선분을 지나면 범위가 두 구간이다.
 * 갈래: 한 구간 / 두 구간.
 * 막을 오해(`drop`): 끝(축 위)을 넣어 등호를 붙임 — 늘 정답과 다르다.
 * 총괄의 답 1: 교점을 m 의 분수식으로 구해 두 좌표가 양수인 조건으로 푸는 길은 분모의 부호를 나눈 풀이만 다른 풀이다. 분모를
 * 양수로 보고 그대로 곱한 범위가 정답과 같으면 거른다.
 * 검산(`check`)은 기울기의 공식을 쓰지 않는다: 두 절편에서 식의 값의 곱이 0 이하인 m(6-9 의 `checkRange`)에서 끝을 뺀다.
 * 같은 수: 정점을 원점으로 옮긴 두 절편의 배치(6-9 · 6-10 과 같은 열쇠 `ms:` — 선분이 두 절편을 잇는 것이라 같은 판단).
 */
import type { Pt } from "../../plot";
import { spec } from "../../spec";
import {
  close,
  denOf,
  ft,
  lineText,
  norm,
  pick,
  scrub,
  span,
  wr,
  type Line,
} from "./kit";
import { lineOf, q as qn, qmeet, type QLine } from "./read";
import {
  checkRange,
  fixedStep,
  mLine,
  rangeOf,
  rangeText,
  segmentKey,
} from "./segment-slope-range";

const KEY = "first-quadrant-meet";
/** 정점 P · 다른 직선의 x절편 a · y절편 b(둘 다 양수) */
type Args = [p: number, q: number, a: number, b: number];
const BRANCH = ["한 구간", "두 구간"] as const;

/**
 * 정점과 끝점을 잇는 직선의 기울기. 끝점은 좌표축 위라 한 좌표가 0 이다 — 0 에서 빼는 자리는 부호만 바꾼 값을 쓴다
 * («0-(−3)» · «−3−0» 꼴을 쓰지 않는다).
 */
const diff = (x: number, p: number) => (x ? `${ft(x)}-${wr(p)}` : ft(-p));
const slopeStep = (P: Pt, X: Pt, name: string) =>
  `직선 $\\mathrm{P${name}}$의 기울기는 $\\dfrac{${diff(X[1], P[1])}}{${diff(X[0], P[0])}}=${ft((X[1] - P[1]) / (X[0] - P[0]))}$`;
/** 끝을 뺀 범위의 글 */
const strict = (t: string) => t.replace(/\\le /g, "<").replace(/\\ge /g, ">");

/** 일차부등식 c·m > d 의 해(c ≠ 0) */
const half = (c: number, d: number) => ({ gt: c > 0, at: d / c });
/**
 * 분모를 양수로 보고 곱한 풀이: 교점 x = a(b+mp−q)/(b+am), y = b(m(a−p)+q)/(b+am) 에서 분자만 양수로 놓아
 * p·m > q−b, (a−p)·m > −q 를 푼 범위의 글(풀리지 않으면 "")
 */
function naiveText(p: number, q: number, a: number, b: number): string {
  const rows: { gt: boolean; at: number }[] = [];
  const add = (c: number, d: number) => {
    if (c === 0) return d < 0;
    rows.push(half(c, d));
    return true;
  };
  if (!add(p, q - b) || !add(a - p, -q)) return "";
  const lows = rows.filter((r) => r.gt).map((r) => r.at);
  const highs = rows.filter((r) => !r.gt).map((r) => r.at);
  const lo = lows.length ? Math.max(...lows) : -Infinity;
  const hi = highs.length ? Math.min(...highs) : Infinity;
  if (lo >= hi) return "";
  if (lo === -Infinity) return `$m<${ft(hi)}$`;
  if (hi === Infinity) return `$m>${ft(lo)}$`;
  return `$${ft(lo)}<m<${ft(hi)}$`;
}

function parts(...[p, q, a, b]: Args) {
  const P: Pt = [p, q];
  const X: Pt = [a, 0];
  const Y: Pt = [0, b];
  const L: Line = norm([b, a, -a * b]);
  const r = rangeOf(P, X, Y);
  const answer = strict(rangeText(r));
  return { P, X, Y, L, r, answer, naive: naiveText(p, q, a, b) };
}

function bad(...a: Args): string | false {
  const [p, q, ax, b] = a;
  if (!p || !q || Math.abs(p) === Math.abs(q))
    return "정점이 축 위에 있거나 두 좌표의 절댓값이 같다";
  if (p === ax) return "정점이 x절편의 바로 위 · 아래다";
  const { P, X, Y, L, r, answer, naive: nv } = parts(...a);
  if (close(L[0] * p + L[1] * q + L[2], 0)) return "정점이 다른 직선 위에 있다";
  if (r.kind !== "between" && r.kind !== "out") return "범위가 서지 않는다";
  const slope = (Z: Pt) => (Z[1] - P[1]) / (Z[0] - P[0]);
  const s = [slope(X), slope(Y)];
  return (
    (L.some((c) => Math.abs(c) > 12) && "다른 직선의 계수가 크다") ||
    (!s.every((v) => denOf(v) <= 3 && Math.abs(v) <= 6) &&
      "기울기가 복잡하다") ||
    (s.some((v) => close(v, 0)) && "끝점의 기울기가 0 이다") ||
    (nv === answer && "분모를 그대로 곱해도 정답이다") ||
    (b === ax && "두 절편이 같다")
  );
}

function* candidates(): Generator<Args> {
  for (const p of span(-3, 3))
    for (const q of span(-3, 3)) {
      if (!p || !q) continue;
      for (const a of span(1, 6))
        for (const b of span(1, 6)) yield [p, q, a, b];
    }
}
let pool: Args[] | undefined;
const all = () => {
  if (pool) return pool;
  const ok = [...candidates()].filter((a) => !bad(...a));
  const split = (a: Args) => a[0] > 0 && a[0] < a[2];
  return (pool = [
    ...pick(
      ok.filter((a) => !split(a)),
      `${KEY}:${BRANCH[0]}`,
      1500,
    ),
    ...pick(ok.filter(split), `${KEY}:${BRANCH[1]}`, 1500),
  ]);
};

export const firstQuadrantMeet = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화하",
  title:
    "정점을 지나는 직선이 다른 직선과 제$1$사분면에서 만나는 m의 값의 범위",
  ability: "understanding",
  plan: "주어진 식을 정리해 정점과 기울기 m을 찾고, 다른 직선이 두 좌표축과 만나는 두 점을 잇는 선분에서 두 끝점을 뺀 부분과 만나는 기울기의 범위를 정점과 두 끝점까지의 기울기로 정한다.",
  why: "정점을 찾는 판단과, «제$1$사분면에서 만난다»를 «두 절편을 잇는 선분의 끝점을 뺀 부분과 만난다»로 바꾸는 판단이 얽힌다. 끝점은 축 위라 등호가 없고, 정점을 지나는 세로선이 그 선분을 지나면 범위가 두 구간이다.",
  concepts: [3],
  pre: [],
  bundle: "정점을 지나는 직선과 선분",
  prompt: `직선 $@=0$이 직선 $@=0$과 제$1$사분면에서 만나도록 하는 실수 $m$의 값의 범위를 구하시오.`,
  args: [],
  more: {
    domain:
      "정점은 좌표가 0 이 아니고 두 좌표의 절댓값이 다른 -3 ~ 3 의 정수. 다른 직선의 두 절편은 서로 다른 1 ~ 6 의 정수",
    when: "정점이 다른 직선 위에 있지 않고 x절편의 바로 위 · 아래도 아니다. 두 절편까지의 기울기는 0 이 아니고 분모 3 이하 · 절댓값 6 이하. 분모를 양수로 보고 곱한 범위는 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "기울기의 분모 3 이하 · 절댓값 6 이하",
    each: all,
    test: (...a) => bad(...a),
    twin: (p, q) => [`P:${p},${q}`],
    same: (...a) => {
      const { P, X, Y } = parts(...a);
      return [segmentKey(P, X, Y)];
    },
    count: 8,
    drop: (...a) => rangeText(parts(...a).r),
    audit(...a) {
      // 다른 길: 범위 안의 m 이면 두 직선의 교점이 제1사분면에 있고, 범위 밖이면 없다(교점을 직접 구해 본다)
      const [p, q] = a;
      const { L, r } = parts(...a);
      if (r.kind !== "between" && r.kind !== "out") return "범위가 서지 않는다";
      const inQ1 = (m: number) => {
        const M: Line = [m, -1, q - m * p];
        const det = M[0] * L[1] - L[0] * M[1];
        if (close(det, 0)) return false;
        const x = (M[1] * L[2] - L[1] * M[2]) / det;
        const y = (L[0] * M[2] - M[0] * L[2]) / det;
        return x > 1e-9 && y > 1e-9;
      };
      const tests: [number, boolean][] =
        r.kind === "between"
          ? [
              [(r.lo + r.hi) / 2, true],
              [r.lo, false],
              [r.hi, false],
              [r.lo - 0.3, false],
              [r.hi + 0.3, false],
            ]
          : [
              [(r.lo + r.hi) / 2, false],
              [r.lo, false],
              [r.hi, false],
              [r.lo - 0.3, true],
              [r.hi + 0.3, true],
              [r.hi + 50, true],
            ];
      return tests.every(([m, want]) => inQ1(m) === want)
        ? false
        : "교점의 자리가 범위와 맞지 않는다";
    },
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [p, , ax, b] = a;
    const { P, X, Y, L, r, answer } = parts(...a);
    if (r.kind !== "between" && r.kind !== "out")
      throw Error("범위가 서지 않는다");
    const sX = (X[1] - P[1]) / (X[0] - P[0]);
    const sY = (Y[1] - P[1]) / (Y[0] - P[0]);
    const third =
      r.kind === "between"
        ? `두 점 $\\mathrm{A}$, $\\mathrm{B}$가 모두 점 $\\mathrm{P}$의 ${ax > p ? "오른쪽" : "왼쪽"}에 있으므로, 점 $\\mathrm{P}$를 지나는 직선은 기울기가 $${ft(sX)}$와 $${ft(sY)}$ 사이일 때 선분 $\\mathrm{AB}$의 두 끝점을 뺀 부분과 만난다.`
        : `점 $\\mathrm{B}$는 점 $\\mathrm{P}$의 왼쪽, 점 $\\mathrm{A}$는 오른쪽에 있으므로 점 $\\mathrm{P}$를 지나는 세로선 $x=${ft(p)}$가 선분 $\\mathrm{AB}$와 만난다. 이 직선은 기울기가 없어 주어진 식으로 나타낼 수 없다. 점 $\\mathrm{P}$를 지나는 직선을 직선 $\\mathrm{PA}$에서 이 세로선을 지나 직선 $\\mathrm{PB}$까지 돌리면, 선분의 두 끝점을 뺀 부분과 만나는 기울기는 두 값 $${ft(r.lo)}$, $${ft(r.hi)}$의 바깥이다.`;
    return scrub({
      branch: BRANCH[r.kind === "between" ? 0 : 1]!,
      slots: [mLine(P).text, lineText(L)],
      answer,
      steps: [
        fixedStep(P),
        `직선 $${lineText(L)}=0$은 $x$축과 점 $\\mathrm{A}(${ft(ax)}, 0)$, $y$축과 점 $\\mathrm{B}(0, ${ft(b)})$에서 만난다. 제$1$사분면에 있는 이 직선 위의 점은 선분 $\\mathrm{AB}$에서 두 끝점을 뺀 부분이다. 두 끝점은 좌표축 위에 있어 제$1$사분면의 점이 아니다.`,
        `${slopeStep(P, X, "A")}, ${slopeStep(P, Y, "B")}이다.`,
        third,
        `따라서 ${answer}이다.`,
      ],
    });
  },
  check([text, other]) {
    const L = lineOf(other!);
    const zero = qn(0);
    const xAxis: QLine = [zero, qn(1), zero];
    const yAxis: QLine = [qn(1), zero, zero];
    const [A, B] = [qmeet(L, xAxis), qmeet(L, yAxis)];
    if (A[0].cmp(zero) <= 0 || B[1].cmp(zero) <= 0)
      throw Error("두 절편이 모두 양수가 아닙니다.");
    const c = checkRange(text!, A, B);
    // 두 끝점은 축 위라 뺀다
    return {
      ...c,
      answer: typeof c.answer === "string" ? strict(c.answer) : c.answer,
    };
  },
});
