/**
 * HC10218 허근의 성질 x³=1, x³=-1 — 심화상.
 *
 * 부호가 섞여 주기가 6이 되는 경우, 거듭제곱마다 다른 이차방정식을 세우는 경우, 지수와 계수가 함께 자라는 합을
 * 다룬다. 판단은 셋 안팎이다. 검산은 인쇄된 방정식의 허근을 실제로 거듭제곱해 하나하나 더하거나 견준다.
 */
import { E, eq, n, need, plus, res, val, type Sum } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { im, re } from "../equations/check";
import { boxed } from "../kit";
import { bothOmega, conj, div, isReal, mul, powerOf, reduce, same } from "./check";
import { PRE, placed, poly } from "./kit";
import { CUBE_ONE, QUAD_MINUS, QUAD_ONE, conjText, cyc, rootOf } from "./c18a";

/** 1부터 N까지 k를 늘리며 z^k를 넘긴다. */
function each(z: Sum, N: number, at: (p: Sum, k: number) => void) {
  let p = n(1);
  for (let k = 1; k <= N; k++) {
    p = mul(p, z);
    at(p, k);
  }
}
const num = (z: Sum) => {
  need(isReal(z), "실수가 아닙니다.");
  const v = val(reduce(z));
  return Number(v.n) / Number(v.d);
};
/** 복소수 z를 실수 u, v로 z=u+v\omega 꼴로 나눈다. */
function inBasis(z: Sum, w: Sum): [Sum, Sum] {
  const v = reduce(div(im(z), im(w)));
  need(isReal(v), "ω의 계수가 실수가 아닙니다.");
  return [reduce(plus(re(z), mul(n(-1), mul(v, re(w))))), v];
}
const L = ["ㄱ", "ㄴ", "ㄷ"];
const said = (ok: boolean) => (ok ? "옳다" : "옳지 않다");
/** \omega의 0, 1, 2제곱 */
const POW = ["1", "\\omega", "\\omega^2"];

export const top18: readonly HighSpec[] = [
  spec({
    key: "judge-power-statements-for-cube-root-of-one",
    format: "객관식",
    difficulty: "심화상",
    title: "ω의 거듭제곱에 대한 세 명제의 참과 거짓",
    ability: "understanding",
    plan: "$\\overline{\\omega}=\\omega^2$, $1+\\omega=-\\omega^2$을 먼저 밝히고, 세 명제를 지수를 $3$으로 나눈 나머지와 지수의 홀짝으로 바꾸어 하나씩 따진다.",
    why: "켤레복소수를 거듭제곱으로 바꾸는 판단, 지수가 $3$의 배수인지 가리는 판단, 부호 때문에 지수의 홀짝까지 보아야 한다는 판단이 모두 든다.",
    concepts: [2, 3],
    pre: [PRE.factor, PRE.conjRule, PRE.iCycle],
    prompt: `방정식 $x^3=1$의 한 허근을 $\\omega$라 할 때, <보기>에서 옳은 것만을 있는 대로 고른 것은?\n\n<보기>\nㄱ. $\\omega^{@}=\\overline{\\omega}$\nㄴ. $\\omega^{@}+\\omega^{@}=-1$\nㄷ. $(1+\\omega)^{@}=1$`,
    args: [
      [5, 6, 3],
      [4, 7, 4],
      [8, 5, 9],
      [12, 10, 12],
      [11, 4, 6],
    ] as [a: number, b: number, c: number][],
    make(a: number, b: number, c: number) {
      const ok = [a % 3 === 2, b % 3 !== 0, c % 6 === 0];
      const { answer, wrong } = boxed(ok, [
        "$\\overline{\\omega}$를 $\\omega$로 보아 지수가 $3$으로 나누어 나머지가 $1$일 때 옳다고 판단했다.",
        "두 거듭제곱의 지수 가운데 하나만 보고 판단했다.",
        "$(1+\\omega)^{n}=(-1)^{n}\\omega^{2n}$에서 $(-1)^{n}$의 부호를 빠뜨렸다.",
      ]);
      const [A, B, B2, C2] = [cyc(a), cyc(b), cyc(2 * b), cyc(2 * c)];
      const sign = c % 2 ? "-" : "";
      const valC = C2.r === 0 ? `${sign}1` : `${sign}${POW[C2.r]}`;
      return {
        branch: ok[2] ? "ㄷ이 옳음" : "ㄷ이 옳지 않음",
        slots: [a, b, 2 * b, c],
        answer,
        wrong,
        steps: [
          `${CUBE_ONE} 계수가 실수이므로 $\\overline{\\omega}$도 $x^2+x+1=0$의 근이고, $\\omega\\overline{\\omega}=1$이므로 $\\overline{\\omega}=\\omega^2$이다.`,
          `ㄱ. $${A.split}$이므로 $\\omega^{${a}}=${POW[A.r]}$이다. 그러므로 ㄱ은 ${said(ok[0])}.`,
          B.r
            ? `ㄴ. $${B.split}$, $${B2.split}$이므로 $\\omega^{${b}}=${POW[B.r]}$, $\\omega^{${2 * b}}=${POW[B2.r]}$이고, 그 합은 $\\omega+\\omega^2=-1$이다. 그러므로 ㄴ은 ${said(ok[1])}.`
            : `ㄴ. $${B.split}$, $${B2.split}$이므로 $\\omega^{${b}}=1$, $\\omega^{${2 * b}}=1$이고 그 합은 $2$이다. 그러므로 ㄴ은 ${said(ok[1])}.`,
          `ㄷ. $1+\\omega=-\\omega^2$이므로 $(1+\\omega)^{${c}}=(-1)^{${c}}\\omega^{${2 * c}}$이고, $${C2.split}$이므로 그 값은 $${valC}$이다. 그러므로 ㄷ은 ${said(ok[2])}.`,
          `옳은 것은 ${answer}이다.`,
        ],
      };
    },
    check([a, b, b2, c]) {
      const w = rootOf("x^3=1");
      const ok = [
        same(powerOf(w, Number(a)), conj(w)),
        same(reduce(plus(powerOf(w, Number(b)), powerOf(w, Number(b2)))), n(-1)),
        same(powerOf(plus(n(1), w), Number(c)), n(1)),
      ];
      // 풀이가 인쇄된 네 지수를 그대로 나누어 따졌는지 본다.
      return res(L.filter((_, i) => ok[i]).join(", "), [
        n(Number(a)),
        n(Number(b)),
        n(Number(b2)),
        n(2 * Number(c)),
      ]);
    },
  }),
  spec({
    key: "sum-of-shifted-root-powers-with-conjugate",
    format: "객관식",
    difficulty: "심화상",
    title: "(1+ω)ⁿ과 그 켤레복소수의 합을 차례로 더한 값",
    ability: "reasoning",
    plan: "$1+\\omega=-\\omega^2$, $1+\\overline{\\omega}=-\\omega$로 바꾸어 각 항을 $(-1)^{n}(\\omega^{2n}+\\omega^{n})$으로 나타내고, 부호 때문에 값이 $6$개마다 되풀이되며 한 묶음의 합이 $0$임을 밝혀, $f(1)$부터 더한 두 합의 차로 구한다.",
    why: "두 밑을 $\\omega$의 거듭제곱으로 바꾸는 판단, 부호가 섞여 주기가 $3$이 아니라 $6$이라는 판단, 중간부터 더하는 합을 $f(1)$부터 더한 두 합의 차로 바꾸는 판단이 함께 든다.",
    concepts: [2, 3],
    pre: [PRE.factor, PRE.conjRule, PRE.iCycle],
    prompt: `방정식 $x^3=1$의 한 허근을 $\\omega$라 하고, 자연수 $n$에 대하여 $f(n)=(1+\\omega)^{n}+(1+\\overline{\\omega})^{n}$이라 할 때, $f(@)+f(@)+\\cdots+f(@)$의 값은?`,
    args: [
      [5, 20, 4],
      [9, 46, 0],
      [8, 40, 0],
      [7, 33, 1],
      [10, 52, 1],
    ] as [M: number, N: number, place: number][],
    make(M: number, N: number, place: number) {
      const one = [1, -1, -2, -1, 1, 2];
      /** f(1)+⋯+f(t) */
      const S = (t: number) => one.slice(0, t % 6).reduce((s, x) => s + x, 0);
      const f = (t: number) => one[(t - 1) % 6];
      const noSign = (t: number) => [0, -1, -2][t % 3];
      const v = S(N) - S(M - 1);
      const split = (t: number) =>
        `${t}=6\\times ${Math.floor(t / 6)}${t % 6 ? `+${t % 6}` : ""}`;
      return {
        branch: (M - 1) % 6 ? "앞의 합에 남는 항이 있음" : "앞의 합에 남는 항이 없음",
        slots: [M, M + 1, N],
        answer: `$${v}$`,
        wrong: placed(
          v,
          [
            [noSign(N) - noSign(M - 1), "$(-1)^{n}$을 빠뜨려 값이 $-1$, $-1$, $2$로 $3$개마다 되풀이된다고 보았다."],
            [-v, "$1+\\omega=\\omega^2$으로 보아 모든 항의 부호를 거꾸로 했다."],
            [
              v + 2 * (Math.floor(N / 6) - Math.floor((M - 1) / 6)),
              "한 묶음의 합을 $0$이 아니라 $f(6)$의 값 $2$로 보았다.",
            ],
            [S(N),`$f(${M})$부터가 아니라 $f(1)$부터 더했다.`],
            [v - f(M), `$f(1)$부터 $f(${M})$까지의 합을 빼서 $f(${M})$을 빠뜨렸다.`],
            [v + f(M - 1), `$f(1)$부터 $f(${M - 2})$까지의 합을 빼서 $f(${M - 1})$까지 더했다.`],
          ],
          place,
        ),
        steps: [
          `${CUBE_ONE} ${conjText(1)} 따라서 $\\overline{\\omega}=\\dfrac{1}{\\omega}=\\omega^2$이다.`,
          "$1+\\omega=-\\omega^2$, $1+\\overline{\\omega}=1+\\omega^2=-\\omega$이므로 $f(n)=(-1)^{n}(\\omega^{2n}+\\omega^{n})$이다.",
          "$\\omega^{2n}+\\omega^{n}$은 $n$이 $3$의 배수이면 $2$, 아니면 $\\omega^2+\\omega=-1$이므로, $f(1)$부터 $f(6)$까지는 차례로 $1$, $-1$, $-2$, $-1$, $1$, $2$이고 $f(n+6)=f(n)$이다. 한 묶음의 합은 $0$이므로 $f(1)$부터 $f(t)$까지의 합은 $t$를 $6$으로 나눈 나머지만큼의 앞 항의 합과 같다.",
          `$${split(N)}$이므로 $f(1)+\\cdots+f(${N})=${S(N)}$이고, $${split(M - 1)}$이므로 $f(1)+\\cdots+f(${M - 1})=${S(M - 1)}$이다.`,
          `따라서 구하는 값은 $(f(1)+\\cdots+f(${N}))-(f(1)+\\cdots+f(${M - 1}))=${S(N) === 0 || S(M - 1) === 0 ? "" : `${S(N)}${S(M - 1) < 0 ? `+${-S(M - 1)}` : `-${S(M - 1)}`}=`}${v}$이다.`,
        ],
      };
    },
    check([M, M1, N]) {
      need(Number(M1) === Number(M) + 1, "더하는 차례가 이어지지 않습니다.");
      return res(
        bothOmega("x^3=1", (w) => {
          let sum = n(0);
          const a: Sum[] = [];
          each(plus(n(1), w), Number(N), (p) => a.push(p));
          each(plus(n(1), conj(w)), Number(N), (p, k) => {
            if (k >= Number(M)) sum = plus(sum, plus(a[k - 1], p));
          });
          return reduce(sum);
        }),
      );
    },
  }),
  spec({
    key: "sum-of-coefficients-of-quadratics-with-power-roots",
    format: "단답형",
    difficulty: "심화상",
    title: "ωⁿ을 근으로 하는 이차방정식의 계수를 모두 더한 값",
    ability: "understanding",
    plan: "$\\omega^{n}$이 허수이면 계수가 실수인 이차방정식의 다른 근은 $\\overline{\\omega}^{n}$이라 두 계수가 정해짐을 밝히고, $\\omega^3=-1$에서 $\\omega^{n}$이 $6$개마다 되풀이됨을 써서 허수인 경우만 묶어 더한다.",
    why: "다른 한 근이 켤레복소수로 정해진다는 판단, $\\omega^{n}$이 실수인 $n$을 빼는 판단, 주기가 $6$이라는 판단이 함께 든다.",
    concepts: [1, 3],
    pre: [PRE.conjRule, PRE.vieta, PRE.factor],
    prompt: `방정식 $x^2-x+1=0$의 한 근 $\\omega$에 대하여, $\\omega^{n}$이 허수인 자연수 $n$마다 $\\omega^{n}$을 한 근으로 하고 계수가 실수인 이차방정식을 $x^2+a_nx+b_n=0$이라 할 때, $@$ 이하의 자연수 $n$ 가운데 $\\omega^{n}$이 허수인 것에 대하여 $a_n+b_n$의 값을 모두 더한 값을 구하시오.`,
    args: [[10], [18], [20], [25], [31]] as [N: number][],
    make(N: number) {
      const one = [0, 2, 0, 2, 0, 0];
      const r = N % 6;
      const k = Math.floor(N / 6);
      const tail = one.slice(0, r).reduce((s, x) => s + x, 0);
      const v = 4 * k + tail;
      return {
        branch: r ? "남는 항이 있음" : "남는 항이 없음",
        slots: [N],
        answer: `$${v}$`,
        steps: [
          `${QUAD_MINUS} 그러므로 $\\omega^{n}$은 $n$을 $6$으로 나눈 나머지가 $0$, $1$, $2$, $3$, $4$, $5$일 때 차례로 $1$, $\\omega$, $\\omega^2$, $-1$, $-\\omega$, $-\\omega^2$이고, 허수인 것은 나머지가 $1$, $2$, $4$, $5$일 때이다.`,
          "$\\omega^{n}$이 허수이면 계수가 실수이므로 그 켤레복소수 $\\overline{\\omega}^{n}$도 근이다. 두 근이 정해지므로 $a_n=-(\\omega^{n}+\\overline{\\omega}^{n})$, $b_n=\\omega^{n}\\overline{\\omega}^{n}=1$이다.",
          `${conjText(-1)} 또 $\\omega^2+\\overline{\\omega}^2=(\\omega+\\overline{\\omega})^2-2\\omega\\overline{\\omega}=-1$이다.`,
          "나머지가 $1$, $2$, $4$, $5$일 때 $\\omega^{n}+\\overline{\\omega}^{n}$은 차례로 $1$, $-1$, $-1$, $1$이므로 $a_n+b_n$은 차례로 $0$, $2$, $2$, $0$이고, $6$개마다 합이 $4$이다.",
          `$${N}=6\\times ${k}${r ? `+${r}` : ""}$이므로 구하는 값은 $4\\times ${k}${tail ? `+${tail}` : ""}=${v}$이다.`,
        ],
      };
    },
    check([N]) {
      return res(
        bothOmega("x^2-x+1=0", (w) => {
          let sum = n(0);
          const bars: Sum[] = [];
          each(conj(w), Number(N), (p) => bars.push(p));
          each(w, Number(N), (p, k) => {
            if (isReal(p)) return;
            const other = bars[k - 1];
            // x^2+ax+b=0의 두 근이 p, other이면 a=-(p+other), b=p·other
            sum = plus(sum, plus(mul(n(-1), plus(p, other)), mul(p, other)));
          });
          return reduce(sum);
        }),
        [n(Number(N))],
      );
    },
  }),
  spec({
    key: "sum-of-even-powers-of-one-minus-root-and-conjugate",
    format: "단답형",
    difficulty: "심화상",
    title: "(1-ω)와 그 켤레복소수의 짝수 제곱의 합",
    ability: "calculation",
    plan: "$\\omega^2=-\\omega-1$로 $(1-\\omega)^2=-3\\omega$를 얻어 $(1-\\omega)^{2m}=(-3)^{m}\\omega^{m}$으로 바꾸고, 켤레복소수도 같게 바꾼 뒤 $\\omega^{m}+\\overline{\\omega}^{m}$을 $m$을 $3$으로 나눈 나머지로 정한다.",
    why: "제곱을 먼저 줄이는 판단, 켤레복소수 쪽도 $\\overline{\\omega}$로 같은 꼴이 된다는 판단, $\\omega^{m}+\\overline{\\omega}^{m}$의 값을 나머지로 가리는 판단이 함께 든다.",
    concepts: [2, 3],
    pre: [PRE.factor, PRE.conjRule, PRE.vieta],
    prompt: `방정식 $x^3=1$의 한 허근을 $\\omega$라 할 때, $(1-\\omega)^{@}+(1-\\overline{\\omega})^{@}$의 값을 구하시오.`,
    args: [[2], [3], [4], [5], [6]] as [m: number][],
    make(m: number) {
      const s = m % 3 ? -1 : 2;
      const lead = (-3) ** m;
      const v = lead * s;
      const M = cyc(m);
      return {
        branch: m % 3 ? "지수의 절반이 3의 배수가 아님" : "지수의 절반이 3의 배수",
        slots: [2 * m, 2 * m],
        answer: `$${v}$`,
        steps: [
          `${CUBE_ONE} ${conjText(1)}`,
          "$(1-\\omega)^2=1-2\\omega+\\omega^2=1-2\\omega-\\omega-1=-3\\omega$이고, $\\overline{\\omega}$도 $x^2+x+1=0$의 근이므로 같은 방법으로 $(1-\\overline{\\omega})^2=-3\\overline{\\omega}$이다.",
          `따라서 주어진 식은 $(-3\\omega)^{${m}}+(-3\\overline{\\omega})^{${m}}=${lead}(\\omega^{${m}}+\\overline{\\omega}^{${m}})$이다.`,
          m === 2
            ? "$\\omega^{2}+\\overline{\\omega}^{2}=(\\omega+\\overline{\\omega})^2-2\\omega\\overline{\\omega}=1-2=-1$이다."
            : m % 3
            ? `$\\overline{\\omega}^3=1$이고 $${M.split}$이므로 $\\omega^{${m}}+\\overline{\\omega}^{${m}}=${m % 3 === 1 ? "\\omega+\\overline{\\omega}" : "\\omega^2+\\overline{\\omega}^2=(\\omega+\\overline{\\omega})^2-2\\omega\\overline{\\omega}"}=-1$이다.`
            :`$\\overline{\\omega}^3=1$이고 $${M.split}$이므로 $\\omega^{${m}}+\\overline{\\omega}^{${m}}=1+1=2$이다.`,
          `따라서 구하는 값은 $${lead}\\times ${s < 0 ? "(-1)" : "2"}=${v}$이다.`,
        ],
      };
    },
    check([a, b]) {
      return res(
        bothOmega("x^3=1", (w) =>
          reduce(
            plus(
              powerOf(plus(n(1), mul(n(-1), w)), Number(a)),
              powerOf(plus(n(1), mul(n(-1), conj(w))), Number(b)),
            ),
          ),
        ),
      );
    },
  }),
  spec({
    key: "weighted-sum-of-powers-in-linear-form",
    format: "서술형",
    difficulty: "심화상",
    title: "ω+2ω²+3ω³+⋯을 pω+q 꼴로 나타내기",
    ability: "problem_solving",
    plan: "세 항씩 묶으면 $\\omega^2+\\omega+1=0$ 때문에 묶음마다 $1-\\omega$가 되고, 남는 항을 $\\omega^3=1$로 줄여 더한 뒤 $\\omega$가 허수임을 써서 계수를 정한다.",
    why: "계수가 함께 커지는 합을 세 항씩 묶는 판단, 묶음의 합에서 계수의 차이만 남는다는 판단, 남는 항을 따로 처리하는 판단이 함께 든다.",
    concepts: [2, 4],
    pre: [PRE.factor, PRE.iCycle, PRE.complexEqual],
    prompt: `방정식 $x^3=1$의 한 허근을 $\\omega$라 할 때, $\\omega+2\\omega^2+3\\omega^3+\\cdots+@\\omega^{@}=p\\omega+q$를 만족시키는 실수 $p$, $q$의 값을 구하고, 그 과정을 서술하시오.`,
    args: [[9], [10], [14], [16], [20]] as [N: number][],
    make(N: number) {
      const k = Math.floor(N / 3);
      const r = N % 3;
      // 묶음의 합 k(1-ω), 남는 항: (3k+1)ω, (3k+2)ω² = -(3k+2)ω-(3k+2)
      const P = -k + (r >= 1 ? 3 * k + 1 : 0) - (r === 2 ? 3 * k + 2 : 0);
      const Q = k - (r === 2 ? 3 * k + 2 : 0);
      const restT = r === 1 ? `${3 * k + 1}\\omega` : `${3 * k + 1}\\omega+${3 * k + 2}\\omega^2`;
      return {
        branch: r ? "남는 항이 있음" : "남는 항이 없음",
        slots: [N, N],
        answer: `$p=${P}$, $q=${Q}$`,
        steps: [
          [
            CUBE_ONE,
            "$\\omega^3=1$은 구했으나 $\\omega^2+\\omega+1=0$을 쓰지 않았다.",
            "$\\omega^2=-\\omega-1$을 바로 넣어 정리해도 된다.",
            "$\\omega^3=-1$로 보았다.",
          ],
          "$j$가 $0$ 이상의 정수일 때 $(3j+1)\\omega^{3j+1}+(3j+2)\\omega^{3j+2}+(3j+3)\\omega^{3j+3}=(3j+1)\\omega+(3j+2)\\omega^2+(3j+3)=3j(\\omega^2+\\omega+1)+\\omega+2\\omega^2+3$이고, $\\omega+2\\omega^2+3=\\omega-2\\omega-2+3=1-\\omega$이다.",
          [
            `$${N}=3\\times ${k}${r ? `+${r}` : ""}$이므로 세 항씩 묶은 것이 $${k}$개이고 그 합은 $${k}(1-\\omega)$이다.${r ? ` 남는 항은 $${restT}$이다.` : ""}`,
            "세 항씩 묶었으나 묶음의 합을 바르게 구하지 못했다.",
            "$\\omega$, $\\omega^2$, $1$의 계수를 따로 모아 더해도 된다.",
            "묶음마다 합이 $0$이라고 보았다.",
          ],
          r === 0
            ? `따라서 좌변은 $${poly([P, Q], "\\omega")}$이다.`
            : r === 1
              ? `따라서 좌변은 $${k}(1-\\omega)+${restT}=${poly([P, Q], "\\omega")}$이다.`
              : `$\\omega^2=-\\omega-1$을 넣으면 좌변은 $${k}(1-\\omega)+${3 * k + 1}\\omega-${3 * k + 2}\\omega-${3 * k + 2}=${poly([P, Q], "\\omega")}$이다.`,
          [
            `$\\omega$는 허수이고 $p$, $q$는 실수이므로 $p=${P}$, $q=${Q}$이다.`,
            "좌변을 정리했으나 계수를 비교하지 않았다.",
            "켤레복소수를 넣은 식과 함께 풀어도 된다.",
            "$\\omega$의 계수와 상수항을 바꾸어 썼다.",
          ],
        ],
      };
    },
    check([last, N]) {
      const w = rootOf("x^3=1");
      let sum = n(0);
      // 마지막 항은 인쇄된 계수와 지수 그대로 더한다.
      each(w, Number(N) - 1, (p, k) => {
        sum = plus(sum, mul(n(k), p));
      });
      sum = plus(sum, mul(n(Number(last)), powerOf(w, Number(N))));
      const [Q, P] = inBasis(reduce(sum), w);
      return res(
        `$p=${num(P)}$, $q=${num(Q)}$`,
        [eq("\\omega^3", powerOf(w, 3))],
        [n(Math.floor(Number(N) / 3))],
        [eq("p", P), eq("q", Q)],
      );
    },
  }),
  spec({
    key: "remainder-of-shifted-power-by-quadratic-factor",
    format: "서술형",
    difficulty: "심화상",
    title: "(x+1)ⁿ을 x²+x+1로 나눈 나머지",
    ability: "reasoning",
    plan: "$x^2+x+1=0$의 한 허근 $\\omega$를 나눗셈의 항등식에 넣고, $1+\\omega=-\\omega^2$으로 바꾸어 부호는 지수의 홀짝으로, $\\omega$의 거듭제곱은 $\\omega^3=1$로 정한 뒤 계수를 비교한다.",
    why: "밑 $1+\\omega$를 $-\\omega^2$으로 바꾸는 판단, 부호와 거듭제곱을 따로 정하는 판단, 허수 $\\omega$의 계수를 비교해 나머지를 정하는 판단이 함께 든다.",
    concepts: [1, 4],
    pre: [PRE.divisionIdentity, PRE.complexEqual, PRE.iCycle],
    prompt: `다항식 $(x+1)^{@}$을 $x^2+x+1$로 나눈 나머지를 구하고, 그 과정을 서술하시오.`,
    args: [[10], [13], [20], [17], [9]] as [N: number][],
    make(N: number) {
      const sign = N % 2 ? -1 : 1;
      const T = cyc(2 * N);
      // [상수, ω의 계수]
      const base: [number, number] = T.r === 0 ? [1, 0] : T.r === 1 ? [0, 1] : [-1, -1];
      const [nn, m] = [sign * base[0], sign * base[1]];
      const rest = poly([m, nn]);
      const signed = `${sign < 0 ? "-" : ""}${POW[T.r]}`;
      return {
        branch: N % 2 ? "지수가 홀수" : "지수가 짝수",
        slots: [N],
        answer: `$${rest}$`,
        steps: [
          [
            `몫을 $Q(x)$, 나머지를 $mx+n$($m$, $n$은 실수)이라 하면 $(x+1)^{${N}}=(x^2+x+1)Q(x)+mx+n$이다. $x^2+x+1=0$의 한 허근을 $\\omega$라 할 때, ${QUAD_ONE}`,
            "나눗셈의 항등식은 세웠으나 넣을 수를 정하지 못했다.",
            "$x^3-1=(x-1)(x^2+x+1)$에서 $\\omega^3=1$을 얻어도 된다.",
            "나머지를 상수로 놓았다.",
          ],
          `$x=\\omega$를 넣으면 $\\omega^2+\\omega+1=0$이므로 $(1+\\omega)^{${N}}=m\\omega+n$이다.`,
          [
            `$1+\\omega=-\\omega^2$이므로 $(1+\\omega)^{${N}}=(-1)^{${N}}\\omega^{${2 * N}}$이고, $(-1)^{${N}}=${sign}$이다.`,
            "$-\\omega^2$으로 바꾸었으나 부호를 정하지 못했다.",
            "$(1+\\omega)^3=(-\\omega^2)^3=-1$을 먼저 구해 지수를 $3$씩 줄여도 된다.",
            "$1+\\omega=\\omega^2$으로 보아 부호를 빠뜨렸다.",
          ],
          `$${T.split}$이므로 $\\omega^{${2 * N}}=${POW[T.r]}$이고, $(1+\\omega)^{${N}}=${signed}${T.r === 2 ? `=${poly([m, nn], "\\omega")}` : ""}$이다.`,
          [
            `$\\omega$는 허수이고 $m$, $n$은 실수이므로 $m=${m}$, $n=${nn}$이고, 구하는 나머지는 $${rest}$이다.`,
            "좌변을 정리했으나 계수를 비교하지 않았다.",
            "켤레복소수 $\\overline{\\omega}$를 넣은 식과 함께 풀어도 된다.",
            "$\\omega$의 계수와 상수항을 바꾸어 썼다.",
          ],
        ],
      };
    },
    check([N]) {
      const w = rootOf("x^2+x+1=0");
      const z = powerOf(plus(n(1), w), Number(N));
      const [nn, m] = inBasis(z, w);
      const sign = num(reduce(div(z, powerOf(w, 2 * Number(N)))));
      return res(
        reduce(plus(mul(m, E("x")), nn)),
        [eq("\\omega^3", powerOf(w, 3))],
        [eq(`(-1)^{${N}}`, sign)],
        [eq("m", m), eq("n", nn)],
      );
    },
  }),
];
