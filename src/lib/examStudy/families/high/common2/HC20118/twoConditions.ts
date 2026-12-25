/**
 * 18-10 두 조건으로 평행이동 정하기(과정) (심화중 · 서술형 · 그림 없음). 설계 §2 · 묶음 «결합» · 총괄 HC20118 지시 9.
 *
 * 판단: 원을 (m, n) 만큼 옮기면 중심은 (h + m, k + n), 반지름은 그대로다. 두 조건을 m, n 의 식으로 바꿔 연립한다.
 * 갈래(셋씩):
 *   중심이 직선 위 + 접함 — 중심이 직선 L₁ 위(일차식 하나) · 직선 L₂ 에 접함(|…| = T → 일차식 둘) → (m, n) 두 쌍.
 *   점을 지남 + 접함 — 축에 나란한 직선 y = t(또는 x = t)에 접함 → 중심의 한 좌표가 둘 · 점 P 를 지남 → 한쪽은 제곱이 음수라 버리고
 *     다른 쪽에서 남은 좌표가 둘 → (m, n) 두 쌍.
 * 묻는 것(지시 9): 두 쌍을 다 받아 «가능한 모든 m + n 의 값의 합» / 조건(m > 0 또는 n > 0)으로 하나를 버리고 «그때의 m + n» —
 *   버린 까닭을 해설과 기준에 쓴다.
 * 채점: 한 쌍만 구한 답은 기준 2 에서만 깎는다(기준 3 은 다시 깎지 않는다) · 흔한 오류는 그 문항의 수로 나오는 값만.
 * 같은 문항 열쇠: 처음 원 한 번 · 갈래마다 두 조건의 모양.
 */
import { eq, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  circleText,
  gcd2,
  lineOf,
  par,
  pick,
  poly,
  pt,
  readEq,
  readLine,
  rootText,
  scrub,
  span,
  usedBefore,
} from "./kit";

const KEY = "translate-two-conditions";
/**
 * 갈래 0: [0, ask, h, k, R, a₁, b₁, c₁, p, q, c₂] — L₁: a₁x + b₁y + c₁ = 0 · L₂: px + qy + c₂ = 0
 * 갈래 1: [1, ask, h, k, R(= r²), axis(0 y = t · 1 x = t), t, px, py]
 * ask: 0 모든 m + n 의 합 · 1 조건으로 하나
 */
type Args = number[];
const BRANCH = ["중심이 직선 위 + 접함", "점을 지남 + 접함"] as const;

type Pair = [number, number];
type Solved = {
  pairs: Pair[];
  /** 기준 1 의 값: 갈래 0 은 L₁ 의 식 (좌변 계수 a₁, b₁ · 우변 e₁), 갈래 1 은 접함으로 정한 좌표의 두 후보 */
  e1: number;
  cand: number[];
  /** 갈래 1: 버린 후보와 그때의 음수 */
  dropped?: { u: number; neg: number };
  /** 갈래 1: 남은 쪽의 제곱 d² */
  d2?: number;
  T?: number;
};

function solve(g: Args): Solved | null {
  const [br, , h, k, R] = g as [number, number, number, number, number];
  if (br === 0) {
    const [a1, b1, c1, p, q, c2] = g.slice(5) as number[];
    const n2 = p! * p! + q! * q!;
    const T = Math.round(Math.sqrt(R * n2));
    if (T * T !== R * n2) return null;
    const det = a1! * q! - b1! * p!;
    if (det === 0) return null;
    // a₁X + b₁Y = −c₁ · pX + qY = sT − c₂
    const pairs: Pair[] = [];
    for (const s of [1, -1]) {
      const r1 = -c1!;
      const r2 = s * T - c2!;
      const X = (r1 * q! - b1! * r2) / det;
      const Y = (a1! * r2 - p! * r1) / det;
      if (!Number.isInteger(X) || !Number.isInteger(Y)) return null;
      pairs.push([X - h, Y - k]);
    }
    return { pairs, e1: -(a1! * h + b1! * k + c1!), cand: [], T };
  }
  const [axis, t, px, py] = g.slice(5) as number[];
  const r = Math.round(Math.sqrt(R));
  if (r * r !== R) return null;
  // 접함: 고정 좌표(axis 0 은 Y, 1 은 X) = t ± r · 지남: (자유 − P자유)² = r² − (고정 − P고정)²
  const [base, other] = axis === 0 ? [k, h] : [h, k];
  const [pf, po] = axis === 0 ? [py!, px!] : [px!, py!];
  const cand = [t! + r, t! - r].map((Y) => Y - base);
  let keep: number | undefined;
  let dropped: Solved["dropped"];
  let d2 = 0;
  for (const u of cand) {
    const left = R - (base + u - pf) ** 2;
    if (left < 0) dropped = { u, neg: left };
    else if (left > 0) {
      if (keep !== undefined) return null;
      keep = u;
      d2 = left;
    } else return null;
  }
  if (keep === undefined || !dropped) return null;
  const d = Math.round(Math.sqrt(d2));
  if (d * d !== d2) return null;
  const frees = [po - d - other, po + d - other];
  const pairs: Pair[] = frees.map((f) =>
    axis === 0 ? [f, keep!] : [keep!, f],
  );
  return { pairs, e1: 0, cand, dropped, d2 };
}

/** 묻는 값의 계수: 물음 2 는 2m + n(첫 검토 — m + n 이 접할 조건의 식의 배수이면 첫 조건이 하는 일이 없다) */
const weights = (a: number): Pair => (a === 2 ? [2, 1] : [1, 1]);
const askName = (a: number) => (a === 2 ? "2m+n" : "m+n");
/** 모두 받는 물음(합) */
const takesAll = (a: number) => a !== 1;
/** 발문의 꼴 번호(물음 2 는 맨 뒤에 더한 꼴) */
const formOf = (br: number, a: number) => (a === 2 ? 4 : br * 2 + a);

/** 묻는 값과 함께 쓰는 값들 */
function ask(g: Args, s: Solved) {
  const [, a] = g as [number, number];
  const [wm, wn] = weights(a);
  const sums = s.pairs.map(([m, n]) => wm * m + wn * n);
  if (takesAll(a)) return { value: sums[0]! + sums[1]!, sums, keepAt: -1 };
  // 조건: 갈래 0 · 갈래 1(axis 0) 은 m > 0, 갈래 1(axis 1) 은 n > 0
  const at = condVar(g) === "m" ? 0 : 1;
  const ok = s.pairs.map((p) => p[at]! > 0);
  const keepAt = ok.indexOf(true);
  if (ok.filter(Boolean).length !== 1) return { value: NaN, sums, keepAt };
  return { value: sums[keepAt]!, sums, keepAt };
}
const condVar = (g: Args) => (g[0] === 1 && g[5] === 1 ? "n" : "m");

function bad(...g: Args): string | false {
  const [br, a, h, k, R] = g as [number, number, number, number, number];
  if (a !== 0 && a !== 1 && !(a === 2 && br === 0)) return "묻는 것";
  // 첫 검토(총괄 msg_f5cfd75bc5d0 1): 묻는 값이 한 조건의 식(좌변의 m, n 계수)의 배수이면 그 조건만으로 답이 나온다
  {
    const [wm, wn] = weights(a);
    const lines: Pair[] =
      br === 0
        ? [
            [g[5]!, g[6]!],
            [g[8]!, g[9]!],
          ]
        : [g[5] === 0 ? [0, 1] : [1, 0]];
    if (lines.some(([x, y]) => x * wn === y * wm))
      return "묻는 값이 한 조건의 식의 배수";
  }
  if (!h || !k) return "중심이 축 위";
  if (usedBefore(h, k, R)) return "앞 차시의 원";
  if (br === 0) {
    const [a1, b1, , p, q] = g.slice(5) as number[];
    if (a1! <= 0 || gcd2(a1!, Math.abs(b1!)) !== 1 || b1 === 0)
      return "L₁ 의 꼴";
    if (p! <= 0 || q === 0 || gcd2(p!, Math.abs(q!)) !== 1) return "L₂ 의 꼴";
    if (p! * p! + q! * q! === 25) return "계수 (3, 4)";
  } else {
    const [axis, t] = g.slice(5) as number[];
    if (axis !== 0 && axis !== 1) return "축";
    if (t === 0) return "축 자신";
  }
  const s = solve(g);
  if (!s) return "두 쌍이 정수로 나오지 않음";
  if (br === 0 && s.e1 === 0) return "처음 중심이 이미 L₁ 위";
  if (s.pairs.some(([m, n]) => !m || !n || Math.abs(m) > 9 || Math.abs(n) > 9))
    return "옮김이 0 이거나 큼";
  const q = ask(g, s);
  if (!Number.isInteger(q.value) || q.value === 0)
    return "답이 0 이거나 정해지지 않음";
  if (Math.abs(q.value) > 40) return "답이 큼";
  const [v1, v2] = q.sums as [number, number];
  if (v1 === v2) return "두 쌍의 m + n 이 같다";
  // 실제로 나오는 실수의 값이 정답과 같으면 뺀다: 한 쌍만 · 버리지 않은 쪽 · 곱
  if (takesAll(a) && (q.value === v1 || q.value === v2 || q.value === v1 * v2))
    return "한 쌍의 값이 정답과 같다";
  const printed = numbersOf(g).map(Math.abs);
  if (printed.includes(Math.abs(q.value))) return "답이 발문의 수와 같다";
  return false;
}

function numbersOf(g: Args): number[] {
  const [br, , h, k, R] = g as [number, number, number, number, number];
  return br === 0 ? [h, k, R, ...g.slice(5)] : [h, k, R, g[6]!, g[7]!, g[8]!];
}

const L1S: Pair[] = [
  [1, -1],
  [1, 1],
  [2, -1],
  [1, -2],
  [2, 1],
  [1, 2],
];

/** 처음 원의 중심 — 작은 중심은 앞 차시가 쓴 원에 거의 다 걸려 −6 ~ 6 으로 넓힌다 */
const CENTRE = span(-6, 6);

let pool: Args[] | undefined;
/** 거름을 지난 후보 전부(갈래 · 물음마다 고루 섞은 차례) */
export const candidates = () =>
  (pool ??= (() => {
    const list: Args[] = [];
    for (const [a1, b1] of L1S)
      for (const p of span(1, 3))
        for (const q of span(-3, 3)) {
          if (!q || gcd2(p, Math.abs(q)) !== 1) continue;
          const n2 = p * p + q * q;
          const Rs = span(2, 30).filter((R) => {
            const T = Math.round(Math.sqrt(R * n2));
            return T * T === R * n2;
          });
          for (const R of Rs)
            for (const h of CENTRE)
              for (const k of CENTRE) {
                if (!h || !k || usedBefore(h, k, R)) continue;
                for (const c1 of span(-5, 5))
                  for (const c2 of span(-6, 6)) {
                    const g: Args = [0, 0, h, k, R, a1, b1, c1, p, q, c2];
                    if (!solve(g)) continue;
                    for (const a of [0, 1, 2]) {
                      const x = [...g];
                      x[1] = a;
                      if (!bad(...x)) list.push(x);
                    }
                  }
              }
        }
    for (const r of [2, 3, 4, 5])
      for (const axis of [0, 1])
        for (const h of CENTRE)
          for (const k of CENTRE) {
            if (!h || !k || usedBefore(h, k, r * r)) continue;
            for (const t of span(-5, 5))
              for (const px of span(-5, 5))
                for (const py of span(-5, 5)) {
                  const g: Args = [1, 0, h, k, r * r, axis, t, px, py];
                  if (!solve(g)) continue;
                  for (const a of [0, 1]) {
                    const x = [...g];
                    x[1] = a;
                    if (!bad(...x)) list.push(x);
                  }
                }
          }
    const lane = (br: number, a: number, tag: string) =>
      pick(
        list.filter((g) => g[0] === br && g[1] === a),
        `${KEY}:${tag}`,
        30,
      );
    // 갈래마다 셋: 둘 다 받기 둘 · 버리기 하나(갈래 0) / 둘 다 하나 · 버리기 둘(갈래 1)
    const lanes = [
      lane(0, 0, "a0"),
      lane(1, 0, "b0"),
      lane(0, 1, "a1"),
      lane(1, 1, "b1"),
      lane(0, 0, "a0b"),
      lane(1, 1, "b1b"),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

/**
 * 고르는 모음. 첫 검토(총괄 msg_f5cfd75bc5d0 1): 68 · 72 번의 물음을 2m + n 으로 — 거름이 바뀌면 고르는 차례가 흔들리므로,
 * 검토를 지난 네 문항과 바꾼 두 문항으로 모음을 묶는다(거름은 묶은 문항에도 그대로 건다). 새로 고를 때는 `candidates`.
 */
let picked: Args[] | undefined;
export const all = () => (picked ??= PINNED.filter((g) => !bad(...g)));

/** 첫 검토를 지난 네 문항과 물음을 2m + n 으로 바꾼 68 · 72 번(답 24 · −34) */
const PINNED: Args[] = [
  [0, 2, 1, -6, 2, 1, 2, -4, 1, 1, -4],
  [1, 0, 6, 2, 25, 1, 5, 4, 2],
  [0, 1, 6, 6, 5, 1, -1, 5, 2, -1, 1],
  [1, 1, 5, 4, 16, 0, -4, 2, 0],
  [0, 2, 5, 5, 2, 1, -1, -2, 1, 1, 2],
  [1, 1, 6, -3, 9, 0, 1, 4, 4],
];

const axisLine = (axis: number, t: number) => `${axis === 0 ? "y" : "x"}=${t}`;

function slotsOf(...g: Args): string[] {
  const [br, , h, k, R] = g as [number, number, number, number, number];
  const C = circleText(h, k, R);
  if (br === 0) {
    const [a1, b1, c1, p, q, c2] = g.slice(5) as number[];
    return [C, lineOf(a1!, b1!, c1!), lineOf(p!, q!, c2!)];
  }
  const [axis, t, px, py] = g.slice(5) as number[];
  // 모두 받는 발문에는 조건 문자의 칸이 없다
  const head = [C, pt(px!, py!), axisLine(axis!, t!)];
  return g[1] === 0 ? head : [...head, condVar(g)];
}

const MOVE = "$x$축의 방향으로 $m$만큼, $y$축의 방향으로 $n$만큼 평행이동한 원";
const pairText = ([m, n]: Pair) => `$m=${m}$, $n=${n}$`;
const sumText = ([m, n]: Pair) => `$m+n=${m}+${par(n)}=${m + n}$`;
/** 묻는 값(m + n 또는 2m + n)의 셈 */
const valueText = (a: number, [m, n]: Pair) =>
  a === 2
    ? `$2m+n=2\\times ${par(m)}+${par(n)}=${2 * m + n}$`
    : sumText([m, n]);

export const twoConditions = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "심화중",
  title: "두 조건으로 평행이동 정하기(과정)",
  ability: "reasoning",
  plan: "옮긴 원의 중심을 (h + m, k + n), 반지름을 그대로 두고 두 조건을 m, n 의 식으로 바꿔 연립한다. 두 쌍이 나오면 묻는 것에 따라 둘 다 쓰거나 조건으로 하나를 버리고 그 까닭을 쓴다.",
  why: "평행이동의 상수는 «옮긴 도형이 무엇을 만족하는가»로 정해진다. 접하는 조건은 절댓값이라 두 경우가 생기므로, 조건마다 남는 쌍을 끝까지 따져야 한다.",
  concepts: [3],
  pre: [],
  bundle: "결합",
  prompt: [
    `원 $@$를 ${MOVE}의 중심이 직선 $@$ 위에 있고, 이 원이 직선 $@$에 접한다. 가능한 모든 $m+n$의 값의 합을 구하는 과정을 서술하시오.`,
    `원 $@$를 ${MOVE}의 중심이 직선 $@$ 위에 있고, 이 원이 직선 $@$에 접한다. $m>0$일 때, $m+n$의 값을 구하는 과정을 서술하시오.`,
    `원 $@$를 ${MOVE}이 점 $@$를 지나고 직선 $@$에 접한다. 가능한 모든 $m+n$의 값의 합을 구하는 과정을 서술하시오.`,
    `원 $@$를 ${MOVE}이 점 $@$를 지나고 직선 $@$에 접한다. $@>0$일 때, $m+n$의 값을 구하는 과정을 서술하시오.`,
    `원 $@$를 ${MOVE}의 중심이 직선 $@$ 위에 있고, 이 원이 직선 $@$에 접한다. 가능한 모든 $2m+n$의 값의 합을 구하는 과정을 서술하시오.`,
  ],
  args: [],
  more: {
    domain:
      "처음 원의 중심 −6 ~ 6(축 위가 아님 · 앞 차시가 쓴 원은 뺀다) / 중심이 직선 위 + 접함: L₁ 계수 (1, ±1) · (2, ±1) · (1, ±2) · |c₁| ≤ 5 · L₂ px + qy + c₂ = 0(1 ≤ p ≤ 3 · 서로소 · (3, 4) 없음 · |c₂| ≤ 6 · r²(p² + q²) 제곱수) · 처음 중심은 L₁ 위가 아니다 / 점을 지남 + 접함: r 2 ~ 5 · 직선 y = t 또는 x = t(t ≠ 0 · |t| ≤ 5) · 점 −5 ~ 5 · 접함의 두 후보 가운데 하나는 제곱이 음수라 버려지고 다른 하나에서 두 값 / 두 쌍 모두 m, n 은 0 이 아닌 정수(절댓값 9 이하)이고 m + n 이 서로 다르다",
    when: "두 쌍을 다 받는 문항은 한 쌍의 m + n · 두 값의 곱이 정답과 다르고, 하나를 버리는 문항은 조건을 만족하는 쌍이 꼭 하나다.",
    branch: BRANCH.join(" / "),
    load: "도형의 평행이동 · 점과 직선 사이의 거리 · 연립일차방정식 · 원과 직선의 위치 관계",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      // 옮긴 원은 두 조건(직선 · 점)과 반지름만으로 정해진다 — 처음 원이 달라도 그 셈이 같으면 같은 문항으로 센다
      // (중심이 직선 위 + 접함: 두 직선의 계수와 r² · 점을 지남 + 접함: 점과 직선 사이의 거리와 r²)
      const [br, , h, k, R] = a as [number, number, number, number, number];
      let shape: string;
      if (br === 0) {
        const [a1, b1, , p, q] = a.slice(5) as number[];
        shape = `0|${a1},${Math.abs(b1!)}|${p},${Math.abs(q!)}`;
      } else {
        const [axis, t, px, py] = a.slice(5) as number[];
        const pf = axis === 0 ? py! : px!;
        shape = `1|${Math.abs(pf - t!)}`;
      }
      return [`h2f18:tw:o|${h}|${k}|${R}`, `h2f18:tw:${shape}|${R}`];
    },
    count: 6,
    audit(...a) {
      const got = byText(formOf(a[0]!, a[1]!), slotsOf(...a));
      const s = solve(a)!;
      return got.answer !== ask(a, s).value && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(옮긴 중심)을 빼면 한 쌍의 m + n — 버리는 문항은 버려야 할 쌍의 값
    drop: (...a) => {
      const q = ask(a, solve(a)!);
      return `$${a[1] === 0 ? q.sums[0] : q.sums[1 - q.keepAt]}$`;
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, a, h, k, R] = g as [number, number, number, number, number];
    const s = solve(g)!;
    const q = ask(g, s);
    const [P1, P2] = s.pairs as [Pair, Pair];
    const centre = `$(${poly([
      [1, "m"],
      [h, ""],
    ])}, ${poly([
      [1, "n"],
      [k, ""],
    ])})$`;
    const head = `옮긴 원의 중심은 ${centre}이고 반지름의 길이는 그대로 $${rootText(R)}$이다.`;
    let c1: (string | undefined | { evidence: string })[];
    let c2: typeof c1;
    if (br === 0) {
      const [a1, b1, c1n, p, qq, c2n] = g.slice(5) as number[];
      const lhs = poly([
        [a1!, "m"],
        [b1!, "n"],
      ]);
      const n2 = p! * p! + qq! * qq!;
      // 중심을 L₂ 에 넣은 식: p(m + h) + q(n + k) + c₂ = pm + qn + D
      const D = p! * h + qq! * k + c2n!;
      const dist = poly([
        [p!, "m"],
        [qq!, "n"],
        [D, ""],
      ]);
      c1 = [
        `${head} 중심이 직선 $${lineOf(a1!, b1!, c1n!)}$ 위에 있으므로 중심의 좌표를 넣어 정리하면 $${lhs}=${s.e1}$이다.`,
        `중심을 ${centre}으로 두었으나 직선에 넣어 정리하며 상수항을 잘못 구하였다.`,
        `옮긴 중심을 $(X, Y)$로 두고 $X$, $Y$를 먼저 구한 뒤 $m$, $n$으로 바꿔도 된다. 점과 직선을 거꾸로 옮겨 처음 원과의 관계로 풀어도 된다.`,
        `중심을 거꾸로 $(${h}-m, ${k}-n)$으로 두어 $${lhs}=${-s.e1}$으로 세웠다.`,
        undefined,
        { evidence: "중심이 직선 위에 있을 조건" },
      ];
      // 첫 검토(총괄 msg_f5cfd75bc5d0 9): m > 0 을 먼저 써서 절댓값의 한쪽만 푼 옳은 풀이를 받는다
      const keep0 = q.keepAt === 0 ? P1 : P2;
      let firstAlt0 = "";
      if (a === 1 && Math.abs(b1!) === 1) {
        // L₁ 에서 n = b₁(e₁ − a₁m) 을 거리의 식에 넣으면 |Am + B| = T
        const A = p! - qq! * a1! * b1!;
        const B = qq! * b1! * s.e1 + D;
        const drop0 = q.keepAt === 0 ? P2 : P1;
        const inner = poly([
          [A, "m"],
          [B, ""],
        ]);
        if (A !== 0)
          firstAlt0 =
            A > 0 && B >= 0
              ? ` 첫 식에서 $n$을 $m$으로 나타내어 거리의 식에 넣으면 $|${inner}|=${s.T}$이고, $m>0$이면 $${inner}>0$이므로 $${inner}=${A * keep0[0] + B}$만 풀어 $m=${keep0[0]}$을 구해도 만점이다.`
              : ` 첫 식에서 $n$을 $m$으로 나타내어 거리의 식에 넣으면 $|${inner}|=${s.T}$이고, $${inner}=${A * drop0[0] + B}$이면 $m=${drop0[0]}$이 양수가 아니므로 $${inner}=${A * keep0[0] + B}$만 풀어 $m=${keep0[0]}$을 구해도 만점이다.`;
      }
      c2 = [
        `중심과 직선 $${lineOf(p!, qq!, c2n!)}$ 사이의 거리가 반지름의 길이와 같으므로 $\\dfrac{|${dist}|}{${rootText(n2)}}=${rootText(R)}$, 곧 $|${dist}|=${s.T}$이다. $${dist}=${s.T}$와 $${lhs}=${s.e1}$을 연립하면 ${pairText(P1)}, $${dist}=${-s.T!}$와 연립하면 ${pairText(P2)}이다.`,
        `거리의 식은 세웠으나 연립하여 푸는 셈을 잘못하였다. 앞 기준의 식이 틀려도 그 식으로 바르게 풀었으면 다시 깎지 않는다.`,
        `거리의 식의 양변을 제곱하고 한 문자를 없애 이차방정식으로 풀어도 된다. 옮긴 원과 직선의 방정식을 연립한 이차방정식의 판별식이 $0$임을 써도 된다.${firstAlt0}`,
        a === 1
          ? `$m>0$을 쓴다는 말 없이 절댓값의 한쪽만 풀어 ${pairText(keep0)}만 구하였다.`
          : `절댓값의 한쪽만 풀어 ${pairText(P1)} 한 쌍만 구하였다.`,
        undefined,
        { evidence: "두 쌍의 m, n" },
      ];
    } else {
      const [axis, t, px, py] = g.slice(5) as number[];
      const [fixed, free] = axis === 0 ? ["n", "m"] : ["m", "n"];
      const [base, other] = axis === 0 ? [k, h] : [h, k];
      const [pf, po] = axis === 0 ? [py!, px!] : [px!, py!];
      const r = Math.round(Math.sqrt(R));
      const [u1, u2] = s.cand as [number, number];
      const keepU = s.dropped!.u === u1 ? u2 : u1;
      const absIn = poly([
        [1, fixed],
        [base - t!, ""],
      ]);
      // 중심과 점의 자유 좌표의 차
      const freeIn = poly([
        [1, free],
        [other - po, ""],
      ]);
      c1 = [
        `${head} 직선 $${axisLine(axis!, t!)}$에 접하므로 중심의 ${axis === 0 ? "$y$" : "$x$"}좌표와 $${t}$의 차가 반지름의 길이와 같아 $|${absIn}|=${r}$, 곧 $${fixed}=${u1}$ 또는 $${fixed}=${u2}$이다.`,
        `접할 조건의 식을 세웠으나 $${fixed}$의 값을 잘못 구하였다.`,
        `옮긴 중심을 $(X, Y)$로 두고 먼저 구한 뒤 $m$, $n$으로 바꿔도 된다. 옮긴 원의 방정식과 접하는 직선의 방정식을 연립한 이차방정식의 판별식이 $0$임을 써도 된다. 점과 직선을 거꾸로 옮겨 처음 원과의 관계로 풀어도 된다.`,
        `반지름의 길이 대신 지름 $${2 * r}$로 두어 $|${absIn}|=${2 * r}$로 세웠다.`,
        undefined,
        { evidence: "접할 조건으로 정한 두 후보" },
      ];
      // 문자 하나면 괄호 없이 · 고정 좌표의 차가 0 이면 그 항을 쓰지 않는다
      const fsq = other === po ? `${free}^{2}` : `(${freeIn})^{2}`;
      const sq = (u: number) =>
        base + u - pf === 0
          ? `${fsq}=${R}`
          : `${fsq}+${par(base + u - pf)}^{2}=${R}`;
      const kept =
        base + keepU - pf === 0
          ? `$${sq(keepU)}$이므로`
          : `$${sq(keepU)}$에서 $${fsq}=${s.d2}$이므로`;
      // 첫 검토(총괄 msg_f5cfd75bc5d0 9): 조건(> 0)을 먼저 써서 한쪽만 푼 옳은 풀이를 받는다
      let firstAlt1 = "";
      if (a === 1) {
        const at1 = axis === 0 ? 0 : 1;
        const vk = (q.keepAt === 0 ? P1 : P2)[at1]!;
        const vd = (q.keepAt === 0 ? P2 : P1)[at1]!;
        const c = other - po;
        firstAlt1 =
          c === 0
            ? ` $${free}>0$이므로 $${free}^{2}=${s.d2}$에서 양수인 값만 구해도 만점이다.`
            : c > 0
              ? ` $${free}>0$이면 $${freeIn}>0$이므로 $${freeIn}=${vk + c}$만 풀어 $${free}=${vk}$을 구해도 만점이다.`
              : ` $${freeIn}=${vd + c}$이면 $${free}=${vd}$이 양수가 아니므로 $${freeIn}=${vk + c}$만 풀어 $${free}=${vk}$을 구해도 만점이다.`;
      }
      c2 = [
        `점 $${pt(px!, py!)}$를 지나므로 중심과 이 점 사이의 거리가 $${r}$이다. $${fixed}=${s.dropped!.u}$이면 $${sq(s.dropped!.u)}$에서 $${fsq}=${s.dropped!.neg}$이 되어 실수 $${free}$가 없으므로 버린다. $${fixed}=${keepU}$이면 ${kept} $${free}=${P1[axis === 0 ? 0 : 1]}$ 또는 $${free}=${P2[axis === 0 ? 0 : 1]}$이다.`,
        `한 후보를 넣어 $${free}$를 구하는 셈을 잘못하였다. 앞 기준의 값이 틀려도 그 값으로 바르게 풀었으면 다시 깎지 않는다.`,
        `중심이 점 $${pt(px!, py!)}$를 중심으로 하고 반지름의 길이가 $${r}$인 원 위에 있다고 보아 구해도 된다.${firstAlt1}`,
        `실수 $${free}$가 없는 $${fixed}=${s.dropped!.u}$을 버리지 않고 남겼다.`,
        undefined,
        { evidence: "버린 후보와 두 쌍의 m, n" },
      ];
    }
    let c3: typeof c1;
    let last: string;
    if (takesAll(a)) {
      const [v1, v2] = q.sums as [number, number];
      const L = askName(a);
      const val = (P: Pair) => valueText(a, P);
      c3 = [
        `두 쌍 모두 두 조건을 만족하므로 ${val(P1)}, ${val(P2)}이다.`,
        `두 쌍을 구했으나 한 쌍의 값만 바르게 셈하였다. 앞 기준에서 한 쌍만 구했으면 여기서는 다시 깎지 않는다. 두 값의 합을 셈할 때의 실수는 다음 기준에서만 깎는다.`,
        `두 쌍의 $m$끼리, $n$끼리 먼저 더해도 된다.`,
        `구한 두 쌍 가운데 한 쌍의 값만 셈하였다.`,
        undefined,
        { evidence: a === 2 ? "두 쌍에서 묻는 값" : "두 쌍의 m + n" },
      ];
      last = `따라서 가능한 모든 $${L}$의 값의 합은 $${v1}+${par(v2)}=${q.value}$이다.`;
    } else {
      const cv = condVar(g);
      const keep = q.keepAt === 0 ? P1 : P2;
      const drop = q.keepAt === 0 ? P2 : P1;
      const at = cv === "m" ? 0 : 1;
      c3 = [
        `$${cv}>0$이어야 하므로 ${pairText(keep)}만 맞고, ${pairText(drop)}은 $${cv}=${drop[at]}$이 양수가 아니라서 버린다.`,
        `두 쌍을 구했으나 $${cv}>0$으로 하나를 버리는 까닭을 쓰지 않았다. 앞 기준에서 한 쌍만 구했으면 여기서는 다시 깎지 않는다. $m+n$을 셈할 때의 실수는 다음 기준에서만 깎는다.`,
        `$${cv}>0$을 먼저 써서 맞는 쪽만 풀어도 된다.`,
        `조건을 보지 않고 $${drop[0]}+${par(drop[1])}=${drop[0] + drop[1]}$도 답으로 썼다.`,
        undefined,
        { evidence: "조건으로 고른 쌍과 버린 까닭" },
      ];
      // 첫 검토(총괄 msg_f5cfd75bc5d0 8): 같은 결론을 두 번 적지 않는다 — m + n 은 마지막 줄에서 한 번
      last = `따라서 ${sumText(keep)}이다.`;
    }
    return scrub({
      branch: BRANCH[br]!,
      form: formOf(br, a),
      slots: slotsOf(...g),
      answer: `$${q.value}$`,
      steps: [
        `옮긴 원의 중심과 반지름으로 두 조건을 $m$, $n$의 식으로 바꿔 연립한다.`,
        c1 as never,
        c2 as never,
        c3 as never,
        last,
      ],
    });
  },
  check(slots, form) {
    const got = byText(
      form,
      slots.map((x) => String(x)),
    );
    return res(num(got.answer), ...got.facts);
  },
});

/** 인쇄된 원 · 직선 · 점으로 다시 센다(저작 쪽 셈을 부르지 않는다) */
function byText(form: number, slots: string[]) {
  const C = readEq(slots[0]!.trim());
  const br = form === 4 ? 0 : form >> 1;
  const a = form === 4 ? 2 : form & 1;
  let g: Args;
  if (br === 0) {
    const [a1, b1, c1] = readLine(slots[1]!);
    const [p, q, c2] = readLine(slots[2]!);
    g = [0, a, C.h, C.k, C.r2, a1, b1, c1, p, q, c2];
  } else {
    const P = /^\((-?\d+), (-?\d+)\)$/.exec(slots[1]!.trim());
    const L = /^([xy])=(-?\d+)$/.exec(slots[2]!.trim());
    need(!!P && !!L, "점이나 직선을 읽을 수 없습니다.");
    const axis = L![1] === "y" ? 0 : 1;
    g = [
      1,
      a,
      C.h,
      C.k,
      C.r2,
      axis,
      Number(L![2]),
      Number(P![1]),
      Number(P![2]),
    ];
    if (a === 1)
      need(slots[3]!.trim() === condVar(g), "조건의 문자가 다릅니다.");
  }
  const s = solve(g);
  need(!!s, "두 쌍을 구할 수 없습니다.");
  const q = ask(g, s!);
  const [P1, P2] = s!.pairs as [Pair, Pair];
  const pairFacts = [
    eq("m", P1[0]),
    eq("n", P1[1]),
    eq("m", P2[0]),
    eq("n", P2[1]),
  ];
  const first =
    br === 0
      ? [
          eq(
            poly([
              [g[5]!, "m"],
              [g[6]!, "n"],
            ]),
            s!.e1,
          ),
        ]
      : s!.cand.map((u) => eq(g[5] === 0 ? "n" : "m", u));
  const third = takesAll(a)
    ? q.sums.map((v) => eq(askName(a), v))
    : [eq(condVar(g), s!.pairs[q.keepAt]![condVar(g) === "m" ? 0 : 1]!)];
  return { answer: q.value, facts: [first, pairFacts, third] };
}
