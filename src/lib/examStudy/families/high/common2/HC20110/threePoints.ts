/**
 * 10-7 세 점을 지나는 원 (응용 · 단답형 · 그림 없음). 설계 §3 · 묶음 X.
 *
 * 판단 하나: 일반형 x²+y²+Ax+By+C=0 에 세 점을 넣어 A, B, C 의 연립일차방정식을 풀고, 반지름의 제곱 (A²+B²)/4 − C 로 넓이를 구한다.
 * 갈래: 한 점이 원점(C=0 이 바로 나온다) / 아님. 묻는 것: 넓이가 Sπ 일 때 S.
 * 핵심 실수(`test`): ① −C 를 반지름의 제곱으로 봄(중심이 원점이 아니면 다르다) ② A, B 를 중심의 좌표로 봄(절반 · 부호) —
 * 그 값으로 셈한 넓이가 정답과 다르다.
 * 총괄 ⑥: 세 점 열쇠를 10-9 · 10-15 와 함께 쓴다(평행이동 · 대칭 · 맞바꿈을 지운 세 점의 모양) · 세 점이 한 직선 위에 있지 않음을 본다.
 * 발문은 «세 점을 지나는 원»(총괄 ②).
 * 검산은 인쇄된 세 점으로 크라메르 공식을 써서 A, B, C 를 정확한 유리수로 구한다.
 */
import { n, need, res } from "../../check";
import { spec } from "../../spec";
import { circleKey, ft, pick, poly, pt, scrub, span } from "./kit";

const KEY = "circle-through-three-points";
/** 중심 (h, k), 반지름의 제곱 r2, 원 위의 세 격자점의 번호(그 원의 격자점 목록에서) */
type Args = [h: number, k: number, r2: number, i: number, j: number, l: number];
const BRANCH = ["한 점이 원점", "원점을 지나지 않음"] as const;

/** 원 (h, k), r² 위의 격자점(차례가 정해진 목록) */
export function lattice(h: number, k: number, r2: number): [number, number][] {
  const out: [number, number][] = [];
  const R = Math.floor(Math.sqrt(r2));
  for (let dx = -R; dx <= R; dx++)
    for (let dy = -R; dy <= R; dy++)
      if (dx * dx + dy * dy === r2) out.push([h + dx, k + dy]);
  return out;
}
function points(...[h, k, r2, i, j, l]: Args) {
  const L = lattice(h, k, r2);
  return [L[i], L[j], L[l]] as [number, number][];
}
export const collinear = ([a, b, c]: [number, number][]) =>
  (b![0] - a![0]) * (c![1] - a![1]) - (b![1] - a![1]) * (c![0] - a![0]) === 0;

/** 세 점의 모양 열쇠 — 평행이동(중심을 원점으로) · 여덟 대칭 · 맞바꿈을 지운다 */
export function triKey(ps: [number, number][], h: number, k: number) {
  const rel = ps.map(([x, y]) => [x - h, y - k] as const);
  const maps: ((p: readonly [number, number]) => string)[] = [];
  for (const sw of [false, true])
    for (const sx of [1, -1])
      for (const sy of [1, -1])
        maps.push(([x, y]) => {
          const [u, v] = sw ? [y, x] : [x, y];
          return `${sx * u},${sy * v}`;
        });
  const forms = maps.map((f) => rel.map(f).sort().join(";"));
  return `h2f10:tri:${forms.sort()[0]}`;
}

function solve(...a: Args) {
  const [h, k, r2] = a;
  const ps = points(...a);
  const [A, B, C] = [-2 * h, -2 * k, h * h + k * k - r2];
  const slips = [
    // ① −C 를 반지름의 제곱으로
    -C,
    // ② A, B 를 그대로 중심의 좌표로: (A² + B²) − C
    A * A + B * B - C,
  ];
  return { ps, A, B, C, slips };
}

function bad(...a: Args): string | false {
  const [h, k, r2, i, j, l] = a;
  const L = lattice(h, k, r2);
  if (!(i < j && j < l && l < L.length)) return "점의 번호가 차례가 아님";
  const s = solve(...a);
  if (collinear(s.ps)) return "세 점이 한 직선 위";
  if (s.ps.flat().some((v) => Math.abs(v) > 7)) return "좌표가 큼";
  if (!h && !k) return "중심이 원점";
  if (s.slips.some((v) => v === r2)) return "실수의 값이 정답과 같다";
  // 지름의 양 끝점이 들면 10-3 과 판단이 겹친다
  const [p, q2, w] = s.ps;
  const opp = (u: [number, number], v: [number, number]) =>
    u[0] + v[0] === 2 * h && u[1] + v[1] === 2 * k;
  if (opp(p!, q2!) || opp(p!, w!) || opp(q2!, w!)) return "지름의 양 끝점이 듦";
  return false;
}

const hasOrigin = (a: Args) =>
  solve(...a).ps.some(([x, y]) => x === 0 && y === 0);
function interleave(list: Args[]): Args[] {
  const lanes = [true, false].map((o) =>
    list.filter((a) => hasOrigin(a) === o),
  );
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
let pool: Args[] | undefined;
const all = () =>
  (pool ??= interleave(
    pick(
      span(-4, 4).flatMap((h) =>
        span(-4, 4).flatMap((k) =>
          [5, 10, 13, 17, 20, 25, 26, 29].flatMap((r2) => {
            const N = lattice(h, k, r2).length;
            return span(0, N - 1).flatMap((i) =>
              span(0, N - 1).flatMap((j) =>
                span(0, N - 1)
                  .map((l): Args => [h, k, r2, i, j, l])
                  .filter((a) => !bad(...a)),
              ),
            );
          }),
        ),
      ),
      `${KEY}:pool`,
      2000,
    ),
  ));

const eqOf = ([x, y]: [number, number]) =>
  `${poly([
    [x, "A"],
    [y, "B"],
    [1, "C"],
  ])}=${ft(-(x * x + y * y))}`;

export const threePoints = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "세 점을 지나는 원",
  ability: "calculation",
  plan: "원의 방정식을 x²+y²+Ax+By+C=0 으로 놓고 세 점을 넣어 A, B, C 의 연립일차방정식을 풀고, 반지름의 제곱을 구한다.",
  why: "세 점을 넣으면 A, B, C 에 대한 일차식 셋이 된다 — 두 식씩 빼어 C 를 지우면 A, B 가 나온다.",
  concepts: [3],
  pre: [],
  bundle: "X",
  prompt: [
    `세 점 $\\mathrm{P}(@, @)$, $\\mathrm{Q}(@, @)$, $\\mathrm{R}(@, @)$를 지나는 원의 넓이가 $S\\pi$일 때, $S$의 값을 구하시오.`,
  ],
  args: [],
  more: {
    domain:
      "중심 (h, k) 는 원점이 아닌 -4 ~ 4 의 정수, 반지름의 제곱은 격자점이 여럿인 5 · 10 · 13 · 17 · 20 · 25 · 26 · 29, 세 점의 좌표는 -7 ~ 7",
    when: "세 점이 한 직선 위에 있지 않고 지름의 양 끝점이 들지 않으며, −C 를 반지름의 제곱으로 본 값 · A, B 를 중심으로 본 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "연립일차방정식(미지수 셋) 한 번",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [h, k, r2] = a;
      return [triKey(solve(...a).ps, h, k), circleKey(h, k, r2)];
    },
    count: 10,
    audit(...a) {
      // 다른 길: 크라메르 공식으로 인쇄될 세 점에서 다시 구한다
      const [, , r2] = a;
      const got = cramer(solve(...a).ps);
      return got.r2 !== r2 && "세 점으로 다시 구한 r² 이 다르다";
    },
    // 묶음의 바탕(조건으로 원을 정함)을 빼면 −C 를 반지름의 제곱으로 본다
    drop: (...a) => `$${ft(solve(...a).slips[0]!)}$`,
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [h, k, r2] = a;
    const s = solve(...a);
    const [p, q2, w] = s.ps;
    return scrub({
      branch: BRANCH[hasOrigin(a) ? 0 : 1],
      slots: s.ps.flat(),
      answer: `$${ft(r2)}$`,
      steps: [
        `원의 방정식을 $x^{2}+y^{2}+Ax+By+C=0$으로 놓고 세 점을 넣으면 $${eqOf(p!)}$, $${eqOf(q2!)}$, $${eqOf(w!)}$이다.`,
        `세 식을 연립하여 풀면 $A=${ft(s.A)}$, $B=${ft(s.B)}$, $C=${ft(s.C)}$이다.`,
        `$x^{2}+y^{2}${poly([
          [s.A, "x"],
          [s.B, "y"],
          [s.C, ""],
        ]).replace(
          /^(?!-)/,
          "+",
        )}=0$을 완전제곱식으로 나타내면 중심은 $${pt(h, k)}$이고 반지름의 길이의 제곱은 $${ft(r2)}$이다.`,
        `따라서 넓이는 $${ft(r2)}\\pi$이므로 $S=${ft(r2)}$이다.`,
      ],
    });
  },
  check(slots) {
    // 인쇄된 세 점으로 크라메르 공식을 써서 A, B, C 를 구하고 r² 을 셈한다
    const v = slots.map((x) => Number(x));
    need(
      v.length === 6 && v.every((x) => Number.isInteger(x)),
      "좌표가 아닙니다.",
    );
    const ps: [number, number][] = [
      [v[0]!, v[1]!],
      [v[2]!, v[3]!],
      [v[4]!, v[5]!],
    ];
    need(!collinear(ps), "세 점이 한 직선 위에 있습니다.");
    const c = cramer(ps);
    return res(n(c.r2), [
      { name: "A", value: n(c.A) },
      { name: "B", value: n(c.B) },
      { name: "C", value: n(c.C) },
    ]);
  },
});

/** Ax+By+C = −(x²+y²) 셋을 크라메르 공식으로 */
export function cramer(ps: [number, number][]) {
  const rows = ps.map(([x, y]) => [x, y, 1, -(x * x + y * y)]);
  const det = (m: number[][]) =>
    m[0]![0]! * (m[1]![1]! * m[2]![2]! - m[1]![2]! * m[2]![1]!) -
    m[0]![1]! * (m[1]![0]! * m[2]![2]! - m[1]![2]! * m[2]![0]!) +
    m[0]![2]! * (m[1]![0]! * m[2]![1]! - m[1]![1]! * m[2]![0]!);
  const M = rows.map((r) => r.slice(0, 3));
  const D = det(M);
  need(D !== 0, "세 점이 한 직선 위에 있습니다.");
  const col = (c: number) =>
    det(M.map((r, i) => r.map((v, j) => (j === c ? rows[i]![3]! : v))));
  const [A, B, C] = [col(0) / D, col(1) / D, col(2) / D];
  const r2 = (A! * A! + B! * B!) / 4 - C!;
  need(
    [A, B, C, r2].every((x) => Number.isInteger(x)),
    "계수가 정수가 아닙니다.",
  );
  return { A: A!, B: B!, C: C!, r2 };
}
