/**
 * HC10231 이차방정식의 실근의 부호 — 심화중.
 *
 * 경우를 나누어 합치는 문항: 적어도 한 근이 양수, 양수인 근이 하나뿐, 서로 다른 세 실근을 갖는 사차방정식,
 * 두 방정식 가운데 적어도 하나, 절댓값의 비가 주어진 두 근, 실근이 둘뿐인 |x| 의 방정식.
 */
import { eq, minus, n, need, rat, res, scale, times, type Sum } from "../../check";
import { spec, type HighSpec } from "../../spec";
import {
  Qn,
  atK,
  endsOf,
  integersIn,
  kSigns,
  qTex,
  readEq,
  region,
  regionText,
  rootSigns,
  signsOf,
  tri,
  zerosOf,
  type RootSigns,
} from "./check";
import { DOUBLE, bothOf, edges, intList, setChoices, zeroRows } from "./c31a";
import {
  AB,
  DISC,
  PROD,
  SOLVE_QUAD,
  SUM,
  VIETA,
  and,
  andAll,
  bounded,
  eqT,
  intsIn,
  lineK,
  or,
  sameSet,
  setT,
  solveK,
  vieta,
  type KSet,
} from "./c31kit";
import { P, coP, factorK, kroots, listT, pick, texts, type Co } from "./kit";
import { pull, surd } from "../equations/kit";

const QUARTIC = "h1-02-15-c1";
const QUARTIC_COUNT = "h1-02-15-c2";
/** HC10207 절댓값 기호를 포함한 방정식: 치환 · 실근의 개수 */
const ABS_SUB = "h1-02-07-c4";
const ABS_COUNT = "h1-02-07-c5";
/** 서로 다른 실근의 개수 · 양수인 근의 개수(중근은 한 번) */
export const posCount = (r: RootSigns) => signsOf(r).filter((s) => s > 0).length;
export const xCount = (r: RootSigns) => signsOf(r).reduce((s, v) => s + (v > 0 ? 2 : v === 0 ? 1 : 0), 0);
/** x^4+Bx^2+C 의 글 */
export const quartT = (B: P, C: P) => {
  const t = eqT(P.num(1), B, C);
  return `x^4${t.slice(3).replace("x", "x^2")}`;
};
/** x^2+B|x|+C 의 글 */
const absT = (B: P, C: P) => {
  const t = eqT(P.num(1), B, C);
  return `x^2${t.slice(3).replace("x", "|x|")}`;
};
export const asT = (text: string) => readEq(text.replace(/x\^2/g, "x").replace(/x\^4/g, "x^2"));
const absAsT = (text: string) => readEq(text.replace(/x\^2/g, "x^2").replace(/\|x\|/g, "x"));

export const c31d: readonly HighSpec[] = [
  /* ── 심화중 ── */
  spec({
    key: "at-least-one-positive-root-range",
    format: "객관식",
    difficulty: "심화중",
    title: "적어도 한 근이 양수인 이차방정식과 k의 범위",
    ability: "reasoning",
    plan: "적어도 한 근이 양수인 경우를 두 근의 곱이 음수인 경우와 곱이 0 이상이고 합이 양수인 경우로 나누어 합친다.",
    why: "곱이 음수이면 판별식이 저절로 양수이고, 곱이 0 이상이면 판별식과 합의 조건이 함께 필요하며, 한 근이 0인 경우를 빠뜨리지 않아야 한다.",
    concepts: [1, 2],
    pre: [DISC, VIETA, SOLVE_QUAD],
    prompt: `$x$에 대한 이차방정식 $@=0$이 실근을 갖고, 적어도 한 근이 양수가 되도록 하는 실수 $k$의 값의 범위는? ${DOUBLE}`,
    args: [
      [[2, 1, -4], [-1, 1, -6]],
      [[-2, 1, -4], [2, 1, 0]],
      [[2, 1, -4], [1, 1, -2]],
      [[-2, 1, -2], [-1, 1, -8]],
      [[1, 1, -4], [2, 1, 2]],
    ] as [B: Co, C: Co][],
    make(B0: Co, C0: Co) {
      const v = vieta(1, coP(B0), coP(C0));
      const D = lineK(v.d.poly, ">=", v.d.name);
      const Mneg = lineK(v.M, "<", PROD);
      const S = lineK(v.S, ">", SUM);
      const Mge = solveK(v.M, ">=");
      const second = andAll(D.set, S.set, Mge);
      const ans = or(Mneg.set, second);
      need(ans.length > 0 && second.length > 0 && !sameSet(ans, Mneg.set) && !sameSet(ans, second), "두 경우가 모두 답에 들어야 합니다.");
      const right = setT(ans);
      const wrongs: [KSet, string][] = [
        [andAll(D.set, S.set, solveK(v.M, ">")), "두 근이 모두 양수인 경우만 세었다."],
        [Mneg.set, "두 근의 부호가 서로 다른 경우만 세었다."],
        [or(Mneg.set, and(S.set, Mge)), "두 근의 곱이 $0$ 이상인 경우에 판별식의 조건을 빠뜨렸다."],
        [or(Mneg.set, andAll(D.set, S.set, solveK(v.M, ">"))), "한 근이 $0$이고 다른 근이 양수인 경우를 빠뜨렸다."],
        [or(Mneg.set, andAll(D.set, solveK(v.S, "<"), Mge)), "두 근의 합의 부호를 거꾸로 세워 적어도 한 근이 음수인 범위를 구했다."],
        [and(D.set, S.set), "두 근의 합이 양수인 것만으로 적어도 한 근이 양수라고 보아 두 근의 부호가 서로 다르고 합이 음수인 경우를 빠뜨렸다."],
      ];
      return {
        branch: ans.length === 1 ? "두 경우가 이어짐" : "두 경우가 떨어짐",
        slots: [v.text],
        answer: right,
        steps: [
          `두 근을 ${AB}라 하면 적어도 한 근이 양수인 경우는 두 근의 부호가 서로 다른 경우와, 두 근의 곱이 $0$ 이상이면서 양수인 근이 있는 경우로 나뉜다.`,
          `두 근의 부호가 서로 다르면 판별식은 저절로 양수이다. ${Mneg.text}이다.`,
          `두 근의 곱이 $0$ 이상이면 두 근이 모두 $0$ 이상이거나 모두 $0$ 이하이므로 양수인 근이 있으려면 $${SUM}>0$이어야 하고, 두 근이 실수여야 한다. ${D.text}이고, ${S.text}이며, $${PROD}\\ge 0$에서 ${setT(Mge)}이므로 공통부분은 ${setT(second)}이다.`,
          `두 경우를 합치면 ${right}이다.`,
        ],
        wrong: texts(right, setChoices(wrongs)),
      };
    },
    check([f]) {
      const text = `${f}=0`;
      const ps = kSigns(readEq(text), (r) => posCount(r) >= 1 && r.kind === "roots", true);
      return res(regionText(ps), edges(text));
    },
  }),
  spec({
    key: "quartic-three-real-roots-square-sum",
    format: "객관식",
    difficulty: "심화중",
    title: "서로 다른 세 실근을 갖는 사차방정식과 그 세 실근의 제곱의 합",
    ability: "reasoning",
    plan: "x^2=t로 놓으면 서로 다른 세 실근은 t의 한 근이 0이고 다른 근이 양수인 경우뿐이므로, 상수항이 0인 k 가운데 다른 근이 양수인 것을 고른 뒤 세 실근의 제곱의 합을 구한다.",
    why: "실근이 세 개인 경우를 t=0인 근으로 읽어 내고, 상수항이 0인 k 두 개 가운데 다른 근의 부호로 하나를 버려야 한다.",
    concepts: [1, 2],
    pre: [QUARTIC, QUARTIC_COUNT, VIETA, SOLVE_QUAD],
    prompt: "$x$에 대한 사차방정식 $@=0$이 서로 다른 세 실근을 가질 때, 세 실근의 제곱의 합은? (단, $k$는 실수이다.)",
    args: [
      [[1, 1, -2], -1, 6, 0],
      [[-1, 1, -1], 6, -6, 1],
      [[2, 1, 1], -4, 6, 2],
      [[2, 1, -1], -3, 6, 3],
      [[2, 1, 1], -6, 6, 4],
    ] as [B: Co, p: number, q: number, under: number][],
    make(B0: Co, p: number, q: number, under: number) {
      const B = coP(B0);
      const C = P.v("k").minus(p).times(P.v("k").minus(q));
      const other = (k: number) => -B.put("k", k).n;
      need(other(p) > 0 && other(q) < 0, "한 값만 남아야 합니다.");
      const v = 2 * other(p);
      return {
        branch: p < q ? "작은 값이 남음" : "큰 값이 남음",
        slots: [quartT(B, C)],
        answer: `$${v}$`,
        steps: [
          `$x^2=t$로 놓으면 $t$에 대한 이차방정식 $${eqT(P.num(1), B, C).replace(/x/g, "t")}=0$을 얻는다. $t$의 양수인 근에서 실근이 두 개, $t=0$에서 실근 $x=0$ 하나가 나오고, $t$의 음수인 근에서는 실근이 없다.`,
          "서로 다른 실근이 세 개이려면 $t$의 한 근이 $0$이고 다른 근이 양수여야 한다. $t$의 두 근이 모두 양수이면 실근이 네 개, 양수인 근이 하나뿐이고 $0$이 근이 아니면 실근이 두 개이기 때문이다.",
          `$t=0$이 근이므로 상수항이 $0$이다. $${C.tex}=0$, 곧 $${factorK(C)}=0$에서 $k=${Math.min(p, q)}$ 또는 $k=${Math.max(p, q)}$이다. 다른 근은 근과 계수의 관계에 따라 $${B.times(-1).tex}$이다.`,
          `$k=${p}$이면 다른 근은 $${other(p)}$로 양수이므로 실근은 $x=0$, $x=\\pm ${surd(pull(other(p)))}$이다. $k=${q}$이면 다른 근이 $${other(q)}$로 음수여서 실근은 $x=0$ 하나뿐이므로 버린다.`,
          `따라서 세 실근의 제곱의 합은 $0+${other(p)}+${other(p)}=${v}$이다.`,
        ],
        wrong: pick(
          v,
          [
            [other(p), "세 실근의 제곱의 합을 $t$의 양수인 근 하나로 보았다."],
            [2 * Math.abs(other(q)), `버려야 할 $k=${q}$에서 다른 근의 절댓값으로 계산했다.`],
            [other(p) + other(q), "상수항이 $0$인 두 $k$에서 나온 $t$의 다른 근을 모두 더했다."],
            [2 * other(p) + 2 * other(q), "상수항이 $0$인 두 $k$를 모두 남겨 각각의 제곱의 합을 더했다."],
            [4 * other(p), "양수인 근에서 나온 두 실근을 각각 두 번 세었다."],
            [2 * other(p) ** 2, `$x^2=t$를 거꾸로 읽어 세 실근을 $0$, $\\pm${other(p)}$로 보았다.`],
            [other(p) ** 2, `세 실근의 제곱의 합을 $t$의 두 근 $0$, $${other(p)}$의 제곱의 합으로 보았다.`],
            [0, "세 실근의 제곱의 합 대신 세 실근의 합을 구했다."],
          ],
          under,
        ),
      };
    },
    check([f]) {
      const g = asT(`${f}=0`);
      const [A, B, C] = tri(g);
      const ks = zerosOf(C).exact.filter((k) => xCount(rootSigns([atK(A, k), atK(B, k), atK(C, k)])) === 3);
      need(ks.length === 1, "k 가 하나로 정해지지 않습니다.");
      // 세 실근 0, ±√t 의 제곱의 합은 2t 이고, t 는 x(x+B)=0 의 다른 근이다.
      const t = atK(B, ks[0]).neg();
      return res(rat(t.mul(Qn(2))), [...zerosOf(C).exact.map(rat), ...zerosOf(C).exact.map((k) => rat(atK(B, k).neg()))]);
    },
  }),
  spec({
    key: "exactly-one-positive-root-integer-count",
    format: "단답형",
    difficulty: "심화중",
    title: "서로 다른 두 실근 가운데 양수인 근이 하나뿐인 이차방정식과 정수 k의 개수",
    ability: "reasoning",
    plan: "양수인 근이 하나뿐인 경우를 두 근의 부호가 서로 다른 경우와 한 근이 0이고 다른 근이 양수인 경우로 나누어 센다.",
    why: "두 근의 곱이 음수인 범위만 세면 한 근이 0인 경우를 놓치고, 곱이 0인 k는 다른 근의 부호로 골라야 한다.",
    concepts: [1, 2],
    pre: [VIETA, SOLVE_QUAD],
    prompt: "$x$에 대한 이차방정식 $@=0$이 서로 다른 두 실근을 갖고, 그 가운데 양수인 근이 하나뿐이도록 하는 정수 $k$의 개수를 구하시오.",
    args: [
      [[1, 1, -3], 1, 4, 1],
      [[-1, 1, -5], 2, 6, 1],
      [[-1, 1, 2], -6, 0, 1],
      [[1, 1, -2], -2, 6, 1],
      [[-1, 1, 0], -3, 6, 1],
    ] as [B: Co, p: number, q: number, m: number][],
    make(B0: Co, p: number, q: number, m: number) {
      const B = coP(B0);
      const C = P.v("k").minus(p).times(P.v("k").minus(q)).times(m);
      const v = vieta(1, B, C);
      const Mneg = lineK(v.M, "<", PROD);
      need(bounded(Mneg.set), "범위가 끝없습니다.");
      const other = (k: number) => -B.put("k", k).n;
      const [lo, hi] = [Math.min(p, q), Math.max(p, q)];
      const extra = [lo, hi].filter((k) => other(k) > 0);
      need(extra.length === 1, "곱이 0 인 k 가운데 하나만 남아야 합니다.");
      const drop = lo === extra[0] ? hi : lo;
      const ks = [...intsIn(Mneg.set), ...extra].sort((a, b) => a - b);
      return {
        branch: extra[0] === lo ? "작은 끝이 더해짐" : "큰 끝이 더해짐",
        slots: [v.text],
        answer: `$${ks.length}$`,
        steps: [
          `두 근을 ${AB}라 하면 서로 다른 두 실근 가운데 양수인 근이 하나뿐인 경우는 두 근의 부호가 서로 다른 경우와, 한 근이 $0$이고 다른 근이 양수인 경우이다.`,
          `두 근의 부호가 서로 다르면 판별식은 저절로 양수이다. ${Mneg.text}이므로 정수 $k$는 ${intList(intsIn(Mneg.set))}이다.`,
          `한 근이 $0$이면 $${PROD}=0$이므로 $k=${lo}$ 또는 $k=${hi}$이고, 다른 근은 두 근의 합 $${SUM}=${v.S.tex}$와 같다. $k=${extra[0]}$이면 다른 근이 $${other(extra[0])}$로 양수이므로 조건에 맞고, $k=${drop}$이면 다른 근이 $${other(drop)}$${other(drop) === 0 ? "이어서 두 근이 모두 $0$이므로" : "로 음수이므로"} 버린다.`,
          `따라서 정수 $k$는 모두 $${ks.length}$개이다.`,
        ],
      };
    },
    check([f]) {
      const g = readEq(`${f}=0`);
      const ps = kSigns(g, (r) => r.kind === "roots" && !r.double && r.signs.length === 2 && posCount(r) === 1, true);
      const [A, B, C] = tri(g);
      void A;
      return res(n(integersIn(ps).length), [
        ...zerosOf(C).exact.map(rat),
        ...zerosOf(C).exact.map((k) => rat(atK(B, k).neg())),
        eq(SUM, scale(B, -1)),
      ]);
    },
  }),
  spec({
    key: "either-equation-both-negative-integer-count",
    format: "단답형",
    difficulty: "심화중",
    title: "두 이차방정식 가운데 적어도 하나가 음수인 두 근을 가질 조건과 정수 k의 개수",
    ability: "reasoning",
    plan: "두 방정식 각각의 «두 근이 모두 음수일» 범위를 구한 뒤 합집합에서 정수를 센다.",
    why: "«적어도 하나»이므로 두 범위의 공통부분이 아니라 합을 세야 하고, 겹치는 정수를 두 번 세지 않아야 한다.",
    concepts: [1],
    pre: [DISC, VIETA, SOLVE_QUAD],
    prompt: `두 이차방정식 $@=0$, $@=0$ 가운데 적어도 하나가 음수인 두 근을 갖도록 하는 정수 $k$의 개수를 구하시오. ${DOUBLE}`,
    args: [
      [[2, 1, -3], [-2, 1, -7], [2, 1, -2], [-2, 1, -6]],
      [[2, 1, -5], [-3, 1, -11], [2, 1, -4], [-3, 1, -10]],
      [[2, 1, -3], [-1, 1, -9], [2, 1, -4], [-3, 1, -10]],
      [[2, 1, -1], [-1, 1, -7], [2, 1, -4], [-1, 1, -10]],
      [[2, 1, -2], [-1, 1, -14], [2, 1, -1], [-3, 1, -7]],
    ] as [B1: Co, C1: Co, B2: Co, C2: Co][],
    make(B1: Co, C1: Co, B2: Co, C2: Co) {
      const parts = [
        [B1, C1],
        [B2, C2],
      ].map(([B, C]) => {
        const v = vieta(1, coP(B), coP(C));
        const D = lineK(v.d.poly, ">=", v.d.name);
        const S = lineK(v.S, "<", SUM);
        const M = lineK(v.M, ">", PROD);
        const set = andAll(D.set, S.set, M.set);
        need(bounded(set) && intsIn(set).length >= 2, "정수가 너무 적습니다.");
        need(!sameSet(and(S.set, M.set), set), "판별식이 범위를 좁히지 않습니다.");
        return { v, D, S, M, set };
      });
      const [a, b] = parts;
      const both = and(a.set, b.set);
      need(intsIn(both).length >= 1, "두 범위가 겹치는 정수가 있어야 합니다.");
      need(!sameSet(both, a.set) && !sameSet(both, b.set), "한 범위가 다른 범위를 품으면 안 됩니다.");
      const ans = or(a.set, b.set);
      const ks = intsIn(ans);
      return {
        branch: a.set[0][0] < b.set[0][0] ? "앞의 범위가 왼쪽" : "앞의 범위가 오른쪽",
        slots: [a.v.text, b.v.text],
        answer: `$${ks.length}$`,
        steps: [
          `두 근이 모두 음수이려면 판별식 $D\\ge 0$이고 두 근의 합은 음수, 두 근의 곱은 양수여야 한다.`,
          `이차방정식 $${a.v.text}=0$의 두 근을 ${AB}라 하면 ${a.D.text}이고, ${a.S.text}, ${a.M.text}이므로 ${setT(a.set)}이다.`,
          `이차방정식 $${b.v.text}=0$의 두 근을 $\\gamma$, $\\delta$라 하면 ${b.D.text}이고, ${b.S.text.replace(SUM, "\\gamma+\\delta")}, ${b.M.text.replace(PROD, "\\gamma\\delta")}이므로 ${setT(b.set)}이다.`,
          `두 방정식 가운데 어느 하나라도 음수인 두 근을 가지면 되므로 두 범위를 합친 ${setT(ans)}에서 정수 $k$는 ${intList(ks)}이다. 두 범위에 함께 드는 ${listT(intsIn(both))}는 한 번만 센다.`,
        ],
      };
    },
    check([f1, f2]) {
      const [g1, g2] = [readEq(`${f1}=0`), readEq(`${f2}=0`)];
      const [t1, t2] = [tri(g1), tri(g2)];
      const at = (t: [Sum, Sum, Sum], v: ReturnType<typeof Qn>) => rootSigns([atK(t[0], v), atK(t[1], v), atK(t[2], v)]);
      const events = [t1, t2].flatMap(([A, B, C]) => [A, B, C, minus(times(scale(A, 4), C), times(B, B))]);
      const ps = region((v) => bothOf(-1)(at(t1, v)) || bothOf(-1)(at(t2, v)), events);
      return res(n(integersIn(ps).length), [
        ...zeroRows(g1).flat(),
        ...zeroRows(g2).flat(),
        eq(SUM, scale(t1[1], -1)),
        eq(PROD, t1[2]),
        eq("\\gamma+\\delta", scale(t2[1], -1)),
        eq("\\gamma\\delta", t2[2]),
      ]);
    },
  }),
  spec({
    key: "abs-ratio-opposite-signs-value-written",
    format: "서술형",
    difficulty: "심화중",
    title: "부호가 서로 다른 두 근의 절댓값의 비가 주어진 이차방정식의 k",
    ability: "reasoning",
    plan: "절댓값이 작은 근을 u로 놓고 다른 근을 -lu로 나타내 두 근의 합과 곱 사이의 관계식을 세우고, u의 부호를 두 근의 합의 부호로 옮겨 후보를 거른다.",
    why: "절댓값의 비를 부호를 써서 두 근 사이의 등식으로 바꾸어야 하고, 관계식으로 얻은 두 후보 가운데 어느 근의 절댓값이 큰지가 거꾸로 된 것을 두 근의 합의 부호로 버려야 한다.",
    concepts: [2],
    pre: [VIETA, SOLVE_QUAD],
    prompt: [
      "$x$에 대한 이차방정식 $@=0$의 두 근의 부호가 서로 다르고, 음수인 근의 절댓값이 양수인 근의 $@$배일 때, 실수 $k$의 값을 구하고, 그 과정을 서술하시오.",
      "$x$에 대한 이차방정식 $@=0$의 두 근의 부호가 서로 다르고, 양수인 근이 음수인 근의 절댓값의 $@$배일 때, 실수 $k$의 값을 구하고, 그 과정을 서술하시오.",
    ],
    args: [
      [0, 2, -3, 2, -10, 1],
      [1, 3, -2, -3, -3, 8],
      [0, 3, -4, -3, 3, 2],
      [1, 2, 2, 4, -8, 0],
      [0, 2, -1, 4, -10, -2],
    ] as [form: 0 | 1, l: number, b: number, c: number, e: number, r: number][],
    make(form: 0 | 1, l: number, b: number, c: number, e: number, r: number) {
      // α+β = k+b, αβ = ck+e. 절댓값이 작은 근 u, 다른 근 -lu: α+β=(1-l)u, αβ=-lu^2 ⇒ (l-1)^2 αβ = -l(α+β)^2
      const S = P.v("k").plus(b);
      const M = P.v("k").times(c).plus(e);
      const q = (l - 1) ** 2;
      const rel = M.times(q).plus(S.times(S).times(l));
      const rs = [...new Set(kroots(rel))];
      need(rs.length === 2 && rs.includes(r), "후보가 둘이 아닙니다.");
      const other = rs[0] === r ? rs[1] : rs[0];
      const sAt = (k: number) => S.put("k", k).n;
      // form 0: u 는 양수인 근 → α+β=(1-l)u<0, form 1: u 는 음수인 근 → α+β>0
      const want = form ? 1 : -1;
      need(Math.sign(sAt(r)) === want && Math.sign(sAt(other)) === -want, "한 후보만 남아야 합니다.");
      const u = (k: number) => sAt(k) / (1 - l);
      need(Number.isInteger(u(r)) && Number.isInteger(u(other)), "근이 정수가 아닙니다.");
      const relT = `${q === 1 ? "" : q}${PROD}=-${l}(${SUM})^2`;
      const small = form ? "음수인 근" : "양수인 근";
      return {
        branch: form ? "양수인 근의 절댓값이 더 큼" : "음수인 근의 절댓값이 더 큼",
        form,
        slots: [eqT(P.num(1), S.times(-1), M), l],
        answer: `$k=${r}$`,
        steps: [
          `${small}을 $u$라 하면 다른 근은 부호가 반대이고 절댓값이 $${l}$배이므로 $-${l}u$이다. 이때 $u${form ? "<" : ">"}0$이다.`,
          [
            `두 근의 합은 $u-${l}u=-${l - 1 === 1 ? "" : l - 1}u$, 곱은 $-${l}u^2$이므로 $${relT}$이다. 근과 계수의 관계에 따라 $${SUM}=${S.tex}$, $${PROD}=${M.tex}$이므로 $${q === 1 ? "" : q}(${M.tex})=-${l}(${S.tex})^2$, 곧 $${factorK(rel)}=0$에서 $k=${Math.min(...rs)}$ 또는 $k=${Math.max(...rs)}$이다.`,
            "다른 근을 $u$로 나타냈으나 두 근의 합과 곱 사이의 관계식을 세우지 못했다.",
            `두 근을 $u$, $-${l}u$로 놓고 근과 계수의 관계에서 얻은 두 식으로 $u$를 없애도 같은 식을 얻는다.`,
            `다른 근을 $${l}u$로 놓아 두 근의 부호가 서로 다르다는 것을 쓰지 않았다.`,
          ],
          [
            `$u${form ? "<" : ">"}0$이므로 두 근의 합 $-${l - 1 === 1 ? "" : l - 1}u$는 ${form ? "양수" : "음수"}이다. 곧 $${S.tex}${form ? ">" : "<"}0$에서 $k${form ? ">" : "<"}${-b}$이어야 한다.`,
            "두 근의 합의 부호를 따지려 했으나 그 부호를 정하지 못했다.",
            "구한 두 값을 방정식에 넣어 두 근을 직접 구한 뒤 어느 근의 절댓값이 큰지 확인해도 된다.",
            `두 근의 합의 부호를 거꾸로 보아 $k${form ? "<" : ">"}${-b}$로 놓았다.`,
          ],
          [
            `$k=${r}$이면 $${SUM}=${sAt(r)}$이므로 조건에 맞고, 이때 두 근은 $${u(r)}$, $${-l * u(r)}$이다. $k=${other}$이면 $${SUM}=${sAt(other)}$이어서 두 근이 $${u(other)}$, $${-l * u(other)}$로 ${form ? "음수인 근" : "양수인 근"}의 절댓값이 더 크므로 버린다.`,
            "두 후보 가운데 하나를 버렸으나 그 까닭을 밝히지 않았다.",
            `$k=${other}$일 때의 방정식을 풀어 절댓값이 큰 근의 부호가 조건과 반대임을 보여도 된다.`,
            "구한 두 값을 모두 답으로 적었다.",
          ],
          `따라서 $k=${r}$이다.`,
        ],
      };
    },
    check([f, l], form) {
      const g = readEq(`${f}=0`);
      const [A, B, C] = tri(g);
      const L = Number(l);
      // 두 근 h∓√s(h=-B/2, s=h^2-C)에서 «절댓값이 큰 근 = -L × 다른 근»을 제곱해 k 의 식으로 만든다.
      const h = times(B, rat(Qn(-1, 2)));
      const s = minus(times(h, h), C);
      const poly = minus(scale(s, (L - 1) ** 2), scale(times(h, h), (L + 1) ** 2));
      const ks = zerosOf(poly).exact.filter((k) => {
        const hv = atK(h, k);
        const r = rootSigns([atK(A, k), atK(B, k), atK(C, k)]);
        // 음수인 근의 절댓값이 크면 h<0, 양수인 근이 크면 h>0
        return r.kind === "roots" && r.signs.join() === "-1,1" && hv.cmp(Qn(0)) === (form ? 1 : -1);
      });
      need(ks.length === 1, "하나로 정해지지 않습니다.");
      return res(`$k=${qTex(ks[0])}$`, [...zerosOf(poly).exact.map(rat), eq(SUM, scale(B, -1)), eq(PROD, C)], zerosOf(B).exact.map(rat), [rat(ks[0])]);
    },
  }),
  spec({
    key: "abs-equation-two-real-roots-range-written",
    format: "서술형",
    difficulty: "심화중",
    title: "|x|로 치환한 이차방정식의 근의 부호와 실근이 두 개인 방정식",
    ability: "reasoning",
    plan: "|x|=t로 놓아 서로 다른 실근이 두 개인 조건을 t의 양수인 근이 하나뿐이고 0이 근이 아닌 조건으로 바꾸고, 부호가 다른 두 근인 경우와 양수인 중근인 경우를 합친다.",
    why: "실근의 개수를 t의 근의 부호로 옮겨야 하고, 곱이 음수인 경우만 보면 양수인 중근을 놓치며, 중근인 k 가운데 음수인 중근은 버려야 한다.",
    concepts: [1, 2],
    pre: [ABS_SUB, ABS_COUNT, DISC, VIETA, SOLVE_QUAD],
    prompt: "$x$에 대한 방정식 $@=0$의 서로 다른 실근이 두 개가 되도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
    args: [
      [[2, 1, -5], [1, 1, -3]],
      [[-2, 1, -5], [-1, 1, -7]],
      [[2, 1, 3], [-2, 1, -9]],
      [[-2, 1, -5], [2, 1, 7]],
      [[1, 1, -5], [1, 1, 3]],
    ] as [B: Co, C: Co][],
    make(B0: Co, C0: Co) {
      const B = coP(B0);
      const C = coP(C0);
      const v = vieta(1, B, C);
      const M = lineK(v.M, "<", PROD);
      const dz = [...new Set(kroots(v.d.poly))];
      need(dz.length === 2, "판별식이 0 인 k 가 둘이어야 합니다.");
      const tAt = (k: number) => v.S.put("k", k).n / 2;
      const good = dz.filter((k) => tAt(k) > 0);
      const bad = dz.filter((k) => tAt(k) < 0);
      need(good.length === 1 && bad.length === 1, "양수인 중근과 음수인 중근이 하나씩이어야 합니다.");
      need(!intsInPoint(M.set, good[0]), "양수인 중근이 곱의 범위 밖이어야 합니다.");
      const ans = or(M.set, [[good[0], true, good[0], true]]);
      const right = pointSetT(ans);
      const tText = eqT(P.num(1), B, C).replace(/x/g, "t");
      return {
        branch: good[0] < bad[0] ? "작은 쪽이 양수인 중근" : "큰 쪽이 양수인 중근",
        slots: [absT(B, C)],
        answer: right,
        steps: [
          `$|x|=t$로 놓으면 $x^2=t^2$이므로 $t$에 대한 이차방정식 $${tText}=0$을 얻는다. $t$의 양수인 근 하나에서 $x$는 두 개, $t=0$에서 $x=0$ 하나가 나오고, $t$의 음수인 근은 $|x|$가 될 수 없다.`,
          [
            `서로 다른 실근이 두 개이려면 $t$의 양수인 근이 하나뿐이고 $0$이 근이 아니어야 한다. 곧 $t$의 두 근의 부호가 서로 다르거나, $t$가 양수인 중근을 가져야 한다. $t$의 두 근을 ${AB}라 하면 근과 계수의 관계에 따라 $${SUM}=${v.S.tex}$, $${PROD}=${v.M.tex}$이다.`,
            "실근의 개수를 $t$의 근으로 옮겼으나 경우를 다 나누지 못했다.",
            "$t$의 두 근의 부호에 따라 실근의 개수를 표로 정리해 두 개인 경우를 골라도 된다.",
            "$t$에 대한 이차방정식이 서로 다른 두 실근을 가질 조건만 세웠다.",
          ],
          [
            `두 근의 부호가 서로 다르면 판별식은 저절로 양수이고, ${M.text}이다.`,
            "두 근의 부호가 서로 다를 조건을 세웠으나 범위를 구하지 못했다.",
            "이차항의 계수가 $1$이므로 두 근의 곱은 상수항과 같다. 상수항이 음수일 조건으로 바로 세워도 된다.",
            "두 근의 곱이 $0$인 경우까지 넣어 범위에 등호를 넣었다.",
          ],
          [
            `$t$가 중근을 가지려면 $${v.d.name}=${v.d.chain}=0$, 곧 $${factorK(v.d.poly)}=0$에서 $k=${Math.min(...dz)}$ 또는 $k=${Math.max(...dz)}$이다. 중근은 $t=\\dfrac{${SUM}}{2}$이므로 $k=${good[0]}$이면 $t=${ftq(tAt(good[0]))}$로 양수이고, $k=${bad[0]}$이면 $t=${ftq(tAt(bad[0]))}$로 음수여서 실근이 없으므로 버린다.`,
            "중근을 갖는 $k$를 구했으나 중근의 부호를 따지지 못했다.",
            "중근을 갖는 $k$를 방정식에 넣어 $t$의 근을 직접 구해도 된다.",
            "중근을 갖는 두 $k$를 모두 넣었다.",
          ],
          [
            `두 경우를 합치면 구하는 범위는 ${right}이다.`,
            "두 경우를 구했으나 합치지 못했다.",
            "수직선 위에 두 경우를 함께 나타내어 읽어도 된다.",
            `양수인 중근인 경우를 빠뜨리고 ${setT(M.set)}만 답으로 적었다.`,
          ],
        ],
      };
    },
    check([f]) {
      const g = absAsT(`${f}=0`);
      const ps = kSigns(g, (r) => xCount(r) === 2, true);
      const [, B, C] = tri(g);
      const D = minus(times(B, B), scale(C, 4));
      const Dz = zerosOf(D).exact;
      return res(pieceText(ps), [eq(SUM, scale(B, -1)), eq(PROD, C)], zerosOf(C).exact.map(rat), [...Dz.map(rat), ...Dz.map((k) => rat(atK(B, k).neg().div(Qn(2))))], endsOf(ps).map(rat));
    },
  }),
];

const ftq = (v: number) => (Number.isInteger(v) ? `${v}` : `\\dfrac{${v * 2}}{2}`);
const intsInPoint = (s: KSet, v: number) => s.some(([lo, loIn, hi, hiIn]) => (v > lo || (loIn && v === lo)) && (v < hi || (hiIn && v === hi)));
/** 한 점이 섞인 범위의 글: 점은 «k=v» 로 쓴다. */
export function pointSetT(s: KSet): string {
  return s.map((iv) => (iv[0] === iv[2] ? `$k=${iv[0]}$` : setT([iv]))).join(" 또는 ");
}
/** 검산 쪽 범위의 글(한 점은 «k=v») */
function pieceText(ps: ReturnType<typeof kSigns>): string {
  return regionText(ps);
}

