/**
 * 11-7 한 축에 접하고 두 점을 지나는 원 (응용 · 단답형 · 그림 없음). 설계 §3 · 묶음 «한 축과 두 점».
 *
 * 판단: x축에 접하면 중심 (a, ±r) — 두 점이 축의 같은 쪽에 있으므로 중심도 그쪽이다. 두 점까지의 거리가 r 이라
 * (a − p)² + q² = 2|q|r 이 두 점에서 성립한다. 두 식을 빼면 r 이 a 의 일차식 → 넣으면 a 의 이차방정식 → 서로 다른 두 실근이라
 * 원이 둘(두 점을 잇는 직선이 축과 평행하면 a 가 하나 — 원이 하나). y축은 x · y 를 맞바꾼 꼴.
 * 원이 몇 개인지가 판단이라 물음은 «모든 원의 반지름의 길이의 합» · «모든 원의 중심의 (축 방향)좌표의 합»(총괄 답 ⑦ — 둘을 모두 묻는다).
 * 두 근이 정수가 아니어도 된다 — 근과 계수의 관계와 r 의 일차식으로 합을 구한다(중심 · 반지름이 모두 정수인 짜임은 범위 안에 스무 가지 남짓이라
 * 배수를 지우면 모자란다). 두 점을 잇는 직선이 축과 평행한 문항은 둘까지.
 * 핵심 실수(`test` — 실수대로 끝까지 셈한 값이 정답과 다름): ④ 원이 둘인데 하나만 ① 접하는 축과 좌표를 바꿈(x축에 접하는데 r = |중심의 x좌표|).
 * 검산은 인쇄된 두 점으로 축을 따라 중심을 훑어(두 점까지의 거리 차가 0 이 되는 곳을 이분법으로) 원을 모두 찾는다.
 */
import { n, need, res } from "../../check";
import { spec } from "../../spec";
import {
  circleKey,
  ft,
  gcd,
  pick,
  poly,
  pt,
  scrub,
  span,
  usedBefore,
} from "./kit";

const KEY = "axis-tangent-two-points";
/**
 * 축(0 x축 · 1 y축) · 축 쪽 부호(1 · −1) · 축 방향 좌표 p₁ · 축까지의 거리 q₁ · p₂ · q₂ · 묻는 것(0 반지름의 합 · 1 중심 좌표의 합).
 * 셈은 «x축에 접하고 점이 위쪽»인 틀(점 (p, q), q > 0)에서 하고, 인쇄할 때 부호와 축을 되돌린다.
 */
type Args = [
  axis: number,
  side: number,
  p1: number,
  q1: number,
  p2: number,
  q2: number,
  ask: number,
];
const BRANCH = ["x축에 접함", "y축에 접함"] as const;
const AX = ["x", "y"] as const;

/** 틀 안의 셈 — q₁ < q₂ 이면 a 의 이차방정식 Aa² + Ba + C = 0(약분 · 첫 계수 양수), 같으면 a 하나 */
function frame(p1: number, q1: number, p2: number, q2: number) {
  const rOf = (a: number) => ((a - p1) ** 2 + q1 * q1) / (2 * q1);
  if (q1 === q2) {
    const a = (p1 + p2) / 2;
    return { quad: null, roots: [a], S: a, R: rOf(a), rOf };
  }
  const A0 = q2 - q1;
  const B0 = -2 * (q2 * p1 - q1 * p2);
  const C0 = q2 * p1 * p1 - q1 * p2 * p2 + q1 * q2 * (q1 - q2);
  const g = [A0, B0, C0].reduce((x, y) => gcd(x, Math.abs(y)), 0) || 1;
  const [A, B, C] = [A0 / g, B0 / g, C0 / g];
  const disc = B * B - 4 * A * C;
  const roots = [
    (-B - Math.sqrt(disc)) / (2 * A),
    (-B + Math.sqrt(disc)) / (2 * A),
  ];
  const S = -B / A;
  // 두 식을 빼면 2(q₂ − q₁)r = −2(p₂ − p₁)a + K
  const K = p2 * p2 - p1 * p1 + q2 * q2 - q1 * q1;
  const R = (K - (p2 - p1) * S) / (q2 - q1);
  return { quad: [A, B, C] as const, roots, S, R, rOf, K, disc };
}

/** ① 접하는 축과 좌표를 바꿈 — 반지름을 |중심의 축 방향 좌표| 로 놓고 끝까지 셈한 값(실근이 없으면 NaN) */
function swapSlip(p1: number, q1: number, p2: number, q2: number, ask: number) {
  if (q1 === q2) return NaN;
  const bOf = (a: number) =>
    (p1 * p1 - p2 * p2 + q1 * q1 - q2 * q2 - 2 * a * (p1 - p2)) /
    (2 * (q1 - q2));
  const f = (a: number) => (p1 - a) ** 2 + (q1 - bOf(a)) ** 2 - a * a;
  const [f0, f1, f2] = [f(0), f(1), f(2)];
  const A = (f2 - 2 * f1 + f0) / 2;
  const B = f1 - f0 - A;
  const C = f0;
  let roots: number[];
  if (Math.abs(A) < 1e-12) roots = Math.abs(B) < 1e-12 ? [] : [-C / B];
  else {
    const d = B * B - 4 * A * C;
    roots =
      d < 0
        ? []
        : [(-B - Math.sqrt(d)) / (2 * A), (-B + Math.sqrt(d)) / (2 * A)];
  }
  if (!roots.length) return NaN;
  return roots.reduce((t, a) => t + (ask ? a : Math.abs(a)), 0);
}

function solve(...a: Args) {
  const [, , p1, q1, p2, q2, ask] = a;
  const f = frame(p1, q1, p2, q2);
  const answer = ask ? f.S : f.R;
  // ④ 원이 둘인데 하나만
  const one = f.quad ? f.roots.map((x) => (ask ? x : f.rOf(x))) : [];
  return { ...f, answer, one, swap: swapSlip(p1, q1, p2, q2, ask) };
}

/** 틀의 점을 인쇄할 좌표로 */
const show = (axis: number, side: number, p: number, q: number) =>
  axis ? pt(side * q, p) : pt(p, side * q);

const near = (x: number, y: number) => Math.abs(x - y) < 1e-9;

function bad(...a: Args): string | false {
  const [, , p1, q1, p2, q2] = a;
  if (q1 > q2 || (q1 === q2 && p1 >= p2)) return "두 점의 차례(q 작은 것 먼저)";
  // 두 점이 축에 수직인 직선 위이면 중심 좌표의 합이 2p 로 다른 수와 상관없다(변조 시험)
  if (p1 === p2) return "두 점을 잇는 직선이 축에 수직";
  const s = solve(...a);
  if (!Number.isInteger(s.S)) return "중심 좌표의 합이 정수가 아님";
  if (!Number.isInteger(s.answer)) return "답이 정수가 아님";
  if (!s.answer) return "답이 0";
  if (Math.abs(s.S) > 30 || s.R > 40) return "원이 큼";
  if (s.quad && s.quad.some((c) => Math.abs(c) > 120))
    return "이차방정식의 계수가 큼";
  if (s.roots.some((r) => near(r, 0))) return "중심이 다른 축 위";
  if (s.one.some((v) => near(v, s.answer)))
    return "원을 하나만 본 값이 정답과 같다";
  if (near(s.swap, s.answer)) return "축과 좌표를 바꾼 값이 정답과 같다";
  const nums = [p1, q1, p2, q2].map(Math.abs);
  if (nums.includes(Math.abs(s.answer))) return "답이 발문의 수와 같다";
  for (const c of circlesOf(...a))
    if (usedBefore(c[0], c[1], c[2])) return "HC20110 이 쓴 원";
  return false;
}

/** 중심 · 반지름이 정수인 원(인쇄 좌표) — 같은 원 열쇠 · HC20110 거름에 쓴다 */
function circlesOf(...a: Args): [number, number, number][] {
  const [axis, side, p1, q1, p2, q2] = a;
  const f = frame(p1, q1, p2, q2);
  return f.roots
    .filter((x) => Number.isInteger(x) && Number.isInteger(f.rOf(x)))
    .map((x) => {
      const r = f.rOf(x);
      return axis ? [side * r, x, r * r] : [x, side * r, r * r];
    });
}

/** 같은 문항 열쇠: 축 방향으로 옮기기 · 뒤집기 · 두 점 맞바꿈 · 배수를 지운 (q₁, q₂, p₂ − p₁) */
function shapeKey(p1: number, q1: number, p2: number, q2: number) {
  const d = p2 - p1;
  const forms = [
    [q1, q2, d],
    [q1, q2, -d],
    [q2, q1, -d],
    [q2, q1, d],
  ].map((f) => {
    const g = f.reduce((x, y) => gcd(x, Math.abs(y)), 0) || 1;
    return f.map((v) => v / g).join(",");
  });
  return forms.sort()[0]!;
}

function interleave(list: Args[]): Args[] {
  const lanes = [0, 1].map((ax) => list.filter((a) => a[0] === ax));
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
/** 첫 검토(fix-111a)를 지난 조건 */
const REVIEWED: Args[] = [
  [0, -1, 3, 3, 4, 6, 0],
  [1, 1, 0, 5, 3, 7, 0],
  [0, 1, 1, 3, -3, 5, 0],
  [1, 1, 4, 1, -1, 3, 1],
  [0, -1, 6, 4, 3, 6, 1],
  [1, 1, 6, 4, 3, 7, 0],
  [0, -1, 3, 5, 4, 6, 0],
  [1, -1, 0, 1, -2, 2, 1],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const list = pick(
      span(-6, 6).flatMap((p1) =>
        span(1, 7).flatMap((q1) =>
          span(-6, 6).flatMap((p2) =>
            span(1, 7).flatMap((q2) =>
              [0, 1].flatMap((axis) =>
                [1, -1].flatMap((side) =>
                  [0, 1]
                    .map((ask): Args => [axis, side, p1, q1, p2, q2, ask])
                    .filter((a) => !bad(...a)),
                ),
              ),
            ),
          ),
        ),
      ),
      `${KEY}:pool`,
      1500,
    );
    // 두 점을 잇는 직선이 축과 평행한 문항(원이 하나)은 두 개까지 — 갈래마다 처음 나온 하나만 남긴다(총괄 답 ⑦)
    const seen = new Set<number>();
    return interleave(
      list.filter((a) => {
        if (a[3] !== a[5]) return true;
        if (seen.has(a[0])) return false;
        seen.add(a[0]);
        return true;
      }),
    );
  })());

/** a = (−B ± √D)/(2A) 를 간단히 */
function rootsText(A: number, B: number, C: number): string {
  const disc = B * B - 4 * A * C;
  const sq = Math.round(Math.sqrt(disc));
  if (sq * sq === disc) {
    const vals = [(-B - sq) / (2 * A), (-B + sq) / (2 * A)];
    const fr = (v: number) => {
      if (Number.isInteger(v)) return ft(v);
      const num = -B + (v > -B / (2 * A) ? sq : -sq);
      const g = gcd(Math.abs(num), 2 * A);
      const [nn, dd] = [num / g, (2 * A) / g];
      return `${nn < 0 ? "-" : ""}\\dfrac{${Math.abs(nn)}}{${dd}}`;
    };
    return `a=${fr(vals[0]!)}$ 또는 $a=${fr(vals[1]!)}`;
  }
  // 근호 안의 제곱 인수를 꺼낸 k√m 과 −B, 2A 의 공약수를 지운다
  let [k, m] = [1, disc];
  for (let f = 2; f * f <= m; f++)
    while (m % (f * f) === 0) {
      k *= f;
      m /= f * f;
    }
  const g = gcd(gcd(Math.abs(B), k), 2 * A);
  const [b, kk, d] = [-B / g, k / g, (2 * A) / g];
  const head = b ? `${ft(b)}` : "";
  const body = `${head}\\pm${kk === 1 ? "" : kk}\\sqrt{${m}}`;
  return d === 1 ? `a=${body}` : `a=\\dfrac{${body}}{${d}}`;
}

export const axisTwoPoints = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "한 축에 접하고 두 점을 지나는 원",
  ability: "calculation",
  plan: "x축에 접하면 중심을 (a, ±r) 로 놓고(두 점이 있는 쪽), 두 점까지의 거리가 r 임을 식 둘로 세운다. 두 식을 빼 r 을 a 의 일차식으로 나타내고, 넣어 얻은 a 의 이차방정식의 근을 세어 원이 몇 개인지 정한 뒤 근과 계수의 관계로 합을 구한다.",
  why: "x축에 접하는 원의 반지름은 중심의 y좌표의 절댓값이다 — 두 점을 지나는 조건 둘로 a 와 r 을 정하는데, a 의 방정식이 이차라 원이 둘일 수 있다.",
  concepts: [1, 4],
  pre: [],
  bundle: "한 축과 두 점",
  prompt: AX.flatMap((ax) =>
    ["반지름의 길이의 합", `중심의 $${ax}$좌표의 합`].map(
      (w) =>
        `두 점 $@$, $@$를 지나고 $${ax}$축에 접하는 모든 원의 ${w}을 구하시오.`,
    ),
  ),
  args: [],
  more: {
    domain:
      "틀(x축에 접하고 점이 위쪽)에서 두 점 (p, q) 는 p 가 -6 ~ 6 · q 가 1 ~ 7 · 묻는 합이 정수 · 축 둘 × 쪽 둘 × 물음 둘 · 직선이 축과 평행한 것은 둘까지",
    when: "원을 하나만 본 값 · 반지름을 다른 좌표로 놓은 값이 정답과 다르다(평행한 문항은 원이 하나라 뒤의 것만).",
    branch: BRANCH.join(" / "),
    load: "중심 놓기 · 거리 조건 둘 · r 의 일차식 · a 의 이차방정식 · 근과 계수의 관계",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [, , p1, q1, p2, q2] = a;
      return [
        `h2f11:two:${shapeKey(p1, q1, p2, q2)}`,
        ...circlesOf(...a).map((c) => circleKey(c[0], c[1], c[2])),
      ];
    },
    count: 8,
    audit(...a) {
      const [axis, side, p1, q1, p2, q2, ask] = a;
      const got = byText(
        axis,
        [show(axis, side, p1, q1), show(axis, side, p2, q2)],
        ask,
      );
      return !near(got.value, solve(...a).answer) && "다시 셈한 값과 다르다";
    },
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [axis, side, p1, q1, p2, q2, ask] = a;
    const s = solve(...a);
    const ax = AX[axis];
    const P1 = show(axis, side, p1, q1);
    const P2 = show(axis, side, p2, q2);
    const sideWord = axis
      ? side > 0
        ? "오른쪽"
        : "왼쪽"
      : side > 0
        ? "위쪽"
        : "아래쪽";
    const rr = side > 0 ? "r" : "-r";
    const C = axis ? `(${rr}, a)` : `(a, ${rr})`;
    const along = (p: number) =>
      p ? `(a${p > 0 ? "-" : "+"}${Math.abs(p)})^{2}` : "a^{2}";
    const off = (q: number) => (side > 0 ? `(${q}-r)^{2}` : `(${-q}+r)^{2}`);
    const eqAt = (p: number, q: number) =>
      axis ? `${off(q)}+${along(p)}=r^{2}` : `${along(p)}+${off(q)}=r^{2}`;
    const lin = (p: number, q: number) => `${along(p)}+${q * q}=${2 * q}r`;
    const what = ask ? `중심의 $${ax}$좌표` : "반지름의 길이";
    const steps = [
      `원이 $${ax}$축에 접하고 두 점 $${P1}$, $${P2}$가 모두 $${ax}$축의 ${sideWord}에 있으므로 원의 중심도 ${sideWord}에 있다. 반지름의 길이를 $r$라 하면 중심은 $${C}$이다.`,
      `원이 두 점을 지나므로 $${eqAt(p1, q1)}$, $${eqAt(p2, q2)}$이고, 정리하면 $${lin(p1, q1)}$ …… ㉠, $${lin(p2, q2)}$ …… ㉡이다.`,
    ];
    if (!s.quad) {
      steps.push(
        `㉠, ㉡의 우변이 같으므로 $${along(p1)}=${along(p2)}$에서 $a=${ft(s.S)}$이고, ㉠에서 $r=${ft(s.R)}$이다. 두 점을 잇는 직선이 $${ax}$축과 평행하므로 조건을 만족하는 원은 하나뿐이다.`,
        `따라서 모든 원의 ${what}의 합은 $${ft(s.answer)}$이다.`,
      );
    } else {
      const [A, B, Cq] = s.quad;
      const eq = poly([
        [A, "a^{2}"],
        [B, "a"],
        [Cq, ""],
      ]);
      const d = p2 - p1;
      const den = 2 * (q2 - q1);
      const linR = poly([
        [-2 * d, "a"],
        [s.K!, ""],
      ]);
      steps.push(
        `㉡에서 ㉠을 빼면 $${den}r=${linR}$ …… ㉢이고, 이것을 ㉠에 넣어 정리하면 $${eq}=0$이다.`,
        `이 이차방정식의 근은 $${rootsText(A, B, Cq)}$로 서로 다른 두 실근이고, $a$의 값마다 ㉠에서 정해지는 $r$는 양수이므로 조건을 만족하는 원은 두 개이다.`,
      );
      if (ask)
        steps.push(
          `따라서 모든 원의 ${what}의 합은 두 근의 합이므로 근과 계수의 관계에서 $${ft(s.S)}$이다.`,
        );
      else {
        const sumR = poly([
          [-2 * d, "(a_{1}+a_{2})"],
          [2 * s.K!, ""],
        ]);
        steps.push(
          `두 원의 중심의 $${ax}$좌표를 $a_{1}$, $a_{2}$, 반지름의 길이를 $r_{1}$, $r_{2}$라 하면 근과 계수의 관계에서 $a_{1}+a_{2}=${ft(s.S)}$이다.`,
          `㉢에서 $${den}(r_{1}+r_{2})=${sumR}=${den * s.R}$이므로 모든 원의 ${what}의 합은 $r_{1}+r_{2}=${ft(s.R)}$이다.`,
        );
      }
    }
    return scrub({
      branch: BRANCH[axis]!,
      form: axis * 2 + ask,
      slots: [P1, P2],
      answer: `$${ft(s.answer)}$`,
      steps,
    });
  },
  check([P1, P2], form) {
    const axis = Math.floor(form / 2);
    const ask = form % 2;
    const got = byText(axis, [String(P1), String(P2)], ask);
    need(got.list.length > 0, "조건을 만족하는 원이 없습니다.");
    const v = Math.round(got.value);
    need(near(v, got.value), "합이 정수가 아닙니다.");
    // 사실: 중심의 축 방향 좌표의 합(해설의 «a₁ + a₂ = …» · 평행이면 «a = …»)
    const S = Math.round(got.list.reduce((t, c) => t + c.a, 0));
    return res(n(v), [n(S)]);
  },
});

/**
 * 인쇄된 두 점으로 축을 따라 중심을 훑는다 — 중심 (a, s·r) 의 r 을 첫 점까지의 거리로 정하고(축까지의 거리 = r),
 * 둘째 점까지의 거리와의 차가 0 이 되는 a 를 이분법으로 찾는다.
 */
function byText(axis: number, pts: string[], ask: number) {
  const read = (t: string) => {
    const m = /^\((-?\d+), (-?\d+)\)$/.exec(t);
    need(!!m, "점을 읽을 수 없습니다.");
    return [Number(m![1]), Number(m![2])] as [number, number];
  };
  const [A, B] = pts.map(read) as [[number, number], [number, number]];
  const uv = (P: [number, number]) => (axis ? [P[1], P[0]] : [P[0], P[1]]);
  const [au, av] = uv(A) as [number, number];
  const [bu, bv] = uv(B) as [number, number];
  need(av * bv > 0, "두 점이 축의 같은 쪽에 있지 않습니다.");
  const sgn = Math.sign(av);
  const rAt = (a: number) => ((au - a) ** 2 + av * av) / (2 * Math.abs(av));
  const g = (a: number) => {
    const r = rAt(a);
    return Math.hypot(bu - a, bv - sgn * r) - r;
  };
  const list: { a: number; r: number }[] = [];
  const step = 0.01;
  for (let a = -100; a < 100; a += step) {
    const [x, y] = [g(a), g(a + step)];
    if (x === 0) list.push({ a, r: rAt(a) });
    else if (x * y < 0) {
      let [lo, hi] = [a, a + step];
      for (let i = 0; i < 60; i++) {
        const mid = (lo + hi) / 2;
        if (g(lo) * g(mid) <= 0) hi = mid;
        else lo = mid;
      }
      const root = (lo + hi) / 2;
      list.push({ a: root, r: rAt(root) });
    }
  }
  const value = list.reduce((t, c) => t + (ask ? c.a : c.r), 0);
  return {
    list,
    value:
      Math.abs(value - Math.round(value)) < 1e-6 ? Math.round(value) : value,
  };
}
