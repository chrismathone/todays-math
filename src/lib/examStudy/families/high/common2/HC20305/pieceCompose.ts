/**
 * 응용 · 단답형 — 구간별로 정의된 일차함수 f 와 일차함수 g 에 대하여 방정식 (f∘g)(x)=k 를 만족시키는 모든 실수 x 의 합.
 * 결정적인 판단: g(x)=t 로 놓으면 f(t)=k 이고, t 가 f 의 경계 c 보다 작은지 큰지로 조각을 골라야 한다 — 조각마다 구한 t 가
 * 그 조각의 범위에 드는지 확인해 버릴 값을 버린 뒤, g(x)=t 를 푼다(곧 g(x) 가 c 를 넘는 x 로 구간을 다시 나눈다).
 * 묶음 «구간별 합성 · 그래프»의 첫 유형이다. 버릴 값이 하나인 문항(해가 하나)과 둘 다 맞는 문항(해가 둘)을 반씩 둔다
 * (fix305a 6 — 해가 하나뿐이면 한 갈래를 찾고 멈춰도 정답이다). 합성의 차례를 바꾼 값도 정답과 다르게 거른다.
 * 흔한 오해(test 가 모든 문항에서 다른 답임을 본다): 범위를 확인하지 않음 · t 가 아니라 x 를 f 의 경계와 견줌 ·
 * g(x)=t 를 풀지 않고 t 를 답함.
 */
import { E, int, coef, n as num, eq, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, spread } from "../../common1/grid";
import { linText, steady } from "./kit";

const PROMPT =
  "두 함수 $f(x)=\\begin{cases} @ & (@) \\\\ @ & (@) \\end{cases}$, $g(x)=@$에 대하여 방정식 $(f\\circ g)(x)=@$를 만족시키는 모든 실수 $x$의 값의 합을 구하시오.";
/** f 의 두 조각 m₁x+n₁ (x<c) · m₂x+n₂ (x≥c), g(x)=ax+b, 오른쪽 k */
type A = [
  m1: number,
  n1: number,
  m2: number,
  n2: number,
  c: number,
  a: number,
  b: number,
  k: number,
];

export function partsPC(
  m1: number,
  n1: number,
  m2: number,
  n2: number,
  c: number,
  a: number,
  b: number,
  k: number,
) {
  const t1 = (k - n1) / m1;
  const t2 = (k - n2) / m2;
  const ok1 = t1 < c;
  const ok2 = t2 >= c;
  const x1 = (t1 - b) / a;
  const x2 = (t2 - b) / a;
  const xs = [ok1 ? x1 : NaN, ok2 ? x2 : NaN].filter((v) => !Number.isNaN(v));
  const sum = (v: readonly number[]) => v.reduce((s, x) => s + x, 0);
  const two = ok1 && ok2;
  // 합성의 차례를 바꾸어 g(f(x))=k 로 푼 값(fix305a 6 — 86): f(x)=(k−b)/a 를 조각마다 풀어 범위에 드는 x 만
  const s = (k - b) / a;
  const [xa, xb] = [(s - n1) / m1, (s - n2) / m2];
  const swap = sum(
    [xa < c ? xa : NaN, xb >= c ? xb : NaN].filter((v) => !Number.isNaN(v)),
  );
  return {
    two,
    t1,
    t2,
    ok1,
    ok2,
    x1,
    x2,
    value: sum(xs),
    errors: {
      // 해가 둘이면 범위를 보지 않아도 같은 답이라 오해가 아니다 — 대신 하나를 찾고 멈춘 값이 오해다
      noCheck: two ? NaN : x1 + x2,
      firstOnly: two ? x1 : NaN,
      secondOnly: two ? x2 : NaN,
      swap,
      xVsC: sum(
        [x1 < c ? x1 : NaN, x2 >= c ? x2 : NaN].filter((v) => !Number.isNaN(v)),
      ),
      tOnly: sum(
        [ok1 ? t1 : NaN, ok2 ? t2 : NaN].filter((v) => !Number.isNaN(v)),
      ),
    },
  };
}
const condTex = (c: number) => [`x<${c}`, `x\\ge ${c}`];
const slotsOf = (
  m1: number,
  n1: number,
  m2: number,
  n2: number,
  c: number,
  a: number,
  b: number,
  k: number,
) => {
  const [l, r] = condTex(c);
  return [linText(m1, n1), l, linText(m2, n2), r, linText(a, b), String(k)];
};

/** 인쇄된 칸으로 정수 x 를 하나씩 넣어 (f∘g)(x) 를 직접 계산해 모은다(저작 식과 따로 — 후보 x 가 정수임은 test 가 지킨다) */
function solveSlots(slots: readonly string[]) {
  const p1 = E(slots[0]);
  const p2 = E(slots[2]);
  const g = E(slots[4]);
  const c1 = /^x<(-?\d+)$/.exec(slots[1].replace(/\s+/g, ""));
  const c2 = /^x\\ge(-?\d+)$/.exec(slots[3].replace(/\s+/g, ""));
  need(!!c1 && !!c2 && c1[1] === c2[1], "경계");
  const c = Number(c1![1]);
  const lin = (p: ReturnType<typeof E>) =>
    [int(coef(p, "x", 1)), int(coef(p, "x", 0))] as const;
  const [m1, n1] = lin(p1);
  const [m2, n2] = lin(p2);
  const [a, b] = lin(g);
  need(m1 !== 0 && m2 !== 0 && a !== 0, "기울기");
  const k = int(coef(E(slots[5]), "x", 0));
  const f = (t: number) => (t < c ? m1 * t + n1 : m2 * t + n2);
  const xs: number[] = [];
  for (let x = -200; x <= 200; x += 1) if (f(a * x + b) === k) xs.push(x);
  need(xs.length >= 1, "해가 없다");
  return { xs, v: xs.reduce((s, x) => s + x, 0) };
}

export const pieceCompose = spec<A>({
  key: "piecewise-compose-equation",
  format: "단답형",
  difficulty: "응용",
  title: "구간별로 정의된 함수의 합성으로 푸는 방정식",
  ability: "reasoning",
  plan: "g(x)=t 로 놓아 f(t)=k 를 조각마다 풀고, 구한 t 가 그 조각의 범위에 드는지 확인한 뒤 남은 t 로 g(x)=t 를 푼다.",
  why: "f 의 어느 조각을 쓸지는 x 가 아니라 g(x) 의 값이 경계보다 작은지 큰지로 정해진다 — 조각마다 구한 값이 범위에 맞는지 보아야 한다.",
  concepts: [5],
  pre: [],
  bundle: "구간별 합성 · 그래프",
  prompt: PROMPT,
  args: [],
  more: {
    domain:
      "f 의 두 조각의 기울기는 ±1 · ±2, 상수항 −6 ~ 6, 경계 c 는 −1 · 1 · 2, g(x)=ax+b 의 a 는 ±1 · ±2, b 는 −2 ~ 3, k 는 −2 · 1 · 3 · 5",
    when: "해가 하나이면 버릴 값이 꼭 하나, 해가 둘이면 한 갈래에서 멈춘 값이 정답과 다르다. 합성의 차례를 바꾼 값 · 범위를 보지 않은 값 · x 를 경계와 견준 값 · t 를 답한 값이 정답과 다르다. 후보 x 가 모두 정수다. 칸을 하나 바꾸면 답이 바뀐다.",
    // fix305a 6: 해가 둘인 문항이 절반이 되게 갈래로 나눈다(해가 하나뿐이면 한 갈래를 찾고 멈춰도 맞는다)
    branch: "해가 둘 / 해가 하나",
    load: "x 의 절댓값 20 이하",
    each: () => {
      const out: A[] = [];
      // 조각마다의 근 t₁ · t₂ 를 먼저 정하고 상수항을 거꾸로 구한다(상수항은 −6 ~ 6)
      for (const [m1, m2, c, t1, t2, a, b, k] of grid(
        [-2, -1, 1, 2],
        [-2, -1, 1, 2],
        [-1, 1, 2],
        [-3, -2, -1, 0, 1, 2, 3, 4, 5],
        [-3, -2, -1, 0, 1, 2, 3, 4, 5],
        [1, 2, -1, -2],
        [-2, -1, 1, 2, 3],
        [-2, 1, 3, 5],
      )) {
        const [n1, n2] = [k - m1 * t1, k - m2 * t2];
        if (
          m1 !== m2 &&
          (t1 < c || t2 >= c) &&
          Math.abs(n1) <= 6 &&
          Math.abs(n2) <= 6 &&
          (t1 - b) % a === 0 &&
          (t2 - b) % a === 0
        )
          out.push([m1, n1, m2, n2, c, a, b, k]);
      }
      return spread(out, "h2-0305-piece-compose");
    },
    test: (m1, n1, m2, n2, c, a, b, k) => {
      const t = partsPC(m1, n1, m2, n2, c, a, b, k);
      if (![t.t1, t.t2, t.x1, t.x2].every(Number.isInteger))
        return "후보가 정수가 아님";
      if (!t.ok1 && !t.ok2) return "해가 없음";
      if (Math.abs(t.x1) > 20 || Math.abs(t.x2) > 20) return "수가 큼";
      if (t.value === 0) return "답이 0";
      if (Object.values(t.errors).includes(t.value))
        return "오해의 답이 정답과 같음";
      const slots = slotsOf(m1, n1, m2, n2, c, a, b, k);
      if (echoes(`$${t.value}$`, slots.join(" "))) return "답이 발문에 보임";
      try {
        if (solveSlots(slots).v !== t.value) return "검산과 다름";
      } catch {
        return "검산이 던짐";
      }
      if (steady(slots, (s) => String(solveSlots(s).v)))
        return "바꾸어도 답이 같은 칸";
      return false;
    },
    twin: (...a) => a.join("|"),
    // f 와 경계가 같으면 g · k 만 바꾼 같은 꼴이다 — f 마다 하나.
    same: (m1, n1, m2, n2, c) => [`h2f5:pc:${m1}|${n1}|${m2}|${n2}|${c}`],
    count: 10,
  },
  make(m1, n1, m2, n2, c, a, b, k) {
    const t = partsPC(m1, n1, m2, n2, c, a, b, k);
    const g = linText(a, b);
    const keepT = t.ok1 ? t.t1 : t.t2;
    const keepX = t.ok1 ? t.x1 : t.x2;
    const tline = (
      m: number,
      nn: number,
      tv: number,
      ok: boolean,
      left: boolean,
    ) =>
      `$t${left ? "<" : "\\ge "}${c}$일 때 ${linText(m, nn, "t") === "t" ? `$f(t)=t$이므로 $t=${tv}$이고` : `$${linText(m, nn, "t")}=${k}$에서 $t=${tv}$이고`}, $${tv}${left ? (ok ? "<" : "\\ge ") : ok ? "\\ge " : "<"}${c}$이므로 ${ok ? "알맞다" : "버린다"}.`;
    return {
      branch: t.two ? "해가 둘" : "해가 하나",
      slots: slotsOf(m1, n1, m2, n2, c, a, b, k),
      answer: `$${t.value}$`,
      steps: [
        `$g(x)=t$로 놓으면 $(f\\circ g)(x)=f(t)=${k}$이다. 어느 식을 쓸지는 $t$가 $${c}$보다 작은지로 정한다.`,
        tline(m1, n1, t.t1, t.ok1, true),
        tline(m2, n2, t.t2, t.ok2, false),
        t.two
          ? `따라서 $${g}=${t.t1}$에서 $x=${t.x1}$, $${g}=${t.t2}$에서 $x=${t.x2}$이다. 구하는 합은 $${t.x1}+${t.x2 < 0 ? `(${t.x2})` : t.x2}=${t.value}$이다.`
          : `따라서 $g(x)=${keepT}$, 곧 $${g}=${keepT}$에서 $x=${keepX}$이다. 구하는 합은 $${keepX}$이다.`,
      ],
    };
  },
  check(slots) {
    // 인쇄된 f · g · k 로 정수 x 를 넣어 (f∘g)(x) 를 직접 계산한다.
    const s = solveSlots(slots.map(String));
    // 근마다 «x=근»이 해설에 있어야 한다(해가 둘이면 합이 아니라 두 근)
    return res(num(s.v), ...s.xs.map((x) => [eq("x", num(x))]));
  },
});
