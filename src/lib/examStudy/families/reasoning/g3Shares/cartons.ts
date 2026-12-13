import type { ReasoningCase } from "../types";
import {
  bundles,
  divide,
  fraction,
  mark,
  minus,
  n,
  plus,
  range,
  read,
  requireGivens,
  shares,
  times,
} from "./common";

const notes: readonly (readonly [total: number, gap: number])[] = [
  [12, 2],
  [12, 4],
  [15, 3],
  [16, 6],
  [18, 4],
  [20, 6],
  [20, 8],
  [21, 5],
  [24, 2],
  [24, 4],
  [24, 6],
  [24, 10],
  [24, 12],
  [27, 7],
  [28, 10],
  [28, 12],
];

const pair = (a: number, b: number, x: number, y: number) =>
  n(`(\\frac{${a}}{${b}},\\frac{${x}}{${y}})`);

function make([total, gap]: readonly [number, number]): ReasoningCase {
  const max = Math.floor(total / 3);
  const rows: {
    boxes: number;
    perBox: number;
    marked: number;
    answer: string;
  }[] = [];
  const trials: string[] = [];
  for (const boxes of range(1, max)) {
    const packs = total - boxes;
    const k = Math.floor(packs / boxes);
    const start = `상자가 ${boxes}개이면 전체 묶음 수는 ${minus(total, boxes)}이다.`;
    if (packs % boxes) {
      trials.push(
        `${start} 한 상자에 ${k}묶음씩 넣으면 ${times(k, boxes)}묶음을 쓰고 ${minus(packs, k * boxes)}묶음이 남는다. 남은 수가 ${boxes}보다 작아 모든 상자에 한 묶음씩 더 넣을 수 없다.`,
      );
      continue;
    }
    const delta = k - 1;
    const top = delta * boxes;
    const detail = `${start} 한 상자에 ${divide(packs, boxes)}묶음이므로 별표가 있는 상자 한 개마다 두 분자의 차는 ${minus(k, 1)}씩 커진다.`;
    if (gap < delta) {
      trials.push(`${detail} 별표가 한 개만 있어도 차가 ${gap}보다 크다.`);
      continue;
    }
    if (gap > top) {
      trials.push(
        `${detail} 전부에 별표를 붙여도 차가 ${times(delta, boxes)}로 ${gap}에 못 미친다.`,
      );
      continue;
    }
    const marked = Math.floor(gap / delta);
    if (gap % delta) {
      trials.push(
        `${detail} ${marked}개에 붙이면 ${times(delta, marked)}, ${plus(marked, 1)}개에 붙이면 ${times(delta, marked + 1)}이므로 그 사이의 ${gap}은 될 수 없다.`,
      );
      continue;
    }
    const value = pair(k * marked, packs, marked, boxes);
    rows.push({ boxes, perBox: k, marked, answer: value });
    const need =
      delta > 9
        ? `별표를 한 개만 붙이면 차가 바로 ${gap}이다.`
        : `별표를 붙인 상자는 ${divide(gap, delta)}개이다.`;
    trials.push(
      `${detail} ${need} ${marked === boxes ? "모든 상자에 별표를 붙이는 경우이다." : `상자 ${boxes}개 중 ${marked}개에 붙일 수 있다.`} 별표가 있는 상자에 ${times(k, marked)}묶음이 들어가므로 두 분수는 ${value}이다.`,
    );
  }
  const answer = rows.map((v) => v.answer).join(", ");
  const check = rows.map(({ boxes, perBox, marked, answer }) => {
    const chosen = perBox * marked,
      all = perBox * boxes;
    return `${answer}에서 한 상자에 ${perBox}묶음씩 담으면 전체가 ${times(perBox, boxes)}묶음, 별표가 있는 상자 안이 ${times(perBox, marked)}묶음이다. 두 분모의 합은 ${plus(all, boxes)}, 두 분자의 차는 ${minus(chosen, marked)}로 맞는다.`;
  });
  const example = rows[0];
  return {
    parameters: { total, gap },
    branch: rows.some((a) => a.marked === a.boxes)
      ? "모두 표시한 경우도 가능"
      : rows.some((r) => r.perBox === 2)
        ? "상자마다 두 묶음씩인 경우도 가능"
        : "상자마다 세 묶음은 있어야 가능",
    content: `책을 같은 권수씩 묶고, 묶음을 상자마다 같은 수씩 남김없이 담았습니다. 별표가 있는 상자 속 책이 전체 책의 얼마인지 묶음 수와 상자 수를 기준으로 각각 분수로 썼습니다. 두 분모의 합은 ${total}, 두 분자의 차는 ${gap}입니다. 가능한 두 분수를 묶음, 상자 순서로 짝지어 모두 구하고 이유를 설명하세요.`,
    answer,
    steps: [
      `한 묶음에 든 책 수가 같고, 상자마다 묶음 수도 같으므로 상자마다 책 수도 같다. 첫 분수에서는 전체 묶음 수와 별표가 있는 상자 속 묶음 수를, 둘째 분수에서는 전체 상자 수와 별표를 붙인 상자 수를 각각 분모와 분자로 쓴다.`,
      `한 상자에 한 묶음씩이면 두 분자가 같아 차가 ${gap}일 수 없다. 따라서 한 상자에는 적어도 두 묶음이 들어간다. 한 상자마다 두 분모의 합에 적어도 ${plus(2, 1)}씩 들어간다.`,
      `상자가 ${max}개이면 두 분모의 합이 적어도 ${times(3, max)}이고, ${plus(max, 1)}개부터는 적어도 ${times(3, max + 1)}이므로 ${total}을 넘는다. 한 개부터 ${max}개까지 살피면 충분하다.`,
      `별표가 있는 상자를 하나 더 세면 첫 분자에는 한 상자 속 묶음 수만큼, 둘째 분자에는 한 개가 더해진다. 따라서 한 상자 속 묶음 수에서 한 개를 뺀 수가 별표가 있는 상자 하나로 생기는 차이다. 차가 ${gap}이므로 별표가 적어도 하나는 있다.`,
      ...trials,
      ...check,
      `전체 상자 수를 정하면 한 상자에 넣을 묶음 수도 정해진다. 이때 별표가 있는 상자를 하나씩 늘리면 차도 커지므로 주어진 차에 맞는 경우는 많아야 한 가지이다. 따라서 가능한 두 분수의 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 분모가 세는 대상을 구별하고, 한 상자마다 두 분모의 합에 적어도 세 개씩 들어가므로 상자는 ${max}개까지임을 밝힌다.`,
        `상자가 ${example.boxes}개일 때 전체 ${total - example.boxes}묶음이 필요함을 구한다.`,
        `상자 하나에 들어갈 묶음 수를 두 개부터 늘리며 그 수에 하나를 더한 수씩 모아 ${total}을 만들 수 있는지 살핀다.`,
        `두 분모의 합 ${total}이 전체 책의 권수라고 본다.`,
      ),
      mark(
        `상자마다 같은 수씩 넣을 수 있는 경우에 별표 하나가 만드는 차를 구하고 차 ${gap}에 맞는 별표 수가 실제 상자 수 안에 드는지 확인한다.`,
        `한 상자에 ${example.perBox}묶음씩일 때 별표 하나로 차가 ${example.perBox - 1}임을 구한다.`,
        `표시한 상자를 하나씩 늘려 두 분자를 따로 세고 처음으로 차가 ${gap}에 이르거나 넘어설 때를 비교한다.`,
        `첫 분자에서 ${gap}을 뺀 수를 전체 상자 수로 착각한다.`,
      ),
      mark(
        `${rows.length}가지에서 각각 별표가 있는 상자 속 책을 묶음과 상자로 세고 분모의 합 ${total}과 분자의 차 ${gap}을 확인한다.`,
        `${example.answer}에서 두 분모의 합을 바르게 확인한다.`,
        `한 묶음에 책을 두 권씩 담은 예를 만들고 별표를 붙인 상자 속 책과 전체 책을 두 방법으로 세어 확인한다.`,
        `묶음 수로 쓴 분수 ${fraction(example.perBox * example.marked, total - example.boxes)}와 상자 수로 쓴 분수의 자리를 바꾼다.`,
      ),
    ],
  };
}

export const cartons = shares({
  id: "reasoning-g3-shares-cartons",
  section: bundles,
  difficulty: "심화상",
  title: "도서관에서 쓴 두 분수",
  insight:
    "같은 책을 크기가 다른 두 묶음으로 센다. 상자 하나가 두 분모의 합에 보태는 수와 표시한 상자 하나가 두 분자의 차에 보태는 수가 다르다.",
  cases: notes.map(make),
  solve(content, figure) {
    const [s, d] = read(
      content,
      figure,
      /^책을 같은 권수씩 묶고, 묶음을 상자마다 같은 수씩 남김없이 담았습니다\. 별표가 있는 상자 속 책이 전체 책의 얼마인지 묶음 수와 상자 수를 기준으로 각각 분수로 썼습니다\. 두 분모의 합은 \$([1-9]\d?)\$, 두 분자의 차는 \$([1-9]\d?)\$입니다\. 가능한 두 분수를 묶음, 상자 순서로 짝지어 모두 구하고 이유를 설명하세요\.$/,
    ).map(Number);
    // Build actual stacks on the marked and unmarked sides. The printed
    // denominator sum bounds both the stack size and the number of boxes.
    const solutions: { count: number; value: string }[] = [];
    for (let size = 1; size < s; size++) {
      for (let count = 1; count < s; count++) {
        const all = size * count;
        if (all + count !== s) continue;
        let selected = 0;
        for (let marked = 1; marked <= count; marked++) {
          selected += size;
          if (Math.abs(selected - marked) === d)
            solutions.push({
              count,
              value: pair(selected, all, marked, count),
            });
        }
      }
    }
    requireGivens(solutions.length > 0);
    return solutions
      .sort((a, b) => a.count - b.count)
      .map((x) => x.value)
      .join(", ");
  },
});
