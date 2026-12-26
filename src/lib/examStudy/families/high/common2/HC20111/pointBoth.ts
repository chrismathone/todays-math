/**
 * 11-5 한 점을 지나고 두 축에 접하는 원 — 반지름 (응용 · 단답형 · 그림 없음). 설계 §3 · 묶음 «두 축과 한 점».
 *
 * 판단: 점 P(x₀, y₀) 가 있는 사분면에 원이 있다(두 축에 접하는 원은 두 접점을 뺀 나머지가 모두 한 사분면 위에 있고 P 를 지난다) → 중심 (±r, ±r) 의 부호가 정해진다.
 * (x₀ ∓ r)² + (y₀ ∓ r)² = r² → r² − 2(X+Y)r + X² + Y² = 0 (X = |x₀|, Y = |y₀|) — 두 근 X+Y ± √(2XY) 가 모두 양수라 원이 둘이다.
 * 묻는 것: 두 반지름의 합(근과 계수의 관계 — 총괄 답 ③ 대로 셋까지) · 두 원의 넓이의 합 Sπ 의 S(= (r₁+r₂)² − 2r₁r₂).
 * 설계의 «합 · 곱» 가운데 곱은 싣지 않았다 — 사분면을 잘못 잡아도 곱(X² + Y²)은 같아 실수가 가려진다(총괄 답 ⑼ 과 같은 까닭).
 * 핵심 실수(`test` — 실수대로 끝까지 셈한 값이 정답과 다름): ③ 사분면을 점과 다르게(중심 (r, r) — 일차항의 부호가 바뀐다).
 * ④ 원이 하나뿐이라 보면 답이 무리수라 정수인 정답과 늘 다르다.
 * 점 열쇠(부호 · 맞바꿈 · 배수를 지운 꼴)는 11-6 · 11-11 과 함께 쓴다 — 세 유형을 통틀어 같은 점은 한 번(총괄 답 ③).
 * 점이 축 위이면 원이 하나라 싣지 않는다(총괄 답 ④).
 */
import { E, n, need, res } from "../../check";
import { spec } from "../../spec";
import { rootText } from "../HC20110/kit";
import { ft, gcd, pick, pt, scrub, span } from "./kit";

const KEY = "point-both-axes-radius";
/** 점의 x좌표 · y좌표 · 묻는 것(0 두 반지름의 합 · 1 두 넓이의 합) */
type Args = [x0: number, y0: number, ask: number];
const BRANCH = ["제1사분면", "제2사분면", "제3사분면", "제4사분면"] as const;
const quadOf = (x: number, y: number) =>
  x > 0 ? (y > 0 ? 1 : 4) : y > 0 ? 2 : 3;
const WORD = (s: number) => (s > 0 ? "양수" : "음수");

/** 같은 점 열쇠 — 11-6 · 11-11 이 함께 쓴다 */
export const pointKey = (x0: number, y0: number) => {
  const g = gcd(Math.abs(x0), Math.abs(y0));
  const [u, v] = [Math.abs(x0) / g, Math.abs(y0) / g].sort((a, b) => a - b);
  return `h2f11:point:${u}|${v}`;
};

/** 중심의 부호를 (sx, sy) 로 잡았을 때 r 의 이차방정식 r² − 2Lr + M = 0 의 L · M */
const quad = (x0: number, y0: number, sx: number, sy: number) => ({
  L: sx * x0 + sy * y0,
  M: x0 * x0 + y0 * y0,
});
const value = (ask: number, L: number, M: number) =>
  ask ? 4 * L * L - 2 * M : 2 * L;

function solve(...[x0, y0, ask]: Args) {
  const [sx, sy] = [Math.sign(x0), Math.sign(y0)];
  const { L, M } = quad(x0, y0, sx, sy);
  const answer = value(ask, L, M);
  // ③ 사분면을 점과 다르게 — 한 좌표의 부호를 잘못(이웃한 사분면). 맞은편 사분면은 L 의 부호만 바뀌어 넓이의 합이 같고,
  // 두 근이 모두 음수라 «양수인 근» 확인에서 걸린다.
  const [wx, wy] = [-sx, sy];
  const w = quad(x0, y0, wx, wy);
  const slips = [value(ask, w.L, w.M)];
  return { sx, sy, L, M, answer, slips, D: 2 * Math.abs(x0 * y0) };
}

const isSquare = (v: number) => Number.isInteger(Math.sqrt(v));

function bad(...a: Args): string | false {
  const [x0, y0] = a;
  if (!x0 || !y0) return "점이 축 위 — 원이 하나";
  if (gcd(Math.abs(x0), Math.abs(y0)) !== 1) return "배수를 지운 점이 아님";
  const s = solve(...a);
  if (s.slips.includes(s.answer)) return "실수의 값이 정답과 같다";
  if ([Math.abs(x0), Math.abs(y0)].includes(Math.abs(s.answer)))
    return "답이 발문의 수와 같다";
  // 반지름이 정수이면 두 축에 접하는 원이 11-2 · HC20110 의 원(반지름마다 하나)과 같아진다 — 싣지 않는다
  if (isSquare(s.D)) return "반지름이 정수 — 11-2 · HC20110 의 원과 같은 원";
  return false;
}

function interleave(list: Args[]): Args[] {
  const lanes = [1, 2, 3, 4].map((qd) =>
    list.filter((a) => quadOf(a[0], a[1]) === qd),
  );
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
/** 첫 검토(fix-111a)를 지난 조건 */
const REVIEWED: Args[] = [
  [5, 3, 1],
  [-6, 5, 1],
  [-1, -4, 1],
  [3, -2, 0],
  [1, 3, 1],
  [-7, 2, 0],
  [-1, -5, 1],
  [3, -4, 1],
  [3, 7, 1],
  [-7, 6, 1],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    // 점마다 하나 — 물음은 넷에 하나꼴로 «합»(총괄 답 ③ — 합만 묻는 문항은 셋까지)
    const points = pick(
      span(-7, 7).flatMap((x0) =>
        span(-7, 7)
          .filter((y0) => !bad(x0, y0, 1) && !bad(x0, y0, 0))
          .map((y0): [number, number] => [x0, y0]),
      ),
      `${KEY}:pool`,
      400,
    );
    return interleave(
      points.map(([x0, y0], i): Args => [x0, y0, i % 4 === 1 ? 0 : 1]),
    );
  })());

export const pointBoth = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "한 점을 지나고 두 축에 접하는 원의 반지름",
  ability: "calculation",
  plan: "점이 있는 사분면으로 중심 (±r, ±r) 의 부호를 정하고, 원이 점을 지나는 조건에서 r 의 이차방정식을 세운다. 두 근이 모두 양수인지 확인한 뒤 근과 계수의 관계로 묻는 값을 구한다.",
  why: "두 축에 접하는 원은 두 접점을 뺀 나머지가 모두 한 사분면 위에 있으므로, 그 원이 지나는 점의 사분면이 곧 중심의 사분면이다 — 반지름은 이차방정식의 양수인 근이고 그런 원이 둘이다.",
  concepts: [2, 4],
  pre: [],
  bundle: "두 축과 한 점",
  prompt: [
    "점 $@$를 지나고 $x$축과 $y$축에 동시에 접하는 두 원의 반지름의 길이의 합을 구하시오.",
    "점 $@$를 지나고 $x$축과 $y$축에 동시에 접하는 두 원의 넓이의 합을 $S\\pi$라 할 때, $S$의 값을 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "축 위가 아닌 점 (x₀, y₀) · |x₀|, |y₀| 는 1 ~ 7 의 서로소 · 사분면 넷 · 물음 둘(합은 넷에 하나꼴) · 점 열쇠는 11-6 · 11-11 과 함께",
    when: "사분면을 잘못 잡아 중심을 (r, r) 로 놓고 근과 계수의 관계로 끝까지 셈한 값이 정답과 다르다. 원을 하나만 구하면 무리수가 나와 정수인 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "부호 정하기 · 이차방정식 세우기 · 근과 계수의 관계",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (x0, y0) => [pointKey(x0, y0)],
    count: 10,
    audit(...a) {
      const [x0, y0, ask] = a;
      return (
        byText(x0, y0, ask) !== solve(...a).answer && "다시 셈한 값과 다르다"
      );
    },
    // 묶음의 바탕(점의 사분면 = 중심의 사분면)을 빼면 사분면을 잘못 잡은 값이 나온다
    drop: (...a) => `$${ft(solve(...a).slips[0]!)}$`,
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [x0, y0, ask] = a;
    const s = solve(...a);
    const q = quadOf(x0, y0);
    const C = `(${s.sx > 0 ? "" : "-"}r, ${s.sy > 0 ? "" : "-"}r)`;
    const cx = s.sx > 0 ? "x-r" : "x+r";
    const cy = s.sy > 0 ? "y-r" : "y+r";
    const eq = `r^{2}-${2 * s.L}r+${s.M}=0`;
    const root = `${s.L}\\pm${rootText(s.D)}`;
    const lastStep = ask
      ? `두 원의 반지름의 길이를 $r_{1}$, $r_{2}$라 하면 근과 계수의 관계에서 $r_{1}+r_{2}=${2 * s.L}$, $r_{1}r_{2}=${s.M}$이다. 두 원의 넓이의 합은 $\\pi(r_{1}^{2}+r_{2}^{2})=\\pi\\{(r_{1}+r_{2})^{2}-2r_{1}r_{2}\\}=\\pi(${(2 * s.L) ** 2}-${2 * s.M})=${s.answer}\\pi$이므로 $S=${s.answer}$이다.`
      : `따라서 두 원의 반지름의 길이의 합은 근과 계수의 관계에서 $${2 * s.L}$이다.`;
    return scrub({
      branch: BRANCH[q - 1]!,
      form: ask,
      slots: [pt(x0, y0)],
      answer: `$${ft(s.answer)}$`,
      steps: [
        `두 축에 접하는 원은 두 접점을 뺀 나머지가 모두 한 사분면 위에 있다. 이 원이 제$${q}$사분면 위의 점 $${pt(x0, y0)}$를 지나므로 원의 중심도 제$${q}$사분면 위에 있어, 중심의 $x$좌표는 ${WORD(s.sx)}, $y$좌표는 ${WORD(s.sy)}이다.`,
        `반지름의 길이를 $r$라 하면 중심은 $${C}$이고 원의 방정식은 $(${cx})^{2}+(${cy})^{2}=r^{2}$이다.`,
        `이 원이 점 $${pt(x0, y0)}$를 지나므로 $(${ft(x0)}${s.sx > 0 ? "-" : "+"}r)^{2}+(${ft(y0)}${s.sy > 0 ? "-" : "+"}r)^{2}=r^{2}$이고, 정리하면 $${eq}$이다.`,
        `이 이차방정식의 근은 $r=${root}$이다. $${s.L}^{2}>${s.D}$이므로 두 근이 모두 양수이고, 조건을 만족하는 원은 두 개이다.`,
        lastStep,
      ],
    });
  },
  check([p], form) {
    const m = /^\((-?\d+), (-?\d+)\)$/.exec(String(p));
    need(!!m, "점을 읽을 수 없습니다.");
    const [x0, y0] = [Number(m![1]), Number(m![2])];
    const got = byText(x0, y0, form);
    const M = x0 * x0 + y0 * y0;
    const L = Math.abs(x0) + Math.abs(y0);
    // 사실: 반지름의 이차방정식(좌변)
    return res(n(got), [E(`r^{2}-${2 * L}r+${M}`)]);
  },
});

/** 네 사분면의 중심 (±r, ±r) 을 모두 넣어 양수인 실근을 모은 뒤 묻는 값을 셈한다 */
function byText(x0: number, y0: number, ask: number): number {
  const roots: number[] = [];
  for (const sx of [1, -1])
    for (const sy of [1, -1]) {
      // (x₀ − sx r)² + (y₀ − sy r)² = r² → r² − 2(sx x₀ + sy y₀) r + x₀² + y₀² = 0
      const L = sx * x0 + sy * y0;
      const M = x0 * x0 + y0 * y0;
      const disc = L * L - M;
      if (disc < 0) continue;
      for (const r of [L - Math.sqrt(disc), L + Math.sqrt(disc)])
        if (r > 0) roots.push(r);
    }
  need(roots.length === 2, "원이 둘이 아닙니다.");
  const v = ask ? roots[0]! ** 2 + roots[1]! ** 2 : roots[0]! + roots[1]!;
  const out = Math.round(v);
  need(Math.abs(out - v) < 1e-9, "정수가 아닙니다.");
  return out;
}
