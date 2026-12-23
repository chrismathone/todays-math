/**
 * HC10401 행렬 — 심화상.
 *
 * 두 행렬이 서로 같을 조건에서 얻은 식을 앞 단원의 방정식 · 부등식 · 경우의 수로 끝까지 따진다. 조건의 해석과
 * 경우 나누기가 둘 이상 겹치게 하고, 행렬의 연산은 쓰지 않는다.
 */
import {
  coef,
  E,
  eq,
  int,
  minus,
  n,
  need,
  put,
  res,
  type Sum,
} from "../../check";
import { spec, type HighSpec } from "../../spec";
import { readRoads } from "./check";
import { at, boxed, frT, linT, mat, row, sgn, wrap, wrongs } from "./kit";
import { roadFigure } from "./m01a";
import {
  COMBINATION,
  DISCRIMINANT,
  FACTOR,
  PRODUCT_RULE,
  RANGE_EXTREME,
  SUM_RULE,
  VALUE,
  VIETA,
} from "./names";

/** 분수일 수 있는 값을 검산 쪽 값으로 */
const fr = (v: number): Sum => {
  for (let d = 1; d <= 400; d++) {
    const k = Math.round(v * d);
    if (Math.abs(k / d - v) < 1e-9) return n(k, d);
  }
  throw Error("분수가 아닙니다.");
};
/** 상수인 식의 값 */
const num = (s: Sum) => {
  const v = put(s, "x", 0);
  return Number(int(v));
};
/** 다항식 글. [계수, 차수]를 차수가 높은 것부터. 계수 1은 쓰지 않는다. */
const polyT = (terms: readonly (readonly [number, number])[], x = "x") => {
  const out = terms
    .filter(([c]) => c !== 0)
    .map(([c, e], i) => {
      const body = e === 0 ? "" : e === 1 ? x : `${x}^${e}`;
      const sign = c < 0 ? "-" : i === 0 ? "" : "+";
      const size = Math.abs(c) === 1 && e > 0 ? "" : `${Math.abs(c)}`;
      return `${sign}${size}${body}`;
    })
    .join("");
  return out || "0";
};
const C = (n: number, r: number) => {
  let v = 1;
  for (let t = 0; t < r; t++) v = (v * (n - t)) / (t + 1);
  return v;
};
const frW = (v: number) => (v < 0 ? `(${frT(v)})` : frT(v));
/** 네 성분의 순서: 11, 12, 21, 22 */
const CELLS = [
  [1, 1],
  [1, 2],
  [2, 1],
  [2, 2],
] as const;
const cellIndex = (i: number, j: number) => (i - 1) * 2 + (j - 1);
/** 네 수를 놓는 방법 24가지 */
const PERMS: number[][] = (() => {
  const out: number[][] = [];
  const go = (rest: number[], acc: number[]) => {
    if (!rest.length) out.push(acc);
    rest.forEach((v, t) =>
      go([...rest.slice(0, t), ...rest.slice(t + 1)], [...acc, v]),
    );
  };
  go([0, 1, 2, 3], []);
  return out;
})();
type Chain = readonly (readonly [number, number])[];
const chainT = (chain: Chain) => chain.map(([i, j]) => at("a", i, j)).join("<");
const okChains = (vals: readonly number[], chains: readonly Chain[]) =>
  chains.every((ch) =>
    ch.every(
      ([i, j], t) =>
        t === 0 ||
        vals[cellIndex(ch[t - 1][0], ch[t - 1][1])] < vals[cellIndex(i, j)],
    ),
  );

export const m01c: readonly HighSpec[] = [
  spec({
    key: "equal-cubic-reciprocal-sum",
    format: "객관식",
    difficulty: "심화상",
    title: "삼차식이 나오는 두 행렬의 같을 조건과 y의 값의 합",
    ability: "problem_solving",
    plan: "같은 자리의 성분에서 얻은 삼차방정식을 인수정리로 인수분해하고, 남은 이차방정식의 판별식으로 실근을 가린 뒤 근과 계수의 관계로 y의 값의 합을 구한다.",
    why: "삼차방정식을 인수분해하고, 남은 이차방정식의 근이 실수인지와 중근인지를 따지고, 역수의 합을 근과 계수의 관계로 바꾸어야 한다.",
    concepts: [3],
    pre: [FACTOR, DISCRIMINANT, VIETA],
    prompt: `두 실수 $x$, $y$에 대하여 두 행렬 $A=\\begin{pmatrix}@&xy\\end{pmatrix}$, $B=\\begin{pmatrix}@&@\\end{pmatrix}$가 서로 같을 때, 가능한 모든 $y$의 값의 합은?`,
    args: [
      [2, -5, -2, 12, 0],
      [3, 4, 4, 24, 1],
      [-3, -5, 5, 12, 2],
      [2, -6, 9, 12, 3],
      [-2, 4, -2, 6, 4],
    ] as [r: number, p: number, q: number, k: number, under: number][],
    make(r: number, p: number, q: number, k: number, under: number) {
      // x^3 - v x^2 + u x - w = (x - r)(x^2 + p x + q)
      const v = r - p;
      const u = q - r * p;
      const w = r * q;
      need(
        q !== 0 && r !== 0 && r * r + p * r + q !== 0,
        "근이 겹치거나 0인 근이 있습니다.",
      );
      const D = p * p - 4 * q;
      const left = polyT([
        [1, 3],
        [u, 1],
      ]);
      const right = polyT([
        [v, 2],
        [w, 0],
      ]);
      const rest = D > 0 ? (k * -p) / q : D === 0 ? (2 * k) / -p : 0;
      const ans = k / r + rest;
      need(Number.isInteger(ans), "답이 정수가 아닙니다.");
      const quad = polyT([
        [1, 2],
        [p, 1],
        [q, 0],
      ]);
      const cubic = polyT([
        [1, 3],
        [-v, 2],
        [u, 1],
        [-w, 0],
      ]);
      const caseT =
        D > 0
          ? `이차방정식 $${quad}=0$의 판별식은 $D=${wrap(p)}^2-4\\times ${wrap(q)}=${D}>0$이므로 서로 다른 두 실근 $\\alpha$, $\\beta$를 갖고, 근과 계수의 관계에서 $\\alpha+\\beta=${-p}$, $\\alpha\\beta=${q}$이다. 이 두 근은 $0$도 $${r}$도 아니다.`
          : D === 0
            ? `이차방정식 $${quad}=0$의 판별식은 $D=${wrap(p)}^2-4\\times ${wrap(q)}=0$이므로 중근 $x=${frT(-p / 2)}$를 갖는다. 중근은 $x$의 값 하나이다.`
            : `이차방정식 $${quad}=0$의 판별식은 $D=${wrap(p)}^2-4\\times ${wrap(q)}=${D}<0$이므로 이 방정식의 근은 허근이고, $x$는 실수이므로 이 근은 될 수 없다.`;
      /** k를 정수 t로 나눈 분수. 분모는 양수로 쓴다. */
      const divT = (t: number) =>
        `${t < 0 ? "-" : ""}\\frac{${k}}{${Math.abs(t)}}`;
      const sumT =
        D > 0
          ? `가능한 $y$의 값은 $${divT(r)}$, $\\frac{${k}}{\\alpha}$, $\\frac{${k}}{\\beta}$이고, 그 합은 $${divT(r)}+${k}\\times \\frac{\\alpha+\\beta}{\\alpha\\beta}=${frT(k / r)}+${k}\\times ${frW(-p / q)}=${ans}$이다.`
          : D === 0
            ? `가능한 $y$의 값은 $x=${r}$일 때 $${frT(k / r)}$, $x=${frT(-p / 2)}$일 때 $${frT(rest)}$이고, 그 합은 $${ans}$이다.`
            : `가능한 $x$의 값은 $${r}$뿐이므로 $y$의 값은 $${divT(r)}=${ans}$ 하나이다.`;
      const list: [number, string][] = [
        [
          (k * u) / w,
          D === 0
            ? "중근을 두 번 세어 삼차방정식의 세 근의 역수의 합을 근과 계수의 관계로 구했다."
            : "허근을 가리지 않고 삼차방정식의 세 근의 역수의 합을 근과 계수의 관계로 구했다.",
        ],
        [k / r, `이차방정식 $${quad}=0$의 근을 빠뜨리고 $x=${r}$만 생각했다.`],
        [
          -k / r + rest,
          `인수정리로 찾은 근의 부호를 바꾸어 $x=${-r}$로 보았다.`,
        ],
        [
          r + (D > 0 ? -p : D === 0 ? -p / 2 : 0),
          "$y$의 값 대신 $x$의 값을 더했다.",
        ],
        [
          k * r + (D > 0 ? k * -p : D === 0 ? (k * -p) / 2 : 0),
          `$xy=${k}$에서 $y=${k}x$로 잘못 옮겼다.`,
        ],
      ];
      if (D > 0) {
        list.push([
          k / r + (k * p) / q,
          "근과 계수의 관계에서 두 근의 합의 부호를 잘못 썼다.",
        ]);
        list.push([
          k / r + k / -p,
          "$\\frac{1}{\\alpha}+\\frac{1}{\\beta}$를 $\\frac{1}{\\alpha+\\beta}$로 계산했다.",
        ]);
      }
      if (D === 0) list.push([k / r + 2 * rest, "중근을 두 번 세어 더했다."]);
      return {
        branch:
          D > 0
            ? "남은 이차방정식이 서로 다른 두 실근"
            : D === 0
              ? "남은 이차방정식이 중근"
              : "남은 이차방정식이 허근",
        slots: [left, right, k],
        answer: `$${ans}$`,
        steps: [
          `같은 자리의 성분끼리 같으므로 $${left}=${right}$, $xy=${k}$이다.`,
          `$xy=${k}$에서 $x\\neq 0$이고 $y=\\frac{${k}}{x}$이다.`,
          `$${cubic}=0$에 $x=${r}$를 넣으면 성립하므로 인수정리에 따라 $(x${sgn(-r)})(${quad})=0$이다.`,
          caseT,
          sumT,
          `따라서 가능한 모든 $y$의 값의 합은 $${ans}$이다.`,
        ],
        wrong: wrongs(ans, list, under),
      };
    },
    check([left, right, k]) {
      const d = minus(E(left), E(right));
      const c = [3, 2, 1, 0].map((e) => num(coef(d, "x", e)));
      need(c[0] === 1, "삼차방정식이 아닙니다.");
      const f = (x: number) => ((x + c[1]) * x + c[2]) * x + c[3];
      const K = int(E(k));
      // 정수근을 찾아 나누고 남은 이차식의 실근을 구한다.
      const lim = Math.abs(c[3]);
      const r = [...Array(2 * lim + 1).keys()]
        .map((t) => t - lim)
        .find((t) => t !== 0 && f(t) === 0);
      need(r !== undefined, "정수근이 없습니다.");
      const p = c[1] + r!;
      const q = c[2] + r! * p;
      const roots = new Set<number>([r!]);
      const D = p * p - 4 * q;
      if (D >= 0)
        for (const s of [1, -1]) roots.add((-p + s * Math.sqrt(D)) / 2);
      need(![...roots].some((x) => Math.abs(x) < 1e-9), "0인 근이 있습니다.");
      const sum = [...roots].reduce((t, x) => t + K / x, 0);
      const integerRoots = [...roots].filter(
        (x) => Math.abs(x - Math.round(x)) < 1e-9,
      );
      return res(
        fr(Math.round(sum * 1e6) / 1e6),
        integerRoots.map((x) => eq("", Math.round(x))),
      );
    },
  }),
  spec({
    key: "formula-statements-parameter",
    format: "객관식",
    difficulty: "심화상",
    title: "상수가 든 식으로 정한 성분에 대한 참과 거짓",
    ability: "reasoning",
    plan: "성분을 상수 k의 식으로 나타내어, 두 성분의 차가 k에 관계없는지, 모든 성분의 합이 양수가 되는 자연수의 개수가 몇인지 각각 따진다.",
    why: "두 성분의 차에서 k가 지워지는지를 식으로 보이고, 여섯 성분의 합에서 행과 열의 번호가 몇 번씩 더해지는지 세고, 부등식의 등호를 따져 자연수를 세어야 한다.",
    concepts: [2],
    pre: [VALUE, "m2-02-03-c5"],
    prompt: `$2\\times 3$ 행렬 $A$의 $(i, j)$ 성분 $a_{ij}$가 $a_{ij}=@$일 때, <보기>에서 옳은 것만을 있는 대로 고른 것은? (단, $k$는 실수이다.)\n\n<보기>\nㄱ. $k$의 값에 관계없이 $a_{12}=a_{21}$이다.\nㄴ. 행렬 $A$의 모든 성분의 합이 양수가 되도록 하는 자연수 $k$의 개수는 $@$이다.\nㄷ. $k$의 값에 관계없이 $a_{13}<a_{22}$이다.`,
    args: [
      [1, 0, true, 4],
      [1, 2, false, 1],
      [-1, 8, true, 5],
      [0, 4, false, 3],
      [2, -3, true, 2],
    ] as [alpha: number, beta: number, honest: boolean, place: number][],
    make(alpha: number, beta: number, honest: boolean, place: number) {
      const jT =
        alpha === 0
          ? ""
          : alpha === 1
            ? "+j^2"
            : alpha === -1
              ? "-j^2"
              : `${sgn(alpha)}j^2`;
      const text = `i^2${jT}-k(i+j)${beta ? sgn(beta) : ""}`;
      const a = (i: number, j: number) =>
        [i * i + alpha * j * j + beta, i + j] as const;
      const cT = (i: number, j: number) => {
        const [c, s] = a(i, j);
        return `${c}-${s}k`;
      };
      const d1 = a(1, 2)[0] - a(2, 1)[0];
      const d2 = a(1, 3)[0] - a(2, 2)[0];
      const S0 = 15 + 28 * alpha + 6 * beta;
      const count = (S: number, per: number) => {
        let t = 0;
        while (S - per * (t + 1) > 0) t++;
        return t;
      };
      const real = count(S0, 21);
      const slip = count(S0, 9);
      need(real !== slip, "흔한 오류로 센 값이 같습니다.");
      const c = honest ? real : slip;
      // 잘못 판단한 계산이 실제로 반대의 판단을 내는지 확인한다.
      const swapD2 = 9 + alpha - (4 + 4 * alpha);
      const flatD2 = 1 + 3 * alpha - (4 + 2 * alpha);
      if (d2 < 0) need(swapD2 >= 0, "ㄷ의 잘못된 판단이 같은 결론을 냅니다.");
      else need(flatD2 < 0, "ㄷ의 잘못된 판단이 같은 결론을 냅니다.");
      const claims: [string, boolean, string, string][] = [
        [
          "",
          d1 === 0,
          `$a_{12}=${cT(1, 2)}$, $a_{21}=${cT(2, 1)}$이므로 $a_{12}-a_{21}=${d1}$이다.`,
          d1 === 0
            ? "ㄱ에서 $-k(i+j)$를 $-ki+j$로 잘못 풀어 $a_{12}$와 $a_{21}$이 다르다고 판단했다."
            : "ㄱ에서 $a_{12}$와 $a_{21}$의 $k$의 계수가 같은 것만 보고 옳다고 판단했다.",
        ],
        [
          "",
          honest,
          `모든 성분의 합은 $i^2$이 $1$, $4$로 세 번씩, $j^2$이 $1$, $4$, $9$로 두 번씩 더해지고, $i+j$의 합은 $3\\times (1+2)+2\\times (1+2+3)=21$이므로 $${S0}-21k$이다. $${S0}-21k>0$에서 $k<${frT(S0 / 21)}$이므로 자연수 $k$의 개수는 $${real}$이다.${honest ? "" : ` 이것은 $${c}$와 다르다.`}`,
          honest
            ? `ㄴ에서 $i+j$의 합을 $(1+2)+(1+2+3)=9$로 세어 자연수 $k$의 개수를 $${slip}$로 구하고 옳지 않다고 판단했다.`
            : `ㄴ에서 $i+j$의 합을 $(1+2)+(1+2+3)=9$로 세어 자연수 $k$의 개수를 $${slip}$로 구하고 옳다고 판단했다.`,
        ],
        [
          "",
          d2 < 0,
          `$a_{13}=${cT(1, 3)}$, $a_{22}=${cT(2, 2)}$이므로 $a_{13}-a_{22}=${d2}$이고, $k$가 지워진다.`,
          d2 < 0
            ? "ㄷ에서 $a_{13}$에 $i=3$, $j=1$을 넣어 옳지 않다고 판단했다."
            : "ㄷ에서 $a_{13}$을 구할 때 $j^2$ 대신 $j$를 넣어 옳다고 판단했다.",
        ],
      ];
      const { answer, wrong } = boxed(claims, place);
      return {
        branch: honest ? "ㄴ의 개수가 맞음" : "ㄴ의 개수가 틀림",
        slots: [text, c],
        answer,
        steps: [
          `$a_{ij}$에 행과 열의 번호를 넣으면 각 성분은 $k$의 일차식이다.`,
          ...claims.map(
            (cl, t) =>
              `${"ㄱㄴㄷ"[t]}. ${cl[2]} 그러므로 ${"ㄱㄴㄷ"[t]}은 ${cl[1] ? "옳다" : "옳지 않다"}.`,
          ),
          `옳은 것은 ${answer}이다.`,
        ],
        wrong,
      };
    },
    check([text, c]) {
      const cell = (i: number, j: number) =>
        E(text.replace(/i/g, `(${i})`).replace(/j/g, `(${j})`));
      const at0 = (s: Sum, k: number) => int(put(s, "k", k));
      const d1 = minus(cell(1, 2), cell(2, 1));
      const d2 = minus(cell(1, 3), cell(2, 2));
      const okA = at0(d1, 0) === 0 && at0(d1, 1) === 0;
      const okC = at0(d2, 0) === at0(d2, 1) && at0(d2, 0) < 0;
      let total: Sum = new Map();
      for (let i = 1; i <= 2; i++)
        for (let j = 1; j <= 3; j++)
          total = minus(total, minus(new Map(), cell(i, j)));
      need(
        at0(total, 1) < at0(total, 0),
        "모든 성분의 합이 k가 커질수록 작아지지 않습니다.",
      );
      let real = 0;
      while (at0(total, real + 1) > 0) real++;
      const okB = real === int(E(`${c}`));
      return res(
        ["ㄱ", "ㄴ", "ㄷ"].filter((_x, t) => [okA, okB, okC][t]).join(", "),
        [eq("a_{12}-a_{21}", at0(d1, 0))],
        [eq("", total), eq("", int(E(`${c}`)))],
        [eq("a_{13}-a_{22}", at0(d2, 0))],
      );
    },
  }),
  spec({
    key: "ordered-distinct-entries-count",
    format: "단답형",
    difficulty: "심화상",
    title: "성분의 크기 조건을 만족시키는 행렬의 개수",
    ability: "problem_solving",
    plan: "네 성분에 쓸 서로 다른 네 수를 먼저 고르고, 고른 네 수를 크기 조건에 맞게 놓는 방법을 세어 곱의 법칙으로 곱한다.",
    why: "조건이 수의 크기의 차례만 정한다는 것을 보고 수를 고르는 일과 놓는 일을 나누어야 하고, 놓는 방법은 조건마다 따로 따져야 한다.",
    concepts: [1],
    pre: [COMBINATION, PRODUCT_RULE],
    prompt: `성분이 모두 집합 $\\{@\\}$의 원소이고 네 성분이 서로 다른 $2\\times 2$ 행렬 $A$ 가운데 $@$이고 $@$인 것의 개수를 구하시오. (단, $a_{ij}$는 행렬 $A$의 $(i, j)$ 성분이다.)`,
    args: [
      [
        6,
        [
          [
            [1, 1],
            [1, 2],
          ],
          [
            [1, 1],
            [2, 1],
            [2, 2],
          ],
        ],
      ],
      [
        7,
        [
          [
            [1, 1],
            [1, 2],
            [2, 2],
          ],
          [
            [1, 1],
            [2, 1],
            [2, 2],
          ],
        ],
      ],
      [
        5,
        [
          [
            [2, 2],
            [1, 1],
          ],
          [
            [1, 2],
            [2, 1],
          ],
        ],
      ],
      [
        8,
        [
          [
            [1, 1],
            [1, 2],
            [2, 1],
          ],
          [
            [2, 2],
            [1, 2],
          ],
        ],
      ],
      [
        9,
        [
          [
            [2, 1],
            [1, 2],
            [2, 2],
          ],
          [
            [2, 2],
            [1, 1],
          ],
        ],
      ],
    ] as [n: number, chains: Chain[]][],
    make(n: number, chains: Chain[]) {
      const fits = PERMS.filter((p) => okChains(p, chains));
      const L = fits.length;
      const pick = C(n, 4);
      const v = pick * L;
      const names = ["p", "q", "r", "s"];
      const listT = fits
        .map((p) => `$(${p.map((t) => names[t]).join(", ")})$`)
        .join(", ");
      // 가장 작은 수가 놓일 자리가 하나로 정해지는가
      const mins = new Set(fits.map((p) => p.indexOf(0)));
      return {
        branch:
          mins.size === 1
            ? "가장 작은 수의 자리가 정해짐"
            : "가장 작은 수의 자리가 정해지지 않음",
        slots: [
          n <= 6
            ? Array.from({ length: n }, (_, t) => t + 1).join(", ")
            : `1, 2, 3, \\cdots, ${n}`,
          ...chains.map(chainT),
        ],
        answer: `$${v}$`,
        steps: [
          `네 성분은 $1$부터 $${n}$까지의 자연수 가운데 서로 다른 네 수이므로, 먼저 네 수를 고르는 방법의 수는 $_{${n}}\\mathrm{C}_{4}=${pick}$이다.`,
          `고른 네 수를 작은 것부터 $p<q<r<s$라 하면, 조건은 성분의 크기의 차례만 정하므로 네 수를 놓는 방법의 수는 어떤 네 수를 골라도 같다.`,
          mins.size === 1
            ? `조건에서 $${at("a", CELLS[[...mins][0]][0], CELLS[[...mins][0]][1])}$는 다른 성분보다 작아야 하므로 $p$를 놓고, 나머지 세 수를 조건에 맞게 놓는다.`
            : `조건에서 가장 작은 수 $p$가 놓일 수 있는 자리가 둘 이상이므로 놓는 방법을 모두 적어 본다.`,
          `$(a_{11}, a_{12}, a_{21}, a_{22})$로 적으면 조건을 만족시키는 것은 ${listT}의 $${L}$가지이다.`,
          `따라서 곱의 법칙에 따라 구하는 행렬의 개수는 $${pick}\\times ${L}=${v}$이다.`,
        ],
      };
    },
    check([set, first, second]) {
      const cond = `${first},${second}`;
      const nums = set
        .split(",")
        .map((t) => t.trim())
        .filter((t) => t !== "\\cdots")
        .map((t) => int(E(t)));
      need(
        nums[0] === 1 && nums.every((v, t) => t === 0 || v > nums[t - 1]),
        "집합을 읽을 수 없습니다.",
      );
      const N = nums.at(-1)!;
      need(
        set.includes("\\cdots")
          ? nums.length === 4 && nums.slice(0, 3).join() === "1,2,3"
          : nums.length === N,
        "집합을 읽을 수 없습니다.",
      );
      const chains = cond
        .split(",")
        .map((part) =>
          [...part.matchAll(/a_\{(\d)(\d)\}/g)].map(
            ([, i, j]) => [Number(i), Number(j)] as const,
          ),
        );
      need(
        chains.every((ch) => ch.length >= 2),
        "조건을 읽을 수 없습니다.",
      );
      let v = 0;
      for (let a = 1; a <= N; a++)
        for (let b = 1; b <= N; b++)
          for (let c = 1; c <= N; c++)
            for (let d = 1; d <= N; d++) {
              if (new Set([a, b, c, d]).size < 4) continue;
              if (okChains([a, b, c, d], chains)) v++;
            }
      return res(v, [eq(`_{${N}}\\mathrm{C}_{4}`, C(N, 4))]);
    },
  }),
  spec({
    key: "equal-pairs-count-sum",
    format: "단답형",
    difficulty: "심화상",
    title: "두 행렬이 같게 되는 순서쌍의 개수의 합",
    ability: "problem_solving",
    plan: "같은 자리의 성분에서 한 문자를 없애 이차방정식을 만들고, 판별식의 부호에 따라 순서쌍의 개수를 0, 1, 2로 나누어 범위 안의 정수 k마다 더한다.",
    why: "순서쌍의 개수가 이차방정식의 서로 다른 실근의 개수와 같음을 보이고, 판별식을 k의 이차부등식으로 풀어 경계에서 중근이 되는 경우를 따로 세어야 한다.",
    concepts: [3],
    pre: [DISCRIMINANT, "h1-02-26-c1"],
    prompt: `실수 $k$에 대하여 두 행렬 $A=\\begin{pmatrix}x-y&xy\\end{pmatrix}$, $B=\\begin{pmatrix}k&@\\end{pmatrix}$가 서로 같도록 하는 두 실수 $x$, $y$의 순서쌍 $(x, y)$의 개수를 $f(k)$라 하자. $-@\\leq k\\leq @$인 모든 정수 $k$에 대하여 $f(k)$의 값의 합을 구하시오.`,
    args: [
      [1, 0, 5],
      [-1, -3, 6],
      [2, -1, 9],
      [0, -4, 8],
      [1, -5, 8],
    ] as [m: number, c: number, M: number][],
    make(m: number, c: number, M: number) {
      const B = m === 0 ? `${c}` : linT([m, 0, c], "k");
      const D = (k: number) => k * k + 4 * m * k + 4 * c;
      const f = (k: number) => (D(k) > 0 ? 2 : D(k) === 0 ? 1 : 0);
      const ks = Array.from({ length: 2 * M + 1 }, (_, t) => t - M);
      const v = ks.reduce((s, k) => s + f(k), 0);
      const disc = m * m - c;
      need(disc > 0, "판별식이 항상 양수입니다.");
      const root = Math.sqrt(disc);
      const lo = -2 * m - 2 * root;
      const hi = -2 * m + 2 * root;
      const exact = Number.isInteger(root);
      const two = ks.filter((k) => D(k) > 0);
      const one = ks.filter((k) => D(k) === 0);
      const Dt = polyT(
        [
          [1, 2],
          [4 * m, 1],
          [4 * c, 0],
        ],
        "k",
      );
      const factorT =
        hi === 0
          ? `k(k${sgn(-lo)})`
          : lo === 0
            ? `k(k${sgn(-hi)})`
            : `(k${sgn(-lo)})(k${sgn(-hi)})`;
      const rangeT = exact
        ? `$${Dt}=${factorT}$이므로 $k<${lo}$ 또는 $k>${hi}$이면 $D>0$, $k=${lo}$ 또는 $k=${hi}$이면 $D=0$, $${lo}<k<${hi}$이면 $D<0$이다.`
        : `$${Dt}=0$의 근은 $k=${-2 * m}\\pm 2\\sqrt{${disc}}$이고 $${Math.floor(2 * root)}<2\\sqrt{${disc}}<${Math.floor(2 * root) + 1}$이므로, 정수 $k$에 대하여 $D=0$인 경우는 없고 $k\\leq ${Math.floor(lo)}$ 또는 $k\\geq ${Math.ceil(hi)}$이면 $D>0$, $${Math.ceil(lo)}\\leq k\\leq ${Math.floor(hi)}$이면 $D<0$이다.`;
      const listT = (list: number[]) =>
        list.length ? list.map((k) => `$${k}$`).join(", ") : "없";
      /** 우변을 좌변으로 옮긴 항 */
      const moved = (() => {
        if (m === 0) return sgn(-c);
        const s = linT([-m, 0, -c], "k");
        return s.startsWith("-") ? s : `+${s}`;
      })();
      return {
        branch: exact ? "경계가 정수" : "경계가 무리수",
        slots: [B, M, M],
        answer: `$${v}$`,
        steps: [
          `두 행렬이 같으므로 $x-y=k$, $xy=${B}$이다.`,
          `$y=x-k$를 대입하면 $x(x-k)=${B}$, 곧 $x^2-kx${moved}=0$이다. 이 방정식의 실근 $x$마다 $y$가 하나씩 정해지므로 $f(k)$는 이 이차방정식의 서로 다른 실근의 개수이다.`,
          `판별식을 $D$라 하면 $D=k^2+${/^[a-z]$/.test(B) ? `4${B}` : /^-?\d+$/.test(B) ? `4\\times ${wrap(Number(B))}` : `4(${B})`}=${Dt}$이다.`,
          rangeT,
          `$${-M}\\leq k\\leq ${M}$인 정수 $k$ 가운데 $f(k)=2$인 것은 ${listT(two)}의 $${two.length}$개이고, ${one.length ? `$f(k)=1$인 것은 ${listT(one)}의 $${one.length}$개이다.` : "$f(k)=1$인 것은 없다."} 나머지 정수 $k$에서는 $f(k)=0$이다.`,
          `따라서 구하는 값은 $2\\times ${two.length}+1\\times ${one.length}=${v}$이다.`,
        ],
      };
    },
    check([B, lo, hi]) {
      const g = E(B);
      const ks = [-int(E(lo)), 0, int(E(hi))];
      let v = 0;
      for (let k = ks[0]; k <= ks[2]; k++) {
        // x^2 - kx - B(k) = 0 의 서로 다른 실근의 개수
        const b = int(put(g, "k", k));
        const D = k * k + 4 * b;
        v += D > 0 ? 2 : D === 0 ? 1 : 0;
      }
      return res(v, [eq("D", E(`k^2+4(${B})`))]);
    },
  }),
  spec({
    key: "roads-balanced-count",
    format: "서술형",
    difficulty: "심화상",
    title: "길을 더 놓아 행과 열의 합을 맞추는 방법의 수",
    ability: "problem_solving",
    plan: "그림에서 행렬을 읽고, 길을 놓은 뒤의 행의 합과 열의 합을 전체 길의 수로 구한 다음, 마을과 정류장마다 더 놓을 길의 수를 맞추는 방법을 센다.",
    why: "행의 합과 열의 합이 같아야 하는 값을 전체 길의 수에서 구해야 하고, 한 행을 정하면 다른 행이 정해지는 것을 보고 열마다 상한이 있는 경우를 세어야 한다.",
    concepts: [1, 4],
    pre: [SUM_RULE, "m1-03-13-c5"],
    figure: { only: "마을과 정류장을 잇는 길" },
    prompt: `다음 그림은 두 마을 $\\mathrm{@}$, $\\mathrm{@}$와 세 정류장 $\\mathrm{A}$, $\\mathrm{B}$, $\\mathrm{C}$ 사이에 놓인 길을 선으로 나타낸 것이다. $i$번째 마을과 $j$번째 정류장을 잇는 길의 개수를 $(i, j)$ 성분으로 하는 행렬을 $M$이라 하자. 마을과 정류장을 잇는 길 $@$개를 새로 놓아 행렬 $M$의 두 행의 성분의 합이 서로 같고, 세 열의 성분의 합도 모두 같게 하려고 한다. 길을 놓는 방법의 수를 구하고, 그 과정을 서술하시오. (단, 마을과 정류장은 위에 적은 차례로 세고, 새 길은 마을 하나와 정류장 하나를 잇는다. 이미 길이 있는 마을과 정류장 사이에도 새 길을 놓을 수 있고, 같은 마을과 정류장 사이에 새 길을 둘 이상 놓을 수 있으며, 길을 놓는 순서는 생각하지 않는다.)`,
    args: [
      [
        [
          [1, 0, 1],
          [0, 0, 1],
        ],
        ["P", "Q"],
        9,
      ],
      [
        [
          [1, 1, 0],
          [0, 1, 0],
        ],
        ["D", "P"],
        15,
      ],
      [
        [
          [0, 1, 0],
          [1, 0, 1],
        ],
        ["Q", "D"],
        9,
      ],
      [
        [
          [1, 0, 0],
          [0, 0, 1],
        ],
        ["Q", "P"],
        4,
      ],
      [
        [
          [1, 1, 1],
          [0, 1, 0],
        ],
        ["D", "Q"],
        8,
      ],
    ] as [m: number[][], towns: string[], n: number][],
    make(m: number[][], towns: string[], n: number) {
      const stops = ["A", "B", "C"];
      const rs = m.map((r) => r.reduce((a, b) => a + b, 0));
      const cs = [0, 1, 2].map((j) => m[0][j] + m[1][j]);
      const T = rs[0] + rs[1];
      need((T + n) % 6 === 0, "행과 열의 합을 맞출 수 없습니다.");
      const R = (T + n) / 2;
      const Cc = (T + n) / 3;
      const rn = rs.map((r) => R - r);
      const cn = cs.map((c) => Cc - c);
      need(
        [...rn, ...cn].every((x) => x >= 0),
        "모자라는 곳이 없습니다.",
      );
      // 첫째 마을에 놓을 길 (x1, x2, x3)
      const ways: number[][] = [];
      for (let x1 = 0; x1 <= cn[0]; x1++)
        for (let x2 = 0; x2 <= cn[1]; x2++) {
          const x3 = rn[0] - x1 - x2;
          if (x3 >= 0 && x3 <= cn[2]) ways.push([x1, x2, x3]);
        }
      const v = ways.length;
      need(v >= 2, "방법이 하나뿐입니다.");
      const free = C(rn[0] + 2, 2);
      need(free !== v, "상한이 쓰이지 않습니다.");
      const byX1 = [...new Set(ways.map((w) => w[0]))].map(
        (x1) => [x1, ways.filter((w) => w[0] === x1).length] as const,
      );
      need(cn[0] > 0, "첫 정류장에 놓을 길이 없습니다.");
      const zero = [0, 1, 2].filter((j) => cn[j] === 0);
      const live = [0, 1, 2].filter((j) => cn[j] > 0);
      const swapR = (T + n) / 3;
      const swapC = (T + n) / 2;
      return {
        branch:
          cn.filter((c) => c < rn[0]).length >= 2
            ? "상한이 둘 이상의 정류장에서 걸림"
            : "상한이 한 정류장에서만 걸림",
        slots: [...towns, n],
        answer: `$${v}$`,
        figure: roadFigure(m, towns, stops),
        steps: [
          `그림에서 길의 개수를 읽으면 $M=${mat(m)}$이고, 길은 모두 $${T}$개이다.`,
          row(
            `새 길을 놓으면 길은 모두 $${T}+${n}=${T + n}$개이고, 두 행의 합이 같으므로 각 행의 합은 $${T + n}\\div 2=${R}$, 세 열의 합이 같으므로 각 열의 합은 $${T + n}\\div 3=${Cc}$이다.`,
            "행의 합과 열의 합 가운데 하나만 바르게 구했다.",
            [
              `행의 합을 $R$, 열의 합을 $C$라 하면 $2R=3C=${T + n}$에서 같은 값을 얻는다.`,
              `${R};${Cc}`,
            ],
            [
              `행이 $3$개, 열이 $2$개라고 보아 행의 합을 $${swapR}$, 열의 합을 $${swapC}$로 구했다.`,
              `${swapR};${swapC}`,
            ],
            `${R};${Cc}`,
          ),
          `따라서 마을 $\\mathrm{${towns[0]}}$, $\\mathrm{${towns[1]}}$에 새로 이을 길은 $${rn[0]}$개, $${rn[1]}$개이고, 정류장 $\\mathrm{A}$, $\\mathrm{B}$, $\\mathrm{C}$에 새로 이을 길은 $${cn[0]}$개, $${cn[1]}$개, $${cn[2]}$개이다.`,
          `마을 $\\mathrm{${towns[0]}}$에서 세 정류장으로 놓는 새 길을 $x_1$개, $x_2$개, $x_3$개라 하면 ${
            zero.length
              ? `정류장 ${zero.map((j) => `$\\mathrm{${stops[j]}}$`).join(", ")}에는 새 길을 놓지 않으므로 ${zero.map((j) => `$x_${j + 1}=0$`).join(", ")}이고, `
              : ""
          }마을 $\\mathrm{${towns[1]}}$에서 정류장 ${live.map((j) => `$\\mathrm{${stops[j]}}$`).join(", ")}로 놓는 길은 ${live.map((j) => `$${cn[j]}-x_${j + 1}$개`).join(", ")}로 정해진다. 따라서 $${live.map((j) => `x_${j + 1}`).join("+")}=${rn[0]}$, ${live.map((j) => `$0\\leq x_${j + 1}\\leq ${cn[j]}$`).join(", ")}인 정수 ${live.map((j) => `$x_${j + 1}$`).join(", ")}을 세면 된다.`,
          row(
            `${byX1.map(([x1, c]) => `$x_1=${x1}$일 때 $${c}$가지`).join(", ")}이므로 방법의 수는 $${byX1.map(([, c]) => c).join("+")}=${v}$이다.`,
            "정류장마다 놓을 수 있는 길의 수의 상한을 따졌으나 일부 경우를 빠뜨렸다.",
            [
              `$x_1+x_2+x_3=${rn[0]}$인 음이 아닌 정수의 순서쌍 $${free}$개에서 상한을 넘는 것을 빼어도 $${v}$이다.`,
              v,
            ],
            [
              `정류장마다의 상한을 생각하지 않고 $x_1+x_2+x_3=${rn[0]}$인 순서쌍을 모두 세었다.`,
              free,
            ],
            v,
          ),
          `따라서 길을 놓는 방법의 수는 $${v}$이다.`,
        ],
      };
    },
    check(slots, _f, _c, _g, figure) {
      const [t1, t2, nT] = slots;
      const r = readRoads(figure);
      const stops = ["A", "B", "C"];
      need(
        r.names.length === 5 &&
          [t1, t2, ...stops].every((x) => r.names.includes(x)),
        "마을과 정류장의 이름이 다릅니다.",
      );
      const m = [t1, t2].map((t) => stops.map((p) => r.roads(t, p)));
      const n = int(E(nT));
      // 새 길의 수를 칸마다 정해 본다.
      let v = 0;
      const total = m.flat().reduce((a, b) => a + b, 0) + n;
      for (let a = 0; a <= n; a++)
        for (let b = 0; a + b <= n; b++)
          for (let c = 0; a + b + c <= n; c++)
            for (let d = 0; a + b + c + d <= n; d++)
              for (let e = 0; a + b + c + d + e <= n; e++) {
                const f = n - a - b - c - d - e;
                const x = [
                  [a, b, c],
                  [d, e, f],
                ].map((row2, i) => row2.map((y, j) => y + m[i][j]));
                const rows = x.map((rr) => rr.reduce((s, y) => s + y, 0));
                const cols = [0, 1, 2].map((j) => x[0][j] + x[1][j]);
                if (rows[0] === rows[1] && cols.every((y) => y === cols[0]))
                  v++;
              }
      need(v > 0, "방법이 없습니다.");
      return {
        ...res(v, [eq("", total / 2), eq("", total / 3)], [v]),
        drawn: { dots: r.dots, lines: r.lines },
      };
    },
  }),
  spec({
    key: "equal-sum-product-extreme",
    format: "서술형",
    difficulty: "심화상",
    title: "두 수의 합과 곱이 정해진 행렬의 같을 조건과 최솟값",
    ability: "problem_solving",
    plan: "같은 자리의 성분에서 두 수의 합과 곱을 얻어 두 수를 근으로 하는 이차방정식을 세우고, 실근 조건으로 k의 범위를 구한 뒤 그 범위에서 x^2+y^2의 최솟값을 찾는다.",
    why: "두 수가 실수라는 조건을 판별식으로 바꾸어 k의 범위를 얻어야 하고, x^2+y^2을 k의 이차식으로 나타낸 뒤 꼭짓점이 범위 안에 있는지 따져야 한다.",
    concepts: [3],
    pre: [VIETA, DISCRIMINANT, RANGE_EXTREME],
    prompt: `두 실수 $x$, $y$와 실수 $k$에 대하여 두 행렬 $A=\\begin{pmatrix}x+y&xy\\end{pmatrix}$, $B=\\begin{pmatrix}2k&@\\end{pmatrix}$가 서로 같을 때, $x^2+y^2$의 최솟값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [-2, 3],
      [1, 2],
      [-4, 1],
      [-3, 4],
      [2, 5],
    ] as [r1: number, r2: number][],
    make(r1: number, r2: number) {
      // k^2 - (pk + c) = (k - r1)(k - r2)
      const p = r1 + r2;
      const c = -r1 * r2;
      const B = p === 0 ? `${c}` : linT([p, 0, c], "k");
      const F = (k: number) => 4 * k * k - 2 * p * k - 2 * c;
      const h = p / 4;
      const inside = h > r1 && h < r2;
      const ends = [F(r1), F(r2)];
      const best = inside ? Math.min(...ends) : F(h);
      const at2 = inside ? (ends[0] <= ends[1] ? r1 : r2) : h;
      need(ends[0] !== ends[1] || !inside, "두 끝의 값이 같습니다.");
      const FT = polyT(
        [
          [4, 2],
          [-2 * p, 1],
          [-2 * c, 0],
        ],
        "k",
      );
      const vtx = `4\\left(k${h === 0 ? "" : h > 0 ? `-${frT(h)}` : `+${frT(-h)}`}\\right)^2${sgn(F(h)).replace(/(\d+(\.\d+)?)/, (x) => frT(Number(x)))}`;
      return {
        branch: inside ? "꼭짓점이 범위 밖" : "꼭짓점이 범위 안",
        slots: [B],
        answer: `$${frT(best)}$`,
        steps: [
          `같은 자리의 성분끼리 같으므로 $x+y=2k$, $xy=${B}$이다.`,
          `따라서 $x$, $y$는 $t$에 대한 이차방정식 $t^2-2kt+${p === 0 ? `${c}` : `(${B})`}=0$의 두 근이다.`,
          row(
            `$x$, $y$가 실수이므로 판별식을 $D$라 하면 $\\frac{D}{4}=k^2-(${B})=(k${sgn(-r1)})(k${sgn(-r2)})\\geq 0$이고, $k\\leq ${r1}$ 또는 $k\\geq ${r2}$이다.`,
            "판별식으로 조건을 세웠으나 $k$의 범위를 한쪽만 구하거나 등호를 빠뜨렸다.",
            [
              `$(x-y)^2=(x+y)^2-4xy\\geq 0$에서 $4k^2-4(${B})\\geq 0$이므로 같은 범위를 얻는다.`,
              `${r1};${r2}`,
            ],
            [
              `$\\frac{D}{4}\\geq 0$의 해를 $${r1}\\leq k\\leq ${r2}$로 잘못 구했다.`,
              `${r2};${r1}`,
            ],
            `${r1};${r2}`,
          ),
          `$x^2+y^2=(x+y)^2-2xy=4k^2-2(${B})=${FT}=${vtx}$이다.`,
          row(
            inside
              ? `$k=${frT(h)}$는 $k$의 범위에 들지 않으므로, 범위의 끝에서 $k=${r1}$일 때 $${F(r1)}$, $k=${r2}$일 때 $${F(r2)}$이고, 최솟값은 $k=${at2}$일 때 $${frT(best)}$이다.`
              : `$k=${frT(h)}$는 $k\\leq ${r1}$를 만족시키므로 최솟값은 $k=${frT(h)}$일 때 $${frT(best)}$이다.`,
            "최솟값을 구했으나 $k$의 범위를 확인하지 않았다.",
            inside
              ? [
                  `$k\\leq ${r1}$에서는 $k$가 작아질수록, $k\\geq ${r2}$에서는 $k$가 커질수록 값이 커지므로 두 끝의 값만 견주어도 된다.`,
                  frT(best),
                ]
              : [
                  `$k$에 $${frT(h)}$를 넣으면 $x+y=${frT(2 * h)}$, $xy=${frT(p * h + c)}$이고 $x$, $y$가 실수이므로 이 값을 가진다.`,
                  frT(best),
                ],
            inside
              ? [
                  `$k$의 범위를 생각하지 않고 $k=${frT(h)}$일 때의 값 $${frT(F(h))}$를 최솟값으로 답했다.`,
                  frT(F(h)),
                ]
              : [
                  `$k$의 범위의 끝 $k=${r1}$에서의 값 $${F(r1)}$을 최솟값으로 답했다.`,
                  `${F(r1)}`,
                ],
            frT(best),
          ),
          `따라서 $x^2+y^2$의 최솟값은 $${frT(best)}$이다.`,
        ],
      };
    },
    check([B]) {
      const g = E(B);
      const P = int(minus(put(g, "k", 1), put(g, "k", 0)));
      const Cn = int(put(g, "k", 0));
      // 실근 조건 k^2 - (Pk + C) >= 0, 목표 4k^2 - 2Pk - 2C
      const disc = P * P + 4 * Cn;
      need(disc >= 0, "k의 범위가 모든 실수입니다.");
      const lo = (P - Math.sqrt(disc)) / 2;
      const hi = (P + Math.sqrt(disc)) / 2;
      const F = (k: number) => 4 * k * k - 2 * P * k - 2 * Cn;
      const h = P / 4;
      const best = h > lo && h < hi ? Math.min(F(lo), F(hi)) : F(h);
      return res(fr(best), [eq("", lo), eq("", hi)], [eq("", fr(best))]);
    },
  }),
] as const;
