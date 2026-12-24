/**
 * 심화하 · 단답형(통합 — HC10212 이차함수) — 이차식 조각과 일차식 조각으로 된 함수가 실수 전체에서 실수 전체로의
 * 일대일대응이 되는 a.
 * 결정적인 판단:
 *  ① 이차식 조각은 축이 그 범위 밖에 있어 그 범위에서 증가(또는 감소)하고, 함숫값은 f(k) 이상의 모든 실수이다.
 *  ② 일차식 조각도 같은 쪽으로 움직여야 한다 — 거꾸로 움직이면 큰 함숫값이 이차식 조각과 겹친다. 기울기의 부호가 정해진다.
 *  ③ 두 조각의 함숫값이 빈틈없이 이어지려면 이음매에서 값이 같다 — a 의 이차방정식, 두 근.
 *  ④ 두 근을 차례로 ② 에 대어 하나를 버린다.
 * 흔한 오류: 두 근을 모두 답한다 · 일차식 조각의 방향을 거꾸로 잡아 버릴 근을 남긴다.
 * quadSelf · quadCoef 와 판단이 다르다 — 축은 a 와 상관없이 정해져 있고, 갈래를 가르는 것은 일차식 조각의 방향이다.
 */
import { E, eq, int, n, need, put, res } from "../../check";
import { spec } from "../../spec";
import { steady } from "./kit";

const FUNC = "h2-03-01-c1";
const QUAD = "h1-02-12-c1";

/**
 * side 1: 이차식 조각이 x≥k(축 h=k−g), side −1: x≤k(축 h=k+g). 일차식 조각의 기울기는 σa+s, 이음매의 두 근 r1<r2
 * (r1+r2=σk). 이차식의 상수항 c, 일차식의 상수항 d 는 근에서 정한다.
 */
type A = [
  side: number,
  k: number,
  g: number,
  sigma: number,
  s: number,
  r1: number,
  c: number,
];
function parts(
  side: number,
  k: number,
  g: number,
  sigma: number,
  s: number,
  r1: number,
  c: number,
) {
  const h = k - side * g;
  const r2 = sigma * k - r1;
  // a² − σk·a + (k² − 2hk + c − sk − d) = 0 의 두 근이 r1, r2 → 상수항 = r1·r2
  const d = k * k - 2 * h * k + c - s * k - r1 * r2;
  const roots = [r1, r2].sort((x, y) => x - y) as [number, number];
  // 일차식 조각의 기울기가 이차식 조각과 같은 쪽(side 1 이면 양, −1 이면 음)인 근
  const good = roots.filter((r) => side * (sigma * r + s) > 0);
  return { h, r2, d, roots, good };
}
/** 일차식 조각의 기울기 σa+s 의 글: (a+2), (3-a), a, -a */
function slopeText(sigma: number, s: number) {
  if (!s) return sigma > 0 ? "a" : "-a";
  return sigma > 0 ? `(a${s > 0 ? "+" : "-"}${Math.abs(s)})` : `(${s}-a)`;
}
const constText = (v: number) => (v ? (v > 0 ? `+${v}` : `${v}`) : "");
function texts(
  side: number,
  k: number,
  g: number,
  sigma: number,
  s: number,
  r1: number,
  c: number,
) {
  const v = parts(side, k, g, sigma, s, r1, c);
  const hx = v.h ? `${v.h > 0 ? "-" : "+"}${Math.abs(2 * v.h)}x` : "";
  return {
    quad: `x^2${hx}+a^2${constText(c)}`,
    lin: `${slopeText(sigma, s)}x${constText(v.d)}`,
    rel: side > 0 ? [`\\ge ${k}`, `<${k}`] : [`\\le ${k}`, `>${k}`],
  };
}
/** 식 e 에 x, a 를 넣은 정수 */
const at = (e: ReturnType<typeof E>, x: number, a: number) =>
  int(put(put(e, "x", x), "a", a));
/** x · a 의 차수가 둘 이하인 식의 계수 c[i][j](x^i a^j) — 3×3 점에서 구한다. */
function grid(text: string) {
  const e = E(text);
  const fit = (y0: number, y1: number, y2: number) => [
    y0,
    (4 * y1 - y2 - 3 * y0) / 2,
    (y2 - 2 * y1 + y0) / 2,
  ];
  const byA = [0, 1, 2].map((a) => fit(at(e, 0, a), at(e, 1, a), at(e, 2, a)));
  return [0, 1, 2].map((i) => fit(byA[0]![i]!, byA[1]![i]!, byA[2]![i]!));
}
const value = (c: number[][], x: number, a: number) =>
  c.reduce(
    (t, row, i) => t + row.reduce((u, v, j) => u + v * x ** i * a ** j, 0),
    0,
  );
/**
 * 인쇄된 칸으로 다시 푼다: 정수 a(−30 ~ 30) 가운데 ① 이차식 조각이 그 범위에서 단조 ② 일차식 조각이 같은 쪽 ③ 이음매의
 * 값이 같은 것. 이차식 조각의 범위는 첫째 관계 기호로 읽는다.
 */
function solve(slots: readonly string[]) {
  const [quad, d1, lin, d2] = slots.map((v) => v.trim());
  const read = (d: string) => /^(\\ge|\\le|<|>)\s*(-?\d+)$/.exec(d);
  const [m1, m2] = [read(d1!), read(d2!)];
  need(!!m1 && !!m2, "범위를 읽지 못했다");
  need(m1![2] === m2![2], "두 범위의 경계가 다르다");
  const k = Number(m1![2]);
  const side = m1![1] === "\\ge" ? 1 : m1![1] === "\\le" ? -1 : 0;
  need(side !== 0 && (side > 0 ? "<" : ">") === m2![1], "범위가 맞지 않는다");
  const [Q, L] = [grid(quad!), grid(lin!)];
  const out: number[] = [];
  for (let a = -30; a <= 30; a++) {
    // x 의 계수와 x² 의 계수(a 에 따라)
    const b = Q[1]!.reduce((t, v, j) => t + v * a ** j, 0);
    const two = Q[2]!.reduce((t, v, j) => t + v * a ** j, 0);
    if (!(two > 0)) continue;
    const axis = -b / (2 * two);
    if (side > 0 ? axis > k : axis < k) continue;
    const slope = value(L, 1, a) - value(L, 0, a);
    if (!(side * slope > 0)) continue;
    if (Math.abs(value(Q, k, a) - value(L, k, a)) > 1e-9) continue;
    out.push(a);
  }
  need(out.length === 1, `맞는 a 가 ${out.length}개`);
  return out[0]!;
}

export const pieceQuad = spec<A>({
  key: "piecewise-quadratic-linear-bijection-value",
  format: "단답형",
  difficulty: "심화하",
  title: "이차식 · 일차식 조각으로 된 함수가 일대일대응이 되는 a",
  ability: "reasoning",
  plan: "이차식 조각이 제 범위에서 한쪽으로만 움직이는 것을 보고, 일차식 조각도 같은 쪽으로 움직여야 함과 이음매에서 값이 같아야 함을 세운다. 이음매의 식에서 나온 두 값을 일차식 조각의 방향에 대어 하나를 버린다.",
  why: "실수 전체로의 일대일대응이면 두 조각의 함숫값이 겹치지도 비지도 않아야 한다. 이차식 조각의 함숫값은 이음매의 값 이상의 모든 실수이므로, 일차식 조각은 그보다 작은 모든 실수를 가져야 하고 그래서 방향과 이음매가 정해진다.",
  concepts: [2],
  pre: [FUNC, QUAD],
  bundle: "이차함수의 일대일대응",
  prompt:
    "실수 전체의 집합에서 실수 전체의 집합으로의 함수 $f(x)=\\begin{cases} @ & (x@) \\\\ @ & (x@) \\end{cases}$가 일대일대응이 되도록 하는 상수 $a$의 값을 구하시오.",
  args: [],
  more: {
    domain:
      "경계 k −2 ~ 3, 축과 경계의 거리 0 ~ 2, 일차식 조각의 기울기 a+s 또는 s−a(s −3 ~ 3), 이음매의 작은 근 −5 ~ 5",
    when: "이음매의 두 근 가운데 하나만 일차식 조각의 방향에 맞고, 어느 근에서도 기울기가 0 이 아니다. 답이 발문의 수와 같지 않고 0 이 아니며, 발문의 수 하나를 바꾸면 답이 바뀐다.",
    branch: "이차식 조각이 오른쪽(증가) / 왼쪽(감소)",
    load: "상수항의 절댓값 12 이하",
    each: () => {
      // 경계마다 따로 모아 번갈아 낸다 — 앞쪽 경계 하나로 몰리지 않게
      const lists = [1, -1, 2, -2, 3, 0].map((k) => {
        const out: A[] = [];
        for (const side of [1, -1])
          for (const g of [1, 0, 2])
            for (const [sigma, s] of [
              [1, 2],
              [-1, 1],
              [1, -1],
              [-1, 3],
              [1, 3],
              [1, -2],
              [-1, 2],
              [1, 0],
            ] as const)
              for (const r1 of [-3, 2, -4, 1, -2, 3, -5, 4, -1, 5])
                for (const c of [-3, 2, -5, 1, 4, -2])
                  if (r1 < sigma * k - r1)
                    out.push([side, k, g, sigma, s, r1, c]);
        return out;
      });
      const longest = Math.max(...lists.map((l) => l.length));
      return Array.from({ length: longest }, (_, i) =>
        lists.flatMap((l) => (l[i] ? [l[i]!] : [])),
      ).flat();
    },
    test: (...args) => {
      const v = parts(...args);
      const [side, k, , sigma, s] = args;
      const ans = v.good[0];
      const t = texts(...args);
      const shown = [k, args[6], v.d, s, 2 * v.h].map(Math.abs);
      return (
        (v.good.length !== 1 && "방향에 맞는 근이 하나가 아님") ||
        (v.roots.some((r) => sigma * r + s === 0) && "기울기가 0 인 근") ||
        (Math.abs(v.d) > 12 && "상수가 큼") ||
        (!ans && "답이 0") ||
        (v.roots.includes(0) && "근이 0") ||
        (shown.includes(Math.abs(ans!)) && "답이 발문에 보임") ||
        (side < 0 && k > 2 && "왼쪽 조각의 경계가 큼") ||
        (steady([t.quad, t.rel[0]!, t.lin, t.rel[1]!], (x) => `${solve(x)}`) &&
          "수 하나를 바꾸어도 답이 같음")
      );
    },
    twin: (...a) => a.join("|"),
    // x → −x(조각의 좌우) · a 의 평행이동 · 조각의 자리 바꿈으로 같은 문항: 축과 경계의 거리, 두 근의 차, 남는 근이
    // 큰 근인가를 조각의 방향과 맞추어 견준다.
    same: (...args) => {
      const v = parts(...args);
      const [side, , g] = args;
      const larger = v.good[0] === v.roots[1];
      return [
        `h2f2:piece-quad:${g}|${v.roots[1] - v.roots[0]}|${larger === side > 0}`,
      ];
    },
    count: 10,
    // 이 유형이 묶음에 더하는 판단 — 일차식 조각의 방향 — 을 빼면 두 근을 모두 남긴다.
    drop: (...args) => parts(...args).roots.join(", "),
    audit: (...args) => {
      const v = parts(...args);
      const t = texts(...args);
      const got = solve([t.quad, t.rel[0]!, t.lin, t.rel[1]!]);
      if (got !== v.good[0]) return "다시 푼 답이 다름";
      // 버리는 근에서는 일차식 조각이 거꾸로 움직여 이차식 조각과 함숫값이 겹친다.
      const bad = v.roots.find((r) => r !== got)!;
      const [side, , , sigma, s] = args;
      if (!(side * (sigma * bad + s) < 0))
        return "버리는 근의 기울기가 거꾸로가 아님";
      return false;
    },
  },
  make(...args) {
    const [side, k, , sigma, s, , c] = args;
    const v = parts(...args);
    const t = texts(...args);
    const ans = v.good[0]!;
    const bad = v.roots.find((r) => r !== ans)!;
    const right = side > 0;
    const slope = (r: number) => sigma * r + s;
    const lhs = `${k * k - 2 * v.h * k}+a^2${constText(c)}`.replace(/^0\+/, "");
    const linK = `${slopeText(sigma, s)}\\times ${k < 0 ? `(${k})` : k}${constText(v.d)}`;
    const eqText = `a^2${sigma * k ? `${sigma * k > 0 ? "-" : "+"}${Math.abs(sigma * k) === 1 ? "" : Math.abs(sigma * k)}a` : ""}${constText(v.roots[0] * v.roots[1])}`;
    const factor = (r: number) =>
      r ? `(a${r > 0 ? "-" : "+"}${Math.abs(r)})` : "a";
    return {
      branch: right ? "이차식 조각이 오른쪽(증가)" : "이차식 조각이 왼쪽(감소)",
      slots: [t.quad, t.rel[0]!, t.lin, t.rel[1]!],
      answer: `$${ans}$`,
      steps: [
        `$y=${t.quad}$의 그래프는 축이 직선 $x=${v.h}$인 아래로 볼록한 포물선이고 ${v.h === k ? "축이 경계와 같으므로" : `$${v.h}${right ? "<" : ">"} ${k}$이므로`}, $x${t.rel[0]}$에서 $f$는 ${right ? "증가" : "감소"}하고 그 함숫값은 $f(${k})$ 이상의 모든 실수이다.`,
        `$x${t.rel[1]}$에서 $f(x)=${t.lin}$이 ${right ? "감소" : "증가"}하면 ${right ? "$x$의 값이 작아질 때" : "$x$의 값이 커질 때"} 함숫값이 한없이 커져 이차식 조각의 함숫값과 겹치고, 상수이면 일대일함수가 아니다. 따라서 일차식 조각도 ${right ? "증가" : "감소"}해야 하므로 기울기 $${slopeText(sigma, s).replace(/^\((.*)\)$/, "$1")}${right ? ">" : "<"}0$이다.`,
        `이때 일차식 조각의 함숫값은 $${t.lin.replace(/x/, `\\times ${k < 0 ? `(${k})` : k}`)}$보다 작은 모든 실수이므로, 치역이 실수 전체이고 함숫값이 겹치지 않으려면 $x=${k}$에서 두 식의 값이 같아야 한다.`,
        `$${lhs}=${linK}$에서 $${eqText}=0$, $${factor(v.roots[0])}${factor(v.roots[1])}=0$이므로 $a=${v.roots[0]}$ 또는 $a=${v.roots[1]}$이다.`,
        `$a=${bad}$이면 기울기가 $${slope(bad)}$이므로 버리고, $a=${ans}$이면 기울기가 $${slope(ans)}$이므로 맞다. 따라서 $a=${ans}$이다.`,
      ],
    };
  },
  check(slots) {
    // 인쇄된 두 조각과 경계를 읽어, 정수 a 마다 단조 · 방향 · 이음매를 확인한다.
    const a = solve(slots.map(String));
    return res(n(a), [eq("a", a)]);
  },
});
