import type { ReasoningCase, ReasoningFamily } from "../types";
import { nonempty, quadrilaterals, range, read, times } from "./shared";

type TagClue =
  | "rectangles"
  | "without-rhombus"
  | "more-rectangles"
  | "times-squares"
  | "difference";
type Relation = "gap" | "either" | "multiple";
type Labels = readonly [
  shapes: number,
  tags: number,
  clue: TagClue,
  amount: number,
  relation: Relation,
  value: number,
];

const conditions: readonly Labels[] = [
  [13, 14, "rectangles", 5, "gap", 5],
  [16, 20, "rectangles", 10, "either", 8],
  [25, 19, "rectangles", 7, "multiple", 2],
  [18, 19, "without-rhombus", 9, "gap", 10],
  [12, 20, "without-rhombus", 5, "either", 2],
  [25, 19, "without-rhombus", 12, "multiple", 2],
  [16, 18, "more-rectangles", 4, "gap", 10],
  [15, 16, "more-rectangles", 5, "either", 7],
  [24, 16, "more-rectangles", 1, "multiple", 2],
  [12, 16, "times-squares", 3, "gap", 5],
  [10, 13, "times-squares", 2, "either", 1],
  [25, 19, "times-squares", 4, "multiple", 2],
  [25, 20, "difference", 7, "gap", 10],
  [16, 19, "difference", 5, "either", 7],
  [25, 19, "difference", 1, "multiple", 2],
];

const tuple = (values: number[]) => `$(${values.join(", ")})$`;

function make([
  shapes,
  tags,
  clue,
  amount,
  relation,
  value,
]: Labels): ReasoningCase {
  const fixed = clue !== "more-rectangles" && clue !== "difference";
  const rectangles = clue === "rectangles" || clue === "more-rectangles";
  const named = rectangles ? "직사각형" : "마름모";
  const observation = {
    rectangles: `직사각형 이름표는 ${amount}장입니다.`,
    "without-rhombus": `마름모 이름표가 붙지 않은 도형은 ${amount}개입니다.`,
    "times-squares": `마름모 이름표 수는 정사각형 이름표 수의 ${amount}배입니다.`,
    "more-rectangles": `직사각형 이름표가 마름모 이름표보다 ${amount}장 더 많습니다.`,
    difference: `직사각형과 마름모 이름표의 장수 차는 ${amount}장입니다.`,
  }[clue];
  const comparison =
    relation === "gap"
      ? `두 수의 차는 ${value}입니다.`
      : relation === "either"
        ? `두 수 중 하나는 ${value}입니다.`
        : `큰 수는 작은 수의 ${value}배입니다.`;
  const max = Math.floor(tags / 3);
  const screen: string[] = [];
  const splits: string[] = [];
  const results: number[][] = [];
  const possible: number[] = [];
  for (const square of range(0, max)) {
    const one = tags - 3 * square,
      none = shapes - square - one;
    const counts = `정사각형이 ${square}개이면 이름표 ${times(square, 3)}장이 여기에 붙고 나머지 $${tags}-${square * 3}=${one}$장${one ? "은 서로 다른 도형에 한 장씩 붙는다" : "이므로 한 장만 붙은 도형은 없다"}. 이름표가 붙은 도형은 $${square}+${one}=${square + one}$개이다.`;
    if (none < 0) {
      screen.push(`${counts} 전체 ${shapes}개를 넘으므로 제외한다.`);
      continue;
    }
    const small = Math.min(one, none),
      large = Math.max(one, none);
    const fits =
      relation === "gap"
        ? large - small === value
        : relation === "either"
          ? [one, none].includes(value)
          : large > small && small * value === large;
    const check =
      relation === "gap"
        ? `차가 $${large}-${small}=${large - small}$`
        : relation === "either"
          ? `비교할 두 수가 ${one}, ${none}`
          : one === none
            ? `두 수가 ${one}로 같아 더 큰 쪽이 없는 경우`
            : `작은 쪽을 ${value}배 하면 ${times(small, value)}이고 다른 쪽은 ${large}`;
    screen.push(
      `${counts} 표가 없는 도형은 $${shapes}-${square + one}=${none}$개이다. ${check}이므로 ${fits ? "남긴다" : "제외한다"}.`,
    );
    if (!fits) continue;
    possible.push(square);
    const prefix = `정사각형 ${square}개에는 직사각형과 마름모 이름표가 각각 ${square}장씩 붙는다.`;
    const add = (r: number, d: number) => results.push([square, r, d, none]);
    if (fixed) {
      const total =
        clue === "without-rhombus"
          ? shapes - amount
          : clue === "times-squares"
            ? square * amount
            : amount;
      const count =
        clue === "without-rhombus"
          ? `마름모 이름표가 붙지 않은 ${amount}개를 빼면 마름모 이름표는 $${shapes}-${amount}=${total}$장이다. `
          : clue === "times-squares"
            ? `정사각형 이름표가 ${square}장이므로 마름모 이름표는 ${times(square, amount)}장이다. `
            : "";
      if (total < square) {
        splits.push(
          `${prefix} ${count}${named} 이름표가 ${total}장뿐이어서 모자란다.`,
        );
        continue;
      }
      const part = total - square;
      const text = `${prefix} ${count}${named} 이름표만 붙은 도형은 $${total}-${square}=${part}$개이다.`;
      if (part > one) {
        splits.push(
          `${text} 한 장만 붙은 도형 ${one}개보다 많으므로 맞지 않는다.`,
        );
        continue;
      }
      splits.push(
        `${text} ${rectangles ? "마름모" : "직사각형"} 이름표만 붙은 도형은 $${one}-${part}=${one - part}$개이다.`,
      );
      add(rectangles ? part : one - part, rectangles ? one - part : part);
    } else {
      const excess = one - amount;
      const text = `${prefix} 따라서 한 장만 붙은 ${one}개를 두 종류로 나눌 때도 차가 ${amount}개이다.`;
      if (excess < 0) {
        splits.push(
          `${text} 모두 한쪽에 놓아도 ${amount}개만큼 차이가 나지 않는다.`,
        );
        continue;
      }
      const smaller = Math.floor(excess / 2),
        bigger = smaller + amount;
      const remove = `${text} 더 많은 쪽에서 ${amount}개를 덜면 $${one}-${amount}=${excess}$개가 남는다.`;
      if (excess % 2) {
        splits.push(
          `${remove} ${times(smaller, 2)}이고 하나가 남아 두 쪽을 똑같이 만들 수 없다.`,
        );
        continue;
      }
      splits.push(
        `${remove} 작은 쪽은 $${excess}\\div2=${smaller}$개, 큰 쪽은 $${smaller}+${amount}=${bigger}$개이다. ${clue === "difference" ? "어느 쪽이 큰지 몰라 두 순서를 모두 쓴다." : `더 많은 쪽은 ${named} 이름표만 붙은 도형이다.`}`,
      );
      if (!rectangles) add(smaller, bigger);
      if (rectangles || clue === "difference") add(bigger, smaller);
    }
  }
  if (possible.length !== 2 || !results.length)
    throw new Error("도형과 이름표의 개수를 확인하세요.");
  const answer = results.map(tuple).join(", ");
  const verify = results.map(([s, r, d, u]) => {
    const labelCheck =
      clue === "without-rhombus"
        ? ` 마름모 이름표가 없는 도형은 직사각형 이름표만 붙은 도형과 표가 없는 도형을 합해 $${r}+${u}=${amount}$개이다.`
        : clue === "times-squares"
          ? ` ${times(s, amount)}이므로 마름모 이름표는 정사각형 이름표의 ${amount}배이다.`
          : fixed
            ? ""
            : ` 두 장수의 차는 $${s + Math.max(r, d)}-${s + Math.min(r, d)}=${amount}$장이다.`;
    const low = Math.min(r + d, u),
      high = Math.max(r + d, u);
    const checked =
      relation === "gap"
        ? `두 수의 차는 $${high}-${low}=${value}$이다.`
        : relation === "either"
          ? `두 수 중 ${r + d === value ? "앞" : "뒤"}의 수가 ${value}이다.`
          : `${times(low, value)}이므로 큰 수가 작은 수의 ${value}배이다.`;
    return `${tuple([s, r, d, u])}이면 도형은 $${s}+${r}+${d}+${u}=${shapes}$개, 이름표는 $${3 * s}+${r}+${d}=${tags}$장이다. 직사각형 이름표는 $${s}+${r}=${s + r}$장, 마름모 이름표는 $${s}+${d}=${s + d}$장이다.${labelCheck} 한 장만 붙은 도형은 $${r}+${d}=${r + d}$개이고 표가 없는 도형은 ${u}개이다. ${checked}`;
  });
  const example = results.find((r) => r[0] > 0)!;
  return {
    parameters: { shapes, tags, clue, amount, relation, value },
    branch:
      clue === "times-squares"
        ? "relative-to-squares"
        : fixed
          ? "one-label-count"
          : clue === "difference"
            ? "either-label-leads"
            : "known-label-leads",
    content: `평행사변형 ${shapes}개에 직사각형, 마름모, 정사각형 중 맞는 이름표를 종류마다 한 장씩 빠짐없이 붙였습니다. 붙인 이름표는 모두 ${tags}장입니다. ${observation} 이름표가 한 장만 붙은 도형 수와 한 장도 붙지 않은 도형 수를 비교했습니다. ${comparison} (정사각형, 직사각형 이름표만 붙은 도형, 마름모 이름표만 붙은 도형, 이름표가 없는 도형)의 개수를 이 순서로 가능한 대로 모두 쓰고 까닭을 설명하세요.`,
    answer,
    steps: [
      `정사각형은 네 각이 직각이므로 직사각형이고 네 변의 길이가 같으므로 마름모이기도 하다. 거꾸로 직사각형과 마름모의 조건을 모두 갖추면 정사각형이다. 따라서 이름표가 두 장만 붙을 수 없고 정사각형에는 세 장이 붙는다.`,
      `다른 평행사변형에는 이름표가 한 장 붙거나 한 장도 붙지 않는다. 정사각형 수를 정하면 남은 이름표는 한 장씩만 붙으므로 표가 없는 도형의 수도 정해진다.`,
      `정사각형 ${max}개에는 ${times(max, 3)}장, ${max + 1}개에는 ${times(max + 1, 3)}장이 필요하다. 이름표가 ${tags}장이므로 정사각형이 0개부터 ${max}개일 때까지 살핀다.`,
      ...screen,
      `정사각형이 ${possible[0]}개 또는 ${possible[1]}개일 때만 남는다. 이제 직사각형과 마름모 이름표의 장수를 따져 한 장만 붙은 도형을 나눈다.`,
      ...splits,
      ...verify,
      `따라서 가능한 개수는 ${answer}이다.`,
    ],
    methods: [
      {
        full: `직사각형이면서 마름모이면 정사각형이므로 한 도형에 붙는 이름표 수가 0장, 1장, 3장뿐임을 설명한다.`,
        partial: `정사각형 ${example[0]}개에는 ${3 * example[0]}장이 붙는다고 세지만 두 장 붙는 경우를 제외하지 못한다.`,
        alternative: `직각 네 개와 같은 길이의 변 네 개를 각각 갖추었는지 표로 나누어 네 무리의 이름표를 확인한다.`,
        error: `정사각형에는 정사각형 이름표만 붙여 ${example[0]}장만 쓴다고 본다.`,
      },
      {
        full: `정사각형이 0개에서 ${max}개일 때 한 장만 붙은 도형 수와 표가 없는 도형 수를 따져 ${possible[0]}개와 ${possible[1]}개만 남긴다.`,
        partial: `정사각형 ${example[0]}개에서 한 장만 붙은 도형 ${example[1] + example[2]}개와 표가 없는 도형 ${example[3]}개를 찾는다.`,
        alternative: `표가 없는 도형 수를 정해 나머지에 먼저 한 장씩 붙이고, 남은 표를 두 장씩 더 붙이면 정사각형이 됨을 이용한다.`,
        error: `표가 없는 도형을 셀 때 전체 ${shapes}개에서 한 장 붙은 ${example[1] + example[2]}개만 빼고 정사각형을 빼지 않는다.`,
      },
      {
        full: `정사각형에 붙은 직사각형과 마름모 이름표까지 세어 ${answer}을 찾고 ${tags}장과 ${shapes}개가 모두 맞는지 확인한다.`,
        partial: `${tuple(example)}에서 직사각형 이름표 ${example[0] + example[1]}장과 마름모 이름표 ${example[0] + example[2]}장을 확인한다.`,
        alternative: `정사각형에 붙은 정사각형 이름표만 전체 ${tags}장에서 빼고, 나머지를 직사각형과 마름모 이름표로 나눠서 거꾸로 확인한다.`,
        error: `직사각형 이름표가 ${example[0] + example[1]}장이므로 직사각형 이름표만 붙은 도형도 ${example[0] + example[1]}개라고 본다.`,
      },
    ],
  };
}

export const shapeLabels: ReasoningFamily = {
  id: "reasoning-g4-shape-labels",
  grade: "초4",
  section: quadrilaterals,
  title: "사각형에 빠짐없이 붙인 이름표",
  difficulty: "심화상",
  insight:
    "직사각형과 마름모에 모두 속하면 이름표가 세 장 붙는다. 두 장만 붙은 경우가 없다는 사실로 도형 수와 이름표 수의 차이를 설명하고 남은 두 무리를 분류한다.",
  cases: conditions.map(make),
  solve(content, figure) {
    const [n, t, label, amount, unit, comparison, value, ending] = read(
      content,
      figure,
      /^평행사변형 \$([1-9]\d?)\$개에 직사각형, 마름모, 정사각형 중 맞는 이름표를 종류마다 한 장씩 빠짐없이 붙였습니다\. 붙인 이름표는 모두 \$([1-9]\d?)\$장입니다\. ((?:직사각형|마름모) 이름표(?:는|가 붙지 않은 도형은| 수는 정사각형 이름표 수의)|직사각형 이름표가 마름모 이름표보다|마름모 이름표가 직사각형 이름표보다|직사각형과 마름모 이름표의 장수 차는) \$([1-9]\d?)\$(장입니다|개입니다|배입니다|장 더 많습니다)\. 이름표가 한 장만 붙은 도형 수와 한 장도 붙지 않은 도형 수를 비교했습니다\. (두 수의 차는|두 수 중 하나는|큰 수는 작은 수의) \$([1-9]\d?)\$(배)?입니다\. \(정사각형, 직사각형 이름표만 붙은 도형, 마름모 이름표만 붙은 도형, 이름표가 없는 도형\)의 개수를 이 순서로 가능한 대로 모두 쓰고 까닭을 설명하세요\.$/,
    );
    if (
      label.endsWith("보다") !== (unit === "장 더 많습니다") ||
      label.endsWith("도형은") !== (unit === "개입니다") ||
      label.endsWith("수의") !== (unit === "배입니다") ||
      comparison.includes("작은 수") !== Boolean(ending)
    )
      throw new Error("이름표 장수와 비교 기준을 확인하세요.");
    // Enumerate four disjoint kinds of parallelograms and put each of the
    // three kinds of labels back on them. No reduction by number of stickers.
    const result: number[][] = [];
    for (let s = 0; s <= Number(n); s++)
      for (let r = 0; r + s <= Number(n); r++)
        for (let d = 0; d + r + s <= Number(n); d++) {
          const rectangles = r + s,
            rhombi = d + s;
          if (rectangles + rhombi + s !== Number(t)) continue;
          const named = label.startsWith("직사각형") ? rectangles : rhombi;
          const other = label.startsWith("직사각형") ? rhombi : rectangles;
          const matches = label.endsWith("차는")
            ? Math.abs(rectangles - rhombi) === Number(amount)
            : label.endsWith("보다")
              ? named - other === Number(amount)
              : label.endsWith("도형은")
                ? Number(n) - named === Number(amount)
                : label.endsWith("수의")
                  ? named === s * Number(amount)
                  : named === Number(amount);
          if (!matches) continue;
          const alone = r + d,
            none = Number(n) - s - r - d;
          const target = Number(value);
          if (
            ending
              ? alone !== none &&
                (alone === none * target || none === alone * target)
              : comparison.includes("하나는")
                ? alone === target || none === target
                : Math.abs(alone - none) === target
          )
            result.push([s, r, d, none]);
        }
    return nonempty(result).map(tuple).join(", ");
  },
};
