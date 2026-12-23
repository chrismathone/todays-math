/**
 * HC10220 미지수가 2개인 연립이차방정식(2) — 심화하와 심화중.
 *
 * 인수분해한 두 경우를 각각 따진 뒤 모으는 것이 중심이다. 한 경우에서만 해가 나오는 것, 두 경우에서 같은 해가
 * 나오는 것, 상수에 따라 각 경우의 해의 개수가 바뀌는 것, 두 방정식이 같아지는 경우의 공통인 근의 개수를
 * 학생이 스스로 정한다. 상수의 범위는 일차부등식으로만 따지고, 이차부등식은 쓰지 않는다.
 */
import {
  coef,
  eq,
  minus,
  need,
  plus,
  put,
  q,
  rat,
  res,
  solve,
  times,
  type Sum,
} from "../../check";
import { spec, type HighSpec } from "../../spec";
import { isReal, quadRoots, reduce } from "../equations/check";
import {
  X,
  Y,
  disc,
  express,
  factors,
  onLine,
  pairsText,
  ratOf,
  real,
  side,
  size,
  tex,
  type Pair,
} from "./check";
import {
  SYSTEM,
  cases,
  factorT,
  ft,
  linT,
  pts,
  quadIn,
  pt,
  rootsOf,
  rootsT,
  settle,
  slips,
  times1,
  wrapT,
  xy,
} from "./kit";
import { DISC, FACTOR, PYTHAGORAS, SUBST, VIETA, close, realPairs } from "./s19a";
import { homo, kOf, lf, lineT, solvedLine } from "./s20a";

const sg = (v: number) => (v < 0 ? "-" : "+");
/** 앞에 더하는 항. `+3x`, `-x`, 상수항 `-1`. 0이면 쓰지 않는다. */
const tm = (v: number, body: string) =>
  v ? `${sg(v)}${body ? times1(Math.abs(v), body) : Math.abs(v)}` : "";
/** 유리수 계수와 문자의 곱. `2y`, `\dfrac{3}{2}y` */
const ratioT = (w: number, letter: string) =>
  Number.isInteger(w) ? times1(w, letter) : `${ft(w)}${letter}`;
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/** 정수 n/d 를 약분한 글. 분모가 커도 된다. */
const frac = (n: number, d: number) => {
  const g = gcd(n, d) * Math.sign(d);
  const [top, bottom] = [n / g, d / g];
  if (bottom === 1) return `${top}`;
  return `${top < 0 ? "-" : ""}\\dfrac{${Math.abs(top)}}{${bottom}}`;
};
/** 정수 n/d 와 문자의 곱 */
const fracT = (n: number, d: number, letter: string) => {
  const t = frac(n, d);
  return t === "1" ? letter : t === "-1" ? `-${letter}` : `${t}${letter}`;
};
/** 약분된 분수 `\dfrac{a}{b}` 를 읽는다. */
function readFrac(t: string): [number, number] {
  const m = /^\\dfrac\{(\d+)\}\{(\d+)\}$/.exec(t.trim());
  need(!!m, "분수를 읽을 수 없습니다.");
  return [Number(m![1]), Number(m![2])];
}
/** 해를 x, 그다음 y의 크기 차례로 늘어놓는다. */
export const byXY = (list: readonly Pair[]) =>
  [...list].sort((p, r) => size(p[0]) - size(r[0]) || size(p[1]) - size(r[1]));
const byXYn = (list: readonly (readonly [number, number])[]) =>
  [...list].sort((p, r) => p[0] - r[0] || p[1] - r[1]);
const same2 = (a: Sum, b: Sum) => !minus(a, b).size;
/** 수를 식으로 */
const num = (v: number) => rat(q(v));
/** k 에 값을 넣은 둘째 식의 실수인 해 */
export const realAt = (f: Sum, g: Sum, v: Sum) => realPairs(f, put(g, "k", v));
/**
 * 해의 개수가 바뀔 수 있는 k. 인수분해한 일차식을 둘째 식에 넣은 식이 중근을 갖는 k와, 두 일차방정식을 함께 만족시키는
 * 점이 둘째 식을 만족시키는 k이다. 크기 차례로.
 */
export function turning(f: Sum, g: Sum): Sum[] {
  const lines = factors(f);
  need(!!lines, "첫째 식이 인수분해되지 않습니다.");
  const out: Sum[] = [];
  for (const l of lines!) {
    const [letter, value] = solvedLine(l);
    const other = letter === "x" ? "y" : "x";
    const h = put(g, letter, value);
    if (!coef(h, other, 2).size) continue;
    const D = disc(h, other);
    if (!coef(D, "k", 1).size) continue;
    out.push(rat(solve([D], ["k"])[0]));
  }
  const meet = onLine(lines![0], lines![1]);
  if (meet.length === 1) {
    const [[x, y]] = meet;
    out.push(rat(solve([put(put(g, "x", x), "y", y)], ["k"])[0]));
  }
  return out
    .filter((v, i) => out.findIndex((w) => same2(v, w)) === i)
    .sort((a, b) => size(a) - size(b));
}
/** k 의 값마다 해의 개수를 세어 n 쌍인 k 만 고른다. 홀수 개는 바뀌는 k 에서만 나온다. */
export function turningWith(f: Sum, g: Sum, n: number): Sum[] {
  return turning(f, g).filter((v) => realAt(f, g, v).length === n);
}
/** 정수 k 마다 해의 개수. 범위 끝에서는 조건이 성립하지 않아야 한다. */
function integersWith(f: Sum, g: Sum, hold: (count: number) => boolean) {
  const list: number[] = [];
  for (let k = -60; k <= 60; k++)
    if (hold(realAt(f, g, num(k)).length)) list.push(k);
  return list;
}

export const deep20: readonly HighSpec[] = [
  /* ── 심화하 ── */
  spec({
    key: "sum-of-constants-for-real-common-root",
    format: "객관식",
    difficulty: "심화하",
    title: "실수인 공통인 근을 갖게 하는 상수의 합",
    ability: "reasoning",
    plan: "두 방정식을 빼서 인수분해하고, 두 방정식이 같아지는 경우에는 판별식으로 실근이 있는지 따진다.",
    why: "두 방정식이 같아지는 경우를 넣을지 빼야 할지를 실근의 존재로 스스로 정해야 한다.",
    concepts: [3],
    pre: [FACTOR, DISC],
    prompt: `두 이차방정식 $@=0$, $@=0$이 실수인 공통인 근을 갖도록 하는 모든 실수 $k$의 값의 합은?`,
    args: [
      [5, 1, 3],
      [3, -2, 2],
      [1, 2, 0],
      [3, 2, 1],
      [-4, -2, 4],
    ] as [c: number, m: number, under: number][],
    make(c: number, m: number, under: number) {
      // x^2+kx+cm=0, x^2+cx+km=0. 두 식의 차는 (k-c)(x-m)
      const k0 = -m - c;
      need(k0 !== c && c !== m, "다른 근이 겹칩니다.");
      const D = c * c - 4 * c * m;
      need(D !== 0, "같아지는 경우에 중근입니다.");
      const keep = D > 0;
      const ans = keep ? c + k0 : k0;
      const one = `x^2+kx${tm(c * m, "")}`;
      const two = `x^2${tm(c, "x")}${tm(m, "k")}`;
      const at = (s: string) => s.replaceAll("x", "\\alpha");
      const kc = `(k${tm(-c, "")})`;
      const viaPlus = keep ? c + (m + c) : m + c;
      return {
        branch: keep ? "같아지는 경우에도 실근이 있음" : "같아지는 경우에는 실근이 없음",
        slots: [one, two],
        answer: `$${ans}$`,
        steps: [
          `공통인 근을 $\\alpha$라 하면 $${at(one)}=0$, $${at(two)}=0$이다. 첫째 식에서 둘째 식을 빼면 $${kc}\\alpha${sg(-m)}${times1(Math.abs(m), kc)}=0$, 곧 $${kc}(\\alpha${tm(-m, "")})=0$이므로 $k=${c}$ 또는 $\\alpha=${m}$이다.`,
          `$k=${c}$이면 두 방정식이 모두 $${quadIn([1, c, c * m])}=0$으로 같아진다. 이 방정식의 판별식이 $${D}$이므로 ${keep ? "서로 다른 두 실근을 가지고, 이 두 실근이 공통인 근이 된다. 따라서 $k=" + c + "$는 조건에 맞는다." : "실근이 없어 실수인 공통인 근이 없다. 따라서 $k=" + c + "$는 조건에 맞지 않는다."}`,
          `$\\alpha=${m}$이면 첫째 식에서 $${m * m}${tm(m, "k")}${tm(c * m, "")}=0$이므로 $k=${k0}$이고, 이때 공통인 근 $${m}$은 실수이다.`,
          keep
            ? `따라서 $k$의 값은 $${c}$, $${k0}$이고 그 합은 $${c}+${wrapT(`${k0}`)}=${ans}$이다.`
            : `따라서 $k$의 값은 $${k0}$뿐이므로 그 합은 $${ans}$이다.`,
        ],
        wrong: slips(
          ans,
          [
            keep
              ? [k0, "두 방정식이 같아지는 경우를 공통인 근이 없다고 보아 뺐다."]
              : [c + k0, "판별식을 따지지 않고 두 방정식이 같아지는 경우도 넣었다."],
            [c, `$\\alpha=${m}$인 경우를 빠뜨리고 두 방정식이 같아지는 경우만 생각했다.`],
            [viaPlus, `$k$에 대하여 풀 때 이항하면서 부호를 바꾸지 않아 $k=${m + c}$을 얻었다.`],
            [-m * m - c * m, `$k$의 계수 $${m}$로 나누지 않아 $k=${-m * m - c * m}$를 얻었다.`],
            [keep ? c * k0 : NaN, "두 $k$의 값을 곱했다."],
            [
              keep ? -c + m : m,
              keep
                ? "$k$의 값 대신 공통인 근을 모두 더했다."
                : "$k$의 값 대신 공통인 근을 답했다.",
            ],
          ],
          under,
        ),
      };
    },
    check([a, b]) {
      const f = put(side(`${a}=0`), "k", Y);
      const g = put(side(`${b}=0`), "k", Y);
      const split = factors(minus(f, g));
      need(!!split, "두 식의 차가 인수분해되지 않습니다.");
      const all = split!.flatMap((l) => onLine(l, f));
      const ks: Sum[] = [];
      for (const [x, k] of all)
        if (isReal(x) && !ks.some((w) => same2(w, k))) ks.push(k);
      need(ks.length > 0, "실수인 공통인 근이 없습니다.");
      return res(ks.reduce((s, k) => plus(s, k)), ks.map((k) => eq("k", k)));
    },
  }),
  spec({
    key: "extreme-product-when-both-equations-factor",
    format: "객관식",
    difficulty: "심화하",
    title: "두 식이 모두 인수분해되는 연립방정식의 해의 곱의 가장 큰 값과 가장 작은 값",
    ability: "calculation",
    plan: "두 식을 각각 일차식의 곱으로 나누어 네 개의 연립일차방정식을 만들고, 네 해에서 곱을 모두 구해 가장 큰 값과 가장 작은 값을 고른다.",
    why: "둘째 식도 인수분해된다는 것을 찾아야 하고, 네 경우를 빠짐없이 풀어야 가장 큰 값과 가장 작은 값을 함께 고를 수 있다.",
    concepts: [1],
    pre: [FACTOR, SUBST],
    // HC10219 의 «해를 x=α, y=β 라 할 때» 발문과 뼈대가 겹치지 않게 해마다 xy 를 견주게 한다.
    // 한쪽 끝값만 물으면 정답이 보기의 끝에 놓이므로 두 끝값의 합을 묻는다.
    prompt: `연립방정식 $${SYSTEM}$의 모든 해 $(x, y)$에 대하여 $xy$의 값 가운데 가장 큰 것을 $M$, 가장 작은 것을 $m$이라 할 때, $M+m$의 값은?`,
    args: [
      [-1, 6, -6, -2, 0],
      [-1, -2, -4, 2, 1],
      [-2, 6, 6, -2, 2],
      [-3, 1, -9, 3, 3],
      [-4, 2, 8, 1, 4],
    ] as [a: number, b: number, p: number, q: number, under: number][],
    make(a: number, b: number, p: number, qq: number, under: number) {
      const four: [number, number][] = [
        [p, p / a],
        [p, p / b],
        [a * qq, qq],
        [b * qq, qq],
      ];
      need(four.every(([x, y]) => Number.isInteger(x) && Number.isInteger(y)), "해가 정수가 아닙니다.");
      const prod = four.map(([x, y]) => x * y);
      const ends = (list: number[]) => Math.max(...list) + Math.min(...list);
      const [M, m] = [Math.max(...prod), Math.min(...prod)];
      const ans = M + m;
      const distinctPairs = byXYn(four).filter(
        (pp, i, all) => i === 0 || pp[0] !== all[i - 1][0] || pp[1] !== all[i - 1][1],
      );
      const shared = distinctPairs.length < 4;
      const g = [0, 1, 0, -qq, -p, p * qq];
      const pair = (x: number, y: number) => `$(${x}, ${y})$`;
      const flipped = four.map(([x, y]) => -x * y);
      const timesA = [a * p * p, b * p * p, (a * qq) * qq, (b * qq) * qq];
      return {
        branch: shared ? "두 경우에서 같은 해가 나옴" : "네 해가 모두 다름",
        slots: [`${xy(homo(a, b))}=0`, `${xy(g)}=0`],
        answer: `$${ans}$`,
        steps: [
          `첫째 식의 좌변을 인수분해하면 $(${lf(a)})(${lf(b)})=0$이므로 $${lineT(a)}$ 또는 $${lineT(b)}$이다.`,
          `둘째 식의 좌변을 인수분해하면 $(x${tm(-p, "")})(y${tm(-qq, "")})=0$이므로 $x=${p}$ 또는 $y=${qq}$이다.`,
          `$x=${p}$일 때 $${lineT(a)}$에서 $y=${p / a}$, $${lineT(b)}$에서 $y=${p / b}$이고, $y=${qq}$일 때 $${lineT(a)}$에서 $x=${a * qq}$, $${lineT(b)}$에서 $x=${b * qq}$이다. 따라서 해는 ${distinctPairs.map(([x, y]) => pair(x, y)).join(", ")}이다.${shared ? " 두 경우에서 같은 해가 나온 것은 한 번만 쓴다." : ""}`,
          `각 해에서 $xy$의 값은 ${distinctPairs.map(([x, y]) => `$${x * y}$`).join(", ")}이므로 $M=${M}$, $m=${m}$이다. 따라서 $M+m=${M}+${wrapT(String(m))}=${ans}$이다.`,
        ],
        wrong: slips(
          ans,
          [
            [ends(prod.slice(2)), `둘째 식에서 $x=${p}$인 경우를 빠뜨렸다.`],
            [ends(prod.slice(0, 2)), `둘째 식에서 $y=${qq}$인 경우를 빠뜨렸다.`],
            [ends([prod[0], prod[2]]), `첫째 식에서 $${lineT(b)}$인 경우를 빠뜨렸다.`],
            [ends([prod[1], prod[3]]), `첫째 식에서 $${lineT(a)}$인 경우를 빠뜨렸다.`],
            [ends(flipped), "첫째 식을 인수분해할 때 두 일차식의 부호를 반대로 넣었다."],
            [ends(timesA), `$x=${p}$를 넣어 $y$를 구할 때 $y$의 계수로 나누지 않고 곱했다.`],
            [M - m, "$M+m$ 대신 $M-m$의 값을 구했다."],
          ],
          under,
        ),
      };
    },
    check([f, g]) {
      const pairs = realPairs(side(f), side(g));
      need(pairs.length >= 3, "해가 모자랍니다.");
      const prods = pairs.map(([x, y]) => times(x, y));
      const pick = (sign: number) =>
        prods.reduce((m, v) => (sign * size(v) < sign * size(m) ? v : m));
      return res(plus(pick(-1), pick(1)), [eq("M", pick(-1)), eq("m", pick(1))]);
    },
  }),
  spec({
    key: "integer-bound-for-real-solutions",
    format: "단답형",
    difficulty: "심화하",
    title: "실수인 해를 갖게 하는 정수 상수의 끝값",
    ability: "understanding",
    plan: "인수분해한 두 경우에서 y^2의 계수의 부호 조건을 각각 세우고, 둘 가운데 하나라도 성립하면 된다는 것으로 범위를 모은다.",
    why: "두 경우의 조건을 «그리고»가 아니라 «또는»으로 모아야 한다는 것과, 계수가 0이 되는 끝값이 빠진다는 것을 스스로 정해야 한다.",
    concepts: [2],
    pre: [FACTOR, SUBST],
    idle: {
      slots: [1],
      why: "둘째 식의 우변은 부호로 물음(최솟값, 최댓값)을 가르고, 크기는 끝값에 들지 않는다.",
    },
    prompt: ["최솟값", "최댓값"].map(
      (w) =>
        `연립방정식 $${cases("@=0", "x^2-2xy+ky^2=@")}$에서 $x$, $y$가 모두 실수인 해가 있도록 하는 정수 $k$의 ${w}을 구하시오.`,
    ),
    args: [
      [5, -2, 18, 0],
      [5, -4, -12, 1],
      [1, -5, 10, 0],
      [3, -5, -9, 1],
      [-3, 6, 20, 0],
    ] as [a: number, b: number, c: number, form: number][],
    make(a: number, b: number, c: number, form: number) {
      need((c > 0) === (form === 0), "상수항의 부호와 물음이 맞지 않습니다.");
      const T = (t: number) => t * t - 2 * t;
      const [A, B] = [T(a), T(b)];
      need(A !== B, "두 경우의 끝값이 같습니다.");
      const ans = c > 0 ? -Math.max(A, B) + 1 : -Math.min(A, B) - 1;
      const lead = (t: number) => (t ? `k${tm(t, "")}` : "k");
      const cond = (t: number) =>
        !t
          ? `$k${c > 0 ? ">" : "<"}0$`
          : c > 0
            ? `$${lead(t)}>0$, 곧 $k>${-t}$`
            : `$${lead(t)}<0$, 곧 $k<${-t}$`;
      const branchText = (m: number) =>
        `$${lineT(m)}$를 둘째 식에 대입하여 정리하면 $${T(m) ? `(${lead(T(m))})` : "k"}y^2=${c}$이다. $${c}$이 ${c > 0 ? "양수" : "음수"}이므로 이 경우에 실수인 해가 있으려면 ${cond(T(m))}이어야 한다. $k=${-T(m)}$이면 좌변이 $0$이 되어 해가 없다.`;
      return {
        branch: c > 0 ? "상수항이 양수" : "상수항이 음수",
        form,
        slots: [xy(homo(a, b)), c],
        answer: `$${ans}$`,
        steps: [
          `첫째 식의 좌변을 인수분해하면 $(${lf(a)})(${lf(b)})=0$이므로 $${lineT(a)}$ 또는 $${lineT(b)}$이다.`,
          branchText(a),
          branchText(b),
          c > 0
            ? `두 경우 가운데 하나에서라도 실수인 해가 나오면 되므로 $k>${-Math.max(A, B)}$이다. 따라서 정수 $k$의 최솟값은 $${ans}$이다.`
            : `두 경우 가운데 하나에서라도 실수인 해가 나오면 되므로 $k<${-Math.min(A, B)}$이다. 따라서 정수 $k$의 최댓값은 $${ans}$이다.`,
        ],
      };
    },
    check([f, c], form) {
      const [F, G] = [side(`${f}=0`), side(`x^2-2xy+ky^2=${c}`)];
      const ok = integersWith(F, G, (n) => n > 0);
      need(ok.length > 0, "실수인 해를 갖는 정수가 없습니다.");
      if (form === 0) {
        need(ok.includes(60) && !ok.includes(-60), "최솟값이 정해지지 않습니다.");
        return res(num(ok[0]));
      }
      need(ok.includes(-60) && !ok.includes(60), "최댓값이 정해지지 않습니다.");
      return res(num(ok[ok.length - 1]));
    },
  }),
  spec({
    key: "two-digit-number-from-factored-relation",
    format: "단답형",
    difficulty: "심화하",
    title: "인수분해되는 관계식으로 찾는 두 자리 자연수",
    ability: "problem_solving",
    plan: "두 숫자의 관계를 상수항이 없는 이차방정식으로 세워 인수분해하고, 두 경우 모두 다른 조건에 넣어 숫자가 0부터 9까지의 정수이고 십의 자리 숫자가 0이 아닌 것만 남긴다.",
    why: "인수분해한 두 경우가 모두 양수인 해를 주므로 부호로는 고를 수 없고, 두 경우를 끝까지 풀어 숫자가 정수가 아니거나 한 자리를 넘는 쪽을 자릿수의 조건으로 버려야 한다.",
    concepts: [4],
    pre: [FACTOR, SUBST],
    prompt: [
      "십의 자리 숫자의 제곱과 일의 자리 숫자의 제곱의 $@$배의 합은 두 숫자의 곱의 $@$배와 같고",
      "일의 자리 숫자의 제곱과 십의 자리 숫자의 제곱의 $@$배의 합은 두 숫자의 곱의 $@$배와 같고",
    ].flatMap((first) =>
      ["두 숫자의 곱은 $@$이다", "두 숫자의 제곱의 합은 $@$이다"].map(
        (second) =>
          `두 자리 자연수의 십의 자리 숫자를 $x$, 일의 자리 숫자를 $y$라 하자. ${first}, ${second}. 이 두 자리 자연수를 구하시오.`,
      ),
    ),
    args: [
      [2, 3, 0, 18],
      [2, 8, 0, 32],
      [1, 4, 2, 36],
      [1, 3, 1, 40],
      [2, 3, 3, 45],
    ] as [t1: number, t2: number, form: number, v: number][],
    make(t1: number, t2: number, form: number, v: number) {
      need(0 < t1 && t1 < t2, "두 비가 알맞지 않습니다.");
      // form 의 앞 자리: 0이면 x=ty, 1이면 y=tx. 뒤 자리: 0이면 곱, 1이면 제곱의 합
      const [swap, sq] = [form >> 1, form & 1];
      const [u, w] = swap ? ["y", "x"] : ["x", "y"];
      /** u=t w 일 때 w^2 의 계수와 w, u */
      const one = (t: number) => {
        const K = sq ? t * t + 1 : t;
        const w2 = v / K;
        const r = Math.round(Math.sqrt(w2));
        const whole = r * r === w2 && Number.isInteger(w2);
        return { t, K, w2, w: r, u: t * r, whole, fits: whole && r >= 1 && t * r <= 9 };
      };
      const cases = [one(t1), one(t2)];
      const live = cases.filter((c) => c.fits);
      need(live.length === 1, "자릿수의 조건에 맞는 경우가 하나가 아닙니다.");
      need(cases.every((c) => c.w2 > 0), "두 경우가 모두 양수인 해를 주지 않습니다.");
      const [good] = live;
      const bad = cases.find((c) => !c.fits)!;
      const [x, y] = swap ? [good.w, good.u] : [good.u, good.w];
      const given = sq ? `x^2+y^2=${v}` : `xy=${v}`;
      const say = (c: (typeof cases)[number]) => {
        const head = `$${u}=${times1(c.t, w)}$를 $${given}$에 대입하면 $${times1(c.K, `${w}^2`)}=${v}$${c.K === 1 ? "" : `, 곧 $${w}^2=${ft(c.w2)}$`}이다.`;
        if (!c.whole) return `${head} 이를 만족시키는 정수 $${w}$는 없으므로 맞지 않는다.`;
        if (!c.fits)
          return `${head} $${w}$는 $0$ 이상이므로 $${w}=${c.w}$이고 $${u}=${c.u}$인데, $${u}$가 한 자리 수가 아니므로 맞지 않는다.`;
        return `${head} $${w}$는 $0$ 이상이므로 $${w}=${c.w}$이고 $${u}=${c.u}$이다.`;
      };
      return {
        branch: bad.whole ? "버리는 경우의 숫자가 한 자리를 넘음" : "버리는 경우의 숫자가 정수가 아님",
        form,
        slots: [t1 * t2, t1 + t2, v],
        answer: `$${10 * x + y}$`,
        steps: [
          `조건에서 $${u}^2+${t1 * t2}${w}^2=${t1 + t2}xy$이므로 정리하면 $${u}^2-${t1 + t2}${u}${w}+${t1 * t2}${w}^2=0$이다.`.replace(
            "yx",
            "xy",
          ),
          `좌변을 인수분해하면 $(${u}-${times1(t1, w)})(${u}-${times1(t2, w)})=0$이므로 $${u}=${times1(t1, w)}$ 또는 $${u}=${times1(t2, w)}$이다. 두 경우 모두 $x$, $y$가 양수일 수 있으므로 둘 다 따진다.`,
          `${say(cases[0])} ${say(cases[1])}`,
          `따라서 $x=${x}$, $y=${y}$이고, 구하는 두 자리 자연수는 $${10 * x + y}$이다.`,
        ],
      };
    },
    check([a, b, v], form) {
      const [swap, sq] = [form >> 1, form & 1];
      const f = side(swap ? `y^2+${a}x^2-${b}xy=0` : `x^2+${a}y^2-${b}xy=0`);
      const g = side(sq ? `x^2+y^2=${v}` : `xy=${v}`);
      // 자릿수의 조건이 없으면 양수인 해가 두 쌍 이상이어야 한다(두 경우가 모두 남는다).
      need(
        realPairs(f, g).filter(([x, y]) => size(x) > 0 && size(y) > 0).length >= 2,
        "두 경우가 모두 남지 않습니다.",
      );
      const ok = realPairs(f, g).filter(([x, y]) => {
        const [a, b] = [size(x), size(y)];
        return Number.isInteger(a) && Number.isInteger(b) && a >= 1 && a <= 9 && b >= 0 && b <= 9;
      });
      need(ok.length === 1, "조건에 맞는 숫자가 한 쌍이 아닙니다.");
      const [[x, y]] = ok;
      return res(plus(times(num(10), x), y), [eq("y", y), eq("x", x)]);
    },
  }),
  spec({
    key: "three-solutions-with-a-shared-pair",
    format: "서술형",
    difficulty: "심화하",
    title: "두 경우에서 같은 해가 나오는 연립방정식",
    ability: "reasoning",
    plan: "첫째 식을 완전제곱식과 제곱의 차로 보고 두 일차식의 곱으로 인수분해한 뒤, 두 경우의 해를 모으면서 같은 해는 한 번만 센다.",
    why: "상수항이 있는 식을 인수분해하는 방법을 찾아야 하고, 두 경우에 함께 나오는 해를 두 번 세지 않아야 한다.",
    concepts: [1, 2],
    pre: [FACTOR, SUBST, VIETA],
    // HC10219 의 «해를 모두 구하시오» 발문과 뼈대가 겹치지 않게, 같은 해를 한 번만 세는 것을 발문에 적는다.
    prompt: `연립방정식 $${SYSTEM}$의 서로 다른 해를 모두 구하시오. 그 과정을 서술하시오.`,
    args: [
      [4, 1, 2],
      [-3, -3, -1],
      [-4, 3, 6],
      [2, -3, -2],
      [-2, 3, 4],
    ] as [p: number, m: number, n: number][],
    make(p: number, m: number, n: number) {
      const cs = [1, m, n, 0, 0, 0];
      const branch = (s: 1 | -1) => {
        // y = s(x-p)
        const quad = [1 + s * m + n, s * m * -p + 2 * n * -p, n * p * p - p * p];
        const [text, pc] = settle(quad);
        const xs = [p, ((n - 1) * p) / (1 + s * m + n)];
        need(!close(xs[0], xs[1]), "두 근이 같습니다.");
        return { lin: s > 0 ? linT(1, -p) : linT(-1, p), text, pc, list: xs.map((x) => [x, s * (x - p) + 0] as [number, number]) };
      };
      const [one, two] = [branch(1), branch(-1)];
      const all = byXYn([...one.list, ...two.list]).filter(
        (pp, i, list) => i === 0 || !close(pp[0], list[i - 1][0]) || !close(pp[1], list[i - 1][1]),
      );
      need(all.length === 3, "서로 다른 해가 세 쌍이 아닙니다.");
      const pair = pts(all.map(([x, y]) => [ft(x), ft(y)]));
      const solveText = (b: ReturnType<typeof branch>) =>
        `$y=${b.lin}$를 대입하여 정리하면 ${b.text}이고, $${factorT(b.pc)}=0$에서 ${rootsT(b.pc)}이므로 해는 ${pts(b.list.map(([x, y]) => [ft(x), ft(y)]))}이다.`;
      return {
        branch: all.every(([x, y]) => Number.isInteger(x) && Number.isInteger(y))
          ? "해가 모두 정수"
          : "해에 분수가 있음",
        slots: [`${xy([1, 0, -1, -2 * p, 0, p * p])}=0`, `${xy(cs)}=${p * p}`],
        answer: pair,
        steps: [
          "첫째 식을 두 일차식의 곱으로 인수분해하고, 두 경우에서 같은 해가 나오면 한 번만 센다.",
          [
            `첫째 식의 좌변은 $(x${tm(-p, "")})^2-y^2$이므로 $(x${tm(-p, "")}-y)(x${tm(-p, "")}+y)=0$이고, $y=${one.lin}$ 또는 $y=${two.lin}$이다.`,
            `$(x${tm(-p, "")})^2-y^2$으로 나타냈으나 두 일차식의 곱으로 인수분해하지 못했다.`,
            `$(x${tm(-p, "")})^2=y^2$에서 $y=x${tm(-p, "")}$ 또는 $y=-(x${tm(-p, "")})$로 나누어도 된다.`,
            `$(x${tm(-p, "")})^2=y^2$에서 $y=${one.lin}$인 경우만 생각했다.`,
          ],
          // 두 경우를 한 기준으로 채점한다 — 기준마다 붙는 고정 문구가 별책 한 쪽을 넘게 했다.
          [
            `${solveText(one)} ${solveText(two)}`,
            "두 경우 가운데 하나만 바르게 풀었다.",
            `$x=${p}$가 한 근임을 확인한 뒤 근과 계수의 관계로 다른 근을 구해도 된다.`,
            `$y=${two.lin}$를 넣을 때 $xy$항의 부호를 바꾸지 않아 다른 이차방정식을 얻었다.`,
          ],
          [
            `두 경우에 함께 나오는 해 $x=${p}$, $y=0$은 한 번만 세므로 서로 다른 해는 세 쌍이다.`,
            `두 경우에 함께 나오는 해 $(${p}, 0)$을 찾았으나 서로 다른 해를 모아 적지 못했다.`,
            `$(${p}, 0)$이 두 식을 모두 만족시킴을 먼저 확인하고 각 경우의 다른 해만 구해도 된다.`,
            `$(${p}, 0)$을 두 번 세어 해를 네 쌍으로 답했다.`,
          ],
          `따라서 연립방정식의 해는 ${pair}이다.`,
        ],
      };
    },
    check([a, b]) {
      const [f, g] = [side(a), side(b)];
      const split = factors(f);
      need(!!split, "첫째 식이 인수분해되지 않습니다.");
      // y=x-p 쪽(x의 계수가 양수)을 먼저 적는다.
      const slope = (l: Sum) => size(coef(express(l, "y")[1], "x", 1));
      const lines = [...split!].sort((u, v) => slope(v) - slope(u));
      const pairs = byXY(realPairs(f, g));
      need(pairs.length === 3, "서로 다른 해가 세 쌍이 아닙니다.");
      const parts = lines.map((l) => real(onLine(l, g, "y")));
      const shared = parts[0].filter(([x, y]) =>
        parts[1].some(([u, v]) => same2(u, x) && same2(v, y)),
      );
      need(shared.length === 1, "두 경우에 함께 나오는 해가 하나가 아닙니다.");
      return res(
        pairsText(pairs),
        lines.map((l) => eq("y", express(l, "y")[1])),
        [...parts[0], ...parts[1]].map(([x]) => eq("x", x)),
        [eq("x", shared[0][0]), eq("y", shared[0][1])],
      );
    },
  }),
  spec({
    key: "rectangle-sides-from-diagonal-and-area",
    format: "서술형",
    difficulty: "심화하",
    title: "대각선과 넓이의 관계로 구하는 직사각형의 두 변",
    ability: "problem_solving",
    plan: "가로와 세로의 길이를 미지수로 놓고 대각선의 길이의 제곱을 피타고라스 정리로 나타내 상수항이 없는 이차방정식을 세운 뒤, 가로가 더 길다는 조건으로 한 경우를 고른다.",
    why: "문장에서 두 방정식을 세우고, 인수분해한 두 경우가 모두 양수이므로 대소 조건으로 골라야 한다.",
    concepts: [4],
    pre: [FACTOR, PYTHAGORAS],
    prompt: `가로의 길이가 세로의 길이보다 긴 직사각형이 있다. 이 직사각형의 대각선의 길이의 제곱은 넓이의 $@$배이고, 넓이는 $@$이다. 이 직사각형의 가로의 길이와 세로의 길이를 구하시오. 그 과정을 서술하시오.`,
    args: [
      [2, 1, 50],
      [3, 1, 27],
      [3, 2, 54],
      [5, 1, 80],
      [4, 3, 48],
    ] as [m: number, n: number, S: number][],
    make(m: number, n: number, S: number) {
      const [top, bottom] = [m * m + n * n, m * n];
      const r = `\\dfrac{${top}}{${bottom}}`;
      const y2 = (n * S) / m;
      const y = Math.sqrt(y2);
      need(Number.isInteger(y), "세로의 길이가 정수가 아닙니다.");
      const x = (m * y) / n;
      return {
        branch: n === 1 ? "가로가 세로의 정수 배" : "가로가 세로의 분수 배",
        slots: [r, S],
        answer: `가로의 길이 $${x}$, 세로의 길이 $${y}$`,
        steps: [
          "두 변의 길이를 미지수로 놓고 대각선의 길이의 제곱을 피타고라스 정리로 나타내면 모든 항이 이차항인 방정식이 나온다. 이 식을 인수분해하여 두 변의 관계를 구한다.",
          [
            `가로의 길이를 $x$, 세로의 길이를 $y$라 하면 $x>y>0$이다. 대각선의 길이의 제곱은 $x^2+y^2$이므로 $x^2+y^2=${r}xy$이고, 넓이에서 $xy=${S}$이다.`,
            "넓이의 식은 세웠으나 대각선의 길이의 제곱을 두 변의 길이로 나타내지 못했다.",
            "대각선의 길이를 $d$로 놓고 $d^2=x^2+y^2$과 함께 세워도 된다.",
            "대각선의 길이의 제곱을 $(x+y)^2$으로 놓았다.",
          ],
          [
            `첫째 식의 양변에 $${bottom}$을 곱하여 정리하면 $${xy([bottom, -top, bottom, 0, 0, 0])}=0$이고, 좌변을 인수분해하면 $(${times1(m, "x")}-${times1(n, "y")})(${times1(n, "x")}-${times1(m, "y")})=0$이므로 $x=${ratioT(n / m, "y")}$ 또는 $x=${ratioT(m / n, "y")}$이다. $x>y>0$이므로 $x=${ratioT(m / n, "y")}$이다.`,
            "인수분해하였으나 가로가 더 길다는 조건으로 한 경우를 고르지 못했다.",
            "$x$에 대한 이차방정식으로 보고 근의 공식을 써도 같은 두 경우를 얻는다.",
            `$x=${ratioT(n / m, "y")}$를 골라 세로가 더 긴 직사각형을 구했다.`,
          ],
          [
            `$x=${ratioT(m / n, "y")}$를 $xy=${S}$에 대입하면 $${ratioT(m / n, "y^2")}=${S}$, 곧 $y^2=${y2}$이고, $y>0$이므로 $y=${y}$, $x=${x}$이다.`,
            "$y^2$의 값은 구했으나 $x$, $y$의 값을 구하지 못했다.",
            `$y=${ratioT(n / m, "x")}$를 넣어 $x$의 값을 먼저 구해도 된다.`,
            `$y^2=${y2}$에서 $y=${-y}$도 답에 넣었다.`,
          ],
          `따라서 가로의 길이는 $${x}$, 세로의 길이는 $${y}$이다.`,
        ],
      };
    },
    check([r, S]) {
      const [top, bottom] = readFrac(r);
      const f = side(`${bottom}x^2-${top}xy+${bottom}y^2=0`);
      const g = side(`xy=${S}`);
      const ok = realPairs(f, g).filter(([x, y]) => size(x) > size(y) && size(y) > 0);
      need(ok.length === 1, "가로가 더 긴 해가 한 쌍이 아닙니다.");
      const [[x, y]] = ok;
      const split = factors(f);
      need(!!split, "첫째 식이 인수분해되지 않습니다.");
      const longer = split!
        .map((l) => express(l, "x")[1])
        .filter((v) => size(coef(v, "y", 1)) > 1);
      need(longer.length === 1, "가로가 더 긴 경우가 하나가 아닙니다.");
      return res(
        `가로의 길이 $${tex(x)}$, 세로의 길이 $${tex(y)}$`,
        [eq("xy", num(Number(S)))],
        [eq("x", longer[0])],
        [eq("y", y), eq("x", x)],
      );
    },
  }),

  /* ── 심화중 ── */
  spec({
    key: "sum-of-integers-for-exactly-two-pairs",
    format: "객관식",
    difficulty: "심화중",
    title: "실수인 해가 오직 두 쌍이 되게 하는 정수의 합",
    ability: "reasoning",
    plan: "인수분해한 두 경우마다 y^2의 계수의 부호로 해가 두 쌍인지 없는지를 정하고, 정확히 한 경우에서만 해가 나오는 범위를 끝값까지 따진 뒤 그 범위의 정수를 더한다.",
    why: "두 경우의 해가 겹치지 않음을 확인하고, «한 경우에서만»이라는 조건을 범위로 바꾼 뒤 어느 끝이 들어가는지를 우변의 부호로 스스로 정해야 한다.",
    concepts: [2],
    pre: [FACTOR, SUBST],
    idle: {
      slots: [1],
      why: "둘째 식의 우변은 부호로 범위의 어느 끝이 들어가는지를 가르고, 크기는 끝값에 들지 않는다.",
    },
    prompt: `연립방정식 $${cases("@=0", "x^2+xy+ky^2=@")}$에서 $x$, $y$가 모두 실수인 해가 오직 두 쌍이 되도록 하는 모든 정수 $k$의 값의 합은?`,
    args: [
      [-2, -3, 8, 4],
      [2, 3, -6, 0],
      [1, 3, 12, 2],
      [-1, -4, 10, 3],
      [1, 2, -9, 1],
    ] as [a: number, b: number, c: number, under: number][],
    make(a: number, b: number, c: number, under: number) {
      const T = (t: number) => t * t + t;
      const [Ta, Tb] = [T(a), T(b)];
      need(Ta !== Tb, "두 경우의 끝값이 같습니다.");
      const [hi, lo] = [Math.max(Ta, Tb), Math.min(Ta, Tb)];
      const plusSide = c > 0;
      /** 끝값 u, v(u<v) 사이의 정수의 합. 우변이 양수이면 (u, v], 음수이면 [u, v) */
      const sumIn = (u: number, v: number) => {
        const [from, to] = plusSide
          ? [Math.floor(u) + 1, Math.floor(v)]
          : [Math.ceil(u), Math.ceil(v) - 1];
        return to < from ? 0 : ((from + to) * (to - from + 1)) / 2;
      };
      const ans = sumIn(-hi, -lo);
      const [from, to] = plusSide ? [-hi + 1, -lo] : [-hi, -lo - 1];
      const range = plusSide ? `$${-hi}<k\\le ${-lo}$` : `$${-hi}\\le k<${-lo}$`;
      // x=ay 를 y=ax 로 잘못 본 경우의 끝값
      const swap = [a, b].map((t) => -(1 + t) / (t * t));
      const sq = [a * a, b * b];
      const flip = [a * a - a, b * b - b];
      const lead = (t: number) => (T(t) ? `(k${tm(T(t), "")})` : "k");
      const branchText = (t: number) =>
        `$${lineT(t)}$를 둘째 식에 대입하면 $${lead(t)}y^2=${c}$이다. 이 경우의 해는 ${plusSide ? `$k>${-T(t)}$일 때 두 쌍이고, $k\\le ${-T(t)}$일 때 없다` : `$k<${-T(t)}$일 때 두 쌍이고, $k\\ge ${-T(t)}$일 때 없다`}.`;
      return {
        branch: plusSide ? "상수항이 양수" : "상수항이 음수",
        slots: [xy(homo(a, b)), c],
        answer: `$${ans}$`,
        steps: [
          `첫째 식의 좌변을 인수분해하면 $(${lf(a)})(${lf(b)})=0$이므로 $${lineT(a)}$ 또는 $${lineT(b)}$이다.`,
          branchText(a),
          branchText(b),
          `두 경우에 함께 나오는 해는 $x=y=0$뿐인데, 이것은 둘째 식을 만족시키지 않으므로 두 경우의 해는 겹치지 않는다. 따라서 해가 오직 두 쌍이려면 한 경우에서만 해가 나와야 하고, 그 범위는 ${range}이다.`,
          `이 범위의 정수 $k$는 $${from}$부터 $${to}$까지이므로 그 합은 $${ans}$이다.`,
        ],
        wrong: slips(
          ans,
          [
            plusSide
              ? [ans - hi, `$k=${-hi}$도 범위에 넣었다.`]
              : [ans - lo, `$k=${-lo}$도 범위에 넣었다.`],
            plusSide
              ? [ans + lo, `$k=${-lo}$를 범위에서 뺐다.`]
              : [ans + hi, `$k=${-hi}$를 범위에서 뺐다.`],
            [
              sq[0] === sq[1] ? NaN : sumIn(-Math.max(...sq), -Math.min(...sq)),
              "둘째 식에 대입할 때 $xy$항을 빠뜨렸다.",
            ],
            [sumIn(lo, hi), "끝값을 구할 때 이항하면서 부호를 바꾸지 않았다."],
            [
              plusSide ? ans - hi + lo : ans + hi - lo,
              "우변의 부호를 반대로 보아 범위의 어느 끝을 넣을지 거꾸로 정했다.",
            ],
            [
              flip[0] === flip[1] ? NaN : sumIn(-Math.max(...flip), -Math.min(...flip)),
              "일차식을 둘째 식에 대입할 때 $xy$항의 부호를 반대로 넣었다.",
            ],
            [
              sumIn(Math.min(...swap), Math.max(...swap)),
              `$${lineT(a)}$를 $y=${times1(a, "x")}$로 잘못 보고 대입했다.`,
            ],
          ],
          under,
        ),
      };
    },
    check([f, c]) {
      const [F, G] = [side(`${f}=0`), side(`x^2+xy+ky^2=${c}`)];
      const ok = integersWith(F, G, (n) => n === 2);
      need(ok.length > 0 && !ok.includes(-60) && !ok.includes(60), "범위가 끝나지 않습니다.");
      return res(num(ok.reduce((s, k) => s + k, 0)));
    },
  }),
  spec({
    key: "gap-of-square-from-two-surviving-cases",
    format: "객관식",
    difficulty: "심화중",
    title: "두 경우가 모두 남는 정사각형의 둘레나 넓이의 차",
    ability: "problem_solving",
    plan: "넓이의 합의 관계를 인수분해하여 x를 y의 식으로 나타내고, 두 경우를 각각 둘째 식에 대입하여 길이가 양수인 해를 구한 뒤 A의 둘레나 넓이가 될 수 있는 값을 견준다.",
    why: "인수분해한 두 경우가 모두 길이가 양수인 해를 주므로 두 경우를 끝까지 풀어 견주어야 하고, 경우마다 음수인 근을 버려야 한다.",
    concepts: [4],
    pre: [FACTOR, SUBST],
    prompt: ["둘레의 길이", "넓이"].map(
      (w) =>
        `정사각형 $\\mathrm{A}$, $\\mathrm{B}$의 한 변의 길이를 각각 $x$, $y$라 하자. 두 정사각형의 넓이의 합은 두 정사각형의 한 변의 길이의 곱의 $@$배이고, $\\mathrm{B}$의 넓이에 $\\mathrm{A}$의 한 변의 길이의 $@$배를 더한 값은 $@$이다. 정사각형 $\\mathrm{A}$의 ${w}가 될 수 있는 값 가운데 가장 큰 것과 가장 작은 것의 차는?`,
    ),
    args: [
      [2, 1, 4, 48, 0, 0],
      [3, 1, 2, 40, 1, 4],
      [5, 2, 7, 39, 1, 3],
      [4, 1, 7, 165, 0, 1],
      [3, 2, 5, 19, 0, 2],
    ] as [m: number, n: number, k: number, E: number, form: number, under: number][],
    make(m: number, n: number, k: number, E: number, form: number, under: number) {
      const [top, bottom] = [m * m + n * n, m * n];
      // x=(u/v)y 를 y^2+kx=E 에 넣은 v y^2 + k u y - E v = 0
      const two = (
        [
          [n, m],
          [m, n],
        ] as const
      ).map(([u, v]) => {
        const [text, p] = settle([v, k * u, -E * v], "y");
        const ys = rootsOf(p).map(([a, b]) => a / b);
        const good = ys.filter((t) => t > 0);
        need(good.length === 1, "양수인 근이 하나가 아닙니다.");
        const [y] = good;
        const [bad] = ys.filter((t) => t <= 0);
        const x = (u * y) / v;
        need(Number.isInteger(x) && Number.isInteger(y), "길이가 정수가 아닙니다.");
        return { line: ratioT(u / v, "y"), text, p, y, bad, x, badX: (u * bad) / v, swapX: (v * y) / u };
      });
      const swapped = two.map((c) => c.swapX);
      const [s, l] = two.slice().sort((c, d) => c.x - d.x);
      need(s.x < l.x, "두 경우의 길이가 같습니다.");
      // 둘레(form 0)는 4x, 넓이(form 1)는 x^2 를 견준다.
      const of = (t: number) => (form ? t * t : 4 * t);
      const ans = of(l.x) - of(s.x);
      const ofAll = two.flatMap((c) => [c.x, c.badX]).map(of);
      const what = form ? "넓이" : "둘레의 길이";
      const show = (t: number) => (form ? `${t}^2` : `4\\times ${t}`);
      const steps = two.map(
        (c) =>
          `$x=${c.line}$를 둘째 식에 대입하여 정리하면 ${c.text}이고, 좌변을 인수분해하면 $${factorT(c.p, "y")}=0$이므로 ${rootsT(c.p, "y")}이다. $y>0$이므로 $y=${ft(c.bad)}$는 버리고 $y=${c.y}$이며, 이때 $x=${c.x}$이다.`,
      );
      return {
        branch: n === 1 ? "한 변의 비가 정수" : "한 변의 비가 분수",
        form,
        slots: [`\\dfrac{${top}}{${bottom}}`, k, E],
        answer: `$${ans}$`,
        steps: [
          `조건에서 $x^2+y^2=\\dfrac{${top}}{${bottom}}xy$, $y^2+${k}x=${E}$이고, 길이이므로 $x>0$, $y>0$이다.`,
          `첫째 식의 양변에 $${bottom}$을 곱하여 정리하면 $${xy([bottom, -top, bottom, 0, 0, 0])}=0$이고, 좌변을 인수분해하면 $(${times1(m, "x")}-${times1(n, "y")})(${times1(n, "x")}-${times1(m, "y")})=0$이므로 $x=${two[0].line}$ 또는 $x=${two[1].line}$이다. 두 경우 모두 $x$와 $y$의 부호가 같으므로 둘 다 따진다.`,
          ...steps,
          `두 경우 모두 길이가 양수인 해가 있으므로 $\\mathrm{A}$의 ${what}는 $${show(s.x)}=${of(s.x)}$ 또는 $${show(l.x)}=${of(l.x)}$이다. 따라서 구하는 차는 $${of(l.x)}-${of(s.x)}=${ans}$이다.`,
        ],
        wrong: slips(
          ans,
          (
            [
              ...(form
                ? ([
                    [(l.x - s.x) ** 2, "넓이의 차를 한 변의 길이의 차의 제곱으로 계산했다."],
                    [4 * (l.x - s.x), "넓이 대신 $\\mathrm{A}$의 둘레의 길이의 차를 구했다."],
                  ] as [number, string][])
                : ([
                    [2 * (l.x - s.x), "정사각형의 둘레를 한 변의 길이의 $2$배로 계산했다."],
                    [l.x ** 2 - s.x ** 2, "둘레 대신 $\\mathrm{A}$의 넓이의 차를 구했다."],
                  ] as [number, string][])),
              [l.x - s.x, `${what} 대신 $\\mathrm{A}$의 한 변의 길이의 차를 구했다.`],
              [Math.abs(of(l.y) - of(s.y)), `$\\mathrm{A}$ 대신 $\\mathrm{B}$의 ${what}의 차를 구했다.`],
              [of(l.x) + of(s.x), `두 ${what}의 차 대신 합을 구했다.`],
              [
                Math.max(...ofAll) - Math.min(...ofAll),
                "$y>0$인 조건을 쓰지 않아 음수인 근에서 나온 $x$의 값까지 넣었다.",
              ],
              [
                Math.abs(of(swapped[0]) - of(swapped[1])),
                "$y$의 값에서 $x$의 값을 구할 때 두 경우의 관계식을 서로 바꾸어 썼다.",
              ],
            ] as [number, string][]
          ).filter(([v]) => Number.isInteger(v)),
          under,
        ),
      };
    },
    check([r, k, E], form) {
      const [top, bottom] = readFrac(r);
      const f = side(`${bottom}x^2-${top}xy+${bottom}y^2=0`);
      const g = side(`y^2+${k}x=${E}`);
      // 사차식을 거치면 근호 안의 수가 커지므로, 첫째 식을 두 일차식으로 나누어 경우마다 푼다.
      const split = factors(f);
      need(!!split, "첫째 식이 인수분해되지 않습니다.");
      const ok: [Sum, Sum][] = [];
      for (const l of split!) {
        const xv = express(l, "x")[1];
        // 분모를 없애야 근호 안의 수가 작다(x의 계수의 분모는 첫째 식의 계수의 약수).
        for (const y of quadRoots(times(num(bottom), put(g, "x", xv)), "y")) {
          const x = reduce(put(xv, "y", y));
          if (isReal(y) && size(x) > 0 && size(y) > 0) ok.push([x, y]);
        }
      }
      need(ok.length === 2, "길이가 양수인 해가 두 쌍이 아닙니다.");
      const [[x1, y1], [x2, y2]] = ok.sort((a, b) => size(a[0]) - size(b[0]));
      return res(
        form ? minus(times(x2, x2), times(x1, x1)) : times(num(4), minus(x2, x1)),
        [eq("y", y1), eq("x", x1)],
        [eq("y", y2), eq("x", x2)],
      );
    },
  }),
  spec({
    key: "constant-from-maximum-of-sum",
    format: "단답형",
    difficulty: "심화중",
    title: "해의 합의 최댓값으로 정하는 상수",
    ability: "understanding",
    plan: "인수분해한 두 경우마다 x+y의 최댓값을 k의 식으로 나타내고, 두 값을 비교하여 큰 쪽이 주어진 최댓값과 같게 한다.",
    why: "두 경우의 최댓값을 k에 대한 식으로 비교하여 어느 경우가 전체 최댓값이 되는지 정한 뒤에야 방정식을 세울 수 있다.",
    concepts: [2],
    pre: [FACTOR, SUBST],
    prompt: `양수 $k$에 대하여 연립방정식 $${SYSTEM}$의 실수인 해를 $x=\\alpha$, $y=\\beta$라 하자. $\\alpha+\\beta$의 최댓값이 $@$일 때, $k$의 값을 구하시오.`,
    args: [
      [4, -2, [1, 0, 1], 5],
      [6, -5, [1, 0, 1], 7],
      [-6, 2, [1, 1, 1], 3],
      [1, -6, [2, 0, 1], 4],
      [5, -3, [1, 0, 3], 6],
    ] as [a: number, b: number, g: number[], M: number][],
    make(a: number, b: number, g: number[], M: number) {
      const [Ga, Gb] = [kOf(g, a), kOf(g, b)];
      const [Ra, Rb] = [((a + 1) * (a + 1)) / Ga, ((b + 1) * (b + 1)) / Gb];
      need(!close(Ra, Rb), "두 경우의 최댓값이 같습니다.");
      const [big, R, s] = Ra > Rb ? [a, Ra, a + 1] : [b, Rb, b + 1];
      const k = (M * M) / R;
      const kText = ft(k);
      const maxT = (t: number, Gt: number) =>
        t + 1 === 0
          ? "$x+y=0$이므로 $\\alpha+\\beta$는 늘 $0$이다"
          : `$y=\\pm\\sqrt{${Gt === 1 ? "k" : `\\dfrac{k}{${Gt}}`}}$이고 $x+y=${times1(t + 1, "y")}$이므로 이 경우의 $\\alpha+\\beta$의 최댓값은 $\\sqrt{${fracT((t + 1) * (t + 1), Gt, "k")}}$이다`;
      const intoText = (t: number) =>
        `$${lineT(t)}$를 둘째 식에 대입하면 $${times1(kOf(g, t), "y^2")}=k$이다. ${maxT(t, kOf(g, t))}.`;
      return {
        branch: big === a ? "앞의 경우가 최댓값" : "뒤의 경우가 최댓값",
        slots: [`${xy(homo(a, b))}=0`, `${xy(g)}=k`, M],
        answer: `$${kText}$`,
        steps: [
          `첫째 식의 좌변을 인수분해하면 $(${lf(a)})(${lf(b)})=0$이므로 $${lineT(a)}$ 또는 $${lineT(b)}$이다.`,
          intoText(a),
          intoText(b),
          `$k>0$이므로 두 최댓값 가운데 큰 것은 $\\sqrt{${ratioT(R, "k")}}$이다. 따라서 $\\sqrt{${ratioT(R, "k")}}=${M}$에서 $${ratioT(R, "k")}=${M * M}$이고, $k=${kText}$이다. 이때 $y=${ft(M / s)}$이면 $x=${ft((big * M) / s)}$이고 $\\alpha+\\beta=${M}$이다.`,
        ],
      };
    },
    check([f, g, M]) {
      const [F, G] = [side(f), side(g)];
      // k=1 일 때 (x+y)^2 의 최댓값
      const sq = realAt(F, G, num(1)).map(([x, y]) => times(plus(x, y), plus(x, y)));
      const R = sq.reduce((m, v) => (size(v) > size(m) ? v : m));
      const k = rat(q(Number(M) * Number(M)).div(ratOf(R)));
      const top = realAt(F, G, k)
        .map(([x, y]) => plus(x, y))
        .reduce((m, v) => (size(v) > size(m) ? v : m));
      need(close(size(top), Number(M)), "구한 k에서 최댓값이 맞지 않습니다.");
      return res(k);
    },
  }),
  spec({
    key: "sum-of-constants-for-exactly-three-pairs",
    format: "단답형",
    difficulty: "심화중",
    title: "실수인 해가 오직 세 쌍이 되게 하는 상수",
    ability: "reasoning",
    plan: "인수분해한 두 경우마다 해가 두 쌍, 한 쌍, 없음이 되는 k의 범위를 정하고, 한 경우에서 한 쌍이 되는 때와 두 경우의 해가 겹치는 때를 모두 찾는다.",
    why: "해의 개수가 홀수가 되는 까닭이 중근과 겹치는 해 두 가지라는 것을 스스로 찾아야 한다.",
    concepts: [2],
    pre: [FACTOR, SUBST],
    prompt: `연립방정식 $${SYSTEM}$에서 $x$, $y$가 모두 실수인 해가 오직 세 쌍이 되도록 하는 모든 실수 $k$의 값의 합을 구하시오.`,
    args: [
      [2, 1, 1],
      [-1, 2, 2],
      [3, -1, 3],
      [-2, -2, 2],
      [1, 2, 3],
    ] as [p: number, q: number, n: number][],
    make(p: number, qq: number, n: number) {
      const [t1, t2] = [p * p, n * qq * qq];
      need(t1 !== t2, "두 경우의 끝값이 같습니다.");
      const s = t1 + t2;
      const [hi, lo] = [Math.max(t1, t2), Math.min(t1, t2)];
      const ans = hi + s;
      const g = [0, 1, 0, -qq, -p, p * qq];
      return {
        branch: t1 > t2 ? "x가 정해진 경우의 끝값이 큼" : "y가 정해진 경우의 끝값이 큼",
        slots: [`${xy(g)}=0`, `x^2${tm(n, "y^2")}=k`],
        answer: `$${ans}$`,
        steps: [
          `첫째 식의 좌변을 인수분해하면 $(x${tm(-p, "")})(y${tm(-qq, "")})=0$이므로 $x=${p}$ 또는 $y=${qq}$이다.`,
          `$x=${p}$이면 $${times1(n, "y^2")}=k-${t1}$이므로 이 경우의 해는 $k>${t1}$일 때 두 쌍, $k=${t1}$일 때 $y=0$인 한 쌍이고, $k<${t1}$일 때 없다.`,
          `$y=${qq}$이면 $x^2=k-${t2}$이므로 이 경우의 해는 $k>${t2}$일 때 두 쌍, $k=${t2}$일 때 $x=0$인 한 쌍이고, $k<${t2}$일 때 없다.`,
          `두 경우에 함께 나오는 해는 $(${p}, ${qq})$이고, 이것이 둘째 식을 만족시키는 것은 $k=${p * p}+${n * qq * qq}=${s}$일 때이다.`,
          `해의 개수는 $k<${lo}$일 때 $0$, $k=${lo}$일 때 $1$, $${lo}<k<${hi}$일 때 $2$, $k=${hi}$일 때 $1+2=3$, $k>${hi}$일 때 $4$이다. 다만 $k=${s}$일 때는 $(${p}, ${qq})$가 겹쳐 $3$이다.`,
          `따라서 해가 오직 세 쌍인 $k$의 값은 $${hi}$, $${s}$이고, 그 합은 $${ans}$이다.`,
        ],
      };
    },
    check([f, g]) {
      const [F, G] = [side(f), side(g)];
      const ks = turningWith(F, G, 3);
      need(ks.length === 2, "해가 세 쌍인 k가 둘이 아닙니다.");
      return res(plus(ks[0], ks[1]), ks.map((k) => eq("k", k)));
    },
  }),
  spec({
    key: "common-roots-when-leading-coefficient-is-constant",
    format: "서술형",
    difficulty: "심화중",
    title: "이차항의 계수에 상수가 있는 두 방정식의 공통인 근",
    ability: "reasoning",
    plan: "두 식을 빼면 이차항과 상수항이 함께 묶여 인수분해된다. 세 경우를 나누고, 두 방정식이 같아지는 경우는 판별식으로 공통인 근의 개수를 센다.",
    why: "뺀 식이 세 경우로 나뉘고, 두 방정식이 같아질 때 중근이면 공통인 근이 하나라는 것까지 스스로 판단해야 한다.",
    concepts: [3],
    pre: [FACTOR, DISC, VIETA],
    prompt: `두 이차방정식 $@=0$, $@=0$이 오직 하나의 공통인 근을 갖도록 하는 상수 $k$의 값과 그때의 공통인 근을 모두 구하시오. 그 과정을 서술하시오.`,
    args: [
      [1, 2],
      [2, 1],
      [-1, 2],
      [3, -2],
      [2, 5],
    ] as [c: number, b: number][],
    make(c: number, b: number) {
      const D = b * b - 4 * c * c;
      const one = `kx^2${tm(b, "x")}${tm(c, "")}`;
      const two = `${times1(c, "x^2")}${tm(b, "x")}+k`;
      const at = (s: string) => s.replaceAll("x", "\\alpha");
      const k1 = -b - c;
      const k2 = b - c;
      const found: [number, number][] = [];
      if (D === 0) found.push([c, -b / (2 * c)]);
      const caseText = (r: number, k: number) => {
        const f = [k, b, c];
        const g = [c, b, k];
        if (k === c)
          return `$\\alpha=${r}$이면 첫째 식에서 $k${tm(b * r, "")}${tm(c, "")}=0$이므로 $k=${k}$이다. 이것은 두 방정식이 같아지는 경우이다.`;
        need(k !== 0 && k * k !== c * c, "공통인 근이 하나가 아닙니다.");
        if (!found.some(([w]) => w === k)) found.push([k, r]);
        // 채점 기준이 단계의 글을 되풀이하므로, 두 방정식은 인수분해한 꼴만 적는다.
        return `$\\alpha=${r}$이면 첫째 식에서 $k${tm(b * r, "")}${tm(c, "")}=0$이므로 $k=${k}$이다. 이때 두 방정식은 $${factorT(f)}=0$, $${factorT(g)}=0$이므로 공통인 근은 $${r}$ 하나뿐이다.`;
      };
      const plus1 = caseText(1, k1);
      const minus1 = caseText(-1, k2);
      /** 그 경우의 부분 점수와 다른 풀이. 두 방정식이 같아지는 경우는 따로 적는다. */
      const lines = (r: number, k: number): [string, string] =>
        k === c
          ? [
              "$k$의 값은 구했으나 두 방정식이 같아지는 경우임을 밝히지 않았다.",
              `$\\alpha=${r}$을 둘째 식에 넣어 $k$의 값을 구해도 된다.`,
            ]
          : [
              "$k$의 값은 구했으나 공통인 근이 하나뿐인지 확인하지 않았다.",
              "근과 계수의 관계에서 공통인 근이 아닌 두 근이 서로 다름을 보여도 된다.",
            ];
      const sorted = [...found].sort((u, v) => u[0] - v[0]);
      const ans = sorted.map(([k, r]) => `$k=${k}$일 때 공통인 근 $${ft(r)}$`).join(", ");
      const sameText =
        D === 0
          ? `$k=${c}$이면 두 방정식이 모두 $${quadIn([c, b, c])}=0$으로 같아진다. 판별식이 $${b * b}-${4 * c * c}=0$이므로 중근 $${ft(-b / (2 * c))}$를 가지고, 공통인 근은 이 하나뿐이다. 따라서 $k=${c}$는 조건에 맞는다.`
          : `$k=${c}$이면 두 방정식이 모두 $${quadIn([c, b, c])}=0$으로 같아진다. 판별식이 $${b * b}-${4 * c * c}=${D}$이므로 서로 다른 두 ${D < 0 ? "허근" : "실근"}을 가지고, 두 근이 모두 공통인 근이 되어 조건에 맞지 않는다.`;
      return {
        branch: D === 0 ? "같아지는 경우가 중근" : "같아지는 경우를 버림",
        slots: [one, two],
        answer: ans,
        steps: [
          "두 식을 빼면 이차항과 상수항이 함께 묶여 인수분해된다. 두 방정식이 같아지는 경우는 공통인 근의 개수를 따로 센다.",
          [
            `공통인 근을 $\\alpha$라 하면 $${at(one)}=0$, $${at(two)}=0$이다. 첫째 식에서 둘째 식을 빼면 $(k${tm(-c, "")})\\alpha^2-(k${tm(-c, "")})=0$, 곧 $(k${tm(-c, "")})(\\alpha+1)(\\alpha-1)=0$이므로 $k=${c}$ 또는 $\\alpha=1$ 또는 $\\alpha=-1$이다.`,
            "두 식을 뺐으나 인수분해하여 세 경우로 나누지 못했다.",
            `$(k${tm(-c, "")})(\\alpha^2-1)=0$에서 $\\alpha^2=1$로 정리해도 된다.`,
            // 빠뜨려도 답이 같은 쪽(그 k 가 두 방정식이 같아지는 경우인 쪽)을 오류로 쓰지 않는다.
            `$\\alpha^2-1=0$에서 $\\alpha=${k2 === c ? -1 : 1}$인 경우만 생각했다.`,
          ],
          [
            sameText,
            "두 방정식이 같아짐은 밝혔으나 공통인 근의 개수를 판별식으로 따지지 않았다.",
            `$k=${c}$를 넣은 방정식을 직접 풀어 근의 개수를 확인해도 된다.`,
            D === 0
              ? "두 방정식이 같아지는 경우를 공통인 근이 둘이라고 보아 버렸다."
              : "두 방정식이 같아지는 경우를 버리지 않고 답에 넣었다.",
          ],
          [
            plus1,
            ...lines(1, k1),
            `$k$에 대하여 풀 때 이항하면서 부호를 바꾸지 않아 $k=${-k1}$을 얻었다.`,
          ],
          [
            minus1,
            ...lines(-1, k2),
            `$\\alpha=-1$을 넣을 때 일차항의 부호를 바꾸지 않아 $k=${k1}$을 얻었다.`,
          ],
          `따라서 ${ans}이다.`,
        ],
      };
    },
    check([a, b]) {
      const f = put(side(`${a}=0`), "k", Y);
      const g = put(side(`${b}=0`), "k", Y);
      const c = coef(g, "x", 2);
      const x2 = times(X, X);
      // 두 식의 차가 (k-c)(x^2-1) 인지 보고, 세 경우를 모두 따진다.
      need(same2(minus(f, g), times(minus(Y, c), minus(x2, num(1)))), "두 식의 차의 꼴이 다릅니다.");
      const ks: Sum[] = [c];
      for (const r of [1, -1]) ks.push(rat(solve([put(f, "x", num(r))], ["y"])[0]));
      const found: [Sum, Sum][] = [];
      for (const k of ks) {
        if (!size(k) || found.some(([w]) => same2(w, k))) continue;
        const F = put(f, "y", k);
        const G = put(g, "y", k);
        const rootsF = quadRoots(F, "x");
        const common = rootsF.filter(
          (r, i) =>
            rootsF.findIndex((w) => same2(w, r)) === i &&
            !reduce(put(G, "x", r)).size,
        );
        if (common.length === 1) found.push([k, common[0]]);
      }
      found.sort((u, v) => size(u[0]) - size(v[0]));
      return res(
        found.map(([k, r]) => `$k=${tex(k)}$일 때 공통인 근 $${tex(r)}$`).join(", "),
        [eq("k", c)],
        [eq("k", c)],
        [eq("k", ks[1])],
        [eq("k", ks[2])],
      );
    },
  }),
  spec({
    key: "constant-and-pair-for-exactly-one-solution",
    format: "서술형",
    difficulty: "심화중",
    title: "실수인 해가 오직 한 쌍이 되게 하는 상수와 그 해",
    ability: "reasoning",
    plan: "인수분해한 두 경우마다 y에 대한 이차방정식의 판별식으로 해의 개수를 k의 범위로 나누고, 한 경우에서만 중근이고 다른 경우에는 해가 없는 k를 찾는다.",
    why: "두 경우의 해의 개수를 함께 따져 «오직 한 쌍»이 되는 짝을 스스로 찾아야 하고, 두 경우에 같은 해가 생기는 때도 살펴야 한다.",
    concepts: [2],
    pre: [FACTOR, DISC],
    prompt: `연립방정식 $${SYSTEM}$에서 $x$, $y$가 모두 실수인 해가 오직 한 쌍이 되도록 하는 상수 $k$의 값과 그 해를 구하시오. 그 과정을 서술하시오.`,
    args: [
      [1, 4, 4],
      [2, 4, 10],
      [-1, -3, -6],
      [3, 5, 20],
      // [-2, -4, -5] 는 [2, 4, 10] 에 x→2x, y→-2y 를 넣고 k를 네 배로 본 것과 같아 비가 다른 짝으로 바꾼다.
      [-1, -2, 5],
    ] as [a: number, b: number, qq: number][],
    make(a: number, b: number, qq: number) {
      const G = (t: number) => t * t + 1;
      const [Ga, Gb] = [G(a), G(b)];
      need(Ga < Gb, "앞의 경우의 계수가 더 커야 합니다.");
      const tk = (Gt: number) => -(qq * qq) / (4 * Gt);
      const kT = (Gt: number) => frac(-(qq * qq), 4 * Gt);
      const ka = tk(Ga);
      const y = -qq / (2 * Ga);
      const x = a * y;
      // 채점 기준이 단계의 글을 되풀이하므로, 단계에는 그 단계에서 얻는 것만 적고 잇는 설명은 배점 없는 줄에 둔다.
      const branchText = (t: number, Gt: number, name: string) =>
        `$${lineT(t)}$를 대입하면 $${times1(Gt, "y^2")}${tm(qq, "y")}-k=0$이고, 판별식 $${name}$는 $k=${kT(Gt)}$일 때 $0$이다.`;
      const dT = (Gt: number) => `${qq * qq}+${times1(4 * Gt, "k")}`;
      return {
        branch: Number.isInteger(x) && Number.isInteger(y) ? "해가 정수" : "해에 분수가 있음",
        slots: [`${xy(homo(a, b))}=0`, `x^2+y^2${tm(qq, "y")}=k`],
        answer: `$k=${ft(ka)}$, 해 $${pt(ft(x), ft(y))}$`,
        steps: [
          [
            `첫째 식의 좌변을 인수분해하면 $(${lf(a)})(${lf(b)})=0$이므로 $${lineT(a)}$ 또는 $${lineT(b)}$이다.`,
            "인수분해하였으나 두 경우로 나누지 못했다.",
            "첫째 식을 $x$에 대한 이차방정식으로 보고 풀어도 된다.",
            `인수분해할 때 부호를 잘못 넣어 $${lineT(-a)}$ 또는 $${lineT(-b)}$로 나누었다.`,
          ],
          // 두 경우를 한 기준으로 채점한다 — 기준마다 붙는 고정 문구가 별책 한 쪽을 넘게 했다.
          [
            `${branchText(a, Ga, "D_1")} ${branchText(b, Gb, "D_2")}`,
            "두 경우 가운데 하나만 바르게 따졌다.",
            "$y$에 대한 식을 완전제곱식으로 고쳐도 된다.",
            "판별식을 세울 때 $k$의 부호를 반대로 넣었다.",
          ],
          `두 판별식 $D_1=${dT(Ga)}$, $D_2=${dT(Gb)}$는 $k$가 커질수록 커지므로, 각 경우의 해는 $k$가 그 값보다 크면 두 쌍, 같으면 한 쌍, 작으면 없다. 또 $(0, 0)$은 $k=0$일 때 두 경우에 함께 나오는 해이고, 그때 해는 세 쌍이다.`,
          [
            `해가 한 쌍이려면 한 경우는 중근, 다른 경우는 해가 없어야 하므로 두 값 가운데 작은 $k=${ft(ka)}$이다. 이때 중근은 $y=${ft(y)}$이고 $x=${ft(x)}$이다.`,
            "$k$의 값은 구했으나 그때의 해를 구하지 못했다.",
            "$k$의 값마다 해의 개수를 표로 정리해도 된다.",
            `$k=${kT(Gb)}$일 때도 해가 한 쌍이라고 보아 답에 넣었다.`,
          ],
          `따라서 $k=${ft(ka)}$이고, 그때의 해는 $${pt(ft(x), ft(y))}$이다.`,
        ],
      };
    },
    check([f, g]) {
      const [F, G] = [side(f), side(g)];
      const ks = turningWith(F, G, 1);
      need(ks.length === 1, "해가 한 쌍인 k가 하나가 아닙니다.");
      const [k] = ks;
      const [[x, y]] = realAt(F, G, k);
      const others = turning(F, G).filter((v) => !same2(v, k) && size(v) < 0);
      const split = factors(F);
      need(!!split, "첫째 식이 인수분해되지 않습니다.");
      return res(
        `$k=${tex(k)}$, 해 $${pt(tex(x), tex(y))}$`,
        split!.map((l) => eq("x", express(l, "x")[1])),
        [eq("k", k), ...others.map((v) => eq("k", v))],
        [eq("y", y), eq("x", x)],
      );
    },
  }),
];

