/**
 * HC10214 삼차방정식과 사차방정식(1) — 기본, 응용.
 *
 * 인수분해 공식과 인수정리(조립제법)로 좌변을 일차식과 이차식의 곱으로 고쳐 푼다. 치환, 계수가 대칭인 식,
 * 주어진 허근은 (2)로 미룬다. 세 근의 합과 곱을 계수에서 바로 읽는 관계(HC10217)는 쓰지 않는다.
 */
import { E, eq, minus, n, need, put, res, solve, rat } from "../../check";
import { spec, type HighSpec } from "../../spec";
import {
  ascending,
  byImag,
  bySearch,
  distinct,
  imags,
  prodOf,
  reals,
  rootsOf,
  rootsText,
  sideOf,
  size,
  sumOf,
  whole,
  write,
} from "./check";
import {
  PRE,
  deflate,
  evalT,
  fromRoots,
  lin,
  linear,
  mulc,
  orList,
  par,
  placed,
  poly,
  quadRoots,
  sgn,
  sumT,
  tm,
  valueAt,
  wrap,
} from "./kit";

/** 정수인 근을 1, -1, 2, -2, …의 차례로 대입하여 처음 찾은 것 */
export const firstRoot = (cs: readonly number[]) => {
  for (let k = 1; k <= 60; k++)
    for (const r of [k, -k]) if (valueAt(cs, r) === 0) return r;
  throw Error("정수인 근이 없습니다.");
};
/**
 * `$P(x)=…$라 하면 $P(2)=…=0$이므로 $x=2$는 근이다. 인수정리에 의하여 … $P(x)=(x-2)(…)$이다.`
 * named이면 식의 이름을 앞에서 이미 정한 것으로 보고 첫 마디를 뺀다.
 */
export function byTheorem(
  cs: readonly number[],
  r: number,
  name = "P",
  named = false,
) {
  const rest = deflate(cs, r);
  const head = named ? "" : `$${name}(x)=${poly(cs)}$라 하면 `;
  return {
    rest,
    text: `${head}$${evalT(cs, r, name)}$이므로 $x=${r}$는 근이다. 인수정리에 의하여 $${name}(x)$는 $${lin(r)}$를 인수로 가지고, 조립제법으로 $${name}(x)$를 $${lin(r)}$로 나누면 몫이 $${poly(rest)}$이므로 $${name}(x)=${lin(r)}${par(rest)}$이다.`,
  };
}
const orRoots = (list: readonly (number | string)[]) => orList(list);

export const basics: readonly HighSpec[] = [
  /* ── 기본 ── */
  spec({
    key: "gap-of-extreme-roots-by-grouping",
    format: "객관식",
    difficulty: "기본",
    title: "두 항씩 묶어 푼 삼차방정식의 가장 큰 근과 가장 작은 근의 차",
    ability: "calculation",
    plan: "앞의 두 항과 뒤의 두 항을 묶어 공통인수를 꺼내고, 남은 제곱의 차를 다시 인수분해한다.",
    why: "두 항씩 묶으면 공통인수가 바로 보이고 제곱의 차를 한 번 더 인수분해하면 된다.",
    concepts: [2],
    pre: [PRE.commonPart, PRE.factor, PRE.zeroProduct],
    prompt: `삼차방정식 $@=0$의 세 근 가운데 가장 큰 근과 가장 작은 근의 차는?`,
    args: [
      [-2, 3, 2],
      [5, 3, 2],
      [-1, 5, 3],
      [6, 1, 3],
      [-4, 1, 4],
    ] as [r: number, m: number, place: number][],
    make(r: number, m: number, place: number) {
      const cs = fromRoots([r, m, -m]);
      const list = [r, m, -m].sort((a, b) => a - b);
      const [lo, mid, hi] = list;
      const v = hi - lo;
      const gap = (rs: number[]) => Math.max(...rs) - Math.min(...rs);
      return {
        branch: Math.abs(r) < m ? "따로 묶은 근이 가운데" : "따로 묶은 근이 끝",
        slots: [poly(cs)],
        answer: `$${v}$`,
        wrong: placed(
          v,
          [
            [gap([r, m]), "$x^2=a^2$의 근을 양수 하나만 썼다."],
            [gap([-r, m, -m]), "묶어 낸 일차식의 근의 부호를 바꾸어 읽었다."],
            [hi - mid, "가장 큰 근과 가운데 근의 차를 구했다."],
            [mid - lo, "가운데 근과 가장 작은 근의 차를 구했다."],
            [gap([r, m * m, -m * m]), "$x^2=a^2$에서 $x=\\pm a^2$이라고 보았다."],
            [hi + Math.abs(lo) + Math.abs(mid), "세 근의 절댓값을 모두 더했다."],
            [0, "제곱의 차를 제곱의 합으로 잘못 보아 실근이 하나뿐이라고 했다."],
            [hi * lo, "차가 아니라 가장 큰 근과 가장 작은 근의 곱을 구했다."],
            [hi + lo, "차가 아니라 가장 큰 근과 가장 작은 근의 합을 구했다."],
          ],
          place,
        ),
        steps: [
          `앞의 두 항과 뒤의 두 항을 각각 묶으면 $x^2${lin(r)}${sgn(-m * m)}${lin(r)}=0$이므로 $${lin(r)}(x^2-${m * m})=0$이다.`,
          `$x^2-${m * m}=(x-${m})(x+${m})$이므로 $${linear([r, m, -m])}=0$이고, 세 근은 ${orRoots(list)}이다.`,
          `가장 큰 근은 $${hi}$, 가장 작은 근은 $${lo}$이므로 구하는 차는 $${hi}-${wrap(lo)}=${v}$이다.`,
        ],
      };
    },
    check([s]) {
      const roots = ascending(distinct(rootsOf(sideOf(s))));
      need(roots.length === 3 && reals(roots).length === 3);
      const [lo, , hi] = roots.map(whole);
      return res(hi - lo, roots.map(whole));
    },
  }),
  spec({
    key: "shifted-product-of-cube-imaginary-roots",
    format: "객관식",
    difficulty: "기본",
    title: "세제곱의 합과 차로 푼 삼차방정식의 두 허근으로 만든 곱",
    ability: "understanding",
    plan: "세제곱의 합이나 차의 인수분해로 허근이 나오는 이차식을 떼어 내고, 그 이차방정식의 두 근의 합과 곱을 쓴다.",
    why: "인수분해 공식을 한 번 쓰고 남은 이차방정식의 두 근의 합과 곱을 식에 넣으면 된다.",
    concepts: [2],
    pre: [PRE.cubeFormula, PRE.vieta, PRE.disc],
    prompt: `삼차방정식 $x^3@=0$의 두 허근을 $\\alpha$, $\\beta$라 할 때, $(\\alpha+1)(\\beta+1)$의 값은?`,
    args: [
      [-8, 1],
      [27, 4],
      [-125, 0],
      [125, 4],
      [-27, 0],
    ] as [c: number, place: number][],
    make(c: number, place: number) {
      const k = Math.round(Math.cbrt(-c));
      const [s, p] = [-k, k * k];
      const v = p + s + 1;
      const swap = p - s + 1;
      return {
        branch: c < 0 ? "세제곱의 차" : "세제곱의 합",
        slots: [sgn(c)],
        answer: `$${v}$`,
        wrong: placed(
          v,
          [
            [swap, "인수분해 공식에서 이차식의 일차항의 부호를 반대로 썼다."],
            [p + s, "전개한 식의 마지막 항 $1$을 빠뜨렸다."],
            [p + 1, "$\\alpha+\\beta$를 넣지 않고 $\\alpha\\beta+1$만 계산했다."],
            [s + 1, "두 근의 곱을 빠뜨리고 $\\alpha+\\beta+1$만 계산했다."],
            [(k + 1) * v, "실근까지 넣어 세 근에 $1$을 더한 수의 곱을 구했다."],
            [p - s - 1, "두 근의 합의 부호를 바꾸고 $1$을 뺐다."],
          ],
          place,
        ),
        steps: [
          `$x^3${sgn(c)}=${lin(k)}(x^2${sgn(k)}x+${k * k})$이므로 주어진 방정식의 근은 $x=${k}$와 $x^2${sgn(k)}x+${k * k}=0$의 두 근이다.`,
          `$x^2${sgn(k)}x+${k * k}=0$의 판별식을 $D$라 하면 $D=${k * k}-4\\times ${k * k}=${-3 * k * k}$로 음수이므로 이 두 근이 허근 $\\alpha$, $\\beta$이다.`,
          `이차방정식의 근과 계수의 관계에서 $\\alpha+\\beta=${s}$, $\\alpha\\beta=${p}$이다.`,
          `따라서 $(\\alpha+1)(\\beta+1)=\\alpha\\beta+(\\alpha+\\beta)+1=${p}+${wrap(s)}+1=${v}$이다.`,
        ],
      };
    },
    check([c]) {
      const f = minus(E(`x^3${c}`), n(0));
      const [a, b] = imags(rootsOf(f));
      const value = prodOf([sumOf([a, n(1)]), sumOf([b, n(1)])]);
      return res(value, [eq("\\alpha+\\beta", sumOf([a, b])), eq("\\alpha\\beta", prodOf([a, b]))]);
    },
  }),
  spec({
    key: "three-integer-roots-by-factor-theorem",
    format: "단답형",
    difficulty: "기본",
    title: "인수정리로 하나의 근을 찾아 푸는 삼차방정식",
    ability: "calculation",
    plan: "상수항의 약수를 차례로 대입하여 근 하나를 찾고, 조립제법으로 나눈 몫의 이차식을 인수분해한다.",
    why: "근 하나를 대입으로 찾은 뒤 조립제법과 이차식의 인수분해를 한 번씩 쓰면 된다.",
    concepts: [1],
    pre: [PRE.factorTheorem, PRE.synthetic, PRE.factor],
    prompt: `삼차방정식 $@=0$의 근을 모두 구하시오.`,
    args: [[[1, -2, 5]], [[-1, 3, 4]], [[2, -3, -4]], [[-2, 3, 5]], [[3, -1, -6]]] as [
      roots: number[],
    ][],
    make(roots: number[]) {
      const cs = fromRoots(roots);
      const r = firstRoot(cs);
      const { rest, text } = byTheorem(cs, r);
      const others = roots.filter((x) => x !== r).sort((a, b) => a - b);
      const all = [...roots].sort((a, b) => a - b);
      return {
        branch: r > 0 ? "처음 찾은 근이 양수" : "처음 찾은 근이 음수",
        slots: [poly(cs)],
        answer: orRoots(all),
        steps: [
          text,
          `$${poly(rest)}=${linear(others)}$이므로 $P(x)=${linear([r, ...others])}$이다.`,
          `따라서 구하는 근은 ${orRoots(all)}이다.`,
        ],
      };
    },
    check([s]) {
      const roots = ascending(distinct(rootsOf(sideOf(s))));
      need(roots.length === 3 && reals(roots).length === 3);
      return res(rootsText(roots), roots.map(whole));
    },
  }),
  spec({
    key: "sum-of-imaginary-roots-of-shifted-cube",
    format: "단답형",
    difficulty: "기본",
    title: "좌변이 완전세제곱식인 삼차방정식의 두 허근의 합",
    ability: "understanding",
    plan: "좌변을 일차식의 세제곱으로 고치고, 세제곱의 차를 인수분해하여 허근이 나오는 이차식을 찾는다.",
    why: "좌변이 완전세제곱식임을 알아보고 세제곱의 차의 공식을 한 번 쓰면 된다.",
    concepts: [2],
    pre: [PRE.cubeOfSum, PRE.cubeFormula, PRE.vieta],
    prompt: `삼차방정식 $@=@$의 두 허근의 합을 구하시오.`,
    args: [
      [2, 3],
      [-1, 4],
      [3, -2],
      [-3, 1],
      [-2, 5],
    ] as [a: number, b: number][],
    make(a: number, b: number) {
      const left = [1, 3 * a, 3 * a * a, a ** 3];
      const u = `(x${sgn(a)})`;
      const quad = [1, 2 * a + b, a * a + a * b + b * b];
      const v = -(2 * a + b);
      const B = Math.abs(b);
      return {
        branch: b > 0 ? "우변이 양수" : "우변이 음수",
        slots: [poly(left), b ** 3],
        answer: `$${v}$`,
        steps: [
          `좌변은 $${u}^3$이므로 주어진 방정식은 $${u}^3${b > 0 ? "-" : "+"}${B}^3=0$이다.`,
          `세제곱의 ${b > 0 ? "차" : "합"}의 인수분해에서 $\\{${u}${b > 0 ? "-" : "+"}${B}\\}\\{${u}^2${b > 0 ? "+" : "-"}${B === 1 ? "" : B}${u}+${b * b}\\}=0$이고, 정리하면 $${lin(b - a)}(${poly(quad)})=0$이다. 실근은 $x=${b - a}$이다.`,
          `$${poly(quad)}=0$의 판별식을 $D$라 하면 $D=${wrap(quad[1])}^2-4\\times ${quad[2]}=${quad[1] ** 2 - 4 * quad[2]}$로 음수이므로, 두 허근은 이 이차방정식의 근이다.`,
          `이차방정식의 근과 계수의 관계에서 두 허근의 합은 $${v}$이다.`,
        ],
      };
    },
    check([s, t]) {
      const roots = rootsOf(sideOf(`${s}=${t}`));
      const z = imags(roots);
      need(z.length === 2);
      return res(sumOf(z), reals(roots));
    },
  }),
  spec({
    key: "all-roots-of-quartic-by-two-factors",
    format: "서술형",
    difficulty: "기본",
    title: "인수정리를 두 번 써서 푸는 사차방정식의 모든 근",
    ability: "calculation",
    plan: "인수정리와 조립제법으로 일차인수를 두 번 떼어 내고 남은 이차방정식을 근의 공식으로 푼다.",
    why: "근 하나를 찾아 나누는 과정을 두 번 되풀이하고 남은 이차방정식을 풀면 된다.",
    concepts: [1],
    pre: [PRE.factorTheorem, PRE.synthetic, PRE.formula],
    prompt: `사차방정식 $@=0$의 근을 모두 구하고, 그 과정을 서술하시오.`,
    args: [
      [1, -2, -2, 5],
      [-1, 3, 2, 2],
      [2, -3, 0, 4],
      [1, 4, 4, 13],
      [-2, -1, -4, 8],
    ] as [p: number, q: number, b: number, c: number][],
    make(p: number, q: number, b: number, c: number) {
      const cs = mulc(fromRoots([p, q]), [1, b, c]);
      const r = firstRoot(cs);
      const one = byTheorem(cs, r);
      const s = firstRoot(one.rest);
      const rest = deflate(one.rest, s);
      const z = quadRoots(1, b, c);
      const all = [...[r, s].sort((x, y) => x - y), ...z.list];
      return {
        branch: b ? "허근의 실수부분이 0이 아님" : "허근이 순허수",
        slots: [poly(cs)],
        answer: orRoots(all),
        steps: [
          [
            one.text,
            `$P(${r})=0$은 보였으나 조립제법의 몫을 바르게 구하지 못했다.`,
            `$x=${s}$를 먼저 찾아 $${lin(s)}$로 나누어도 된다.`,
            `$P(${r})=0$에서 $${lin(-r)}$를 인수로 보았다.`,
          ],
          [
            `$Q(x)=${poly(one.rest)}$라 하면 $${evalT(one.rest, s, "Q")}$이므로 $x=${s}$도 근이고, 조립제법으로 나누면 $Q(x)=${lin(s)}${par(rest)}$이다. 따라서 $P(x)=${linear([r, s])}${par(rest)}$이다.`,
            `두 번째 근을 찾았으나 몫의 이차식을 바르게 구하지 못했다.`,
            `$P(x)$를 $${linear([r, s])}$로 직접 나누어도 된다.`,
            `처음 식 $P(x)$에 다시 대입하여 이미 찾은 근만 되풀이했다.`,
          ],
          [
            `$${poly(rest)}=0$에서 판별식을 $D$라 하면 $D=${z.D}$로 음수이므로 두 허근 ${orRoots(z.list)}를 가진다.`,
            `이차방정식을 풀었으나 두 허근 가운데 하나만 바르게 구했다.`,
            `${b ? "완전제곱식으로 고쳐" : "$x^2$에 대하여"} 풀어도 된다.`,
            `판별식이 음수라서 근이 없다고 하여 허근을 빠뜨렸다.`,
          ],
          `실근은 $x=${Math.min(r, s)}$, $x=${Math.max(r, s)}$의 둘이고, 나머지 둘은 서로 켤레인 허근이다.`,
          `따라서 주어진 사차방정식의 근은 ${orRoots(all)}이다.`,
        ],
      };
    },
    check([s]) {
      const roots = rootsOf(sideOf(s));
      const re = ascending(reals(roots)).map(whole);
      const im = byImag(imags(roots));
      need(re.length === 2 && im.length === 2 && re[0] !== re[1]);
      const [r, t] = bySearch(re);
      return res(rootsText([...re.map((v) => n(v)), ...im]), [eq("x", r)], [eq("x", t)], im);
    },
  }),
  spec({
    key: "real-and-pure-imaginary-roots-by-grouping",
    format: "서술형",
    difficulty: "기본",
    title: "두 항씩 묶어 푼 삼차방정식의 실근과 순허수인 근",
    ability: "understanding",
    plan: "두 항씩 묶어 공통인 일차식을 꺼내고, 남은 $x^2$에 대한 식에서 음수의 제곱근으로 허근을 구한다.",
    why: "공통인수를 꺼낸 뒤 제곱이 음수가 되는 식을 허수단위로 푸는 한 단계만 더하면 된다.",
    concepts: [2],
    pre: [PRE.commonPart, PRE.realImag, PRE.zeroProduct],
    prompt: `삼차방정식 $@=0$의 실근과 허근을 각각 모두 구하고, 그 과정을 서술하시오.`,
    args: [
      [2, 9],
      [-3, 4],
      [1, 5],
      [-4, 3],
      [5, 2],
    ] as [a: number, b: number][],
    make(a: number, b: number) {
      const cs = mulc([1, -a], [1, 0, b]);
      const r = Math.round(Math.sqrt(b));
      const root = r * r === b ? `${r === 1 ? "" : r}i` : `\\sqrt{${b}}i`;
      const answer = `실근은 $x=${a}$, 허근은 $x=${root}$ 또는 $x=-${root}$`;
      return {
        branch: r * r === b ? "허근의 크기가 정수" : "허근의 크기가 무리수",
        slots: [poly(cs)],
        answer,
        steps: [
          [
            `앞의 두 항과 뒤의 두 항을 각각 묶으면 $x^2${lin(a)}+${b}${lin(a)}=0$이므로 $${lin(a)}(x^2+${b})=0$이다.`,
            `두 항씩 묶었으나 공통인수를 꺼낸 식을 바르게 쓰지 못했다.`,
            `$x=${a}$를 대입하여 $0$이 됨을 보이고 조립제법으로 나누어도 된다.`,
            `앞의 두 항에서 $x^2$을 꺼낸 뒤 남은 일차식의 부호를 잘못 써서 $${lin(-a)}$로 묶었다.`,
          ],
          `$x${sgn(-a)}=0$에서 실근은 $x=${a}$이다.`,
          [
            `$x^2+${b}=0$에서 $x^2=-${b}$이므로 $x=\\pm\\sqrt{-${b}}$, 곧 $x=${root}$ 또는 $x=-${root}$이다. 이 두 근은 실수가 아니므로 허근이다.`,
            `$x^2=-${b}$까지 바르게 정리했으나 허근 가운데 하나만 구했다.`,
            `판별식이 음수임을 보이고 근의 공식으로 구해도 된다.`,
            `$x^2=-${b}$를 만족하는 수가 없다고 하여 허근을 빠뜨렸다.`,
          ],
          `실수의 제곱은 $0$ 이상이므로 $x^2=-${b}$를 만족하는 실수는 없고, 실근은 $x=${a}$ 하나뿐이다.`,
          `따라서 ${answer}이다.`,
        ],
      };
    },
    check([s]) {
      const roots = rootsOf(sideOf(s));
      const [re] = reals(roots);
      const im = byImag(imags(roots));
      need(reals(roots).length === 1 && im.length === 2);
      return res(
        `실근은 $x=${write(re)}$, 허근은 $x=${write(im[0])}$ 또는 $x=${write(im[1])}$`,
        [sideOf(s)],
        im,
      );
    },
  }),
  /* ── 응용 ── */
  spec({
    key: "constant-from-root-then-product-of-others",
    format: "객관식",
    difficulty: "응용",
    title: "한 근으로 상수를 정한 뒤 구하는 나머지 두 근의 곱",
    ability: "problem_solving",
    plan: "주어진 근을 대입하여 상수를 구하고, 그 근으로 조립제법을 써서 나머지 두 근이 나오는 이차식을 얻는다.",
    why: "근을 대입하여 상수를 정하는 일과 조립제법으로 나머지 이차식을 얻는 일을 차례로 한다.",
    concepts: [1, 3],
    pre: [PRE.factorTheorem, PRE.synthetic, PRE.vieta],
    prompt: `삼차방정식 $x^3+kx^2@x@=0$의 한 근이 $@$일 때, 나머지 두 근의 곱은? (단, $k$는 상수이다.)`,
    args: [
      [2, 1, 3, 3],
      [-2, -3, 4, 4],
      [3, 2, -4, 0],
      [-2, 4, 5, 2],
      [1, -5, 7, 3],
    ] as [r: number, s: number, t: number, place: number][],
    make(r: number, s: number, t: number, place: number) {
      const cs = mulc([1, -r], [1, s, t]);
      const [, k, m, c] = cs;
      const known = r ** 3 + m * r + c;
      return {
        branch: s * s - 4 * t < 0 ? "나머지 두 근이 허근" : "나머지 두 근이 실근",
        slots: [sgn(m), sgn(c), r],
        answer: `$${t}$`,
        wrong: placed(
          t,
          [
            [r * t, "주어진 근까지 넣어 세 근의 곱을 구했다."],
            [-s, "나머지 두 근의 합을 구했다."],
            [c, "상수항을 그대로 두 근의 곱으로 보았다."],
            [-c, "상수항의 부호만 바꾼 값을 두 근의 곱으로 보았다."],
            [-t, "나머지 두 근의 곱을 구할 때 상수항의 부호를 바꾸었다."],
            [k, "상수 $k$의 값을 답으로 골랐다."],
            [s, "나머지 두 근의 합을 구하면서 부호도 바꾸지 않았다."],
            [m, "일차항의 계수를 나머지 두 근의 곱으로 보았다."],
          ],
          place,
        ),
        steps: [
          `$x=${r}$를 대입하면 $${wrap(r)}^3+k\\times ${wrap(r)}^2${m === 1 ? "+" : m === -1 ? "-" : sgn(m) + "\\times "}${wrap(r)}${sgn(c)}=0$에서 $${r * r}k${sgn(known)}=0$이므로 $k=${k}$이다.`,
          `$P(x)=${poly(cs)}$라 하면 $P(${r})=0$이므로 조립제법으로 $${lin(r)}$로 나누어 $P(x)=${lin(r)}(${poly([1, s, t])})$이다.`,
          `나머지 두 근은 $${poly([1, s, t])}=0$의 두 근이므로, 이차방정식의 근과 계수의 관계에서 그 곱은 $${t}$이다.`,
        ],
      };
    },
    check([m, c, r]) {
      const f = E(`x^3+kx^2${m}x${c}`);
      const [k] = solve([put(f, "x", Number(r))], ["k"]);
      const g = put(f, "k", rat(k));
      const roots = rootsOf(g);
      const at = roots.findIndex((z) => !minus(z, n(Number(r))).size);
      need(at >= 0);
      return res(prodOf(roots.filter((_, i) => i !== at)), [eq("k", k)]);
    },
  }),
  spec({
    key: "non-integer-root-by-candidates",
    format: "객관식",
    difficulty: "응용",
    title: "최고차항의 계수가 1이 아닌 삼차방정식의 정수가 아닌 근",
    ability: "calculation",
    plan: "정수인 근을 먼저 찾아 조립제법으로 나누고, 최고차항의 계수가 1이 아닌 이차식을 인수분해한다.",
    why: "정수인 근 하나를 찾은 뒤 계수가 1이 아닌 이차식의 인수분해에서 분수인 근을 읽어야 한다.",
    concepts: [1],
    pre: [PRE.factorTheorem, PRE.synthetic, PRE.factor],
    prompt: `삼차방정식 $@=0$의 근 가운데 정수가 아닌 것은?`,
    args: [
      [2, 5, 2, -3, 2],
      [3, -2, 1, 4, 0],
      [2, 3, -1, 2, 2],
      [2, -5, 1, 3, 0],
      [3, 2, -2, 1, 1],
    ] as [d: number, p: number, u: number, v: number, place: number][],
    make(d: number, p: number, u: number, v: number, place: number) {
      const cs = mulc([d, -p], fromRoots([u, v]));
      const r = firstRoot(cs);
      const rest = deflate(cs, r);
      const w = r === u ? v : u;
      const value = p / d;
      const frac = (a: number, b: number) =>
        a * b < 0 ? `-\\dfrac{${Math.abs(a)}}{${Math.abs(b)}}` : `\\dfrac{${Math.abs(a)}}{${Math.abs(b)}}`;
      return {
        branch: p > 0 ? "정수가 아닌 근이 양수" : "정수가 아닌 근이 음수",
        slots: [poly(cs)],
        answer: `$${frac(p, d)}$`,
        wrong: placed(
          value,
          [
            [d / p, "일차식 $" + `${d}x${sgn(-p)}` + "$에서 근을 분모와 분자를 바꾸어 읽었다."],
            [-value, "정수가 아닌 근의 부호를 바꾸어 읽었다."],
            [Math.sign(p) / d, "분모는 바르게 두었으나 분자의 절댓값을 $1$로 두었다."],
            [r, "먼저 찾은 정수인 근을 골랐다."],
            [-d / p, "분모와 분자를 바꾸고 부호도 바꾸었다."],
            [w, "이차식을 인수분해하여 나온 정수인 근을 골랐다."],
            [p, "일차식 $" + `${d}x${sgn(-p)}` + "$의 근을 구할 때 $x$의 계수로 나누는 것을 빠뜨렸다."],
            [-Math.sign(p) / d, "분자의 절댓값을 $1$로 두고 부호도 바꾸었다."],
          ],
          place,
        ),
        steps: [
          byTheorem(cs, r).text,
          `$${poly(rest)}=${linear([w])}(${d}x${sgn(-p)})$이므로 $P(x)=${linear([r, w])}(${d}x${sgn(-p)})$이다.`,
          `따라서 세 근은 ${orRoots([...[r, w].sort((a, b) => a - b), frac(p, d)])}이고, 정수가 아닌 근은 $${frac(p, d)}$이다.`,
        ],
      };
    },
    check([s]) {
      const roots = distinct(rootsOf(sideOf(s)));
      need(roots.length === 3 && reals(roots).length === 3);
      const odd = roots.filter((z) => {
        try {
          whole(z);
          return false;
        } catch {
          return true;
        }
      });
      need(odd.length === 1);
      return res(odd[0], roots.filter((z) => z !== odd[0]).map(whole));
    },
  }),
  spec({
    key: "two-roots-of-quartic-then-product-of-others",
    format: "단답형",
    difficulty: "응용",
    title: "두 근이 주어진 사차방정식의 나머지 두 근의 곱",
    ability: "problem_solving",
    plan: "두 근을 대입한 연립방정식으로 두 상수를 구하고, 두 근으로 차례로 조립제법을 써서 나머지 이차식을 얻는다.",
    why: "두 상수에 대한 연립일차방정식을 풀고 조립제법을 두 번 써야 한다.",
    concepts: [1, 3],
    pre: [PRE.factorTheorem, PRE.synthetic, PRE.vieta],
    prompt: `사차방정식 $x^4+ax^3+bx^2@x@=0$의 두 근이 $@$, $@$일 때, 나머지 두 근의 곱을 구하시오. (단, $a$, $b$는 상수이다.)`,
    args: [
      [1, -2, 2, 5],
      [-1, 3, -1, -6],
      [2, -1, 0, 3],
      [1, 3, -4, 7],
      [-2, -3, 1, -1],
    ] as [p: number, q: number, S: number, T: number][],
    make(p: number, q: number, S: number, T: number) {
      const cs = mulc(fromRoots([p, q]), [1, S, T]);
      const [, a, b, c, d] = cs;
      const row = (x: number) => {
        const known = x ** 4 + c * x + d;
        return `$${tm(x ** 3, "a", true)}${tm(x * x, "b")}${sgn(known)}=0$`;
      };
      const mid = deflate(cs, p);
      return {
        branch: S * S - 4 * T < 0 ? "나머지 두 근이 허근" : "나머지 두 근이 실근",
        slots: [sgn(c), sgn(d), p, q],
        answer: `$${T}$`,
        steps: [
          `$x=${p}$를 대입하면 ${row(p)}, $x=${q}$를 대입하면 ${row(q)}이다.`,
          `두 식을 연립하여 풀면 $a=${a}$, $b=${b}$이다.`,
          `$P(x)=${poly(cs)}$를 $${lin(p)}$로 조립제법으로 나눈 몫은 $${poly(mid)}$이고, 이 식을 다시 $${lin(q)}$로 나눈 몫은 $${poly([1, S, T])}$이다.`,
          `나머지 두 근은 $${poly([1, S, T])}=0$의 두 근이므로, 이차방정식의 근과 계수의 관계에서 그 곱은 $${T}$이다.`,
        ],
      };
    },
    check([c, d, p, q]) {
      const f = E(`x^4+ax^3+bx^2${c}x${d}`);
      const [a, b] = solve(
        [put(f, "x", Number(p)), put(f, "x", Number(q))],
        ["a", "b"],
      );
      const g = put(put(f, "a", rat(a)), "b", rat(b));
      const roots = [...rootsOf(g)];
      for (const r of [p, q]) {
        const at = roots.findIndex((z) => !minus(z, n(Number(r))).size);
        need(at >= 0);
        roots.splice(at, 1);
      }
      return res(prodOf(roots), [eq("a", a), eq("b", b)]);
    },
  }),
  spec({
    key: "box-length-from-volume",
    format: "단답형",
    difficulty: "응용",
    title: "높이에 대한 길이의 관계와 부피로 정하는 상자의 가로의 길이",
    ability: "problem_solving",
    plan: "높이를 미지수로 놓아 부피에 대한 삼차방정식을 세우고, 인수정리로 근을 찾은 뒤 길이가 될 수 없는 근을 버린다.",
    why: "부피의 식을 세워 정리하고, 인수정리로 푼 뒤 길이의 조건으로 근을 가려야 한다.",
    concepts: [1, 5],
    pre: [PRE.volume, PRE.factorTheorem, PRE.disc],
    prompt: `직육면체 모양의 상자의 가로의 길이는 높이보다 $@\\,\\mathrm{cm}$ 길고, 세로의 길이는 높이보다 $@\\,\\mathrm{cm}$ 짧다. 이 상자의 부피가 $@\\,\\mathrm{cm}^3$일 때, 가로의 길이는 몇 $\\mathrm{cm}$인지 구하시오.`,
    args: [
      [2, 1, 4],
      [3, 2, 5],
      [1, 2, 6],
      [4, 1, 6],
      [7, 1, 2],
    ] as [a: number, b: number, h: number][],
    make(a: number, b: number, h: number) {
      const V = h * (h + a) * (h - b);
      const cs = [1, a - b, -a * b, -V];
      const rest = deflate(cs, h);
      const z = quadRoots(1, rest[1], rest[2]);
      return {
        branch: z.kind === "imaginary" ? "나머지 근이 허근" : "나머지 근이 음수",
        slots: [a, b, V],
        answer: `$${h + a}$`,
        steps: [
          `길이를 모두 센티미터 단위로 나타내어 높이를 $x$라 하면 가로는 $x+${a}$, 세로는 $x-${b}$이고, 세로가 양수이므로 $x>${b}$이다.`,
          `부피에서 $x(x+${a})(x-${b})=${V}$이고, 전개하여 정리하면 $${poly(cs)}=0$이다.`,
          byTheorem(cs, h).text,
          z.kind === "imaginary"
            ? `$${poly(rest)}=0$의 판별식을 $D$라 하면 $D=${rest[1]}^2-4\\times ${rest[2]}=${z.D}$로 음수이므로 이 방정식은 실근이 없다.`
            : `$${poly(rest)}=0$은 실근을 가지지만, $x>0$이면 $${poly(rest)}>0$이므로 양수인 근이 없어 높이가 될 수 없다.`,
          `따라서 높이는 $${h}\\,\\mathrm{cm}$이고, 가로의 길이는 $${h}+${a}=${h + a}$이므로 $${h + a}\\,\\mathrm{cm}$이다.`,
        ],
      };
    },
    check([a, b, V]) {
      const [A, B] = [Number(a), Number(b)];
      const f = minus(
        prodOf([E("x"), E(`x+${A}`), E(`x-${B}`)]),
        n(Number(V)),
      );
      const ok = reals(rootsOf(f)).filter((z) => size(z) > B);
      need(ok.length === 1);
      const h = whole(ok[0]);
      return res(h + A, [h]);
    },
  }),
  spec({
    key: "keep-common-factor-instead-of-dividing",
    format: "서술형",
    difficulty: "응용",
    title: "양변에 같은 일차식이 있는 방정식의 서로 다른 실근의 합",
    ability: "reasoning",
    plan: "양변을 공통인 일차식으로 나누지 않고 우변을 옮겨 공통인수로 묶은 뒤, 겹치는 근과 허근을 가려 센다.",
    why: "공통인 일차식이 $0$일 수 있어 양변을 나눌 수 없음을 알고 묶어야 하며, 남은 이차방정식의 근이 앞의 근과 겹치는지 허근인지를 가려야 한다.",
    concepts: [2, 4],
    pre: [PRE.commonPart, PRE.factor, PRE.disc],
    prompt: `방정식 $@=@$의 서로 다른 실근의 합을 구하고, 그 과정을 서술하시오.`,
    args: [
      [1, -2, 3, 6],
      [2, -1, 4, -6],
      [-1, 2, 5, -2],
      [3, 1, -4, 14],
      [-2, 1, 3, -2],
    ] as [a: number, b: number, c: number, k: number][],
    make(a: number, b: number, c: number, k: number) {
      const quad = [1, -(b + c), b * c - k];
      const z = quadRoots(1, quad[1], quad[2]);
      const nums = z.rational ? z.list.map(Number) : [];
      const overlap = nums.includes(a);
      const realList =
        z.kind === "imaginary"
          ? [a]
          : [...new Set([a, ...nums])].sort((p, q) => p - q);
      const v = realList.reduce((s, x) => s + x, 0);
      const kText = k === 1 ? "" : k === -1 ? "-" : `${k}`;
      return {
        branch:
          z.kind === "imaginary"
            ? "남은 근이 허근"
            : overlap
              ? "남은 근이 앞의 근과 겹침"
              : "남은 근이 모두 새 실근",
        slots: [linear([a, b, c]), `${kText}${lin(a)}`],
        answer: `$${v}$`,
        steps: [
          `좌변과 우변에 모두 일차식 $${lin(a)}$가 곱해져 있다.`,
          [
            `$${lin(a)}=0$일 수 있으므로 양변을 $${lin(a)}$로 나누지 않는다. 우변을 좌변으로 옮기면 $${linear([a, b, c])}${sgn(-k)}${lin(a)}=0$이고, 공통인수 $${lin(a)}$로 묶으면 $${lin(a)}\\{${linear([b, c])}${sgn(-k)}\\}=0$이다. 따라서 $x=${a}$는 근이다.`,
            `우변을 옮겨 정리했으나 공통인수로 묶지 못했다.`,
            `좌변을 모두 전개하여 삼차방정식으로 정리한 뒤 $x=${a}$를 대입하여 인수정리를 써도 된다.`,
            overlap
              ? `우변을 좌변으로 옮길 때 부호를 바꾸지 않아 괄호 안을 $${linear([b, c])}${sgn(k)}$로 썼다.`
              : `양변을 $${lin(a)}$로 나누어 $x=${a}$를 빠뜨렸다.`,
          ],
          [
            z.kind === "imaginary"
              ? `$${linear([b, c])}${sgn(-k)}=${poly(quad)}$이고, $${poly(quad)}=0$의 판별식을 $D$라 하면 $D=${z.D}$로 음수이므로 근은 ${orRoots(quadRoots(1, quad[1], quad[2]).list)}로 허근이다.`
              : `$${linear([b, c])}${sgn(-k)}=${poly(quad)}=${linear(nums)}$이므로 $${poly(quad)}=0$의 근은 ${orRoots(nums)}이다.`,
            `이차식을 바르게 정리했으나 그 근 가운데 하나만 구했다.`,
            `근의 공식으로 이차방정식을 풀어도 된다.`,
            z.kind === "imaginary"
              ? `판별식을 계산할 때 상수항의 부호를 잘못 써서 실근이 있다고 보았다.`
              : `이차식을 인수분해한 뒤 두 근의 부호를 바꾸어 읽었다.`,
          ],
          [
            z.kind === "imaginary"
              ? `허근은 실근이 아니므로 서로 다른 실근은 $x=${a}$뿐이고, 그 합은 $${v}$이다.`
              : overlap
                ? `$x=${a}$가 두 번 나오므로 한 번만 세면 서로 다른 실근은 ${orRoots(realList)}이고, 그 합은 $${sumT(realList)}$이다.`
                : `세 근이 모두 다른 실수이므로 서로 다른 실근은 ${orRoots(realList)}이고, 그 합은 $${sumT(realList)}$이다.`,
            z.kind === "imaginary"
              ? `실근 $x=${a}$를 찾았으나 허근을 실근으로 보아 함께 더했다.`
              : overlap
                ? `실근을 모두 찾았으나 같은 근을 한 번만 세지 않았다.`
                : `실근을 모두 찾았으나 그 가운데 일부만 더했다.`,
            z.kind === "imaginary"
              ? `남은 이차방정식의 판별식이 음수임을 보여 실근이 $x=${a}$뿐임을 밝혀도 된다.`
              : overlap
                ? `근을 수직선 위에 나타내어 겹치는 것을 가려도 된다.`
                : `세 근을 수직선 위에 나타내어 서로 다른지 확인해도 된다.`,
            z.kind === "imaginary"
              ? `허근의 합까지 더했다.`
              : overlap
                ? `겹치는 근 $x=${a}$를 두 번 더했다.`
                : `$x=${a}$를 빠뜨리고 이차방정식의 두 근만 더했다.`,
          ],
          `따라서 구하는 서로 다른 실근의 합은 $${v}$이다.`,
        ],
      };
    },
    check([left, right]) {
      const g = sideOf(right);
      const [a] = rootsOf(g);
      const roots = rootsOf(minus(sideOf(left), g));
      const at = roots.findIndex((z) => !minus(z, a).size);
      need(at >= 0);
      const rest = roots.filter((_, i) => i !== at);
      const real = distinct(reals(roots));
      return res(sumOf(real), [eq("x", whole(a))], rest, [sumOf(real)]);
    },
  }),
  spec({
    key: "consecutive-naturals-product-and-sum",
    format: "서술형",
    difficulty: "응용",
    title: "곱과 합의 관계가 주어진 연속하는 세 자연수",
    ability: "problem_solving",
    plan: "가운데 수를 미지수로 놓아 삼차방정식을 세우고, 인수정리로 근을 찾은 뒤 자연수가 아닌 근을 버린다.",
    why: "식을 세워 정리하는 일, 인수정리로 근을 찾는 일, 나머지 근이 조건에 맞지 않음을 보이는 일을 차례로 한다.",
    concepts: [1, 5],
    pre: [PRE.consecutive, PRE.factorTheorem, PRE.disc],
    prompt: `연속하는 세 자연수가 있다. 세 수의 곱은 세 수의 합의 $@$배보다 $@$만큼 크다. 세 자연수 가운데 가장 큰 수를 구하고, 그 과정을 서술하시오.`,
    args: [
      [4, 4],
      [5, 3],
      [6, 5],
      [7, 12],
      [3, 2],
    ] as [x: number, k: number][],
    make(x: number, k: number) {
      const m = x ** 3 - (3 * k + 1) * x;
      const cs = [1, 0, -(3 * k + 1), -m];
      const rest = deflate(cs, x);
      const z = quadRoots(1, rest[1], rest[2]);
      const kText = k === 1 ? "" : `${k}`;
      return {
        branch: z.kind === "imaginary" ? "나머지 근이 허근" : "나머지 근이 음수",
        slots: [k, m],
        answer: `$${x + 1}$`,
        steps: [
          [
            `가운데 수를 $x$라 하면 세 수는 $x-1$, $x$, $x+1$이고 가장 작은 수가 자연수이므로 $x\\ge 2$이다. 세 수의 합은 $3x$이므로 $(x-1)x(x+1)=${kText}\\times 3x+${m}$이고, 정리하면 $${poly(cs)}=0$이다.`,
            `세 수를 문자로 나타냈으나 곱과 합의 관계식을 바르게 세우지 못했다.`,
            `가장 작은 수를 $x$로 놓고 $x(x+1)(x+2)=${kText}\\times (3x+3)+${m}$을 풀어도 된다.`,
            `세 수의 합을 $x$의 $3$배가 아닌 것으로 잘못 나타냈다.`,
          ].map((t) => t.replace(/=\\times /, "=")) as unknown as readonly [string, string, string, string],
          [
            `$P(x)=${poly(cs)}$라 하면 $${evalT(cs, x)}$이므로 인수정리에 의하여 $x=${x}$는 근이다. 조립제법으로 나누면 $P(x)=${lin(x)}(${poly(rest)})$이다.`,
            `근 $x=${x}$를 찾았으나 조립제법의 몫을 바르게 구하지 못했다.`,
            `상수항의 양의 약수 가운데 $2$ 이상인 수를 차례로 대입하여 찾아도 된다.`,
            `조립제법에서 몫의 계수를 잘못 구해 나머지 이차식을 틀리게 썼다.`,
          ],
          [
            z.kind === "imaginary"
              ? `$${poly(rest)}=0$의 판별식을 $D$라 하면 $D=${z.D}$로 음수이므로 이 방정식의 근 ${orRoots(z.list)}는 허근이라 자연수가 될 수 없다.`
              : `$${poly(rest)}=${linear(z.list.map(Number))}$이므로 이 방정식의 근 ${orRoots(z.list)}는 음수라 $x\\ge 2$에 맞지 않는다.`,
            `$x=${x}$를 택했으나 나머지 근을 버리는 까닭을 밝히지 않았다.`,
            z.kind === "imaginary"
              ? `$x>0$일 때 $${poly(rest)}>0$임을 보여 양수인 근이 없음을 밝혀도 된다.`
              : `나머지 근의 범위를 살펴 $2$ 이상의 자연수가 아님을 보여도 된다.`,
            z.kind === "imaginary"
              ? `나머지 이차방정식이 실근을 가지는지 확인하지 않았다.`
              : `나머지 이차방정식의 근을 확인하지 않고 그 가운데 하나를 가운데 수로 보았다.`,
          ],
          `확인하면 세 수의 곱은 $${x - 1}\\times ${x}\\times ${x + 1}=${(x - 1) * x * (x + 1)}$이고, 세 수의 합의 $${k}$배보다 $${m}$만큼 큰 수는 $${k}\\times ${3 * x}+${m}=${(x - 1) * x * (x + 1)}$이다.`,
          `따라서 가운데 수는 $${x}$이고 세 수는 $${x - 1}$, $${x}$, $${x + 1}$이므로 가장 큰 수는 $${x + 1}$이다.`,
        ],
      };
    },
    check([k, m]) {
      const f = minus(
        prodOf([E("x-1"), E("x"), E("x+1")]),
        sumOf([prodOf([n(Number(k)), E("3x")]), n(Number(m))]),
      );
      const roots = rootsOf(f);
      const good = reals(roots).filter((z) => {
        try {
          return whole(z) >= 2;
        } catch {
          return false;
        }
      });
      need(good.length === 1);
      const x = whole(good[0]);
      const at = roots.findIndex((z) => !minus(z, good[0]).size);
      return res(x + 1, [f], [eq("x", x)], roots.filter((_, i) => i !== at));
    },
  }),
];

