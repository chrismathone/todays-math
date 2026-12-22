import { gcd } from "../middle/shared";
import { list, mark, medium, read } from "../m1Medium/shared";
import { range, requireList } from "../g5Depth/common";
import type { ReasoningCase } from "../types";

// Whether the printed count is outside the first class, that count,
// the reported relative frequency and the exact second-class fraction.
const givens: readonly [boolean, number, number, number, number][] = [
  [false, 14, 0.4, 1, 4],
  [false, 5, 0.2, 3, 5],
  [false, 7, 0.3, 1, 4],
  [false, 6, 0.3, 2, 3],
  [false, 18, 0.5, 2, 5],
  [false, 10, 0.3, 3, 8],
  [true, 18, 0.6, 3, 8],
  [true, 7, 0.7, 1, 5],
  [true, 5, 0.8, 1, 5],
  [true, 11, 0.5, 1, 4],
  [true, 8, 0.8, 1, 8],
  [true, 18, 0.6, 1, 8],
];

const people = (ns: number[]) => ns.map((n) => `$${n}$명`).join(", ");

function make([
  outside,
  count,
  rounded,
  num,
  den,
]: (typeof givens)[number]): ReasoningCase {
  const percent = Math.round(100 * rounded);
  const p = percent - 5,
    q = percent + 5;
  const low = outside ? 100 - q : p,
    high = outside ? 100 - p : q;
  const start = outside
    ? Math.ceil((100 * count) / high)
    : Math.floor((100 * count) / high) + 1;
  const end = outside
    ? Math.ceil((100 * count) / low) - 1
    : Math.floor((100 * count) / low);
  const totals = range(start, end).filter((n) => n % den === 0);
  const frac = `\\frac{${num}}{${den}}`;
  const check = (r: number, n: number) => {
    const v = (r * n) / 100;
    return `$${r / 100}\\times${n}=${v}${v === count ? "" : v < count ? `<${count}` : `>${count}`}$`;
  };
  const results: number[] = [];
  const trials = totals.map((n) => {
    const second = (n / den) * num,
      first = outside ? n - count : count;
    const third = n - first - second;
    const text = `전체가 $${n}$명이면 첫째 계급의 도수는 $${outside ? `${n}-${count}=` : ""}${first}$명이고, 둘째 계급의 도수는 $${n}\\times${frac}=${n / den}${num > 1 ? `\\times${num}=${second}` : ""}$명이다.`;
    if (third < 0)
      return `${text} 두 도수만으로도 $${first}+${second}=${first + second}>${n}$이므로 불가능하다.`;
    results.push(third);
    return `${text} 셋째 계급의 도수는 $${n}-${first}-${second}=${n - first}-${second}=${third}$명이다. 실제로 $${p / 100}\\times${n}=${(p * n) / 100}\\le ${first}<${(q * n) / 100}=${q / 100}\\times${n}$이므로 첫째 계급의 반올림 결과도 맞는다.`;
  });
  const answer = people(requireList(results).sort((a, b) => a - b));
  const last = totals[totals.length - 1];
  const bound = outside
    ? `첫째 계급에 들지 않은 $${count}$명의 비중은 전체의 비중 $1$에서 첫째 계급의 비중을 뺀 값이다. 따라서 $1-${q / 100}=${low / 100}$ 초과 $1-${p / 100}=${high / 100}$ 이하이다. 빼는 수가 작을수록 차가 크므로 작은 쪽 끝은 빠지고 큰 쪽 끝은 들어간다.`
    : `첫째 계급의 도수는 $${count}$명이므로 이 수는 전체 인원에 $${low / 100}$를 곱한 값 이상, $${high / 100}$를 곱한 값 미만이다.`;
  return {
    parameters: { outside, count, rounded, num, den },
    branch: outside
      ? "첫째 계급 밖의 인원으로 경계를 뒤집음"
      : "첫째 계급의 도수로 경계를 정함",
    content: `전시관의 관람객을 관람 시간에 따라 세 계급으로 나누었다. 첫째 계급에 ${outside ? "들지 않은" : "든"} 관람객은 $${count}$명이다. 첫째 계급의 상대도수를 소수 둘째 자리에서 반올림하면 $${rounded}$이고, 둘째 계급의 상대도수는 정확히 $${frac}$이다.\n\n셋째 계급의 도수로 가능한 값을 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `첫째 계급의 상대도수는 그 계급의 도수를 전체 관람객 수로 나눈 값이다. 반올림해서 $${rounded}$이 되려면 실제로는 $${rounded}-0.05=${p / 100}$ 이상 $${rounded}+0.05=${q / 100}$ 미만이어야 한다. 위쪽 끝은 반올림하면 소수 첫째 자리의 숫자가 하나 더 커지므로 제외한다.`,
      bound,
      `전체 인원이 늘어나면 일정한 $${count}$명이 차지하는 비중은 작아진다. 이 비중이 $${high / 100}$ ${outside ? "이하가" : "미만이"} 되려면 전체의 $${high / 100}$배가 $${count}$보다 ${outside ? "크거나 같아야" : "커야"} 한다. ${check(high, start - 1)}, ${check(high, start)}이므로 전체는 적어도 $${start}$명이다.`,
      `같은 비중이 $${low / 100}$ ${outside ? "초과가" : "이상이"} 되려면 전체의 $${low / 100}$배가 $${count}$보다 ${outside ? "작아야" : "작거나 같아야"} 한다. ${check(low, end)}, ${check(low, end + 1)}이므로 전체는 많아도 $${end}$명이다.`,
      `둘째 계급의 도수는 전체 인원에 $${frac}$을 곱한 값으로 정수이다. 이 분수는 기약분수이므로 전체는 $${den}$의 배수이다. $${totals[0] - den}<${start}$이고 $${last + den}>${end}$이므로 이 범위에서 가능한 배수는 ${list(totals)}뿐이다.`,
      ...trials,
      `남은 경우마다 세 도수는 모두 음이 아닌 정수이고 합이 전체 인원과 같다. 각 계급에 이 인원만큼 배정하면 되므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `첫째 계급의 반올림 범위에서 $${count}$명의 비중이 $${low / 100}$ ${outside ? "초과" : "이상"} $${high / 100}$ ${outside ? "이하" : "미만"}임을 구했다.`,
        `반올림 전 상대도수의 범위에 $${p / 100}$이 포함됨을 설명했다.`,
        `전체를 기준으로 첫째 계급의 도수와 나머지 두 도수의 합을 비교하여 $${count}$명의 비중을 두 경계 $${low / 100}$와 $${high / 100}$에서 각각 따졌다.`,
        `$${q / 100}$도 반올림하면 $${rounded}$이 된다고 보았다.`,
      ),
      mark(
        `전체가 $${start}$명에서 $${end}$명 사이임을 보이고 둘째 계급의 도수가 정수인 경우를 ${people(totals)}으로 좁혔다.`,
        `둘째 계급의 정확한 상대도수로부터 전체가 $${den}$의 배수임을 밝혔다.`,
        `전체를 $${den}$명씩 늘려 가며 $${count}$명의 비중이 범위 안으로 들어오는 곳과 벗어나는 곳을 찾았다.`,
        `도수는 정수여야 하는데도 $${frac}$을 곱한 값을 반올림해서 썼다.`,
      ),
      mark(
        `세 도수의 합과 첫째 계급의 반올림을 검산하여 ${answer}이 가능함을 보였다.`,
        `전체 $${totals[0]}$명인 경우의 둘째 계급의 도수 $${(totals[0] * num) / den}$명을 구했다.`,
        `셋째 계급의 도수 후보를 정한 뒤 둘째 계급의 상대도수 $${frac}$와 ${outside ? "첫째 계급 밖의" : "첫째 계급의"} $${count}$명으로 전체를 복원하여 대조했다.`,
        `$${count}$명을 ${outside ? "첫째 계급의 도수로" : "둘째와 셋째 계급의 도수의 합으로"} 잘못 읽었다.`,
      ),
    ],
  };
}

export const roundedShare = medium({
  id: "reasoning-m1-statistics-rounded-share",
  section: "상대도수",
  title: "관람 시간에 따른 세 계급",
  insight:
    "첫째 계급의 반올림 전 비중을 해석하고 전체 인원이 변할 때 그 비중이 달라지는 방향을 찾아야 한다. 둘째 계급의 정확한 비중으로 정수인 도수를 골라야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [how, f, r, a, b] = read(
      content,
      figure,
      /^전시관의 관람객을 관람 시간에 따라 세 계급으로 나누었다\. 첫째 계급에 (들지 않은|든) 관람객은 \$([1-9]\d?)\$명이다\. 첫째 계급의 상대도수를 소수 둘째 자리에서 반올림하면 \$0\.([1-9])\$이고, 둘째 계급의 상대도수는 정확히 \$\\frac\{([1-9])\}\{([2-9])\}\$이다\.\n\n셋째 계급의 도수로 가능한 값을 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const count = Number(f),
      num = Number(a),
      den = Number(b);
    if (num >= den || gcd(num, den) !== 1)
      throw Error("둘째 상대도수는 진분수인 기약분수로 적습니다.");
    const hits: number[] = [];
    // Either the first share or its complement is count / n. Both are
    // at least 0.05 for these nonzero one-place reports below 1.
    for (let n = count; n <= 20 * count; n++) {
      const first = how === "든" ? count : n - count;
      const second = (n * num) / den;
      const rest = n - first - second;
      if (!Number.isInteger(second) || rest < 0) continue;
      // Integer division at the actual hundredths place, without
      // floating-point error at a tie.
      const hundredths = Math.floor((100 * first) / n);
      if (Math.floor((hundredths + 5) / 10) === Number(r)) hits.push(rest);
    }
    return people(requireList(hits).sort((x, y) => x - y));
  },
});
