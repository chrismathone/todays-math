import { printed } from "../g6Depth/print";
import type { ReasoningCase, ReasoningFamily } from "../types";
import {
  numbers,
  range,
  readPrompt,
  requireResults,
  tuples,
} from "../upper/shared";

type Marks = [
  few: number,
  fewSeen: number,
  many: number,
  manySeen: number,
  hidden: number,
  groups: number,
];
const records: Marks[] = [
  [2, 5, 5, 3, 8, 5],
  [4, 3, 5, 3, 9, 4],
  [1, 3, 3, 6, 8, 6],
  [2, 2, 4, 2, 9, 4],
  [2, 4, 5, 4, 10, 5],
  [3, 3, 4, 3, 9, 4],
  [3, 6, 4, 4, 10, 6],
  [3, 1, 5, 5, 9, 5],
  [1, 5, 3, 2, 10, 7],
  [2, 1, 4, 4, 10, 5],
  [2, 4, 3, 3, 9, 6],
  [4, 4, 5, 5, 8, 5],
];

function minimum(dots: number, shown: number) {
  const size = dots + 1;
  const count = Math.ceil(shown / size);
  const required = size * count - shown;
  return {
    count,
    required,
    size,
    step: `점이 $${dots}$개인 카드는 한 무리에 $${dots}+1=${size}$장씩 있다. $${size}\\times${count - 1}=${size * (count - 1)}<${shown}$이고 $${size}\\times${count}=${count * size}$이므로 보이는 $${shown}$장을 포함하려면 적어도 $${count}$무리가 필요하다. 가린 카드 중 적어도 $${count * size}-${shown}=${required}$장에는 점이 $${dots}$개씩 있다.`,
  };
}

function dotCards([
  few,
  fewSeen,
  many,
  manySeen,
  hidden,
  groups,
]: Marks): ReasoningCase {
  const a = minimum(few, fewSeen),
    b = minimum(many, manySeen);
  const rest = hidden - a.required - b.required,
    free = groups - a.count - b.count;
  const forced = a.required * few + b.required * many;
  const limit = Math.floor(rest / free);
  const sizes: number[][] = [];
  const divisions = range(1, limit).map((small) => {
    const after = rest - small;
    if (free === 2) {
      sizes.push([small, after]);
      return `작은 쪽이 $${small}$장이면 나머지는 $${rest}-${small}=${after}$장이다.`;
    }
    const maxMiddle = Math.floor(after / 2);
    const check = range(small, maxMiddle).map((mid) => {
      sizes.push([small, mid, after - mid]);
      return `$${mid}$장이면 마지막은 $${after}-${mid}=${after - mid}$장`;
    });
    return `첫 무리가 $${small}$장이면 $${rest}-${small}=${after}$장이 남는다. 둘째는 적어도 $${small}$장이고 $${maxMiddle + 1}$장이면 뒤의 두 무리에 적어도 $${maxMiddle + 1}\\times2=${(maxMiddle + 1) * 2}$장이 필요하여 남은 $${after}$장을 넘는다. 따라서 둘째가 ${check.join(", ")}이다.`;
  });
  const options = sizes.map((row) => {
    const contributions = row.map((n) => n * (n - 1));
    const sum = contributions.reduce((s, n) => s + n, forced);
    const arithmetic = row.map(
      (n, i) =>
        `$${n}-1=${n - 1}$개씩 $${n}\\times${n - 1}=${contributions[i]}$개`,
    );
    return {
      sum,
      step: `나머지 무리의 장수가 ${tuples([row])}이면 각 무리에 찍힌 점은 차례로 ${arithmetic.join(", ")}이다. 따라서 가린 카드의 점은 모두 $${forced}+${contributions.join("+")}=${sum}$개이다.`,
    };
  });
  const answers = [...new Set(options.map((o) => o.sum))].sort((x, y) => x - y);
  const answer = answers.map((n) => `$${n}$개`).join(", ");
  const examples = range(1, groups);
  return printed({
    parameters: { few, fewSeen, many, manySeen, hidden, groups },
    branch:
      free === 2
        ? "남은 두 무리의 크기를 나누는 경우"
        : "가장 작은 무리를 정하고 나머지를 나누는 경우",
    content: `카드마다 비를 하나씩 적었다. 서로 다른 두 장으로 만들 수 있는 모든 짝을 한 번씩 골라 두 비를 등호로 이었다. 비례식이 될 때마다 그 두 장에 점을 하나씩 찍었다. 카드 전체에서 비율은 $${groups}$가지이다.\n\n$${hidden}$장을 가리니 점이 $${few}$개인 카드 $${fewSeen}$장과 점이 $${many}$개인 카드 $${manySeen}$장만 보인다. 가린 카드들에 찍힌 점의 총수로 가능한 값을 모두 구하고 각각 가능한 이유와 빠진 값이 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `두 비를 등호로 이었을 때 비례식이 되는 것은 비율이 같은 경우뿐이다. 비율별로 카드를 모으면 한 장은 같은 무리에서 자신을 뺀 나머지 카드와 한 번씩 짝이 되어 점을 받는다. 한 무리의 장수는 한 장에 찍힌 점보다 하나 많다.`,
      a.step,
      b.step,
      `따라서 가린 카드 가운데 이 두 종류에 꼭 필요한 카드의 점은 $${a.required}\\times${few}=${a.required * few}$개와 $${b.required}\\times${many}=${b.required * many}$개로, 합하면 $${a.required * few}+${b.required * many}=${forced}$개이다.`,
      `점의 수가 같아도 비율은 다를 수 있다. 같은 수의 점이 찍힌 카드는 무리의 크기가 같으므로 꼭 필요한 장수보다 더 있다면 한 무리씩 통째로 더 있어야 한다. 그러므로 필요한 무리만 먼저 빼고 남은 무리에는 앞과 같은 크기도 허용한다.`,
      `가린 카드 중 $${hidden}-${a.required}=${hidden - a.required}$장, 다시 $${hidden - a.required}-${b.required}=${rest}$장이 남는다. 남은 무리는 $${groups}-${a.count}=${groups - a.count}$에서 $${groups - a.count}-${b.count}=${free}$무리가 된다.`,
      `무리의 순서가 달라도 점의 합은 같다. 장수가 적은 순서로 놓으면 첫 무리는 적어도 $1$장이다. 첫 무리가 $${limit + 1}$장 이상이면 $${limit + 1}\\times${free}=${(limit + 1) * free}>${rest}$이므로 첫 무리는 많아야 $${limit}$장이다.`,
      ...divisions,
      ...options.map((o) => o.step),
      `각 경우에 앞서 정한 $${a.size}$장씩 $${a.count}$무리, $${b.size}$장씩 $${b.count}$무리와 나머지 무리를 합치면 $${a.count}+${b.count}+${free}=${groups}$무리가 된다. 무리마다 비율이 다르게 비를 하나씩 정하고 같은 무리에는 비율이 같은 비만 적으면 된다.`,
      `예를 들어 ${examples.map((n) => `$${n}:10$`).join(", ")}를 쓰면 비율이 ${examples.map((n) => `$${n}\\div10=${n / 10}$`).join(", ")}로 서로 다르다. 같은 무리 안에서는 두 항을 함께 두 배로 바꾸어도 된다. 예를 들어 $1:10$과 $2:20$은 $1\\div10=0.1$, $2\\div20=0.1$이므로 $1:10=2:20$이 성립한다.`,
      `이렇게 하면 같은 무리에서만 비례식이 된다. 앞서 정한 두 종류에서 $${a.size * a.count}-${a.required}=${fewSeen}$장과 $${b.size * b.count}-${b.required}=${manySeen}$장만 남기고 $${a.required}+${b.required}+${rest}=${hidden}$장을 가리면 기록에 맞는다.`,
      `따라서 가능한 점의 총수는 ${answer}이다.`,
    ],

    methods: [
      {
        full: `비례식이 되는 조건으로 같은 비율의 무리를 만들고, 자신과는 짝짓지 않으므로 점 $${few}$개와 $${many}$개가 각각 $${a.size}$장과 $${b.size}$장짜리 무리를 뜻함을 보인다.`,
        partial: `같은 비율끼리 비례식이 된다는 점은 알지만 자신을 뺀 카드 수와 점 수를 연결하지 못한다.`,
        alternative: `점 $${few}$개인 한 장과 짝이 된 카드 $${few}$장은 서로도 비율이 같고, 그 밖의 카드와는 비율이 달라야 함을 보인 뒤 점 $${many}$개인 카드에도 적용한다.`,
        error: `점이 $${many}$개인 카드끼리는 모두 같은 비율이라고 단정하고 다른 비율도 $${b.size}$장씩 있을 수 있음을 놓친다.`,
      },
      {
        full: `$${a.required}$장과 $${b.required}$장에 반드시 찍힌 점 $${forced}$개를 구하고 나머지 $${rest}$장을 $${free}$무리로 나누면 모든 가능성을 포함함을 밝힌다.`,
        partial: `점이 $${few}$개인 카드를 적어도 $${a.required}$장 더 찾아야 함을 보이지만 나머지 무리 수를 정하지 못한다.`,
        alternative: `$${groups}$무리의 전체 장수가 $${fewSeen}+${manySeen}+${hidden}=${fewSeen + manySeen + hidden}$장이 되는 방법을 쓰고 $${a.size}$장짜리와 $${b.size}$장짜리가 부족한 경우를 지운다.`,
        error: `보이는 $${fewSeen}$장과 $${manySeen}$장이 각각 한 무리를 완성한 것으로 보고 가린 $${hidden}$장을 전부 새 무리에 넣는다.`,
      },
      {
        full: `${tuples(sizes)}를 빠짐없이 찾고 각각 실제 비를 배정할 수 있음을 보인 뒤 점의 합 ${numbers(answers)}를 구한다.`,
        partial: `${tuples([sizes[0]])}일 때 합이 $${options[0].sum}$개인 예만 보인다.`,
        alternative: `가능한 무리마다 전체 카드의 점 수를 먼저 구하고 보이는 카드의 점 $${few}\\times${fewSeen}+${many}\\times${manySeen}=${few * fewSeen + many * manySeen}$개를 뺀다.`,
        error: `나머지 무리가 ${tuples([sizes[0]])}일 때 이미 정한 $${forced}$개를 합에서 빠뜨린다.`,
      },
    ],
  });
}

export const dotCardsFamily: ReasoningFamily = {
  id: "reasoning-g6-ratios-dot-cards",
  grade: "초6",
  section: "2-4-3 비례식 알아보기",
  difficulty: "심화상",
  title: "가린 카드에 찍힌 점",
  insight:
    "비례식이 되는 짝을 비율별로 모아 한 장의 점 수와 같은 비율인 카드 수를 연결한다. 같은 크기의 무리가 여러 개일 수 있어 나머지 무리를 모두 나누고 실제 비의 예를 들어야 한다.",
  cases: records.map(dotCards),
  solve(content, figure) {
    const [groups, hidden, few, u, many, v] = readPrompt(
      content,
      /^카드마다 비를 하나씩 적었다\. 서로 다른 두 장으로 만들 수 있는 모든 짝을 한 번씩 골라 두 비를 등호로 이었다\. 비례식이 될 때마다 그 두 장에 점을 하나씩 찍었다\. 카드 전체에서 비율은 \$([1-9])\$가지이다\.\n\n\$([1-9]|1[0-2])\$장을 가리니 점이 \$([1-9])\$개인 카드 \$([1-9])\$장과 점이 \$([1-9])\$개인 카드 \$([1-9])\$장만 보인다\. 가린 카드들에 찍힌 점의 총수로 가능한 값을 모두 구하고 각각 가능한 이유와 빠진 값이 없는 이유를 설명하시오\.$/,
      figure,
    ).map(Number);
    if (few >= many) throw Error("보이는 두 종류의 점 수를 확인하세요.");
    // Rebuild every possible full set of classes, before hiding any
    // cards. Simulate matching each card with all the others in its class.
    const totals = new Set<number>();
    function list(
      left: number,
      parts: number,
      minimumSize: number,
      counts: number[],
    ) {
      if (!parts) {
        if (left) return;
        const marks = counts.flatMap((size) =>
          Array<number>(size).fill(size - 1),
        );
        if (
          marks.filter((n) => n === few).length >= u &&
          marks.filter((n) => n === many).length >= v
        )
          totals.add(marks.reduce((s, n) => s + n, 0) - u * few - v * many);
        return;
      }
      if (parts === 1) {
        if (left >= minimumSize) list(0, 0, 0, [...counts, left]);
        return;
      }
      for (let size = minimumSize; size * parts <= left; size++)
        list(left - size, parts - 1, size, [...counts, size]);
    }
    list(hidden + u + v, groups, 1, []);
    return requireResults([...totals])
      .sort((a, b) => a - b)
      .map((n) => `$${n}$개`)
      .join(", ");
  },
};
