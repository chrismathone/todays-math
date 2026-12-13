import type { ReasoningCase } from "../types";
import { minus, plus, range, times } from "./shared";

const albums = [
  [3, 4, 2, "합", 4],
  [5, 4, 3, "차", 3],
  [4, 7, 2, "곱", 12],
  [5, 6, 2, "배", 2],
  [5, 6, 2, "합", 6],
  [4, 6, 3, "차", 3],
  [5, 6, 2, "곱", 8],
  [4, 7, 2, "배", 3],
  [7, 3, 3, "합", 7],
  [6, 5, 2, "차", 4],
  [6, 4, 2, "곱", 6],
  [5, 4, 4, "배", 2],
  [4, 5, 3, "합", 5],
  [3, 4, 3, "차", 2],
  [8, 4, 2, "곱", 12],
  [9, 4, 2, "배", 4],
] as const;

function make([
  perRow,
  perPage,
  pages,
  relation,
  value,
]: (typeof albums)[number]): ReasoningCase {
  const complete = perPage * pages,
    fixed = complete * perRow;
  const clue =
    relation === "배"
      ? `두 수 중 큰 수는 작은 수의 ${value}배`
      : `두 수의 ${relation}${relation === "차" ? "는" : "은"} ${value}`;
  const bounds = `줄이 ${perPage}줄이면 한 쪽을 더 만들고 낱장이 ${perRow}장이면 한 줄을 더 만든다. 따라서 남은 줄은 0줄부터 ${perPage - 1}줄까지, 낱장은 0장부터 ${perRow - 1}장까지이다.`;
  // Build ordered pairs by the stated relationship, then check *both*
  // remainder bounds. The independent solver instead fills actual pages.
  const limit = Math.max(perPage, perRow) - 1;
  const choices = () => {
    if (relation === "합")
      return {
        idea: `줄 수를 0부터 ${perPage - 1}까지 하나씩 늘리면서 ${value}에서 그 수를 빼면 낱장 수가 된다. ${range(
          0,
          perPage - 1,
        )
          .map((r) => minus(value, r))
          .join(", ")}이다.`,
        candidates: range(0, perPage - 1).map((r) => [r, value - r]),
      };
    if (relation === "곱") {
      const small = range(1, limit).filter(
        (x) => x * x <= value && value % x === 0,
      );
      const stop = small.at(-1)! + 1;
      return {
        idea: `곱이 ${value}이므로 0이 들어갈 수 없다. 작은 수부터 짝을 찾으면 ${small.map((x) => times(x, value / x)).join(", ")}이다. 더 작은 쪽이 ${stop}만 되어도 두 수의 곱은 적어도 ${times(stop, stop)}이므로 ${value}보다 크다. 두 수의 순서를 바꾼 짝도 살핀다.`,
        candidates: small.flatMap((x) => [
          [x, value / x],
          [value / x, x],
        ]),
      };
    }
    const gap = relation === "차";
    const smaller = gap
      ? range(0, limit - value)
      : range(1, Math.floor(limit / value));
    const large = (x: number) => (gap ? x + value : x * value);
    const next = smaller.at(-1)! + 1;
    return {
      idea: `${gap ? "작은 수가 0일 때부터 차를 더한다" : "작은 수가 0이면 몇 배를 해도 0이 되어 큰 수가 따로 없다. 그래서 작은 수가 1일 때부터 몇 배인지에 맞게 곱한다"}. ${smaller.map((x) => (gap ? plus(x, value) : times(x, value))).join(", ")}이다. 다음은 ${gap ? plus(next, value) : times(next, value)}로 어느 쪽에도 놓을 수 없다. 줄 쪽과 낱장 쪽이 각각 클 때를 모두 살핀다.`,
      candidates: smaller.flatMap((x) => [
        [x, large(x)],
        [large(x), x],
      ]),
    };
  };
  const { idea, candidates } = choices();
  const fits = ([r, l]: number[]) => r < perPage && l < perRow;
  const pairs = candidates
    .filter(fits)
    .sort(([r, a], [s, b]) => r - s || a - b);
  const excluded = candidates.filter((t) => !fits(t));
  const tuple = ([r, l]: number[]) => `$(${r}, ${l})$`;
  const list = pairs.map(tuple).join(", ");
  const rejected = excluded.map(
    ([r, l]) =>
      `${tuple([r, l])}에서는 ${r >= perPage ? "한 쪽" : "한 줄"}을 더 만들 수 있어 이 짝을 뺀다.`,
  );
  const totals = pairs.map(([r, l]) => (complete + r) * perRow + l);
  const answer = totals.map((t) => `${t}장`).join(", ");
  return {
    parameters: { perRow, perPage, pages, relation, value },
    branch: relation,
    content: `사진을 ${perRow}장씩 모아 한 줄을 만들고, 완성한 줄을 ${perPage}줄씩 모아 한 쪽을 만듭니다. 줄을 최대한 많이 만든 뒤 그 줄로 채울 수 있는 쪽은 모두 ${pages}쪽입니다. 쪽으로 묶지 못한 줄 수와 줄로 묶지 못한 낱장 수를 살펴보니 ${clue}입니다. 처음 사진 수로 가능한 것을 모두 구하고 빠짐없이 찾은 까닭을 설명하세요.`,
    answer,
    steps: [
      `완성한 쪽에 들어간 줄은 ${times(perPage, pages)}줄이고, 여기에 들어간 사진은 ${times(perRow, complete)}장이다. 여기에 남은 줄 속의 사진과 따로 남은 낱장을 모두 더해야 한다.`,
      bounds,
      idea,
      `남은 줄 수, 낱장 수 순서로 적으면 ${candidates.map(tuple).join(", ")}이다. ${rejected.length ? rejected.join(" ") + " " : ""}따라서 가능한 짝은 ${list}이다.`,
      ...pairs.map(([r, l], i) => {
        const condition =
          relation === "합"
            ? plus(r, l)
            : relation === "곱"
              ? times(r, l)
              : relation === "차"
                ? minus(Math.max(r, l), Math.min(r, l))
                : times(Math.min(r, l), value);
        return `${tuple([r, l])}에서는 ${condition}이므로 주어진 관계가 맞다. 남은 줄에는 ${times(perRow, r)}장이 있고 낱장까지 더하면 ${plus(perRow * r, l)}장이다. 따라서 처음에는 ${plus(fixed, r * perRow + l)}장이다. 실제로 ${totals[i]}장에서 낱장 ${l}장을 빼면 ${minus(totals[i]!, l)}장이다. 이는 ${plus(complete, r)}줄에 들어갈 ${times(perRow, complete + r)}장과 같다.`;
      }),
      `각 경우에 ${complete}줄로 ${pages}쪽을 채우고 남은 줄은 ${perPage}줄보다 적고, 낱장도 ${perRow}장보다 적다. 두 번 모두 더 묶을 수 없으므로 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `완성한 ${pages}쪽에 사진 ${fixed}장이 있으며 남는 줄 수는 ${perPage}보다, 낱장 수는 ${perRow}보다 작아야 함을 밝힌다.`,
        partial: `쪽에 들어간 사진 ${fixed}장을 구하거나 두 나머지 중 하나의 범위만 바르게 정한다.`,
        alternative: `${fixed}장부터 다음 쪽이 완성되기 직전인 ${fixed + perRow * perPage - 1}장까지일 수 있음을 한 쪽의 사진 수로 보인다.`,
        error: `남는 줄 수의 한계를 한 줄의 사진 수 ${perRow}로 잘못 정한다.`,
      },
      {
        full: `${clue}인 경우를 빠짐없이 만들고 두 나머지의 범위를 적용하여 ${list}만 남긴다.`,
        partial: `${tuple(pairs[0]!)} 등 조건이 맞는 짝만 일부 찾아낸다.`,
        alternative: `줄 수를 한 줄씩 늘릴 때마다 낱장 수를 0부터 ${perRow - 1}까지 놓고 주어진 관계를 확인한 표를 만든다.`,
        error: excluded.length
          ? `${tuple(excluded[0]!)}처럼 더 묶을 수 있는데도 남은 것으로 센다.`
          : `줄 수가 큰 경우만 고려하여 낱장 수가 더 큰 경우를 제외한다.`,
      },
      {
        full: `남은 줄 한 줄을 ${perRow}장씩으로 바꾸어 사진 수 ${answer}을 구하고 온전한 쪽 수가 ${pages}임을 모두 확인한다.`,
        partial: `${tuple(pairs[0]!)}에서 사진이 ${totals[0]}장임을 정확히 구하지만 나머지 짝의 사진 수를 구하지 않는다.`,
        alternative: `각 사진 수를 ${perRow}로 나누고 그 몫을 다시 ${perPage}로 나누어 두 나머지의 관계와 마지막 몫을 검산한다.`,
        error: `줄에 든 사진을 세지 않고 ${fixed}장에 남은 줄 수와 낱장 수만 더한다.`,
      },
    ],
  };
}

export const albumCases = albums.map(make);
