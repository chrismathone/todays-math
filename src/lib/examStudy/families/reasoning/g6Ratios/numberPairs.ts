import { gcd } from "@/lib/elementary/math";
import { printed } from "../g6Depth/print";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { range, readPrompt, requireResults } from "../upper/shared";

type Labels = [low: number, high: number, first: number, second: number];
const rounds: Labels[] = [
  [2, 18, 6, 12],
  [4, 27, 8, 12],
  [8, 36, 10, 15],
  [18, 64, 9, 12],
  [2, 27, 4, 12],
  [4, 18, 6, 9],
  [9, 32, 12, 16],
  [9, 50, 6, 10],
  [4, 30, 6, 15],
  [6, 49, 6, 14],
  [8, 30, 12, 15],
  [15, 42, 10, 12],
];

function numberPairs([low, high, first, second]: Labels): ReasoningCase {
  const reduce = gcd(first, second);
  const p = first / reduce,
    q = second / reduce;
  // Group ratios sharing labels. Each chain here uses at most four
  // numbers, so every overlap can be explained explicitly.
  const start = low / p,
    end = high / q;
  const scales = range(start, end);
  const next = new Map(scales.map((m) => [m * p, m * q]));
  const ends = new Set(next.values());
  const chains = [...next.keys()]
    .filter((x) => !ends.has(x))
    .map((x) => {
      const labels = [x];
      while (next.has(x)) {
        x = next.get(x)!;
        labels.push(x);
      }
      return labels;
    });
  const pairs = chains.filter((v) => v.length === 2);
  const threes = chains.filter((v) => v.length === 3);
  const fours = chains.filter((v) => v.length === 4);
  const ratio = (x: number) => `$${x}:${next.get(x)}$`;
  const show = (list: number[]) =>
    [...list]
      .sort((a, b) => a - b)
      .map(ratio)
      .join(", ");
  const forced = [
    ...pairs.map((v) => v[0]),
    ...fours.flatMap((v) => [v[0], v[2]]),
  ];
  const example = [...forced, ...threes.map((v) => v[0])];
  const size = example.length;
  const [one, middle] = threes[0];
  const answer = `최대 $${size}$개, 반드시 쓰는 비 ${show(forced)}`;
  const addends = [pairs.length, threes.length, ...fours.map(() => 2)];
  const proof = scales.map(
    (s) =>
      `$${p}\\times${s}=${s * p}$, $${q}\\times${s}=${s * q}$이므로 ${ratio(p * s)}`,
  );
  return printed({
    parameters: { low, high, first, second },
    branch: fours.length
      ? "네 수에서 가운데 비를 포기하는 경우"
      : threes.length > 1
        ? "공유하는 수가 여러 곳에 있는 경우"
        : "한 수가 두 비에 쓰이는 경우",
    content: `$${low}$부터 $${high}$까지의 자연수 중에서 골라 비를 만든다. 만든 비의 비율은 모두 $${first}:${second}$의 비율과 같아야 한다. 한 비에 쓴 수는 다른 비에 쓸 수 없다.\n\n비를 몇 개까지 적을 수 있는지 구하시오. 그만큼 적을 때 어떤 방법을 택해도 꼭 들어가는 비를 모두 쓰고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `어느 비의 후항이 다른 비의 전항으로도 쓰이면 두 비를 함께 적을 수 없다. 그런 비를 모두 찾으려면 먼저 한 개씩 따로 만들 수 있는 비를 빠짐없이 구해야 한다.`,
      `두 항의 최대공약수는 $${reduce}$이다. $${first}\\div${reduce}=${p}$, $${second}\\div${reduce}=${q}$이고 $${p}$와 $${q}$의 공약수는 $1$뿐이다. 비율이 같은 자연수의 비는 가장 간단히 하면 모두 $${p}:${q}$이므로 이 두 수에 같은 자연수를 곱해서 얻는다.`,
      `전항이 더 작으므로 전항은 적어도 $${low}$이고 후항은 많아야 $${high}$이다. $${low}\\div${p}=${start}$, $${high}\\div${q}=${end}$이므로 곱할 수는 $${start}$부터 $${end}$까지이다. $${p}\\times${start - 1}=${low - p}<${low}$이고 $${q}\\times${end + 1}=${high + q}>${high}$이다.`,
      ...range(0, Math.ceil(proof.length / 3) - 1).map(
        (i) => `${proof.slice(i * 3, i * 3 + 3).join("이고, ")}이다.`,
      ),
      `이 중 ${show(pairs.map((v) => v[0]))}에 쓰인 수는 다른 어느 비에도 나오지 않는다. 이 비들을 하나라도 빠뜨리면 다른 수를 건드리지 않고도 그 비를 더 적을 수 있으므로 최대한 적을 때는 이 $${pairs.length}$개가 모두 필요하다.`,
      ...threes.map(
        ([a, b]) =>
          `${ratio(a)}와 ${ratio(b)}는 $${b}$를 함께 쓰므로 많아야 한 개만 적는다. 여기에 쓰인 세 수는 이 밖의 다른 비에 나오지 않으므로 둘 중 어느 쪽을 택해도 된다. 따라서 이 두 비 중 꼭 들어가는 비는 없다.`,
      ),
      ...fours.map(
        ([a, b, c]) =>
          `${ratio(a)}, ${ratio(b)}, ${ratio(c)}에는 서로 다른 수가 $4$개뿐이므로 많아야 $4\\div2=2$개를 적는다. 가운데 ${ratio(b)}를 쓰면 $${b}$와 $${c}$를 모두 써서 양쪽 비를 다 잃는다. 양쪽의 ${ratio(a)}와 ${ratio(c)}는 함께 쓸 수 있으므로 두 개를 적으려면 이 두 비가 꼭 필요하다.`,
      ),
      `서로 다른 무리는 수를 공유하지 않는다. 어느 무리에서든 덜 적은 것을 다른 무리에서 더 적어 메울 수 없으므로 많아야 $${addends.join("+")}=${size}$개이다.`,
      `실제로 ${show(example)}를 적으면 $${low}$부터 $${high}$까지의 수 중 서로 다른 $${size}\\times2=${2 * size}$개만 쓴다. 위에서 확인한 대로 모든 비의 두 항이 $${p}$와 $${q}$의 같은 배이므로 처음 비와 비율이 같다. ${ratio(one)} 대신 ${ratio(middle)}를 적어도 개수는 그대로이다.`,
      `따라서 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `처음 비를 $${p}:${q}$로 고쳐 두 항에 함께 곱할 자연수를 $${start}$부터 $${end}$까지로 좁히고 빠짐없이 비를 구한다.`,
        partial: `처음 비를 $${p}:${q}$로 고치고 ${ratio(low)}를 찾았으나 곱할 수의 범위를 정하지 못한다.`,
        alternative: `전항을 $${low}$부터 하나씩 늘려 그 수를 $${first}$로 나누고 $${second}$를 곱한 후항이 $${high}$ 이하의 자연수인 경우만 남긴다.`,
        error: `처음 두 항의 자연수 배만 써서 $${p}:${q}$의 모든 배를 검토하지 않는다.`,
      },
      {
        full: `같은 수를 공유하는 비를 모으고 ${fours.length ? `${ratio(fours[0][1])}를 고르면 양옆의 비를 모두 잃음을 보여` : `$${middle}$를 쓸 수 있는 두 비 중 하나만 골라야 함을 보여`} $${size}$개를 넘길 수 없음을 설명한다.`,
        partial: `${ratio(one)}와 ${ratio(middle)}를 함께 쓸 수 없음을 파악하나 무리별로 가능한 개수를 구하지 못한다.`,
        alternative: `같은 수로 이어진 비마다 서로 다른 수의 개수를 세어 두 개씩만 쓸 수 있음을 보이고, 양 끝에서부터 짝을 지어 합계 $${size}$개가 가능함을 밝힌다.`,
        error: `따로 적을 수 있는 비 $${scales.length}$개를 모두 적어도 된다고 보아 $${middle}$를 중복해서 쓴다.`,
      },
      {
        full: `${show(example)}처럼 실제 예를 만들고 한 개씩 바꾸어도 되는 비와 꼭 필요한 비 ${show(forced)}를 구별한다.`,
        partial: `$${size}$개를 적은 예에서 ${ratio(one)}를 바꿀 수 있음을 보였으나 반드시 쓰는 비를 모두 찾지 못한다.`,
        alternative: `각 비를 하나씩 금지해 보고 만들 수 있는 비의 개수가 $${size}$개보다 작아지는 비만 찾는다. 예를 들어 ${ratio(pairs[0][0])}를 빼면 한 개가 줄어든다.`,
        error: `예시 한 가지에 들어 있는 ${ratio(one)}를 반드시 쓴다고 단정한다.`,
      },
    ],
  });
}

export const numberPairsFamily: ReasoningFamily = {
  id: "reasoning-g6-ratios-number-pairs",
  grade: "초6",
  section: "2-4-1 비의 성질 알아보기",
  difficulty: "심화상",
  title: "한 번씩 쓰는 수",
  insight:
    "비율이 같은 비를 빠짐없이 만든 뒤 한 수가 앞뒤 두 비에 모두 쓰이는 곳을 찾아야 한다. 고르는 방법이 달라도 꼭 남는 비와 바꿀 수 있는 비를 구별해야 한다.",
  cases: rounds.map(numberPairs),
  solve(content, figure) {
    const [low, high, first, second] = readPrompt(
      content,
      /^\$([1-9]\d?)\$부터 \$([1-9]\d?)\$까지의 자연수 중에서 골라 비를 만든다\. 만든 비의 비율은 모두 \$([1-9]\d?):([1-9]\d?)\$의 비율과 같아야 한다\. 한 비에 쓴 수는 다른 비에 쓸 수 없다\.\n\n비를 몇 개까지 적을 수 있는지 구하시오\. 그만큼 적을 때 어떤 방법을 택해도 꼭 들어가는 비를 모두 쓰고 그 이유를 설명하시오\.$/,
      figure,
    ).map(Number);
    if (low >= high || first >= second)
      throw Error("범위와 두 항의 순서를 확인하세요.");
    const options: [number, number][] = [];
    for (let i = low; i < high; i++) {
      for (let j = i + 1; j <= high; j++)
        if (i * second === j * first) options.push([i, j]);
    }
    // The earliest available pair can replace any later pair using
    // its right label. No later pair can use its left label. Recompute
    // the optimum without each pair, independently of the author's groups.
    function capacity(omit: number) {
      const used = new Set<number>();
      let count = 0;
      for (const [index, [a, b]] of options.entries()) {
        if (index === omit || used.has(a) || used.has(b)) continue;
        used.add(a);
        used.add(b);
        count++;
      }
      return count;
    }
    const best = capacity(-1);
    const needed = options
      .filter((_, i) => capacity(i) < best)
      .map(([a, b]) => `$${a}:${b}$`);
    return `최대 $${best}$개, 반드시 쓰는 비 ${requireResults(needed).join(", ")}`;
  },
};
