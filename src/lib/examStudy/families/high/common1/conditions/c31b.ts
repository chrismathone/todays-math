/**
 * HC10231 이차방정식의 실근의 부호 — 응용.
 *
 * 이차항의 계수가 문자인 이차방정식(분수 꼴의 합과 곱은 분모와 분자의 부호로 가른다), 한 근이 0 인 경우, 두 근의 부호가
 * 같을 조건(합은 따지지 않는다), 절댓값이 같은 두 근, 근과 계수의 관계로 구한 k 를 부호 조건으로 거르는 문항을 다룬다.
 */
import { E, eq, minus, n, need, plus, rat, res, scale, times } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { Qn, atK, integersIn, kSigns, qTex, readEq, regionText, rootSigns, tri, twoSigns, zerosOf } from "./check";
import { DOUBLE, allBind, bothOf, intList, setChoices, zeroRows } from "./c31a";
import {
  AB,
  DISC,
  DISC_K,
  PROD,
  SOLVE_QUAD,
  SUM,
  VIETA,
  VIETA_K,
  and,
  andAll,
  bounded,
  discP,
  eqT,
  intsIn,
  lineK,
  minusSet,
  point,
  sameSet,
  setT,
  solveK,
  vieta,
} from "./c31kit";
import { P, coP, factorK, kroots, pick, relT, texts, type Co, type Sign } from "./kit";

const word = (s: number) => (s > 0 ? "양수" : "음수");
/** 분수 a/b 의 글 */
export const fracT = (a: P, b: P) => {
  if (b.eq(1)) return a.tex;
  const neg = a.tex.startsWith("-");
  return `${neg ? "-" : ""}\\dfrac{${neg ? a.times(-1).tex : a.tex}}{${b.tex}}`;
};
/** 분수 a/b rel 0 의 해(b=0 인 k 는 뺀다): 분모와 분자의 곱으로 가른다. */
export function fracSet(a: P, b: P, r: Sign) {
  const prod = a.times(b);
  const set = minusSet(solveK(prod, r), b.deg("k") >= 1 ? point(kroots(b)[0]) : []);
  return { set, prod };
}
/** «분모와 분자의 부호가 …» 문장과 그 해 */
export function fracLine(name: string, a: P, b: P, r: ">" | "<") {
  const { set } = fracSet(a, b, r);
  // 분자가 «-» 로 시작하면 부호를 바꾸어 읽는다: -(k-1)/(k-4)<0 은 (k-1)/(k-4)>0
  const neg = a.tex.startsWith("-");
  const [a2, r2] = neg ? [a.times(-1), r === ">" ? "<" : ">"] : [a, r];
  const prod = a2.times(b);
  const head = `$${name}=${fracT(a, b)}${relT(r)}0$${neg ? `, 곧 $${fracT(a2, b)}${relT(r2 as Sign)}0$` : ""}`;
  if (a.deg("k") <= 0) {
    // 분자가 수이면 분모의 부호만 정하면 된다.
    const want = (a2.n > 0) === (r2 === ">") ? ">" : "<";
    const line = `$${b.tex}${want}0$`;
    return {
      set,
      text: `${head}이려면 분자 $${a2.n}$${a2.n > 0 ? "이 양수" : "이 음수"}이므로 분모가 ${want === ">" ? "양수" : "음수"}여야 한다. 곧 ${line === setT(set) ? line : `${line}에서 ${setT(set)}`}이다`,
    };
  }
  return {
    set,
    text: `${head}이려면 분모와 분자의 부호가 ${r2 === ">" ? "같아야" : "서로 달라야"} 하므로 $${prod.deg("k") === 2 ? factorK(prod) : prod.tex}${relT(r2 as Sign)}0$, 곧 ${setT(set)}이다`,
  };
}

export const c31b: readonly HighSpec[] = [
  /* ── 응용 ── */
  spec({
    key: "letter-leading-opposite-signs-larger-count",
    format: "객관식",
    difficulty: "응용",
    title: "이차항의 계수가 문자인 이차방정식의 부호가 서로 다른 두 근과 절댓값의 대소",
    ability: "understanding",
    plan: "두 근의 곱과 합이 분수 꼴이므로 분모와 분자의 부호로 가르고, 두 범위의 공통부분에서 정수를 센다.",
    why: "분수 꼴의 부호를 분모와 분자의 곱의 부호로 바꾸면 범위 두 개의 공통부분을 세는 문제가 된다.",
    concepts: [2],
    pre: [VIETA_K, SOLVE_QUAD],
    prompt: [
      "$x$에 대한 이차방정식 $@=0$이 부호가 서로 다른 두 근을 갖고, 양수인 근이 음수인 근의 절댓값보다 크도록 하는 실수 $k$의 값의 범위는?",
      "$x$에 대한 이차방정식 $@=0$이 부호가 서로 다른 두 근을 갖고, 음수인 근의 절댓값이 양수인 근보다 크도록 하는 실수 $k$의 값의 범위는?",
    ],
    args: [
      // 범위 안에서 이차항의 계수가 음수여서, 분모의 부호를 따지지 않으면 답이 달라지는 것만 고른다.
      [1, 2, 0, -4],
      [-1, 5, -2, -6],
      [1, 6, 3, 1],
      [-1, 3, -1, -2],
      [1, 4, 2, -1],
    ] as [s: 1 | -1, a: number, b: number, c: number][],
    make(s: 1 | -1, a: number, b: number, c: number) {
      const A = P.v("k").minus(a);
      const B = P.v("k").minus(b).times(-s);
      const C = P.v("k").minus(c);
      const S = fracLine(SUM, B.times(-1), A, s > 0 ? ">" : "<");
      const M = fracLine(PROD, C, A, "<");
      const ans = and(M.set, S.set);
      allBind([M.set, S.set], ans);
      const right = setT(ans);
      need(c < a, "범위에서 이차항의 계수가 양수입니다.");
      const flip = fracSet(B.times(-1), A, s > 0 ? "<" : ">").set;
      return {
        branch: s > 0 ? "양수인 근이 더 큼" : "음수인 근의 절댓값이 더 큼",
        form: s > 0 ? 0 : 1,
        slots: [eqT(A, B, C)],
        answer: right,
        steps: [
          `이차방정식이므로 $k\\ne ${a}$이다. 두 근을 ${AB}라 하면 두 근의 부호가 서로 다르므로 $${PROD}<0$이다. 이때 이차항의 계수와 상수항의 곱이 음수이므로 판별식이 양수가 되어 두 근이 실수일 조건은 저절로 성립한다.`,
          s > 0
            ? `양수인 근이 음수인 근의 절댓값보다 크면 두 근의 합이 양수이므로 $${SUM}>0$이다.`
            : `음수인 근의 절댓값이 양수인 근보다 크면 두 근의 합이 음수이므로 $${SUM}<0$이다.`,
          `근과 계수의 관계에 따라 ${M.text}.`,
          `또 ${S.text}.`,
          `두 범위의 공통부분을 구하면 ${right}이다.`,
        ],
        wrong: texts(
          right,
          setChoices([
            [and(M.set, solveK(P.v("k").minus(b), s > 0 ? ">" : "<")), "두 근의 합의 분모의 부호를 따지지 않고 분자의 부호만으로 범위를 세웠다."],
            [and(solveK(C, "<"), S.set), "두 근의 곱의 분모의 부호를 따지지 않고 분자의 부호만으로 범위를 세웠다."],
            [M.set, "두 근의 부호가 서로 다를 조건만 세우고 절댓값의 대소를 따지지 않았다."],
            [and(M.set, flip), "절댓값이 더 큰 근을 거꾸로 보아 두 근의 합의 부호를 반대로 세웠다."],
            [and(minusSet(solveK(C.times(A), "<="), point(a)), S.set), "두 근의 곱이 $0$인 경우까지 넣어 한 근이 $0$이 되는 $k$를 범위에 넣었다."],
            [and(M.set, fracSet(B.times(-1), A, s > 0 ? ">=" : "<=").set), "두 근의 절댓값이 같아지는 $k$까지 범위에 넣었다."],
          ]),
        ),
      };
    },
    check([f], form) {
      const g = readEq(`${f}=0`);
      const ps = kSigns(g, (r) => r.kind === "roots" && r.signs.join() === "-1,1" && r.abs === (form ? -1 : 1), true);
      const [, Bz, Cz] = zeroRows(g);
      const Az = zerosOf(tri(g)[0]).exact.map(rat);
      return res(regionText(ps), [...Az, ...Bz, ...Cz]);
    },
  }),
  spec({
    key: "one-root-zero-other-sign-value",
    format: "객관식",
    difficulty: "응용",
    title: "한 근이 0이고 다른 한 근의 부호가 정해진 이차방정식의 k",
    ability: "understanding",
    plan: "x=0을 넣어 상수항이 0인 k를 구하고, 다른 한 근이 두 근의 합과 같음을 써서 부호로 하나를 고른 뒤 그때의 다른 한 근을 구한다.",
    why: "상수항이 0인 k 두 개 가운데 다른 한 근의 부호로 하나를 버리고, 남은 k에서 다른 한 근을 구하면 된다.",
    concepts: [1, 2],
    pre: [VIETA, SOLVE_QUAD],
    // 검토(2026-12-24): «모든 실수 k의 값의 합»은 보기를 k에 넣어 보기만 해도 풀렸다. 다른 한 근을 묻는다.
    prompt: [
      "$x$에 대한 이차방정식 $@=0$의 한 근이 $0$이고 다른 한 근이 양수가 되도록 하는 실수 $k$에 대하여, 다른 한 근의 값은?",
      "$x$에 대한 이차방정식 $@=0$의 한 근이 $0$이고 다른 한 근이 음수가 되도록 하는 실수 $k$에 대하여, 다른 한 근의 값은?",
    ],
    args: [
      [1, [2, 1, 1], -3, 6, 0],
      // 재검토(2026-12-24): 부호가 맞는 오답만 두면 둘째 문항은 정답보다 작은 양수 오답이 하나뿐이라 두 문항의 정답 자리를 맞바꾸었다.
      [1, [1, 1, -1], -2, 5, 2],
      [1, [-1, 1, 1], 1, -5, 1],
      [-1, [2, 1, -2], 3, -6, 3],
      [1, [1, 1, -3], -6, 4, 4],
    ] as [s: 1 | -1, B: Co, p: number, q: number, under: number][],
    make(s: 1 | -1, B0: Co, p: number, q: number, under: number) {
      const B = coP(B0);
      const C = P.v("k").minus(p).times(P.v("k").minus(q));
      const other = (k: number) => -B.put("k", k).n;
      const ok = (k: number) => Math.sign(other(k)) === s;
      need(ok(p) && !ok(q) && other(q) !== 0, "한 값만 남지 않습니다.");
      const v = other(p);
      // 상수항의 인수를 부호를 바꾸어 읽은 k(-p, -q) 가운데, 다른 한 근의 식 f 로 부호가 맞는 하나
      const bad = (f: (k: number) => number) => {
        const good = [-p, -q].filter((k) => Math.sign(f(k)) === s);
        return good.length === 1 ? f(good[0]) : NaN;
      };
      const flipped = [-p, -q].filter((k) => Math.sign(other(k)) === s);
      const badK = flipped.length === 1 ? flipped[0] : NaN;
      const S = B.times(-1);
      return {
        branch: p < q ? "작은 값을 고름" : "큰 값을 고름",
        form: s > 0 ? 0 : 1,
        slots: [eqT(P.num(1), B, C)],
        answer: `$${v}$`,
        steps: [
          `$x=0$이 근이므로 $x=0$을 넣으면 상수항이 $0$이다. $${C.tex}=0$, 곧 $${factorK(C)}=0$이므로 $k=${Math.min(p, q)}$ 또는 $k=${Math.max(p, q)}$이다.`,
          `두 근을 $0$, $\\beta$라 하면 근과 계수의 관계에 따라 $0+\\beta=${S.tex}$이므로 다른 한 근은 $\\beta=${S.tex}$이다.`,
          `$k=${p}$이면 $\\beta=${other(p)}$이고, $k=${q}$이면 $\\beta=${other(q)}$이다. 다른 한 근이 ${word(s)}인 것은 $k=${p}$일 때뿐이므로 $k=${q}$는 버린다.`,
          `따라서 $k=${p}$이고, 다른 한 근은 $${v}$이다.`,
        ],
        wrong: pick(
          v,
          (
            [
            [other(q), `다른 한 근의 부호를 따지지 않고 $k=${q}$를 골라 그때의 다른 한 근 $${other(q)}$를 답으로 했다.`],
            [-other(q), `다른 한 근을 일차항의 계수 그대로 보아, 그 값이 ${word(s)}인 $k=${q}$를 골라 $${-other(q)}$를 답으로 했다.`],
            [bad(other), `$${factorK(C)}=0$의 근을 부호를 바꾸어 $k=${-p}$, $k=${-q}$로 읽은 뒤, 다른 한 근이 ${word(s)}인 쪽의 다른 한 근을 답으로 했다.`],
            [bad((k) => -other(k)), `$${factorK(C)}=0$의 근을 부호를 바꾸어 $k=${-p}$, $k=${-q}$로 읽고, 다른 한 근을 일차항의 계수 그대로 보았다.`],
            [p, `조건을 만족시키는 $k=${p}$를 구하고 다른 한 근 대신 $k$의 값을 답으로 했다.`],
            [q, `다른 한 근의 부호를 따지지 않고 $k=${q}$를 고른 뒤, 다른 한 근 대신 $k$의 값을 답으로 했다.`],
            [v / 2, `$k=${p}$를 구한 뒤 두 근의 합 $${v}$ 대신 그 절반인 축의 위치를 다른 한 근으로 보았다.`],
            [badK, `$${factorK(C)}=0$의 근을 부호를 바꾸어 $k=${-p}$, $k=${-q}$로 읽고, 다른 한 근이 ${word(s)}인 쪽의 $k$의 값을 답으로 했다.`],
            // 재검토(2026-12-24): 발문이 다른 한 근의 부호를 정했으므로 부호가 다른 보기는 부호만 보고 지워진다.
            ] as [number, string][]
          ).filter(([w]) => Math.sign(w) === s),
          under,
        ),
      };
    },
    check([f], form) {
      const g = readEq(`${f}=0`);
      // 한 근이 0 이고 다른 근의 부호가 정해진 k 는 상수항이 0 인 k 가운데 있다.
      const C = tri(g)[2];
      const ks = zerosOf(C).exact.filter((k) => {
        const r = rootSigns(tri(g).map((c) => atK(c, k)) as never);
        return r.kind === "roots" && r.signs.length === 2 && r.signs.includes(0) && r.signs.includes(form ? -1 : 1);
      });
      need(ks.length === 1, "조건을 만족시키는 k 가 하나가 아닙니다.");
      // 상수항이 0 이면 x(Ax+B)=0 으로 묶여 다른 한 근은 -B/A 이다.
      const [A, B] = tri(g);
      const betaAt = (k: (typeof ks)[number]) => atK(B, k).neg().div(atK(A, k));
      const beta = zerosOf(C).exact.map((k) => eq("\\beta", betaAt(k)));
      return res(rat(betaAt(ks[0])), [...zerosOf(C).exact.map(rat), ...beta]);
    },
  }),
  spec({
    key: "same-sign-without-sum-count",
    format: "단답형",
    difficulty: "응용",
    title: "두 근의 부호가 같도록 하는 정수 k의 개수",
    ability: "understanding",
    plan: "두 근의 부호가 같을 조건은 두 근이 실수이고 두 근의 곱이 양수인 것뿐이므로 판별식과 곱의 범위의 공통부분에서 정수를 센다.",
    why: "모두 양수이든 모두 음수이든 되므로 두 근의 합을 따지지 않는다는 것을 가리면 범위 두 개의 공통부분이 된다.",
    concepts: [1],
    pre: [DISC, VIETA, SOLVE_QUAD],
    prompt: `$x$에 대한 이차방정식 $@=0$의 두 근의 부호가 같도록 하는 정수 $k$의 개수를 구하시오. ${DOUBLE}`,
    args: [
      [[2, 1, -1], -2, 5, 2],
      [[4, 1, -1], -4, 4, 5],
      [[2, 1, 0], -5, 6, 3],
      [[3, 1, 0], -2, 2, 3],
      [[2, 1, -6], -6, 11, 2],
    ] as [B: Co, p: number, q: number, m?: number][],
    make(B0: Co, p: number, q: number, m = 1) {
      const v = vieta(1, coP(B0), P.v("k").minus(p).times(P.v("k").minus(q)).times(m));
      const D = lineK(v.d.poly, ">=", v.d.name);
      const M = lineK(v.M, ">", PROD);
      const ans = and(D.set, M.set);
      allBind([D.set, M.set], ans);
      need(bounded(ans), "범위가 끝없습니다.");
      const ks = intsIn(ans);
      need(ks.length >= 2, "정수가 너무 적습니다.");
      // 합의 조건을 덧붙이면 답이 달라져야 한다(두 근이 모두 양수인 k 와 모두 음수인 k 가 함께 있다).
      const [pos, neg] = [intsIn(and(ans, solveK(v.S, ">"))).length, intsIn(and(ans, solveK(v.S, "<"))).length];
      need(pos > 0 && neg > 0, "한쪽 부호뿐입니다.");
      return {
        branch: pos > neg ? "두 근이 모두 양수인 정수가 더 많음" : pos < neg ? "두 근이 모두 음수인 정수가 더 많음" : "양쪽 정수의 개수가 같음",
        slots: [v.text],
        answer: `$${ks.length}$`,
        steps: [
          `두 근을 ${AB}라 하면 두 근의 부호가 같으려면 두 근이 실수이고 $${PROD}>0$이어야 한다. 두 근이 모두 양수이어도, 모두 음수이어도 되므로 두 근의 합의 부호는 따지지 않는다. 중근은 같은 두 근이므로 판별식에 등호를 넣는다.`,
          `$${v.d.name}=${v.d.chain}\\ge 0$, 곧 $${factorK(v.d.poly)}\\ge 0$에서 ${setT(D.set)}이다.`,
          `근과 계수의 관계에 따라 ${M.text}이다.`,
          `두 범위의 공통부분은 ${setT(ans)}이므로 정수 $k$는 ${intList(ks)}이다. 이 가운데 $${SUM}=${v.S.tex}$의 부호에 따라 $${pos}$개는 두 근이 모두 양수이고 $${neg}$개는 두 근이 모두 음수이지만, 어느 쪽이든 두 근의 부호가 같으므로 모두 센다.`,
        ],
      };
    },
    check([f]) {
      const g = readEq(`${f}=0`);
      const ps = kSigns(g, (r) => {
        const t = twoSigns(r);
        return !!t && t[0] === t[1] && t[0] !== 0;
      }, true);
      const [Dz, , Cz] = zeroRows(g);
      // 두 근의 합은 x 의 부호를 바꾸어도 답이 같은 이 유형에서 일차항을 묶는 유일한 사실이다.
      return res(n(integersIn(ps).length), [...Dz, ...Cz, eq(SUM, scale(tri(g)[1], -1))]);
    },
  }),
  spec({
    key: "equal-abs-opposite-signs-value",
    format: "단답형",
    difficulty: "응용",
    title: "절댓값이 같고 부호가 서로 다른 두 근을 갖는 이차방정식의 k",
    ability: "understanding",
    plan: "두 근의 합이 0이 되는 k를 구하고, 두 근의 곱이 음수인 것만 남긴다.",
    why: "두 근의 합이 0인 k 두 개 가운데 곱의 부호로 하나를 버리면 된다.",
    concepts: [2],
    pre: [VIETA, SOLVE_QUAD],
    // 검토(2026-12-24): 버리는 k 에서 두 근은 부호만 다른 허근이다. «두 실근»이라 적어 그 값을 발문이 버리게 한다.
    prompt: "$x$에 대한 이차방정식 $@=0$의 두 실근의 절댓값이 같고 부호가 서로 다르도록 하는 실수 $k$의 값을 구하시오.",
    args: [
      [-2, 4, [1, 1, -1]],
      [2, -5, [-2, 1, 3]],
      [-5, 1, [3, 1, 1]],
      [1, -4, [-3, 1, 3]],
      [-4, 2, [1, 1, 2]],
    ] as [p: number, q: number, C: Co][],
    make(p: number, q: number, C0: Co) {
      const B = P.v("k").minus(p).times(P.v("k").minus(q));
      const C = coP(C0);
      const at = (k: number) => C.put("k", k).n;
      need(at(p) < 0 && at(q) > 0, "곱의 부호로 하나가 남지 않습니다.");
      return {
        branch: p < q ? "작은 값이 남음" : "큰 값이 남음",
        slots: [eqT(P.num(1), B, C)],
        answer: `$${p}$`,
        steps: [
          `두 근을 ${AB}라 하면 절댓값이 같고 부호가 서로 다르므로 $\\beta=-\\alpha$이다. 곧 $${SUM}=0$이고 $${PROD}<0$이다.`,
          `근과 계수의 관계에 따라 $${SUM}=${B.times(-1).tex}=0$, 곧 $${factorK(B)}=0$이므로 $k=${Math.min(p, q)}$ 또는 $k=${Math.max(p, q)}$이다.`,
          `$${PROD}=${C.tex}$이므로 $k=${p}$이면 $${PROD}=${at(p)}$이고, $k=${q}$이면 $${PROD}=${at(q)}$이다. $k=${q}$이면 두 근의 곱이 양수여서 두 근이 허근이 되므로 버린다.`,
          `$k=${p}$이면 두 근의 곱이 음수이므로 판별식이 양수가 되어 두 근은 절댓값이 같고 부호가 서로 다른 실근이다. 따라서 $k=${p}$이다.`,
        ],
      };
    },
    check([f]) {
      const g = readEq(`${f}=0`);
      // 절댓값이 같은 두 근은 두 근의 합(일차항의 계수)이 0 인 곳에서만 생긴다.
      const ps = kSigns(g, (r) => r.kind === "roots" && r.signs.join() === "-1,1" && r.abs === 0, true, "k", ([, B]) => [B]);
      need(ps.length === 1 && !!ps[0].lo && !!ps[0].hi && ps[0].lo.eq(ps[0].hi), "k 가 하나로 정해지지 않습니다.");
      const [, B, C] = tri(g);
      const Bz = zerosOf(B).exact;
      return res(rat(ps[0].lo!), [...Bz.map(rat), eq(SUM, scale(B, -1)), ...Bz.map((k) => eq(PROD, atK(C, k)))]);
    },
  }),
  spec({
    key: "letter-leading-both-same-sign-written",
    format: "서술형",
    difficulty: "응용",
    title: "이차항의 계수가 문자인 이차방정식의 두 근이 모두 양수 또는 음수일 조건",
    ability: "reasoning",
    plan: "판별식은 k의 일차식으로 줄고, 두 근의 합과 곱은 분수 꼴이므로 분모와 분자의 부호로 가른 뒤 세 범위의 공통부분을 잡는다.",
    why: "분수 꼴의 부호를 분모의 부호까지 따져 옮기고, 이차항의 계수가 0인 k를 빼야 한다.",
    concepts: [1],
    pre: [DISC_K, VIETA_K, SOLVE_QUAD],
    prompt: [
      `$x$에 대한 이차방정식 $@=0$이 양수인 두 근을 갖도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오. ${DOUBLE}`,
      `$x$에 대한 이차방정식 $@=0$이 음수인 두 근을 갖도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오. ${DOUBLE}`,
    ],
    args: [
      // 검토(2026-12-24): 답이 이차항의 계수가 음수인 쪽에 있다. 분모의 부호를 따지지 않으면 두 근의 합이 늘 반대 부호가 된다.
      [1, 1, 0, -2, 2],
      [-1, -1, -3, -3, 3],
      [1, -2, -5, -2, 1],
      [-1, 0, -7, -4, 2],
      [1, -1, -9, -3, 1],
    ] as [s: 1 | -1, a: number, c: number, b: number, m: number][],
    make(s: 1 | -1, a: number, c: number, b: number, m: number) {
      // (k-a)x^2-2(sb)x+m(k-c)=0: 일차항의 계수가 수이므로 두 근의 합의 부호는 이차항의 계수의 부호로 정해진다.
      const A = P.v("k").minus(a);
      const B = P.num(-2 * s * b);
      const C = P.v("k").minus(c).times(m);
      const d = discP(A, B, C);
      const D = solveK(d.poly, ">=");
      const S = fracLine(SUM, B.times(-1), A, s > 0 ? ">" : "<");
      const M = fracLine(PROD, C, A, ">");
      const ans = andAll(D, S.set, M.set);
      allBind([D, S.set, M.set], ans);
      const right = setT(ans);
      need(and(S.set, M.set).length > 0 && b !== 0, "오답의 범위가 비었습니다.");
      // 검토(2026-12-24): 분모(이차항의 계수)의 부호를 따지지 않고 분자의 부호만으로 세워도 같은 답이면 안 된다.
      // 일차항의 계수가 수이므로, 그러려면 답이 이차항의 계수가 음수인 쪽에 있어야 한다(b<0).
      const loose = minusSet(andAll(D, solveK(B.times(-s), ">"), solveK(C, ">")), point(a));
      need(!sameSet(loose, ans), "분모의 부호가 답을 가르지 않습니다.");
      return {
        branch: s > 0 ? "두 근이 모두 양수" : "두 근이 모두 음수",
        form: s > 0 ? 0 : 1,
        slots: [eqT(A, B, C)],
        answer: right,
        steps: [
          `이차방정식이므로 $k\\ne ${a}$이다. 두 근을 ${AB}라 하면 두 근이 모두 ${word(s)}이려면 판별식 $D$가 $D\\ge 0$이고 $${SUM}${s > 0 ? ">" : "<"}0$, $${PROD}>0$이어야 한다. 중근도 두 근이 같은 ${word(s)}이면 되므로 판별식에 등호를 넣는다.`,
          [
            `$${d.name}=${d.chain}\\ge 0$, 곧 $${factorK(d.poly)}\\ge 0$에서 ${setT(D)}이다.`,
            "판별식을 세웠으나 $k$에 대한 이차부등식을 풀지 못했다.",
            "이차항의 계수가 양수인 경우와 음수인 경우로 나누어 그래프가 $x$축과 만나거나 접할 조건을 세워도 같은 범위를 얻는다.",
            `중근을 빼고 $${d.name}>0$으로 놓았다.`,
          ],
          [
            `근과 계수의 관계에 따라 ${S.text}. ${M.text}.`,
            "두 근의 합과 곱을 분수 꼴로 나타냈으나 둘 가운데 하나만 분모의 부호까지 따져 범위를 구했다.",
            `분모가 양수인 경우와 음수인 경우로 나누어 분자의 부호를 정해도 된다. 그래프로 보아 이차항의 계수와 $x=0$에서의 함숫값의 부호가 같을 조건으로 두 근의 곱의 조건을, 축이 $y$축의 ${s > 0 ? "오른쪽" : "왼쪽"}에 있을 조건, 곧 축의 $x$좌표가 $0$보다 ${s > 0 ? "클" : "작을"} 조건으로 두 근의 합의 조건을 세워도 같은 범위를 얻는다.`,
            b > 0
              ? `분자가 ${s > 0 ? "양수" : "음수"}인 것만 보고 두 근의 합이 늘 ${word(s)}라고 보아 분모의 부호를 따지지 않았다.`
              : `분모의 부호를 따지지 않고 분자가 ${s > 0 ? "음수" : "양수"}인 것만 보아 두 근의 합이 ${word(s)}일 수 없다고 했다.`,
          ],
          // 공개 전 재검토(2026-12-24): «공통부분은 (최종 답)»은 정답 기준과 같아 따로 기준을 두지 않는다.
          `이차방정식이어야 하므로 $k=${a}$가 세 범위의 공통부분에 드는지 확인하면, 들지 않는다.`,
          `따라서 세 범위의 공통부분을 구하면 구하는 $k$의 값의 범위는 ${right}이다.`,
        ],
      };
    },
    check([f], form) {
      const g = readEq(`${f}=0`);
      const ps = kSigns(g, bothOf(form ? -1 : 1), true);
      const [Dz, Bz, Cz] = zeroRows(g);
      const Az = zerosOf(tri(g)[0]).exact.map(rat);
      return res(regionText(ps), Dz, [...Bz, ...Cz, ...Az]);
    },
  }),
  spec({
    key: "square-sum-opposite-signs-written",
    format: "서술형",
    difficulty: "응용",
    title: "두 근의 제곱의 합이 주어지고 부호가 서로 다른 두 근을 갖는 이차방정식의 k",
    ability: "reasoning",
    plan: "두 근의 제곱의 합을 두 근의 합과 곱으로 나타내어 k의 후보를 구하고, 두 근의 곱이 음수인 것만 남긴다.",
    why: "근과 계수의 관계로 얻은 두 후보 가운데 부호 조건에 맞지 않는 것을 까닭과 함께 버려야 한다.",
    concepts: [2],
    pre: [VIETA, SOLVE_QUAD],
    prompt: "$x$에 대한 이차방정식 $@=0$의 두 근의 부호가 서로 다르고 두 근의 제곱의 합이 $@$일 때, 실수 $k$의 값을 구하고, 그 과정을 서술하시오.",
    args: [
      [-3, 1, -2, -3],
      [-3, -1, 2, 4],
      [-2, 1, -6, -1],
      [-3, -2, 3, 3],
      [-2, 1, 0, -6],
    ] as [b: number, c: number, e: number, pick: number][],
    make(b: number, c: number, e: number, r: number) {
      // α+β = k+b, αβ = ck+e. 후보 r 은 αβ<0, 다른 후보는 αβ>0
      const S = P.v("k").plus(b);
      const M = P.v("k").times(c).plus(e);
      const K = S.times(S).minus(M.times(2));
      const m = K.put("k", r).n;
      const poly = K.minus(m);
      const [r1, r2] = kroots(poly);
      need(r1 !== r2, "후보가 하나입니다.");
      const other = r1 === r ? r2 : r1;
      need(r1 === r || r2 === r, "후보가 아닙니다.");
      const at = (k: number) => M.put("k", k).n;
      need(at(r) < 0 && at(other) > 0, "부호 조건으로 하나가 남지 않습니다.");
      const Mset = solveK(M, "<");
      return {
        branch: r < other ? "작은 후보가 남음" : "큰 후보가 남음",
        slots: [eqT(P.num(1), S.times(-1), M), m],
        answer: `$k=${r}$`,
        steps: [
          `두 근을 ${AB}라 하면 두 근의 부호가 서로 다르므로 $${PROD}<0$이어야 한다. 먼저 제곱의 합의 조건으로 $k$의 후보를 구한 뒤 이 조건으로 거른다.`,
          [
            `근과 계수의 관계에 따라 $${SUM}=${S.tex}$, $${PROD}=${M.tex}$이므로 $\\alpha^2+\\beta^2=(${SUM})^2-2${PROD}=(${S.tex})^2-2${M.tex === "k" ? "k" : `(${M.tex})`}=${K.tex}$이다. $${K.tex}=${m}$, 곧 $${factorK(poly)}=0$에서 $k=${r1}$ 또는 $k=${r2}$이다.`,
            "두 근의 제곱의 합을 두 근의 합과 곱으로 나타냈으나 $k$의 값을 구하지 못했다.",
            "근의 공식으로 두 근을 나타내어 제곱의 합을 직접 계산해도 같은 식을 얻는다.",
            "$\\alpha^2+\\beta^2=(\\alpha+\\beta)^2-\\alpha\\beta$로 잘못 바꾸었다.",
          ],
          [
            `두 근의 부호가 서로 다르므로 $${PROD}<0$, 곧 ${`$${M.tex}<0$` === setT(Mset) ? setT(Mset) : `$${M.tex}<0$에서 ${setT(Mset)}`}이다. 이때 판별식은 $D=(${SUM})^2-4${PROD}>0$이므로 두 근은 실수이다.`,
            "두 근의 부호 조건을 세웠으나 $k$의 범위를 구하지 못했다.",
            `범위를 구하지 않고 구한 두 값 $k=${r1}$, $k=${r2}$에서 $${PROD}=${M.tex}$의 부호를 하나씩 확인해도 된다. 구한 두 값을 방정식에 넣어 두 근을 직접 구한 뒤 부호를 확인해도 된다.`,
            `두 근의 부호가 서로 다를 조건을 $${PROD}>0$으로 놓았다.`,
          ],
          [
            `$k=${r}$이면 $${PROD}=${at(r)}<0$이므로 조건에 맞고, $k=${other}$이면 $${PROD}=${at(other)}>0$이어서 두 근의 부호가 서로 다르지 않으므로 버린다.`,
            "두 후보 가운데 하나를 버렸으나 그 까닭을 밝히지 않았다.",
            `$k=${other}$일 때의 방정식을 풀어 두 근의 부호가 같거나 실근이 없음을 보여도 된다.`,
            "구한 두 값을 모두 답으로 적었다.",
          ],
          `따라서 $k=${r}$이다.`,
        ],
      };
    },
    check([f, m]) {
      const g = readEq(`${f}=0`);
      const [A, B, C] = tri(g);
      // 두 근의 제곱의 합 2h^2+2s(근 h±√s 에서 직접)을 k=0,1,2 에서 재어 k 의 이차식으로 맞춘다.
      const sq = (k: number) => {
        const [a2, b2, c2] = [A, B, C].map((x) => atK(x, Qn(k)));
        const h = b2.neg().div(a2.mul(Qn(2)));
        const s = h.mul(h).sub(c2.div(a2));
        return h.mul(h).add(s).mul(Qn(2));
      };
      const [v0, v1, v2] = [sq(0), sq(1), sq(2)];
      const c2 = v2.sub(v1.mul(Qn(2))).add(v0).div(Qn(2));
      const c1 = v1.sub(v0).sub(c2);
      const poly = plus(plus(times(rat(c2), E("k^2")), times(rat(c1), E("k"))), minus(rat(v0), E(String(m))));
      const ks = zerosOf(poly).exact;
      need(ks.length === 2, "후보가 둘이 아닙니다.");
      const good = ks.filter((k) => {
        const r = rootSigns([A, B, C].map((x) => atK(x, k)) as never);
        return r.kind === "roots" && r.signs.join() === "-1,1";
      });
      need(good.length === 1, "하나로 정해지지 않습니다.");
      // 두 근의 합은 x 의 부호를 바꾸어도 답이 같은 이 유형에서 일차항을 묶는 사실이다.
      return res(`$k=${qTex(good[0])}$`, [...ks.map(rat), eq(SUM, scale(B, -1))], zerosOf(C).exact.map(rat), [rat(good[0])]);
    },
  }),
];
