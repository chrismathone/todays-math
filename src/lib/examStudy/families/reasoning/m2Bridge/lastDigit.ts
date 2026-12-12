import type { ReasoningCase } from "../types";
import { decimalSection, gcd, mark, medium, read } from "./common";
import { compareDecimal, decimal, digits } from "./decimals";

const products = [
  ["051", "6", 1, "지정", 3],
  ["036", "72", 1, "지정", 2],
  ["84", "3", 1, "배수", 4],
  ["0037", "3", 2, "지정", 4],
  ["41", "18", 1, "배수", 2],
  ["0013", "81", 2, "지정", 6],
  ["168", "4", 1, "이하", 7],
  ["181", "3", 2, "배수", 4],
  ["0015", "3", 3, "지정", 2],
  ["197", "81", 1, "이상", 8],
  ["018", "36", 2, "배수", 3],
  ["0007", "18", 3, "지정", 7],
] as const;

const place = ["", "첫째", "둘째", "셋째"];
const ask =
  "가능한 가장 작은 $k$와 그때의 $kx$를 구하고, 더 작은 자연수는 안 되는 이유를 설명하시오";

function make([
  prefix,
  block,
  t,
  kind,
  d,
]: (typeof products)[number]): ReasoningCase {
  const scale = 10 ** t;
  const p = 10 ** prefix.length,
    q = p * 10 ** block.length;
  const head = Number(prefix),
    whole = Number(prefix + block),
    tail = block.repeat(2);
  const num = whole - head,
    den = (q - p) / scale,
    cancel = gcd(num, den);
  const a = num / cancel,
    b = den / cancel;
  const condition =
    kind === "지정"
      ? `$${d}$이다`
      : kind === "배수"
        ? `$${d}$의 배수이다`
        : `$${d}$ ${kind}이다`;
  const fits = (end: number) =>
    end > 0 &&
    (kind === "이하"
      ? end <= d
      : kind === "이상"
        ? end >= d
        : kind === "배수"
          ? end % d === 0
          : end === d);
  const trials = [];
  for (let j = 1; j <= 10; j++) {
    const end = (a * j) % 10;
    const works = fits(end);
    trials.push({ j, end, works });
    if (works) break;
  }
  if (!trials.at(-1)?.works) throw Error("조건에 맞는 마지막 숫자가 없습니다.");
  const count = trials.length,
    k = count * b,
    product = ((count * a) / scale).toFixed(t);
  const answer = `$k=${k}$, $kx=${product}$`;
  // A smaller multiplier that satisfies the digit clue alone shows why the
  // position cannot be dropped. Strip all trailing zeroes before comparing.
  let counterexample = "";
  for (let m = 1; m < k; m++) {
    let value = (num * m) / (q / p - 1),
      unit = p;
    if (!Number.isInteger(value)) continue;
    while (unit > 1 && value % 10 === 0) {
      value /= 10;
      unit /= 10;
    }
    if (unit <= scale || !fits(value % 10)) continue;
    counterexample = `예를 들어 $k=${m}$이면 $${m}\\times\\frac{${num}}{${q - p}}=\\frac{${value}}{${unit}}=${value / unit}$이다. 끝 숫자 $${value % 10}$은 조건에 맞지만 ${place[t]} 자리 뒤에 숫자가 더 남으므로 이 값은 제외된다.`;
    break;
  }
  if (!counterexample) throw Error("끝 숫자와 자릿수가 각각 필요해야 합니다.");
  const wrong = trials[0].end;
  return {
    parameters: { prefix, block, t, kind, d },
    branch:
      prefix.length === t + 1
        ? "순환 전 한 자리를 남김"
        : "순환 전 두 자리를 남김",
    content: `순환소수 $x=${decimal(prefix, block)}$에 자연수 $k$를 곱한다. 소수점 아래 끝에 $0$을 덧붙이지 않을 때 곱은 소수점 아래 ${place[t]} 자리에서 끝나고 그 자리의 숫자는 ${condition}. ${ask}.`,
    answer,
    steps: [
      `소수점 아래 ${place[t]} 자리의 숫자를 일의 자리로 옮기기 위해 $kx$에 $${scale}$을 곱한다. $${scale}kx$가 정수이고 일의 자리 숫자가 $0$이 아니면서 주어진 조건에 맞아야 한다. 거꾸로 이 조건을 만족하는 정수를 $${scale}$로 나누면 정확히 ${place[t]} 자리에서 끝난다.`,
      `먼저 $x$에서 반복되는 부분을 없앤다. 소수점을 $${prefix.length}$자리 옮기면 $${p}x=${head}.${tail}\\ldots$이고, 순환마디 한 개만큼 더 옮기면 $${q}x=${whole}.${tail}\\ldots$이다.`,
      `소수 부분이 같으므로 두 식을 빼면 정수 부분끼리의 차만 남는다. 이 차가 약분 전 분자가 된다. 큰 식에서 작은 식을 빼면 $(${q}-${p})x=${whole}-${head}$이다. 따라서 $${q - p}x=${num}$이고 $x=\\frac{${num}}{${q - p}}$이다.`,
      counterexample,
      `$${q - p}=${scale}\\times${den}$이므로 $${scale}x=\\frac{${num}}{${den}}$이다. 분자와 분모의 최대공약수는 $${cancel}$이다. $${num}\\div${cancel}=${a}$, $${den}\\div${cancel}=${b}$이므로 $${scale}x=\\frac{${a}}{${b}}$이다.`,
      `$${scale}kx=\\frac{${a}k}{${b}}$가 정수이려면 $${a}$와 $${b}$가 서로소이므로 $k$가 $${b}$의 배수여야 한다. 반대로 $k=${b}n$으로 놓으면 $${scale}kx=${a}n$이므로 모든 자연수 $n$에 대해 정수가 된다.`,
      `$n$이 작을수록 $k$도 작으므로 $n=1$부터 차례대로 계산한다. ${trials.map(({ j, end }) => `$${a}\\times${j}=${a * j}$의 일의 자리 숫자는 $${end}$`).join(", ")}이다. 따라서 $n=${count}$일 때 처음으로 마지막 숫자 조건을 만족한다.`,
      `이때 $k=${b}\\times${count}=${k}$이다. 원래 분수에 대입하면 $kx=${k}\\times\\frac{${num}}{${q - p}}=\\frac{${count * a}}{${scale}}=${product}$이고 소수점 아래 ${place[t]} 자리의 $${(count * a) % 10}$에서 끝난다.`,
      `이보다 작은 $${b}$의 배수는 이미 모두 제외했으므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$${q}x$와 $${p}x$를 빼서 분자 $${num}$을 구하고 $${scale}x$를 기약분수 $\\frac{${a}}{${b}}$로 바꾸었다.`,
        `순환마디를 맞추기 위해 $${p}x$와 $${q}x$를 만들고 정수 부분이 각각 $${head}$, $${whole}$임을 구했다.`,
        `순환 전의 값 $\\frac{${head}}{${p}}$에 순환 부분 $\\frac{${Number(block)}}{${q - p}}$를 더해 분자 $${num}$을 얻었다.`,
        `분자를 구할 때 $${whole}$에서 $${head}$를 빼지 않았다.`,
      ),
      mark(
        `$k$가 $${b}$의 배수일 때에만 $${scale}kx$가 정수가 됨을 밝히고, 일의 자리까지 확인하여 $k=${k}$를 정했다.`,
        `$k$의 후보를 $${b}$의 양의 배수로 제한했다.`,
        `$${b}x=${(a / scale).toFixed(t)}$를 거듭 더해 끝 숫자를 살피고 $${b}$의 배수 사이에는 $${scale}kx$가 정수인 경우가 없음을 보였다.`,
        `$k=${b}$일 때 유한소수가 되지만 끝 숫자가 $${wrong}$임을 확인하지 않고 답으로 골랐다.`,
      ),
    ],
  };
}

export const lastDigit = medium({
  id: "reasoning-m2-bridge-last-digit",
  section: decimalSection,
  title: "원하는 자리에서 끝나게 하는 순환소수의 배수",
  insight:
    "끝자리를 일의 자리로 옮긴 다음 정수가 되게 하는 배수와 실제 끝 숫자가 조건에 맞는 배수를 구별해야 한다. 반복 전의 숫자를 빼서 얻은 분자가 약분과 끝 숫자 모두에 영향을 준다.",
  cases: products.map(make),
  solve(content, figure) {
    const [[x], [position, rule]] = read(
      content,
      figure,
      /순환소수 \$x=(0\.\d{1,4}\\dot\{\d\}(?:\\dot\{\d\})?)\$에 자연수 \$k\$를 곱한다/,
      /소수점 아래 끝에 \$0\$을 덧붙이지 않을 때 곱은 소수점 아래 (첫째|둘째|셋째) 자리에서 끝나고 그 자리의 숫자는 (\$[1-9]\$(?:의 배수| 이하| 이상)?)이다/,
      ask,
    );
    const parsed = digits(x),
      scale = 10 ** place.indexOf(position);
    const a = Number(rule.match(/\d/)![0]);
    // The unreduced denominator has at most six digits and is a multiple
    // of scale. Increasing scale*k by ten such denominators preserves both
    // integrality and the units digit. Extra places could only end in zero.
    // Eight digits bracket at most one integer for each k. The two integer
    // products below stay below 10^15. Long division certifies equality.
    if (place.indexOf(position) > parsed.prefix.length)
      throw Error("자릿수 조건과 맞지 않습니다.");
    const floor = Number((parsed.prefix + parsed.block.repeat(8)).slice(0, 8));
    const limit = 10 ** (parsed.prefix.length + parsed.block.length + 1);
    for (let k = 1; k * scale <= limit; k++) {
      const units = k * scale,
        n = Math.floor((floor * units) / 100_000_000) + 1;
      if (n * 100_000_000 >= (floor + 1) * units) continue;
      const last = n % 10;
      if (
        !last ||
        (rule.includes("이하")
          ? last > a
          : rule.includes("이상")
            ? last < a
            : rule.includes("배수")
              ? last % a !== 0
              : last !== a)
      )
        continue;
      if (compareDecimal(n, units, parsed) === 0)
        return `$k=${k}$, $kx=${(n / scale).toFixed(place.indexOf(position))}$`;
    }
    throw Error("마지막 자리 조건을 만족하는 배수가 없습니다.");
  },
});
