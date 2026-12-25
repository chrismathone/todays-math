/**
 * 10-5 원이 되는 문자의 범위 (응용 · 단답형 · 그림 없음). 설계 §3 · 묶음 W.
 *
 * 판단 하나: 문자가 든 일반형을 완전제곱식으로 바꾸어 우변(반지름의 제곱)이 0 보다 커야 원이다 — r² > 0 을 문자의 부등식으로 푼다.
 * 갈래 둘(공통수학1 의 부등식이 답에 든다 ★):
 *   꼴 0 일차 — x²+y²−2hx−2by+ck+d=0 · r² = h²+b²−d−ck > 0 → k < (h²+b²−d)/c · 묻는 것은 자연수 k 의 개수.
 *   꼴 1 이차 — x²+y²−2kx−2by+2k²−βk+(b²−γ)=0 · r² = −k²+βk+γ > 0 → 이차부등식 · 묻는 것은 정수 k 의 합(부호가 갈린다).
 * 핵심 실수(`test` — 실수대로 끝까지 셈한 값): ① r² ≥ 0 으로 등호를 넣음(끝점이 정수일 때만 답이 바뀐다)
 * ② 완전제곱식을 만들며 더한 수(h² 또는 k²)를 우변에 더하지 않음 — 모든 문항에서 정답과 달라야 한다.
 * 총괄 ④: 범위의 끝 가운데 정수가 하나 이상인 문항이 절반을 넘게(후보를 2:1 로 늘어놓는다).
 * 검산은 인쇄된 식에 k 의 정수 값을 하나씩 넣어 r² 의 부호를 본다(부등식을 풀지 않는 길).
 */
import {
  E,
  coefOf,
  minus,
  n,
  need,
  plus,
  put,
  q,
  res,
  times,
  val,
  type Sum,
} from "../../check";
import { spec } from "../../spec";
import { ft, gcd, pick, poly, scrub, span, sqText } from "./kit";

const KEY = "circle-parameter-range";
/** 꼴 0: [0, h, b, c, d] · 꼴 1: [1, b, β, γ, 0] */
type Args = [form: number, a1: number, a2: number, a3: number, a4: number];
const BRANCH = ["일차부등식", "이차부등식"] as const;

/** r²(k) — 꼴마다 */
function r2Of(...[form, a1, a2, a3, a4]: Args) {
  return form === 0
    ? (k: number) => a1 * a1 + a2 * a2 - a4 - a3 * k
    : (k: number) => -k * k + a2 * k + a3;
}
/** 실수 ② — 완전제곱식에서 더한 수를 우변에 더하지 않은 r² */
function slip2Of(...[form, , a2, a3, a4]: Args) {
  return form === 0
    ? (k: number) => a2 * a2 - a4 - a3 * k
    : (k: number) => -2 * k * k + a2 * k + a3;
}
const KS = span(-60, 60);
/** 조건을 만족하는 k(꼴 0 은 자연수 · 꼴 1 은 정수)와 그 답(개수 · 합) */
function answerOf(form: number, ok: (k: number) => boolean) {
  const ks = KS.filter((k) => (form === 0 ? k >= 1 : true) && ok(k));
  return {
    ks,
    v: form === 0 ? ks.length : ks.reduce((s, k) => s + k, 0),
  };
}

function solve(...a: Args) {
  const [form] = a;
  const r2 = r2Of(...a);
  const s2 = slip2Of(...a);
  const right = answerOf(form, (k) => r2(k) > 0);
  const eq = answerOf(form, (k) => r2(k) >= 0);
  const forgot = answerOf(form, (k) => s2(k) > 0);
  const intEnd = KS.some((k) => r2(k) === 0);
  return { right, eq, forgot, intEnd };
}

function bad(...a: Args): string | false {
  const [form, a1, a2] = a;
  const s = solve(...a);
  const r2 = r2Of(...a);
  if (form === 0) {
    if (!a1 || !a2) return "중심이 축 위";
    if (s.right.ks.length < 2 || s.right.ks.length > 9)
      return "개수가 2 ~ 9 가 아님";
    if (r2(0) <= 0) return "k=0 에서도 원이 아님";
  } else {
    if (!a1) return "중심의 y좌표가 0";
    if (s.right.ks.length < 2 || s.right.ks.length > 7)
      return "정수가 2 ~ 7 개가 아님";
    if (s.right.v === 0) return "합이 0";
  }
  if (
    KS.some(
      (k) =>
        (form === 0 ? k >= 1 : true) &&
        r2(k) > 0 &&
        (k === KS[0] || k === KS[KS.length - 1]),
    )
  )
    return "범위가 열려 있음";
  if (s.forgot.v === s.right.v) return "더한 수를 빠뜨린 값이 정답과 같다";
  if (s.intEnd && s.eq.v === s.right.v) return "등호를 넣은 값이 정답과 같다";
  if (a.slice(1).map(Math.abs).includes(Math.abs(s.right.v)))
    return "답이 발문의 수와 같다";
  return false;
}

/** 끝점이 정수인 것 둘 · 아닌 것 하나의 차례로, 갈래를 번갈아(총괄 ④) */
function interleave(list: Args[]): Args[] {
  const lane = (form: number, ie: boolean) =>
    list.filter((a) => a[0] === form && solve(...a).intEnd === ie);
  const lanes = [
    lane(0, true),
    lane(1, true),
    lane(0, true),
    lane(1, true),
    lane(0, false),
    lane(1, false),
  ];
  const at = lanes.map(() => 0);
  const out: Args[] = [];
  const used = new Set<string>();
  for (let round = 0; round < 400; round++)
    for (let i = 0; i < lanes.length; i++) {
      const l = lanes[i]!;
      while (at[i]! < l.length && used.has(l[at[i]!]!.join()))
        at[i] = at[i]! + 1;
      if (at[i]! < l.length) {
        used.add(l[at[i]!]!.join());
        out.push(l[at[i]!]!);
        at[i] = at[i]! + 1;
      }
    }
  return out;
}
let pool: Args[] | undefined;
const all = () =>
  (pool ??= interleave(
    pick(
      [
        ...span(-4, 4).flatMap((h) =>
          span(-4, 4).flatMap((b) =>
            span(1, 4).flatMap((c) =>
              span(-10, 10).map((d): Args => [0, h, b, c, d]),
            ),
          ),
        ),
        ...span(-4, 4).flatMap((b) =>
          span(-8, 8).flatMap((be) =>
            span(-12, 30).map((ga): Args => [1, b, be, ga, 0]),
          ),
        ),
      ].filter((a) => !bad(...a)),
      `${KEY}:pool`,
      3000,
    ),
  ));

/** 인쇄할 x²+y² 뒤의 글(꼴 0 은 k 의 일차, 꼴 1 은 k 가 든 계수) */
function tailText(...[form, a1, a2, a3, a4]: Args): string {
  const t =
    form === 0
      ? poly([
          [-2 * a1, "x"],
          [-2 * a2, "y"],
          [a3, "k"],
          [a4, ""],
        ])
      : poly([
          [-2, "kx"],
          [-2 * a1, "y"],
          [2, "k^{2}"],
          [-a2, "k"],
          [a1 * a1 - a3, ""],
        ]);
  return t.startsWith("-") ? t : `+${t}`;
}

const frac = (p: number, d: number) => {
  const g = gcd(Math.abs(p), Math.abs(d)) || 1;
  const [u, v] = [p / g, d / g];
  return v === 1 ? `${u}` : `\\dfrac{${u}}{${v}}`;
};

export const circleRange = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "원이 되는 문자의 범위",
  ability: "calculation",
  plan: "완전제곱식으로 바꾸어 우변을 문자의 식으로 나타내고, 그 식이 0 보다 크다는 부등식을 풀어 조건에 맞는 값을 센다.",
  why: "x²+y²+Ax+By+C=0 은 우변 (A²+B²−4C)/4 가 0 보다 클 때만 원이다 — 0 이면 한 점, 음수면 아무 점도 나타내지 않는다.",
  concepts: [2],
  pre: [],
  bundle: "W",
  prompt: [
    `방정식 $x^{2}+y^{2}@=0$이 원을 나타내도록 하는 자연수 $k$의 개수를 구하시오.`,
    `방정식 $x^{2}+y^{2}@=0$이 원을 나타내도록 하는 모든 정수 $k$의 값의 합을 구하시오.`,
  ],
  args: [],
  more: {
    domain:
      "꼴 0: 중심 (h, b) 는 0 이 아닌 -4 ~ 4, k 의 계수 1 ~ 4, 상수 -10 ~ 10 · 꼴 1: 중심 (k, b) · r² = −k²+βk+γ (β 0 ~ 8, γ -12 ~ 30)",
    when: "더한 수를 빠뜨린 값이 정답과 다르고, 끝이 정수이면 등호를 넣은 값도 다르다. 답이 발문의 수와 같지 않다.",
    branch: BRANCH.join(" / "),
    load: "완전제곱식 두 번 · 부등식 하나",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (form, a1, a2, a3, a4) => [
      form === 0
        ? `h2f10:range:0|${[Math.abs(a1), Math.abs(a2)].sort().join(",")}|${a3}|${a4}`
        : `h2f10:range:1|${Math.abs(a1)}|${Math.abs(a2)}|${a3}`,
    ],
    count: 8,
    audit(...a) {
      // 다른 길: 인쇄된 식을 검산 쪽으로 다시 읽어 k 마다 r² 의 부호를 본다
      const got = brute(tailText(...a), a[0]);
      return got !== solve(...a).right.v && "식을 다시 읽어 센 값과 다르다";
    },
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [form, a1, a2, a3, a4] = a;
    const s = solve(...a);
    const tail = tailText(...a);
    const ks = s.right.ks;
    let steps: string[];
    if (form === 0) {
      const N = a1 * a1 + a2 * a2 - a4;
      const rhs = poly([
        [-a3, "k"],
        [N, ""],
      ]);
      steps = [
        `$x^{2}+y^{2}${tail}=0$을 완전제곱식으로 나타내면 $${sqText("x", a1)}+${sqText("y", a2)}=${rhs}$이다.`,
        `원을 나타내려면 $${rhs}>0$이어야 하므로 $k<${frac(N, a3)}$이다.`,
        `이를 만족하는 자연수 $k$는 ${ks.map((k) => `$${k}$`).join(", ")}이므로 그 개수는 $${ks.length}$이다.`,
      ];
    } else {
      const rhs = poly([
        [-1, "k^{2}"],
        [a2, "k"],
        [a3, ""],
      ]);
      const D = a2 * a2 + 4 * a3;
      const root = Math.round(Math.sqrt(D));
      const exact = root * root === D;
      const ends = exact
        ? `${frac(a2 - root, 2)}<k<${frac(a2 + root, 2)}`
        : `\\dfrac{${a2 ? `${a2}-` : "-"}\\sqrt{${D}}}{2}<k<\\dfrac{${a2 ? `${a2}+` : ""}\\sqrt{${D}}}{2}`;
      const lo = Math.floor(Math.sqrt(D));
      steps = [
        `$x^{2}+y^{2}${tail}=0$을 완전제곱식으로 나타내면 $(x-k)^{2}+${sqText("y", a1)}=${rhs}$이다.`,
        `원을 나타내려면 $${rhs}>0$, 곧 $${poly([
          [1, "k^{2}"],
          [-a2, "k"],
          [-a3, ""],
        ])}<0$이어야 하므로 $${ends}$이다.${exact ? "" : ` $${lo}<\\sqrt{${D}}<${lo + 1}$이다.`}`,
        `이를 만족하는 정수 $k$는 ${ks.map((k) => `$${k}$`).join(", ")}이므로 그 합은 $${s.right.v}$이다.`,
      ];
    }
    return scrub({
      branch: BRANCH[form],
      form,
      slots: [tail],
      answer: `$${ft(s.right.v)}$`,
      steps,
    });
  },
  check([slot], form) {
    // 답은 k 를 하나씩 넣어 세고, 완전제곱식의 두 변(인쇄된 식에서 다시 세운 것)이 풀이에 있는지도 본다 —
    // r² 은 일차항의 부호에 닿지 않으므로 중심의 자리를 바꾼 변조는 이 사실로 막는다
    const { lhs, rhs } = squared(String(slot));
    return res(n(brute(String(slot), form)), [lhs, rhs]);
  },
});

/** 인쇄된 식을 (x+A/2)²+(y+B/2)² = (A²+B²)/4 − C 로 다시 세운다(A, B, C 는 k 의 식) */
function squared(tail: string): { lhs: Sum; rhs: Sum } {
  const s = E(`x^{2}+y^{2}${tail}`);
  const onX = (x: number) => put(put(s, "y", 0), "x", x);
  const onY = (y: number) => put(put(s, "x", 0), "y", y);
  const half = n(1, 2);
  const A = times(minus(onX(1), onX(-1)), half);
  const B = times(minus(onY(1), onY(-1)), half);
  const C = onX(0);
  const sq = (v: Sum) => times(v, v);
  const lhs = plus(
    sq(plus(E("x"), times(A, half))),
    sq(plus(E("y"), times(B, half))),
  );
  const rhs = minus(times(plus(sq(A), sq(B)), n(1, 4)), C);
  return { lhs, rhs };
}

/** 인쇄된 식에 k 를 하나씩 넣어 r² = (A²+B²)/4 − C 의 부호를 본다 */
function brute(tail: string, form: number): number {
  const s = E(`x^{2}+y^{2}${tail}`);
  let out = 0;
  let edge = false;
  for (let k = -80; k <= 80; k++) {
    if (form === 0 && k < 1) continue;
    const t = put(s, "k", k);
    const A = coefOf(t, "x");
    const B = coefOf(t, "y");
    const C = val(put(put(t, "x", 0), "y", 0));
    const r2 = A.mul(A).add(B.mul(B)).mul(q(1, 4)).sub(C);
    if (r2.cmp(q(0)) > 0) {
      if (k === -80 || k === 80) edge = true;
      out += form === 0 ? 1 : k;
    }
  }
  need(!edge, "범위가 닫혀 있지 않습니다.");
  return out;
}
