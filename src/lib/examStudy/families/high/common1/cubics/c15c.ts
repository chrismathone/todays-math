/**
 * HC10215 삼차방정식과 사차방정식(2) — 심화중. 판단이 둘 이상 드는 유형이다.
 *
 * x²을 한 문자로 놓은 사차방정식의 근이 모두 허근이 되는 조건, 계수의 합이 주어진 삼차방정식,
 * 이차방정식과 허근을 함께 가지는 삼차방정식, 서로 다른 실근이 셋인 조건, 계수가 대칭인 사차방정식이
 * 서로 다른 네 실근을 가지는 조건, 제곱의 차로 푼 사차방정식의 양수인 근을 다룬다.
 */
import { E, eq, n, need, plus, put, quadPairs, rat, res, solve, times, val, coef } from "../../check";
import { spec, type HighSpec } from "../../spec";
import {
  approx,
  coefsOf,
  distinct,
  distinctReals,
  imags,
  mul,
  numericRoots,
  reals,
  reduce,
  rootsOf,
  same,
  sideOf,
  sumOf,
} from "./check";
import { conjText, pairText, parts } from "./c15a";
import {
  PRE,
  cT,
  deflate,
  discT,
  evalT,
  lin,
  linear,
  mulc,
  placed,
  poly,
  quadRoots,
  sgn,
  sqrtT,
  tm,
  conjIdle,
} from "./kit";

/** 계수(높은 차수부터)에 v를 넣은 값 */
const at = (cs: readonly number[], v: number) => cs.reduce((s, c) => s * v + c, 0);
/** 일차항의 계수가 큰 인수를 먼저 둔다. */
const byLinear = (pair: readonly [ReturnType<typeof E>, ReturnType<typeof E>]) =>
  [...pair].sort((u, w) => {
    const [a, b] = [val(coef(u, "x", 1)), val(coef(w, "x", 1))];
    return Number(b.n) * Number(a.d) - Number(a.n) * Number(b.d);
  });

export const middle: readonly HighSpec[] = [
  spec({
    key: "integer-count-for-all-imaginary-roots-of-biquadratic",
    format: "객관식",
    difficulty: "심화중",
    title: "x²을 한 문자로 놓은 사차방정식의 근이 모두 허근이 되는 정수의 개수",
    ability: "reasoning",
    plan: "$x^2=t$로 놓으면 $x$가 실수인 것은 $t$가 $0$ 이상의 실수일 때뿐이므로, $t$에 대한 이차방정식이 허근을 가지는 경우와 두 실근이 모두 음수인 경우로 나누어 센다.",
    why: "근이 모두 허근인 조건을 $t$의 조건으로 옮겨야 하고, $t$가 허근인 경우와 음수인 실근인 경우를 빠짐없이 나누어 판별식과 근과 계수의 관계로 따져야 한다.",
    concepts: [1, 2],
    pre: [PRE.evenQuartic, PRE.disc, PRE.vieta],
    prompt: `사차방정식 $x^4-2kx^2+k+@=0$의 근이 모두 허근이 되도록 하는 정수 $k$의 개수는?`,
    args: [[1, 2], [2, 2], [3, 3], [4, 1], [5, 1]] as [m: number, place: number][],
    make(m: number, place: number) {
      const c = m * (m + 1);
      const n1 = 2 * m;
      const n2 = m * m;
      const v = n1 + n2;
      return {
        branch: m % 2 ? "허근 범위의 왼쪽 끝이 홀수" : "허근 범위의 왼쪽 끝이 짝수",
        slots: [c],
        answer: `$${v}$`,
        wrong: placed(
          v,
          [
            [n1, "$t$가 허근인 경우만 세었다."],
            [n2, "$t$가 음수인 두 실근인 경우만 세었다."],
            [v - 1, "판별식이 $0$인 경우를 빠뜨렸다."],
            [v + 1, "$t=0$이 근이 되는 경우까지 세었다."],
            [n1 + 2 + n2, "판별식이 음수인 범위에 양 끝까지 넣고, 두 경우에 함께 든 $k$를 두 번 세었다."],
            [n1 + c - 1, "$t$가 음수인 경우에서 판별식 조건을 빠뜨려 겹치는 $k$까지 두 번 세었다."],
          ],
          place,
        ),
        steps: [
          `$x^2=t$로 놓으면 $t^2-2kt+k+${c}=0$이고, $x$가 실수인 것은 $t$가 $0$ 이상의 실수일 때뿐이다. 따라서 이 이차방정식이 $0$ 이상의 실근을 가지지 않아야 한다.`,
          `$t$에 대한 이차방정식의 판별식을 $D$라 하면 $\\dfrac{D}{4}=k^2-k-${c}=(k-${m + 1})(k+${m})$이다.`,
          `$k$에 대한 이차함수 $y=(k-${m + 1})(k+${m})$의 그래프는 아래로 볼록하고 $k$축과 $k=${-m}$, $k=${m + 1}$에서 만나므로, $\\dfrac{D}{4}$는 $${-m}<k<${m + 1}$일 때 음수이고 $k\\le ${-m}$ 또는 $k\\ge ${m + 1}$일 때 $0$ 이상이다.`,
          `$t$가 허근인 경우는 $\\dfrac{D}{4}<0$일 때이므로 $${-m}<k<${m + 1}$이고, 정수 $k$는 $${n1}$개이다.`,
          `$t$가 두 실근을 가지는 경우 두 근이 모두 음수이어야 하므로 $\\dfrac{D}{4}\\ge 0$, 두 근의 합 $2k<0$, 두 근의 곱 $k+${c}>0$이다. 두 근의 합과 곱의 조건에서 $${-c}<k<0$이고, 이 가운데 $\\dfrac{D}{4}\\ge 0$인 것은 $${-c}<k\\le ${-m}$이므로 정수 $k$는 $${n2}$개이다. $k=${-c}$이면 $t=0$이 근이 되어 $x=0$이 실근이므로 뺀다.`,
          `따라서 구하는 정수 $k$의 개수는 $${n1}+${n2}=${v}$이다.`,
        ],
      };
    },
    check([c]) {
      const cc = Number(c);
      let count = 0;
      for (let k = -1000; k <= 1000; k++) {
        const roots = numericRoots([1, 0, -2 * k, 0, k + cc]);
        if (roots.every(([, b]) => Math.abs(b) > 1e-5)) count++;
      }
      return res(n(count));
    },
  }),
  spec({
    key: "constant-from-imaginary-root-and-coefficient-total",
    format: "객관식",
    difficulty: "심화중",
    title: "한 허근과 세 계수의 합이 주어진 실계수 삼차방정식의 상수항",
    ability: "problem_solving",
    plan: "켤레복소수도 근이므로 두 허근의 이차식과 나머지 실근의 일차식의 곱으로 놓고, $x=1$을 넣어 세 계수의 합의 조건을 실근에 대한 식으로 바꾼다.",
    why: "켤레복소수로 이차식을 만들어야 하고, 세 계수의 합이 $x=1$을 넣은 값과 이어진다는 것을 찾아 실근을 구한 뒤 상수항을 비교해야 한다.",
    concepts: [3],
    pre: [PRE.conjRule, PRE.fromRoots, PRE.identity],
    idle: conjIdle(0),
    prompt: `삼차방정식 $x^3+ax^2+bx+c=0$의 한 근이 $@$이고 $a+b+c=@$일 때, $c$의 값은? (단, $a$, $b$, $c$는 실수이다.)`,
    args: [
      [1, 2, 4, 0],
      [-1, 1, 2, 2],
      [2, 1, 2, 0],
      [2, 2, 3, 1],
      [3, 1, 4, 1],
    ] as [m: number, n: number, r: number, place: number][],
    make(m: number, nn: number, r: number, place: number) {
      const qq = m * m + nn * nn;
      const q1 = (1 - m) ** 2 + nn * nn;
      const P1 = q1 * (1 - r);
      const K = P1 - 1;
      const c = -r * qq;
      const cs = mulc([1, -2 * m, qq], [1, -r]);
      const [, a, b] = cs;
      const r0 = 1 - K / q1;
      const qw = (1 + m) ** 2 + nn * nn;
      const rw = 1 - (K + 1) / qw;
      return {
        branch: m > 0 ? "허근의 실수부분이 양수" : "허근의 실수부분이 음수",
        slots: [cT(m, nn), K],
        answer: `$${c}$`,
        wrong: placed(
          c,
          [
            [r * qq, "상수항을 비교할 때 부호를 바꾸었다."],
            [-r0 * qq, "$x=1$을 넣은 값을 $1$을 더하지 않고 $a+b+c$와 같다고 놓았다."],
            [-rw * qq, "두 허근의 합의 부호를 바꾸어 이차식을 만들었다."],
            [a, "$c$ 대신 $a$를 구했다."],
            [b, "$c$ 대신 $b$를 구했다."],
            [-r, "실근의 부호를 바꾸어 상수항으로 썼다."],
            [r, "$c$ 대신 나머지 실근을 답으로 했다."],
            [qq, "상수항을 비교할 때 실근을 곱하지 않았다."],
            [-qq, "상수항을 비교할 때 실근 대신 $1$을 곱했다."],
          ],
          place,
        ),
        steps: [
          `$P(x)=x^3+ax^2+bx+c$라 하면 ${conjText(cT(m, nn), cT(m, -nn))}`,
          pairText(m, nn),
          `나머지 실근을 $r$로 놓으면 $P(x)=(${poly([1, -2 * m, qq])})(x-r)$이다.`,
          `$P(1)=1+a+b+c=${K + 1}$이고 $P(1)=${q1}(1-r)$이므로 $${q1}(1-r)=${K + 1}$에서 $r=${r}$이다.`,
          `상수항을 비교하면 $c=${qq}\\times ${r < 0 ? `${-r}` : `(${-r})`}=${c}$이다.`,
        ],
      };
    },
    check([z, K]) {
      const f = E("x^3+ax^2+bx+c");
      const [a, b, c] = solve(
        [...parts(put(f, "x", E(z))), plus(E("a+b+c"), times(E(String(K)), n(-1)))],
        ["a", "b", "c"],
      );
      const g = put(put(put(f, "a", rat(a)), "b", rat(b)), "c", rat(c));
      const left = reals(rootsOf(g));
      need(left.length === 1, "실근이 하나가 아닙니다.");
      return res(rat(c), [eq("r", left[0])]);
    },
  }),
  spec({
    key: "coefficient-when-cube-of-imaginary-root-is-real",
    format: "단답형",
    difficulty: "심화중",
    title: "한 허근의 세제곱이 실수인 실계수 삼차방정식의 계수",
    ability: "reasoning",
    plan: "허근을 $p+qi$로 놓아 세제곱이 실수라는 조건에서 $q^2=3p^2$을 끌어내고, 켤레복소수와 함께 이차식 $x^2-2px+4p^2$을 만들어 삼차식을 그 이차식과 일차식의 곱으로 놓은 뒤, 이미 아는 두 계수에서 $p$에 대한 삼차방정식을 세워 인수정리로 푼다.",
    why: "«세제곱이 실수»를 허근의 실수부분과 허수부분 사이의 관계로 옮겨야 하고, 켤레복소수로 이차식을 만든 뒤 어느 두 계수를 비교해야 미지수가 정해지는지 골라야 하며, 그 결과로 나온 삼차방정식을 인수정리로 풀고 다른 실근이 없음을 확인해야 한다.",
    concepts: [3],
    pre: [PRE.realImag, PRE.conjRule, PRE.identity],
    prompt: `삼차방정식 $@=0$의 한 허근 $\\alpha$에 대하여 $\\alpha^3$이 실수일 때, 실수 $k$의 값을 구하시오.`,
    args: [
      ["x", 1, 3],
      ["x2", 1, 6],
      ["x", 2, 1],
      ["x2", 1, 4],
      ["x", 1, 5],
    ] as [unknown: "x" | "x2", p: number, m: number][],
    make(unknown: "x" | "x2", p: number, m: number) {
      const P2 = 4 * p * p;
      const [c, e, d] = [m - 2 * p, P2 - 2 * p * m, P2 * m];
      need(c !== 0 && e !== 0, "주어진 계수가 0입니다.");
      const v = unknown === "x" ? e : c;
      const shown = unknown === "x" ? `x^3${tm(c, "x^2")}+kx${sgn(d)}` : `x^3+kx^2${tm(e, "x")}${sgn(d)}`;
      // p에 대한 삼차방정식(최고차항 8)과, p=p0로 나눈 몫의 이차식
      const cubic = unknown === "x" ? [8, 4 * c, 0, -d] : [8, 0, -2 * e, -d];
      const rest = [8, cubic[1] + 8 * p, cubic[2] + p * (cubic[1] + 8 * p)];
      need(rest[1] * rest[1] - 4 * rest[0] * rest[2] < 0, "p의 값이 하나로 정해지지 않습니다.");
      const restT = poly(rest.map((x) => x / 4), "p");
      return {
        branch: unknown === "x" ? "미지수가 일차항의 계수" : "미지수가 이차항의 계수",
        slots: [shown],
        answer: `$${v}$`,
        steps: [
          `$\\alpha=p+qi$($p$, $q$는 실수, $q\\ne 0$)라 하면 $\\alpha^3=p^3-3pq^2+(3p^2q-q^3)i$이고, 이것이 실수이므로 $q(3p^2-q^2)=0$에서 $q^2=3p^2$이다. $q\\ne 0$이므로 $p\\ne 0$이다.`,
          `계수가 모두 실수이므로 $\\overline{\\alpha}=p-qi$도 근이고, 두 근의 합은 $2p$, 곱은 $p^2+q^2=4p^2$이므로 주어진 삼차식은 $x^2-2px+4p^2$으로 나누어떨어진다.`,
          `$${shown}=(x^2-2px+4p^2)(x+m)$으로 놓으면 우변은 $x^3+(m-2p)x^2+(4p^2-2pm)x+4p^2m$이다.`,
          unknown === "x"
            ? `이차항의 계수를 비교하면 $m-2p=${c}$에서 $m=${c ? `${c}+2p` : "2p"}$이고, 상수항을 비교하면 $4p^2m=${d}$이므로 $4p^2(${c}+2p)=${d}$, 곧 $${poly(cubic.map((x) => x / 4), "p")}=0$이다.`
            : `일차항의 계수를 비교하면 $4p^2-2pm=${e}$에서 $2pm=4p^2${sgn(-e)}$이고, 상수항을 비교하면 $4p^2m=${d}$이다. $4p^2m=2p\\times 2pm=2p(4p^2${sgn(-e)})$이므로 $${poly(cubic.map((x) => x / 4), "p")}=0$이다.`,
          `$p=${p}$를 넣으면 성립하므로 인수정리에 의하여 좌변은 $${lin(p).replace("x", "p")}(${restT})$로 인수분해되고, $${restT}=0$의 판별식은 $${discT(rest[0] / 4, rest[1] / 4, rest[2] / 4)}$로 음수이므로 실근이 없다. 따라서 $p=${p}$, $4p^2=${P2}$이고 $m=${m}$이다.`,
          unknown === "x"
            ? `일차항의 계수를 비교하면 $k=4p^2-2pm=${P2}${sgn(-2 * p * m)}=${e}$이다.`
            : `이차항의 계수를 비교하면 $k=m-2p=${m}${sgn(-2 * p)}=${c}$이다.`,
        ],
      };
    },
    check([s]) {
      const f = E(String(s));
      let found: number | undefined;
      for (let k = -300; k <= 300; k++) {
        const cs = coefsOf(put(f, "k", n(k)));
        // 세제곱의 허수부분 3a²b-b³이 0인 허근이 있는가
        const hit = numericRoots(cs).some(([a, b]) => Math.abs(b) > 1e-6 && Math.abs(b * (3 * a * a - b * b)) < 1e-6);
        if (!hit) continue;
        need(found === undefined, "조건을 만족하는 k가 둘 이상입니다.");
        found = k;
      }
      need(found !== undefined, "조건을 만족하는 k가 없습니다.");
      const g = put(f, "k", n(found!));
      const zs = imags(rootsOf(g));
      need(zs.length === 2, "허근이 둘이 아닙니다.");
      return res(n(found!), [reduce(mul(zs[0], zs[1]))], reals(rootsOf(g)).map((z) => reduce(times(z, n(-1)))));
    },
  }),
  spec({
    key: "constant-for-exactly-three-distinct-real-roots",
    format: "단답형",
    difficulty: "심화중",
    title: "공통부분을 치환한 사차방정식이 서로 다른 세 실근을 가지는 상수",
    ability: "reasoning",
    plan: "공통부분을 한 문자로 놓고, 되돌린 이차방정식이 그 값에 따라 실근을 둘 · 하나 · 없이 가진다는 것을 이용해 서로 다른 실근이 셋이 되는 경우를 가린다.",
    why: "치환한 값 하나마다 되돌린 이차방정식의 실근 개수가 판별식의 부호로 정해진다는 것을 보고, 세 개가 되려면 한 값에서 중근이 나와야 한다는 것을 끌어낸 뒤 다른 값의 조건까지 확인해야 한다.",
    concepts: [1, 2],
    pre: [PRE.commonPart, PRE.disc, PRE.vieta],
    prompt: `사차방정식 $@+k=0$이 서로 다른 세 실근을 가질 때, 실수 $k$의 값을 구하시오.`,
    args: [
      [2, -3],
      [-4, 2],
      [4, -1],
      [-2, -5],
      [6, 2],
    ] as [p: number, a: number][],
    make(p: number, a: number) {
      const h = -(p * p) / 4;
      need(Number.isInteger(h), "중근이 되는 값이 정수가 아닙니다.");
      const k = -h * h - a * h;
      const other = -a - h;
      need(other > h, "다른 근이 중근이 되는 값보다 크지 않습니다.");
      const inner = `x^2${tm(p, "x")}`;
      return {
        branch: a > 0 ? "일차항의 계수가 양수" : "일차항의 계수가 음수",
        slots: [`(${inner})^2${tm(a, `(${inner})`)}`],
        answer: `$${k}$`,
        steps: [
          `$${inner}=t$로 놓으면 $t^2${tm(a, "t")}+k=0$이고, $t$의 값마다 $${inner}-t=0$을 풀면 된다.`,
          `$${inner}-t=0$의 판별식은 $${p * p}+4t$이므로 $t>${h}$이면 서로 다른 두 실근, $t=${h}$이면 중근 하나, $t<${h}$이면 실근이 없다. 또 $t$의 값이 다르면 되돌린 이차방정식의 근도 다르다.`,
          `서로 다른 실근이 세 개이려면 $t$에 대한 이차방정식의 한 근이 $${h}$이고, 다른 한 근이 $${h}$보다 커야 한다.`,
          `$t=${h}$를 넣으면 $${h * h}${sgn(a * h)}+k=0$에서 $k=${k}$이다.`,
          `이때 $t^2${tm(a, "t")}${sgn(k)}=0$은 $${linear([h, other], "t")}=0$이므로 다른 근 $t=${other}$은 $${h}$보다 크다. 따라서 $k=${k}$이다.`,
        ],
      };
    },
    check([g]) {
      const cs = coefsOf(E(g));
      // 서로 다른 실근이 셋이면 중근이 있으므로, 그 근에서 식의 값이 0이고 기울기도 0이다.
      const d = cs.slice(0, -1).map((c, i) => c * (cs.length - 1 - i));
      const found: number[] = [];
      for (const [x0, y0] of numericRoots(d)) {
        if (Math.abs(y0) > 1e-6) continue;
        const k = -at(cs, x0);
        const f = [...cs.slice(0, -1), cs[cs.length - 1] + k];
        if (distinctReals(f).length === 3 && !found.some((u) => Math.abs(u - k) < 1e-6))
          found.push(k);
      }
      need(found.length === 1, "조건에 맞는 k가 하나가 아닙니다.");
      const k = Math.round(found[0]);
      need(Math.abs(k - found[0]) < 1e-6, "k가 정수가 아닙니다.");
      return res(n(k));
    },
  }),
  spec({
    key: "largest-integer-for-four-distinct-real-roots-of-symmetric-quartic",
    format: "서술형",
    difficulty: "심화중",
    title: "계수가 대칭인 사차방정식이 서로 다른 네 실근을 가지는 정수의 최댓값",
    ability: "problem_solving",
    plan: "$x+\\dfrac{1}{x}=t$로 치환하고, $t$의 절댓값이 $2$보다 클 때만 서로 다른 두 실근이 나온다는 것을 이용해 $t$에 대한 이차방정식의 두 근의 자리를 경우로 나누어 따진다.",
    why: "치환한 값과 되돌린 이차방정식의 실근 개수의 관계를 밝혀야 하고, 두 근이 $-2$와 $2$ 사이 밖에 놓이는 경우를 둘로 나누어 판별식과 $t=\\pm 2$에서의 값으로 범위를 구해야 한다.",
    concepts: [4, 2],
    pre: [PRE.symmetricQuartic, PRE.disc, PRE.identity],
    prompt: `사차방정식 $x^4@+kx^2@+1=0$이 서로 다른 네 실근을 가지도록 하는 정수 $k$의 최댓값을 구하고, 그 과정을 서술하시오.`,
    args: [[1], [2], [-3], [4], [-5]] as [h: number][],
    make(h: number) {
      const A = -2 * h;
      const H = Math.abs(h);
      const cross = -4 * H - 2;
      const both = H > 2 && h * h + 2 - 1 > 4 * H - 2;
      const v = both ? h * h + 1 : cross - 1;
      const side = h > 0 ? 2 : -2;
      return {
        branch: both ? "두 근이 한쪽에 있는 경우가 최대" : "두 근이 양쪽으로 갈리는 경우가 최대",
        slots: [tm(A, "x^3"), tm(A, "x")],
        answer: `$${v}$`,
        steps: [
          [
            `$x=0$은 근이 아니므로 양변을 $x^2$으로 나누고 $x+\\dfrac{1}{x}=t$로 놓으면 $x^2+\\dfrac{1}{x^2}=t^2-2$이므로 $t^2${tm(A, "t")}+k-2=0$이다. 이 식의 좌변을 $f(t)$로 나타낸다.`,
            `$x+\\dfrac{1}{x}$로 치환했으나 $t$에 대한 이차방정식을 바르게 세우지 못했다.`,
            `좌변을 $(x^2+mx+1)(x^2+nx+1)$로 놓고 $-m$, $-n$이 $f(t)=0$의 두 근임을 보여도 된다.`,
            `$x^2+\\dfrac{1}{x^2}$을 $t^2$으로 바꾸어 $2$를 빼지 않았다.`,
          ],
          [
            `$x+\\dfrac{1}{x}=t$에서 $x^2-tx+1=0$이고 그 판별식은 $t^2-4$이다. 이것이 양수인 것은 $t^2>4$, 곧 $t$의 절댓값이 $2$보다 클 때이므로, $t<-2$ 또는 $t>2$일 때만 서로 다른 두 실근이 나온다. $t$의 값이 다르면 되돌린 근도 다르므로, $f(t)=0$이 $t<-2$ 또는 $t>2$인 서로 다른 두 실근을 가져야 한다.`,
            `$t$의 값마다 실근이 나오는 조건을 밝혔으나 $t=\\pm 2$에서 중근이 나오는 경우를 빼지 않았다.`,
            `$t=2$이면 $x=1$, $t=-2$이면 $x=-1$의 중근만 나옴을 보여 경계를 빼도 된다.`,
            `$t$가 실수이기만 하면 $x$도 실수라고 보았다.`,
          ],
          [
            `두 근이 $-2$보다 작은 것과 $2$보다 큰 것으로 갈리면 이차함수 $y=f(t)$의 그래프가 $t=-2$와 $t=2$에서 $t$축보다 아래에 있어야 하므로 $f(2)=${2 - 4 * h}+k<0$, $f(-2)=${2 + 4 * h}+k<0$이고 $k<${cross}$이다.`,
            `두 근이 갈리는 경우를 세웠으나 $f(2)$, $f(-2)$ 가운데 하나만 따졌다.`,
            `$y=f(t)$의 그래프를 그려 $t=\\pm 2$에서의 값의 부호를 읽어도 된다.`,
            `$f(2)>0$, $f(-2)>0$으로 부등호의 방향을 거꾸로 세웠다.`,
          ],
          [
            both
              ? `두 근이 모두 $${side}$${side > 0 ? "보다 크면" : "보다 작으면"} 판별식 $\\dfrac{D}{4}=${h * h}-k+2>0$, 대칭축 $t=${h}$가 $${side}$${side > 0 ? "보다 크고" : "보다 작고"}, $f(${side})=${2 + side * A}+k>0$이므로 $${4 * H - 2}<k<${h * h + 2}$이다. 두 근이 모두 $${-side}$${side > 0 ? "보다 작은" : "보다 큰"} 경우는 대칭축이 $t=${h}$이므로 없다.`
              : H <= 2
                ? `두 근이 모두 $2$보다 크거나 모두 $-2$보다 작으려면 대칭축 $t=${h}$가 그 쪽에 있어야 하는데, 대칭축 $t=${h}$는 $2$보다 크지도 $-2$보다 작지도 않으므로 이런 경우는 없다.`
                : `두 근이 모두 $${side}$${side > 0 ? "보다 크면" : "보다 작으면"} $f(${side})=${2 + side * A}+k>0$에서 $k>${4 * H - 2}$이고 판별식 $\\dfrac{D}{4}=${h * h}-k+2>0$에서 $k<${h * h + 2}$이므로 이를 만족하는 정수는 없다. 대칭축이 $t=${h}$이므로 두 근이 모두 $${-side}$${side > 0 ? "보다 작은" : "보다 큰"} 경우도 없다.`,
            both || H > 2
              ? `두 근이 한쪽에 있는 경우를 세웠으나 판별식, 대칭축, 경계에서의 값 가운데 하나를 빠뜨렸다.`
              : `두 근이 한쪽에 있는 경우를 살폈으나 그런 경우가 없는 까닭을 대칭축으로 밝히지 않았다.`,
            `$f(t)=0$의 두 근을 근의 공식으로 나타내어 $${side}$와 견주어도 된다.`,
            both
              ? `두 근이 갈리는 경우만 따지고 두 근이 한쪽에 있는 경우를 살피지 않았다.`
              : `답은 같아도 두 근이 한쪽에 있는 경우를 살피지 않고 두 근이 갈리는 경우만 따졌다.`,
          ],
          `따라서 조건을 만족하는 정수 $k$의 최댓값은 $${v}$이다.`,
        ],
      };
    },
    check([x3, x1]) {
      const base = E(`x^4${x3}+kx^2${x1}+1`);
      const zero = coefsOf(put(base, "k", n(0)));
      const A = zero[1];
      // x+1/x로 치환할 수 있는 것은 계수가 대칭일 때뿐이다.
      need(zero[1] === zero[3] && zero[0] === zero[4], "계수가 대칭이 아닙니다.");
      let best: number | undefined;
      for (let k = -2000; k <= 2000; k++) {
        const f = coefsOf(put(base, "k", n(k)));
        if (distinctReals(f).length === 4) best = k;
      }
      need(best !== undefined, "서로 다른 네 실근을 가지는 k가 없습니다.");
      return res(
        n(best!),
        [E(`t^2${tm(A, "t")}+k-2`)],
        [E("t^2-4")],
        [n(-2 * Math.abs(A) - 2)],
        [eq("t", n(-A / 2))],
      );
    },
  }),
  spec({
    key: "positive-root-sum-of-quartic-by-difference-of-squares",
    format: "서술형",
    difficulty: "심화중",
    title: "제곱의 차로 인수분해한 사차방정식의 양수인 근의 합",
    ability: "calculation",
    plan: "$x^4$과 상수항으로 완전제곱식을 만들어 남는 항을 제곱의 차로 묶고, 두 이차방정식의 근 가운데 양수인 것을 골라 더한다.",
    why: "$x^2$을 한 문자로 놓아 풀면 근을 간단히 나타내기 어려우므로 제곱의 차로 고쳐야 하고, 네 근의 부호를 무리수의 크기로 가려야 한다.",
    concepts: [5, 1],
    pre: [PRE.squareDiff, PRE.formula, PRE.factor],
    prompt: `사차방정식 $@=0$의 양수인 근을 모두 더한 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [1, 1],
      [3, 1],
      [2, 2],
      [5, 1],
      [4, 1],
    ] as [p: number, q: number][],
    make(p: number, q: number) {
      const cs = [1, 0, -(2 * p + q * q), 0, p * p];
      const D = q * q + 4 * p;
      const [g, h] = [poly([1, q, -p]), poly([1, -q, -p])];
      const [zg, zh] = [quadRoots(1, q, -p), quadRoots(1, -q, -p)];
      const s = sqrtT(D);
      const qx = q === 1 ? "x" : `${q}x`;
      return {
        branch: q === 1 ? "일차항의 계수가 1" : "일차항의 계수가 1이 아님",
        slots: [poly(cs)],
        answer: `$${s}$`,
        steps: [
          [
            `$${poly(cs)}=(x^2-${p})^2-${q * q === 1 ? "" : q * q}x^2${q === 1 ? "" : `=(x^2-${p})^2-(${qx})^2`}$이다.`,
            `완전제곱식을 만들었으나 남는 항을 바르게 구하지 못했다.`,
            `$${poly(cs)}=(x^2+${p})^2-${D}x^2$으로 고쳐 $(x^2+${sqrtT(D)}x+${p})(x^2-${sqrtT(D)}x+${p})$로 묶어도 된다.`,
            `남는 항의 부호를 바꾸어 $(x^2-${p})^2+${q * q === 1 ? "" : q * q}x^2$으로 썼다.`,
          ],
          [
            `제곱의 차로 묶으면 $(${g})(${h})=0$이므로 $${g}=0$ 또는 $${h}=0$이다.`,
            `제곱의 차로 묶었으나 두 이차식의 부호를 잘못 썼다.`,
            `$(x^2+ax-${p})(x^2+bx-${p})$로 놓고 계수를 비교해도 된다.`,
            `$(x^2-${p})^2-${q === 1 ? "x" : `(${qx})`}^2=(x^2-${p}-${qx})^2$으로 묶었다.`,
          ],
          [
            `$${g}=0$에서 근의 공식으로 ${zg.list.map((r) => `$x=${r}$`).join(" 또는 ")}이다.`,
            `$${g}=0$의 근 가운데 하나만 바르게 구했다.`,
            `완전제곱식으로 고쳐 풀어도 된다.`,
            `근의 공식에서 분모의 $2$를 빠뜨렸다.`,
          ],
          [
            `$${h}=0$에서 근의 공식으로 ${zh.list.map((r) => `$x=${r}$`).join(" 또는 ")}이다.`,
            `$${h}=0$의 근 가운데 하나만 바르게 구했다.`,
            `앞의 근에서 $x$를 $-x$로 바꾸어 구해도 된다.`,
            `두 이차방정식의 근이 같다고 보아 한쪽만 풀었다.`,
          ],
          `$${q % 2 === 0 ? `\\sqrt{${D / 4}}>${q / 2}` : `\\sqrt{${D}}>${q}`}$이므로 양수인 근은 $${zg.list[0]}$, $${zh.list[0]}$이고 나머지 두 근은 음수이다. 따라서 양수인 근의 합은 $${zg.list[0]}+${zh.list[0]}=${s}$이다.`,
        ],
      };
    },
    check([s]) {
      const f = sideOf(`${s}=0`);
      const pairs = quadPairs(f);
      need(pairs.length > 0, "두 이차식의 곱으로 가를 수 없습니다.");
      const [g, h] = byLinear(pairs[0]);
      const all = distinct(rootsOf(f));
      const pos = reals(all).filter((z) => approx(z)[0] > 0);
      return res(reduce(sumOf(pos)), [f], [g, h], distinct(rootsOf(g)), distinct(rootsOf(h)));
    },
  }),
];
