import { pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

type Triple = readonly [number, number, number];
const slots = [0, 1, 2] as const;
const swaps = [
  [0, 1],
  [0, 2],
  [1, 2],
] as const;
type Swap = (typeof swaps)[number];

const shifts = [2, 3, 5].flatMap((base) =>
  [2, 3, 4, 5, 6, 7].flatMap((a) =>
    [3, 4, 5, 6, 7, 8]
      .filter((b) => Math.abs(a - b) >= 3)
      .map((b) => ({ base, a, b })),
  ),
);

function triples(values: readonly number[]): Triple[] {
  return values.flatMap((a, i) =>
    values
      .slice(i + 1)
      .flatMap((b, j) => values.slice(i + j + 2).map((c): Triple => [a, b, c])),
  );
}

function assignments([a, b, c]: Triple): Triple[] {
  return [
    [a, b, c],
    [a, c, b],
    [b, a, c],
    [b, c, a],
    [c, a, b],
    [c, b, a],
  ];
}

function swapAt(exponents: Triple, [left, right]: Swap): Triple {
  const swapped = [...exponents] as [number, number, number];
  [swapped[left], swapped[right]] = [swapped[right], swapped[left]];
  return swapped;
}

function powerValues(bases: Triple, exponents: Triple) {
  return slots.map((i) => bases[i] ** exponents[i]);
}

function orderOf(bases: Triple, values: readonly number[]) {
  return [...slots]
    .sort((a, b) => values[a] - values[b])
    .map((i) => bases[i])
    .join(",");
}

function compareAssignments(bases: Triple, exponents: Triple, swap: Swap) {
  return assignments(exponents).map((placement) => {
    const values = powerValues(bases, placement);
    const changed = powerValues(bases, swapAt(placement, swap));
    return {
      placement,
      values,
      changed,
      before: orderOf(bases, values),
      after: orderOf(bases, changed),
      sum: values.reduce((total, n) => total + n, 0),
    };
  });
}

const rankCases = triples([2, 3, 5, 7, 11]).flatMap((bases) =>
  triples([2, 3, 4, 5]).flatMap((exponents) =>
    swaps.flatMap((swap) => {
      const rows = compareAssignments(bases, exponents, swap);
      if (new Set(rows.map(({ sum }) => sum)).size !== rows.length) return [];
      return rows.flatMap(({ before, after, sum }) => {
        const beforeMatches = rows.filter((row) => row.before === before);
        const afterMatches = rows.filter((row) => row.after === after);
        // Both observations must rule out candidates still allowed by the other.
        if (
          beforeMatches.length < 2 ||
          afterMatches.length < 2 ||
          beforeMatches.filter((row) => row.after === after).length !== 1
        )
          return [];
        return [{ bases, exponents, swap, before, after, sum }];
      });
    }),
  ),
);

function powerTable(bases: Triple, exponents: Triple): string {
  const headings = String.raw`\text{밑 / 지수}&${exponents.join("&")}\\\hline`;
  const rows = bases.map((base) =>
    [base, ...exponents.map((exponent) => base ** exponent)].join("&"),
  );
  return String.raw`\begin{array}{c|rrr}${headings}${rows.join(String.raw`\\`)}\end{array}`;
}

export const M1_POWER_INFERENCE_MCQ = [
  nativeNumericChoice({
    key: "recover-power-exponent-from-two-sum-readings",
    title: "두 합의 기록으로 처음 거듭제곱의 지수 복원",
    grade: "중1",
    section: "소수와 거듭제곱",
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "지수 변화가 카드 값에 미치는 영향을 이용해, 바꾼 뒤의 합을 키워 한 카드의 영향을 없애고 처음 지수를 역산한다.",
    make(rng) {
      const { base, a, b } = pick(rng, shifts);
      const left = base ** a;
      const right = base ** b;
      const before = left + right;
      const after = base * left + right / base;
      const scaled = base * after;
      const difference = scaled - before;
      const coefficient = base ** 2 - 1;
      const wrong = [...new Set([b, b - 2, a + 1, b - 1, a - 1])];
      const [one, two, three, four] = wrong;
      return {
        parameters: { base, before, after },
        stem: `두 카드 가와 나에는 밑이 $${base}$인 거듭제곱이 하나씩 적혀 있다. 처음에 가의 지수는 자연수이고 나의 지수는 $2$ 이상인 자연수이다. 두 거듭제곱의 값의 합은 $${before}$이다. 가의 지수를 $1$ 늘리고 나의 지수를 $1$ 줄였다. 바꾼 뒤 두 값의 합은 $${after}$이다. 처음에 가에 적힌 거듭제곱의 지수는?`,
        answer: a,
        distractors: [one, two, three, four],
        solution: String.raw`지수는 밑을 곱하는 횟수이다. 지수를 바꾼 뒤 가의 값은 처음 값에 밑을 한 번 더 곱한 값이고, 나의 값은 처음 값을 밑으로 나눈 값이다. 바꾼 뒤의 합을 통째로 $${base}$배 하면 나의 값은 처음 값으로 돌아오고, 가의 값만 처음의 $${base}\times${base}=${base ** 2}$배가 된다. 이때 합은 $${after}\times${base}=${scaled}$이다.

여기서 처음 합을 빼면 나의 값은 서로 사라지고, 가의 처음 값을 $${coefficient}$번 더한 값만 남는다. 따라서 가의 처음 값은 $(${scaled}-${before})\div${coefficient}=${difference}\div${coefficient}=${left}$이다. $${left}=${base}^{${a}}$이므로 처음에 가에 적힌 지수는 $${a}$이다. 실제로 나의 처음 값은 $${before}-${left}=${right}=${base}^{${b}}$이고, 지수를 바꾼 뒤의 합은 $${left * base}+${right / base}=${after}$이다.`,
      };
    },
    solve(stem) {
      const [base, before, after] = readNumbers(
        stem,
        /밑이 \$(\d+)\$인.*값의 합은 \$(\d+)\$이다\..*두 값의 합은 \$(\d+)\$이다/,
      );
      if (base < 2) return NaN;
      const matches: number[] = [];
      for (let a = 1, left = base; left < before; a++, left *= base) {
        for (let right = base ** 2; right <= before - left; right *= base) {
          if (left + right === before && base * left + right / base === after)
            matches.push(a);
        }
      }
      return matches.length === 1 ? matches[0] : NaN;
    },
  }),
  nativeNumericChoice({
    key: "compatible-power-order-after-exponent-swap",
    title: "지수를 서로 바꾸기 전후의 크기 순서로 카드 배치 복원",
    grade: "중1",
    section: "소수와 거듭제곱",
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "서로 다른 소수 밑에 지수를 한 번씩 배치하고, 교환 전과 후의 순위를 함께 만족하는 배치를 판별한다.",
    make(rng) {
      const { bases, exponents, swap, before, after, sum } = pick(
        rng,
        rankCases,
      );
      const rows = compareAssignments(bases, exponents, swap);
      const beforeMatches = rows.filter((row) => row.before === before);
      const firstOnly = beforeMatches.find((row) => row.after !== after)!;
      const secondOnly = rows.find(
        (row) => row.after === after && row.before !== before,
      )!;
      const others = rows.filter(
        (row) => ![sum, firstOnly.sum, secondOnly.sum].includes(row.sum),
      );
      const correct = beforeMatches.find((row) => row.after === after)!;
      const checks = beforeMatches.map(
        ({ placement, changed, after: order }) =>
          `$(${placement.join(",")})$에서 바꾼 뒤의 값은 그 밑의 순서로 $${changed.join(", ")}$이고, 작은 값부터 읽은 밑은 $${order}$이다.`,
      );
      const [left, right] = swap.map((i) => bases[i]);
      return {
        parameters: { bases, exponents, swap, before, after },
        stem: `밑이 $${bases.join(",")}$인 거듭제곱 카드가 한 장씩 있다. 지수 $${exponents.join(",")}$를 각 카드에 하나씩, 한 번씩 썼다. 거듭제곱의 값이 작은 카드부터 읽었더니 밑의 순서가 $${before}$였다. 밑이 $${left}$인 카드와 밑이 $${right}$인 카드의 지수만 서로 바꾸고 다시 값이 작은 카드부터 읽었더니 밑의 순서가 $${after}$였다. 표를 이용하여 바꾸기 전 세 거듭제곱의 값의 합을 구하시오.

$${powerTable(bases, exponents)}$`,
        answer: sum,
        distractors: [
          firstOnly.sum,
          secondOnly.sum,
          others[0].sum,
          others[1].sum,
        ],
        solution: `밑이 $${bases.join(",")}$인 카드 순서로 지수를 적으면, 처음 배치는 ${rows.map(({ placement }) => "$(" + placement.join(",") + ")$").join(", ")} 중 하나이다. 표를 이용해 거듭제곱의 값이 작은 순서로 밑을 읽으면, 바꾸기 전의 순서가 $${before}$인 배치는 ${beforeMatches.map(({ placement }) => "$(" + placement.join(",") + ")$").join(", ")}뿐이다.

남은 각 배치에서 밑이 $${left}$인 카드와 밑이 $${right}$인 카드의 지수를 서로 바꾼다. ${checks.join(" ")} 바꾼 뒤의 밑 순서 $${after}$까지 맞는 처음 배치는 $(${correct.placement.join(",")})$뿐이다. 따라서 바꾸기 전 세 거듭제곱의 값의 합은 $${correct.values.join("+")}=${sum}$이다.`,
      };
    },
    solve(stem) {
      const [, baseText, exponentText, before, left, right, after] =
        stem.match(
          /밑이 \$(\d+,\d+,\d+)\$인 거듭제곱 카드.*지수 \$(\d+,\d+,\d+)\$를.*밑의 순서가 \$(\d+,\d+,\d+)\$였다\. 밑이 \$(\d+)\$인 카드와 밑이 \$(\d+)\$인 카드의 지수만 서로 바꾸고.*밑의 순서가 \$(\d+,\d+,\d+)\$였다/,
        ) ?? [];
      if (!baseText) return NaN;
      const [p, q, r] = baseText.split(",").map(Number);
      const [a, b, c] = exponentText.split(",").map(Number);
      const bases = [p, q, r] as const;
      const exponents = [a, b, c] as const;
      if (!stem.endsWith("$" + powerTable(bases, exponents) + "$")) return NaN;
      const found: number[] = [];
      for (const x of exponents) {
        for (const y of exponents.filter((e) => e !== x)) {
          const z = exponents.find((e) => e !== x && e !== y)!;
          const initial = new Map(bases.map((base, i) => [base, [x, y, z][i]]));
          const changed = new Map(initial);
          changed.set(Number(left), initial.get(Number(right))!);
          changed.set(Number(right), initial.get(Number(left))!);
          const value = (base: number, powers: ReadonlyMap<number, number>) =>
            BigInt(base) ** BigInt(powers.get(base)!);
          const matches = (
            order: string,
            powers: ReadonlyMap<number, number>,
          ) => {
            const [a, b, c] = order
              .split(",")
              .map((base) => value(Number(base), powers));
            return a < b && b < c;
          };
          if (matches(before, initial) && matches(after, changed))
            found.push(
              Number(
                bases.reduce(
                  (total, base) => total + value(base, initial),
                  BigInt(0),
                ),
              ),
            );
        }
      }
      return found.length === 1 ? found[0] : NaN;
    },
  }),
];
