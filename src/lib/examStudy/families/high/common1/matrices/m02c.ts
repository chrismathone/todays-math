/**
 * HC10402 행렬의 덧셈, 뺄셈과 실수배 — 심화상.
 *
 * 행렬의 덧셈, 뺄셈, 실수배와 행렬의 등식에 앞 차시까지의 판별식, 이차함수의 최대와 최소, 경우의 수를 더한다.
 * 행렬의 곱셈은 쓰지 않는다.
 */
import {
  coef,
  degree,
  E,
  eq,
  int,
  n,
  need,
  plus,
  put,
  res,
  type Sum,
  times,
} from "../../check";
import { spec, type HighSpec } from "../../spec";
import { entryEqs, readM, solveMats } from "./check";

const degreeOf = degree;
const coefOf = coef;
import { boxed, frT, linT, mat, row, sgn, wrap, wrongs, type M } from "./kit";
import { exact, num } from "./m02a";
import { polyT } from "./m02b";
import {
  DISCRIMINANT,
  FACTOR,
  PRODUCT_RULE,
  QMAX,
  QUAD_INEQUALITY,
  RANGE_EXTREME,
  SYSTEM,
  ABS,
  INEQUALITY,
} from "./names";

const place = (i: number, j: number) => `$(${i}, ${j})$`;
const sum = (vs: readonly number[]) => vs.reduce((s, v) => s + v, 0);
const gcdOf = (a: number, b: number): number =>
  b === 0 ? Math.abs(a) : gcdOf(b, a % b);
type P = readonly [number, number, number];
const disc = ([a, b, c]: P) => b * b - 4 * a * c;
const slipDisc = ([a, b, c]: P) => b * b + 4 * a * c;
const discT = ([a, b, c]: P, op = "-") =>
  `${wrap(b)}^2${op}4\\times ${wrap(a)}\\times ${wrap(c)}`;
const roots = (d: number) => (d > 0 ? 2 : d === 0 ? 1 : 0);
/** 범위 [p, q]에서 이차식 a t^2 + b t + c (a > 0)의 최솟값 */
const minOn = ([a, b, c]: P, p: number, q: number) => {
  const f = (t: number) => a * t * t + b * t + c;
  const h = -b / (2 * a);
  return p <= h && h <= q ? f(h) : Math.min(f(p), f(q));
};

export const m02c: readonly HighSpec[] = [
  spec({
    key: "quadratic-entry-statements",
    format: "객관식",
    difficulty: "심화상",
    title: "성분이 이차식인 행렬에 대한 세 진술",
    ability: "reasoning",
    plan: "실수배와 덧셈으로 행렬의 성분을 x의 이차식으로 나타내고, 두 성분의 차나 성분의 합으로 만든 이차방정식과 이차부등식을 판별식으로 따진다.",
    why: "세 진술마다 다른 이차식을 만들어야 하고, 실근의 존재, 모든 실수에서의 부호, 실근의 개수를 각각 판별식으로 가려야 한다.",
    concepts: [1, 3, 5],
    pre: [DISCRIMINANT, QUAD_INEQUALITY],
    idle: {
      slots: [0, 1, 2, 3],
      why: "세 진술의 참 거짓은 판별식의 부호로만 정해지므로 성분 하나를 조금 바꾸어도 부호가 그대로이면 답이 같고, 옳지 않은 ㄷ에 적힌 개수는 다른 틀린 개수로 바꾸어도 옳지 않다.",
    },
    prompt: `세 행렬 $A=@$, $B=@$, $C=@$에 대하여 $M(x)=x^2A+xB+C$라 할 때, <보기>에서 옳은 것만을 있는 대로 고른 것은?\n\n<보기>\nㄱ. 행렬 $M(x)$의 $(1, 1)$ 성분과 $(2, 2)$ 성분이 같아지는 실수 $x$가 존재한다.\nㄴ. 모든 실수 $x$에 대하여 행렬 $M(x)$의 $(1, 2)$ 성분은 $(2, 1)$ 성분보다 크다.\nㄷ. 행렬 $M(x)$의 모든 성분의 합이 $0$이 되도록 하는 서로 다른 실수 $x$의 개수는 $@$이다.`,
    args: [
      [
        [
          [2, -1],
          [-3, -2],
        ],
        [
          [-1, 5],
          [-1, 4],
        ],
        [
          [-4, -3],
          [-5, 0],
        ],
        false,
        1,
      ],
      [
        [
          [-2, 3],
          [2, 1],
        ],
        [
          [2, 0],
          [4, -1],
        ],
        [
          [-3, 5],
          [-4, 4],
        ],
        false,
        2,
      ],
      [
        [
          [3, 3],
          [-2, 1],
        ],
        [
          [1, 2],
          [-5, -3],
        ],
        [
          [-2, -6],
          [-1, 1],
        ],
        true,
        3,
      ],
      [
        [
          [-1, -1],
          [-2, 3],
        ],
        [
          [4, -3],
          [-5, 0],
        ],
        [
          [-3, 0],
          [-2, 0],
        ],
        true,
        4,
      ],
      [
        [
          [3, 3],
          [-3, 1],
        ],
        [
          [2, -4],
          [5, -5],
        ],
        [
          [-6, -2],
          [-6, 3],
        ],
        true,
        5,
      ],
    ] as [A: M, B: M, C: M, t3: boolean, place: number][],
    make(A: M, B: M, C: M, t3: boolean, slot: number) {
      const e = (i: number, j: number): P => [A[i][j], B[i][j], C[i][j]];
      const sub = (p: P, q: P): P => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
      const d1 = sub(e(0, 0), e(1, 1));
      const d2 = sub(e(0, 1), e(1, 0));
      const s = [0, 1, 2].map((k) =>
        sum([e(0, 0), e(0, 1), e(1, 0), e(1, 1)].map((p) => p[k])),
      ) as unknown as P;
      need(
        [d1, d2, s].every((p) => p[0] !== 0),
        "이차식이 아닙니다.",
      );
      const D1 = disc(d1);
      const D2 = disc(d2);
      const Ds = disc(s);
      const t1 = D1 >= 0;
      const t2 = d2[0] > 0 && D2 < 0;
      need(
        slipDisc(d1) >= 0 !== t1,
        "ㄱ의 흔한 오류가 판단을 바꾸지 않습니다.",
      );
      need(t2 || d2[0] > 0, "ㄴ이 거짓이면 이차항의 계수가 양수여야 합니다.");
      const cnt = roots(Ds);
      const slipCnt = roots(slipDisc(s));
      need(slipCnt !== cnt, "ㄷ의 흔한 오류가 개수를 바꾸지 않습니다.");
      const stated = t3 ? cnt : slipCnt;
      const P2 = (p: P) => polyT([...p], "x");
      const M2 = [0, 1].map((i) => [0, 1].map((j) => P2(e(i, j))));
      const claims: [string, boolean, string, string][] = [
        [
          "",
          t1,
          `$(1, 1)$ 성분과 $(2, 2)$ 성분이 같으면 $${P2(d1)}=0$이고, 판별식은 $${discT(d1)}=${D1}$${t1 ? "이므로 실근이 있다" : "이므로 실근이 없다"}.`,
          `ㄱ에서 판별식을 $${discT(d1, "+")}=${slipDisc(d1)}$로 계산하여 ${t1 ? "실근이 없다고" : "실근이 있다고"} 판단했다.`,
        ],
        [
          "",
          t2,
          t2
            ? `$(1, 2)$ 성분에서 $(2, 1)$ 성분을 빼면 $${P2(d2)}$이고, 이차항의 계수가 양수이며 판별식이 $${discT(d2)}=${D2}$로 음수이므로 모든 실수 $x$에 대하여 이 식은 양수이다.`
            : `$(1, 2)$ 성분에서 $(2, 1)$ 성분을 빼면 $${P2(d2)}$이고, 판별식이 $${discT(d2)}=${D2}$로 $0$ 이상이므로 이 식이 $0$ 이하가 되는 실수 $x$가 있다.`,
          t2
            ? `ㄴ에서 판별식을 $${discT(d2, "+")}=${slipDisc(d2)}$로 계산하여 옳지 않다고 판단했다.`
            : `ㄴ에서 이차항의 계수가 양수인 것만 보고 판별식을 확인하지 않아 옳다고 판단했다.`,
        ],
        [
          "",
          t3,
          `모든 성분의 합은 $${P2(s)}$이고, 판별식이 $${discT(s)}=${Ds}$${Ds > 0 ? "로 양수이므로 서로 다른 실근은 $2$개" : Ds === 0 ? "이므로 실근은 중근 $1$개" : "로 음수이므로 실근은 $0$개"}이다.`,
          `ㄷ에서 판별식을 $${discT(s, "+")}=${slipDisc(s)}$로 계산하여 실근을 $${slipCnt}$개로 세고 ${t3 ? "옳지 않다고" : "옳다고"} 판단했다.`,
        ],
      ];
      const { answer, wrong } = boxed(claims, slot);
      return {
        branch: t3 ? "ㄷ의 개수가 맞음" : "ㄷ의 개수가 틀림",
        slots: [mat(A), mat(B), mat(C), stated],
        answer,
        steps: [
          `$M(x)=${mat(M2)}$이다.`,
          ...claims.map(
            (c, i) =>
              `${"ㄱㄴㄷ"[i]}. ${c[2]} 그러므로 ${"ㄱㄴㄷ"[i]}은 ${c[1] ? "옳다" : "옳지 않다"}.`,
          ),
          `옳은 것은 ${answer}이다.`,
        ],
        wrong,
      };
    },
    check([a, b, c, nT]) {
      const [A, B, C] = [a, b, c].map(readM);
      // 성분마다 x^2 의 계수, x 의 계수, 상수항
      const co = (i: number, j: number): P => [
        num(A[i][j]),
        num(B[i][j]),
        num(C[i][j]),
      ];
      const diff = (p: P, q: P): P => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
      const realRoots = ([qa, qb, qc]: P) => {
        const D = qb * qb - 4 * qa * qc;
        return D < 0
          ? []
          : [
              ...new Set([
                (-qb - Math.sqrt(D)) / (2 * qa),
                (-qb + Math.sqrt(D)) / (2 * qa),
              ]),
            ];
      };
      const g1 = realRoots(diff(co(0, 0), co(1, 1))).length > 0;
      const d2 = diff(co(0, 1), co(1, 0));
      // 모든 실수에서 양수: 근이 없고 x=0 에서 양수
      const g2 = realRoots(d2).length === 0 && d2[2] > 0;
      const s = [0, 1, 2].map((k) =>
        sum([co(0, 0), co(0, 1), co(1, 0), co(1, 1)].map((p) => p[k])),
      ) as unknown as P;
      const count = realRoots(s).length;
      const g3 = count === int(E(`${nT}`));
      return res(
        ["ㄱ", "ㄴ", "ㄷ"].filter((_t, i) => [g1, g2, g3][i]).join(", "),
        [eq("", count)],
      );
    },
  }),
  spec({
    key: "sq-sum-range-min",
    format: "객관식",
    difficulty: "심화상",
    title: "범위가 주어진 실수배에서 성분의 제곱의 합의 최솟값",
    ability: "problem_solving",
    plan: "행렬의 등식을 풀어 X를 t로 나타내고, 성분의 제곱의 합을 t의 이차식으로 정리한 뒤 꼭짓점이 범위 안에 있는지 따져 최솟값을 구한다.",
    why: "행렬의 등식에서 X를 구해야 하고, 제곱의 합을 완전제곱식으로 고친 뒤 꼭짓점과 범위의 관계에 따라 최솟값의 자리를 정해야 한다.",
    concepts: [4, 1, 3],
    pre: [QMAX, RANGE_EXTREME],
    prompt: `두 행렬 $A=@$, $B=@$와 실수 $t$에 대하여 행렬 $X$가 $2X+A=X+tB$를 만족시킨다. $@\\leq t\\leq @$에서 행렬 $X$의 모든 성분의 제곱의 합의 최솟값은?`,
    idle: {
      slots: [2, 3],
      why: "범위의 두 끝 가운데 최솟값을 정하지 않는 끝은 조금 옮겨도 최솟값이 그대로이다.",
    },
    args: [
      [
        [
          [-1, 6],
          [-5, 1],
        ],
        [
          [2, -2],
          [1, -1],
        ],
        -6,
        -3,
        1,
      ],
      [
        [
          [-1, -3],
          [2, -5],
        ],
        [
          [-2, 0],
          [-2, 2],
        ],
        -3,
        0,
        0,
      ],
      [
        [
          [-2, -1],
          [-6, 5],
        ],
        [
          [-1, 0],
          [-1, 2],
        ],
        -2,
        1,
        2,
      ],
      [
        [
          [-5, -1],
          [-1, 3],
        ],
        [
          [2, 2],
          [3, -2],
        ],
        2,
        5,
        3,
      ],
      [
        [
          [-5, 1],
          [-3, 3],
        ],
        [
          [-1, -2],
          [-2, 3],
        ],
        -5,
        -2,
        4,
      ],
    ] as [A: M, B: M, p: number, q: number, under: number][],
    make(A: M, B: M, p: number, q: number, under: number) {
      const a = A.flat();
      const b = B.flat();
      const bb = sum(b.map((v) => v * v));
      const ab = sum(a.map((v, i) => v * b[i]));
      const aa = sum(a.map((v) => v * v));
      const h = ab / bb;
      need(Number.isInteger(h), "꼭짓점이 정수가 아닙니다.");
      const g = (t: number) => bb * t * t - 2 * ab * t + aa;
      const top = g(h);
      const inside = p <= h && h <= q;
      const near = inside ? h : h < p ? p : q;
      const far = h < p ? q : p;
      const v = g(near);
      // 부호를 바꾸지 않은 X=tB+A로도 같은 최솟값이 나오면 그 오류를 가를 수 없다.
      need(
        minOn([bb, 2 * ab, aa], p, q) !== v,
        "부호를 바꾸지 않아도 최솟값이 같습니다.",
      );
      need(inside || top !== v, "범위를 생각하지 않아도 최솟값이 같습니다.");
      const XT = [0, 1].map((i) =>
        [0, 1].map((j) => linT([B[i][j], 0, -A[i][j]], "t", "s")),
      );
      const sq = (i: number, j: number) =>
        B[i][j] === 0 ? `${wrap(-A[i][j])}^2` : `(${XT[i][j]})^2`;
      const gT = polyT([bb, -2 * ab, aa], "t");
      const sqT = `${bb === 1 ? "" : bb}${h === 0 ? "t^2" : `(t${sgn(-h)})^2`}${sgn(top)}`;
      const signA = minOn([bb, 2 * ab, aa], p, q);
      const sb = sum(b);
      const sa = sum(a);
      const sumSq =
        sb === 0 ? NaN : minOn([sb * sb, -2 * sa * sb, sa * sa], p, q);
      const halfCross = minOn([bb, -ab, aa], p, q);
      return {
        branch: inside ? "꼭짓점이 범위 안" : "꼭짓점이 범위 밖",
        slots: [mat(A), mat(B), p, q],
        answer: `$${v}$`,
        steps: [
          `$2X+A=X+tB$에서 $X=tB-A=${mat(XT)}$이다.`,
          `$X$의 모든 성분의 제곱의 합을 $g(t)$라 하면 $g(t)=${[0, 1].flatMap((i) => [0, 1].map((j) => sq(i, j))).join("+")}=${gT}=${sqT}$이다.`,
          inside
            ? `꼭짓점의 $t=${h}$는 $${p}\\leq t\\leq ${q}$에 들어 있으므로 $g(t)$는 $t=${h}$일 때 가장 작고, 그 값은 $${top}$이다.`
            : `꼭짓점의 $t=${h}$는 $${p}\\leq t\\leq ${q}$ 밖에 있으므로 이 범위에서 $g(t)$는 꼭짓점에 가까운 끝 $t=${near}$일 때 가장 작고, 그 값은 $g(${near})=${v}$이다.`,
          `따라서 최솟값은 $${v}$이다.`,
        ],
        wrong: wrongs(
          v,
          [
            ...(inside
              ? ([
                  [
                    Math.min(g(p), g(q)),
                    `꼭짓점을 생각하지 않고 범위의 두 끝 $t=${p}$, $t=${q}$에서의 값만 비교했다.`,
                  ],
                  [
                    aa + (ab * ab) / bb,
                    `완전제곱식으로 고칠 때 상수항을 $${aa}+${(ab * ab) / bb}$로 계산했다.`,
                  ],
                ] as const)
              : ([
                  [
                    top,
                    `범위를 생각하지 않고 꼭짓점 $t=${h}$에서의 값을 답했다.`,
                  ],
                  [
                    g(far),
                    `범위의 두 끝 가운데 꼭짓점에서 먼 끝 $t=${far}$에서의 값을 답했다.`,
                  ],
                ] as const)),
            [
              signA,
              `$A$를 옮길 때 부호를 바꾸지 않아 $X=tB+A$로 놓고 최솟값을 구했다.`,
            ],
            [
              halfCross,
              `제곱을 전개할 때 일차항에 $2$를 곱하지 않아 $g(t)=${polyT([bb, -ab, aa], "t")}$로 놓고 최솟값을 구했다.`,
            ],
            [
              sumSq,
              `성분의 제곱의 합 대신 성분의 합 $${linT([sb, 0, -sa], "t", "s")}$의 제곱으로 최솟값을 구했다.`,
            ],
          ],
          under,
        ),
      };
    },
    check([a, b, pT, qT]) {
      const known = { A: readM(a), B: readM(b) };
      const [p, q] = [pT, qT].map((s) => int(E(s)));
      need(p < q, "범위가 비어 있습니다.");
      const g = (t: number) => {
        const { X } = solveMats([`2X+A=X+(${t})B`], known, ["X"]);
        return sum(X.flat().map((s) => num(s) ** 2));
      };
      const c0 = g(0);
      const a2 = (g(1) + g(-1)) / 2 - c0;
      const a1 = (g(1) - g(-1)) / 2;
      need(a2 > 0, "이차식이 아래로 볼록하지 않습니다.");
      const v = minOn([a2, a1, c0], p, q);
      return res(exact(v), [eq("", exact(v))]);
    },
  }),
  spec({
    key: "abs-sum-min",
    format: "단답형",
    difficulty: "심화상",
    title: "실수배를 더한 행렬의 성분의 절댓값의 합의 최솟값",
    ability: "problem_solving",
    plan: "성분마다 절댓값 안의 식이 0이 되는 t를 경계로 나누고, 경계를 지날 때마다 바뀌는 기울기를 따라 기울기가 음수에서 양수로 바뀌는 곳을 찾는다.",
    why: "네 절댓값의 경계를 모두 찾아 구간을 나누어야 하고, 기울기의 부호가 바뀌는 곳이나 기울기가 0인 구간을 가려야 최솟값이 나온다.",
    concepts: [1, 3],
    pre: [ABS, INEQUALITY],
    idle: {
      slots: [0, 1],
      why: "최솟값을 주는 경계에서 0이 되는 성분은 그 계수를 조금 바꾸어도 그 자리에서 여전히 0이므로 최솟값이 그대로일 수 있다.",
    },
    prompt: `두 행렬 $A=@$, $B=@$와 실수 $t$에 대하여 행렬 $A+tB$의 모든 성분의 절댓값의 합의 최솟값을 구하시오.`,
    args: [
      [
        [
          [4, 2],
          [-1, 6],
        ],
        [
          [1, 2],
          [1, 3],
        ],
      ],
      [
        [
          [4, 1],
          [6, 0],
        ],
        [
          [1, 1],
          [2, -2],
        ],
      ],
      [
        [
          [4, 3],
          [-4, -1],
        ],
        [
          [-1, 3],
          [2, 1],
        ],
      ],
      [
        [
          [10, 2],
          [-6, 2],
        ],
        [
          [2, 1],
          [-1, 2],
        ],
      ],
      [
        [
          [-7, 6],
          [3, -10],
        ],
        [
          [1, -3],
          [1, 2],
        ],
      ],
    ] as [A: M, B: M][],
    make(A: M, B: M) {
      const a = A.flat();
      const b = B.flat();
      need(
        b.every((v) => v !== 0),
        "t가 없는 성분이 있습니다.",
      );
      const r = a.map((v, i) => -v / b[i]);
      need(r.every(Number.isInteger), "경계가 정수가 아닙니다.");
      const f = (t: number) => sum(a.map((v, i) => Math.abs(v + t * b[i])));
      const cuts = [...new Set(r)].sort((x, y) => x - y);
      need(cuts.length === 4, "경계가 서로 달라야 합니다.");
      const w = (c: number) =>
        sum(b.filter((_v, i) => r[i] === c).map(Math.abs));
      // 경계마다 오른쪽 기울기
      let slope = -sum(b.map(Math.abs));
      const slopes = [slope];
      for (const c of cuts) {
        slope += 2 * w(c);
        slopes.push(slope);
      }
      const k = slopes.findIndex((s) => s >= 0);
      const flat = slopes[k] === 0;
      const at = cuts[k - 1];
      const v = f(at);
      // t=0에서 가장 작으면 A의 성분의 절댓값만 더해도 답이 나온다.
      need(f(0) > v, "t=0에서 가장 작습니다.");
      const XT = [0, 1].map((i) =>
        [0, 1].map((j) => linT([B[i][j], 0, A[i][j]], "t", "s")),
      );
      const absT = XT.flat()
        .map((s) => `|${s}|`)
        .join("+");
      const valT = a
        .map((x, i) => Math.abs(x + at * b[i]))
        .filter((x) => x !== 0)
        .join("+");
      const slopeT = slopes.map((s) => `$${s}$`).join(", ");
      return {
        branch: flat ? "기울기가 0인 구간에서 최소" : "한 경계에서 최소",
        slots: [mat(A), mat(B)],
        answer: `$${v}$`,
        steps: [
          `$A+tB=${mat(XT)}$이므로 모든 성분의 절댓값의 합을 $f(t)$라 하면 $f(t)=${absT}$이다.`,
          `절댓값 안의 식이 $0$이 되는 $t$는 차례로 $${cuts.join("$, $")}$이고, $f(t)$는 이 값을 경계로 하는 구간마다 일차식이다.`,
          `가장 작은 경계보다 왼쪽에서 $f(t)$의 기울기는 $${slopes[0]}$이고, 경계를 하나 지날 때마다 그 경계에서 $0$이 되는 식의 $t$의 계수의 절댓값의 $2$배만큼 커져 차례로 ${slopeT}이다.`,
          flat
            ? `$t=${at}$과 $t=${cuts[k]}$ 사이에서 기울기가 $0$이고 그 왼쪽은 음수, 오른쪽은 양수이므로 $f(t)$는 $${at}\\leq t\\leq ${cuts[k]}$에서 가장 작다.`
            : `기울기가 $t=${at}$에서 음수에서 양수로 바뀌므로 $f(t)$는 $t=${at}$일 때 가장 작다.`,
          `따라서 최솟값은 $f(${at})=${valT}=${v}$이다.`,
        ],
      };
    },
    check([a, b]) {
      const known = { A: readM(a), B: readM(b) };
      const at = (t: number) =>
        sum(
          entryEqs(`A+(${t})B=O`, known)
            .flat()
            .map((s) => Math.abs(num(s))),
        );
      const A = known.A.flat().map(num);
      const B = known.B.flat().map(num);
      // 꺾이는 점에서만 값을 대어 본다.
      const cand = A.map((x, i) => -x / B[i]);
      const v = Math.min(...cand.map(at));
      return res(exact(v), [eq("", exact(v))]);
    },
  }),
  spec({
    key: "lattice-count",
    format: "단답형",
    difficulty: "심화상",
    title: "성분이 모두 양수가 되는 자연수의 순서쌍의 개수",
    ability: "problem_solving",
    plan: "성분마다 양수일 조건을 x, y의 일차부등식으로 세우고, y의 값마다 x의 범위를 구해 자연수의 개수를 더한다.",
    why: "네 부등식을 함께 만족시키는 범위를 y의 값마다 다시 구해야 하고, 경계의 등호와 자연수 조건을 가려 세어야 한다.",
    concepts: [1, 3],
    pre: [INEQUALITY, SYSTEM],
    idle: {
      slots: [0, 1, 2],
      why: "다른 부등식이 더 좁게 막는 자리에서는 한 부등식의 경계를 조금 옮겨도 세는 순서쌍이 그대로이다.",
    },
    prompt: `세 행렬 $A=@$, $B=@$, $C=@$에 대하여 행렬 $xA+yB+C$의 모든 성분이 양수가 되도록 하는 자연수 $x$, $y$의 순서쌍 $(x, y)$의 개수를 구하시오.`,
    args: [
      [
        [
          [
            [-1, -1, 8],
            [1, -2, 4],
          ],
          [
            [2, -1, 1],
            [-1, 0, 6],
          ],
        ],
      ],
      [
        [
          [
            [-1, -2, 12],
            [1, -1, 2],
          ],
          [
            [0, -1, 5],
            [-1, 1, 4],
          ],
        ],
      ],
      [
        [
          [
            [-2, -1, 14],
            [1, -3, 6],
          ],
          [
            [1, 1, -3],
            [-1, 2, 5],
          ],
        ],
      ],
      [
        [
          [
            [-1, -1, 9],
            [3, -1, 0],
          ],
          [
            [-1, 3, 1],
            [0, -1, 6],
          ],
        ],
      ],
      [
        [
          [
            [-3, -2, 30],
            [1, -1, 1],
          ],
          [
            [-1, 1, 3],
            [1, 0, -1],
          ],
        ],
      ],
    ] as [E: (readonly (readonly [number, number, number])[])[]][],
    make(Ent: (readonly (readonly [number, number, number])[])[]) {
      const es = Ent.flat();
      const A = Ent.map((r) => r.map((e) => e[0]));
      const B = Ent.map((r) => r.map((e) => e[1]));
      const C = Ent.map((r) => r.map((e) => e[2]));
      const ok = (x: number, y: number) =>
        es.every(([p, q, c]) => p * x + q * y + c > 0);
      const rows: { y: number; xs: number[] }[] = [];
      for (let y = 1; y <= 40; y++) {
        const xs: number[] = [];
        for (let x = 1; x <= 40; x++) if (ok(x, y)) xs.push(x);
        if (xs.length) rows.push({ y, xs });
      }
      need(rows.length >= 3, "y의 값이 셋 이상이어야 합니다.");
      need(
        rows.every(({ xs }) => xs[xs.length - 1] - xs[0] === xs.length - 1),
        "x의 값이 이어져 있지 않습니다.",
      );
      need(!ok(40, 1) && !ok(1, 40), "범위가 닫혀 있지 않습니다.");
      const v = sum(rows.map(({ xs }) => xs.length));
      // y의 범위: 부등식에서 x를 지운 것이 아니라 실제로 x가 남는 y
      const ineqs = es.map(([p, q, c]) => `${linT([p, q, c])}>0`);
      const yLines = rows
        .map(
          ({ y, xs }) =>
            `$y=${y}$이면 ${xs.length === 1 ? `$x=${xs[0]}$의 $1$개` : `$${xs[0]}\\leq x\\leq ${xs[xs.length - 1]}$의 $${xs.length}$개`}`,
        )
        .join(", ");
      const yMax = rows[rows.length - 1].y;
      need(
        rows.every(({ y }, k) => y === rows[0].y + k),
        "y의 값이 이어져 있지 않습니다.",
      );
      // y의 상한의 까닭: x의 계수의 부호가 다른 두 부등식을 양수배하여 더해 x를 지운다.
      const caps: { bound: number; text: string }[] = [];
      for (const [p, q, c] of es)
        if (p === 0 && q < 0)
          caps.push({
            bound: c / -q,
            text: `$${linT([p, q, c])}>0$에서 $y<${frT(c / -q)}$`,
          });
      for (const [p1, q1, c1] of es)
        for (const [p2, q2, c2] of es) {
          if (!(p1 > 0 && p2 < 0)) continue;
          const [m1, m2] = [-p2, p1];
          const g = gcdOf(m1, m2);
          const [k1, k2] = [m1 / g, m2 / g];
          const [q, c] = [k1 * q1 + k2 * q2, k1 * c1 + k2 * c2];
          if (q >= 0) continue;
          const times = (k: number) => (k === 1 ? "" : `의 $${k}$배`);
          caps.push({
            bound: c / -q,
            text: `$${linT([p1, q1, c1])}>0$${times(k1)}에 $${linT([p2, q2, c2])}>0$${k2 === 1 ? "을" : `${times(k2)}를`} 더하면 $${linT([0, q, c])}>0$, 곧 $y<${frT(c / -q)}$`,
          });
        }
      // 그래도 모자라면 정수이므로 「>0」을 「≥1」로 바꾸어 더한다.
      for (const [p1, q1, c1] of es)
        for (const [p2, q2, c2] of es) {
          if (!(p1 > 0 && p2 < 0)) continue;
          const [m1, m2] = [-p2, p1];
          const g = gcdOf(m1, m2);
          const [k1, k2] = [m1 / g, m2 / g];
          const [q, c] = [k1 * q1 + k2 * q2, k1 * (c1 - 1) + k2 * (c2 - 1)];
          if (q >= 0) continue;
          const times = (k: number) => (k === 1 ? "" : `의 $${k}$배`);
          caps.push({
            bound: c / -q + 1e-9,
            text: `$x$, $y$가 자연수이므로 $${linT([p1, q1, c1])}>0$은 $${linT([p1, q1, c1 - 1])}\\geq 0$, $${linT([p2, q2, c2])}>0$은 $${linT([p2, q2, c2 - 1])}\\geq 0$이고, 앞의 식${times(k1)}에 뒤의 식${k2 === 1 ? "을" : `${times(k2)}를`} 더하면 $${linT([0, q, c])}\\geq 0$, 곧 $y\\leq ${frT(c / -q)}$`,
          });
        }
      need(caps.length > 0, "y의 상한을 보일 부등식이 없습니다.");
      // 「>0」 그대로 더한 것을 먼저 쓰고, 그것으로 모자랄 때만 정수 조건을 쓴 것을 쓴다.
      const cap = caps.find((x) => Math.ceil(x.bound) - 1 === yMax);
      need(
        !!cap && caps.every((x) => Math.ceil(x.bound) - 1 >= yMax),
        "두 부등식을 더해 얻은 y의 상한이 세는 범위와 맞지 않습니다.",
      );
      const capped = es.some(([p, q]) => p === 0 && q < 0);
      return {
        branch: capped ? "y만의 부등식이 있음" : "모든 부등식에 x가 있음",
        slots: [mat(A), mat(B), mat(C)],
        answer: `$${v}$`,
        steps: [
          `$xA+yB+C$의 성분은 $${es.map(([p, q, c]) => linT([p, q, c])).join("$, $")}$이므로 모든 성분이 양수일 조건은 $${ineqs.join("$, $")}$이다.`,
          `${cap!.text}이므로 자연수 $y$는 $${yMax}$ 이하이다.`,
          `$y$의 값을 하나씩 정하면 네 부등식은 $x$의 범위가 되고, 그 공통부분에 드는 자연수 $x$를 센다.`,
          `${yLines}이다.`,
          `따라서 순서쌍의 개수는 $${rows.map(({ xs }) => xs.length).join("+")}=${v}$이다.`,
        ],
      };
    },
    check([a, b, c]) {
      const known = { A: readM(a), B: readM(b), C: readM(c) };
      const es = entryEqs("xA+yB+C=O", known).flat();
      let v = 0;
      for (let x = 1; x <= 60; x++)
        for (let y = 1; y <= 60; y++)
          if (es.every((s) => num(put(put(s, "x", x), "y", y)) > 0)) v++;
      need(v > 0, "순서쌍이 없습니다.");
      return res(v, [eq("", v)]);
    },
  }),
  spec({
    key: "common-root-param",
    format: "서술형",
    difficulty: "심화상",
    title: "이차식과 문자의 곱이 든 행렬의 등식",
    ability: "problem_solving",
    plan: "같은 자리의 성분을 비교해 k가 없는 이차방정식으로 x의 후보를 구하고, k가 든 등식에서 후보마다 k를 구한 뒤 나머지 등식으로 거른다.",
    why: "x의 후보마다 k가 정해지는지부터 따져야 하고, k가 정해져도 나머지 등식을 모두 만족시키는지 확인해 버릴 쌍을 골라야 한다.",
    concepts: [2, 3, 4],
    pre: [FACTOR, SYSTEM],
    prompt: `네 행렬 $A=@$, $B=@$, $C=@$, $D=@$에 대하여 $x^2A+kxB+xC=D$를 만족시키는 실수 $x$, $k$의 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [
        [
          [
            [1, 0, -2, 0],
            [1, 1, 0, -6],
          ],
          [
            [0, 1, 1, -4],
            [2, -1, 1, -8],
          ],
        ],
        2,
        1,
      ],
      [
        [
          [
            [1, 0, -1, -6],
            [1, 1, 1, -3],
          ],
          [
            [0, 1, 0, 9],
            [1, -1, 2, -24],
          ],
        ],
        3,
        -3,
      ],
      [
        [
          [
            [0, 1, -1, 3],
            [1, 1, 0, -3],
          ],
          [
            [1, 2, 0, 3],
            [1, 0, 1, -6],
          ],
        ],
        -3,
        2,
      ],
      [
        [
          [
            [2, 1, 0, -6],
            [1, 0, 3, 0],
          ],
          [
            [0, 1, 2, 18],
            [1, -1, 0, -21],
          ],
        ],
        -3,
        4,
      ],
      [
        [
          [
            [1, 2, 0, 0],
            [0, 1, -1, 12],
          ],
          [
            [1, 0, -1, -12],
            [1, 1, 0, -8],
          ],
        ],
        4,
        -2,
      ],
    ] as [
      Ent: (readonly (readonly [number, number, number, number])[])[],
      x0: number,
      k0: number,
    ][],
    make(
      Ent: (readonly (readonly [number, number, number, number])[])[],
      x0: number,
      k0: number,
    ) {
      // 성분 (i, j): a x^2 + b kx + c x + d = 0, D = -d
      const cells = Ent.flatMap((r, i) => r.map((e, j) => ({ i, j, e })));
      const val = ([a, b, c, d]: readonly number[], x: number, k: number) =>
        a * x * x + b * k * x + c * x + d;
      need(
        cells.every(({ e }) => val(e, x0, k0) === 0),
        "답이 등식을 만족시키지 않습니다.",
      );
      const Q = cells.find(({ e }) => e[1] === 0 && e[0] !== 0);
      need(!!Q, "k가 없는 이차식 성분이 없습니다.");
      const [qa, , qc, qd] = Q!.e;
      need(qa === 1, "이차항의 계수는 1로 둡니다.");
      const x1 = -qc - x0;
      need(x1 !== x0 && x1 * x0 === qd, "두 정수 근이 아닙니다.");
      const K = cells.find((c) => c !== Q && c.e[1] !== 0);
      need(!!K, "k가 든 성분이 없습니다.");
      const kOf = (x: number) => {
        const [a, b, c, d] = K!.e;
        return x === 0 ? NaN : -(a * x * x + c * x + d) / (b * x);
      };
      need(kOf(x0) === k0, "k가 맞지 않습니다.");
      const k1 = kOf(x1);
      const rest = cells.filter((c) => c !== Q && c !== K);
      const cut = Number.isNaN(k1)
        ? undefined
        : rest.find((c) => val(c.e, x1, k1) !== 0);
      need(Number.isNaN(k1) || !!cut, "다른 쌍을 버리는 성분이 없습니다.");
      const termT = ([a, b, c, d]: readonly number[]) => {
        const parts: [number, string][] = [
          [a, "x^2"],
          [b, "kx"],
          [c, "x"],
        ];
        const out = parts
          .filter(([v]) => v !== 0)
          .map(
            ([v, m], idx) =>
              `${v < 0 ? "-" : idx ? "+" : ""}${Math.abs(v) === 1 ? "" : Math.abs(v)}${m}`,
          )
          .join("");
        return out || "0";
        void d;
      };
      const pick = (k: number) => cells.map(({ e }) => e[k]);
      const toM = (vs: number[]): M => [vs.slice(0, 2), vs.slice(2, 4)];
      const D = toM(pick(3).map((d) => -d));
      const eqT = (c: (typeof cells)[number]) => `${termT(c.e)}=${-c.e[3]}`;
      const [lo, hi] = [x0, x1].sort((p, q) => p - q);
      const where = (c: (typeof cells)[number]) => place(c.i + 1, c.j + 1);
      const kT = (x: number) => {
        const [a, b, c, d] = K!.e;
        return `${a * x * x + c * x}${sgn(b * x)}k=${-d}`;
      };
      const slipK = (x: number) => {
        const [a, b, c, d] = K!.e;
        return x === 0 ? NaN : (a * x * x + c * x + d) / (b * x);
      };
      const zero = x1 === 0;
      return {
        branch: zero ? "x=0에서 k가 정해지지 않음" : "다른 성분으로 거름",
        slots: [
          mat(toM(pick(0))),
          mat(toM(pick(1))),
          mat(toM(pick(2))),
          mat(D),
        ],
        answer: `$x=${x0}$, $k=${k0}$`,
        steps: [
          `$x^2A+kxB+xC=${mat([0, 1].map((i) => [0, 1].map((j) => termT(Ent[i][j]))))}$이므로 같은 자리의 성분을 비교하면 $${cells.map(eqT).join("$, $")}$이다.`,
          row(
            `${where(Q!)} 성분의 등식에서 $${polyT([1, qc, qd], "x")}=0$, $${[
              x0,
              x1,
            ]
              .map((r) => (r === 0 ? "x" : `(x${sgn(-r)})`))
              .sort((p, q) => (p === "x" ? -1 : q === "x" ? 1 : p < q ? -1 : 1))
              .join("")}=0$이므로 $x=${lo}$ 또는 $x=${hi}$이다.`,
            `${where(Q!)} 성분에서 $x$의 이차방정식을 세웠으나 근을 하나만 구했다.`,
            [
              `근의 공식으로 풀어도 $x=${lo}$ 또는 $x=${hi}$이다.`,
              `${lo},${hi}`,
            ],
            [
              `인수분해에서 부호를 반대로 하여 $x=${-hi}$ 또는 $x=${-lo}$로 구했다.`,
              `${-hi},${-lo}`,
            ],
            `${lo},${hi}`,
          ),
          row(
            zero
              ? `${where(K!)} 성분의 등식에 $x=${x0}$을 넣으면 $${kT(x0)}$이므로 $k=${k0}$이고, $x=0$을 넣으면 좌변은 $0$이지만 우변은 $${-K!.e[3]}$이어서 $k$의 값에 관계없이 성립하지 않으므로 이 근은 버린다.`
              : `${where(K!)} 성분의 등식에 $x=${x0}$을 넣으면 $${kT(x0)}$이므로 $k=${k0}$이고, $x=${x1}$을 넣으면 $${kT(x1)}$이므로 $k=${frT(k1)}$이다.`,
            `$x$의 값을 넣어 $k$를 구했으나 두 근 가운데 하나만 따졌다.`,
            [
              zero
                ? `$x=0$이면 ${where(K!)} 성분의 등식이 성립하지 않음을 먼저 보이고, $x\\neq 0$일 때 이 등식을 $k$에 대하여 풀어 $x=${x0}$을 넣어도 같은 $k$를 얻는다.`
                : `${where(K!)} 성분의 등식을 $k$에 대하여 먼저 풀어 놓고 $x$의 값을 넣어도 같은 $k$를 얻는다.`,
              `${k0}`,
            ],
            [
              `$x=${x0}$을 넣은 뒤 $k$의 항을 옮길 때 부호를 바꾸지 않아 $k=${frT(slipK(x0))}$로 구했다.`,
              `${slipK(x0)}`,
            ],
            `${k0}`,
          ),
          zero
            ? `$x=${x0}$, $k=${k0}$이면 ${rest.map(where).join(", ")} 성분의 등식도 성립한다.`
            : row(
                `${where(cut!)} 성분은 $${eqT(cut!)}$이어야 하는데, $x=${x1}$, $k=${frT(k1)}$이면 좌변이 $${frT(val(cut!.e, x1, k1) - cut!.e[3])}$이므로 이 쌍은 버리고, $x=${x0}$, $k=${k0}$이면 나머지 성분의 등식이 모두 성립한다.`,
                `남은 성분의 등식에 한 쌍만 넣어 보아, 나머지 쌍이 맞는지 확인하지 못했다.`,
                [
                  `두 쌍을 처음 등식에 각각 넣어 성분을 모두 비교해도 $x=${x1}$, $k=${frT(k1)}$인 쌍을 버린다.`,
                  `x=${x0}, k=${k0}`,
                ],
                [
                  `${where(cut!)} 성분의 등식을 확인하지 않고 두 쌍을 모두 답으로 썼다.`,
                  `x=${x0}, k=${k0}; x=${x1}, k=${frT(k1)}`,
                ],
                `x=${x0}, k=${k0}`,
              ),
          `따라서 $x=${x0}$, $k=${k0}$이다.`,
        ],
      };
    },
    check([a, b, c, d]) {
      const eqs = entryEqs("x^2A+kxB+xC=D", {
        A: readM(a),
        B: readM(b),
        C: readM(c),
        D: readM(d),
      }).flat();
      const quad = eqs.find(
        (s) => degreeOf(s, "k") === 0 && degreeOf(s, "x") === 2,
      );
      need(!!quad, "k가 없는 이차식 성분이 없습니다.");
      // 지름길 막기: 한 등식이나 두 등식에서 kx 를 없애 x 의 일차방정식이 나오면
      // 두 후보를 가르지 않고 x 가 바로 정해진다.
      const at = (s: Sum, x: number, k: number) =>
        num(put(put(s, "x", x), "k", k));
      const parts = eqs.map((s) => {
        const d = at(s, 0, 0);
        const [p, m] = [at(s, 1, 0), at(s, -1, 0)];
        return { a: (p + m) / 2 - d, c: (p - m) / 2, b: at(s, 1, 1) - p };
      });
      for (const [i, u] of parts.entries()) {
        need(
          !(u.b === 0 && u.a === 0 && u.c !== 0),
          "한 등식으로 x 가 바로 정해집니다.",
        );
        for (const w of parts.slice(i + 1)) {
          const [a2, c1] = [w.b * u.a - u.b * w.a, w.b * u.c - u.b * w.c];
          need(
            !(a2 === 0 && c1 !== 0 && (u.b !== 0 || w.b !== 0)),
            "두 등식에서 kx 를 없애면 x 가 바로 정해집니다.",
          );
        }
      }
      const [qa, qb, qc] = [2, 1, 0].map((e) => num(coefOf(quad!, "x", e)));
      const D = qb * qb - 4 * qa * qc;
      need(D >= 0, "실근이 없습니다.");
      const xs = [
        ...new Set([
          (-qb - Math.sqrt(D)) / (2 * qa),
          (-qb + Math.sqrt(D)) / (2 * qa),
        ]),
      ];
      const found: [number, number][] = [];
      for (const x of xs) {
        const inK = eqs.map((s) => put(s, "x", exact(x)));
        const lin = inK.find((s) => degreeOf(s, "k") === 1);
        if (!lin) continue;
        const k = -num(put(lin, "k", 0)) / num(coefOf(lin, "k", 1));
        if (inK.every((s) => Math.abs(num(put(s, "k", exact(k)))) < 1e-9))
          found.push([x, k]);
      }
      need(found.length === 1, "모든 등식을 만족시키는 쌍이 하나가 아닙니다.");
      const [[x, k]] = found;
      // 두 근 가운데 0이 없으면 다른 쌍을 남은 성분으로 버리는 단계가 채점 기준에 든다.
      return res(
        `$x=${frT(x)}$, $k=${frT(k)}$`,
        xs.map((r) => eq("x", exact(r))),
        [eq("k", exact(k))],
        ...(xs.includes(0) ? [] : [[eq("x", exact(x)), eq("k", exact(k))]]),
      );
    },
  }),
  spec({
    key: "integer-sq-min",
    format: "서술형",
    difficulty: "심화상",
    title: "정수 실수배의 합에서 성분의 제곱의 합의 최솟값",
    ability: "problem_solving",
    plan: "성분의 제곱의 합을 전개하면 두 행렬의 같은 자리 성분의 곱의 합이 0이어서 xy 항이 없어지므로, x와 y에 대하여 따로 완전제곱식으로 고치고 꼭짓점에 가장 가까운 정수를 고른다.",
    why: "xy 항이 사라지는 까닭을 보고 두 변수를 따로 다루어야 하고, 꼭짓점이 정수가 아니므로 가장 가까운 정수를 골라야 한다.",
    concepts: [1, 3],
    pre: [QMAX, PRODUCT_RULE],
    prompt: `세 행렬 $A=@$, $B=@$, $C=@$와 정수 $x$, $y$에 대하여 행렬 $xA+yB-C$의 모든 성분의 제곱의 합의 최솟값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [
        [
          [-1, -2],
          [-1, 0],
        ],
        [
          [2, -2],
          [2, 1],
        ],
        [
          [2, 0],
          [6, 5],
        ],
      ],
      [
        [
          [-2, -2],
          [-1, 2],
        ],
        [
          [-1, -2],
          [2, -2],
        ],
        [
          [-3, 4],
          [-4, 4],
        ],
      ],
      [
        [
          [2, 2],
          [-1, 2],
        ],
        [
          [-2, 1],
          [0, 1],
        ],
        [
          [2, 1],
          [-6, -1],
        ],
      ],
      [
        [
          [2, -2],
          [0, 2],
        ],
        [
          [-1, 1],
          [-1, 2],
        ],
        [
          [3, 5],
          [-4, -6],
        ],
      ],
      [
        [
          [-2, 2],
          [-1, -1],
        ],
        [
          [2, 0],
          [-2, -2],
        ],
        [
          [6, -6],
          [1, -3],
        ],
      ],
    ] as [A: M, B: M, C: M][],
    make(A: M, B: M, C: M) {
      const [a, b, c] = [A, B, C].map((m) => m.flat());
      const dot = (u: readonly number[], w: readonly number[]) =>
        sum(u.map((v, i) => v * w[i]));
      need(dot(a, b) === 0, "같은 자리 성분의 곱의 합이 0이 아닙니다.");
      const [aa, bb, cc, ac, bc] = [
        dot(a, a),
        dot(b, b),
        dot(c, c),
        dot(a, c),
        dot(b, c),
      ];
      const xs = ac / aa;
      const ys = bc / bb;
      need(
        !Number.isInteger(xs) && !Number.isInteger(ys),
        "꼭짓점이 정수입니다.",
      );
      const near = (v: number) => Math.round(v);
      need(
        [xs, ys].every(
          (v) => Math.abs(Math.abs(v - Math.floor(v)) - 0.5) > 0.01,
        ),
        "꼭짓점이 두 정수의 한가운데입니다.",
      );
      const [x0, y0] = [near(xs), near(ys)];
      const g = (x: number, y: number) =>
        sum(a.map((v, i) => (x * v + y * b[i] - c[i]) ** 2));
      const v = g(x0, y0);
      const m = cc - (ac * ac) / aa - (bc * bc) / bb;
      const XT = [0, 1].map((i) =>
        [0, 1].map((j) => linT([A[i][j], B[i][j], -C[i][j]])),
      );
      const gT = `${aa}x^2${sgn(-2 * ac)}x+${bb}y^2${sgn(-2 * bc)}y+${cc}`
        .replace(/\+-/g, "-")
        .replace(/([+-])1([xy])/g, "$1$2");
      const sqT = `${aa}\\left(x${xs > 0 ? "-" : "+"}${frT(Math.abs(xs))}\\right)^2+${bb}\\left(y${ys > 0 ? "-" : "+"}${frT(Math.abs(ys))}\\right)^2${m < 0 ? "-" : "+"}${frT(Math.abs(m))}`;
      // 흔한 오류: 꼭짓점의 정수 부분(내림)을 고름
      const [xo, yo] = [x0 > xs ? x0 - 1 : x0 + 1, y0 > ys ? y0 - 1 : y0 + 1];
      need(g(xo, yo) > v, "반대쪽 정수가 더 작습니다.");
      const same = x0 > xs === y0 > ys;
      return {
        branch: same
          ? "두 꼭짓점을 같은 쪽으로 옮김"
          : "두 꼭짓점을 다른 쪽으로 옮김",
        slots: [mat(A), mat(B), mat(C)],
        answer: `$${v}$`,
        steps: [
          `$xA+yB-C=${mat(XT)}$이다.`,
          row(
            `$A$와 $B$의 같은 자리 성분의 곱의 합이 $${a
              .flatMap((v, i) =>
                v && b[i] ? [`${wrap(v)}\\times ${wrap(b[i])}`] : [],
              )
              .join(
                "+",
              )}=0$이므로 제곱의 합을 전개하면 $xy$항이 없어져 $g(x, y)=${gT}$이다.`,
            `성분의 제곱의 합을 전개했으나 $xy$항이 없어지는 것을 정리하지 못했다.`,
            [
              `$x$가 든 부분과 $y$가 든 부분을 나누어 각각 전개해도 같은 식을 얻는다.`,
              `${aa},${ac},${bb},${bc},${cc}`,
            ],
            [
              `제곱을 전개할 때 일차항에 $2$를 곱하지 않아 일차항을 $${-ac}x$, $${-bc}y$로 계산했다.`,
              `${aa},${ac / 2},${bb},${bc / 2},${cc}`,
            ],
            `${aa},${ac},${bb},${bc},${cc}`,
          ),
          row(
            `완전제곱식으로 고치면 $g(x, y)=${sqT}$이므로 두 꼭짓점은 $x=${frT(xs)}$, $y=${frT(ys)}$이다.`,
            `$x$, $y$ 가운데 한 문자의 꼭짓점만 바르게 구했다.`,
            [
              `$x$에 대한 이차식과 $y$에 대한 이차식의 꼭짓점을 따로 구해도 $x=${frT(xs)}$, $y=${frT(ys)}$이다.`,
              `${xs},${ys}`,
            ],
            [
              `꼭짓점을 구할 때 일차항의 계수를 이차항의 계수로 나누기만 하여 $x=${frT(2 * xs)}$, $y=${frT(2 * ys)}$로 구했다.`,
              `${2 * xs},${2 * ys}`,
            ],
            `${xs},${ys}`,
          ),
          row(
            `$x$, $y$는 정수이고 각 부분은 꼭짓점에서 멀어질수록 커지므로, $${frT(xs)}$에 가장 가까운 정수 $x=${x0}$, $${frT(ys)}$에 가장 가까운 정수 $y=${y0}$일 때 가장 작고, 그 값은 $${v}$이다. 꼭짓점의 반대쪽에 있는 정수 $x=${xo}$, $y=${yo}$를 고르면 $g(${xo}, ${yo})=${g(xo, yo)}$이어서 더 크다.`,
            `꼭짓점 양쪽의 정수를 찾았으나 어느 쪽이 꼭짓점에 더 가까운지 견주지 못했다.`,
            [
              `꼭짓점 양쪽의 정수로 만든 네 쌍에서 $g(x, y)$의 값을 모두 구해 견주어도 가장 작은 값은 $${v}$이다.`,
              v,
            ],
            [
              `꼭짓점에서 가까운 쪽을 견주지 않고 반대쪽 정수 $x=${xo}$, $y=${yo}$를 골라 $${g(xo, yo)}$을 답했다.`,
              g(xo, yo),
            ],
            v,
          ),
          `따라서 최솟값은 $g(${x0}, ${y0})=${v}$이다.`,
        ],
      };
    },
    check([a, b, c]) {
      const known = { A: readM(a), B: readM(b), C: readM(c) };
      const es = entryEqs("xA+yB-C=O", known).flat();
      const g = es.reduce((s, e) => plus(s, times(e, e)), n(0) as Sum);
      let best = Infinity;
      for (let x = -20; x <= 20; x++)
        for (let y = -20; y <= 20; y++)
          best = Math.min(best, num(put(put(g, "x", x), "y", y)));
      return res(exact(best), [eq("", g)], [eq("", g)], [eq("", exact(best))]);
    },
  }),
];
