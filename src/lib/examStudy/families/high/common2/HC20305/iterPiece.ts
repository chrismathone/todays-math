/**
 * 심화하 · 단답형 — 구간별로 정의된 일차함수 f 에 대하여 fⁿ(s) 의 값(설계 유형 9).
 * 결정적인 판단: ① 값마다 경계 c 와 견주어 어느 조각의 식을 쓸지 정하며 s, f(s), f²(s), … 를 따라간다 — 길에 경계 c 와 같은 값이
 * 꼭 한 번 나와 «c 는 어느 조각인가»를 읽어야 한다. ② 값이 되풀이되기 시작하면 되풀이 앞의 횟수를 빼고 되풀이 길이로 나눈 나머지로
 * fⁿ(s) 를 정한다.
 * 묶음 «거듭 합성»에 더하는 판단: 표 · 한 식이 아니라 값마다 고르는 식이 바뀐다.
 * 흔한 오해(test 가 모든 문항에서 다른 답임을 본다): 경계의 값을 다른 조각에 넣음 · 되풀이 앞의 횟수를 빼지 않고 n 을 길이로 나눔 ·
 * 나머지를 하나 밀려 읽음(fⁿ⁻¹ · fⁿ⁺¹).
 * 검산은 인쇄된 식으로 n 번을 그대로 따라간다(되풀이를 쓰지 않는다).
 */
import { coef, E, int, n as num, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, spread } from "../../common1/grid";
import { linText, steady } from "./kit";

const DEF = "$f^1=f$, $f^{n+1}=f\\circ f^n$ ($n$은 자연수)";
const PROMPT = `함수 $f(x)=\\begin{cases} @ & (@) \\\\ @ & (@) \\end{cases}$에 대하여 ${DEF}이라 할 때, $f^{@}(@)$의 값을 구하시오.`;
/** f 의 두 조각 m₁x+n₁ (x<c) · m₂x+n₂ (x≥c), 시작값 s, 횟수 N */
type A = [
  m1: number,
  n1: number,
  m2: number,
  n2: number,
  c: number,
  s: number,
  N: number,
];

const step = (
  m1: number,
  n1: number,
  m2: number,
  n2: number,
  c: number,
  x: number,
  flip = false,
) => ((flip ? x <= c : x < c) ? m1 * x + n1 : m2 * x + n2);
/** s 에서 따라간 길(되풀이가 시작되면 멈춤) · 되풀이 앞 횟수 mu · 길이 L */
export function orbitIP(
  m1: number,
  n1: number,
  m2: number,
  n2: number,
  c: number,
  s: number,
  flip = false,
) {
  const path = [s];
  for (let i = 0; i < 12; i++) {
    const next = step(m1, n1, m2, n2, c, path[path.length - 1]!, flip);
    const at = path.indexOf(next);
    if (at >= 0) return { path, mu: at, L: path.length - at };
    if (Math.abs(next) > 30) return undefined;
    path.push(next);
  }
  return undefined;
}
const valueAt = (o: { path: number[]; mu: number; L: number }, n: number) =>
  n < o.path.length ? o.path[n]! : o.path[o.mu + ((n - o.mu) % o.L)]!;

export function partsIP(...[m1, n1, m2, n2, c, s, N]: A) {
  const o = orbitIP(m1, n1, m2, n2, c, s);
  if (!o) return undefined;
  const flipped = orbitIP(m1, n1, m2, n2, c, s, true);
  return {
    o,
    value: valueAt(o, N),
    hitsC: o.path.filter((v) => v === c).length,
    errors: {
      boundary: flipped ? valueAt(flipped, N) : NaN,
      noMu: o.path[N % o.L] ?? NaN,
      before: valueAt(o, N - 1),
      after: valueAt(o, N + 1),
    },
  };
}
const slotsOf = (...[m1, n1, m2, n2, c, s, N]: A) => [
  linText(m1, n1),
  `x<${c}`,
  linText(m2, n2),
  `x\\ge ${c}`,
  String(N),
  String(s),
];

/** 인쇄된 칸으로 n 번을 그대로 따라간다 */
function solveSlots(slots: readonly string[]) {
  const lin = (t: string) => {
    const p = E(t);
    return [int(coef(p, "x", 1)), int(coef(p, "x", 0))] as const;
  };
  const [m1, n1] = lin(slots[0]);
  const [m2, n2] = lin(slots[2]);
  const c1 = /^x<(-?\d+)$/.exec(slots[1].replace(/\s+/g, ""));
  const c2 = /^x\\ge(-?\d+)$/.exec(slots[3].replace(/\s+/g, ""));
  need(!!c1 && !!c2 && c1[1] === c2[1], "경계");
  const c = Number(c1![1]);
  const N = int(coef(E(slots[4]), "x", 0));
  need(N >= 1 && N <= 3000, "횟수");
  let x = int(coef(E(slots[5]), "x", 0));
  for (let i = 0; i < N; i++) {
    x = x < c ? m1 * x + n1 : m2 * x + n2;
    need(Math.abs(x) < 1e6, "값이 큼");
  }
  return x;
}

export const iterPiece = spec<A>({
  key: "iterate-piecewise-function",
  format: "단답형",
  difficulty: "심화하",
  title: "구간별로 정의된 함수의 거듭 합성",
  ability: "reasoning",
  plan: "값마다 경계와 견주어 쓸 식을 골라 s 부터 따라가고, 되풀이가 시작되는 곳과 그 길이를 찾아 n 에서 되풀이 앞의 횟수를 뺀 나머지로 값을 정한다.",
  why: "구간별 함수는 값마다 쓰는 식이 바뀐다 — 경계와 같은 값은 등호가 붙은 쪽의 식을 쓰고, 길이 되풀이되기 전의 값은 나머지 셈에서 뺀다.",
  concepts: [3],
  pre: [],
  bundle: "거듭 합성",
  prompt: PROMPT,
  args: [],
  more: {
    domain:
      "두 조각의 기울기는 ±1 · 2 · −2, 상수항 −5 ~ 5, 경계 c 는 −1 ~ 2, 시작값 s 는 −3 ~ 4, 횟수 N 은 50 · 77 · 100 · 101 · 2026",
    when: "길에 경계 c 가 꼭 한 번 나오고 되풀이에 두 조각이 다 쓰인다. 되풀이 길이 2 ~ 5 · 되풀이 앞 횟수 1 ~ 3. 경계를 다른 조각에 넣은 값 · 되풀이 앞 횟수를 빼지 않은 값 · 하나 밀린 값이 정답과 다르다. 칸을 하나 바꾸면 답이 바뀐다.",
    branch: "되풀이 길이 2 / 3 / 4 이상",
    load: "길의 값의 절댓값 30 이하",
    each: () => {
      const out: A[] = [];
      for (const [m1, n1, m2, n2, c, s, N] of grid(
        [1, -1, 2, -2],
        [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5],
        [1, -1, 2, -2],
        [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5],
        [-1, 0, 1, 2],
        [-3, -2, -1, 0, 1, 2, 3, 4],
        [50, 77, 100, 101, 2026],
      ))
        if (m1 !== m2 || n1 !== n2) out.push([m1, n1, m2, n2, c, s, N]);
      return spread(out, "h2-0305-iter-piece");
    },
    test: (...a) => {
      const t = partsIP(...a);
      if (!t) return "되풀이가 없음";
      const [, , , , c] = a;
      const { o } = t;
      if (o.L < 2 || o.L > 5) return "되풀이 길이";
      if (o.mu < 1 || o.mu > 3) return "되풀이 앞 횟수";
      if (t.hitsC !== 1) return "경계를 꼭 한 번 지나지 않음";
      const cyc = o.path.slice(o.mu);
      if (!(cyc.some((v) => v < c) && cyc.some((v) => v >= c)))
        return "되풀이에 한 조각만";
      if (Object.values(t.errors).includes(t.value))
        return "오해의 답이 정답과 같음";
      const slots = slotsOf(...a);
      if (echoes(`$${t.value}$`, slots.join(" "))) return "답이 발문에 보임";
      try {
        if (solveSlots(slots) !== t.value) return "검산과 다름";
      } catch {
        return "검산이 던짐";
      }
      // 칸 하나를 바꾸면(수를 1 키움 · 부호를 뒤집음) 답이 바뀐다
      if (steady(slots, (x) => String(solveSlots(x))))
        return "바꾸어도 답이 같은 칸";
      return false;
    },
    twin: (...a) => a.join("|"),
    // 같은 f · 같은 시작값은 횟수만 다른 같은 문항이다. 같은 길(값의 차례)도 식만 다른 같은 문항이다.
    same: (...a) => {
      const t = partsIP(...a)!;
      return [
        `h2f5:ipc:${a.slice(0, 6).join("|")}`,
        `h2f5:ipp:${t.o.path.join(",")}|${t.o.mu}`,
      ];
    },
    // 묶음 «거듭 합성»이 40 을 넘지 않게(유형 6 · 7 · 8 이 26) 다섯만 낸다.
    count: 5,
    // 묶음에 더하는 판단: 값마다 식을 고른다. 빼면 경계의 값을 다른 조각에 넣는다.
    drop: (...a) => `$${partsIP(...a)!.errors.boundary}$`,
  },
  make(...a) {
    const [m1, n1, m2, n2, c, s, N] = a;
    const t = partsIP(...a)!;
    const { o } = t;
    const r = (N - o.mu) % o.L;
    const piece = (x: number) =>
      x < c ? `$${x}<${c}$이므로` : `$${x}\\ge ${c}$이므로`;
    const lines = o.path.map((x, i) => {
      const y = step(m1, n1, m2, n2, c, x);
      return `${piece(x)} $f^{${i + 1}}(${s})=f(${x})=${y}$`;
    });
    const cyc = o.path.slice(o.mu);
    return {
      branch:
        o.L === 2
          ? "되풀이 길이 2"
          : o.L === 3
            ? "되풀이 길이 3"
            : "되풀이 길이 4 이상",
      slots: slotsOf(...a),
      answer: `$${t.value}$`,
      steps: [
        `$${s}$부터 값마다 $${c}$보다 작은지로 쓸 식을 고르며 따라간다.`,
        `${lines.join(", ")}이다.`,
        `$f^{${o.mu}}(${s})=${o.path[o.mu]}$부터 $${cyc.join(", ")}$이 이 차례로 되풀이되므로 되풀이 길이는 $${o.L}$이다.`,
        `$${N}-${o.mu}=${o.L}\\times${Math.floor((N - o.mu) / o.L)}+${r}$이므로 $f^{${N}}(${s})=f^{${o.mu + r}}(${s})=${t.value}$이다.`,
      ],
    };
  },
  check(slots) {
    // 인쇄된 식으로 n 번을 그대로 따라간다.
    return res(num(solveSlots(slots.map(String))));
  },
});
