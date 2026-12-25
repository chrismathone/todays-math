/**
 * 12-12 문자가 든 원의 중심이 그리는 도형(과정) (심화상 · 서술형 · 그림 없음). 설계 §3 · 묶음 «중심 · 매개변수».
 *
 * 판단: x² + y² − 2(pk + q)x − 2(rk + s)y + (c₂k² + c₁k + c₀) = 0 → 완전제곱식 → 중심 (pk + q, rk + s) · 반지름의 제곱 −a(k − k₁)(k − k₂) →
 * 원이 될 조건(반지름의 제곱 > 0)의 이차부등식(공통수학1) → k₁ < k < k₂ → 중심이 그리는 것은 두 끝점을 잇는 선분(양 끝 제외) → 그 길이.
 * 총괄 답 3: 선분이어도 되고 그 길이를 묻는다 · 끝점을 넣었는지는 깎지 않는다 · 만점은 k 의 범위에 달렸다.
 * 채점(첫 검토 HC20111 의 규칙): 부분 점수 칸에 «점수를 주지 않는다»를 쓰지 않는다 · 앞 기준의 틀린 범위를 바르게 이어 간 답은 다시 깎지 않는다.
 * 핵심 실수(`test`): 길이를 k 의 범위의 폭으로 봄(√(p² + r²) 를 빠뜨림) — p² + r² ≠ 1 이라 늘 다르다.
 * 같은 문항: k 를 옮기기(k → k + t) · 중심을 옮기기는 같은 문항이다 — 열쇠는 중심이 움직이는 방향 · 범위의 폭 · a.
 */
import {
  E,
  at,
  coef,
  eq,
  minus,
  n as num,
  need,
  plus,
  put,
  res,
  times,
} from "../../check";
import { spec } from "../../spec";
import { dihedral, ft, gcd, pick, poly, pt, scrub, span } from "./kit";

const KEY = "k-centre-segment-written";
/** 중심이 움직이는 방향 (p, r) · 중심의 상수 (q, s) · 반지름의 제곱의 이차항 −a · 범위의 끝 k₁ · 폭 Δ */
type Args = [
  p: number,
  r: number,
  q: number,
  s: number,
  a: number,
  k1: number,
  w: number,
];
const DIRS: readonly [number, number][] = [
  [2, 0],
  [0, 2],
  [3, 0],
  [0, 3],
  [3, 4],
  [4, 3],
  [3, -4],
  [4, -3],
];

function solve(...[p, r, q, s, a, k1, w]: Args) {
  const k2 = k1 + w;
  const c2 = p * p + r * r + a;
  const c1 = 2 * (p * q + r * s) - a * (k1 + k2);
  const c0 = q * q + s * s + a * k1 * k2;
  const unit = Math.sqrt(p * p + r * r);
  const answer = w * unit;
  return { k2, c2, c1, c0, unit, answer, slip: w };
}

function bad(...a: Args): string | false {
  const [p, r, q, s, , k1] = a;
  const t = solve(...a);
  if (Math.abs(t.c1) > 40 || Math.abs(t.c0) > 40) return "계수가 큼";
  if (t.slip === t.answer) return "실수의 값이 정답과 같다";
  const printed = [p, r, q, s, t.c2, t.c1, t.c0, k1, t.k2].map(Math.abs);
  if (printed.includes(t.answer)) return "답이 발문의 수와 같다";
  // 끝점이 원점이면 «원점과 …»로 읽혀 갈래가 생기지 않게 둘 다 원점이 아닌 것만
  if ([k1, t.k2].some((k) => p * k + q === 0 && r * k + s === 0))
    return "끝점이 원점";
  return false;
}

const BRANCH = [
  "선분이 좌표축에 평행",
  "선분이 좌표축에 평행하지 않음",
] as const;
const branchOf = (p: number, r: number) => (p === 0 || r === 0 ? 0 : 1);

function interleave(list: Args[]): Args[] {
  const lanes = [1, 0].map((br) =>
    list.filter((a) => branchOf(a[0], a[1]) === br),
  );
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
/** 첫 검토(fix-112a)를 지난 조건(통과) */
const REVIEWED: Args[] = [
  [3, -4, -1, 3, 1, 1, 3],
  [2, 0, 3, 0, 2, 0, 4],
  [3, -4, 2, -2, 2, 2, 1],
  [0, 3, -2, 3, 1, -3, 4],
  [3, 4, 3, 0, 3, -2, 4],
  [0, 2, -1, -3, 3, -3, 4],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= interleave(
    pick(
      DIRS.flatMap(([p, r]) =>
        span(-3, 3).flatMap((q) =>
          span(-3, 3).flatMap((s) =>
            [1, 2, 3].flatMap((a) =>
              span(-3, 2).flatMap((k1) =>
                span(1, 4).map((w): Args => [p, r, q, s, a, k1, w]),
              ),
            ),
          ),
        ),
      ).filter((a) => !bad(...a)),
      `${KEY}:pool`,
      3000,
    ),
  ));

/** −2(pk + q)v 의 글(p 가 0 이면 수만) */
/** 항 하나를 앞의 부호와 함께 */
const signed = (text: string) =>
  text === "" || text.startsWith("-") ? text : `+${text}`;
const term = (p: number, q: number, v: string) => {
  if (p === 0) return q === 0 ? "" : signed(poly([[-2 * q, v]]));
  if (q === 0) return signed(poly([[-2 * p, `k${v}`]]));
  // k 의 계수가 음수이면 −2(−4k + 3)y 대신 +2(4k − 3)y
  const [c, kp, kq] = p < 0 ? ["+2", -p, -q] : ["-2", p, q];
  return `${c}(${poly([
    [kp, "k"],
    [kq, ""],
  ])})${v}`;
};
/** 완전제곱식의 한 칸: (v − (pk + q))² */
function square(v: string, p: number, q: number) {
  if (p === 0)
    return q === 0
      ? `${v}^{2}`
      : `(${v}${q < 0 ? "+" : "-"}${Math.abs(q)})^{2}`;
  if (q === 0) return `(${v}${signed(poly([[-p, "k"]]))})^{2}`;
  const [c, kp, kq] = p < 0 ? ["+", -p, -q] : ["-", p, q];
  return `\\{${v}${c}(${poly([
    [kp, "k"],
    [kq, ""],
  ])})\\}^{2}`;
}
/** 방정식의 좌변 */
const lhsText = (...a: Args) => {
  const [p, r, q, s] = a;
  const t = solve(...a);
  return `x^{2}+y^{2}${term(p, q, "x")}${term(r, s, "y")}+${poly([
    [t.c2, "k^{2}"],
    [t.c1, "k"],
    [t.c0, ""],
  ])}`;
};
/** 중심이 놓인 직선(k 를 지운 식) */
function lineText(p: number, r: number, q: number, s: number) {
  if (r === 0) return `y=${ft(s)}`;
  if (p === 0) return `x=${ft(q)}`;
  // r x − p y − r q + p s = 0
  let [A, B, C] = [r, -p, -r * q + p * s];
  const g = [A, B, C].reduce((x, y) => gcd(Math.abs(x), Math.abs(y)));
  [A, B, C] = [A / g, B / g, C / g];
  if (A < 0) [A, B, C] = [-A, -B, -C];
  return `${poly([
    [A, "x"],
    [B, "y"],
    [C, ""],
  ])}=0`;
}

export const kSegmentWritten = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "심화상",
  title: "문자가 든 원의 중심이 그리는 도형(과정)",
  ability: "reasoning",
  plan: "완전제곱식으로 고쳐 중심과 반지름의 제곱을 k 의 식으로 쓴다. 원이 되려면 반지름의 제곱이 양수여야 하므로 이차부등식을 풀어 k 의 범위를 구한다. 중심의 좌표에서 k 를 지워 직선을 얻고, k 의 범위로 그 일부인 선분의 두 끝점과 길이를 구한다.",
  why: "중심은 k 에 대한 일차식이라 직선 위를 움직이지만, 원이 되는 k 는 반지름의 제곱이 양수인 범위뿐이다 — 그래서 중심이 그리는 것은 직선 전체가 아니라 두 끝점 사이의 선분이다.",
  concepts: [2, 3],
  pre: [],
  bundle: "중심 · 매개변수",
  prompt: [
    "$x$, $y$에 대한 방정식 $@=0$이 원을 나타내도록 실수 $k$의 값이 변할 때, 이 원의 중심이 그리는 도형의 길이를 구하는 과정을 서술하시오.",
  ],
  args: [],
  more: {
    domain:
      "중심이 움직이는 방향 (2, 0) · (0, 2) · (3, 0) · (0, 3) · (3, ±4) · (4, ±3) · 중심의 상수 -3 ~ 3 · 반지름의 제곱의 이차항 -1 ~ -3 · k 의 범위의 끝 -3 ~ 6(폭 1 ~ 4) · 계수 40 이하",
    when: "길이를 k 의 범위의 폭으로 본 값이 정답과 다르다(방향의 크기가 1 이 아니다).",
    branch: BRANCH.join(" / "),
    load: "완전제곱식 · 원이 될 조건 · 이차부등식 · k 를 지워 직선 · 선분의 끝점 · 길이",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [p, r, , , aa, , w] = a;
      return [`h2f12:kseg:${dihedral(p, r)}|${w}|${aa}`];
    },
    count: 6,
    audit(...a) {
      return (
        byText(lhsText(...a)).value !== solve(...a).answer &&
        "다시 셈한 값과 다르다"
      );
    },
    // 묶음의 바탕(중심은 k 의 일차식 — 방향의 크기)을 빼면 범위의 폭만 본 값
    drop: (...a) => `$${ft(solve(...a).slip)}$`,
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [p, r, q, s, aa, k1, w] = a;
    const t = solve(...a);
    const X = poly([
      [p, "k"],
      [q, ""],
    ]);
    const Y = poly([
      [r, "k"],
      [s, ""],
    ]);
    const R2 = poly([
      [-aa, "k^{2}"],
      [aa * (k1 + t.k2), "k"],
      [-aa * k1 * t.k2, ""],
    ]);
    const monic = poly([
      [1, "k^{2}"],
      [-(k1 + t.k2), "k"],
      [k1 * t.k2, ""],
    ]);
    const fac = (k: number) =>
      k === 0 ? "k" : `(k${k < 0 ? "+" : "-"}${Math.abs(k)})`;
    const [C1, C2] = [
      pt(p * k1 + q, r * k1 + s),
      pt(p * t.k2 + q, r * t.k2 + s),
    ];
    const [dx, dy] = [p * w, r * w];
    // 축에 평행하면 끝점의 좌표의 차로, 아니면 두 점 사이의 거리로
    const ends = [
      r === 0 ? [p * k1 + q, p * t.k2 + q] : [r * k1 + s, r * t.k2 + s],
    ].map(([u, v]) => [Math.max(u!, v!), Math.min(u!, v!)])[0]!;
    const len =
      p === 0 || r === 0
        ? `${ends[0]}-${ends[1]! < 0 ? `(${ends[1]})` : ends[1]}`
        : `\\sqrt{${dx * dx}+${dy * dy}}`;
    const [xPart, yPart] = [square("x", p, q), square("y", r, s)];
    return scrub({
      branch: BRANCH[branchOf(p, r)]!,
      form: 0,
      slots: [lhsText(...a)],
      answer: `$${ft(t.answer)}$`,
      steps: [
        `주어진 방정식을 완전제곱식으로 고쳐 중심과 반지름의 길이의 제곱을 $k$의 식으로 나타내고, 원이 될 조건으로 $k$의 범위를 구한다.`,
        [
          `완전제곱식으로 고치면 $${xPart}+${yPart}=${R2}$이므로 중심은 $(${X}, ${Y})$이고 반지름의 길이의 제곱은 $${R2}$이다.`,
          `완전제곱식으로 고쳤으나 중심의 좌표의 부호를 잘못 읽었거나 우변을 정리하는 계산이 틀렸다. 중심의 부호를 잘못 읽은 것은 선분의 길이를 바꾸지 않으므로 뒤 기준에서 다시 깎지 않는다.`,
          `$x^{2}+y^{2}+Ax+By+C=0$이 원일 조건 $A^{2}+B^{2}-4C>0$으로 바로 세워도 된다.`,
          `$x$, $y$의 계수를 $2$로 나누지 않고 중심의 좌표로 읽었다.`,
          undefined,
          { evidence: "반지름의 길이의 제곱을 $k$로 나타낸 식" },
        ],
        [
          `원이 되려면 반지름의 길이의 제곱이 양수여야 하므로 $${R2}>0$이다. 양변을 $${-aa}$로 나누면 $${monic}<0$, 곧 $${fac(k1)}${fac(t.k2)}<0$이므로 $${k1}<k<${t.k2}$이다.`,
          `부등식을 바르게 세웠으나 근을 잘못 구했거나 음수로 나눌 때 부등호의 방향을 바꾸지 않았다.`,
          `등호를 넣어 $${k1}\\le k\\le ${t.k2}$로 써도 이 기준의 점수를 준다. 끝점을 넣었는지는 따지지 않는다.`,
          `원이 될 조건을 따지지 않아 $k$의 범위를 구하지 않았다.`,
          undefined,
          { evidence: "원이 될 조건에서 얻은 $k$의 범위" },
        ],
        [
          `중심의 좌표를 $(x, y)$라 하면 $x=${X}$, $y=${Y}$이므로 $k$를 지우면 중심은 직선 $${lineText(p, r, q, s)}$ 위에 있다. $${k1}<k<${t.k2}$이므로 중심이 그리는 도형은 두 점 $${C1}$, $${C2}$를 잇는 선분(양 끝 제외)이고, 그 길이는 $${len}=${ft(t.answer)}$이다.`,
          `선분임을 알았으나 끝점의 좌표나 길이를 잘못 셈했다. 앞 기준의 범위가 틀렸어도 그 범위로 끝점과 길이를 바르게 셈했으면 여기서 다시 깎지 않는다.`,
          `$k$의 범위의 폭에 중심의 좌표에서 $k$의 계수로 만든 $${p === 0 || r === 0 ? Math.abs(p) + Math.abs(r) : `\\sqrt{${p * p}+${r * r}}`}$를 곱해 구해도 된다. 양 끝을 넣은 선분으로 써도 깎지 않는다.`,
          `선분의 길이를 $k$의 범위의 폭 $${w}$로 보았다.`,
          undefined,
          { evidence: "중심이 그리는 선분의 두 끝점과 길이" },
        ],
        `따라서 원의 중심이 그리는 도형의 길이는 $${ft(t.answer)}$이다.`,
      ],
    });
  },
  check([lhs]) {
    const got = byText(String(lhs));
    // 채점 줄마다의 사실: 반지름의 제곱(k 의 식) · k 의 범위를 가르는 이차식 · 중심의 좌표(k 의 식)
    return res(
      num(got.value),
      [got.R2],
      [got.monic],
      [eq("x", got.X), eq("y", got.Y)],
    );
  },
});

/**
 * 인쇄된 방정식으로(저작 쪽 셈을 부르지 않는다): x², y² 의 계수가 1 인지 보고 중심 · 반지름의 제곱을 k 의 식으로 읽는다 →
 * 반지름의 제곱 > 0 의 범위의 두 끝 → 그 두 끝에서의 중심 사이의 거리.
 */
function byText(text: string) {
  const L = E(text);
  need(
    at(coef(L, "x", 2), "k", 0) === 1 && at(coef(L, "y", 2), "k", 0) === 1,
    "원의 방정식이 아닙니다.",
  );
  const X = times(coef(L, "x", 1), num(-1, 2));
  const Y = times(coef(L, "y", 1), num(-1, 2));
  const C = put(put(L, "x", 0), "y", 0);
  const R2 = minus(plus(times(X, X), times(Y, Y)), C);
  const [g0, g1, gm] = [at(R2, "k", 0), at(R2, "k", 1), at(R2, "k", -1)];
  const A = (g1 + gm) / 2 - g0;
  const B = (g1 - gm) / 2;
  need(A < 0, "k 의 범위가 막혀 있지 않습니다.");
  const D = B * B - 4 * A * g0;
  need(D > 0, "원이 되는 k 가 없습니다.");
  const width = Math.sqrt(D) / Math.abs(A);
  const [px, py] = [
    at(X, "k", 1) - at(X, "k", 0),
    at(Y, "k", 1) - at(Y, "k", 0),
  ];
  const v = width * Math.sqrt(px * px + py * py);
  const value = Math.round(v);
  need(Math.abs(v - value) < 1e-9, "정수가 아닙니다.");
  return { value, R2, monic: times(R2, num(1, A)), X, Y };
}
