import type { ReasoningCase } from "../types";
import { averages, less, mark, medium, ratio, read, signed } from "./common";

const records = [
  ["자연수", 5, false, 10.5, 11, true, false],
  ["자연수", 7, false, 16, 16.5, false, true],
  ["자연수", 7, true, 20.25, 20.75, true, true],
  ["자연수", 9, true, 8.8, 9.2, false, false],
  ["홀수", 9, false, 18.5, 19.5, true, false],
  ["홀수", 5, false, 22.5, 23.5, false, true],
  ["홀수", 9, true, 12.6, 13.2, true, true],
  ["홀수", 7, true, 10.5, 11.5, false, false],
  ["짝수", 7, false, 27, 28, true, true],
  ["짝수", 9, false, 34, 34.75, false, true],
  ["짝수", 7, true, 23.5, 24.25, true, false],
  ["짝수", 9, true, 29.6, 30.4, false, true],
] as const;

function make([
  kind,
  n,
  twice,
  lo,
  hi,
  left,
  right,
]: (typeof records)[number]): ReasoningCase {
  const dist = kind === "자연수" ? 1 : 2,
    half = (n - 1) / 2,
    h = dist * half;
  const op = twice ? "+" : "-",
    sign = twice ? 1 : -1,
    count = n + sign;
  const a = less(left),
    b = less(right),
    lower = lo * count,
    upper = hi * count;
  const missing = twice ? "두 번 적은 수" : "빠뜨린 수";
  const candidates = Array.from({ length: n }, (_, i) => -h + i * dist);
  if (!Number.isInteger(lower) || !Number.isInteger(upper))
    throw Error("평균의 양 끝에 자료 수를 곱한 값을 확인하세요.");
  const centres: number[] = [];
  for (
    let x = Math.ceil((lower - h + Number(!left)) / count);
    x * count <= upper + h - Number(!right);
    x++
  )
    if (x > h && (dist === 1 || x % 2 === Number(kind === "홀수")))
      centres.push(x);
  const steps = [
    `적으려던 수는 모두 $${n}$개로 홀수 개이고 이웃한 두 수의 차가 $${dist}$이다. 가운데 수를 $x$라 하면 양쪽에 $(${n}-1)\\div2=${half}$개씩 있다. 가운데에서 같은 칸 수만큼 떨어진 두 수의 합은 항상 $2x$이므로 원래 합은 $${half}\\times 2x+x=${n}x$이다.`,
    `${missing}를 $x+t$로 놓는다. 가운데에서 가장 먼 수까지의 차는 $${half}\\times${dist}=${h}$이므로 $t$는 $${candidates.join(",")}$ 중 하나이다. 적힌 수의 개수는 $${n}${op}1=${count}$이다. 평균 $y$에 이 개수를 곱한 값이 적힌 수의 합이므로 $${count}y=${n}x${op}(x+t)=${count}x${op}t$이다.`,
    `평균의 범위에 양수 $${count}$을 곱하면 $${lo}\\times${count}=${lower}$, $${hi}\\times${count}=${upper}$이므로 $${lower}${a}${count}y${b}${upper}$이다. 한편 $-${h}\\le t\\le ${h}$이므로 $${count}x-${h}\\le ${count}y\\le ${count}x+${h}$이다.`,
    `두 범위를 함께 만족하려면 $${lower}${a}${count}x+${h}$이고 $${count}x-${h}${b}${upper}$이어야 한다. 따라서 $${lower}-${h}${a}${count}x${b}${upper}+${h}$이고, 양수 $${count}$으로 나누면 $${ratio(lower - h, count)}${a}x${b}${ratio(upper + h, count)}$이다.`,
    `$x$는 $${h}$보다 큰 ${kind === "자연수" ? "자연수" : kind}여야 처음 수가 양수가 된다. 이 범위에서 가능한 가운데 수는 $${centres.join(",")}$뿐이다. 각 경우에 $t$가 실제로 허용되는 값인지 다시 확인한다.`,
  ];
  const pairs: string[] = [];
  for (const x of centres) {
    const base = count * x,
      value = sign === 1 ? lower - base : base - upper,
      top = sign === 1 ? upper - base : base - lower;
    const l = twice ? left : right,
      r = twice ? right : left;
    const keep = candidates.filter(
      (t) => t >= value + Number(!l) && t <= top - Number(!r),
    );
    const original = candidates.map((t) => x + t);
    steps.push(
      `$x=${x}$이면 원래 수는 $${original.join(",")}$이다. $${count}\\times${x}=${base}$이므로 $${lower}${a}${base}${op}t${b}${upper}$이다. 각 변에서 $${base}$을 빼면 $${lower - base}${a}${twice ? "" : "-"}t${b}${upper - base}$이다. ${twice ? "" : "각 변에 $-1$을 곱하면 두 부등호가 뒤집힌다. "}따라서 $${value}${less(l)}t${less(r)}${top}$이고 처음의 $t$ 목록에서 ${keep.length ? `$${keep.join(",")}$만 남는다` : "남는 수가 없다"}.`,
    );
    for (const t of keep) {
      const number = x + t,
        sum = n * x + sign * number;
      pairs.push(`$(${x},${number})$`);
      steps.push(
        `$t=${t}$이면 ${missing}는 $${x}${t === 0 ? "+0" : signed(t)}=${number}$이다. 실제로 적힌 수의 합은 $${n}\\times${x}${op}${number}=${sum}$이고 $${lower}${a}${sum}${b}${upper}$이다. 따라서 평균은 $y=${sum}\\div${count}=${ratio(sum, count)}$이고 주어진 범위에 든다.`,
      );
    }
  }
  const answer = pairs.join(", "),
    x = centres[0];
  return {
    parameters: { kind, n, twice, lo, hi, left, right },
    branch: twice ? "한 수를 두 번 기록" : "한 수를 제외하고 기록",
    content: `연속하는 ${kind === "자연수" ? "자연수" : "양의 " + kind} $${n}$개를 한 번씩 적으려다가 그중 한 수만 ${twice ? "두 번 적었다" : "빠뜨렸다"}. 적힌 수들의 평균을 $y$라 하면 $${lo}${a}y${b}${hi}$이다. 적으려던 수들의 가운데 수와 ${missing}를 순서쌍으로 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      ...steps,
      `가운데 수와 그때의 기록을 빠짐없이 조사했으므로 가능한 순서쌍은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `간격 $${dist}$와 개수 $${n}$을 반영해 원래 합을 $${n}x$, 실제 합을 $${count}x${op}t$로 나타내고 $t$의 범위를 정했다.`,
        `가운데 수 $x$를 기준으로 처음 수와 마지막 수를 $x-${h}$, $x+${h}$로 나타냈다.`,
        `첫 수를 $z$로 놓고 $${n}$개를 모두 더해 $${n}z+${n * h}$에서 ${missing}를 ${twice ? "더했다" : "뺐다"}.`,
        `실제로는 $${count}$개인데 평균에 처음 개수 $${n}$을 곱했다.`,
      ),
      mark(
        `평균 조건을 $${lower}${a}${count}y${b}${upper}$로 바꾸고 가운데 수 $${centres.join(",")}$ 외에는 불가능함을 보였다.`,
        `$${count}y$가 $${count}x$와 많아야 $${h}$만큼 다름을 알아냈다.`,
        `목록 $${candidates.join(",")}$에서 $t$를 하나씩 골라 $${lower}${a}${count}x${op}t${b}${upper}$를 만족하는 가운데 수를 찾았다.`,
        `기록에서 달라진 한 수의 영향을 무시하고 가운데 수가 반드시 $${lo}${a}x${b}${hi}$를 만족해야 한다고 보았다.`,
      ),
      mark(
        `가운데 수마다 원래 간격 $${dist}$에 맞는 수를 추리고 ${pairs[0]} 등 모든 경우의 실제 합과 개수를 확인했다.`,
        `$x=${x}$일 때 원래 수를 $${x - h}$부터 $${x + h}$까지 바르게 나열했다.`,
        `가운데 수마다 원래 합에서 각 수를 한 번씩 ${twice ? "더한" : "뺀"} 뒤 가능한 합을 $${lower}$, $${upper}$와 직접 비교했다.`,
        `$x=${x}$일 때 끝값 $${lower}$에서의 등호를 반대로 적용해 합의 범위를 잘못 정했다.`,
      ),
    ],
  };
}

export const recordedMean = medium({
  id: "reasoning-m2-reach-recorded-mean",
  section: averages,
  title: "한 수의 기록이 달라진 평균",
  insight:
    "바뀐 기록 하나가 평균을 얼마나 움직일 수 있는지 알아야 가운데 수의 범위를 좁힐 수 있다. 그 범위에서도 원래 수들의 간격과 평균의 등호가 맞아야 한다.",
  cases: records.map(make),
  solve(content, figure) {
    const [[type, size, action], [min, l, r, max], [term]] = read(
      content,
      figure,
      /연속하는 (자연수|양의 홀수|양의 짝수) \$([3579])\$개를 한 번씩 적으려다가 그중 한 수만 (두 번 적었다|빠뜨렸다)/,
      /적힌 수들의 평균을 \$y\$라 하면 \$([1-9]\d?(?:\.\d{1,2})?)(<|\\le )y(<|\\le )([1-9]\d?(?:\.\d{1,2})?)\$이다/,
      /적으려던 수들의 가운데 수와 (빠뜨린 수|두 번 적은 수)를 순서쌍으로 모두 구하고 그 이유를 설명하시오/,
    );
    const twice = action === "두 번 적었다",
      n = Number(size);
    const low = Math.round(Number(min) * 100),
      high = Math.round(Number(max) * 100);
    if ((term === "두 번 적은 수") !== twice || low >= high)
      throw Error("기록 방식이나 평균 조건이 맞지 않습니다.");
    // The smallest number cannot exceed the mean. Try each actual list,
    // physically omit/duplicate one member, then compare in hundredths.
    const answers: string[] = [];
    for (let start = 1; 100 * start <= high; start++) {
      if (type !== "자연수" && start % 2 !== Number(type === "양의 홀수"))
        continue;
      const original = Array.from(
        { length: n },
        (_, i) => start + i * (type === "자연수" ? 1 : 2),
      );
      for (const chosen of original) {
        const list = twice
          ? [...original, chosen]
          : original.filter((v) => v !== chosen);
        const sum = list.reduce((acc, v) => acc + 100 * v, 0);
        if (
          sum < low * list.length + Number(l === "<") ||
          sum > high * list.length - Number(r === "<")
        )
          continue;
        answers.push(`$(${original[(n - 1) / 2]},${chosen})$`);
      }
    }
    if (!answers.length) throw Error("평균 조건에 맞는 기록이 없습니다.");
    return answers.join(", ");
  },
});
