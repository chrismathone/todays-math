import type { ReasoningCase } from "../types";
import { list, mark, medium, read } from "../m1Medium/shared";
import { pairs, requireList } from "../g5Depth/common";

// Original distinct entries (two copies each) and a bound on the corrected median.
// With six entries a tie for the mode is broken by the destination alone.
// With eight, what matters is whether the correction crosses the middle.
type Bound = "이상" | "미만" | "초과" | "이하";
const givens: readonly [number[], number, Bound][] = [
  [[3, 8, 14], 5.5, "이하"],
  [[4, 7, 16], 8, "초과"],
  [[6, 10, 13], 10, "이상"],
  [[11, 15, 24], 15, "미만"],
  [[13, 16, 22], 16, "이하"],
  [[7, 18, 26], 16, "초과"],
  [[4, 6, 9, 14], 7.5, "미만"],
  [[2, 7, 10, 18], 9, "이상"],
  [[5, 11, 17, 20], 12, "이하"],
  [[9, 12, 20, 31], 16, "초과"],
  [[10, 15, 19, 28], 17, "초과"],
  [[12, 18, 25, 29], 19, "미만"],
];

function make([
  values,
  limit,
  relation,
]: (typeof givens)[number]): ReasoningCase {
  const [a, b, c, d] = values;
  const six = values.length === 3;
  const mean = (x: number, y: number) =>
    `$(${x}+${y})\\div2=${x + y}\\div2=${(x + y) / 2}$`;
  const lower = six ? (a + b) / 2 : b;
  const upper = six ? (b + c) / 2 : c;
  const unchanged = six ? b : (b + c) / 2;
  const groups = six
    ? [
        {
          value: lower,
          why: `바른 값이 $${a}$이면 맨 앞의 세 자리가 모두 $${a}$이고 $${b}$도 한 번 이상 남는다. 따라서 세 번째와 네 번째 값의 평균은 ${mean(a, b)}이다.`,
        },
        {
          value: unchanged,
          why: `바른 값이 $${b}$이면 작은 값과 큰 값은 각각 많아도 두 개이다. 가운데 두 자리가 모두 $${b}$이므로 중앙값은 ${mean(b, b)}이다.`,
        },
        {
          value: upper,
          why: `바른 값이 $${c}$이면 뒤의 세 자리가 모두 $${c}$이고 바로 앞에 $${b}$가 남는다. 중앙값은 ${mean(b, c)}이다.`,
        },
      ]
    : [
        {
          value: lower,
          why: `큰 쪽에서 작은 쪽으로 고치면 작은 쪽이 $4+1=5$개가 된다. 그중 $${b}$가 적어도 두 개이므로 네 번째와 다섯 번째는 모두 $${b}$이다. 중앙값은 ${mean(b, b)}이다.`,
        },
        {
          value: unchanged,
          why: `같은 쪽 안에서 고치면 양쪽은 여전히 네 개씩이다. $${b}$와 $${c}$가 각각 한 번 이상 남으므로 네 번째와 다섯 번째 값의 평균은 ${mean(b, c)}이다.`,
        },
        {
          value: upper,
          why: `작은 쪽에서 큰 쪽으로 고치면 작은 쪽은 $4-1=3$개이고 큰 쪽의 처음 두 값은 모두 $${c}$이다. 따라서 중앙값은 ${mean(c, c)}이다.`,
        },
      ];
  const qualifies = (x: number) =>
    ({ 이상: x >= limit, 초과: x > limit, 미만: x < limit, 이하: x <= limit })[
      relation
    ];
  const hits = values.flatMap((wrong, i) =>
    values.flatMap((right, j) => {
      const outcome = six
        ? groups[j].value
        : i < 2 && j >= 2
          ? upper
          : i >= 2 && j < 2
            ? lower
            : unchanged;
      return wrong !== right && qualifies(outcome) ? [[wrong, right]] : [];
    }),
  );
  const answer = pairs(requireList(hits));
  const passing = groups.map((g) => g.value).filter(qualifies);
  const rule = six
    ? `바른 값이 ${list(values.filter((_, i) => qualifies(groups[i].value)))}${passing.length === 1 ? "" : " 중 하나"}인 경우`
    : qualifies(unchanged)
      ? "같은 쪽 안에서 고친 경우"
      : qualifies(lower)
        ? "큰 쪽에서 작은 쪽으로 고친 경우"
        : "작은 쪽에서 큰 쪽으로 고친 경우";
  const n = values.length * 2;
  const example = hits[0];
  const absent = values[values.length - 1] + 1;
  const direction = hits.find(
    ([x, y]) => !hits.some(([before, after]) => before === y && after === x),
  );
  if (!direction) throw Error("고치는 방향에 따른 차이를 확인해야 합니다.");
  const sorted = values.flatMap((v) =>
    Array<number>(2 + Number(v === example[1]) - Number(v === example[0])).fill(
      v,
    ),
  );
  return {
    parameters: { values, limit, relation },
    branch: six
      ? "세 값 중 새 최빈값의 위치"
      : "네 값 사이에서 가운데를 넘는지 판정",
    content: `처음 기록에 있는 수는 ${list(values)}뿐이고 각 수가 두 번씩 적혀 있다. 잘못 적은 수 하나를 바로잡으니 최빈값은 하나뿐이고 중앙값은 $${limit}$ ${relation}이다.\n\n가능한 (잘못 적은 수, 바른 수)의 짝을 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `한 수를 고치면 잘못 적은 값의 횟수는 $2-1=1$회가 된다. 처음에 없던 값을 쓰면 다른 $${values.length}-1=${values.length - 1}$종류의 수가 여전히 두 번씩 나와 최빈값이 하나로 정해지지 않는다.`,
      `따라서 바른 값은 원래 있던 다른 수이다. 그 수만 $2+1=3$회 나오고 나머지는 많아도 두 번씩 나오므로 그 수만 최빈값이 된다.`,
      `자료는 $${values.length}\\times2=${n}$개이다. 크기순으로 늘어놓았을 때 $${n}\\div2=${n / 2}$번째와 $${n / 2}+1=${n / 2 + 1}$번째 값의 평균이 중앙값이다. ${six ? "어느 수가 세 번 나오는지에 따라 이 두 자리가 정해진다." : `$${a}$와 $${b}$를 작은 쪽, $${c}$와 $${d}$를 큰 쪽으로 나누면 처음에는 양쪽이 $2+2=4$개씩이다.`}`,
      ...groups.map((g) => g.why),
      `세 중앙값 중 $${limit}$ ${relation}인 값은 ${list(passing)}뿐이다. 따라서 ${rule}만 남는다. ${six ? "이때 잘못 적은 수는 나머지 두 수 중 어느 것이어도 된다." : qualifies(unchanged) ? "두 쪽 중 하나를 고르고 그 안의 두 수를 어느 방향으로 고쳐도 된다." : "출발하는 쪽의 두 수 각각에 대하여 반대쪽의 두 수가 모두 바른 값이 될 수 있다."}`,
      `예를 들어 $${example[0]}$을 $${example[1]}$로 고치면 크기순으로 ${list(sorted)}이다. $${example[1]}$만 세 번 나오고 중앙값은 ${mean(sorted[n / 2 - 1], sorted[n / 2])}이다. 다른 짝도 위에서 확인한 조건을 만족하므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `처음에 없던 수를 쓰면 $${values.length - 1}$종류가 공동 최빈값이 되고 기존의 다른 수를 쓰면 그 수만 세 번 나옴을 보였다.`,
        `$${example[0]}$을 한 번 지워도 다른 수는 두 번씩 남음을 밝혔다.`,
        `최빈값을 두 번 이하로 유지하려면 ${list(values)} 중 한 수만 줄어드는 점을 이용해 남은 수가 공동 최빈값이 됨을 보였다.`,
        `$${example[0]}$을 처음에 없던 $${absent}$로 고쳐도 최빈값이 하나라고 보았다.`,
      ),
      mark(
        `가운데 두 자리를 구별하여 가능한 중앙값 $${lower}$, $${unchanged}$, $${upper}$의 발생 조건을 모두 밝혔다.`,
        `$${n}$개 중 $${n / 2}$번째와 $${n / 2 + 1}$번째를 찾아 평균을 내야 함을 밝혔다.`,
        `서로 다른 두 수를 순서 있게 고르는 $${values.length}\\times${values.length - 1}=${values.length * (values.length - 1)}$가지의 자료를 다시 정렬하여 중앙값을 비교했다.`,
        `$${c}$를 $${a}$로 고쳐도 중앙값이 처음의 $${unchanged}$로 유지된다고 보았다.`,
      ),
      mark(
        `중앙값이 $${limit}$ ${relation}인 경우를 가려 두 조건을 만족하는 $${hits.length}$쌍을 모두 확인했다.`,
        `가능한 짝 ${pairs([example])}에서 최빈값과 중앙값을 모두 확인했다.`,
        `중앙값이 $${limit}$ ${relation}인 자료에서 세 번 나온 수 하나를 한 번만 나온 수로 되돌려 처음 기록과 비교했다.`,
        `${pairs([direction])}의 순서를 뒤집은 ${pairs([[direction[1], direction[0]]])}도 허용했다.`,
      ),
    ],
  };
}

export const corrections = medium({
  id: "reasoning-m1-statistics-corrections",
  section: "대푯값",
  title: "바로잡은 기록의 두 대푯값",
  insight:
    "고친 뒤 최빈값이 하나라는 사실로 바른 수의 범위를 먼저 정하고, 값의 횟수가 달라질 때 짝수 개의 자료에서 가운데 두 자리를 함께 추적해야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [raw, mid, rel] = read(
      content,
      figure,
      /^처음 기록에 있는 수는 (\$[1-9]\d?\$(?:, \$[1-9]\d?\$){2,3})뿐이고 각 수가 두 번씩 적혀 있다\. 잘못 적은 수 하나를 바로잡으니 최빈값은 하나뿐이고 중앙값은 \$([1-9]\d?(?:\.5)?)\$ (이상|초과|이하|미만)이다\.\n\n가능한 \(잘못 적은 수, 바른 수\)의 짝을 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const nums = raw.split(", ").map((s) => Number(s.slice(1, -1)));
    if (new Set(nums).size !== nums.length)
      throw Error("기록표의 값이 겹칩니다.");
    nums.sort((a, b) => a - b);
    const found: number[][] = [];
    // A new value cannot break the tie among the untouched originals.
    // Rebuild each list and count modes rather than reasoning by position.
    for (const before of nums)
      for (const after of nums) {
        if (before === after) continue;
        const copy = [...nums, ...nums];
        copy[copy.indexOf(before)] = after;
        copy.sort((x, y) => x - y);
        const counts = [...new Set(copy)].map(
          (x) => copy.filter((v) => v === x).length,
        );
        const only =
          counts.filter((x) => x === Math.max(...counts)).length === 1;
        const i = copy.length / 2;
        const diff = copy[i - 1] + copy[i] - 2 * Number(mid);
        if (
          only &&
          (rel === "이상"
            ? diff >= 0
            : rel === "초과"
              ? diff > 0
              : rel === "이하"
                ? diff <= 0
                : diff < 0)
        )
          found.push([before, after]);
      }
    return pairs(requireList(found));
  },
});
