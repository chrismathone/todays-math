import { mark, read, requireCondition, written } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import { total } from "./m1Depth/shared";

const tex = String.raw;
const section = "대푯값";
type Pair = readonly [number, number];
const sorted = (values: readonly number[]) => [...values].sort((a, b) => a - b);
const valuesText = (values: readonly number[]) => values.join(",");
const averageAnswer = (first: number, second: number) =>
  `평균은 두 처리 모두 그대로이고, 중앙값은 첫째 처리에서 $${first}$, 둘째 처리에서 $${second}$이다.`;
const floorAnswer = (threshold: number, mean: number) =>
  `가장 작은 값은 $t=${threshold}$이고, 그때 평균은 $${mean}$이다.`;

function replacedPair(
  values: readonly number[],
  [a, b]: Pair,
  replacement: number,
) {
  return sorted(
    values.map((value) => (value === a || value === b ? replacement : value)),
  );
}

function makePairCase(
  valuesInOrder: readonly number[],
  reflected: boolean,
  flipped: boolean,
) {
  const [low, left, nearLeft, median, nearRight, right, high] = valuesInOrder;
  const crossing: Pair = reflected ? [nearLeft, high] : [low, nearRight];
  const nearSide: Pair = reflected ? [nearRight, right] : [left, nearLeft];
  const mean = total(nearSide) / 2;
  const changedMedian = reflected ? nearRight : nearLeft;
  const [first, second] = flipped ? [nearSide, crossing] : [crossing, nearSide];
  const [firstMedian, secondMedian] = flipped
    ? [median, changedMedian]
    : [changedMedian, median];
  const scrambled = [median, low, nearRight, left, high, nearLeft, right];
  const side = reflected ? "위" : "아래";
  return {
    parameters: { readings: scrambled, first, second },
    branch: reflected
      ? "대체값이 처음 중앙값보다 큼"
      : "대체값이 처음 중앙값보다 작음",
    content: tex`일곱 수 $${valuesText(scrambled)}$를 기록하였다. 두 처리를 원래 기록에 각각 적용한다. 첫째 처리는 $${first[0]}$과 $${first[1]}$을 골라 두 수를 모두 그 두 수의 평균으로 바꾼다. 둘째 처리는 $${second[0]}$과 $${second[1]}$을 골라 두 수를 모두 그 두 수의 평균으로 바꾼다. 각 처리에서 평균이 처음과 비교하여 어떻게 되는지 설명하고, 처리 후 중앙값을 각각 구하시오.`,
    ...response(
      averageAnswer(firstMedian, secondMedian),
      tex`처음 기록은 크기순으로 $${valuesText(valuesInOrder)}$이다. 일곱 수 중 넷째가 가운데이므로 처음 중앙값은 $${median}$이다.`,
      mark(
        tex`첫째에서 고른 두 수의 합은 $${first[0]}+${first[1]}=${2 * mean}$이고, 둘째에서 고른 두 수의 합도 $${second[0]}+${second[1]}=${2 * mean}$이다. 두 처리 모두 고른 두 수의 평균은 $${2 * mean}\div2=${mean}$이고, 바꾼 두 수의 합은 $${mean}\times2=${2 * mean}$이다. 전체 합과 개수가 그대로이므로 전체 평균도 각각 그대로이다.`,
        "고른 두 수의 평균을 계산했거나, 그 평균을 두 번 쓰면 두 수의 합과 개수가 유지됨을 설명했다.",
        "고른 두 수에서 평균까지의 차가 서로 상쇄된다고 설명해도 된다.",
        "두 수를 평균 하나로 바꾼다고 해석하여 기록의 개수를 줄였다.",
      ),
      tex`대체값 $${mean}$은 처음 중앙값 $${median}$의 ${side}쪽이다. $${crossing[0]}$과 $${crossing[1]}$은 처음 중앙값을 사이에 두고 있어 두 값을 모두 바꾸면 중앙값의 ${side}쪽에 있던 수가 세 개에서 네 개가 된다. 이 처리의 중앙값은 $${changedMedian}$이다.`,
      mark(
        tex`$${nearSide[0]}$과 $${nearSide[1]}$은 둘 다 이미 처음 중앙값의 ${side}쪽에 있었다. 두 수를 바꾸어도 처음 중앙값의 양쪽에 세 수씩 남으므로 이 처리의 중앙값은 $${median}$이다. 첫째 처리를 한 뒤 크기순 기록은 $${valuesText(replacedPair(valuesInOrder, first, mean))}$, 둘째 처리를 한 뒤 크기순 기록은 $${valuesText(replacedPair(valuesInOrder, second, mean))}$이다. 넷째 수를 읽으면 각각 $${firstMedian}$, $${secondMedian}$이다.`,
        "한 처리에서 기록을 다시 정렬하여 중앙값을 바르게 찾았거나, 처음 중앙값 양쪽의 자료 개수가 어떻게 달라지는지 한 처리에서 설명했다.",
        "두 처리 뒤의 기록을 각각 크기순으로 배열하여 넷째 수를 비교해도 된다.",
        "두 처리에서 넣는 값이 같으므로 빼는 값의 위치와 관계없이 중앙값도 같다고 했다.",
      ),
      "두 처리는 각각 원래 기록에서 시작한다. 합이 같아도 가운데 수는 어느 값을 빼고 그 자리에 어떤 값을 넣었는지에 따라 달라진다.",
    ),
  };
}

const equalPairAverage = written({
  id: "reasoning-m1-lower-representatives-equal-pair-average",
  grade: "중1",
  section,
  directSelectionOnly: true,
  title: "두 수를 각각 그 평균으로 바꿀 때 중앙값 비교",
  difficulty: "심화하",
  insight:
    "두 수를 그 평균으로 바꿔도 합이 보존됨을 확인하고, 대체값이 같아도 바꾸는 두 수의 위치에 따라 가운데 순위가 달라짐을 비교한다.",
  cases: range(1, 4).flatMap((gap) =>
    range(2, 5).flatMap((spacing) => {
      const start = 24 + 5 * gap + spacing;
      const center = start + 2 * spacing + gap;
      const firstUpper = center + gap + 2;
      const row = [
        start - 2 * (gap + 1),
        start,
        start + 2 * spacing,
        center,
        firstUpper,
        firstUpper + spacing,
        firstUpper + 2 * spacing + gap,
      ];
      return [false, true].flatMap((reflected) =>
        [false, true].map((flipped) =>
          makePairCase(
            reflected ? row.map((v) => 2 * center - v).reverse() : row,
            reflected,
            flipped,
          ),
        ),
      );
    }),
  ),
  inspect(content) {
    const [raw, firstLeft, firstRight, secondLeft, secondRight] = read(
      content,
      /^일곱 수 \$(\d+(?:,\d+){6})\$(?:을|를) 기록하였다\. 두 처리를 원래 기록에 각각 적용한다\. 첫째 처리는 \$(\d+)\$(?:과|와) \$(\d+)\$(?:을|를) 골라 두 수를 모두 그 두 수의 평균으로 바꾼다\. 둘째 처리는 \$(\d+)\$(?:과|와) \$(\d+)\$(?:을|를) 골라 두 수를 모두 그 두 수의 평균으로 바꾼다\. 각 처리에서 평균이 처음과 비교하여 어떻게 되는지 설명하고, 처리 후 중앙값을 각각 구하시오\.$/,
    );
    const values = raw.split(",").map(Number);
    requireCondition(new Set(values).size === 7);
    // Rebuild each list from its printed pair. Sorting and summing are
    // independent of the generator's mirrored rank construction.
    const compare = (l: string, r: string) => {
      const pair = [Number(l), Number(r)] as const;
      const [a, b] = pair;
      requireCondition(a !== b && values.includes(a) && values.includes(b));
      const replacement = total(pair) / pair.length;
      const after = replacedPair(values, pair, replacement);
      requireCondition(
        after.length === values.length && total(after) === total(values),
      );
      return { median: after[3], replacement };
    };
    const first = compare(firstLeft, firstRight);
    const second = compare(secondLeft, secondRight);
    requireCondition(
      first.median !== second.median &&
        first.replacement === second.replacement,
    );
    return {
      answer: averageAnswer(first.median, second.median),
      methods: [
        ["전체 평균도 각각 그대로"],
        [`$${first.median}$`, `$${second.median}$`],
      ],
    };
  },
});

const floorUniqueMode = written({
  id: "reasoning-m1-lower-representatives-floor-unique-mode",
  grade: "중1",
  section,
  directSelectionOnly: true,
  title: "낮은 기록을 기준값으로 올려 새 최빈값 만들기",
  difficulty: "심화하",
  insight:
    "기준값 이하인 수가 모두 기준값에 모임을 알아내고, 기존 최빈값과 동률이 되는 경계 다음에서 유일한 최빈값이 생기는 순간을 찾는다.",
  cases: range(2, 5).flatMap((step) =>
    range(1, 4).flatMap((group) =>
      [2, 3].map((frequency) => {
        const minimum = 9 + 3 * group + step;
        const lower = [
          minimum,
          minimum + step,
          minimum + step + 1,
          minimum + 2 * step + 1,
          minimum + 3 * step + 1,
        ];
        const limit = lower.at(-1)!;
        const threshold = lower[frequency];
        const tie = lower[frequency - 1];
        const mode = limit + step + 2;
        const fixed = Array<number>(frequency).fill(mode);
        if (frequency === 2) fixed.push(mode + 1);
        const additions = lower.slice(0, frequency).map((v) => threshold - v);
        const delta = total(additions);
        const minimumLast = mode + 3;
        const preliminary = total(lower) + total(fixed) + minimumLast + delta;
        const last = minimumLast + ((9 - (preliminary % 9)) % 9);
        const readings = [
          mode,
          lower[0],
          last,
          lower[2],
          lower[4],
          ...fixed.slice(1),
          lower[1],
          lower[3],
        ];
        const before = total(readings);
        const mean = (before + delta) / readings.length;
        return {
          parameters: { readings, minimum, limit },
          branch:
            frequency === 2
              ? "두 번 나온 기존 최빈값"
              : "세 번 나온 기존 최빈값",
          content: tex`아홉 번의 관측 기록은 $${valuesText(readings)}$이다. 정수 $t$는 $${minimum}$ 이상 $${limit}$ 이하이다. 기록에서 $t$보다 작은 수를 모두 $t$로 바꾸고 나머지 수는 그대로 둔다. 바꾼 뒤 $t$가 유일한 최빈값이 되도록 하는 가장 작은 $t$와, 그때 바꾼 기록의 평균을 구하시오. 작은 $t$들이 왜 조건을 만족하지 않는지도 설명하시오.`,
          ...response(
            floorAnswer(threshold, mean),
            tex`처음 기록을 크기순으로 놓으면 $${valuesText(sorted(readings))}$이다. $${mode}$는 $${frequency}$번 나온다. $${mode}$는 $t$의 최댓값인 $${limit}$보다 크므로 바꾼 뒤에도 $${frequency}$번 나온다.`,
            mark(
              tex`바꾼 뒤 $t$의 횟수는 처음 기록에서 $t$ 이하인 수의 개수와 같다. 이미 $t$인 기록도 그대로 남아 이 횟수에 포함되기 때문이다. 가장 작은 쪽 $${frequency}$개의 마지막 값은 $${tie}$이고 그 다음 값은 $${threshold}$이다. $t<${threshold}$이면 $t$는 많아야 $${frequency}$번 나와 $${mode}$와 동률이거나 그보다 적다. $t=${threshold}$이면 $t$가 $${frequency + 1}$번 나오고 다른 값은 많아야 $${frequency}$번 나오므로, 가장 작은 값은 $t=${threshold}$이다.`,
              "처음 기록에서 기준값 이하인 수의 개수로 바꾼 뒤의 횟수를 나타냈거나, 기존 최빈값과 동률인 경우에는 유일하지 않음을 설명했다.",
              tex`후보마다 바꾼 기록을 써서 $${threshold}$에서 처음으로 횟수가 더 커지는지 확인해도 된다.`,
              "이미 기준값인 기록을 제외하고 새 최빈값의 횟수를 셌다.",
            ),
            tex`처음 기록의 합은 $${readings.join("+")}=${before}$이다.`,
            mark(
              tex`$t=${threshold}$에서 작았던 수만 올리므로 전체 합은 $${lower
                .slice(0, frequency)
                .map((v) => `(${threshold}-${v})`)
                .join(
                  "+",
                )}=${delta}$만큼 늘어난다. 기록은 여전히 아홉 개이므로 바꾼 평균은 $(${before}+${delta})\div9=${mean}$이다.`,
              "처리로 늘어난 합을 바르게 구했거나, 바꾼 기록의 합을 구하고 개수로 나누는 식을 바르게 세웠다.",
              "바꾼 뒤 전체 기록을 다시 나열한 뒤 합을 아홉으로 나누어도 된다.",
              "기준값을 처음에 작았던 수에 더하는 것으로 계산했다.",
            ),
            tex`$t=${threshold}$에서는 처음의 $${mode}$가 그대로 $${frequency}$번이지만 기준값은 $${frequency + 1}$번이므로 실제로 기준값만 최빈값이다.`,
          ),
        };
      }),
    ),
  ),
  inspect(content) {
    const [raw, low, high] = read(
      content,
      /^아홉 번의 관측 기록은 \$(\d+(?:,\d+){8})\$이다\. 정수 \$t\$는 \$(\d+)\$ 이상 \$(\d+)\$ 이하이다\. 기록에서 \$t\$보다 작은 수를 모두 \$t\$로 바꾸고 나머지 수는 그대로 둔다\. 바꾼 뒤 \$t\$가 유일한 최빈값이 되도록 하는 가장 작은 \$t\$와, 그때 바꾼 기록의 평균을 구하시오\. 작은 \$t\$들이 왜 조건을 만족하지 않는지도 설명하시오\.$/,
    );
    const readings = raw.split(",").map(Number);
    const [minimum, maximum] = [Number(low), Number(high)];
    requireCondition(minimum < maximum && maximum - minimum <= 40);
    // Enumerate each processed list and count the frequencies from scratch.
    const choices = range(minimum, maximum).flatMap((threshold) => {
      const after = readings.map((value) => Math.max(value, threshold));
      const counts = new Map<number, number>();
      for (const value of after)
        counts.set(value, (counts.get(value) ?? 0) + 1);
      const max = Math.max(...counts.values());
      const modes = [...counts].filter(([, count]) => count === max);
      return modes.length === 1 && modes[0][0] === threshold
        ? [{ threshold, mean: total(after) / after.length }]
        : [];
    });
    requireCondition(choices.length > 0);
    const { threshold, mean } = choices[0];
    return {
      answer: floorAnswer(threshold, mean),
      methods: [[`가장 작은 값은 $t=${threshold}$`], [`=${mean}$`]],
    };
  },
});

export const m1LowerRepresentatives = [equalPairAverage, floorUniqueMode];
