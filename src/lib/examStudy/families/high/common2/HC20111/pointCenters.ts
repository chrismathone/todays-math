/**
 * 11-6 한 점을 지나고 두 축에 접하는 두 원의 중심 사이의 거리 (응용 · 객관식 · 그림 없음). 설계 §3 · 묶음 «두 축과 한 점».
 *
 * 판단: 11-5 처럼 r² − 2Lr + M = 0(L = |x₀| + |y₀|, M = x₀² + y₀²) 의 두 근이 두 반지름 → 두 중심 (±r₁, ±r₁) · (±r₂, ±r₂) 는
 * 직선 y = x(제1 · 3사분면) 또는 y = −x(제2 · 4사분면) 위에 있어 거리는 √2|r₁ − r₂| — (r₁ − r₂)² = (r₁ + r₂)² − 4r₁r₂ = 8|x₀y₀|.
 * 갈래 둘은 두 중심이 놓이는 직선(y = x / y = −x). 설계의 «합 · 곱으로 / 근을 구해»는 풀이의 길이라 갈래로 두지 않았다 —
 * 근을 구해도 되는 점(반지름이 정수인 점)은 (1, 2) · (1, 8) · (2, 9) · (8, 9) 넷뿐이라 원의 방정식을 쓰는 11-11 에 남긴다.
 * 묻는 것 둘: 거리 d(답은 근호 하나) · d²(정수 — «구하고 제곱하지 않은» 값이 정답보다 작아 정답을 ⑤ 에 둘 수 있다).
 * 핵심 실수(보기 — 실수대로 끝까지 셈한 값): √2 를 빠뜨림(반지름의 차를 거리로) · 두 근의 차를 ± 뒤의 값으로(2 를 빠뜨림)
 * · 둘 다 · (r₁ − r₂)² 을 (r₁ + r₂)² − 2r₁r₂ 로 · 반지름의 합으로 · 제곱(하지 않음).
 * 점 열쇠는 11-5 · 11-11 과 함께 쓴다(총괄 답 ③).
 */
import { E, n, need, res } from "../../check";
import type { Wrong } from "../../spec";
import { spec } from "../../spec";
import { rootText } from "../HC20110/kit";
import { pointKey } from "./pointBoth";
import { ft, gcd, pick, pt, scrub, span } from "./kit";

const KEY = "point-both-axes-centers";
/** 점의 x좌표 · y좌표 · 묻는 것(0 거리 · 1 거리의 제곱) · 정답보다 작은 보기의 수 */
type Args = [x0: number, y0: number, ask: number, pos: number];
const BRANCH = ["두 중심이 직선 y = x 위", "두 중심이 직선 y = −x 위"] as const;
const quadOf = (x: number, y: number) =>
  x > 0 ? (y > 0 ? 1 : 4) : y > 0 ? 2 : 3;
const WORD = (s: number) => (s > 0 ? "양수" : "음수");
const isSquare = (v: number) => Number.isInteger(Math.sqrt(v));

type Cand = { v: number; t: string; why: string };
/** 거리의 제곱 N 으로 보기 하나 — 거리를 물으면 √N, 제곱을 물으면 N */
const opt = (ask: number, N: number, why: string): Cand =>
  ask ? { v: N, t: ft(N), why } : { v: Math.sqrt(N), t: rootText(N), why };

function cands(x0: number, y0: number, ask: number): Cand[] {
  const [X, Y] = [Math.abs(x0), Math.abs(y0)];
  const L = X + Y;
  const M = X * X + Y * Y;
  const half = rootText(2 * X * Y);
  return [
    opt(
      ask,
      8 * X * Y,
      "두 중심 사이의 거리를 두 반지름의 길이의 차 $|r_{1}-r_{2}|$로 보았다.",
    ),
    opt(
      ask,
      4 * X * Y,
      `두 반지름의 길이의 차를 근의 $\\pm$ 뒤의 값 $${half}$로 보았다.`,
    ),
    opt(
      ask,
      2 * X * Y,
      `두 반지름의 길이의 차를 근의 $\\pm$ 뒤의 값 $${half}$로 보고, 그 값을 두 중심 사이의 거리로 썼다.`,
    ),
    opt(
      ask,
      2 * (4 * L * L - 2 * M),
      "$(r_{1}-r_{2})^{2}=(r_{1}+r_{2})^{2}-2r_{1}r_{2}$로 셈했다.",
    ),
    opt(
      ask,
      8 * L * L,
      "두 중심 사이의 거리를 $\\sqrt{2}(r_{1}+r_{2})$로 보아 두 반지름의 길이의 합을 썼다.",
    ),
    ask
      ? {
          v: Math.sqrt(16 * X * Y),
          t: rootText(16 * X * Y),
          why: "두 중심 사이의 거리를 구하고 제곱하지 않았다.",
        }
      : {
          v: 16 * X * Y,
          t: ft(16 * X * Y),
          why: "두 중심 사이의 거리의 제곱을 답으로 썼다.",
        },
  ];
}

function solve(...[x0, y0, ask, pos]: Args) {
  const [X, Y] = [Math.abs(x0), Math.abs(y0)];
  const N = 16 * X * Y;
  const answer = opt(ask, N, "");
  const list = cands(x0, y0, ask);
  const seen = new Set([answer.t]);
  const uniq = list.filter((w) => !seen.has(w.t) && (seen.add(w.t), true));
  const low = uniq.filter((w) => w.v < answer.v).slice(0, pos);
  const high = uniq.filter((w) => w.v > answer.v).slice(0, 4 - pos);
  const wrongs =
    low.length === pos && high.length === 4 - pos
      ? [...low, ...high]
      : undefined;
  return {
    X,
    Y,
    L: X + Y,
    M: X * X + Y * Y,
    D: 2 * X * Y,
    N,
    answer,
    list,
    wrongs,
  };
}

function bad(...a: Args): string | false {
  const [x0, y0] = a;
  if (!x0 || !y0) return "점이 축 위 — 원이 하나";
  if (gcd(Math.abs(x0), Math.abs(y0)) !== 1) return "배수를 지운 점이 아님";
  // 거리를 묻는 것이 이 유형의 물음이다 — 거리의 제곱은 정답을 ⑤ 에 둘 때만 쓴다(거리로는 정답보다 작은 실수가 셋뿐)
  if (a[2] === 1 && a[3] !== 4) return "거리의 제곱은 정답을 ⑤ 에 둘 때만";
  const s = solve(...a);
  if (isSquare(s.D)) return "반지름이 정수 — 11-11 에 남긴다";
  if (!s.wrongs) return "그 자리에 정답을 두는 서로 다른 핵심 실수 넷이 없다";
  // √2 를 빠뜨린 실수는 보기에 꼭 든다(설계 §3 의 막을 오해)
  if (!s.wrongs.some((w) => w.t === s.list[0]!.t))
    return "√2 를 빠뜨린 실수가 보기에 없다";
  return false;
}

function byPlace(list: Args[]): Args[] {
  const lanes = [4, 3, 2, 1, 0].flatMap((p) =>
    [1, 0].flatMap((ask) =>
      [true, false].map((yx) =>
        list.filter(
          (a) =>
            a[3] === p &&
            a[2] === ask &&
            [1, 3].includes(quadOf(a[0], a[1])) === yx,
        ),
      ),
    ),
  );
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
/** 첫 검토(fix-111a)를 지난 조건 */
const REVIEWED: Args[] = [
  [1, 9, 1, 4],
  [7, -5, 0, 3],
  [1, 7, 0, 2],
  [-5, 8, 0, 1],
  [9, 5, 0, 3],
  [-9, 4, 0, 2],
  [7, 9, 0, 1],
  [7, -8, 0, 3],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const list = pick(
      span(-9, 9).flatMap((x0) =>
        span(-9, 9).flatMap((y0) =>
          [0, 1].flatMap((ask) =>
            span(0, 4)
              .map((pos): Args => [x0, y0, ask, pos])
              .filter((a) => !bad(...a)),
          ),
        ),
      ),
      `${KEY}:pool`,
      2000,
    );
    // 거리의 제곱을 묻는 문항은 갈래마다 처음 나온 점 하나에만 — 이 유형의 물음은 거리다
    const keep = new Set<string>();
    for (const yx of [true, false]) {
      const first = list.find(
        (a) => a[2] === 1 && [1, 3].includes(quadOf(a[0], a[1])) === yx,
      );
      if (first) keep.add(`${first[0]}|${first[1]}`);
    }
    return byPlace(list.filter((a) => !a[2] || keep.has(`${a[0]}|${a[1]}`)));
  })());

export const pointCenters = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "응용",
  title: "한 점을 지나고 두 축에 접하는 두 원의 중심 사이의 거리",
  ability: "calculation",
  plan: "점의 사분면으로 중심 (±r, ±r) 을 정해 r 의 이차방정식을 세우고, 두 중심이 직선 y = x 또는 y = −x 위에 있으므로 거리를 √2|r₁ − r₂| 로 나타낸 뒤 (r₁ − r₂)² = (r₁ + r₂)² − 4r₁r₂ 로 구한다.",
  why: "두 축에 접하는 원의 중심은 (±r, ±r) 이라 한 사분면 안에서는 한 직선 위에 있다 — 그 직선 위의 두 점 사이의 거리는 x좌표의 차의 √2 배다.",
  concepts: [2, 4],
  pre: [],
  bundle: "두 축과 한 점",
  prompt: [
    "점 $@$를 지나고 $x$축과 $y$축에 동시에 접하는 두 원의 중심 사이의 거리는?",
    "점 $@$를 지나고 $x$축과 $y$축에 동시에 접하는 두 원의 중심 사이의 거리를 $d$라 할 때, $d^{2}$의 값은?",
  ],
  args: [],
  more: {
    domain:
      "축 위가 아닌 점 (x₀, y₀) · |x₀|, |y₀| 는 1 ~ 9 의 서로소 · 반지름이 무리수인 점(2|x₀y₀| 가 제곱수가 아님) · 물음 둘(거리 · 거리의 제곱) · 점 열쇠는 11-5 · 11-11 과 함께",
    when: "핵심 실수 넷의 값이 서로 다르고 정답보다 작은 것이 pos 개이며, √2 를 빠뜨린 값이 보기에 든다.",
    branch: BRANCH.join(" / "),
    load: "부호 정하기 · 이차방정식 · 근과 계수의 관계 · 직선 위의 두 점 사이의 거리",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => `${a[0]}|${a[1]}|${a[2]}`,
    same: (x0, y0) => [pointKey(x0, y0)],
    count: 8,
    audit(...a) {
      const [x0, y0, ask] = a;
      const s = solve(...a);
      if (Math.abs(byText(x0, y0, ask) - s.answer.v) > 1e-9)
        return "정답을 다른 길로 구한 값과 다르다";
      // 오답 설명대로 다시: 두 근을 직접 구해 실수대로 셈한다
      const [r1, r2] = roots(x0, y0);
      const diff = Math.abs(r1 - r2);
      const sq = (d: number) => (ask ? d * d : d);
      const redo = new Map<string, number>([
        ["그 값을 두 중심 사이의 거리로", sq(diff / 2)],
        ["$|r_{1}-r_{2}|$로", sq(diff)],
        ["근의 $\\pm$ 뒤의 값", sq(Math.SQRT2 * (diff / 2))],
        [
          "-2r_{1}r_{2}",
          sq(Math.SQRT2 * Math.sqrt((r1 + r2) ** 2 - 2 * r1 * r2)),
        ],
        ["반지름의 길이의 합", sq(Math.SQRT2 * (r1 + r2))],
        ["제곱하지 않았다", Math.SQRT2 * diff],
        ["제곱을 답으로", 2 * diff * diff],
      ]);
      for (const w of s.wrongs ?? []) {
        const hit = [...redo].find(([t]) => w.why.includes(t));
        if (!hit || Math.abs(hit[1] - w.v) > 1e-9)
          return `오답 설명대로 다시 구한 값이 보기와 다르다: ${w.why}`;
      }
      return false;
    },
    // 묶음의 바탕(두 중심이 y = ±x 위 — 거리는 x좌표의 차의 √2 배)을 빼면 반지름의 차를 거리로 쓴다
    drop: (...a) => `$${solve(...a).list[0]!.t}$`,
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [x0, y0, ask] = a;
    const s = solve(...a);
    const [sx, sy] = [Math.sign(x0), Math.sign(y0)];
    const q = quadOf(x0, y0);
    const line = sx === sy ? "y=x" : "y=-x";
    const C = (r: string) =>
      `(${sx > 0 ? "" : "-"}${r}, ${sy > 0 ? "" : "-"}${r})`;
    const wrong: Wrong[] = s.wrongs!.map((w) => [`$${w.t}$`, w.why]);
    const dist = rootText(s.N);
    return scrub({
      branch: BRANCH[sx === sy ? 0 : 1],
      form: ask,
      slots: [pt(x0, y0)],
      answer: `$${s.answer.t}$`,
      wrong,
      roots: true,
      steps: [
        `두 축에 접하는 원은 두 접점을 뺀 나머지가 모두 한 사분면 위에 있고 이 원이 제$${q}$사분면 위의 점 $${pt(x0, y0)}$를 지나므로, 중심의 $x$좌표는 ${WORD(sx)}, $y$좌표는 ${WORD(sy)}이다. 반지름의 길이를 $r$라 하면 중심은 $${C("r")}$이다.`,
        `원이 점 $${pt(x0, y0)}$를 지나므로 $(${ft(x0)}${sx > 0 ? "-" : "+"}r)^{2}+(${ft(y0)}${sy > 0 ? "-" : "+"}r)^{2}=r^{2}$, 곧 $r^{2}-${2 * s.L}r+${s.M}=0$이다. 근은 $r=${s.L}\\pm${rootText(s.D)}$이고 $${s.L}^{2}>${s.D}$이므로 두 근이 모두 양수이고, 조건을 만족하는 원은 두 개이다.`,
        `두 원의 반지름의 길이를 $r_{1}$, $r_{2}$라 하면 두 중심 $${C("r_{1}")}$, $${C("r_{2}")}$는 직선 $${line}$ 위에 있으므로 두 중심 사이의 거리는 $\\sqrt{(r_{1}-r_{2})^{2}+(r_{1}-r_{2})^{2}}=\\sqrt{2}\\,|r_{1}-r_{2}|$이다.`,
        `근과 계수의 관계에서 $r_{1}+r_{2}=${2 * s.L}$, $r_{1}r_{2}=${s.M}$이므로 $(r_{1}-r_{2})^{2}=(r_{1}+r_{2})^{2}-4r_{1}r_{2}=${4 * s.L * s.L}-${4 * s.M}=${8 * s.X * s.Y}$이다.`,
        ask
          ? `따라서 $d^{2}=2(r_{1}-r_{2})^{2}=${s.N}$이다.`
          : `따라서 두 중심 사이의 거리는 $\\sqrt{2}\\times${rootText(8 * s.X * s.Y)}=${dist}$이다.`,
      ],
    });
  },
  check([p], form) {
    const m = /^\((-?\d+), (-?\d+)\)$/.exec(String(p));
    need(!!m, "점을 읽을 수 없습니다.");
    const [x0, y0] = [Number(m![1]), Number(m![2])];
    const d2 = Math.round(byText(x0, y0, 1));
    const L = Math.abs(x0) + Math.abs(y0);
    const M = x0 * x0 + y0 * y0;
    // 사실: 근과 계수의 관계의 두 값 · 반지름의 차의 제곱
    const facts = [2 * L, M, d2 / 2];
    return form ? res(n(d2), facts) : res(E(`\\sqrt{${d2}}`), facts);
  },
});

/** 네 사분면의 중심 (±r, ±r) 을 모두 넣어 양수인 실근 둘(작은 것 먼저) */
function roots(x0: number, y0: number): [number, number] {
  const out: number[] = [];
  for (const sx of [1, -1])
    for (const sy of [1, -1]) {
      const L = sx * x0 + sy * y0;
      const disc = L * L - (x0 * x0 + y0 * y0);
      if (disc < 0) continue;
      for (const r of [L - Math.sqrt(disc), L + Math.sqrt(disc)])
        if (r > 0) out.push(r);
    }
  need(out.length === 2, "원이 둘이 아닙니다.");
  return [Math.min(...out), Math.max(...out)];
}
/** 두 중심 사이의 거리(ask 1 이면 그 제곱) — 두 근으로 중심을 세워 잰다 */
function byText(x0: number, y0: number, ask: number): number {
  const [r1, r2] = roots(x0, y0);
  const [sx, sy] = [Math.sign(x0), Math.sign(y0)];
  const d2 = (sx * (r1 - r2)) ** 2 + (sy * (r1 - r2)) ** 2;
  return ask ? Math.round(d2) : Math.sqrt(d2);
}
