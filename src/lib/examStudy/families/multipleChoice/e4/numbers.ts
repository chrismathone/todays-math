import { intBetween } from "@/lib/elementary/rng";
import { elementaryChoice, type NumericTask } from "../elementary";

const tiers = ["심화중", "심화상"] as const;
const values = (stem: string) =>
  [...stem.matchAll(/\$(\d+)\$/g)].map((match) => Number(match[1]));

const bundles = [
  ["1-1-1", "천 묶음과 만 묶음", "1000짜리 묶음", "10000짜리 묶음", 10, 1],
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

const revisedBundles = [
  elementaryChoice("초4", "1-1-3", {
    version: "2",
    difficulty: "심화중",
    title: "백만 묶음으로 교환하고 남는 만 묶음",
    basis: "받은 만 묶음을 합친 뒤 백만 묶음을 만들고 남은 만 묶음을 센다.",
    make(rng) {
      const a = intBetween(rng, 4, 9);
      const x = intBetween(rng, 52, 75);
      const y = intBetween(rng, 52, 80);
      const answer = x + y - 100;
      return {
        parameters: { a, x, y },
        stem: `창고에 $1$만 개짜리 묶음이 $${100 * a + x}$개 있습니다. $1$만 개짜리 묶음 $${y}$개를 더 받고, 모두 꺼내 $100$만 개짜리 묶음을 최대한 만들었습니다. 끝까지 남는 $1$만 개짜리 묶음은 몇 개입니까?`,
        answer,
        distractors: [x + 100, y, x + y, answer + 1000],
        solution: `$1$만 개짜리 묶음이 $100$개 모이면 $100$만 개입니다. 처음의 $${100 * a}$개를 묶고 나면 $${x}$개와 새로 받은 $${y}$개가 있습니다. 여기서 $100$개를 한 번 더 묶으면 $${answer}$개가 남습니다.`,
      };
    },
    solve(stem) {
      const [, a, , b] = values(stem);
      let loose = a + b;
      while (loose >= 100) loose -= 100;
      return loose;
    },
  }),
  elementaryChoice("초4", "1-1-3", {
    version: "2",
    difficulty: "심화상",
    title: "크기가 다른 두 묶음에 같은 양 담기",
    basis: "백만 단위와 십만 단위를 만 단위로 맞추고 양쪽 차를 동시에 줄인다.",
    make(rng) {
      const a = intBetween(rng, 2, 6);
      const b = intBetween(rng, 3, 7);
      const move = intBetween(rng, 6, 9);
      const loose = b * 10 + 2 * move;
      return {
        parameters: { a, b, move },
        stem: `두 창고에 $1$만 개짜리 묶음이 있습니다. 첫째에는 $${a}$백만 개와 $${loose}$만 개만 있고, 둘째에는 $${a}$백만 개와 $${b}$십만 개만 있습니다. 첫째의 $1$만 개짜리 묶음 몇 개를 둘째로 옮기면 두 창고의 개수가 같아집니까?`,
        answer: move,
        distractors: [2 * move, move - 1, move + 1, loose],
        solution: `두 창고의 백만 단위는 같습니다. 둘째에 더 들어 있는 십만 단위를 만 단위로 고치면 $${10 * b}$만 개이므로, 첫째가 $${2 * move}$만 개 많습니다. 묶음 하나를 옮길 때마다 그 차가 $2$만 개씩 줄어 $${move}$개를 옮기면 같습니다.`,
      };
    },
    solve(stem, choices) {
      const [, a, b, c, d] = values(stem);
      return (
        choices.find((m) => a * 100 + b - m === c * 100 + d * 10 + m) ?? NaN
      );
    },
  }),
  elementaryChoice("초4", "1-1-4", {
    version: "2",
    difficulty: "심화중",
    title: "억의 경계를 지나갈 때 필요한 만 묶음",
    basis: "억과 만의 관계를 이용해 다음 억의 경계까지 남은 양을 구한다.",
    make(rng) {
      const a = intBetween(rng, 2, 7);
      const p = intBetween(rng, 3, 9) * 100;
      const q = intBetween(rng, 8, 17);
      const answer = p - q;
      return {
        parameters: { a, p, q },
        stem: `현재 적립금은 $${a}$억 $${10000 - p}$만 원입니다. $1$만 원권 $${q}$장을 방금 더 받았습니다. 적립금이 $${a + 1}$억 원이 되려면 $1$만 원권이 몇 장 더 필요합니까?`,
        answer,
        distractors: [p, p + q, q, answer + 100],
        solution: `만 원이 $10000$개 모이면 $1$억 원입니다. 현재 적립금에서 다음 억의 경계까지는 $${p}$만 원이었고, 그중 $${q}$만 원을 받았으므로 $${answer}$만 원이 더 필요합니다.`,
      };
    },
    solve(stem) {
      const [a, tail, , received, goal] = values(stem);
      const current = a * 10000 + tail + received;
      return goal * 10000 - current;
    },
  }),
  elementaryChoice("초4", "1-1-4", {
    version: "2",
    difficulty: "심화상",
    title: "억 단위 목표와 만 단위 묶음을 함께 만족하는 줄",
    basis:
      "윗 단위에서 모자란 양을 만으로 고치고 같은 묶음 수의 범위를 찾는다.",
    make(rng) {
      const a = intBetween(rng, 4, 8);
      const per = intBetween(rng, 9, 18);
      const n = intBetween(rng, 12, 24);
      const short = per * n - intBetween(rng, 1, per - 1);
      return {
        parameters: { a, per, short },
        stem: `목표는 $${a}$억 개입니다. 지금까지 $${a - 1}$억 $${10000 - short}$만 개를 만들었습니다. 기계를 한 번 켤 때마다 $${per}$만 개를 더 만들며, 중간에 멈출 수는 없습니다. 목표에 처음 도달하거나 넘어서는 것은 기계를 몇 번 켤 때입니까?`,
        answer: n,
        distractors: [n - 1, n + 1, n + 2, short],
        solution: `억과 만을 같은 단위로 맞추면 목표까지 $${short}$만 개가 모자랍니다. $${n - 1}$번 만들어도 $${(n - 1) * per}$만 개라 부족하고, $${n}$번 만들면 $${n * per}$만 개가 되어 처음으로 목표에 도달하거나 넘어섭니다.`,
      };
    },
    solve(stem) {
      const [goal, a, tail, per] = values(stem);
      let current = a * 10000 + tail;
      let times = 0;
      while (current < goal * 10000) {
        current += per;
        times++;
      }
      return times;
    },
  }),
  elementaryChoice("초4", "1-1-5", {
    version: "2",
    difficulty: "심화중",
    title: "조와 억을 섞어 두 금액의 차 비교",
    basis: "조의 자리가 다른 두 수의 차를 억 단위로, 한 조를 빌려 표현한다.",
    make(rng) {
      const a = intBetween(rng, 2, 8);
      const b = intBetween(rng, 86, 97) * 100;
      const c = intBetween(rng, 4, 12) * 100;
      const answer = 10000 - b + c;
      return {
        parameters: { a, b, c },
        stem: `가 지역의 한 해 예산은 $${a}$조 $${b}$억 원, 나 지역은 $${a + 1}$조 $${c}$억 원입니다. 나 지역의 예산은 가 지역보다 몇 억 원 더 많습니까?`,
        answer,
        distractors: [10000 - b, b - c, answer + c, 10000 + c],
        solution: `나 지역의 예산에서 $1$조 원을 $10000$억 원으로 바꾸면 두 지역의 조 단위를 같게 맞출 수 있습니다. 억 단위로 차는 $10000+${c}-${b}=${answer}$입니다.`,
      };
    },
    solve(stem) {
      const [a, b, c, d] = values(stem);
      return (
        (c * 10 ** 12 + d * 10 ** 8 - a * 10 ** 12 - b * 10 ** 8) / 10 ** 8
      );
    },
  }),
  elementaryChoice("초4", "1-1-5", {
    version: "2",
    difficulty: "심화상",
    title: "조와 억을 나누어 적은 금액의 합에서 옮겨 적힌 양 찾기",
    basis:
      "두 장부의 조 단위를 합치고 실제 합의 조가 한 단위 늘어나는 경우를 확인한다.",
    make(rng) {
      const a = intBetween(rng, 3, 8);
      const b = intBetween(rng, 2, 5);
      const first = intBetween(rng, 5, 8) * 1000;
      const second =
        intBetween(rng, 10 - first / 1000, 9) * 1000 +
        intBetween(rng, 1, 9) * 100;
      const tail = first + second - 10000;
      return {
        parameters: { a, b, first, second },
        stem: `두 사업의 지출 합계는 $${a + b + 1}$조 $${tail}$억 원입니다. 가 사업의 지출은 $${a}$조 $${first}$억 원이고 나 사업의 지출은 $${b}$조와 몇 억 원입니다. 나 사업에서 조를 제외한 억의 묶음은 몇 개입니까?`,
        answer: second,
        distractors: [second + 10000, tail, first + 10000, second - 100],
        solution: `각 사업의 조 단위를 합하면 $${a + b}$조입니다. 실제 합계에서 $1$조가 더 생겼으므로, 두 사업에 따로 적힌 억의 묶음은 합해 $${10000 + tail}$개입니다. 가 사업의 $${first}$개를 빼면 나 사업은 $${second}$개입니다.`,
      };
    },
    solve(stem, choices) {
      const [total, tail, a, first, b] = values(stem);
      return (
        choices.find(
          (n) =>
            n < 10000 && (a + b) * 10000 + first + n === total * 10000 + tail,
        ) ?? NaN
      );
    },
  }),
];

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

export const E4_NUMBER_MCQ = [
  ...regrouping,
  ...revisedBundles,
  ...digits,
  ...skip,
  ...compare,
];
