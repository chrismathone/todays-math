/**
 * 심화하 · 단답형 — 정사각형의 내부의 점까지의 세 거리로 한 변의 길이(설계 9-9 · 묶음 S).
 * 결정적인 판단: 변 AB 를 x축, 점 A 를 원점에 두고 한 변을 s, 점 P 를 (x, y)로 잡으면 이웃한 두 거리의 식을 빼서 x, y 를 s 로
 * 나타내고, 남은 식에 넣으면 s² 의 이차방정식 — 두 양수 근 가운데 점 P 가 **내부에 있는** 근만 남는다(총괄 ⑸ «두 값이 다 되는 문항은
 * 두지 않는다»: 버리는 근에서는 늘 x 나 y 가 0 과 s 사이에 들지 않는다).
 * 흔한 오해(test 가 모든 문항에서 다른 답임을 본다): 내부에 있는지 보지 않고 다른 근을 고름.
 * 검산은 인쇄된 세 거리로 s² 의 두 근을 수로 구해, 근마다 점 P 를 세워 내부인지 본다(저작의 좌표를 쓰지 않는다).
 */
import { int, n, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, spread } from "../../common1/grid";
import { gcd, P, rootText, seg, steady } from "./kit";

/** 한 변 s, 점 P(x, y) — A(0, 0), B(s, 0), C(s, s), D(0, s) */
type A = [s: number, x: number, y: number];

/** «3» · «2\sqrt{5}» · «\sqrt{7}» 의 제곱 */
function squareOf(text: string): number {
  const m = /^(\d*)\\sqrt\{(\d+)\}$/.exec(text.replace(/\s+/g, ""));
  if (!m) return int(text) ** 2;
  const c = m[1] ? Number(m[1]) : 1;
  return c * c * Number(m[2]);
}

/** PA², PB², PC² 와 s² 의 이차방정식 t² − (a + c)t + K = 0 의 두 근 */
function parts(s: number, x: number, y: number) {
  const a = x * x + y * y;
  const b = (x - s) ** 2 + y * y;
  const c = (x - s) ** 2 + (y - s) ** 2;
  const K = ((a - b) ** 2 + (b - c) ** 2) / 2;
  const S = s * s;
  const other = a + c - S;
  // 다른 근 t 에서 x = (t + a − b) / (2√t), y = (t + b − c) / (2√t) — 0 < x < √t ⇔ 0 < t + a − b < 2t
  const xIn = other + a - b > 0 && a - b < other;
  const yIn = other + b - c > 0 && b - c < other;
  return { a, b, c, K, S, other, xIn, yIn };
}

/** 인쇄된 세 거리로 s² 의 두 근을 구하고 근마다 점 P 가 내부인지 본다(저작 식과 따로) */
function solve(slots: readonly string[]) {
  const [a, b, c] = slots.map(squareOf);
  const K = ((a! - b!) ** 2 + (b! - c!) ** 2) / 2;
  const D = (a! + c!) ** 2 - 4 * K;
  need(D > 0, "s² 의 근이 둘이 아닙니다.");
  const roots = [-1, 1]
    .map((r) => (a! + c! + r * Math.sqrt(D)) / 2)
    .filter((t) => t > 0);
  const inside = roots.filter((t) => {
    const s = Math.sqrt(t);
    const x = (t + a! - b!) / (2 * s);
    const y = (t + b! - c!) / (2 * s);
    return x > 1e-9 && x < s - 1e-9 && y > 1e-9 && y < s - 1e-9;
  });
  need(inside.length === 1, "점 P 가 내부인 한 변이 하나가 아닙니다.");
  const S = Math.round(inside[0]!);
  need(Math.abs(inside[0]! - S) < 1e-9, "s² 이 정수가 아닙니다.");
  const other = Math.round(roots.find((t) => t !== inside[0]) ?? NaN);
  return { S, other };
}

export const squarePoint = spec<A>({
  key: "square-inner-point-side",
  format: "단답형",
  difficulty: "심화하",
  title: "정사각형의 내부의 점까지의 세 거리로 한 변의 길이",
  ability: "reasoning",
  plan: "한 변을 $s$로 두고 점 P 를 $(x, y)$로 잡아 세 거리의 식에서 $x$, $y$ 를 $s$ 로 나타내고, $s^{2}$의 이차방정식의 두 근 가운데 점 P 가 내부에 있는 것을 고른다.",
  why: "이차방정식의 두 양수 근이 모두 «한 변»처럼 보이지만, 한 근에서는 점 P 가 정사각형의 밖에 놓인다 — 내부라는 조건으로 하나를 고른다.",
  concepts: [1, 2],
  pre: ["h2-01-01-c1", "h1-02-06-c1"],
  bundle: "S",
  prompt: `정사각형 $${P("ABCD")}$의 내부의 한 점 $${P("P")}$에 대하여 $${seg("PA")}=@$, $${seg("PB")}=@$, $${seg("PC")}=@$일 때, 정사각형 $${P("ABCD")}$의 한 변의 길이를 구하시오.`,
  args: [],
  more: {
    domain:
      "한 변 s 는 3 ~ 9 의 자연수, 점 P 는 내부의 격자점 — 세 거리의 제곱은 80 이하이고 s² 의 다른 근도 양수",
    when: "다른 근(내부를 보지 않음)이 양수이고 정답과 다르다. 답이 발문에 보이지 않는다. 칸을 하나 바꾸면 답이 바뀐다.",
    branch: "버리는 근에서 x 가 범위 밖 / y 만 범위 밖",
    load: "세 거리의 제곱 80 이하",
    each: () =>
      spread(
        grid(
          [3, 4, 5, 6, 7, 8, 9],
          [1, 2, 3, 4, 5, 6, 7, 8],
          [1, 2, 3, 4, 5, 6, 7, 8],
        ).filter(([s, x, y]) => x < s && y < s) as A[],
        "h2-0109-square-point",
      ),
    test: (s, x, y) => {
      const t = parts(s, x, y);
      if ([t.a, t.b, t.c].some((v) => v > 80)) return "거리가 큼";
      if (!(t.other > 0) || t.other === t.S) return "다른 근이 양수가 아님";
      if (t.xIn && t.yIn) return "두 근이 다 됨";
      const slots = [t.a, t.b, t.c].map((v) => rootText(v));
      if (echoes(`$${s}$`, slots.join(" "))) return "답이 발문에 보임";
      let r: ReturnType<typeof solve>;
      try {
        r = solve(slots);
      } catch {
        return "검산이 던짐";
      }
      if (r.S !== t.S) return "검산과 다름";
      if (steady(slots, (v) => String(solve(v).S)))
        return "바꾸어도 답이 같은 칸";
      return false;
    },
    audit: (s, x, y) => {
      const t = parts(s, x, y);
      return (
        (t.other === t.S || (t.xIn && t.yIn)) && "흔한 오해의 답이 정답과 같음"
      );
    },
    twin: (...a) => a.join("|"),
    // 정사각형의 여덟 대칭(점 P 의 자리)과 닮음을 지운다
    same: (s, x, y) => {
      const g = gcd(gcd(s, x), y);
      const pts = [
        [x, y],
        [s - x, y],
        [x, s - y],
        [s - x, s - y],
        [y, x],
        [s - y, x],
        [y, s - x],
        [s - y, s - x],
      ].map(([u, v]) => `${s / g}|${u! / g}|${v! / g}`);
      // 대각선 위의 점은 지름길(PA=PC 이면 대각선 BD 위 · x=y 이면 PA+PC 가 대각선)로 풀린다 — 대각선마다 하나, 여섯 가운데 둘까지(총괄)
      const diag = [
        ...(x === y ? ["h2f9:sqpd:ac"] : []),
        ...(x + y === s ? ["h2f9:sqpd:bd"] : []),
      ];
      return [`h2f9:sqp:${pts.sort()[0]}`, ...diag];
    },
    // 묶음의 바탕(점의 좌표로 거리의 식을 세움)은 하고 내부를 보지 않아 다른 근을 고른 값
    drop: (s, x, y) => `$${rootText(parts(s, x, y).other)}$`,
    count: 6,
  },
  make(s, x, y) {
    const t = parts(s, x, y);
    const [ab, bc] = [t.a - t.b, t.b - t.c];
    const sg = (v: number) => (v === 0 ? "" : v < 0 ? `${v}` : `+${v}`);
    const ox = t.other + ab;
    const oy = t.other + bc;
    const why = !t.xIn
      ? ox <= 0
        ? `$s^{2}${sg(ab)}=${ox}\\le 0$이므로 $x\\le 0$`
        : `$s^{2}${sg(ab)}=${ox}\\ge 2s^{2}=${2 * t.other}$이므로 $x\\ge s$`
      : oy <= 0
        ? `$s^{2}${sg(bc)}=${oy}\\le 0$이므로 $y\\le 0$`
        : `$s^{2}${sg(bc)}=${oy}\\ge 2s^{2}=${2 * t.other}$이므로 $y\\ge s$`;
    return {
      branch: !t.xIn
        ? "버리는 근에서 x 가 범위 밖"
        : "버리는 근에서 y 만 범위 밖",
      slots: [rootText(t.a), rootText(t.b), rootText(t.c)],
      answer: `$${s}$`,
      steps: [
        `점 $${P("A")}$를 원점, 직선 $\\overleftrightarrow{${P("AB")}}$를 $x$축으로 잡고 한 변을 $s$로 두어 $${P("B")}(s, 0)$, $${P("C")}(s, s)$, $${P("P")}(x, y)$로 놓는다. 점 $${P("P")}$는 내부에 있으므로 $0<x<s$, $0<y<s$이다.`,
        `$x^{2}+y^{2}=${t.a}$, $(x-s)^{2}+y^{2}=${t.b}$, $(x-s)^{2}+(y-s)^{2}=${t.c}$에서 앞의 두 식을 빼면 $2sx=s^{2}${sg(ab)}$, 뒤의 두 식을 빼면 $2sy=s^{2}${sg(bc)}$이다.`,
        `이것을 $4s^{2}(x^{2}+y^{2})=${4 * t.a}s^{2}$에 넣으면 $(s^{2}${sg(ab)})^{2}+(s^{2}${sg(bc)})^{2}=${4 * t.a}s^{2}$, 곧 $s^{4}-${t.a + t.c}s^{2}+${t.K}=0$이므로 $s^{2}=${t.S}$ 또는 $s^{2}=${t.other}$이다.`,
        `$s^{2}=${t.other}$이면 ${why}이 되어 점 $${P("P")}$가 한 변의 길이가 $s$인 정사각형의 내부에 있지 않다.`,
        `따라서 $s^{2}=${t.S}$이고 한 변의 길이는 $${s}$이다.`,
      ],
    };
  },
  check(slots) {
    // 인쇄된 세 거리로 s² 의 두 근을 구하고, 근마다 점 P 를 세워 내부인지 본다.
    const r = solve(slots.map(String));
    return res(`$${rootText(r.S)}$`, [n(r.S)], [n(r.other)]);
  },
});
