import type { ReasoningCase } from "../types";
import { algebra, list, mark, pairs, read, sequence } from "./shared";

// Swapping just the constants gives a sum or an unsigned difference.
// The first product's coefficient sum then distinguishes admissible orders.
const givens = [
  [4, 2, "합", 42, 40],
  [5, 3, "합", 72, 70],
  [6, 3, "합", 90, 84],
  [7, 2, "합", 99, 96],
  [7, 3, "합", 90, 60],
  [8, 2, "합", 110, 104],
  [8, 3, "합", 143, 108],
  [7, 5, "합", 132, 112],
  [4, 2, "차의 절댓값", 22, 90],
  [5, 2, "차의 절댓값", 21, 96],
  [6, 3, "차의 절댓값", 27, 160],
  [7, 4, "차의 절댓값", 30, 198],
  [4, 2, "차의 절댓값", 4, 36],
  [7, 4, "차의 절댓값", 15, 99],
  [8, 3, "차의 절댓값", 15, 143],
  [11, 5, "차의 절댓값", 54, 154],
] as const;

function fromSum(m: number, n: number, h: number, total: number) {
  const fixed = m * (n + h),
    k = h + n - m,
    want = total - fixed;
  const steps = [
    `$b=${h}-a$이므로 $1\\le a\\le ${h - 1}$이다. 첫째 식의 계수의 합에 대입하면 $${m * n}+${m}(${h}-a)+${n}a+a(${h}-a)=${total}$이다.`,
    `문자가 없는 부분은 $${m * n}+${m}\\times ${h}=${fixed}$이고 $a$의 계수는 $-${m}+${n}+${h}=${k}$이다. 따라서 $a(${k}-a)=${total}-${fixed}=${want}$이다.`,
  ];
  let values: number[];
  if (want > 0) {
    const small = sequence(1, Math.floor(k / 2));
    const t = small.find((i) => i * (k - i) === want)!;
    values = [...new Set([t, k - t])];
    steps.push(
      `$a$가 양수이고 곱도 양수이므로 $${k}-a>0$이다. 두 수의 합이 $${k}$이므로 작은 쪽을 $t$라 하면 $2t\\le ${k}$이다. 가능한 자연수는 ${list(small)}이다.`,
      `$t(${k}-t)$를 차례로 계산하면 ${small.map((i) => `$${i}\\times ${k - i}=${i * (k - i)}$`).join(", ")}이다. 따라서 $t=${t}$이다. $a$는 작은 쪽일 수도 큰 쪽일 수도 있으므로 ${list(values)} 모두 확인한다.`,
    );
  } else if (!want) {
    values = [k];
    steps.push(
      `곱이 $0$이므로 $a=0$ 또는 $${k}-a=0$이다. $a=0$은 자연수 조건에 맞지 않아 $a=${k}$만 남는다.`,
    );
  } else {
    const tries = sequence(1, h - 1 - k);
    const t = tries.find((i) => i * (k + i) === -want)!;
    values = [t + k];
    steps.push(
      `$a$가 양수인데 곱이 음수이므로 $a>${k}$이다. $t=a-${k}$라 하면 $t$는 자연수이고 $a=${k}+t$이므로 $t(${k}+t)=${-want}$이다.`,
      `두 양의 인수가 함께 커지므로 곱도 계속 커진다. ${tries
        .slice(0, t)
        .map((i) => `$${i}\\times ${k + i}=${i * (k + i)}$`)
        .join(
          ", ",
        )}이므로 $t=${t}$에서만 맞는다. 따라서 $a=${k}+${t}=${k + t}$이다.`,
    );
  }
  const valid = values.map((a) => [a, h - a]);
  steps.push(
    `${valid.map(([a, b]) => `$a=${a}$이면 $b=${h}-${a}=${b}$`).join("이고 ")}이다. 모두 자연수이다.`,
  );
  return {
    steps,
    valid,
    branch:
      want > 0
        ? "합에서 남는 곱이 양수"
        : want === 0
          ? "합에서 남는 곱이 영"
          : "합에서 남는 곱이 음수",
    full: `$b=${h}-a$를 넣고 $a(${k}-a)=${want}$에서 부호와 범위를 따졌다.`,
    error:
      want > 0
        ? `$a$가 반드시 작은 수라고 보았다.`
        : want === 0
          ? `$a=0$도 허용했다.`
          : `곱이 음수이면 자연수 $a$가 없다고 보았다.`,
  };
}

function fromDifference(m: number, n: number, h: number, total: number) {
  const k = m + n + h;
  const large = total - m * n - n * h,
    small = total - m * n - m * h;
  const product = (t: number) => t * (t + k);
  const trials: number[] = [];
  for (let t = 1; ; t++) {
    trials.push(t);
    if (product(t) >= large) break;
  }
  const valid: number[][] = [];
  const steps = [
    `작은 수를 $t$라 하면 $(a,b)$는 $(t+${h},t)$ 또는 $(t,t+${h})$이다. 두 순서에서 상수항은 $ab=t^2+${h}t$로 같다.`,
    `$a=t+${h}$이면 일차항의 계수는 $${m}t+${n}(t+${h})=${m + n}t+${n * h}$이다. 이를 나머지 두 계수와 더하면 $t(t+${k})=${total}-${m * n}-${n * h}=${large}$이다.`,
    `$b=t+${h}$이면 일차항의 계수는 $${m}(t+${h})+${n}t=${m + n}t+${m * h}$이다. 따라서 $t(t+${k})=${total}-${m * n}-${m * h}=${small}$이다.`,
    `두 경우에 같은 곱을 비교하면 된다. $t$가 커질수록 두 양의 인수가 모두 커진다. $t=1$부터 계산하면 ${trials.map((i) => `$${i}\\times ${i + k}=${product(i)}$`).join(", ")}이다. 더 큰 $t$에서는 $${large}$을 넘는다.`,
  ];
  for (const [larger, target] of [
    ["a", large],
    ["b", small],
  ] as const) {
    const t = trials.find((i) => product(i) >= target)!;
    if (product(t) === target) {
      const pair = larger === "a" ? [t + h, t] : [t, t + h];
      valid.push(pair);
      steps.push(
        `$${larger}=t+${h}$인 경우 곱이 $${target}$이 되는 것은 $t=${t}$뿐이다. $${t}+${h}=${t + h}$이므로 $(a,b)=(${pair.join(",")})$이다.`,
      );
    } else {
      steps.push(
        `$${larger}=t+${h}$인 경우에는 ${t === 1 ? `가장 작은 곱도 $${product(1)}>${target}$이므로 불가능하다.` : `$${product(t - 1)}<${target}<${product(t)}$이다. $${t - 1}$과 $${t}$ 사이에 자연수가 없으므로 불가능하다.`}`,
      );
    }
  }
  return {
    steps,
    valid: valid.sort(([a], [b]) => a - b),
    branch: valid.length === 2 ? "차의 두 부호" : "차의 한 부호만 가능",
    full: `두 순서에서 $t(t+${k})$를 각각 $${large}$, $${small}$과 비교했다.`,
    error: `두 순서의 상수항이 같으므로 일차항도 같다고 보았다.`,
  };
}

function make([
  m,
  n,
  kind,
  value,
  total,
]: (typeof givens)[number]): ReasoningCase {
  const sum = kind === "합";
  const factor = sum ? m + n : m - n,
    h = value / factor;
  const work = sum ? fromSum(m, n, h, total) : fromDifference(m, n, h, total);
  const { valid } = work;
  const answer = pairs(valid);
  return {
    parameters: { m, n, kind, value, total },
    branch: work.branch,
    content: `자연수 $a,b$에 대하여 $(${m}x+a)(${n}x+b)$와 $(${m}x+b)(${n}x+a)$를 각각 전개했다. 두 식에서 $x$의 계수의 ${kind}은 $${value}$이고, 첫째 식의 모든 계수의 합은 $${total}$이다. 가능한 $(a,b)$를 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `각 곱에서 $x$가 한 번만 나오는 항은 한 괄호의 일차항과 다른 괄호의 상수항을 곱해 얻는다. 따라서 $x$의 계수는 차례로 $${m}b+${n}a$, $${m}a+${n}b$이다.`,
      sum
        ? `두 계수를 더하면 $(${m}+${n})(a+b)=${value}$이다. 따라서 $a+b=${value}\\div ${factor}=${h}$이다.`
        : `둘째 계수에서 첫째 계수를 빼면 $(${m}-${n})(a-b)$이다. 차의 절댓값만 주어졌으므로 $|a-b|=${value}\\div ${factor}=${h}$이고 $a-b$는 $${h}$ 또는 $-${h}$이다.`,
      `첫째 식의 이차항의 계수는 $${m}\\times ${n}=${m * n}$이고 상수항은 $ab$이다. 따라서 $${m * n}+${m}b+${n}a+ab=${total}$이다.`,
      ...work.steps,
      ...valid.map(([a, b]) => {
        const first = m * b + n * a,
          second = m * a + n * b;
        return `$(${a},${b})$에서 두 일차항의 계수는 $${m}\\times ${b}+${n}\\times ${a}=${first}$, $${m}\\times ${a}+${n}\\times ${b}=${second}$이다. 따라서 $${sum ? `${first}+${second}` : `|${first}-${second}|`}=${value}$이고 첫째 식의 계수의 합도 $${m * n}+${first}+${a * b}=${total}$이다.`;
      }),
      `모든 경우에서 순서와 자연수 조건을 확인했으므로 가능한 $(a,b)$는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 일차항의 계수의 ${kind}에서 $${sum ? "a+b" : "|a-b|"}=${h}$를 얻었다.`,
        `첫째 일차항의 계수를 $${m}b+${n}a$로 구했다.`,
        `두 다항식의 ${sum ? "합" : "차"}부터 정리하여 $x$에 곱해진 $${factor}$의 출처를 보였다.`,
        `첫째 일차항의 계수를 $${m}a+${n}b$로 썼다.`,
      ),
      mark(
        work.full,
        `첫째 식의 계수의 합을 $${m * n}+${m}b+${n}a+ab$로 구했다.`,
        `첫째 곱에 $x=1$을 넣어 $(${m}+a)(${n}+b)=${total}$을 얻은 뒤 가능한 약수 쌍을 모두 비교했다.`,
        work.error,
      ),
      mark(
        `두 수가 자연수인 경우만 남겨 ${answer}에서 두 조건을 검산했다.`,
        `$a=${valid[0][0]}$일 때의 $b=${valid[0][1]}$을 구했다.`,
        `구한 수를 원래 두 곱에 넣어 직접 전개하고 세 계수를 다시 읽었다.`,
        `두 일차항만 검산하고 첫째 식의 상수항 $${valid[0][0] * valid[0][1]}$을 계수의 합에서 빠뜨렸다.`,
      ),
    ],
  };
}

export const swappedTerms = algebra({
  id: "reasoning-m3-reach-swapped-terms",
  section: "다항식의 곱셈",
  title: "상수항을 맞바꾼 두 곱",
  difficulty: "심화중",
  insight:
    "전개한 두 일차항 사이의 관계와 첫째 곱의 계수 전체에 대한 조건을 서로 다른 방법으로 읽고 두 괄호의 순서를 가려야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [left, right, kind, v, t] = read(
      content,
      figure,
      /^자연수 \$a,b\$에 대하여 \$\(([2-9]|1\d)x\+a\)\(([2-9]|1\d)x\+b\)\$와 \$\(\1x\+b\)\(\2x\+a\)\$를 각각 전개했다\. 두 식에서 \$x\$의 계수의 (합|차의 절댓값)은 \$([1-9]\d{0,2})\$이고, 첫째 식의 모든 계수의 합은 \$([1-9]\d{0,2})\$이다\. 가능한 \$\(a,b\)\$를 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const m = +left,
      n = +right,
      total = +t;
    // Bound a and b by their positive contributions to the coefficient sum.
    // Evaluate the linear coefficients from P(1)-P(-1), without factoring T.
    const found: number[][] = [];
    for (let a = 1; n * a < total; a++)
      for (let b = 1; n * a + m * b < total; b++) {
        const first = (m + a) * (n + b);
        if (first !== total) continue;
        const p = (first - (a - m) * (b - n)) / 2;
        const q = ((m + b) * (n + a) - (b - m) * (a - n)) / 2;
        if ((kind === "합" ? p + q : Math.abs(p - q)) === +v)
          found.push([a, b]);
      }
    if (!found.length)
      throw Error("두 전개식의 조건에 맞는 자연수 쌍이 없습니다.");
    return pairs(found);
  },
});
