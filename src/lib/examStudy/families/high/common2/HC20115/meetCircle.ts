/**
 * 15-8 원과 직선의 교점을 지나는 원 (응용 · 단답형 · 그림 없음). 설계 §3 · 묶음 «교점 (f + kl)».
 *
 * 판단: 원 f = 0 과 직선 l = 0 의 두 교점을 지나는 원은 f + kl = 0(k 는 실수) — x², y² 의 계수가 1 그대로라 나누지 않는다.
 * 총괄 HC20115 지시 6: 구하는 원은 주어진 원이 아니다 — k = 0 일 때만 주어진 원이고, 조건이 k = 0 을 막음을 해설에 적는다.
 * 갈래: 한 점을 지남(점은 원 위에도 직선 위에도 있지 않다) / 중심이 직선 y = mx 위(주어진 원의 중심은 그 위에 있지 않다).
 * 묻는 것: 반지름의 길이의 제곱 / 중심의 좌표의 합.
 * 핵심 실수(`test` — 끝까지 셈한 값이 정답과 다름): k 의 부호를 바꿈 · 주어진 원의 값을 그대로 · (중심 갈래) x, y 좌표를 바꿔 넣음 ·
 * (반지름) 상수항에 kc 를 더하지 않음. 구하는 값이 k 와 관계없이 정해지는 조건은 뺀다.
 * 같은 문항 열쇠: 원과 직선의 짝 `h2f15:circle-line:` · 구하는 원.
 */
import { E, eq, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  ft,
  general,
  lineText,
  pick,
  poly,
  pt,
  readEq,
  readLine,
  scrub,
  span,
  standard,
  tail,
  usedBefore,
} from "./kit";

const KEY = "circle-line-meet-circle";
/** 꼴(갈래 × 2 + 묻는 것) · 원 · 직선 ax + by + c = 0 · 점 (p, q) 또는 기울기 m(q 는 쓰지 않음) */
type Args = [
  form: number,
  h: number,
  k: number,
  R: number,
  a: number,
  b: number,
  c: number,
  p: number,
  q: number,
];
const BRANCH = ["한 점을 지남", "중심이 직선 y = mx 위"] as const;
const ASK = [
  "이 원의 반지름의 길이를 $r$라 할 때, $r^{2}$의 값을 구하시오.",
  "이 원의 중심의 좌표를 $(\\alpha, \\beta)$라 할 때, $\\alpha+\\beta$의 값을 구하시오.",
] as const;
const EPS = 1e-9;
const isInt = (v: number) =>
  Number.isFinite(v) && Math.abs(v - Math.round(v)) < EPS;

/** 일반형 x² + y² + Ax + By + C = 0 의 묻는 값 */
const askOf = (ask: number, A: number, B: number, C: number) =>
  ask ? -A / 2 - B / 2 : (A * A) / 4 + (B * B) / 4 - C;

/** 조건으로 k: 점을 지남 → −f(P)/l(P) · 중심이 y = mx 위 → B + kb = m(A + ka) */
function kOf(
  br: number,
  A: number,
  B: number,
  C: number,
  a: number,
  b: number,
  c: number,
  p: number,
  q: number,
  swap = false,
) {
  if (br === 0) {
    const F = p * p + q * q + A * p + B * q + C;
    const G = a * p + b * q + c;
    return { F, G, k: G === 0 ? NaN : -F / G };
  }
  const m = p;
  // 바꿔 넣음: 중심 (X, Y) 에서 X = mY 로 둠 → A + ka = m(B + kb)
  const [num1, den] = swap ? [m * B - A, a - m * b] : [m * A - B, b - m * a];
  return { F: NaN, G: NaN, k: den === 0 ? NaN : num1 / den };
}

function solve(...g: Args) {
  const [form, h, k0, R, a, b, c, p, q] = g;
  const [br, ask] = [form >> 1, form & 1];
  const [A, B, C] = general(h, k0, R);
  const t = kOf(br, A, B, C, a, b, c, p, q);
  const at = (kk: number, cc = c) =>
    askOf(ask, A + kk * a, B + kk * b, C + kk * cc);
  const answer = at(t.k);
  // |m| = 1 이면 좌표를 바꿔 넣어도 같은 식이라 실수가 아니다
  const swapK =
    br && Math.abs(p) !== 1 ? kOf(br, A, B, C, a, b, c, p, q, true).k : NaN;
  const slips = [
    at(-t.k),
    at(0),
    Number.isFinite(swapK) ? at(swapK) : NaN,
    ask === 0 ? at(t.k, 0) : NaN,
  ];
  return { br, ask, A, B, C, ...t, answer, slips, at };
}

function bad(...g: Args): string | false {
  const [form, h, k0, R, a, b, c, p, q] = g;
  const br = form >> 1;
  if (h === 0 && k0 === 0) return "중심이 원점";
  if (usedBefore(h, k0, R)) return "앞 차시의 원";
  const s0 = a * h + b * k0 + c;
  if (!(s0 * s0 < R * (a * a + b * b)))
    return "원과 직선이 두 점에서 만나지 않음";
  if (br === 1 && q !== 0) return "중심 갈래에 점이 있음";
  if (br === 1 && ![1, -1, 2, -2].includes(p)) return "기울기가 범위 밖";
  const s = solve(...g);
  if (br === 0 && (s.F === 0 || s.G === 0)) return "점이 원 위이거나 직선 위";
  if (!isInt(s.k)) return "k 가 정수가 아님";
  if (s.k === 0) return "구하는 원이 주어진 원(k = 0)";
  const [A2, B2, C2] = [s.A + s.k * a, s.B + s.k * b, s.C + s.k * c];
  if (A2 % 2 || B2 % 2) return "구하는 원의 중심이 정수가 아님";
  const r2 = (A2 * A2) / 4 + (B2 * B2) / 4 - C2;
  if (r2 <= 0) return "원이 아님";
  if (usedBefore(-A2 / 2, -B2 / 2, r2)) return "앞 차시가 쓴 원";
  if ([s.A, s.B, s.C, a, b, c, A2, B2, C2].some((v) => Math.abs(v) > 30))
    return "계수가 큼";
  if (s.answer === 0 || Math.abs(s.answer) > 60) return "답이 0 이거나 큼";
  if (s.slips.some((v) => Number.isFinite(v) && Math.abs(v - s.answer) < EPS))
    return "실수의 값이 정답과 같다";
  // 구하는 값이 k 와 관계없이 정해지면 k 를 틀려도 정답이 나온다
  if (
    [s.k + 1, s.k + 2, s.k - 2].every(
      (kk) => Math.abs(s.at(kk) - s.answer) < EPS,
    )
  )
    return "구하는 값이 k 와 관계없이 정해짐";
  const printed = [s.A, s.B, s.C, a, b, c, p, ...(br ? [] : [q])];
  if (printed.map(Math.abs).includes(Math.abs(s.answer)))
    return "답이 발문의 수와 같다";
  return false;
}

const DIRS: [number, number][] = [
  [1, 1],
  [1, -1],
  [1, 2],
  [2, 1],
  [1, -2],
  [2, -1],
  [0, 1],
  [1, 0],
];

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const lanes: Args[][] = [[], [], [], []];
    const circles = span(-4, 4).flatMap((h) =>
      span(-4, 4).flatMap((k) => span(2, 30).map((R) => [h, k, R] as const)),
    );
    const fresh = circles.filter(
      ([h, k, R]) => !(h === 0 && k === 0) && !usedBefore(h, k, R),
    );
    for (const [h, k, R] of pick(fresh, `${KEY}:circle`, 60))
      for (const [a, b] of DIRS)
        for (const c of span(-8, 8)) {
          for (const p of span(-3, 3))
            for (const q of span(-3, 3))
              for (const ask of [0, 1]) {
                const g: Args = [ask, h, k, R, a, b, c, p, q];
                if (!bad(...g)) lanes[ask]!.push(g);
              }
          for (const m of [1, -1, 2, -2])
            for (const ask of [0, 1]) {
              const g: Args = [2 + ask, h, k, R, a, b, c, m, 0];
              if (!bad(...g)) lanes[2 + ask]!.push(g);
            }
        }
    const picked = [3, 0, 2, 1].map((i) => pick(lanes[i]!, `${KEY}:${i}`, 40));
    const out: Args[] = [];
    for (let i = 0; picked.some((l) => i < l.length); i++)
      for (const l of picked) if (i < l.length) out.push(l[i]!);
    return out;
  })());

const circleText = (h: number, k: number, R: number) =>
  `x^{2}+y^{2}${tail(...general(h, k, R))}=0`;
/** 일반형의 한 항: 여러 항이면 괄호로 묶는다 */
const term = (t: string, v: string) =>
  t === "0"
    ? ""
    : /[+-]/.test(t.slice(1))
      ? `+(${t})${v}`
      : v && (t === "1" || t === "-1")
        ? `${t === "1" ? "+" : "-"}${v}`
        : `${t.startsWith("-") ? "" : "+"}${t}${v}`;
/** 중심의 한 좌표 −(계수)/2: k 가 없으면 수로 */
const half = (lin: number, t: string, base: number) =>
  lin ? `-\\dfrac{${t}}{2}` : ft(-base / 2);
const slopeLine = (m: number) => `y=${m === 1 ? "" : m === -1 ? "-" : m}x`;
const COND = [
  "의 두 교점과 점 $@$를 지나는 원이 있다.",
  "의 두 교점을 지나고 중심이 직선 $@$ 위에 있는 원이 있다.",
] as const;

export const meetCircle = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "원과 직선의 교점을 지나는 원",
  ability: "calculation",
  plan: "원과 직선의 교점을 지나는 원을 f + kl = 0 으로 놓고, 주어진 조건(한 점을 지남 · 중심이 직선 위)으로 k 를 구한 뒤 넣어 정리하고 완전제곱식으로 고친다.",
  why: "f = 0 과 l = 0 을 모두 만족시키는 점은 f + kl = 0 도 만족시킨다 — x², y² 의 계수가 1 그대로이므로 이 식은 (실수 k 마다) 두 교점을 지나는 원이고, 조건 하나로 k 가 정해진다.",
  concepts: [1, 3],
  pre: [],
  bundle: "교점 (f+kl)",
  prompt: [0, 1, 2, 3].map(
    (f) => `원 $@$와 직선 $@$${COND[f >> 1]} ${ASK[f & 1]}`,
  ),
  args: [],
  more: {
    domain:
      "원의 중심은 -4 ~ 4 의 정수 좌표(원점 아님) · 반지름의 제곱 2 ~ 30 · 직선의 방향 여덟 · 상수항 -8 ~ 8 · 원과 직선은 두 점에서 만남 · 점은 -3 ~ 3 의 정수 좌표로 원 위에도 직선 위에도 있지 않다 · 중심이 놓이는 직선은 y = ±x, y = ±2x · k 는 0 이 아닌 정수 · 구하는 원의 중심은 정수 좌표 · 계수 30 이하 · 앞 차시가 쓴 원은 뺀다",
    when: "k 의 부호를 바꾼 값 · 주어진 원의 값 · (중심 갈래) 좌표를 바꿔 넣은 값 · (반지름) 상수항에 kc 를 더하지 않은 값이 정답과 다르다. 구하는 값이 k 와 관계없이 정해지지 않는다.",
    branch: BRANCH.join(" / "),
    load: "f + kl = 0 으로 놓기 · 조건으로 k · 완전제곱식",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [, h, k, R, aa, bb, c] = a;
      const s = solve(...a);
      const [A2, B2] = [s.A + s.k * aa, s.B + s.k * bb];
      return [
        `h2f15:circle-line:${h}|${k}|${R}|${aa}|${bb}|${c}`,
        `h2f15:meet-circle:${-A2 / 2}|${-B2 / 2}`,
        // 중심 갈래는 기울기가 겹치지 않게
        ...(a[0] >> 1 ? [`h2f15:meet-slope:${a[7]}`] : []),
      ];
    },
    count: 6,
    audit(...a) {
      const [form, h, k, R, aa, bb, c, p, q] = a;
      const got = byText(
        form,
        circleText(h, k, R),
        lineText(aa, bb, c),
        form >> 1 ? slopeLine(p) : pt(p, q),
      );
      return (
        Math.abs(got.value - solve(...a).answer) > EPS &&
        "다시 셈한 값과 다르다"
      );
    },
    // 묶음의 바탕(f + kl = 0)을 빼면 주어진 원의 값 그대로
    drop: (...a) => `$${ft(solve(...a).slips[1]!)}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [form, h, k0, R, a, b, c, p, q] = g;
    const s = solve(...g);
    const f = circleText(h, k0, R);
    const l = lineText(a, b, c);
    const [A2, B2, C2] = [s.A + s.k * a, s.B + s.k * b, s.C + s.k * c];
    const [X, Y] = [-A2 / 2, -B2 / 2];
    const r2 = X * X + Y * Y - C2;
    const kx = poly([
      [a, "k"],
      [s.A, ""],
    ]);
    const ky = poly([
      [b, "k"],
      [s.B, ""],
    ]);
    const kc = poly([
      [c, "k"],
      [s.C, ""],
    ]);
    const how = s.br
      ? [
          `정리하면 $x^{2}+y^{2}${term(kx, "x")}${term(ky, "y")}${term(kc, "")}=0$이므로 중심의 좌표는 $\\left(${half(a, kx, s.A)}, ${half(b, ky, s.B)}\\right)$이다. 주어진 원의 중심 $${pt(h, k0)}$은 직선 $${slopeLine(p)}$ 위에 있지 않으므로 $k\\neq0$이고, 구하는 원은 주어진 원이 아니다.`,
          `중심이 직선 $${slopeLine(p)}$ 위에 있으므로 $${half(b, ky, s.B)}=${p === 1 ? half(a, kx, s.A) : `${p === -1 ? "-" : `${p}\\times`}\\left(${half(a, kx, s.A)}\\right)`}$, 곧 $${b ? ky : ft(s.B)}=${a ? (p === 1 ? kx : `${p === -1 ? "-" : p}(${kx})`) : ft(p * s.A)}$이고 $k=${ft(s.k)}$이다.`,
        ]
      : [
          `이 원이 점 $${pt(p, q)}$를 지나므로 $x=${p}$, $y=${q}$를 넣으면 $${ft(s.F)}${s.G < 0 ? "" : "+"}${ft(s.G)}k=0$이고 $k=${ft(s.k)}$이다. 점 $${pt(p, q)}$는 주어진 원 위에 있지 않으므로 $k\\neq0$이고, 구하는 원은 주어진 원이 아니다.`,
        ];
    return scrub({
      branch: BRANCH[s.br]!,
      form,
      slots: [f, l, s.br ? slopeLine(p) : pt(p, q)],
      answer: `$${ft(s.answer)}$`,
      steps: [
        `원과 직선의 두 교점을 지나는 원의 방정식은 $(${f.replace("=0", "")})+k(${l.replace("=0", "")})=0$ ($k$는 실수)으로 놓을 수 있다. $x^{2}$, $y^{2}$의 계수가 $1$이고 이 도형은 서로 다른 두 교점을 지나므로 원이며, $k=0$일 때만 주어진 원이다.`,
        ...how,
        `$k=${ft(s.k)}$를 넣어 정리하면 $x^{2}+y^{2}${tail(A2, B2, C2)}=0$이고, 완전제곱식으로 고치면 $${standard(X, Y, r2)}$이다.`,
        s.ask
          ? `따라서 중심의 좌표는 $${pt(X, Y)}$이므로 $\\alpha+\\beta=${ft(s.answer)}$이다.`
          : `따라서 $r^{2}=${ft(r2)}$이다.`,
      ],
    });
  },
  check([c1, c2, c3], form) {
    const got = byText(form, String(c1), String(c2), String(c3));
    // 사실: k · 구하는 원(일반형의 좌변)
    return res(num(got.value), [
      eq("k", num(got.k)),
      E(`x^{2}+y^{2}+(${got.A})x+(${got.B})y+(${got.C})`),
    ]);
  },
});

/** 인쇄된 원 · 직선 · 조건으로(저작 쪽 셈을 부르지 않는다) */
function byText(form: number, circle: string, line: string, cond: string) {
  const e = readEq(circle);
  const [a, b, c] = readLine(line);
  const br = form >> 1;
  let p = 0;
  let q = 0;
  if (br) {
    const m = /^y=(-?\d*)x$/.exec(cond.replace(/\s/g, ""));
    need(!!m, "중심이 놓이는 직선을 읽을 수 없습니다.");
    p = m![1] === "" ? 1 : m![1] === "-" ? -1 : Number(m![1]);
  } else {
    const m = /^\((-?\d+), (-?\d+)\)$/.exec(cond);
    need(!!m, "점을 읽을 수 없습니다.");
    [p, q] = [Number(m![1]), Number(m![2])];
  }
  const t = kOf(br, e.A, e.B, e.C, a, b, c, p, q);
  need(isInt(t.k) && t.k !== 0, "k 가 0 이 아닌 정수가 아닙니다.");
  const [A, B, C] = [e.A + t.k * a, e.B + t.k * b, e.C + t.k * c];
  const value = askOf(form & 1, A, B, C);
  need(isInt(value), "정수가 아닙니다.");
  return { k: t.k, A, B, C, value };
}
