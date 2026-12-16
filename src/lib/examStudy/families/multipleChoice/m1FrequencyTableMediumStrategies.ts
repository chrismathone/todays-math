import { z } from "zod";
import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const tex = String.raw;
const section = "도수분포표";
const capacityHeaders = ["시작", "끝", "도수"];
const multiplicityHeaders = ["시작", "끝", "처음", "정리"];
const printedTable = z.strictObject({
  version: z.literal("elem-1"),
  kind: z.literal("table"),
  headers: z.array(z.string()),
  rows: z.array(z.array(z.string())).length(4),
});
const classes = (start: number, width: number) =>
  Array.from({ length: 4 }, (_, index) => start + width * index);

function table(
  headers: string[],
  start: number,
  width: number,
  counts: number[][],
) {
  return {
    version: "elem-1",
    kind: "table",
    headers,
    rows: classes(start, width).map((lower, index) => [
      String(lower),
      String(lower + width),
      ...counts[index].map(String),
    ]),
  };
}

function readTable(
  figure: Record<string, unknown> | null,
  expectedHeaders: string[],
) {
  const { headers, rows } = printedTable.parse(figure);
  if (
    headers.length !== expectedHeaders.length ||
    headers.some((header, index) => header !== expectedHeaders[index])
  )
    throw Error("도수분포표의 머리글이 다릅니다.");
  const ranges = rows.map((row) => {
    if (
      row.length !== headers.length ||
      row.some((value) => !/^[1-9]\d?$/.test(value))
    )
      throw Error("도수분포표의 수가 양의 정수가 아닙니다.");
    const [lower, upper, ...counts] = row.map(Number);
    return { lower, upper, counts };
  });
  const width = ranges[0].upper - ranges[0].lower;
  if (
    width < 8 ||
    width > 10 ||
    ranges.some(
      ({ lower, upper }, index) =>
        lower !== ranges[0].lower + index * width || upper - lower !== width,
    )
  )
    throw Error("네 계급이 같은 폭으로 이어지지 않습니다.");
  return ranges;
}

export const M1_FREQUENCY_TABLE_MEDIUM_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "frequency-table-minimum-multiples-by-capacity",
    title: "계급별로 서로 다른 값을 채워 배수의 최소 인원 찾기",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    choiceUnit: tex`\,\text{명}`,
    figure: "elem-1",
    basis:
      "같은 폭의 계급에서 배수가 아닌 서로 다른 정수의 자리를 채우고, 꼭 포함해야 하는 기록까지 반영해 배수의 최소 인원을 구한다.",
    make(rng) {
      const start = intBetween(rng, 10, 25);
      const width = intBetween(rng, 8, 10);
      const divisor = pick(rng, [3, 4]);
      const lastForced = intBetween(rng, 0, 1);
      const bands = classes(start, width).map((lower, index) => {
        const multiples = Array.from(
          { length: width },
          (_, offset) => lower + offset,
        ).filter((value) => value % divisor === 0);
        const other = width - multiples.length;
        const frequency = other + [1, 0, 2, lastForced ? 1 : -1][index];
        const forced = [1, 1, 2, lastForced][index];
        return { lower, multiples, other, frequency, forced };
      });
      const known = pick(rng, bands[1].multiples);
      const answer = 4 + lastForced;
      const allMultiples = bands.reduce(
        (sum, { multiples }) => sum + multiples.length,
        0,
      );
      return {
        parameters: { start, width, divisor, known, lastForced },
        figureSpec: table(
          capacityHeaders,
          start,
          width,
          bands.map(({ frequency }) => [frequency]),
        ),
        stem: tex`학생들의 독서 기록을 도수분포표로 나타냈다. 각 계급은 시작 쪽수 이상, 끝 쪽수 미만이다. 학생마다 읽은 쪽수는 자연수이고, 같은 쪽수를 읽은 학생은 없다. 이 중 $${known}$쪽을 읽은 학생이 한 명 있다. 읽은 쪽수가 $${divisor}$의 배수인 학생은 적어도 몇 명인가?`,
        answer,
        distractors: [
          1,
          answer - 1,
          answer + bands[1].multiples.length - 1,
          allMultiples,
        ],
        solution: tex`계급은 왼쪽 끝값 이상, 오른쪽 끝값 미만을 뜻한다. 모든 학생의 기록이 다르므로 한 계급에서 $${divisor}$의 배수가 아닌 쪽수마다 학생을 한 명씩만 넣을 수 있다. 배수인 학생을 가장 적게 하려면 배수가 아닌 쪽수를 먼저 쓴다.

${bands
  .map(({ lower, multiples, other, frequency, forced }, index) => {
    const detail = tex`$${lower}$쪽 이상 $${lower + width}$쪽 미만에는 자연수 $${width}$개가 있다. 그중 $${divisor}$의 배수는 $${multiples.join(", ")}$이므로 배수가 아닌 쪽수는 $${width}-${multiples.length}=${other}$개이다.`;
    if (index === 1)
      return tex`${detail} 도수는 $${frequency}$이지만 $${known}$쪽을 읽은 한 명이 꼭 포함되므로 배수인 학생이 적어도 한 명 있다. 나머지 $${frequency}-1=${frequency - 1}$명은 배수가 아닌 서로 다른 쪽수로 채울 수 있다.`;
    if (!forced)
      return tex`${detail} 도수가 $${frequency}$이므로 배수가 아닌 쪽수로만 채울 수 있다.`;
    return tex`${detail} 도수 $${frequency}$에서 배수가 아닌 쪽수의 개수 $${other}$를 빼면 $${frequency}-${other}=${forced}$이므로 배수인 학생이 적어도 $${forced}$명이다. 배수가 아닌 쪽수 $${other}$개와 배수 $${forced}$개를 각각 고르면 이 최소 인원을 만들 수 있다.`;
  })
  .join("\n\n")}

서로 다른 계급에 들어가는 쪽수는 겹치지 않으므로 각 계급에서 최소 인원을 동시에 만들 수 있다. 따라서 배수인 학생은 적어도 $${bands.map(({ forced }) => forced).join("+")}=${answer}$명이다.`,
      };
    },
    solve(stem, _choices, figure) {
      const [known, divisor] = readNumbers(
        stem,
        /이 중 \$(\d+)\$쪽을 읽은 학생이 한 명 있다\. 읽은 쪽수가 \$(\d+)\$의 배수/,
      );
      const ranges = readTable(figure, capacityHeaders);
      if (
        !ranges.some(({ lower, upper }) => lower <= known && known < upper) ||
        divisor < 2
      )
        return NaN;
      return ranges.reduce((sum, { lower, upper, counts: [frequency] }) => {
        const candidates = Array.from(
          { length: upper - lower },
          (_, i) => lower + i,
        );
        const required = candidates.indexOf(known);
        let best = Infinity;
        for (let mask = 0; mask < 2 ** candidates.length; mask++) {
          if (required >= 0 && !(mask & (1 << required))) continue;
          const records = candidates.filter((_, index) => mask & (1 << index));
          if (records.length !== frequency) continue;
          best = Math.min(
            best,
            records.filter((n) => n % divisor === 0).length,
          );
        }
        return sum + best;
      }, 0);
    },
  }),
  nativeNumericChoice({
    key: "frequency-table-tripled-values-from-two-views",
    title: "중복을 정리하기 전후의 도수로 세 번 나온 값 찾기",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    choiceUnit: tex`\,\text{가지}`,
    figure: "elem-1",
    basis:
      "중복을 정리하며 줄어든 도수와 두 번 이상 나온 값의 종류 수를 비교해, 한 종류당 두 개씩 줄어드는 값을 가려낸다.",
    make(rng) {
      const start = intBetween(rng, 8, 24);
      const width = intBetween(rng, 8, 10);
      const target = intBetween(rng, 0, 2);
      const firstTriple = intBetween(rng, 1, 3);
      const secondTriple = intBetween(rng, Math.max(1, 3 - firstTriple), 3);
      const groups = classes(start, width).map((_, index) => {
        const once = intBetween(rng, 1, 3);
        const twice =
          index === target || index === target + 1 ? 1 : intBetween(rng, 1, 2);
        const thrice =
          index === target
            ? firstTriple
            : index === target + 1
              ? secondTriple
              : intBetween(rng, 0, 2);
        return {
          once,
          initial: once + 2 * twice + 3 * thrice,
          reduced: once + twice + thrice,
        };
      });
      const relevant = groups.slice(target, target + 2);
      const singles = relevant.reduce((sum, { once }) => sum + once, 0);
      const initial = relevant.reduce((sum, { initial }) => sum + initial, 0);
      const reduced = relevant.reduce((sum, { reduced }) => sum + reduced, 0);
      const loss = initial - reduced;
      const repeated = reduced - singles;
      const lower = start + target * width;
      const upper = lower + 2 * width;
      const answer = firstTriple + secondTriple;
      return {
        parameters: {
          start,
          width,
          target,
          rows: groups.map(({ initial, reduced }) =>
            [initial, reduced].join(","),
          ),
          singles,
        },
        figureSpec: table(
          multiplicityHeaders,
          start,
          width,
          groups.map(({ initial, reduced }) => [initial, reduced]),
        ),
        stem: tex`학생들이 읽은 쪽수는 모두 자연수이다. 처음 자료에서 같은 쪽수가 여러 번 나오면 그 쪽수의 기록을 하나만 남겼다. 계급 구분을 그대로 두고 처음 도수와 정리 후 도수를 표에 나타냈다. 각 계급은 시작 쪽수 이상, 끝 쪽수 미만이다. 처음에 같은 쪽수가 네 번 이상 나온 경우는 없다. $${lower}$쪽 이상 $${upper}$쪽 미만에서 처음에 한 번만 나온 쪽수는 $${singles}$가지이다. 이 범위에서 처음에 정확히 세 번 나온 서로 다른 쪽수는 몇 가지인가?`,
        answer,
        distractors: [firstTriple, repeated, loss, 3 * answer],
        solution: tex`$${lower}$쪽 이상 $${upper}$쪽 미만은 $${lower}$쪽 이상 $${lower + width}$쪽 미만 계급과 $${lower + width}$쪽 이상 $${upper}$쪽 미만 계급이다. 이 두 계급의 처음 도수는 $${relevant[0].initial}+${relevant[1].initial}=${initial}$이고, 정리 후 도수는 $${relevant[0].reduced}+${relevant[1].reduced}=${reduced}$이다. 따라서 줄어든 도수는 $${initial}-${reduced}=${loss}$이다.

정리 후에는 쪽수 하나마다 기록이 하나만 남는다. 처음에 한 번만 나온 쪽수가 $${singles}$가지이므로 처음에 두 번 이상 나온 쪽수는 $${reduced}-${singles}=${repeated}$가지이다.

처음에 두 번 나온 쪽수는 정리하면서 기록이 하나 줄고, 세 번 나온 쪽수는 두 개 줄어든다. 두 번 이상 나온 쪽수마다 줄어든 기록을 하나씩 먼저 세면 $${repeated}$개이다. 여기에 더해 줄어든 기록 $${loss}-${repeated}=${answer}$개는 세 번 나온 쪽수에서 하나씩 더 줄어든 것이다. 따라서 정확히 세 번 나온 쪽수는 $${answer}$가지이다.`,
      };
    },
    solve(stem, _choices, figure) {
      const [lower, upper, singles] = readNumbers(
        stem,
        /\$(\d+)\$쪽 이상 \$(\d+)\$쪽 미만에서 처음에 한 번만 나온 쪽수는 \$(\d+)\$가지/,
      );
      const ranges = readTable(figure, multiplicityHeaders);
      const options = ranges.map(
        ({ lower, upper, counts: [before, after] }) => {
          const candidates: { once: number; thrice: number }[] = [];
          if (after > upper - lower) return candidates;
          for (let once = 0; once <= after; once++) {
            for (let twice = 0; twice <= after - once; twice++) {
              const thrice = after - once - twice;
              if (once + 2 * twice + 3 * thrice === before)
                candidates.push({ once, thrice });
            }
          }
          return candidates;
        },
      );
      const target = ranges.findIndex((range) => range.lower === lower);
      if (
        options.some((row) => row.length === 0) ||
        target < 0 ||
        ranges[target + 1]?.upper !== upper
      )
        return NaN;
      const totals = new Set<number>();
      for (const left of options[target])
        for (const right of options[target + 1])
          if (left.once + right.once === singles)
            totals.add(left.thrice + right.thrice);
      return totals.size === 1 ? [...totals][0] : NaN;
    },
  }),
];
