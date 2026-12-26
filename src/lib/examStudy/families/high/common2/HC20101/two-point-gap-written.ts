/**
 * 1-39 ★ 두 거리 조건으로 정해지는 두 점 사이의 거리 — 서술 (심화상 · 서술형 · 그림 없음). 설계 §1 #39.
 *
 * 판단 셋: ① PA²=r₁², PB²=r₂² 를 빼서 이차항을 지운 일차식을 얻고, 한 문자를 다른 문자로 나타낸다.
 * ② 그것을 한 식에 넣어 이차방정식을 세우고, 판별식이 양수여서 점이 두 개임을 확인한다.
 * ③ 두 근의 차를 근의 공식으로 구하고, 다른 좌표의 차가 그 m 배임을 써서 두 점 사이의 거리를 구한다.
 * 밑변 AB 는 축에 나란하지 않다(나란한 경우는 1-36 · 1-31 이 다룬다). 원 · 직선의 방정식 · 점과 직선 사이의 거리는 쓰지 않는다.
 * 갈래: 두 점의 좌표가 정수 / 정수가 아님(거리에 분모가 남는다).
 *
 * 같은 수: 평행이동 · 90° 회전 · 대칭 · A ↔ B 를 지운 열쇠(머리 `pq:`) — 거리 AB², r₁², r₂² 의 짝.
 */
import { int, n, need, res } from "../../check";
import { sgn } from "../../mp";
import { spec } from "../../spec";
import { P, gcd, pick, rootParts, rt } from "./kit";

const KEY = "two-point-gap-written";
type Args = [
  a1: number,
  a2: number,
  dx: number,
  dy: number,
  R1: number,
  R2: number,
];
// 두 점의 좌표가 정수가 아닌데 PQ² 이 정수인 배치는 없다(PQ² 의 분모가 AB² 의 제곱 없는 부분을 남긴다)
const BRANCH = [
  "두 점의 좌표가 정수",
  "두 점의 좌표가 정수가 아님 · 거리에 분모",
];

/** h 를 빼는 제곱 (v−h)² — h=0 이면 v² */
const vsq = (v: string, h: number) =>
  h === 0 ? `${v}^2` : `(${v}${sgn(-h)})^2`;
/** 계수 c 의 항 c·v (첫 항이면 + 를 안 쓴다) */
const term = (c: number, v: string, first: boolean) => {
  if (c === 0) return "";
  const s = c < 0 ? "-" : first ? "" : "+";
  const a = Math.abs(c);
  return `${s}${a === 1 && v ? "" : a}${v}`;
};
const poly = (cs: [number, string][]) => {
  let out = "";
  for (const [c, v] of cs) out += term(c, v, out === "");
  return out || "0";
};
/** k√r / d 의 글(정리) */
function fracRoot(k: number, r: number, d: number) {
  const [c, rr] = rootParts(r);
  let num = k * c;
  let den = d;
  const g = gcd(num, den);
  num /= g;
  den /= g;
  const top = rr === 1 ? `${num}` : `${num === 1 ? "" : num}\\sqrt{${rr}}`;
  return den === 1 ? top : `\\dfrac{${top}}{${den}}`;
}

/** 일차식 px+qy=K 와 중심 A, R1 에서 두 점 사이 거리의 제곱(정리) — 풀이의 셈 */
function solve(
  a1: number,
  a2: number,
  p: number,
  q: number,
  K: number,
  R1: number,
) {
  // |q|=1 이면 y 를, 아니면 x 를 나타낸다
  const byY = Math.abs(q) === 1;
  const [u, v] = byY ? ["x", "y"] : ["y", "x"];
  const [cu, cv] = byY ? [a1, a2] : [a2, a1];
  const [f, e] = byY ? [p, q] : [q, p]; // f·u + e·v = K, e=±1
  // v = eK − e f u
  const c1 = e * K;
  const m = e * f; // v = c1 − m u
  const c0 = c1 - cv; // v − cv = c0 − m u
  const alpha = 1 + m * m;
  const half = -(cu + c0 * m); // β/2
  const gamma = cu * cu + c0 * c0 - R1;
  const D4 = half * half - alpha * gamma;
  // 쓰는 이차방정식은 세 계수의 공약수로 나눈 것
  const k = gcd(gcd(alpha, Math.abs(2 * half)), Math.abs(gamma)) || 1;
  const show = { a: alpha / k, h: half / k, c: gamma / k, D4: D4 / (k * k) };
  return {
    u,
    v,
    cu,
    cv,
    c1,
    m,
    c0,
    alpha,
    half,
    gamma,
    D4,
    N: (4 * D4) / alpha,
    show,
  };
}
function partsOf(...x: Args) {
  const [a1, a2, dx, dy, R1, R2] = x;
  const [b1, b2] = [a1 + dx, a2 + dy];
  const K0 = (R1 - R2 + b1 * b1 + b2 * b2 - a1 * a1 - a2 * a2) / 2;
  // 일차식은 x 의 계수가 양수가 되도록 나눈다
  const g = gcd(Math.abs(dx), Math.abs(dy)) * Math.sign(dx);
  const [p, q] = [dx / g, dy / g];
  const K = K0 / g;
  const s = solve(a1, a2, p, q, K, R1);
  // 흔한 오류 ① 뺄 때 우변을 r₂²−r₁² 로 · ② 대입한 식을 전개할 때 가운데 항의 부호 · ③ 다른 좌표의 차를 빼고 |u₁−u₂| 만
  const K1 = (R2 - R1 + b1 * b1 + b2 * b2 - a1 * a1 - a2 * a2) / 2 / g;
  // 오류의 답 PQ = √(4·D'/α) — D' 는 그 오류로 얻은 판별식의 4분의 1
  const w1 = solve(a1, a2, p, q, K1, R1).D4;
  const half2 = -(s.cu - s.c0 * s.m);
  const w2 = half2 * half2 - s.alpha * s.gamma;
  const roots = [
    (-s.half + Math.sqrt(s.D4)) / s.alpha,
    (-s.half - Math.sqrt(s.D4)) / s.alpha,
  ];
  return { a1, a2, b1, b2, R1, R2, K0, g, p, q, K, K1, ...s, w1, w2, roots };
}
const branchOf = (...x: Args) => {
  const s = partsOf(...x);
  if (s.roots.every((r) => Math.abs(r - Math.round(r)) < 1e-9)) return 0;
  return 1;
};
/** n/d 의 글(약분) */
const ratio = (num: number, den: number) => {
  const g = gcd(Math.abs(num), den);
  return den / g === 1 ? `${num / g}` : `\\dfrac{${num / g}}{${den / g}}`;
};
const keyOf = (...x: Args) => {
  const [, , dx, dy, R1, R2] = x;
  const [lo, hi] = R1 <= R2 ? [R1, R2] : [R2, R1];
  // 재검토 6: 45° 돌리고 배수한 것도 같은 문항이다 — 세 거리의 제곱의 비로
  const N = dx * dx + dy * dy;
  const g = gcd(gcd(N, lo), hi) || 1;
  return `pq:${N / g}:${lo / g}:${hi / g}`;
};

export const twoPointGapWritten = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "심화상",
  title: "두 거리 조건으로 정해지는 두 점 사이의 거리 — 과정 서술",
  ability: "reasoning",
  plan: "두 거리의 제곱의 식을 빼서 일차식을 얻어 한 문자를 나타내고, 한 식에 넣은 이차방정식의 두 근의 차를 근의 공식으로 구한 뒤, 다른 좌표의 차를 함께 써서 두 점 사이의 거리를 구한다.",
  why: "두 이차식을 빼서 일차식을 얻는 판단, 대입한 이차방정식의 판별식으로 점이 두 개임을 확인하는 판단, 한 좌표의 차에서 다른 좌표의 차를 이끌어 거리를 구하는 판단이 이어진다.",
  concepts: [2],
  pre: ["HC10219", "HC10208"],
  prompt: `좌표평면 위의 두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$에 대하여 $\\overline{${P("XA")}}=@$, $\\overline{${P("XB")}}=@$인 점 $${P("X")}$는 두 개이다. 이 두 점을 $${P("P")}$, $${P("Q")}$라 할 때, 두 점 $${P("P")}$, $${P("Q")}$ 사이의 거리를 구하고, 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain:
      "A 의 좌표는 -4 ~ 4 의 정수, B−A 의 두 성분은 0 이 아닌 -4 ~ 4 의 정수(한 성분은 다른 성분의 약수), r₁², r₂² 는 2 ~ 50",
    when: "빼서 얻은 일차식의 계수 하나가 ±1 이 되도록 나누어진다. 판별식이 양수. 세 오류 칸의 답이 모두 양수이고 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "PQ² 는 정수 80 이하 · 판별식의 4분의 1 은 500 이하",
    // 후보: 격자점 P 하나를 잡아 r₁², r₂² 를 정한다(Q 는 P 를 AB 에 대해 접은 점 — 격자점이 아닐 수 있다)
    each: () => {
      const seen = new Set<string>();
      const out: Args[] = [];
      const S = [-4, -3, -2, -1, 1, 2, 3, 4];
      for (let a1 = -4; a1 <= 4; a1++)
        for (let a2 = -4; a2 <= 4; a2++)
          for (const dx of S)
            for (const dy of S)
              for (let px = -5; px <= 5; px++)
                for (let py = -5; py <= 5; py++) {
                  const R1 = (px - a1) ** 2 + (py - a2) ** 2;
                  const R2 = (px - a1 - dx) ** 2 + (py - a2 - dy) ** 2;
                  if (R1 < 2 || R2 < 2 || R1 > 50 || R2 > 50) continue;
                  const k = `${a1},${a2},${dx},${dy},${R1},${R2}`;
                  if (seen.has(k)) continue;
                  seen.add(k);
                  out.push([a1, a2, dx, dy, R1, R2]);
                }
      return pick(out, KEY, 60000);
    },
    test: (...x) => {
      const [a1, a2, dx, dy, R1, R2] = x;
      if (Math.abs(a1 + dx) > 5 || Math.abs(a2 + dy) > 5) return "B 가 멀다";
      const g = gcd(Math.abs(dx), Math.abs(dy));
      if (Math.abs(dx / g) !== 1 && Math.abs(dy / g) !== 1)
        return "일차식의 계수가 ±1 이 아니다";
      if (Math.abs(dx) === Math.abs(dy)) return "B−A 가 대각선 방향이다";
      const s = partsOf(...x);
      return (
        ((!Number.isInteger(s.K0) || !Number.isInteger(s.K)) &&
          "일차식의 상수가 정수가 아니다") ||
        (s.D4 <= 0 && "점이 두 개가 아니다") ||
        (s.D4 > 500 && "수가 크다") ||
        (s.N > 80 && "PQ² 가 크다") ||
        ((a1 === 0 || a2 === 0 || s.b1 === 0 || s.b2 === 0) &&
          "식에 0 이 든 제곱이 나온다") ||
        (s.c0 === 0 && "대입한 식의 상수가 0 이다") ||
        (R1 === R2 && "두 거리가 같다") ||
        ((!Number.isInteger(s.K1) || s.w1 <= 0 || s.w1 === s.D4) &&
          "오류 칸 1 의 답이 맞지 않다") ||
        ((s.w2 <= 0 || s.w2 === s.D4) && "오류 칸 2 의 답이 맞지 않다") ||
        (s.alpha === 1 && "오류 칸 3 의 답이 정답과 같다")
      );
    },
    twin: (...x) => keyOf(...x),
    same: (...x) => [keyOf(...x)],
    count: 10,
    // 판단 ③ 을 빼면(다른 좌표의 차를 빼고 한 좌표의 차만) 답이 √(PQ²/α)
    drop: (...x) => {
      const s = partsOf(...x);
      return `$${fracRoot(2, s.D4, s.alpha)}$`;
    },
    audit: (...x) => {
      const s = partsOf(...x);
      // 다른 길: 두 근을 실제로 구해 두 점을 만들고 두 거리 조건 · 두 점 사이의 거리를 직접 잰다
      const pts = s.roots.map((r) => {
        const other = s.c1 - s.m * r;
        return s.u === "x" ? [r, other] : [other, r];
      });
      for (const [px, py] of pts) {
        if (Math.abs((px! - s.a1) ** 2 + (py! - s.a2) ** 2 - s.R1) > 1e-6)
          return "PA 가 맞지 않다";
        if (Math.abs((px! - s.b1) ** 2 + (py! - s.b2) ** 2 - s.R2) > 1e-6)
          return "PB 가 맞지 않다";
      }
      const gap =
        (pts[0]![0]! - pts[1]![0]!) ** 2 + (pts[0]![1]! - pts[1]![1]!) ** 2;
      return Math.abs(gap - s.N) > 1e-6 ? "두 점 사이의 거리가 다르다" : false;
    },
  },
  make(...x) {
    const s = partsOf(...x);
    const { u, v, alpha, gamma, D4, m } = s;
    const lin = `${poly([
      [s.p, "x"],
      [s.q, "y"],
    ])}=${s.K}`;
    const other = `${v}=${poly([
      [-m, u],
      [s.c1, ""],
    ])}`;
    const quad = `${poly([
      [s.show.a, `${u}^2`],
      [2 * s.show.h, u],
      [s.show.c, ""],
    ])}=0`;
    const r1 = rt(s.R1);
    const diff = fracRoot(2, s.show.D4, s.show.a);
    // 판별식의 4분의 1 이 d 일 때 PQ = √(4d/α) = √(4dα)/α
    const gap = (d: number) => fracRoot(1, 4 * d * alpha, alpha);
    const ans = gap(D4);
    const N2 = ratio(4 * D4, alpha);
    // 오류 칸의 글
    const e1 = `두 식을 뺄 때 우변을 $${s.R2}-${s.R1}$로 써서 $${poly([
      [s.p, "x"],
      [s.q, "y"],
    ])}=${s.K1}$을 얻고, 같은 차례로 $\\overline{${P("PQ")}}=${gap(s.w1)}$를 얻었다.`;
    const e2 = `대입한 식을 전개할 때 $${u}$의 일차항의 부호를 바꾸어 $${poly([
      [alpha, `${u}^2`],
      [-2 * (s.cu - s.c0 * m), u],
      [gamma, ""],
    ])}=0$을 얻고, $\\overline{${P("PQ")}}=${gap(s.w2)}$를 얻었다.`;
    const e3 = `$${v}$좌표의 차를 빠뜨리고 $${u}$좌표의 차만으로 $\\overline{${P("PQ")}}=${diff}$로 얻었다.`;
    return {
      branch: BRANCH[branchOf(...x)]!,
      slots: [s.a1, s.a2, s.b1, s.b2, r1, rt(s.R2)],
      answer: `$${ans}$`,
      steps: [
        `점 $${P("X")}$의 좌표를 $(x, y)$라 하면 $\\overline{${P("XA")}}^2=${s.R1}$, $\\overline{${P("XB")}}^2=${s.R2}$이므로 $${vsq("x", s.a1)}+${vsq("y", s.a2)}=${s.R1}$, $${vsq("x", s.b1)}+${vsq("y", s.b2)}=${s.R2}$이다.`,
        [
          `두 식을 빼서 이차항을 지우고 정리하면 $${lin}$이므로 $${other}$이다.`,
          "두 식을 빼서 이차항을 지웠으나 일차식을 바르게 정리하지 못했다.",
          `두 식을 전개한 뒤 빼어도 같은 일차식 $${lin}$을 얻는다. 직선 $${P("AB")}$가 선분 $${P("PQ")}$를 수직이등분함을 쓰고, 점 $${P("P")}$에서 직선 $${P("AB")}$에 내린 수선의 발을 $${P("H")}$라 하여 $\\overline{${P("PA")}}^2-\\overline{${P("AH")}}^2=\\overline{${P("PB")}}^2-\\overline{${P("BH")}}^2$, 곧 $${s.R1}-\\overline{${P("AH")}}^2=${s.R2}-\\overline{${P("BH")}}^2$으로 식을 세워도 된다.`,
          e1,
          [],
          { evidence: "두 식을 빼서 얻은 일차식" },
        ],
        [
          `이것을 첫 식에 넣어 정리하면 $${quad}$이고, 판별식에서 $\\dfrac{D}{4}=${s.show.D4}>0$이므로 서로 다른 두 실근을 가져 점 $${P("X")}$가 두 개이다.`,
          "대입한 이차방정식을 세웠으나 두 근이나 판별식을 바르게 구하지 못했다.",
          `둘째 식에 넣어도 같은 두 근을 얻는다. 두 근을 근의 공식이나 인수분해로 구해도 되고, 앞의 $${P("H")}$로 풀면 이 식과 $\\overline{${P("AB")}}$의 길이로 $\\overline{${P("AH")}}$를 구하면 된다.`,
          e2,
          [0],
          { evidence: "대입한 이차방정식과 그 두 근 또는 판별식" },
        ],
        [
          `두 근을 $${u}_1$, $${u}_2$라 하면 근의 공식에서 $|${u}_1-${u}_2|=${diff}$이고, $${v}$좌표의 차는 그 $${Math.abs(m)}$배이므로 $\\overline{${P("PQ")}}^2=${alpha}\\times (${u}_1-${u}_2)^2=${N2}$이다.`,
          "두 근의 차를 구했으나 두 점 사이의 거리로 잇지 못했다.",
          `두 근을 근의 공식으로 직접 구해 두 점의 좌표를 쓰고 거리를 재어도 된다. 앞의 $${P("H")}$로 풀면 $\\overline{${P("PH")}}^2=${s.R1}-\\overline{${P("AH")}}^2$, $\\overline{${P("PQ")}}=2\\overline{${P("PH")}}$로 구한다.`,
          e3,
          [1],
          { evidence: "두 근의 차와 두 점 사이의 거리의 제곱" },
        ],
        `따라서 두 점 $${P("P")}$, $${P("Q")}$ 사이의 거리는 $${ans}$이다.`,
      ],
    };
  },
  check(slots) {
    const [a1, a2, b1, b2] = slots.slice(0, 4).map(int);
    const read = (t: unknown) => {
      const rr = String(t).replace(/\$/g, "");
      const mm = /^(\d*)\\sqrt\{(\d+)\}$/.exec(rr);
      return mm
        ? (mm[1] ? Number(mm[1]) : 1) ** 2 * Number(mm[2])
        : int(rr) ** 2;
    };
    const R1 = read(slots[4]);
    const R2 = read(slots[5]);
    const [dx, dy] = [b1! - a1!, b2! - a2!];
    need(dx !== 0 && dy !== 0, "밑변이 축에 나란합니다.");
    // 다른 길: A 에서 두 점을 잇는 선분까지의 거리 h(밑변 AB 위의 수선의 발) — PQ² = 4(r₁² − h²)
    const ab2 = dx * dx + dy * dy;
    // PQ² = (4·r₁²·AB² − (r₁²−r₂²+AB²)²) / AB²
    const top = 4 * R1 * ab2 - (R1 - R2 + ab2) ** 2;
    need(top > 0, "두 점이 두 개가 아닙니다.");
    const g = gcd(Math.abs(dx), Math.abs(dy)) * Math.sign(dx);
    const K = (R1 - R2 + b1! * b1! + b2! * b2! - a1! * a1! - a2! * a2!) / 2 / g;
    // 해설에 적힌 판별식의 4분의 1 은 발문의 수로 대입한 식을 다시 세워 견준다
    const shown = solve(a1!, a2!, dx / g, dy / g, K, R1).show.D4;
    return res(`$${fracRoot(1, top * ab2, ab2)}$`, [K], [shown], [n(top, ab2)]);
  },
});
