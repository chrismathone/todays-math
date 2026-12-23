/**
 * HC10403 행렬의 곱셈 — 심화상.
 *
 * 문자가 든 행렬의 거듭제곱을 한 번씩 곱해 구하고, 그 성분으로 세운 삼차방정식, 삼차부등식, 판별식, 제한된 범위의
 * 최솟값을 함께 따진다. 표를 행렬의 곱으로 계산하는 실생활 문항도 둘 둔다. 곱셈의 교환법칙, 단위행렬, 영행렬이 되는
 * 곱, 되풀이되는 거듭제곱, 결합법칙과 분배법칙은 다음 차시의 것이라 쓰지 않는다.
 */
import { E, eq, minus, need, put, res, type Sum } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { mMul, readM, readTable, type SM } from "./check";
import {
  boxed,
  frT,
  linT,
  mat,
  row,
  sgn,
  table,
  wrap,
  wrongs,
  type M,
} from "./kit";
import { exact, num } from "./m02a";
import { co } from "./m03a";
import {
  CUBIC,
  DISCRIMINANT,
  FACTOR,
  INEQUALITY,
  LINEAR,
  QUAD_INEQUALITY,
  RANGE_EXTREME,
  TABLE,
} from "./names";

const tableM = (text: string): SM => readTable(text).rows.map((r) => r.cells);
/** 내림차순 계수의 다항식 글. `a^3-6a+5` */
export const polyT = (cs: readonly number[], x = "a") => {
  const deg = cs.length - 1;
  const parts = cs
    .map((c, i) => {
      const p = deg - i;
      if (!c) return "";
      const k = Math.abs(c);
      const body =
        p === 0 ? `${k}` : `${k === 1 ? "" : k}${x}${p > 1 ? `^${p}` : ""}`;
      return `${c < 0 ? "-" : "+"}${body}`;
    })
    .join("");
  return parts.replace(/^\+/, "") || "0";
};
/** 한 문자의 식에 수를 넣은 값 */
const at = (s: Sum, v: number, x = "a") => num(put(s, x, exact(v)));
/** 삼차 이하의 다항식을 정수 네 곳의 값으로 다시 세운 함수. 촘촘히 훑을 때 빠르게 쓴다. */
const cubicOf = (f: (v: number) => number) => {
  const [y0, y1, y2, y3] = [0, 1, 2, 3].map(f);
  const [d1, d2, d3] = [y1 - y0, y2 - 2 * y1 + y0, y3 - 3 * y2 + 3 * y1 - y0];
  return (v: number) =>
    y0 + d1 * v + (d2 * v * (v - 1)) / 2 + (d3 * v * (v - 1) * (v - 2)) / 6;
};
/** 실근의 개수. 촘촘한 점에서 0이 되거나 부호가 바뀌는 곳을 센다. */
const realRoots = (f: (v: number) => number) => {
  let c = 0;
  for (let k = -6000; k < 6000; k++) {
    const [u, w] = [f(k / 50), f((k + 1) / 50)];
    if (Math.abs(u) < 1e-9 || u * w < 0) c++;
  }
  return c;
};
/** `\times p`. p가 1이면 쓰지 않는다. */
const times = (p: number) => (p === 1 ? "" : `\\times ${wrap(p)}`);

export const m03c: readonly HighSpec[] = [
  spec({
    key: "cubic-power-claims",
    format: "객관식",
    difficulty: "심화상",
    title: "문자가 든 행렬의 거듭제곱에 대한 세 진술",
    ability: "reasoning",
    plan: "A^2, A^3을 a의 식으로 구한 뒤, ㄱ은 값을 넣고, ㄴ은 두 성분의 차를 이차식으로 보아 판별식으로, ㄷ은 삼차방정식을 인수분해해 남은 이차식의 실근까지 따진다.",
    why: "세 진술이 각각 다른 판단을 요구하고, ㄷ은 인수정리로 근 하나를 찾은 뒤 남은 이차식의 판별식까지 보아야 한다.",
    concepts: [1, 3],
    pre: [FACTOR, CUBIC, DISCRIMINANT],
    idle: {
      slots: [2],
      why: "옳지 않은 ㄱ에 적힌 값은 다른 틀린 값으로 바꾸어도 옳지 않으므로 답이 그대로이다.",
    },
    prompt: `행렬 $A=\\begin{pmatrix}a&1\\\\@&0\\end{pmatrix}$에 대하여 <보기>에서 옳은 것만을 있는 대로 고른 것은? (단, $a$는 실수이다.)\n\n<보기>\nㄱ. $a=@$일 때, 행렬 $A^3$의 $(1, 2)$ 성분은 $@$이다.\nㄴ. 모든 실수 $a$에 대하여 행렬 $A^2$의 $(1, 1)$ 성분은 행렬 $A^3$의 $(2, 2)$ 성분보다 크다.\nㄷ. 행렬 $A^3$의 $(1, 1)$ 성분이 $@$인 실수 $a$는 하나뿐이다.`,
    args: [
      [-3, 2, true, -5, 1],
      [5, -1, false, 11, 2],
      [-1, 3, true, 4, 3],
      [2, -2, false, 16, 4],
      [3, 1, true, -7, 5],
    ] as [c: number, a1: number, t1: boolean, k: number, slot: number][],
    make(c: number, a1: number, t1: boolean, k: number, slot: number) {
      const val = a1 * a1 + c;
      const slip = a1 ** 3 + 2 * c * a1;
      need(val !== slip, "ㄱ의 흔한 오류가 참을 냅니다.");
      const said = t1 ? val : slip;
      const D2 = c * c - 4 * c;
      const t2 = D2 < 0;
      const slip2 = c * c + 4 * c;
      need(!t2 || slip2 >= 0, "ㄴ의 흔한 오류가 참을 냅니다.");
      need(t2 || slip2 < 0 || c > 0, "ㄴ의 흔한 오류를 세울 수 없습니다.");
      const roots: number[] = [];
      for (let r = -12; r <= 12; r++)
        if (r ** 3 + 2 * c * r === k) roots.push(r);
      need(roots.length === 1, "ㄷ의 정수 근이 하나가 아닙니다.");
      const [r] = roots;
      const q = [1, r, r * r + 2 * c];
      const D3 = r * r - 4 * (r * r + 2 * c);
      need(D3 !== 0, "ㄷ의 이차식이 중근을 갖습니다.");
      const t3 = D3 < 0;
      const cubic = polyT([1, 0, 2 * c, -k]);
      const diff = polyT([1, -c, c]);
      const claims: [string, boolean, string, string][] = [
        [
          "",
          t1,
          `$a=${a1}$이면 $A^3$의 $(1, 2)$ 성분은 $${wrap(a1)}^2${sgn(c)}=${val}$이다.`,
          `ㄱ에서 $A^3=A^2A$의 $(1, 2)$ 성분을 $A^2$의 제$1$행과 $A$의 제$1$열로 계산하여 $${slip}$을 얻고 ${t1 ? "옳지 않다고" : "옳다고"} 판단했다.`,
        ],
        [
          "",
          t2,
          `두 성분의 차는 $${diff}$이고 이 이차식의 판별식은 $${wrap(-c)}^2-4\\times ${wrap(c)}=${D2}${t2 ? "<0" : ">0"}$이므로 ${t2 ? "모든 실수 $a$에 대하여 양수이다" : "양수가 아닌 값을 갖는 $a$가 있다"}.`,
          t2
            ? `ㄴ에서 판별식을 $${wrap(-c)}^2+4\\times ${wrap(c)}=${slip2}$로 계산하여 옳지 않다고 판단했다.`
            : slip2 < 0
              ? `ㄴ에서 판별식을 $${wrap(-c)}^2+4\\times ${wrap(c)}=${slip2}$로 계산하여 옳다고 판단했다.`
              : `ㄴ에서 $a=0$일 때 두 성분 $${c}$, $0$만 비교하여 옳다고 판단했다.`,
        ],
        [
          "",
          t3,
          `$a=${r}$을 넣으면 성립하므로 $(a${sgn(-r)})(${polyT(q)})=0$이고, $${polyT(q)}=0$의 판별식은 $${D3}${t3 ? "<0" : ">0"}$이므로 ${t3 ? `실근은 $a=${r}$뿐이다` : `$a=${r}$이 아닌 실근이 둘 더 있다`}.`,
          t3
            ? `ㄷ에서 $a=${r}$을 찾은 뒤 남은 이차식도 실근을 가진다고 보아 옳지 않다고 판단했다.`
            : `ㄷ에서 $a=${r}$ 하나를 찾고 남은 이차식의 근을 따지지 않아 옳다고 판단했다.`,
        ],
      ];
      const { answer, wrong } = boxed(claims, slot);
      return {
        branch: t2 ? "ㄴ이 옳음" : "ㄴ이 옳지 않음",
        slots: [c, a1, said, k],
        answer,
        steps: [
          `$A^2=AA=\\begin{pmatrix}${polyT([1, 0, c])}&a\\\\${co(c)}a&${c}\\end{pmatrix}$이고, $A^3=A^2A=\\begin{pmatrix}${polyT([1, 0, 2 * c, 0])}&${polyT([1, 0, c])}\\\\${polyT([c, 0, c * c])}&${co(c)}a\\end{pmatrix}$이다.`,
          `ㄱ. ${claims[0][2]} 그러므로 ㄱ은 ${t1 ? "옳다" : "옳지 않다"}.`,
          `ㄴ. $A^2$의 $(1, 1)$ 성분은 $${polyT([1, 0, c])}$, $A^3$의 $(2, 2)$ 성분은 $${co(c)}a$이다. ${claims[1][2]} 그러므로 ㄴ은 ${t2 ? "옳다" : "옳지 않다"}.`,
          `ㄷ. $A^3$의 $(1, 1)$ 성분이 $${k}$이면 $${cubic}=0$이다. ${claims[2][2]} 그러므로 ㄷ은 ${t3 ? "옳다" : "옳지 않다"}.`,
          `옳은 것은 ${answer}이다.`,
        ],
        wrong,
      };
    },
    check([c, a1, said, k]) {
      const A: SM = [
        [E("a"), exact(1)],
        [E(c), exact(0)],
      ];
      const A2 = mMul(A, A);
      const A3 = mMul(A2, A);
      const val = at(A3[0][1], num(E(a1)));
      const g = val === num(E(said));
      // 두 성분의 차는 최고차항의 계수가 1인 이차식이므로 세 점의 값으로 판별식을 구한다.
      const diff = (v: number) => at(A2[0][0], v) - at(A3[1][1], v);
      const lin = (diff(1) - diff(-1)) / 2;
      const D2 = lin * lin - 4 * diff(0);
      const f = cubicOf((v) => at(A3[0][0], v) - num(E(k)));
      const d = realRoots(f) === 1;
      // 인수정리로 찾은 정수 근은 해설에 있어야 한다.
      const ints: number[] = [];
      for (let v = -60; v <= 60; v++) if (f(v) === 0) ints.push(v);
      return res(
        ["ㄱ", "ㄴ", "ㄷ"].filter((_u, i) => [g, D2 < 0, d][i]).join(", "),
        [val, D2, minus(A3[0][0], E(k)), ...ints],
      );
    },
  }),
  spec({
    key: "cubic-inequality-integers",
    format: "객관식",
    difficulty: "심화상",
    title: "세제곱의 성분으로 세운 부등식을 만족시키는 정수",
    ability: "reasoning",
    plan: "A^2, A^3의 성분을 a의 식으로 나타내 삼차부등식과 이차부등식을 세우고, 삼차식을 인수분해해 부호를 따진 뒤 두 조건을 함께 만족시키는 정수를 찾는다.",
    why: "삼차부등식은 a의 부호에 따라 나누어 풀어야 하고, 이차부등식의 범위와 겹치는 정수를 빠짐없이 골라야 한다.",
    concepts: [1, 3],
    pre: [FACTOR, INEQUALITY, QUAD_INEQUALITY],
    prompt: [
      `행렬 $A=\\begin{pmatrix}@&a\\\\a&@\\end{pmatrix}$에 대하여 행렬 $A^3$의 $(1, 2)$ 성분이 행렬 $A^2$의 $(1, 2)$ 성분의 $@$배보다 작고, 행렬 $A^3$의 $(1, 1)$ 성분이 $@$ 이하가 되도록 하는 모든 정수 $a$의 값의 합은?`,
      `행렬 $A=\\begin{pmatrix}@&a\\\\a&@\\end{pmatrix}$에 대하여 행렬 $A^3$의 $(1, 2)$ 성분이 행렬 $A^2$의 $(1, 2)$ 성분의 $@$배보다 작고, 행렬 $A^3$의 $(1, 1)$ 성분이 $@$ 이하가 되도록 하는 정수 $a$의 개수는?`,
    ],
    args: [
      [0, 1, 6, 5, 0],
      [0, 2, 7, 6, 1],
      [0, 2, 19, 10, 2],
      [1, 1, 14, 11, 3],
      [1, 4, 8, 12, 4],
    ] as [form: number, p: number, k: number, R: number, under: number][],
    make(form: number, p: number, k: number, R: number, under: number) {
      const m2 = 2 * k * p - 3 * p * p;
      const m = Math.sqrt(m2);
      need(Number.isInteger(m) && m >= 2 && R > m, "경계가 정수가 아닙니다.");
      const N = p ** 3 + 3 * p * R * R;
      const c1 = (a: number) => a ** 3 + 3 * p * p * a < 2 * k * p * a;
      const c2 = (a: number) => p ** 3 + 3 * p * a * a <= N;
      const pick = (f: (a: number) => boolean) => {
        const out: number[] = [];
        for (let a = -60; a <= 60; a++) if (f(a)) out.push(a);
        return out;
      };
      const of = (list: number[]) =>
        form ? list.length : list.reduce((s, a) => s + a, 0);
      const good = pick((a) => c1(a) && c2(a));
      const v = of(good);
      const noNeg = of(pick((a) => c1(a) && c2(a) && a > 0));
      const noPos = of(pick((a) => c1(a) && c2(a) && a < 0));
      const strict = of(pick((a) => c1(a) && p ** 3 + 3 * p * a * a < N));
      const divided = of(pick((a) => a * a < m2 && c2(a)));
      const list: [number, string][] = [
        [
          noNeg,
          `$a<-${m}$인 경우를 빠뜨리고 $0<a<${m}$인 정수만 ${form ? "세었다" : "더했다"}.`,
        ],
        [noPos, `$0<a<${m}$인 경우를 빠뜨렸다.`],
        [strict, `$A^3$의 $(1, 1)$ 성분이 $${N}$과 같은 경우를 빼었다.`],
        [
          divided,
          `양변을 $a$로 나누면서 $a$의 부호를 따지지 않아 $a^2<${m2}$으로 풀었다.`,
        ],
        form
          ? [
              of(pick((a) => a ** 3 + 3 * p * p * a <= 2 * k * p * a && c2(a))),
              `부등식에 등호를 넣어 $a=-${m}$, $0$, $${m}$까지 세었다.`,
            ]
          : [
              of(pick((a) => a ** 3 + 3 * p * p * a > 2 * k * p * a && c2(a))),
              `삼차식의 부호를 거꾸로 읽어 $-${m}<a<0$ 또는 $a>${m}$으로 풀었다.`,
            ],
      ];
      const neg = good.filter((a) => a < 0);
      const pos = good.filter((a) => a > 0);
      const list2 = (xs: number[]) => xs.map((a) => `$${a}$`).join(", ");
      return {
        branch: form ? "정수의 개수" : "정수의 합",
        form,
        slots: [p, p, k, N],
        answer: `$${v}$`,
        steps: [
          `$A^2=AA=\\begin{pmatrix}a^2+${p * p}&${2 * p}a\\\\${2 * p}a&a^2+${p * p}\\end{pmatrix}$이다. $A^3=A^2A$의 $(1, 1)$ 성분은 $(a^2+${p * p})${times(p)}+${2 * p}a\\times a=${3 * p}a^2+${p ** 3}$이고, $(1, 2)$ 성분은 $(a^2+${p * p})a+${2 * p}a${times(p)}=a^3+${3 * p * p}a$이다.`,
          `첫째 조건은 $a^3+${3 * p * p}a<${2 * k * p}a$, 곧 $a(a+${m})(a-${m})<0$이므로 $a<-${m}$ 또는 $0<a<${m}$이다.`,
          `둘째 조건은 $${3 * p}a^2+${p ** 3}\\le ${N}$, 곧 $a^2\\le ${R * R}$이므로 $-${R}\\le a\\le ${R}$이다.`,
          `두 조건을 함께 만족시키는 정수 가운데 음수는 ${list2(neg)}이고, 양수는 ${list2(pos)}이다.`,
          form
            ? `따라서 정수 $a$의 개수는 $${v}$이다.`
            : `따라서 정수 $a$의 값의 합은 $${v}$이다.`,
        ],
        wrong: wrongs(
          v,
          list.filter(([w]) => w !== v),
          under,
        ),
      };
    },
    check([p, q, k, N], form) {
      const A: SM = [
        [E(p), E("a")],
        [E("a"), E(q)],
      ];
      const A2 = mMul(A, A);
      const A3 = mMul(A2, A);
      const found: number[] = [];
      for (let a = -100; a <= 100; a++)
        if (
          at(A3[0][1], a) < num(E(k)) * at(A2[0][1], a) &&
          at(A3[0][0], a) <= num(E(N))
        )
          found.push(a);
      // 부호가 바뀌는 경계와 이차부등식의 끝은 해설에 있어야 한다.
      const g = (v: number) => at(A3[0][1], v) - num(E(k)) * at(A2[0][1], v);
      const h0 = at(A3[0][0], 0);
      return res(form ? found.length : found.reduce((s, a) => s + a, 0), [
        -Math.sqrt(1 - g(1)),
        (num(E(N)) - h0) / (at(A3[0][0], 1) - h0),
      ]);
    },
  }),
  spec({
    key: "exact-cost-pairs",
    format: "단답형",
    difficulty: "심화상",
    title: "금액에 상한, 열량에 하한이 있는 간식의 가짓수",
    ability: "problem_solving",
    plan: "1×2 행렬과 2×2 행렬의 곱의 두 성분을 금액과 열량으로 놓아 두 부등식을 세우고, y의 범위를 정한 뒤 y마다 두 부등식이 함께 허락하는 자연수 x를 센다.",
    why: "곱의 두 성분의 뜻을 읽어 방향이 다른 두 부등식을 세워야 하고, y마다 x의 아래 끝은 열량의 조건이, 위 끝은 금액의 조건이 정하므로 두 조건을 함께 써야 빠짐없이 센다.",
    concepts: [1, 4],
    pre: [TABLE, LINEAR],
    prompt: `다음 표는 두 가지 간식 한 개의 값과 열량을 나타낸 것이다.\n\n$@$\n\n@ $x$개, @ $y$개를 살 때, $A=\\begin{pmatrix}x&y\\end{pmatrix}$와 표의 수를 차례대로 성분으로 하는 행렬 $B$에 대하여 행렬 $AB$의 $(1, 1)$ 성분이 $@$ 이하이고 $(1, 2)$ 성분이 $@$ 이상이 되도록 하는 자연수 $x$, $y$의 순서쌍 $(x, y)$의 개수를 구하시오.`,
    args: [
      [
        ["떡", "약과"],
        [
          [800, 150],
          [1200, 300],
        ],
        8000,
        1650,
      ],
      [
        ["쿠키", "젤리"],
        [
          [1500, 400],
          [1000, 250],
        ],
        9000,
        1950,
      ],
      [
        ["빵", "사탕"],
        [
          [2000, 300],
          [500, 200],
        ],
        7000,
        1300,
      ],
      [
        ["주먹밥", "만두"],
        [
          [600, 100],
          [900, 250],
        ],
        6000,
        1250,
      ],
      [
        ["핫도그", "어묵"],
        [
          [900, 200],
          [600, 150],
        ],
        9000,
        2000,
      ],
    ] as [foods: string[], B: M, C: number, K: number][],
    make(foods: string[], B: M, C: number, K: number) {
      const [[p1, k1], [p2, k2]] = B;
      const yMax = Math.floor((C - p1) / p2);
      const rows = Array.from({ length: yMax }, (_, i) => {
        const y = i + 1;
        const lo = Math.max(1, Math.ceil((K - k2 * y) / k1));
        const hi = Math.floor((C - p2 * y) / p1);
        return { y, lo, hi, n: Math.max(0, hi - lo + 1) };
      });
      const v = rows.reduce((s, r) => s + r.n, 0);
      // 두 조건이 모두 세는 수를 바꾸고, 경계 위의 점이 있어 «이상», «이하»가 쓰여야 한다.
      const all = rows.reduce((s, r) => s + Math.max(0, r.hi), 0);
      need(all !== v && v > 0, "열량의 조건이 거르지 않습니다.");
      const pts = rows.flatMap((r) =>
        Array.from({ length: r.n }, (_, k) => [r.lo + k, r.y] as const),
      );
      need(
        pts.some(([x, y]) => p1 * x + p2 * y === C) &&
          pts.some(([x, y]) => k1 * x + k2 * y === K),
        "경계 위의 점이 없습니다.",
      );
      const e1 = linT([p1, p2, 0]);
      const e2 = linT([k1, k2, 0]);
      const rowT = (r: (typeof rows)[number]) =>
        r.n === 0
          ? `$y=${r.y}$이면 없고`
          : r.lo === r.hi
            ? `$y=${r.y}$이면 $x=${r.lo}$의 $1$개`
            : `$y=${r.y}$이면 $${r.lo}\\leq x\\leq ${r.hi}$의 $${r.n}$개`;
      return {
        branch:
          k1 * p2 > k2 * p1
            ? "같은 값으로 첫째 간식의 열량이 큼"
            : "같은 값으로 둘째 간식의 열량이 큼",
        slots: [
          table(
            "간식",
            ["값(원)", "열량(kcal)"],
            B.map((r, k) => [foods[k], r] as const),
          ),
          foods[0],
          foods[1],
          C,
          K,
        ],
        answer: `$${v}$`,
        steps: [
          `$B=${mat(B)}$이므로 $AB=\\begin{pmatrix}${e1}&${e2}\\end{pmatrix}$이고, 두 성분은 차례로 산 간식의 값의 합과 열량의 합이다.`,
          `조건에서 $${e1}\\leq ${C}$, $${e2}\\geq ${K}$이다.`,
          `$x\\geq 1$이므로 첫째 부등식에서 $${p2}y\\leq ${C - p1}$이고, 자연수 $y$는 $${yMax}$ 이하이다.`,
          `$y$마다 $x$의 아래 끝은 열량의 조건에서, 위 끝은 금액의 조건에서 정해지므로 ${rows.map(rowT).join(", ")}이다.`,
          `따라서 순서쌍의 개수는 $${rows
            .filter((r) => r.n > 0)
            .map((r) => r.n)
            .join("+")}=${v}$이다.`,
        ],
      };
    },
    check([t, , , C, K]) {
      const AB = mMul([[E("x"), E("y")]], tableM(t));
      // 두 성분은 x, y의 일차식이므로 계수만 읽어 낸다.
      const coef = (s: Sum) =>
        [0, 1].map((i) => num(put(put(s, "x", exact(1 - i)), "y", exact(i))));
      const [[p1, p2], [c1, c2]] = [coef(AB[0][0]), coef(AB[0][1])];
      const per: number[] = [];
      const [cap, floor] = [num(E(C)), num(E(K))];
      // 문항은 «이하», «이상»을 쓰므로 두 경계 위에 놓이는 순서쌍이 있어야 한다.
      let [onC, onK] = [false, false];
      for (let y = 1; y <= 200; y++) {
        let n = 0;
        for (let x = 1; x <= 200; x++)
          if (p1 * x + p2 * y <= cap && c1 * x + c2 * y >= floor) {
            n++;
            onC ||= p1 * x + p2 * y === cap;
            onK ||= c1 * x + c2 * y === floor;
          }
        if (n) per.push(n);
      }
      need(onC && onK, "경계 위의 순서쌍이 없습니다.");
      return res(
        per.reduce((s, u) => s + u, 0),
        per,
      );
    },
  }),
  spec({
    key: "product-range-min",
    format: "단답형",
    difficulty: "심화상",
    title: "곱의 성분으로 정한 범위에서 곱의 두 성분의 합의 최댓값과 최솟값",
    ability: "calculation",
    plan: "AB의 네 성분을 x의 식으로 구하고, 두 성분에 대한 조건에서 x의 범위를 얻은 뒤, 대각선의 두 성분의 합인 이차식의 꼭짓점이 범위의 어느 쪽 밖에 있는지 따져 두 끝에서 최솟값과 최댓값을 구한다.",
    why: "곱의 성분으로 일차부등식 둘을 세워 음수로 나눌 때의 방향까지 따져 범위의 두 끝을 얻어야 하고, 꼭짓점이 범위 밖에 있어 가까운 끝에서 최솟값, 먼 끝에서 최댓값을 얻으므로 두 조건이 모두 답에 쓰인다.",
    concepts: [1],
    pre: [INEQUALITY, RANGE_EXTREME],
    prompt: `두 행렬 $A=@$, $B=@$에 대하여 행렬 $AB$의 $(2, 1)$ 성분은 $@$ 이상이고 $(1, 2)$ 성분은 $@$ 이상이다. 행렬 $AB$의 $(1, 1)$ 성분과 $(2, 2)$ 성분의 합의 최댓값과 최솟값의 합을 구하시오. (단, $x$는 실수이다.)`,
    args: [
      [2, 1, -4, 3, -4, 3, 6],
      [1, -2, 6, -2, 6, 1, 4],
      [-1, 3, -2, 4, -2, -4, -1],
      [3, 2, 1, -5, 8, -2, 1],
      [-2, 1, 5, -3, -10, 1, 3],
    ] as [
      p: number,
      q: number,
      r: number,
      s: number,
      t: number,
      lo: number,
      hi: number,
    ][],
    make(
      p: number,
      q: number,
      r: number,
      s: number,
      t: number,
      lo: number,
      hi: number,
    ) {
      const A = [
        ["x", `${p}`],
        [`${q}`, "x"],
      ];
      const B = [
        ["x", `${r}`],
        [`${s}`, `${t}`],
      ];
      const u = q + s;
      need(
        u !== 0 && r !== 0 && u * r < 0,
        "두 조건이 양쪽 끝을 정하지 않습니다.",
      );
      // (q+s)x ≥ L1, rx+pt ≥ L2 가 lo ≤ x ≤ hi 를 내도록 L1, L2 를 정한다.
      const L1 = u * (u > 0 ? lo : hi);
      const L2 = r * (r > 0 ? lo : hi) + p * t;
      const c0 = p * s + q * r;
      const f = (x: number) => x * x + t * x + c0;
      need(t % 2 === 0, "꼭짓점이 정수가 아닙니다.");
      const h = -t / 2;
      // 꼭짓점이 범위 안이면 최솟값에 두 조건이 쓰이지 않으므로 밖에만 둔다.
      need(h < lo || h > hi, "꼭짓점이 범위 안에 있습니다.");
      const left = h < lo;
      const [xm, xf] = left ? [lo, hi] : [hi, lo];
      const [mn, mx] = [f(xm), f(xf)];
      const v = mn + mx;
      const step = (k: number, L: number, c: number) => {
        const tail = `${linT([k, 0, c])}\\ge ${L}`;
        const b = (L - c) / k;
        return k > 0
          ? `$${tail}$에서 $x\\ge ${b}$`
          : `$${tail}$에서 양변을 음수 $${k}$로 나누면 $x\\le ${b}$`;
      };
      const plugged = (z: number) =>
        `${wrap(z)}^2${t < 0 ? "-" : "+"}${Math.abs(t)}\\times ${wrap(z)}${sgn(c0)}`;
      return {
        branch: left ? "꼭짓점이 범위의 왼쪽 밖" : "꼭짓점이 범위의 오른쪽 밖",
        slots: [mat(A), mat(B), L1, L2],
        answer: `$${v}$`,
        steps: [
          `$AB$의 $(1, 1)$ 성분은 $x^2${sgn(p * s)}$, $(1, 2)$ 성분은 $${linT([r, 0, p * t])}$, $(2, 1)$ 성분은 $${linT([u, 0, 0])}$, $(2, 2)$ 성분은 $${linT([t, 0, q * r])}$이다.`,
          `${step(u, L1, 0)}이고, ${step(r, L2, p * t)}이므로 $${lo}\\le x\\le ${hi}$이다.`,
          `$(1, 1)$ 성분과 $(2, 2)$ 성분의 합은 $${polyT([1, t, c0], "x")}=(x${sgn(-h)})^2${sgn(c0 - h * h)}$이다.`,
          `꼭짓점의 $x$좌표 $${h}$가 $${lo}\\le x\\le ${hi}$의 ${left ? "왼쪽" : "오른쪽"} 밖에 있으므로 이 범위에서 $x$가 커질수록 합이 ${left ? "커진다" : "작아진다"}. 꼭짓점에 가까운 끝 $x=${xm}$일 때 최소이고 그 값은 $${plugged(xm)}=${mn}$, 먼 끝 $x=${xf}$일 때 최대이고 그 값은 $${plugged(xf)}=${mx}$이다.`,
          `따라서 구하는 값은 $${mx}+${wrap(mn)}=${v}$이다.`,
        ],
      };
    },
    check([a, b, L1, L2]) {
      const P = mMul(readM(a), readM(b));
      const val = (s: Sum, x: number) => at(s, x, "x");
      // 두 조건은 x의 일차부등식이다. 계수의 부호에 따라 아래끝이나 위끝이 된다.
      let [lo, hi] = [-Infinity, Infinity];
      for (const [s, L] of [
        [P[1][0], L1],
        [P[0][1], L2],
      ] as const) {
        const k = val(s, 1) - val(s, 0);
        const b0 = (num(E(L)) - val(s, 0)) / k;
        if (k > 0) lo = Math.max(lo, b0);
        else hi = Math.min(hi, b0);
      }
      need(
        lo <= hi && isFinite(lo) && isFinite(hi),
        "범위가 닫혀 있지 않습니다.",
      );
      const g = (x: number) => val(P[0][0], x) + val(P[1][1], x);
      const lead = (g(1) + g(-1)) / 2 - g(0);
      need(lead > 0, "아래로 볼록이 아닙니다.");
      const vx = -(g(1) - g(-1)) / 2 / (2 * lead);
      const xm = Math.min(hi, Math.max(lo, vx));
      const most = Math.max(g(lo), g(hi));
      return res(g(xm) + most, [lo, hi]);
    },
  }),
  spec({
    key: "cube-entries-cubic",
    format: "서술형",
    difficulty: "심화상",
    title: "세제곱의 두 성분과 조건으로 정하는 행렬",
    ability: "reasoning",
    plan: "A^3의 제2행의 두 성분에서 b를 a로 나타내 a에 대한 삼차방정식을 세우고, 인수정리로 인수분해해 얻은 후보 가운데 조건에 맞는 것을 골라 A^3의 (1, 1) 성분을 구한다.",
    why: "두 성분을 한 문자로 모아 삼차방정식을 세워야 하고, 근이 여럿이라 조건으로 맞지 않는 것을 버려야 한다.",
    concepts: [1, 3],
    pre: [FACTOR, CUBIC],
    prompt: `행렬 $A=\\begin{pmatrix}a&b\\\\1&0\\end{pmatrix}$에 대하여 행렬 $A^3$의 $(2, 1)$ 성분이 $@$, $(2, 2)$ 성분이 $@$일 때, 행렬 $A^3$의 $(1, 1)$ 성분을 구하고, 그 과정을 서술하시오. (단, $a$, $b$는 실수이고 $@$이다.)`,
    args: [
      [[1, 2, -3], -3, "b<3"],
      [[1, 3, -4], 3, "a>2"],
      [[2, -1, -1], -1, "b>-1"],
      [[1, 4, -5], -5, "a+b<9"],
      [[2, 3, -5], -5, "b<10"],
    ] as [roots: number[], a: number, cond: string][],
    make(roots: number[], a: number, cond: string) {
      need(roots.reduce((s, r) => s + r, 0) === 0, "근의 합이 0이 아닙니다.");
      const U = -(
        roots[0] * roots[1] +
        roots[1] * roots[2] +
        roots[0] * roots[2]
      );
      const V = -roots[0] * roots[1] * roots[2];
      const distinct = [...new Set(roots)].sort((x, y) => x - y);
      const cand = distinct.map((r) => [r, U - r * r] as const);
      const good = cand.filter(([x, y]) => condOf(cond)(x, y));
      need(
        good.length === 1 && good[0][0] === a,
        "조건이 하나를 고르지 않습니다.",
      );
      const b = U - a * a;
      const v = a ** 3 + 2 * a * b;
      const r0 = distinct.find((r) => r !== a)!;
      const q = [1, r0, r0 * r0 - U];
      const others = cand.filter(([x]) => x !== a);
      const eqT = polyT([1, 0, -U, V]);
      // 흔한 오류: b=U-a^2 를 넣으며 부호를 바꾸어 a^3-Ua-V=0
      const slipEq = polyT([1, 0, -U, -V]);
      const rootsT = distinct.map((x) => `$a=${x}$`).join(", ");
      // 몫을 마저 인수분해한 꼴. 중근은 제곱으로 쓴다.
      const rest = roots.filter((x, i) => i !== roots.indexOf(r0));
      const factored =
        rest[0] === rest[1]
          ? `(a${sgn(-r0)})(a${sgn(-rest[0])})^2`
          : `(a${sgn(-r0)})(a${sgn(-rest[0])})(a${sgn(-rest[1])})`;
      const onA = !cond.includes("b");
      const bAt = `${U}-${wrap(a)}^2`;
      return {
        branch: distinct.length === 2 ? "중근이 있음" : "세 근이 서로 다름",
        slots: [U, V, cond],
        answer: `$${v}$`,
        steps: [
          `$A^2=AA=\\begin{pmatrix}a^2+b&ab\\\\a&b\\end{pmatrix}$이고, $A^3=A^2A=\\begin{pmatrix}a^3+2ab&a^2b+b^2\\\\a^2+b&ab\\end{pmatrix}$이다.`,
          row(
            `$a^2+b=${U}$, $ab=${V}$이므로 $b=${polyT([-1, 0, U])}$를 $ab=${V}$에 넣어 정리하면 $${eqT}=0$이다.`,
            `$A^3$의 두 성분으로 등식 $a^2+b=${U}$, $ab=${V}$를 세웠다.`,
            [
              `$a^2+b=${U}$의 양변에 $a$를 곱하면 $a^3+ab=${U}a$이고, 여기에 $ab=${V}$를 넣어도 $${eqT}=0$이다.`,
              eqT,
            ],
            [
              `$b=${polyT([-1, 0, U])}$를 넣을 때 상수항의 부호를 잘못하여 $${slipEq}=0$으로 놓았다.`,
              slipEq,
            ],
            eqT,
          ),
          row(
            `$a=${r0}$을 넣으면 성립하므로 $(a${sgn(-r0)})(${polyT(q)})=0$, 곧 $${factored}=0$이고, 근은 ${rootsT}이다.`,
            `인수정리로 근 $a=${r0}$을 찾았으나 나머지 근을 구하지 못했다.`,
            [
              `조립제법으로 $${eqT}$를 $a${sgn(-r0)}$로 나누어도 몫이 $${polyT(q)}$이므로 근은 ${rootsT}이다.`,
              distinct.join(";"),
            ],
            [`근 $a=${r0}$ 하나만 구하고 끝냈다.`, `${r0}`],
            distinct.join(";"),
          ),
          row(
            `${cand.map(([x, y]) => `$a=${x}$이면 $b=${y}$`).join(", ")}이다. 이 가운데 $${cond}$를 만족시키는 것은 $a=${a}$, $b=${b}$뿐이고, 나머지 순서쌍 $(a, b)$인 ${others.map(([x, y]) => `$(${x}, ${y})$`).join(", ")}는 조건에 맞지 않아 버린다.`,
            `각 근에 대한 $b$의 값을 모두 구했으나 조건으로 하나를 고르지 못했다.`,
            [
              onA
                ? `조건 $${cond}$를 먼저 보면 근 가운데 $a=${a}$만 남고, 그때 $b=${bAt}=${b}$이다.`
                : `조건 $${cond}$에 $b=${polyT([-1, 0, U])}$를 넣어 $a$의 조건으로 바꾼 뒤 근을 넣어 보아도 $a=${a}$, $b=${b}$만 남는다.`,
              `${a};${b}`,
            ],
            [
              `조건을 확인하지 않고 $a=${others[0][0]}$, $b=${others[0][1]}$을 택했다.`,
              `${others[0][0]};${others[0][1]}`,
            ],
            `${a};${b}`,
          ),
          `이때 $a^2+b=${wrap(a)}^2${sgn(b)}=${U}$, $ab=${wrap(a)}\\times ${wrap(b)}=${V}$이므로 주어진 두 성분과 같다.`,
          `따라서 $A^3$의 $(1, 1)$ 성분은 $a^3+2ab=${wrap(a)}^3+2\\times ${wrap(a)}\\times ${wrap(b)}=${v}$이다.`,
        ],
      };
    },
    check([U, V, cond]) {
      const A: SM = [
        [E("a"), E("b")],
        [exact(1), exact(0)],
      ];
      const A3 = mMul(mMul(A, A), A);
      // (2, 1) 성분의 등식에서 b를 a로 나타내 (2, 2) 성분의 등식에 넣는다.
      const bOf = minus(E(U), minus(A3[1][0], E("b")));
      const poly = minus(put(A3[1][1], "b", bOf), E(V));
      const f = cubicOf((v) => at(poly, v));
      const ints: number[] = [];
      for (let v = -60; v <= 60; v++) if (f(v) === 0) ints.push(v);
      need(realRoots(f) === ints.length, "정수가 아닌 실근이 있습니다.");
      const found = ints
        .map((x) => [x, at(bOf, x)] as const)
        .filter(([x, y]) => condOf(cond)(x, y));
      need(found.length === 1, "a, b가 하나로 정해지지 않습니다.");
      const [[a, b]] = found;
      const v = num(put(put(A3[0][0], "a", exact(a)), "b", exact(b)));
      // 삼차방정식은 최고차항의 계수가 양수가 되도록 부호를 바꾸어 견준다.
      return res(v, [minus(E("0"), poly)], ints, [eq("a", a), eq("b", b)]);
    },
  }),
  spec({
    key: "profit-price-bound",
    format: "서술형",
    difficulty: "심화상",
    title: "세 가게의 이익을 견주어 정하는 판매가의 범위",
    ability: "problem_solving",
    plan: "개수의 행렬과 판매가·원가의 행렬의 곱으로 세 가게의 이익을 x의 일차식으로 나타내고, 한 가게의 이익이 나머지 두 가게의 이익보다 각각 많을 두 부등식을 음수로 나누어 풀어 두 위 끝 가운데 작은 쪽을 고른 뒤, 원가보다 크다는 조건으로 아래 끝을 정해 그 사이의 100의 배수를 센다.",
    why: "곱의 성분으로 세 가게의 이익의 식을 세운 뒤 두 부등식에서 모두 부등호의 방향을 바꾸어야 하고, 두 위 끝 가운데 어느 가게와 견준 조건이 범위를 정하는지 가려야 하며, 이익의 조건은 위 끝만 정하므로 원가 조건으로 아래 끝을 정해 세 조건을 함께 써야 개수가 정해진다.",
    concepts: [1, 4],
    pre: [TABLE, INEQUALITY],
    prompt: `다음 첫째 표는 세 가게 갑, 을, 병에서 하루 동안 팔린 세 가지 상품의 개수를, 둘째 표는 상품 한 개의 판매가와 원가를 나타낸 것이다.\n\n$@$\n\n(단위: 원)\n\n$@$\n\n두 표의 수를 차례대로 성분으로 하는 행렬을 각각 $A$, $B$라 하자. 행렬 $AB$를 이용하여 가게 @의 하루 이익이 나머지 두 가게의 하루 이익보다 모두 많게 되는 $x$의 값의 개수를 구하고, 그 과정을 서술하시오. (단, $x$는 @의 원가보다 큰 $100$의 배수이고, 이익은 판매가의 총합에서 원가의 총합을 뺀 값이다.)`,
    args: [
      [
        ["찐빵", "호떡", "붕어빵"],
        [
          [12, 15, 16],
          [15, 16, 10],
          [13, 10, 19],
        ],
        [1500, 2000],
        [900, 1200, 1000],
      ],
      [
        ["팥빙수", "식혜", "떡"],
        [
          [18, 25, 12],
          [10, 20, 30],
          [23, 27, 8],
        ],
        [1200, 900],
        [700, 600, 2000],
      ],
      [
        ["머핀", "스콘", "타르트"],
        [
          [22, 12, 14],
          [30, 14, 8],
          [10, 17, 16],
        ],
        [1000, 2000],
        [600, 1700, 3000],
      ],
      [
        ["카레", "짜장", "볶음밥"],
        [
          [22, 20, 10],
          [16, 15, 25],
          [19, 11, 30],
        ],
        [2500, 1800],
        [1500, 1000, 1250],
      ],
      [
        ["와플", "도넛", "케이크"],
        [
          [14, 24, 20],
          [15, 30, 12],
          [25, 18, 7],
        ],
        [3000, 1500],
        [1800, 900, 2500],
      ],
    ] as [goods: string[], H: number[][], S: number[], C: number[]][],
    make(goods: string[], H: number[][], S: number[], C: number[]) {
      const names = ["갑", "을", "병"];
      const m = [S[0] - C[0], S[1] - C[1]];
      // 이익이 가장 많아야 하는 가게가 셋째 상품을 가장 적게 팔아, 두 부등식의 x의 계수가 모두 음수가 된다.
      const W = H.findIndex((h) => H.every((k) => k === h || k[2] > h[2]));
      need(W >= 0, "셋째 상품을 가장 적게 판 가게가 하나가 아닙니다.");
      const L = [0, 1, 2].filter((i) => i !== W);
      const P = (h: number[]) => h[0] * m[0] + h[1] * m[1] - h[2] * C[2];
      const p = H.map(P);
      const d = L.map((i) => H[W][2] - H[i][2]);
      const k = L.map((i) => p[i] - p[W]);
      const U = L.map((_, j) => k[j] / d[j]);
      const between = (lo: number, hi: number) => {
        const xs: number[] = [];
        for (let x = 100; x < hi; x += 100) if (x > lo) xs.push(x);
        return xs;
      };
      // 위 끝을 정하는 쪽(t)과 정하지 않는 쪽(f)
      const [t, f] = U[0] < U[1] ? [0, 1] : [1, 0];
      const xs = between(C[2], U[t]);
      const v = xs.length;
      // 세 조건이 모두 일한다: 원가 조건이 아래 끝을, 두 이익 조건 가운데 하나가 위 끝을 정하고 사이에 둘 이상 남으며,
      // 다른 이익 조건만 쓰거나 원가 조건을 빼면 개수가 달라진다.
      need(v >= 2, "원가와 이익의 조건 사이에 100의 배수가 둘 이상 없습니다.");
      const loose = between(C[2], U[f]).length;
      need(loose > v, "위 끝을 고르지 않아도 개수가 같습니다.");
      const noCost = between(0, U[t]).length;
      need(noCost > v, "원가 조건이 개수를 바꾸지 않습니다.");
      need(
        H.every((h) => P(h) + h[2] * (C[2] + 100) > 0),
        "이익이 음수인 가게가 있습니다.",
      );
      const lin = (h: number[], c0: number) => linT([h[2], 0, c0]);
      const sale = (h: number[]) => h[0] * S[0] + h[1] * S[1];
      const cost = (h: number[]) => h[0] * C[0] + h[1] * C[1] + h[2] * C[2];
      const PT = H.map((h, i) => lin(h, p[i]));
      const UT = U.map(frT);
      const [wN, lN] = [names[W], L.map((i) => names[i])];
      const ABT = `\\begin{pmatrix}${H.map((h) => `${lin(h, sale(h))}&${cost(h)}`).join("\\\\")}\\end{pmatrix}`;
      const profitsT = `갑, 을, 병의 이익은 차례로 ${PT.map((s) => `$${s}$`).join(", ")}`;
      const PL = (j: number) => linT([d[j], 0, -k[j]]);
      return {
        branch:
          H[L[t]][2] > H[L[f]][2]
            ? "위 끝을 정하는 가게가 셋째 상품을 더 많이 판 가게"
            : "위 끝을 정하는 가게가 셋째 상품을 더 적게 판 가게",
        slots: [
          table(
            "가게",
            goods,
            H.map((h, i) => [names[i], h]),
          ),
          table(
            "상품",
            ["판매가", "원가"],
            [
              [goods[0], [S[0], C[0]]],
              [goods[1], [S[1], C[1]]],
              [goods[2], ["x", C[2]]],
            ],
          ),
          wN,
          goods[2],
        ],
        answer: `$${v}$`,
        steps: [
          `$AB$의 제$1$행, 제$2$행, 제$3$행의 두 성분은 차례로 가게 갑, 을, 병의 판매가의 총합과 원가의 총합이므로, 그 차가 이익이다.`,
          row(
            `$AB=${ABT}$이므로 ${profitsT}이다.`,
            `$AB$를 계산했으나 세 가게의 이익을 $x$의 식으로 나타내지 못했다.`,
            [
              `$AB\\begin{pmatrix}1\\\\-1\\end{pmatrix}$의 성분은 $AB$의 각 행의 두 성분의 차이므로, 이 곱을 계산해도 ${profitsT}이다.`,
              PT.join(";"),
            ],
            [
              `원가의 총합을 빼지 않고 판매가의 총합을 이익으로 보아 ${H.map((h) => `$${lin(h, sale(h))}$`).join(", ")}로 놓았다.`,
              H.map((h) => lin(h, sale(h))).join(";"),
            ],
            PT.join(";"),
          ),
          row(
            `$${PT[W]}>${PT[L[0]]}$, $${PT[W]}>${PT[L[1]]}$에서 $${co(d[0])}x>${k[0]}$, $${co(d[1])}x>${k[1]}$이므로 $x<${UT[0]}$, $x<${UT[1]}$이다.`,
            `두 부등식 가운데 하나만 세워 풀었다.`,
            [
              `이익의 차 $${PL(0)}$, $${PL(1)}$가 모두 양수일 조건으로 풀어도 $x<${UT[0]}$, $x<${UT[1]}$이다.`,
              `<${U[0]};<${U[1]}`,
            ],
            [
              `음수로 나눌 때 부등호의 방향을 바꾸지 않아 $x>${UT[0]}$, $x>${UT[1]}$로 놓았다.`,
              `>${U[0]};>${U[1]}`,
            ],
            `<${U[0]};<${U[1]}`,
          ),
          row(
            `$${UT[t]}<${UT[f]}$이므로 두 부등식을 모두 만족시키는 범위는 $x<${UT[t]}$이다. 또 $x$는 원가 $${C[2]}$보다 커야 하므로 $${C[2]}<x<${UT[t]}$이고, 이 범위의 $100$의 배수는 $${xs[0]}$부터 $${xs[v - 1]}$까지 $${v}$개이다.`,
            `작은 위 끝과 원가로 아래 끝까지 정했으나 그 사이의 $100$의 배수의 개수를 잘못 세었다.`,
            [
              `$x=100t$로 놓으면 $${frT(C[2] / 100)}<t<${frT(U[t] / 100)}$인 자연수 $t$는 $${xs[0] / 100}$부터 $${xs[v - 1] / 100}$까지이므로 $${v}$개이다.`,
              `${v}`,
            ],
            [
              `${lN[f]}과 견준 조건만 써서 $${C[2]}<x<${UT[f]}$로 놓아 $${loose}$개로 구했다.`,
              `${loose}`,
            ],
            `${v}`,
          ),
          `따라서 구하는 $x$의 값의 개수는 $${v}$이다.`,
        ],
      };
    },
    check([t1, t2, best, who]) {
      const counts = readTable(t1);
      const AB = mMul(tableM(t1), tableM(t2));
      const row2 = readTable(t2).rows.find((r) => r.name === who);
      need(row2 !== undefined, "상품의 이름을 찾을 수 없습니다.");
      const cost = num(row2!.cells[1]);
      const profit = AB.map((r) => minus(r[0], r[1]));
      const wi = counts.rows.findIndex((r) => r.name === best);
      need(wi >= 0, "가게의 이름을 찾을 수 없습니다.");
      const li = [0, 1, 2].filter((i) => i !== wi);
      const gap = (i: number, x: number) =>
        at(profit[wi], x, "x") - at(profit[i], x, "x");
      // 이익의 차가 0이 되는 x. 차는 x의 일차식이다.
      const bounds = li.map((i) => -gap(i, 0) / (gap(i, 1) - gap(i, 0)));
      const ok: number[] = [];
      for (let x = 100; x <= 20000; x += 100)
        if (x > cost && li.every((i) => gap(i, x) > 0)) ok.push(x);
      need(ok.length > 0, "알맞은 x가 없습니다.");
      need(ok.length < 190, "x의 범위에 위 끝이 없습니다.");
      return res(
        ok.length,
        li.map((i) => profit[i]).concat(profit[wi]),
        bounds.map(exact),
        [exact(Math.min(...bounds)), ok.length],
      );
    },
  }),
];

/** `b<3`, `a>2`, `b>-1`, `a+b<9` 꼴의 조건 */
function condOf(cond: string) {
  const m = /^(a\+b|a-b|a|b)([<>])(-?\d+)$/.exec(cond);
  if (!m) throw new Error("조건을 읽을 수 없습니다.");
  return (a: number, b: number) => {
    const l =
      m[1] === "a+b" ? a + b : m[1] === "a-b" ? a - b : m[1] === "a" ? a : b;
    const k = Number(m[3]);
    return m[2] === "<" ? l < k : l > k;
  };
}
