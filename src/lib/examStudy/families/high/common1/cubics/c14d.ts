/**
 * HC10214 삼차방정식과 사차방정식(1) — 심화상.
 *
 * 판단 셋 이상: 식을 세우거나 꼴을 정하고, 인수정리로 풀고, 근을 조건으로 가리거나 모아서 값을 낸다.
 */
import { E, eq, minus, n, need, put, q, rat, res, solve } from "../../check";
import { spec, type HighSpec } from "../../spec";
import {
  ascending,
  byImag,
  distinct,
  imags,
  mul,
  omegaValue,
  prodOf,
  reals,
  reduce,
  rootsOf,
  rootsText,
  same,
  sideOf,
  size,
  sumOf,
  whole,
} from "./check";
import { byTheorem, firstRoot } from "./c14a";
import { rational } from "./c14b";
import {
  PRE,
  discT,
  fx,
  lin,
  linear,
  mulc,
  orList,
  placed,
  poly,
  quadRoots,
  sgn,
  sumT,
  tm,
  wrap,
} from "./kit";

const times = prodOf;

/** 정수와 √k의 배수의 합 u+v√k */
type Surd = [u: number, v: number];
const surdT = ([u, v]: Surd, k: number) => {
  if (!v) return fx(u);
  const tail = `${Math.abs(v) === 1 ? "" : fx(Math.abs(v))}\\sqrt{${k}}`;
  return u
    ? `${fx(u)}${v > 0 ? "+" : "-"}${tail}`
    : `${v < 0 ? "-" : ""}${tail}`;
};
const surdV = ([u, v]: Surd, k: number) => u + v * Math.sqrt(k);
/** √k에서 제곱인수를 근호 밖으로 낸 글(√8 → 2√2) */
const rootT = (k: number) => {
  let s = 1;
  for (let i = 2; i * i <= k; i++) if (k % (i * i) === 0) s = i;
  const b = k / (s * s);
  return `${s === 1 ? "" : s}\\sqrt{${b}}`;
};

export const upper: readonly HighSpec[] = [
  spec({
    key: "double-root-quartic-by-coefficient-comparison",
    format: "객관식",
    difficulty: "심화상",
    title: "중근을 가지는 사차방정식의 나머지 두 근의 제곱의 합",
    ability: "reasoning",
    plan: "중근이 주는 인수의 제곱을 두고 나머지 이차식을 미지의 계수로 놓아 상수항과 일차항을 비교하고, 그 이차방정식의 근과 계수의 관계를 쓴다.",
    why: "중근이 인수의 제곱을 준다는 것을 알아야 하고, 미지수가 든 계수를 피해 비교할 항을 골라야 하며, 두 근의 합과 곱으로 제곱의 합을 고쳐야 한다.",
    concepts: [1, 3],
    pre: [PRE.factorTheorem, PRE.identity, PRE.vietaValue],
    prompt: `사차방정식 $x^4+ax^3+bx^2@x@=0$이 $x=@$를 중근으로 가지고, 나머지 두 근 $\\alpha$, $\\beta$가 $@$가 아닐 때, $\\alpha^2+\\beta^2$의 값은? (단, $a$, $b$는 상수이다.)`,
    args: [
      [1, 2, 3, 3],
      [-1, -3, 5, 1],
      [2, 1, -4, 4],
      [-2, 4, 5, 2],
      [1, -1, -3, 0],
    ] as [r: number, s: number, t: number, place: number][],
    make(r: number, s: number, t: number, place: number) {
      const cs = mulc([1, -2 * r, r * r], [1, s, t]);
      const [, a, b, C, D] = cs;
      const v = s * s - 2 * t;
      return {
        branch: t > 0 ? "두 근의 곱이 양수" : "두 근의 곱이 음수",
        slots: [sgn(C), sgn(D), r, r],
        answer: `$${v}$`,
        wrong: placed(
          v,
          [
            [s * s + 2 * t, "제곱의 합을 고칠 때 두 근의 곱을 더했다."],
            [s * s - t, "두 근의 곱을 한 번만 뺐다."],
            [-2 * t, "두 근의 합의 제곱을 빠뜨렸다."],
            [s * s, "두 근의 곱을 빼지 않았다."],
            [s * s - 4 * t, "두 근의 차의 제곱을 구했다."],
            [a, "상수 $a$의 값을 답으로 골랐다."],
            [b, "상수 $b$의 값을 답으로 골랐다."],
          ],
          place,
        ),
        steps: [
          `$x=${r}$가 중근이므로 좌변은 $${lin(r)}^2$을 인수로 가진다. 나머지 인수를 $x^2+px+q$라 하면 $x^4+ax^3+bx^2${tm(C, "x")}${sgn(D)}=${lin(r)}^2(x^2+px+q)$이다.`,
          `우변의 상수항은 $${tm(r * r, "q", true)}$, 일차항의 계수는 $${tm(r * r, "p", true)}${tm(-2 * r, "q")}$이므로 계수를 비교하면 $${tm(r * r, "q", true)}=${D}$, $${tm(r * r, "p", true)}${tm(-2 * r, "q")}=${C}$이다.`,
          `따라서 $q=${t}$, $p=${s}$이고, $\\alpha$, $\\beta$는 $${poly([1, s, t])}=0$의 두 근이다.`,
          `이차방정식의 근과 계수의 관계에서 $\\alpha+\\beta=${-s}$, $\\alpha\\beta=${t}$이다.`,
          `따라서 $\\alpha^2+\\beta^2=(\\alpha+\\beta)^2-2\\alpha\\beta=${wrap(-s)}^2-2\\times ${wrap(t)}=${v}$이다.`,
        ],
      };
    },
    check([C, D, r, other]) {
      const root = Number(r);
      need(Number(other) === root, "중근과 단서의 수가 다릅니다.");
      const f = E(`x^4+ax^3+bx^2${C}x${D}`);
      // 중근이면 x-r로 나눈 몫도 x=r에서 0이다. 몫의 값은 계수마다 차수를 곱한 합과 같다.
      const slope = sumOf([
        n(4 * root ** 3),
        times([n(3 * root * root), E("a")]),
        times([n(2 * root), E("b")]),
        sideOf(`0${C}`),
      ]);
      const [a, b] = solve([put(f, "x", root), slope], ["a", "b"]);
      const g = put(put(f, "a", rat(a)), "b", rat(b));
      const roots = [...rootsOf(g)];
      for (let j = 0; j < 2; j++) {
        const at = roots.findIndex((z) => !minus(z, n(root)).size);
        need(at >= 0);
        roots.splice(at, 1);
      }
      need(roots.every((z) => minus(z, n(root)).size));
      const [al, be] = roots;
      return res(sumOf([mul(al, al), mul(be, be)]), [
        eq("\\alpha+\\beta", sumOf([al, be])),
        eq("\\alpha\\beta", mul(al, be)),
      ]);
    },
  }),
  spec({
    key: "distinct-real-sum-of-product-with-shifted-copy",
    format: "객관식",
    difficulty: "심화상",
    title:
      "삼차식과 그 식에 일차식을 넣은 식의 곱이 0인 방정식의 서로 다른 실근의 합",
    ability: "reasoning",
    plan: "삼차식을 인수정리로 풀어 실근을 찾고, 일차식을 넣은 식의 실근을 옮겨 구한 뒤 두 묶음에서 겹치는 근과 허근을 가려 더한다.",
    why: "곱이 0이 되는 경우를 둘로 나누어야 하고, 넣은 일차식으로 근을 옮겨야 하며, 두 묶음에서 겹치는 근과 허근을 가려야 한다.",
    concepts: [1, 4],
    pre: [PRE.factorTheorem, PRE.substitute, PRE.zeroProduct],
    prompt: `삼차식 $P(x)=@$에 대하여 방정식 $P(x)P(@)=0$의 서로 다른 실근의 합은?`,
    args: [
      [-1, -4, 3, 2, 2],
      [2, 1, 1, -3, 2],
      [-3, -5, 4, 3, 3],
      [-3, -2, 2, 4, 1],
      [0, 2, -8, -2, 0],
    ] as [r: number, s: number, t: number, c: number, place: number][],
    make(r: number, s: number, t: number, c: number, place: number) {
      const cs = mulc([1, -r], [1, s, t]);
      const z = quadRoots(1, s, t);
      const own = (
        z.kind === "imaginary" ? [r] : [r, ...z.list.map(Number)]
      ).sort((u, w) => u - w);
      const moved = own.map((x) => x + c);
      const all = [...new Set([...own, ...moved])].sort((u, w) => u - w);
      const v = all.reduce((p, x) => p + x, 0);
      const add = (list: number[]) => list.reduce((p, x) => p + x, 0);
      const inner = `x${sgn(-c)}`;
      const r0 = firstRoot(cs);
      const one = byTheorem(cs, r0, "P", true);
      return {
        branch: z.kind === "imaginary" ? "허근이 있음" : "실근끼리 겹침",
        slots: [poly(cs), inner],
        answer: `$${v}$`,
        wrong: placed(
          v,
          [
            [add(own) + add(moved), "두 묶음에서 겹치는 근을 두 번 더했다."],
            [
              add([...new Set([...own, ...own.map((x) => x - c)])]),
              "일차식을 넣은 식의 근을 반대 방향으로 옮겼다.",
            ],
            [add(own), "$P(x)=0$의 실근만 더했다."],
            [add(moved), "일차식을 넣은 식의 실근만 더했다."],
            [2 * (r - s) + 3 * c, "허근까지 넣어 모든 근을 더했다."],
            [-v, "합의 부호를 바꾸어 썼다."],
          ],
          place,
        ),
        steps: [
          r === 0
            ? `$P(x)$는 상수항이 없으므로 $x$로 묶으면 $P(x)=x(${poly([1, s, t])})$이다.`
            : one.text,
          r === 0 && z.kind !== "imaginary"
            ? `$${poly([1, s, t])}=${linear(own.filter((x) => x !== 0))}$이므로 $P(x)=0$의 실근은 ${orList(own)}이다.`
            : z.kind === "imaginary"
              ? `$${poly([1, s, t])}=0$의 판별식을 $D$라 하면 $D=${discT(1, s, t)}$로 음수이므로, $P(x)=0$의 실근은 $x=${r}$ 하나뿐이다.`
              : `$${poly(one.rest)}=${linear(own.filter((x) => x !== r0))}$이므로 $P(x)=0$의 실근은 ${orList(own)}이다.`,
          `$P(${inner})=0$이려면 $${inner}$가 $P(x)=0$의 근이어야 하므로, 이 방정식의 실근은 ${orList(moved)}이다.`,
          `$P(x)P(${inner})=0$은 $P(x)=0$ 또는 $P(${inner})=0$이므로, 두 묶음을 모아 같은 근을 한 번씩 쓰면 서로 다른 실근은 ${orList(all)}이다.`,
          `따라서 구하는 합은 $${sumT(all.filter((x) => x !== 0))}$이다.`,
        ],
      };
    },
    check([p, inner]) {
      const P = sideOf(p);
      const own = reals(rootsOf(P));
      const moved = reals(rootsOf(put(P, "x", E(inner))));
      const all = distinct([...own, ...moved]);
      return res(sumOf(all), distinct(own), distinct(moved));
    },
  }),
  spec({
    key: "reduce-cubic-expression-at-irrational-root",
    format: "단답형",
    difficulty: "심화상",
    title: "삼차방정식의 무리수인 근에서 차수를 낮추어 구하는 식의 값",
    ability: "understanding",
    plan: "인수정리로 정수인 근을 떼어 내 무리수인 근이 만족하는 이차방정식을 찾고, 그 식으로 $\\alpha^3$의 차수를 낮춘다.",
    why: "무리수인 근이 어느 인수에서 나오는지 가려야 하고, 그 이차식으로 $\\alpha^2$을 일차식으로 바꾸어 $\\alpha^3$까지 낮추어야 하며, 근을 직접 넣지 않고 값을 내야 한다.",
    concepts: [1, 4],
    pre: [PRE.factorTheorem, PRE.substitute, PRE.formula],
    prompt: `삼차방정식 $@=0$의 한 근 $\\alpha$가 무리수일 때, $\\alpha^3-@\\alpha$의 값을 구하시오.`,
    args: [
      [2, 1, 2],
      [-1, 2, 3],
      [3, -1, 5],
      [1, 3, 7],
      [-3, 2, 5],
    ] as [r: number, m: number, k: number][],
    make(r: number, m: number, k: number) {
      const c = m * m - k;
      const quad = [1, -2 * m, c];
      const cs = mulc([1, -r], quad);
      const p = 4 * m * m - c;
      const v = -2 * m * c;
      const one = byTheorem(cs, r);
      return {
        branch: m > 0 ? "근의 실수 부분이 양수" : "근의 실수 부분이 음수",
        slots: [poly(cs), p],
        answer: `$${v}$`,
        steps: [
          one.text,
          `$${poly(quad)}=0$의 근은 $x=${m}\\pm${rootT(k)}$로 무리수이고 $x=${r}$는 정수이므로, $\\alpha$는 이 이차방정식의 근이다. 따라서 $\\alpha^2${tm(-2 * m, "\\alpha")}${sgn(c)}=0$, 곧 $\\alpha^2=${tm(2 * m, "\\alpha", true)}${sgn(-c)}$이다.`,
          `$\\alpha^3=\\alpha\\times \\alpha^2=${tm(2 * m, "\\alpha^2", true)}${tm(-c, "\\alpha")}=${2 * m}(${tm(2 * m, "\\alpha", true)}${sgn(-c)})${tm(-c, "\\alpha")}=${tm(p, "\\alpha", true)}${sgn(v)}$이다.`,
          `따라서 $\\alpha^3-${p}\\alpha=${v}$이다.`,
        ],
      };
    },
    check([s, p]) {
      const roots = rootsOf(sideOf(s));
      const odd = reals(roots).filter((z) => !rational(z));
      need(odd.length === 2);
      const [u, w] = odd.map((z) =>
        reduce(omegaValue(`\\alpha^{3}-${p}\\alpha`, z, "\\alpha")),
      );
      need(same(u, w));
      return res(u, roots.filter(rational).map(whole));
    },
  }),
  spec({
    key: "extreme-real-roots-product-of-non-monic-quartic",
    format: "단답형",
    difficulty: "심화상",
    title:
      "최고차항의 계수가 2인 사차방정식의 가장 큰 실근과 가장 작은 실근의 곱",
    ability: "calculation",
    plan: "정수인 근으로 한 번 나누고, 남은 삼차식은 분수인 근의 후보로 다시 나눈 뒤, 남은 이차방정식의 근을 실근과 허근으로 가려 크기를 비교한다.",
    why: "정수인 근과 분수인 근을 차례로 찾아야 하고, 남은 이차방정식의 근이 실근인지 가린 뒤 무리수를 어림하여 가장 큰 것과 가장 작은 것을 골라야 한다.",
    concepts: [1, 4],
    pre: [PRE.factorTheorem, PRE.synthetic, PRE.formula],
    prompt: `사차방정식 $@=0$의 실근 가운데 가장 큰 것과 가장 작은 것의 곱을 구하시오.`,
    args: [
      [1, -2, -2, -1],
      [3, 1, 2, 5],
      [-3, 2, 2, -2],
      [5, -1, 0, 4],
      [1, 3, -2, -4],
    ] as [p: number, q: number, b: number, c: number][],
    make(p: number, q: number, b: number, c: number) {
      const quad = [1, b, c];
      const cubic = mulc([2, -p], quad);
      const cs = mulc([1, -q], cubic);
      const one = byTheorem(cs, q);
      const half = p / 2;
      const lead = p > 0 ? `x-${fx(half)}` : `x+${fx(-half)}`;
      const z = quadRoots(1, b, c);
      const m = -b / 2;
      const k = m * m - c;
      const list: Surd[] =
        z.kind === "imaginary"
          ? [
              [q, 0],
              [half, 0],
            ]
          : [
              [q, 0],
              [half, 0],
              [m, 1],
              [m, -1],
            ];
      const sorted = [...list].sort((x, y) => surdV(x, k) - surdV(y, k));
      const [lo, hi] = [sorted[0], sorted[sorted.length - 1]];
      const prod: Surd = [
        lo[0] * hi[0] + lo[1] * hi[1] * k,
        lo[0] * hi[1] + hi[0] * lo[1],
      ];
      const answer = `$${surdT(prod, k)}$`;
      const f = Math.floor(Math.sqrt(k));
      return {
        branch: z.kind === "imaginary" ? "남은 근이 허근" : "남은 근이 무리수",
        slots: [poly(cs)],
        answer,
        steps: [
          one.text,
          `$Q(x)=${poly(cubic)}$라 하면 정수를 넣어서는 $0$이 되지 않으므로, 상수항의 약수를 $2$의 약수로 나눈 수에서 근을 찾는다. 조립제법으로 $Q(x)$를 $${lead}$로 나누면 나머지가 $0$이고 몫이 $${poly(quad.map((x) => 2 * x))}$이므로 $Q(x)=(2x${sgn(-p)})(${poly(quad)})$이고, $x=${fx(half)}$는 근이다.`,
          z.kind === "imaginary"
            ? `$${poly(quad)}=0$의 판별식을 $D$라 하면 $D=${discT(1, b, c)}$로 음수이므로 이 이차방정식은 실근을 가지지 않는다. 그러므로 실근은 $x=${fx(Math.min(q, half))}$, $x=${fx(Math.max(q, half))}$의 둘이다.`
            : `$${poly(quad)}=0$에서 $x=${fx(m)}\\pm\\sqrt{${k}}$이고, $${f}<\\sqrt{${k}}<${f + 1}$이므로 실근을 작은 것부터 늘어놓으면 $${sorted.map((x) => surdT(x, k)).join("<")}$이다.`,
          `따라서 가장 큰 실근과 가장 작은 실근의 곱은 $${front(surdT(hi, k))}\\times ${back(surdT(lo, k))}=${surdT(prod, k)}$이다.`,
        ],
      };
    },
    check([s]) {
      const roots = rootsOf(sideOf(s));
      const re = ascending(reals(roots));
      need(re.length >= 2);
      return res(mul(re[0], re[re.length - 1]), re);
    },
  }),
  spec({
    key: "two-valid-cut-sides-of-rectangle-sheet-box",
    format: "서술형",
    difficulty: "심화상",
    title:
      "직사각형 종이로 만든 상자의 부피에서 구하는 잘라 낸 정사각형의 한 변의 길이",
    ability: "problem_solving",
    plan: "잘라 낸 길이를 미지수로 두어 부피의 삼차방정식을 세우고, 인수정리로 정수인 근을 찾은 뒤 몫의 이차방정식에서 무리수인 근을 구하고, 종이의 짧은 변으로 정해지는 범위에 맞는 근을 모두 고른다.",
    why: "길이의 범위를 짧은 변으로 정해야 하고, 최고차항의 계수가 4인 삼차방정식을 인수정리와 근의 공식으로 풀어야 하며, 무리수인 두 근을 범위의 양 끝과 견주어 하나는 남기고 하나는 버려야 한다.",
    concepts: [1, 5],
    pre: [PRE.volume, PRE.factorTheorem, PRE.formula],
    prompt: `가로의 길이가 $@\\,\\mathrm{cm}$, 세로의 길이가 $@\\,\\mathrm{cm}$인 직사각형 모양의 종이의 네 귀퉁이에서 한 변의 길이가 $x\\,\\mathrm{cm}$인 정사각형을 잘라 내고, 남은 부분을 접어서 뚜껑이 없는 직육면체 모양의 상자를 만들었다. 상자의 부피가 $@\\,\\mathrm{cm}^3$일 때, 가능한 $x$의 값을 모두 구하고, 그 과정을 서술하시오.`,
    args: [
      [8, 10, 3],
      [10, 12, 1],
      [10, 14, 4],
      [10, 16, 3],
      [12, 14, 1],
    ] as [W: number, H: number, x1: number][],
    make(W: number, H: number, x1: number) {
      const V = x1 * (W - 2 * x1) * (H - 2 * x1);
      const cs = [4, -2 * (W + H), W * H, -V];
      const one = byTheorem(cs, x1, "P", true);
      const [, B, C] = one.rest;
      need(B % 8 === 0 && C % 4 === 0, "몫을 4로 묶을 수 없습니다.");
      const m = -B / 8;
      const k = m * m - C / 4;
      const half = W / 2;
      const gap = half - m;
      need(
        k > 0 && k < m * m && gap >= 0 && k > gap * gap,
        "무리수인 근을 범위로 가를 수 없습니다.",
      );
      const lo = `${m}-\\sqrt{${k}}`;
      const hi = `${m}+\\sqrt{${k}}`;
      const loV = m - Math.sqrt(k);
      const list = loV < x1 ? [lo, String(x1)] : [String(x1), lo];
      const answer = orList(list);
      const quad = [1, -2 * m, m * m - k];
      return {
        branch:
          loV < x1
            ? "무리수인 근이 정수인 근보다 작음"
            : "무리수인 근이 정수인 근보다 큼",
        slots: [W, H, V],
        answer,
        steps: [
          [
            `상자의 밑면의 가로와 세로는 $(${W}-2x)\\,\\mathrm{cm}$, $(${H}-2x)\\,\\mathrm{cm}$이고 높이는 $x\\,\\mathrm{cm}$이다. 길이는 모두 양수이므로 $0<x<${fx(half)}$이다.`,
            `밑면의 가로와 세로를 바르게 나타냈으나 $x$의 범위를 짧은 변으로 정하지 못했다.`,
            `$x>0$, $${W}-2x>0$, $${H}-2x>0$을 함께 만족하는 범위를 구해도 된다.`,
            `$x$의 범위를 긴 변으로 정하여 $0<x<${fx(H / 2)}$라 했다. 이 문항에서는 그 범위로 골라도 답이 같지만, 범위를 세우는 이 단계에서 감점한다.`,
          ],
          [
            `부피에서 $x(${W}-2x)(${H}-2x)=${V}$이고, 전개하여 정리하면 $${poly(cs)}=0$이다. $P(x)=${poly(cs)}$라 하면 ${one.text}`,
            `방정식을 바르게 세웠으나 인수정리로 근을 찾지 못했다.`,
            `양변을 $2$로 나눈 식에 인수정리를 써도 된다.`,
            `전개할 때 $x^2$의 계수를 잘못 구했다.`,
          ],
          [
            `$${poly(one.rest)}=4(${poly(quad)})$이므로 $${poly(quad)}=0$에서 근의 공식으로 $x=${lo}$ 또는 $x=${hi}$이다. 따라서 주어진 방정식의 근은 $x=${lo}$ 또는 $x=${x1}$ 또는 $x=${hi}$이다.`,
            `몫의 이차방정식을 세웠으나 두 근 가운데 하나만 바르게 구했다.`,
            `$(x-${m})^2=${k}$로 고쳐 구해도 된다.`,
            `몫을 $4$로 묶지 않고 근의 공식에 넣으면서 분모를 $2$로 썼다.`,
          ],
          [
            `$${k}<${m * m}$이므로 $\\sqrt{${k}}<${m}$이고, ${gap === 0 ? `$0<${lo}<${fx(half)}$` : `$0<${lo}<${m}<${fx(half)}$`}이므로 $x=${lo}$는 범위에 맞는다. ${gap === 0 ? `$${hi}>${fx(half)}$` : `$${k}>${gap * gap}$이므로 $\\sqrt{${k}}>${fx(gap)}$이고, $${hi}>${m}+${fx(gap)}=${fx(half)}$`}이므로 $x=${hi}$이면 밑면의 가로가 음수가 되므로 이 근은 버린다. $x=${x1}$은 $0<${x1}<${fx(half)}$이므로 범위에 맞는다.`,
            `범위에 맞는 근을 하나만 골랐다.`,
            `$\\sqrt{${k}}$의 값을 이웃한 두 정수 사이로 어림하여 범위와 견주어도 된다.`,
            `범위를 살피지 않고 세 근을 모두 답으로 썼다.`,
          ],
          `따라서 가능한 $x$의 값은 ${answer}이다.`,
        ],
      };
    },
    check([W, H, V]) {
      const [w, h] = [Number(W), Number(H)];
      const f = minus(
        times([E("x"), E(`${w}-2x`), E(`${h}-2x`)]),
        n(Number(V)),
      );
      const roots = ascending(reals(rootsOf(f)));
      const good = roots.filter(
        (z) => size(z) > 0 && size(z) < Math.min(w, h) / 2,
      );
      need(good.length === 2);
      const bad = roots.filter((z) => !good.includes(z));
      return res(rootsText(good), [rat(q(Math.min(w, h), 2))], [f], roots, bad);
    },
  }),
  spec({
    key: "cubic-from-values-on-a-line",
    format: "서술형",
    difficulty: "심화상",
    title: "세 점에서의 값이 한 일차식과 같은 삼차식으로 세운 방정식의 근",
    ability: "problem_solving",
    plan: "주어진 세 값이 한 일차식의 값과 같음을 찾아 그 일차식을 뺀 삼차식을 인수정리로 쓰고, 삼차식을 되살려 다시 인수정리로 푼다.",
    why: "세 값이 한 일차식의 값이라는 규칙을 찾아야 하고, 그 일차식을 뺀 식으로 삼차식을 세워야 하며, 세운 방정식을 인수정리로 풀고 남은 이차방정식을 근의 종류에 맞게 풀어야 한다.",
    concepts: [1, 3],
    pre: [PRE.factorTheorem, PRE.remainder, PRE.formula],
    prompt: `최고차항의 계수가 $1$인 삼차식 $P(x)$에 대하여 $P(@)=@$, $P(@)=@$, $P(@)=@$일 때, 방정식 $P(x)=0$의 근을 모두 구하고, 그 과정을 서술하시오.`,
    args: [
      [0, 1, 2, -1, -3],
      [-1, 1, 2, -1, -5],
      [0, 1, 2, -4, 6],
      [-1, 1, 2, -3, 1],
      [-2, 0, 1, -4, -6],
    ] as [a: number, b: number, c: number, m: number, k: number][],
    make(a: number, b: number, c: number, m: number, k: number) {
      const base = mulc(mulc([1, -a], [1, -b]), [1, -c]);
      const cs = base.map((x, i) => x + (i === 2 ? m : i === 3 ? k : 0));
      const t = firstRoot(cs);
      const one = byTheorem(cs, t, "P", true);
      const quad = one.rest;
      const z = quadRoots(1, quad[1], quad[2]);
      const ys = [a, b, c].map((x) => m * x + k);
      const line = `${tm(m, "x", true)}${sgn(k)}`;
      const answer = orList([t, ...z.list]);
      return {
        branch:
          z.kind === "imaginary" ? "나머지 근이 허근" : "나머지 근이 무리수",
        slots: [a, ys[0], b, ys[1], c, ys[2]],
        answer,
        steps: [
          [
            `${[a, b, c].map((x, i) => `$${m}\\times ${wrap(x)}${sgn(k)}=${ys[i]}$`).join(", ")}이므로 주어진 세 값은 일차식 $${line}$에 $x=${a}$, $x=${b}$, $x=${c}$를 넣은 값과 같다.`,
            `세 값의 규칙을 찾았으나 일차식을 바르게 쓰지 못했다.`,
            `두 점을 지나는 직선의 기울기로 일차식을 구한 뒤 나머지 한 값을 확인해도 된다.`,
            `세 값을 그대로 상수로 보아 $P(x)$에서 한 수만 뺐다.`,
          ],
          [
            `$Q(x)=P(x)-(${line})$라 하면 $Q(x)$는 최고차항의 계수가 $1$인 삼차식이고 $Q(${a})=Q(${b})=Q(${c})=0$이므로, 인수정리에 의하여 $Q(x)=${linear([a, b, c])}$이다. 따라서 $P(x)=${linear([a, b, c])}${tm(m, "x")}${sgn(k)}=${poly(cs)}$이다.`,
            `$Q(x)$의 인수는 찾았으나 $P(x)$를 전개하여 바르게 정리하지 못했다.`,
            `$P(x)=x^3+px^2+qx+r$로 놓고 세 값을 넣어 연립방정식을 풀어도 된다.`,
            `$P(x)=${linear([a, b, c])}$로 보아 일차식을 더하지 않았다.`,
          ],
          [
            `${one.text}`,
            `근 $x=${t}$를 찾았으나 조립제법의 몫을 바르게 구하지 못했다.`,
            `상수항의 약수를 차례로 넣어 근을 찾아도 된다.`,
            `조립제법에서 몫의 계수를 잘못 구해 나머지 이차식을 틀리게 썼다.`,
          ],
          [
            z.kind === "imaginary"
              ? quad[1] === 0
                ? `$${poly(quad)}=0$에서 $x^2=${-quad[2]}$이므로 두 허근 ${orList(z.list)}를 가진다.`
                : `$${poly(quad)}=0$의 판별식을 $D$라 하면 $D=${discT(1, quad[1], quad[2])}$로 음수이므로 두 허근 ${orList(z.list)}를 가진다.`
              : quad[1] === 0
                ? `$${poly(quad)}=0$에서 $x^2=${-quad[2]}$이므로 ${orList(z.list)}이다.`
                : `$${poly(quad)}=0$에서 근의 공식으로 ${orList(z.list)}이다.`,
            `이차방정식을 풀었으나 두 근 가운데 하나만 바르게 구했다.`,
            quad[1] === 0
              ? `근의 공식으로 풀어도 된다.`
              : `완전제곱식으로 고쳐 풀어도 된다.`,
            quad[1] === 0
              ? z.kind === "imaginary"
                ? `$x^2=${-quad[2]}$을 만족하는 수가 없다고 하여 허근을 빠뜨렸다.`
                : `$x^2=${-quad[2]}$에서 양의 제곱근만 구했다.`
              : z.kind === "imaginary"
                ? `판별식이 음수라서 근이 없다고 했다.`
                : `근의 공식에서 분모의 $2$를 빠뜨렸다.`,
          ],
          `따라서 방정식 $P(x)=0$의 근은 ${answer}이다.`,
        ],
      };
    },
    check([a, ya, b, yb, c, yc]) {
      const f = E("x^3+px^2+qx+r");
      const eqs = [
        [a, ya],
        [b, yb],
        [c, yc],
      ].map(([x, y]) => minus(put(f, "x", Number(x)), n(Number(y))));
      const [p, q, r] = solve(eqs, ["p", "q", "r"]);
      // 세 값이 놓인 일차식: 앞의 두 점으로 정하고 셋째 점이 그 위에 있는지 본다.
      const [xa, xb, xc] = [a, b, c].map(Number);
      const slope = (Number(yb) - Number(ya)) / (xb - xa);
      const cut = Number(ya) - slope * xa;
      need(slope * xc + cut === Number(yc));
      const line = sumOf([times([n(slope), E("x")]), n(cut)]);
      const P = put(put(put(f, "p", rat(p)), "q", rat(q)), "r", rat(r));
      const roots = rootsOf(P);
      const ra = roots.filter(rational);
      need(ra.length === 1);
      const rest = roots.filter((z) => !rational(z));
      const order = imags(rest).length
        ? byImag(rest)
        : ascending(rest).reverse();
      return res(
        rootsText([ra[0], ...order]),
        [line],
        [P],
        [eq("x", ra[0])],
        order,
      );
    },
  }),
];

/** 곱의 앞 인수: 항이 둘이면 괄호 */
const front = (t: string) => (/[+-]/.test(t.slice(1)) ? `(${t})` : t);
/** 곱의 뒤 인수: 음수이거나 항이 둘이면 괄호 */
const back = (t: string) =>
  t.startsWith("-") || /[+-]/.test(t.slice(1)) ? `(${t})` : t;
