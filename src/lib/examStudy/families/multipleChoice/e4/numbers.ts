import { intBetween } from "@/lib/elementary/rng";
import { elementaryChoice, type NumericTask } from "../elementary";

const tiers = ["심화중", "심화상"] as const;
const values = (stem: string) =>
  [...stem.matchAll(/\$(\d+)\$/g)].map((match) => Number(match[1]));

const bundles = [
  ["1-1-1", "천 묶음과 만 묶음", "1000짜리 묶음", "10000짜리 묶음", 10, 1],
  [
    "1-1-3",
    "만 묶음의 자리 바꾸기",
    "1만 원짜리 묶음",
    "100만 원짜리 묶음",
    100,
    10,
  ],
  [
    "1-1-4",
    "억을 만 묶음으로 바꾸기",
    "100만 개짜리 상자",
    "1억 개짜리 상자",
    100,
    10,
  ],
  [
    "1-1-5",
    "조를 억 묶음으로 바꾸기",
    "10억 개짜리 상자",
    "1조 개짜리 상자",
    1000,
    100,
  ],
] as const;

const regrouping = bundles.flatMap(
  ([code, title, small, large, ratio, scale]) =>
    tiers.map((difficulty) =>
      elementaryChoice("초4", code, {
        difficulty,
        title,
        basis:
          difficulty === "심화중"
            ? "두 곳에서 얻은 작은 묶음을 합쳐 큰 단위로 다시 묶을 때 필요한 작은 묶음 수를 구한다."
            : "반출과 추가 반입 조건을 함께 반영하고 묶음 크기와 남는 수를 이용해 원래 양의 경계를 찾는다.",
        make(rng): NumericTask {
          const a = intBetween(rng, 4, 18);
          const b = intBetween(rng, 2, 6);
          const r = intBetween(rng, 3, 6) * scale;
          const largeCount = a + b + 1;
          if (difficulty === "심화중") {
            const p = a * ratio + r;
            const q = b * ratio + 2 * scale;
            const answer = largeCount * ratio - p - q;
            return {
              parameters: { p, q, largeCount },
              stem: `두 창고에 ${small}이 각각 $${p}$개, $${q}$개 있습니다. ${large}(으)로 다시 묶어 $${largeCount}$개를 빈틈없이 만들려면 ${small}을 몇 개 더 가져와야 합니까?`,
              answer,
              distractors: [
                ratio - r,
                ratio - 2 * scale,
                ratio,
                answer + ratio,
              ],
              solution: `같은 크기의 작은 묶음 $${ratio}$개가 큰 묶음 하나입니다. 큰 묶음 $${largeCount}$개에는 작은 묶음이 $${largeCount * ratio}$개 필요합니다. 현재는 $${p}+${q}=${p + q}$개 있으므로 $${largeCount * ratio}-${p + q}=${answer}$개를 더 가져옵니다.`,
            };
          }
          const removed = b * ratio + 3 * scale;
          const cap = (a + b) * ratio;
          const answer = cap + removed - r - 1;
          return {
            parameters: { removed, r, a, b },
            stem: `창고에 있던 ${small} 중 $${removed}$개를 내보낸 뒤 $${r}$개를 추가했습니다. 남은 것을 모두 ${large}(으)로 바꾸면 큰 묶음은 $${a + b - 1}$개이고, 작은 묶음이 몇 개 남을 수 있습니다. 처음에 창고에 있던 작은 묶음은 최대 몇 개입니까?`,
            answer,
            distractors: [
              answer + 1,
              answer - (ratio - 1),
              cap + removed - 1,
              cap - removed + r - 1,
            ],
            solution: `작은 묶음 $${ratio}$개가 큰 묶음 하나입니다. 큰 묶음이 $${a + b - 1}$개에 그치려면 현재 작은 묶음이 $${a + b}$개 분량인 $${cap}$개보다 적어야 하므로 최대 $${cap - 1}$개입니다. 추가한 $${r}$개를 빼고 내보낸 $${removed}$개를 되돌리면 처음에는 최대 $${answer}$개였습니다.`,
          };
        },
        solve(stem) {
          const [a, b, c] = values(stem);
          if (difficulty === "심화중") {
            let extra = 0;
            while (a + b + extra < c * ratio) extra++;
            return extra;
          }
          const minimum = c * ratio + a - b;
          return Array.from({ length: ratio }, (_, i) => minimum + i).findLast(
            (n) => Math.floor((n - a + b) / ratio) === c,
          )!;
        },
      }),
    ),
);

const digits = tiers.map((difficulty) =>
  elementaryChoice("초4", "1-1-2", {
    difficulty,
    title: "다섯 자리 수의 숫자 카드 순서 정하기",
    basis:
      "자리의 크기와 특정 두 자리의 순서 조건을 함께 적용하여 다섯 자리 수를 비교한다.",
    make(rng): NumericTask {
      const smallest = intBetween(rng, 0, 2);
      const next = smallest + 1;
      const largest = intBetween(rng, 7, 9);
      const cards = [
        smallest,
        next,
        next + 1,
        largest - intBetween(rng, 1, 2),
        largest,
      ];
      const high = difficulty === "심화상";
      const [a, b, c, d, e] = cards;
      const answer = Number(
        (high
          ? [d, e, c, b, a]
          : a === 0
            ? [b, a, c, e, d]
            : [a, b, c, e, d]
        ).join(""),
      );
      return {
        parameters: { a, b, c, d, e },
        stem: `숫자 카드 $${a}$, $${b}$, $${c}$, $${d}$, $${e}$를 한 번씩 써서 다섯 자리 수를 만듭니다. ${high ? "만의 자리 숫자가 천의 자리 숫자보다 작은 수 중 가장 큰 수" : "십의 자리 숫자가 일의 자리 숫자보다 큰 수 중 가장 작은 수"}를 고르시오.`,
        answer,
        distractors: high
          ? ([
              [e, d, c, b, a],
              [d, e, b, c, a],
              [c, e, d, b, a],
              [d, e, a, b, c],
            ].map((p) => Number(p.join(""))) as [
              number,
              number,
              number,
              number,
            ])
          : ([
              [b, a, c, d, e],
              [c, a, b, e, d],
              [b, a, d, e, c],
              [b, c, a, e, d],
            ].map((p) => Number(p.join(""))) as [
              number,
              number,
              number,
              number,
            ]),
        solution: high
          ? `만의 자리는 천의 자리보다 작아야 하므로 가장 큰 카드 $${e}$를 만의 자리에 놓을 수 없습니다. 만의 자리에 그다음 $${d}$, 천의 자리에 $${e}$를 놓고, 남은 카드는 높은 자리부터 큰 순서로 놓습니다. 따라서 가장 큰 수는 $${answer}$입니다.`
          : `${a === 0 ? "만의 자리에 0을 쓸 수 없으므로 만의 자리에 0이 아닌 가장 작은 카드를, 천의 자리에 0을 놓습니다." : `가장 작은 카드 $${a}$를 만의 자리에 써도 조건을 만족하는 수를 만들 수 있습니다.`} 낮은 자리에 조건을 만족하는 두 카드를 남기고 높은 자리부터 작은 카드를 놓습니다. 마지막 두 카드는 큰 카드를 십의 자리에, 작은 카드를 일의 자리에 놓습니다. 따라서 가장 작은 수는 $${Number((a === 0 ? [b, a, c, e, d] : [a, b, c, e, d]).join(""))}$입니다.`,
      };
    },
    solve(stem) {
      const cards = values(stem);
      const high = difficulty === "심화상";
      function build(remaining: number[], prefix: number[]): number[] {
        if (!remaining.length) {
          if (
            prefix[0] === 0 ||
            (high ? prefix[0] >= prefix[1] : prefix[3] <= prefix[4])
          )
            return [];
          return [Number(prefix.join(""))];
        }
        return remaining.flatMap((d) =>
          build(
            remaining.filter((n) => n !== d),
            [...prefix, d],
          ),
        );
      }
      const options = build(cards, []);
      return high ? Math.max(...options) : Math.min(...options);
    },
  }),
);

const skip = tiers.map((difficulty) =>
  elementaryChoice("초4", "1-1-6", {
    difficulty,
    title: "만 단위로 뛰어 센 두 수열의 공통 항",
    basis:
      "한 번에 뛰어 세는 크기와 시작 수의 차이를 함께 이용하고 공통 항이나 경계 안의 개수를 구한다.",
    make(rng): NumericTask {
      const start = intBetween(rng, 250, 520);
      const unit = intBetween(rng, 3, 9);
      const stepA = unit * 4;
      const stepB = unit * 5;
      const other = start + unit * 3;
      const first = start + unit * 8;
      const high = difficulty === "심화상";
      const last = first + unit * 20 * intBetween(rng, 3, 9) + unit * 6;
      const count = Math.floor((last - first) / (20 * unit)) + 1;
      return {
        parameters: { start, stepA, other, stepB, last },
        stem: `갑은 $${start}$만에서 시작하여 $${stepA}$만씩, 을은 $${other}$만에서 시작하여 $${stepB}$만씩 크게 뛰어 셉니다. 시작 수도 포함합니다. ${high ? `두 사람이 모두 읽는 수 중 $${last}$만 이하인 수는 모두 몇 개입니까?` : "두 사람이 공통으로 읽는 가장 작은 수는 몇 만입니까?"}`,
        answer: high ? count : first,
        distractors: high
          ? [count - 2, count - 1, count + 1, 2 * count]
          : [
              start + stepA,
              other + 2 * stepB,
              first + stepA,
              first + 20 * unit,
            ],
        solution: `갑은 $${start}$만에서 한 번 뛰면 $${start + stepA}$만, 두 번 뛰면 $${first}$만이고 을은 한 번 뛰면 $${other + stepB}$만입니다. 따라서 처음 함께 읽는 수는 $${first}$만입니다.${high ? ` 이후 갑이 다섯 번 뛰고 을이 네 번 뛰면 둘 다 $${20 * unit}$만 커집니다. 더 짧은 공통 간격은 없으므로 처음 만나는 수부터 $${last}$만까지 세면 $${count}$개입니다.` : ""}`,
      };
    },
    solve(stem) {
      const [a, p, b, q, end] = values(stem);
      const limit = end ?? b + p * q;
      const common = new Set<number>();
      for (let n = a; n <= limit; n += p) common.add(n);
      let count = 0;
      for (let n = b; n <= limit; n += q) {
        if (common.has(n)) {
          if (end === undefined) return n;
          count++;
        }
      }
      return count;
    },
  }),
);

const compare = tiers.map((difficulty) =>
  elementaryChoice("초4", "1-1-7", {
    difficulty,
    title: "만 단위 아래의 숫자까지 비교하여 조건에 맞는 재고 구하기",
    basis:
      "두 수의 높은 자리와 낮은 자리를 차례로 비교해 가능 범위의 첫 값이나 개수를 구한다.",
    make(rng): NumericTask {
      const group = intBetween(rng, 402, 1680);
      const low = intBetween(rng, 16, 37);
      const high = low + intBetween(rng, 4, 10);
      const a = group * 10000 + low * 100 + 20;
      const b = group * 10000 + high * 100 + 80;
      const upper = difficulty === "심화상";
      const answer = upper ? high - low : a + 80;
      return {
        parameters: { a, b },
        stem: `한 창고의 물품은 백 개 묶음으로만 보관합니다. 재고는 $${a}$개보다 많고 $${b}$개보다 적습니다. ${upper ? "가능한 재고 수는 몇 가지입니까?" : "가능한 가장 적은 재고 수는 몇 개입니까?"}`,
        answer,
        distractors: upper
          ? [
              high - low - 1,
              high - low + 1,
              100 * (high - low),
              100 * (high - low) + 59,
            ]
          : [a - 20, a + 180, group * 10000, group * 10000 + high * 100],
        solution: `두 끝값은 만의 자리 이상이 모두 같습니다. 백 개씩 묶은 수를 작은 쪽부터 찾으면 $${a}$개를 처음 넘는 값은 $${a + 80}$개입니다. 큰 끝값에 못 미치는 마지막 백 단위 수는 $${b - 80}$개입니다.${upper ? ` 따라서 백 단위 자리 수를 $${low + 1}$부터 $${high}$까지 세어 $${answer}$가지입니다.` : ""}`,
      };
    },
    solve(stem) {
      const [a, b] = values(stem);
      const choices = [];
      for (let n = a + 1; n < b; n++) if (n % 100 === 0) choices.push(n);
      return difficulty === "심화상" ? choices.length : choices[0]!;
    },
  }),
);

export const E4_NUMBER_MCQ = [...regrouping, ...digits, ...skip, ...compare];
