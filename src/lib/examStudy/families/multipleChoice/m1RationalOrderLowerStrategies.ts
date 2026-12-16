import { intBetween } from "@/lib/elementary/rng";
import { shuffle } from "@/lib/middle/m1Shared";
import { nativeNumericChoice, readNumbers } from "./shared";

const tex = String.raw;
const section = "수의 대소관계";

function fraction(numerator: number, denominator: number) {
  return numerator === 0
    ? "0"
    : tex`${numerator < 0 ? "-" : ""}\dfrac{${Math.abs(numerator)}}{${denominator}}`;
}

function readFraction(term: string) {
  if (term === "0") return 0;
  const match = /^(-?)\\dfrac\{(\d+)\}\{(\d+)\}$/.exec(term);
  if (!match) throw new Error("비교할 분수를 읽을 수 없습니다.");
  const [, sign, numerator, denominator] = match;
  return ((sign ? -1 : 1) * Number(numerator)) / Number(denominator);
}

export const M1_RATIONAL_ORDER_LOWER_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "repair-comparison-shared-by-two-contradictions",
    title: "두 비교 사슬에서 공통으로 잘못된 부등호 찾기",
    grade: "중1",
    section,
    difficulty: "심화하",
    directSelectionOnly: true,
    basis:
      "두 수의 실제 대소 관계와 양립할 수 없는 비교 사슬을 두 개 찾는다. 부등호 하나만 고친다면 두 사슬이 함께 쓰는 비교를 고쳐야 한다.",
    make(rng) {
      const denominator = intBetween(rng, 4, 9);
      const low = intBetween(rng, -17, 2);
      const lowNext = low + intBetween(rng, 1, 3);
      const high = lowNext + intBetween(rng, 2, 5);
      const highNext = high + intBetween(rng, 1, 4);
      const show = (value: number) => fraction(value, denominator);
      const [p, q, r, s] = [low, lowNext, high, highNext].map(show);
      const comparisons = shuffle(rng, [
        { left: r, right: "a", group: 1 },
        { left: "b", right: p, group: 1 },
        { left: s, right: "a", group: 2 },
        { left: "b", right: q, group: 2 },
        { left: "a", right: "b", group: 0 },
      ]).map((row, i) => ({
        ...row,
        label: i + 1,
        shown: intBetween(rng, 0, 1)
          ? `${row.left}<${row.right}`
          : `${row.right}>${row.left}`,
      }));
      const shared = comparisons.find(({ group }) => group === 0)!;
      const [first, second, third, fourth] = comparisons
        .filter((row) => row.group !== 0)
        .map(({ label }) => label);
      const labels = (group: number) =>
        comparisons
          .filter((row) => row.group === group || row.group === 0)
          .map(({ label }) => `$${label}$`)
          .join(", ");
      const lines = comparisons
        .map(
          ({ label, shown }) => `기록 ${label}에는 $${shown}$라고 적혀 있다.`,
        )
        .join("\n");
      return {
        parameters: { comparisons: comparisons.map(({ shown }) => shown) },
        stem: tex`두 유리수 $a$, $b$의 값은 가려져 있다. 두 수를 비교한 기록 다섯 개 중 한 곳에서만 부등호의 방향이 반대로 적혔다. 방향을 바르게 고쳐야 하는 기록의 번호는?

${lines}`,
        answer: shared.label,
        distractors: [first, second, third, fourth],
        solution: tex`분모가 같은 분수로 나타내면 분자가 큰 쪽이 더 큰 수이다. 따라서 $${high}>${low}$에서 $${r}>${p}$이고, $${highNext}>${lowNext}$에서 $${s}>${q}$이다.

기록 ${labels(1)}의 부등호를 작은 수가 왼쪽에 오게 읽으면 $${r}<a<b<${p}$가 된다. 그러면 $${r}<${p}$여야 하므로 세 기록 중 하나는 잘못되었다. 기록 ${labels(2)}를 같은 방법으로 읽으면 $${s}<a<b<${q}$가 되어 역시 세 기록 중 하나는 잘못되었다.

방향이 틀린 곳은 한 곳뿐이고, 두 비교 사슬이 공통으로 쓰는 것은 $${shared.shown}$이 적힌 기록 $${shared.label}$이다. 이 부등호를 바꾸면 $a>b$가 된다. 예를 들어 $a=5$, $b=-5$를 놓으면 나머지 네 비교와 고친 비교가 모두 맞는다. 따라서 고칠 기록은 $${shared.label}$이다.`,
      };
    },
    solve(stem) {
      const entries = [
        ...stem.matchAll(
          /기록 (\d+)에는 \$([^<>$]+)([<>])([^<>$]+)\$라고 적혀 있다/g,
        ),
      ].map(([, label, first, symbol, second]) => ({
        label: Number(label),
        left: symbol === "<" ? first : second,
        right: symbol === "<" ? second : first,
      }));
      if (entries.length !== 5) return NaN;
      const anchors = [
        ...new Set(entries.flatMap(({ left, right }) => [left, right])),
      ]
        .filter((term) => term !== "a" && term !== "b")
        .sort((left, right) => readFraction(left) - readFraction(right));
      const ranks = new Map(anchors.map((term, i) => [term, 3 * (i + 1)]));
      // Every interval between anchors has room for both unknowns.
      const positions = Array.from(
        { length: 3 * (anchors.length + 1) },
        (_, i) => i + 1,
      );
      const repairs = entries.filter(({ label }) =>
        positions.some((a) =>
          positions.some((b) =>
            entries.every((row) => {
              const rank = (term: string) =>
                term === "a" ? a : term === "b" ? b : ranks.get(term)!;
              const left = rank(row.left);
              const right = rank(row.right);
              return row.label === label ? left > right : left < right;
            }),
          ),
        ),
      );
      return repairs.length === 1 ? repairs[0].label : NaN;
    },
  }),
  nativeNumericChoice({
    key: "least-added-card-for-strict-pairs",
    title: "세 짝에서 오른쪽 수가 더 크도록 더할 최소 카드 찾기",
    grade: "중1",
    section,
    difficulty: "심화하",
    directSelectionOnly: true,
    basis:
      "짝을 한 번씩만 쓰므로 오른쪽의 작은 수가 짝지을 수 있는 왼쪽 수부터 정한다. 나머지 오른쪽 카드 둘이 모두 넘어야 하는 경계를 찾아 엄격한 대소 조건으로 보기를 판단한다.",
    make(rng) {
      const denominator = intBetween(rng, 4, 11);
      const a = intBetween(rng, -20, 3);
      const small = a + intBetween(rng, 2, 4);
      const b = small + intBetween(rng, 2, 5);
      const c = b + intBetween(rng, 3, 6);
      const large = c + intBetween(rng, 2, 5);
      const left = shuffle(rng, [a, b, c]);
      const right = shuffle(rng, [small, large]);
      const show = (values: number[]) =>
        values.map((value) => `$${value}$`).join(", ");
      return {
        parameters: { denominator, left, right },
        stem: tex`왼쪽 상자와 오른쪽 상자의 카드에는 모두 분모가 $${denominator}$인 분수가 적혀 있다. 왼쪽 상자의 분자는 ${show(left)}이고 오른쪽 상자의 분자는 ${show(right)}이다.

오른쪽 상자에 같은 분모의 카드 한 장을 더 넣고, 왼쪽과 오른쪽에서 한 장씩 골라 카드 세 쌍을 만든다. 카드는 각각 한 번만 쓰고, 모든 쌍에서 오른쪽 카드의 수가 왼쪽 카드의 수보다 커야 한다. 새 카드의 분자로 다섯 보기 중 가능한 가장 작은 수는?`,
        answer: b + 1,
        distractors: [a + 1, small + 1, b, c + 1],
        solution: tex`분모가 모두 $${denominator}$이므로 분자만 비교해도 수의 대소 관계가 같다. 왼쪽 카드의 분자는 작은 것부터 $${a}$, $${b}$, $${c}$이다. 오른쪽에 처음부터 있는 두 카드 중 작은 쪽의 분자는 $${small}$이다. 이 카드는 왼쪽의 $${a}$와만 짝지을 수 있다. 따라서 이 둘이 한 쌍이어야 한다.

왼쪽에 남은 분자 $${b}$와 $${c}$는 둘 다 $${b}$ 이상이다. 따라서 새 카드의 분자는 어느 쪽과 짝이 되어도 $${b}$보다 커야 한다. 이를 만족하는 보기 중 가장 작은 분자는 $${b + 1}$이다.

새 카드를 왼쪽의 $${b}$와 짝짓고, 오른쪽의 나머지 카드와 왼쪽의 $${c}$를 짝지으면 각각 $${b}<${b + 1}$, $${c}<${large}$이다. 세 쌍이 모두 조건을 만족하므로 답은 $${b + 1}$이다.`,
      };
    },
    solve(stem, choices) {
      const [a, b, c, r, s] = readNumbers(
        stem,
        /왼쪽 상자의 분자는 \$(-?\d+)\$, \$(-?\d+)\$, \$(-?\d+)\$이고 오른쪽 상자의 분자는 \$(-?\d+)\$, \$(-?\d+)\$/,
      );
      const canPair = (x: number) =>
        [
          [r, s, x],
          [r, x, s],
          [s, r, x],
          [s, x, r],
          [x, r, s],
          [x, s, r],
        ].some(
          ([first, second, third]) => a < first && b < second && c < third,
        );
      return Math.min(...choices.filter(canPair));
    },
  }),
];
