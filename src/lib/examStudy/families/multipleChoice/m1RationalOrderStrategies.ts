import { gcd } from "@/lib/elementary/math";
import { intBetween, pick } from "@/lib/elementary/rng";
import type { Rng } from "@/lib/elementary/types";
import { nativeNumericChoice } from "./shared";

const section = "수의 대소관계";

function rationalMagnitudes(rng: Rng, count: number) {
  const scale = pick(rng, [12, 18, 20, 24, 30]);
  const first = 2 * intBetween(rng, 1, 4);
  const second = first + 2 * intBetween(rng, 0, 2) + 1;
  const ticks = [first, second];
  while (ticks.length < count)
    ticks.push(ticks.at(-1)! + intBetween(rng, 1, 5));
  return { scale, ticks };
}

function fraction(ticks: number, scale: number) {
  const divisor = gcd(Math.abs(ticks), scale);
  const numerator = ticks / divisor;
  const denominator = scale / divisor;
  if (denominator === 1) return String(numerator);
  return `${ticks < 0 ? "-" : ""}\\dfrac{${Math.abs(numerator)}}{${denominator}}`;
}

function readCardTicks(list: string, scale: number): number[] {
  return list.split(",").map((card) => {
    const fraction = /^(-?)\\dfrac\{(\d+)\}\{([1-9]\d*)\}$/.exec(card);
    const ticks = fraction
      ? ((fraction[1] ? -1 : 1) * Number(fraction[2]) * scale) /
        Number(fraction[3])
      : Number(card) * scale;
    if (!Number.isSafeInteger(ticks))
      throw new Error("카드의 수를 주어진 눈금으로 읽을 수 없습니다.");
    return ticks;
  });
}

const negativeIndexPairs = [0, 1, 2, 3].flatMap((first) =>
  Array.from({ length: 4 - first }, (_, i) => [first, first + 1 + i] as const),
);

export const M1_RATIONAL_ORDER_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "smallest-signed-card-span",
    title: "두 카드의 부호를 바꾼 뒤 양 끝의 최소 간격",
    grade: "중1",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "원점 양편에서 가장 멀리 놓이는 카드를 찾고, 가장 큰 절댓값을 음수로 둘 때와 양수로 둘 때의 최소 간격을 각각 비교한다.",
    make(rng) {
      const { scale, ticks } = rationalMagnitudes(rng, 6);
      const [smallest, second, third, fourth, fifth, largest] = ticks;
      const marker = pick(rng, [fourth, fifth]);
      const markerText = fraction(marker, scale);
      const positiveEnd = marker === fifth ? fourth : fifth;
      const negativeSpan = largest + positiveEnd;
      const positiveSpan = largest + marker;
      const answer = Math.min(negativeSpan, positiveSpan);
      const order = pick(rng, [
        [3, 0, 5, 1, 4, 2],
        [2, 4, 1, 5, 0, 3],
        [4, 3, 0, 2, 5, 1],
      ]);
      return {
        parameters: { scale, ticks, marker },
        stem: `카드 여섯 장에 적힌 수는 각각 $${order.map((i) => fraction(ticks[i], scale)).join(",")}$이다. 이 중 정확히 두 장을 골라 적힌 수의 부호를 반대로 바꾼 뒤, 여섯 수를 수직선에 표시한다. $${markerText}$가 적혀 있던 카드는 반드시 부호를 바꾼다. 가장 왼쪽 점과 가장 오른쪽 점의 거리를 최소로 하려면, $\\dfrac{1}{${scale}}$ 간격이 몇 개 들어가는 거리가 되어야 하는가?`,
        answer,
        distractors: [
          largest + smallest,
          largest + second,
          largest + third,
          Math.max(negativeSpan, positiveSpan),
        ],
        solution: `각 수를 분모가 $${scale}$인 분수로 바꾸면, 원점에서 떨어진 거리를 $\\dfrac{1}{${scale}}$ 간격의 개수로 셀 수 있다. 그 개수를 작은 것부터 쓰면 $${ticks.join(",")}$이고, 반드시 음수가 되는 카드에는 $${marker}$가 대응한다. 음수는 절댓값이 클수록 더 왼쪽, 양수는 절댓값이 클수록 더 오른쪽에 놓인다. 따라서 양 끝 사이의 간격 개수는 가장 왼쪽과 가장 오른쪽에서 원점까지의 간격 개수를 더한 것이다.\n\n절댓값이 가장 큰 카드가 음수가 되면 다른 음수 카드는 정해진 $${markerText}$뿐이다. 왼쪽 끝은 원점에서 $${largest}$간격, 나머지 네 양수 중 오른쪽 끝은 원점에서 $${positiveEnd}$간격 떨어져 있으므로 둘 사이는 $${largest}+${positiveEnd}=${negativeSpan}$간격이다.\n\n절댓값이 가장 큰 카드가 양수로 남으면 오른쪽 끝은 원점에서 $${largest}$간격 떨어진다. 왼쪽 끝은 적어도 $${marker}$간격 떨어져 있고, 정해진 카드와 함께 절댓값이 가장 작은 카드를 음수로 바꾸면 정확히 $${marker}$간격이다. 이 경우의 최소는 $${largest}+${marker}=${positiveSpan}$간격이다. 두 경우 중 더 작은 값은 $${answer}$이다.`,
      };
    },
    solve(stem) {
      const data =
        /카드 여섯 장에 적힌 수는 각각 \$([^$]+)\$이다.*\$([^$]+)\$가 적혀 있던 카드는 반드시.*\$\\dfrac\{1\}\{(\d+)\}\$ 간격/.exec(
          stem,
        );
      if (!data) return NaN;
      const [, cards, fixed, denominator] = data;
      const scale = Number(denominator);
      const ticks = readCardTicks(cards, scale);
      const [marker] = readCardTicks(fixed, scale);
      if (ticks.length !== 6 || !ticks.includes(marker)) return NaN;
      const spans = ticks
        .filter((other) => other !== marker)
        .map((other) => {
          const positions = ticks.map((card) =>
            card === marker || card === other ? -card : card,
          );
          return Math.max(...positions) - Math.min(...positions);
        });
      return Math.min(...spans);
    },
  }),
  nativeNumericChoice({
    key: "recover-negative-card-from-pair-count",
    title: "수와 절댓값의 대소가 반대인 짝의 수로 카드 부호 복원",
    grade: "중1",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "절댓값이 서로 다른 한 쌍은 원점에서 더 먼 카드가 음수일 때만 두 대소 관계가 반대가 됨을 보이고, 음수마다 짝의 수를 세어 숨은 부호를 복원한다.",
    make(rng) {
      const { scale, ticks } = rationalMagnitudes(rng, 5);
      const [first, second] = pick(rng, negativeIndexPairs);
      const [fixedA, fixedB] = [ticks[first], ticks[second]];
      const counts = ticks.map(
        (_, i) => i + 1 + Number(first < i) + Number(second < i),
      );
      // Without the single-negative condition, two other negative cards can
      // account for the same reversal count as the intended card.
      const hidden = pick(
        rng,
        ticks.filter((_, i) =>
          negativeIndexPairs.some(
            ([a, b]) => counts[a] + counts[b] === counts[i],
          ),
        ),
      );
      const fixedCount = counts[first] + counts[second];
      const hiddenCount = counts[ticks.indexOf(hidden)];
      const reported = fixedCount + hiddenCount;
      const order = pick(rng, [
        [2, 0, 4, 1, 3],
        [3, 1, 2, 4, 0],
        [1, 4, 0, 3, 2],
      ]);
      const readable = ticks.map((value) => fraction(value, scale));
      const signedA = fraction(-fixedA, scale);
      const signedB = fraction(-fixedB, scale);
      return {
        parameters: { scale, ticks, fixedA, fixedB, reported },
        stem: `카드 다섯 장에 적힌 수의 절댓값은 각각 $${order.map((i) => readable[i]).join(",")}$이다. 이 다섯 장 중 한 장에 적힌 수만 음수이고 나머지는 양수이다. 여기에 적힌 수가 각각 $0,${signedA},${signedB}$인 카드 세 장을 더 놓아 모두 여덟 장으로 만들었다. 여덟 장에서 두 장씩 짝을 지어, 나타내는 수가 더 큰 카드의 절댓값이 더 작을 때 그 짝을 센다. 나타내는 수가 같거나 절댓값이 같은 짝은 세지 않으며, 같은 두 장은 한 번만 센다. 이렇게 센 짝은 모두 $${reported}$쌍이다. 처음 다섯 장 중 음수가 적힌 카드의 수를 분모가 $${scale}$인 분수로 나타낼 때, 분자는?`,
        answer: -hidden,
        distractors: ticks
          .filter((value) => value !== hidden)
          .map((value) => -value) as [number, number, number, number],
        solution: `절댓값이 서로 다른 두 카드에서 절댓값이 큰 카드를 먼저 살핀다. 이 카드의 수가 음수이면 원점의 왼쪽에 있다. 다른 카드가 음수라 해도 절댓값이 더 작으므로 그보다 오른쪽에 있다. 다른 카드가 $0$ 또는 양수인 때도 그보다 오른쪽이다. 반대로 절댓값이 큰 카드의 수가 양수이면 다른 카드가 그보다 왼쪽에 놓인다. 따라서 절댓값이 더 큰 카드가 음수인 짝만 세고, 절댓값이 같은 짝은 제외한다.\n\n절댓값을 분모 $${scale}$인 분수로 쓰면 처음 다섯 장의 분자는 작은 것부터 $${ticks.join(",")}$이다. 더 놓은 세 장의 절댓값에 해당하는 분자는 $0,${fixedA},${fixedB}$이다. 처음 다섯 장에서 각 절댓값보다 작은 절댓값을 가진 카드 수는 차례로 $${counts.join(",")}$이다. 이때 같은 절댓값이 여러 번 나오면, 그보다 더 큰 절댓값과 짝지을 때는 카드마다 따로 센다.\n\n더 놓은 카드 중 두 음수는 각각 $${counts[first]}$쌍과 $${counts[second]}$쌍을 만들어 합하면 $${fixedCount}$쌍이다. 각 짝은 절댓값이 큰 음수 카드에만 속하므로 중복해서 세지 않았다. 처음 다섯 장의 음수 카드가 만드는 짝은 $${reported}-${fixedCount}=${hiddenCount}$쌍이다. 이 개수에 해당하는 분자는 절댓값을 나타낸 목록에서 $${hidden}$뿐이므로 구하는 분자는 $-${hidden}$이다.`,
      };
    },
    solve(stem) {
      const data =
        /절댓값은 각각 \$([^$]+)\$이다.*여기에 적힌 수가 각각 \$([^$]+)\$인.*모두 \$(\d+)\$쌍이다.*분모가 \$(\d+)\$인 분수/.exec(
          stem,
        );
      if (!data) return NaN;
      const [, first, extra, pairs, denominator] = data;
      const scale = Number(denominator);
      const ticks = readCardTicks(first, scale);
      const others = readCardTicks(extra, scale);
      const matches = ticks.filter((candidate) => {
        const cards = [
          ...ticks.map((card) => (card === candidate ? -card : card)),
          ...others,
        ];
        let found = 0;
        for (let i = 0; i < cards.length; i++) {
          for (const right of cards.slice(i + 1)) {
            const left = cards[i];
            if (
              (left > right && Math.abs(left) < Math.abs(right)) ||
              (left < right && Math.abs(left) > Math.abs(right))
            )
              found++;
          }
        }
        return found === Number(pairs);
      });
      return matches.length === 1 ? -matches[0] : NaN;
    },
  }),
];
