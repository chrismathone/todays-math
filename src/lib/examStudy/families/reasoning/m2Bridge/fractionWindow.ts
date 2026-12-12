import type { ReasoningCase } from "../types";
import { decimalSection, fraction, gcd, mark, medium, read } from "./common";
import { compareDecimal, decimal, digits } from "./decimals";

// Both endpoints are reduced at the prescribed denominator. Each inequality
// therefore matters separately, even after imposing the coprimality condition.
const intervals = [
  [33, "", "24", true, true, "", "39"],
  [18, "2", "7", false, false, "7", "2"],
  [22, "4", "09", true, false, "7", "72"],
  [36, "47", "2", false, true, "69", "4"],
  [44, "29", "54", true, true, "43", "18"],
  [27, "", "148", false, false, "", "370"],
  [54, "7", "592", true, false, "8", "703"],
  [108, "60", "185", false, true, "67", "592"],
  [90, "4", "1", true, true, "4", "7"],
  [66, "2", "57", false, false, "3", "78"],
  [99, "", "86", true, false, "", "91"],
  [88, "647", "72", false, true, "738", "63"],
] as const;

const ask =
  "조건을 만족하는 분수를 모두 구하고, 다른 분수가 없는 이유를 설명하시오";

function convert(prefix: string, block: string, letter: string, d: number) {
  const x = decimal(prefix, block),
    p = 10 ** prefix.length,
    q = 10 ** block.length;
  const a = Number(prefix),
    b = Number(prefix + block),
    num = b - a,
    den = p * (q - 1);
  const common = gcd(num, den),
    value = num / common;
  if (den / common !== d) throw Error("끝값에서 기약분모를 확인하세요.");
  const tail = block.repeat(2);
  const before = p === 1 ? letter : `${p}${letter}`;
  const work = `$${letter}=${x}$로 놓는다. $${before}=${a}.${tail}\\ldots$이고 $${p * q}${letter}=${b}.${tail}\\ldots$이므로 빼면 $(${p * q}-${p})${letter}=${b}-${a}$이다. $${p * q}-${p}=${den}$, $${b}-${a}=${num}$이므로 $${den}${letter}=${num}$이고 $${letter}=\\frac{${num}}{${den}}$${common === 1 ? "이다." : `이다. $${num}\\div${common}=${value}$, $${den}\\div${common}=${d}$이므로 $${letter}=${fraction(value, d)}$이다.`}`;
  return { value, work, x, den, common };
}

function make([
  d,
  a,
  b,
  left,
  right,
  c,
  e,
]: (typeof intervals)[number]): ReasoningCase {
  const lo = convert(a, b, "x", d),
    hi = convert(c, e, "y", d);
  const l = left ? "\\le" : "<",
    r = right ? "\\le" : "<";
  const first = lo.value + Number(!left),
    last = hi.value - Number(!right);
  const all = Array.from({ length: last - first + 1 }, (_, i) => first + i);
  const keep = all.filter((m) => gcd(m, d) === 1),
    reject = all.filter((m) => gcd(m, d) > 1);
  const primes: number[] = [];
  let rest: number = d;
  for (let p = 2; rest > 1; p++)
    while (rest % p === 0) {
      primes.push(p);
      rest /= p;
    }
  const factors = [...new Set(primes)];
  const answer = keep.map((m) => `$${fraction(m, d)}$`).join(", ");
  const comparison = `${lo.value}${l} m${r} ${hi.value}`;
  return {
    parameters: { d, a, b, left, right, c, e },
    branch:
      left && right
        ? "양 끝을 모두 포함"
        : !left && !right
          ? "양 끝을 모두 제외"
          : left
            ? "작은 끝만 포함"
            : "큰 끝만 포함",
    content: `기약분수 $\\frac{m}{${d}}$에 대하여 $${lo.x}${l}\\frac{m}{${d}}${r}${hi.x}$이다. ${ask}.`,
    answer,
    steps: [
      `끝없이 이어지는 소수를 몇 자리에서 끊으면 끝값과 같은 분수를 놓칠 수 있다. 순환하지 않는 자리까지 옮긴 식과 순환마디 한 개를 더 옮긴 식을 빼서 두 끝값을 정확히 구한다.`,
      lo.work,
      hi.work,
      `순환마디의 자릿수만큼 $9$를 쓰고 그 뒤에 순환하지 않는 자릿수만큼 $0$을 쓴 분모가 각각 $${lo.den}$, $${hi.den}$이다. 두 끝값을 모두 분모가 $${d}$인 분수로 나타냈으므로 세 수에 양수 $${d}$를 곱하면 $${comparison}$이다.`,
      `작은 끝 $${lo.value}$는 ${left ? "등호가 있으므로 포함하고" : "등호가 없으므로 제외하고"} 큰 끝 $${hi.value}$는 ${right ? "등호가 있으므로 포함한다" : "등호가 없으므로 제외한다"}. 따라서 분자가 될 수 있는 정수는 $${all.join(",")}$이다.`,
      `$${d}=${primes.join("\\times")}$이므로 분모의 소인수는 ${factors.map((p) => `$${p}$`).join(", ")}뿐이다. ${reject.map((m) => `$${m}$과 $${d}$의 최대공약수는 $${gcd(m, d)}$`).join(", ")}이므로 이 수들을 분자로 쓰면 약분이 가능해 조건에 맞지 않는다.`,
      `남은 분자 $${keep.join(",")}$ 중 어느 것도 $${d}$의 소인수로 나누어떨어지지 않는다. 이들은 모두 $${comparison}$을 만족하고 분모가 그대로 $${d}$인 기약분수를 만든다.`,
      `따라서 조건에 맞는 분수는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 순환소수의 소수 부분을 맞추어 $${lo.den}x$, $${hi.den}y$의 정숫값을 구하고 양 끝을 $${fraction(lo.value, d)}$, $${fraction(hi.value, d)}$로 나타냈다.`,
        `작은 끝을 분수로 나타낼 때 약분 전 분모 $${lo.den}$를 구하고 정수 부분끼리의 차를 계산했다.`,
        `분모를 $${d}$로 고정하고 나눗셈의 나머지가 되풀이되는지 확인하여 분자 $${lo.value}$, $${hi.value}$가 각각 두 끝값을 만든다고 증명했다.`,
        a.length
          ? `작은 끝의 처음 $${a.length}$자리도 순환한다고 보고 분모에서 $0$을 빠뜨렸다.`
          : `처음부터 반복되는 $${b.length}$자리를 유한소수로 보고 분모에 $${10 ** b.length}$을 썼다.`,
      ),
      mark(
        `두 부등호에 맞는 정수 $${first}$부터 $${last}$까지를 모두 조사하고 제외되는 수가 $${reject.join(",")}$인 이유를 밝혔다.`,
        `양 끝의 등호를 구분하여 분자 후보가 $${all.join(",")}$임을 구했다.`,
        `$${d}$보다 작은 자연수 중 $${d}$와 서로소인 수를 먼저 골라 작은 것부터 나열하고 $${comparison}$에 맞는 수만 남겼다.`,
        `$${fraction(reject[0], d)}$로 약분되는 $\\frac{${reject[0]}}{${d}}$도 범위에 든다는 이유로 기약분수에 포함했다.`,
      ),
    ],
  };
}

export const fractionWindow = medium({
  id: "reasoning-m2-bridge-fraction-window",
  section: decimalSection,
  title: "순환소수로 나타낸 두 경계와 기약분수",
  insight:
    "양 끝을 정확한 분수로 바꾸어 등호에 따라 정수인 분자의 범위를 정해야 한다. 범위 안에서도 약분되어 분모가 달라지는 수는 걸러야 한다.",
  cases: intervals.map(make),
  solve(content, figure) {
    const [[den, a, l, r, b]] = read(
      content,
      figure,
      /기약분수 \$\\frac\{m\}\{([1-9]\d{0,2})\}\$에 대하여 \$(0\.[^$]{1,20})(\\le|<)\\frac\{m\}\{\1\}(\\le|<)(0\.[^$]{1,20})\$이다/,
      ask,
    );
    const low = digits(a),
      high = digits(b),
      n = Number(den);
    const answers = [];
    for (let i = 1; i < n; i++) {
      if (gcd(i, n) > 1) continue;
      const x = compareDecimal(i, n, low),
        y = compareDecimal(i, n, high);
      if ((x > 0 || (!x && l === "\\le")) && (y < 0 || (!y && r === "\\le")))
        answers.push(`$\\frac{${i}}{${n}}$`);
    }
    if (!answers.length)
      throw Error("두 끝값 사이에 조건을 만족하는 기약분수가 없습니다.");
    return answers.join(", ");
  },
});
