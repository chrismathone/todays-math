import { gcd } from "@/lib/elementary/math";
import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "근호를 포함한 식의 계산";
const tex = String.raw;
const radicands = [2, 3, 5, 6, 7] as const;
const total = (values: readonly number[]) =>
  values.reduce((sum, value) => sum + value, 0);

function signWithRoot(integer: number, coefficient: number, radicand: number) {
  if (coefficient === 0) return Math.sign(integer);
  if (integer === 0 || integer * coefficient > 0) return Math.sign(coefficient);
  return (
    Math.sign(integer) * Math.sign(integer ** 2 - coefficient ** 2 * radicand)
  );
}

function rootTerm(coefficient: number, d: number) {
  if (coefficient === 0) return "0";
  if (coefficient === 1) return tex`\sqrt{${d}}`;
  if (coefficient === -1) return tex`-\sqrt{${d}}`;
  return tex`${coefficient}\sqrt{${d}}`;
}

function signedRootInterval(coefficient: number, d: number) {
  const square = coefficient ** 2 * d;
  const base = Math.floor(Math.sqrt(square));
  const positive = tex`$${base}^2=${base ** 2}<${square}<${(base + 1) ** 2}=${base + 1}^2$이므로 $${base}<${rootTerm(Math.abs(coefficient), d)}<${base + 1}$이다.`;
  return coefficient > 0
    ? positive
    : `${positive} 부호를 바꾸면 $${-base - 1}<${rootTerm(coefficient, d)}<${-base}$이다.`;
}

export const M3_ADVANCED_RADICAL_CALCULATION_MCQ = [
  nativeNumericChoice({
    key: "bounded-radical-quotient-across-a-sign-change",
    title: "근호가 섞인 분수의 분모 부호로 정수 범위 가르기",
    grade: "중3",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "분수를 1과 비교한 뒤 분모의 두 부호에서 실제로 남는 부등식을 각각 풀고, 근호 경계를 정수 범위로 바꾼다.",
    make(rng) {
      const d = pick(rng, radicands);
      const k = intBetween(rng, 2, 5);
      const l = k + intBetween(rng, 2, 5);
      const strict = pick(rng, [false, true]);
      const lowCoefficient = 2 * k - l;
      const highCoefficient = 2 * l - k;
      const lowEdge = lowCoefficient * Math.sqrt(d);
      const highEdge = highCoefficient * Math.sqrt(d);
      const left = lowCoefficient === 0 && strict ? -1 : Math.floor(lowEdge);
      const right = Math.ceil(highEdge);
      const limit = right + intBetween(rng, 0, 3);
      const answer = left + limit + 1 + limit - right + 1;
      const withoutLower =
        Math.floor(l * Math.sqrt(d)) + limit + 1 + limit - right + 1;
      const withoutUpper =
        left + limit + 1 + limit - Math.ceil(l * Math.sqrt(d)) + 1;
      const wrong = [
        ...new Set([
          withoutLower,
          withoutUpper,
          left + limit + 1,
          limit - right + 1,
          answer + 1,
          answer - 1,
        ]),
      ].filter((value) => value !== answer);
      const lowSign = strict ? "<" : "\\le";
      const negativeSign = strict ? ">" : "\\ge";
      const lowReason =
        lowCoefficient === 0
          ? tex`왼쪽 경계가 $0$이므로 $n${lowSign}0$을 만족하는 정수는 $${left}$ 이하이다.`
          : `왼쪽 경계를 정수와 비교한다. ${signedRootInterval(lowCoefficient, d)} 따라서 정수 $n$은 $${left}$ 이하이다.`;
      return {
        parameters: { d, k, l, limit, strict: Number(strict) },
        stem: tex`$-${limit}\le n\le ${limit}$인 정수 $n$에 대하여 $F(n)=\dfrac{n-\sqrt{${k * k * d}}}{n-\sqrt{${l * l * d}}}$이다. $\dfrac12${lowSign} F(n)\le 2$를 만족하는 $n$은 몇 개인가?`,
        answer,
        distractors: [wrong[0]!, wrong[1]!, wrong[2]!, wrong[3]!],
        solution: tex`$\sqrt{${k * k * d}}=${rootTerm(k, d)}$, $\sqrt{${l * l * d}}=${rootTerm(l, d)}$이다. $\sqrt{${d}}$는 무리수이므로 정수 $n$에서 분모 $n-${rootTerm(l, d)}$는 $0$이 아니다. 분자를 $(n-${rootTerm(l, d)})+${rootTerm(l - k, d)}$로 쓰면 $F(n)=1+\dfrac{${rootTerm(l - k, d)}}{n-${rootTerm(l, d)}}$이다.

분모가 음수이면 $F(n)<1$이라 상한 $2$는 항상 만족한다. $\dfrac12${lowSign} F(n)$의 양변에 음수인 $2(n-${rootTerm(l, d)})$를 곱하면 부등호 방향이 바뀌어 $n-${rootTerm(l, d)}${negativeSign}2(n-${rootTerm(k, d)})$이다. 정리하면 $n${lowSign} ${rootTerm(lowCoefficient, d)}$이다. 이 경계는 $${rootTerm(l, d)}$보다 작아 분모가 음수인 범위에 있다.

분모가 양수이면 $F(n)>1$이라 하한 조건은 항상 만족한다. $F(n)\le2$의 양변에 양수인 분모를 곱하면 $n-${rootTerm(k, d)}\le 2(n-${rootTerm(l, d)})$이므로 $n\ge ${rootTerm(highCoefficient, d)}$이다. 이 경계는 $${rootTerm(l, d)}$보다 커서 분모가 양수인 범위에 있다.

${lowReason} 오른쪽 경계도 정수와 비교한다. ${signedRootInterval(highCoefficient, d)} 따라서 정수 $n$은 $${right}$ 이상이다. 주어진 범위에서 $-${limit}$부터 $${left}$까지 $${left + limit + 1}$개, $${right}$부터 $${limit}$까지 $${limit - right + 1}$개이므로 합하면 $${answer}$개이다.`,
      };
    },
    solve(stem) {
      const [limit, upper, a, b] = readNumbers(
        stem,
        /\$-(\d+)\\le n\\le (\d+)\$.*F\(n\)=\\dfrac\{n-\\sqrt\{(\d+)\}\}\{n-\\sqrt\{(\d+)\}\}/,
      );
      const strict = stem.includes(tex`\dfrac12< F(n)`);
      const common = gcd(a, b);
      const x = Math.sqrt(a / common);
      const y = Math.sqrt(b / common);
      if (!Number.isInteger(x) || !Number.isInteger(y)) return NaN;
      let count = 0;
      for (let n = -limit; n <= upper; n++) {
        const denominator = signWithRoot(n, -y, common);
        if (denominator === 0) continue;
        const aboveLower = signWithRoot(n, y - 2 * x, common) * denominator;
        const belowUpper = signWithRoot(n, x - 2 * y, common) * denominator;
        if ((strict ? aboveLower > 0 : aboveLower >= 0) && belowUpper >= 0)
          count++;
      }
      return count;
    },
  }),
  nativeNumericChoice({
    key: "radical-cancellation-and-integer-value-of-pair",
    title: "무리수 부분의 소거와 정수 조건을 함께 만족하는 두 수",
    grade: "중3",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "무리수 항의 계수를 없애 두 자연수를 차 하나로 나타내고, 남은 유리수 부분이 음이 아닌 정수가 되는 경우만 고른다.",
    make(rng) {
      const d = pick(rng, [2, 3, 5, 6]);
      const v = intBetween(rng, 2, 4);
      const w = intBetween(rng, 1, v - 1);
      const factor = 2 * v + 1;
      const denominator = pick(rng, [2, 4]);
      const minimum = denominator + intBetween(rng, 1, 2);
      const steps = intBetween(rng, 1, 3);
      const maximum =
        minimum + denominator * steps + pick(rng, [0, denominator - 1]);
      const shift = factor * minimum - 2 * w;
      const limit = factor * maximum - 2 * w + pick(rng, [0, v]);
      const selected = Array.from(
        { length: steps + 1 },
        (_, i) => minimum + denominator * i,
      );
      const xValues = selected.map((t) => v * t - w);
      const answer = total(xValues);
      const withoutSign = answer + v * (minimum - denominator) - w;
      const withoutInteger = total(
        Array.from(
          { length: maximum - minimum + 1 },
          (_, i) => v * (minimum + i) - w,
        ),
      );
      const wrong = [
        ...new Set([
          withoutSign,
          withoutInteger,
          answer - xValues[0]!,
          answer - xValues[xValues.length - 1]!,
          answer + 1,
        ]),
      ].filter((value) => value !== answer);
      const residue = limit + 2 * w - factor * maximum;
      const upper =
        residue === 0
          ? tex`$${factor}t\le ${limit + 2 * w}=${factor}\times ${maximum}$이므로 $t\le ${maximum}$이다.`
          : tex`$${factor}t\le ${limit + 2 * w}=${factor}\times ${maximum}+${residue}$이고 $0<${residue}<${factor}$이므로 정수 $t$는 $${maximum}$ 이하이다.`;
      return {
        parameters: { d, v, w, denominator, shift, limit },
        stem: tex`자연수 $x,y$가 $x+y\le ${limit}$을 만족한다. $x\sqrt{${(v + 1) ** 2 * d}}-y\sqrt{${v * v * d}}+\sqrt{${w * w * d}}+\dfrac{x+y-${shift}}{${denominator}}$의 값이 음이 아닌 정수가 되는 순서쌍 $(x,y)$의 첫째 수 $x$를 모두 더한 값은?`,
        answer,
        distractors: [wrong[0]!, wrong[1]!, wrong[2]!, wrong[3]!],
        solution: tex`근호를 정리하면 주어진 식은 $(${v + 1}x-${v}y+${w})\sqrt{${d}}+\dfrac{x+y-${shift}}{${denominator}}$이다. 식의 값이 정수라면 마지막 분수를 뺀 값도 유리수이다. 이때 $\sqrt{${d}}$의 계수가 $0$이 아니면, 분수를 뺀 값을 그 정수 계수로 나누어 무리수 $\sqrt{${d}}$를 유리수로 나타내게 된다. 따라서 $${v + 1}x-${v}y+${w}=0$이어야 한다.

$t=y-x$라 놓으면 $x+${w}=${v}t$이고 $x=${v}t-${w}$, $y=x+t=${v + 1}t-${w}$이다. 정수 $t$가 $0$ 이하이면 $x\le-${w}<0$이다. $t\ge1$이면 $x\ge ${v}-${w}=${v - w}>0$이고 $y=x+t>0$이므로 두 수 모두 자연수이다. $x+y=${factor}t-${2 * w}$이므로 $x+y\le ${limit}$에서 ${upper}

남은 분수는 $\dfrac{${factor}t-${2 * w}-${shift}}{${denominator}}=\dfrac{${factor}(t-${minimum})}{${denominator}}$이다. $${factor}$와 $${denominator}$는 서로소이므로 이 값이 음이 아닌 정수가 되려면 $t-${minimum}$의 값이 $0$ 또는 $${denominator}$의 양의 배수여야 한다. $t\le ${maximum}$도 적용하면 가능한 $t$는 $${selected.join(", ")}$이다. 이때의 $x$는 $${xValues.join(", ")}$이므로 구하는 합은 $${xValues.join("+")}=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [limit, a, b, c, shift, denominator] = readNumbers(
        stem,
        /x\+y\\le (\d+).*\$x\\sqrt\{(\d+)\}-y\\sqrt\{(\d+)\}\+\\sqrt\{(\d+)\}\+\\dfrac\{x\+y-(\d+)\}\{(\d+)\}/,
      );
      const common = gcd(gcd(a, b), c);
      const [u, v, w] = [a, b, c].map((value) => Math.sqrt(value / common));
      if (![u, v, w].every(Number.isInteger)) return NaN;
      let sum = 0;
      for (let x = 1; x < limit; x++) {
        const y = (u * x + w) / v;
        if (!Number.isInteger(y) || y < 1 || x + y > limit) continue;
        const value = (x + y - shift) / denominator;
        if (value >= 0 && Number.isInteger(value)) sum += x;
      }
      return sum;
    },
  }),
];
