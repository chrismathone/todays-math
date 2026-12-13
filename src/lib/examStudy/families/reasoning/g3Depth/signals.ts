import type { ReasoningCase } from "../types";
import { minus, times } from "./shared";

type Machine = readonly [
  divisors: readonly number[],
  probes: readonly number[],
  adaptive: boolean,
];

// Every machine has a different response pattern even after relabeling
// both sets of numbers. No fixed pair works on an adaptive page.
const machines: readonly Machine[] = [
  [[3, 4, 5, 7], [14, 18, 24, 35, 56], false],
  [[4, 6, 7, 9], [18, 32, 56, 66], true],
  [[6, 7, 8, 9], [27, 42, 56, 63, 72], false],
  [[5, 6, 8, 9], [15, 16, 18, 27, 72], true],
  [[3, 7, 8, 9], [18, 21, 56, 63, 72], false],
  [[5, 7, 8, 9], [15, 16, 18, 35], true],
  [[5, 6, 7, 9], [15, 18, 27, 42, 63], false],
  [[4, 7, 8, 9], [12, 14, 16, 18, 63], true],
  [[3, 5, 7, 8], [16, 21, 24, 25, 35], false],
  [[4, 6, 7, 8], [16, 18, 42, 84], true],
  [[5, 6, 7, 8], [15, 16, 35, 42, 56], false],
  [[4, 6, 8, 9], [18, 24, 27, 28, 36], true],
  [[4, 5, 6, 7], [12, 14, 15, 28, 35], false],
  [[4, 5, 7, 8], [14, 15, 28, 56], true],
  [[4, 5, 7, 9], [15, 18, 35, 45, 63], false],
  [[4, 5, 6, 9], [15, 16, 27, 36, 45], true],
];

const tuple = (row: number[]) => `$(${row.join(", ")})$`;

function make([divisors, probes, adaptive]: Machine): ReasoningCase {
  const table = probes.map((n) => {
    const yes: number[] = [],
      no: number[] = [];
    const work = divisors.map((d) => {
      const q = Math.floor(n / d),
        used = q * d;
      (n === used ? yes : no).push(d);
      return `${d}로 나누면 ${used === n ? times(d, q) : `${times(d, q)}, ${minus(n, used)}`}`;
    });
    return {
      n,
      yes,
      no,
      detail: `${n}을 ${work.join(", ")}이다. ‘딱’이 나오는 나누는 수는 ${yes.join(", ")}, ‘남음’이 나오는 나누는 수는 ${no.join(", ")}이다.`,
    };
  });
  const balanced = table.filter((t) => t.yes.length === 2);
  const others = table.filter((t) => t.yes.length !== 2);
  const follow = (pair: number[]) =>
    table.filter((t) => pair.filter((d) => t.yes.includes(d)).length === 1);
  const read = (pair: number[], probe: (typeof table)[number]) =>
    `${probe.n}을 넣어 ‘딱’이면 ${pair.find((d) => probe.yes.includes(d))}, ‘남음’이면 ${pair.find((d) => probe.no.includes(d))}`;
  const split = (
    first: number,
    label: string,
    pair: number[],
    options: typeof table,
  ) => {
    const same = table.filter((t) => !options.includes(t));
    const rejected = same.map(
      (t) => `${t.n}에서는 둘 다 ‘${t.yes.includes(pair[0]) ? "딱" : "남음"}’`,
    );
    return `${first}에서 ‘${label}’이면 ${pair.join(", ")}만 남는다. ${rejected.join(", ")}이므로 이 수들은 쓸 수 없다. ${options.map((t) => read(pair, t) + "이다.").join(" ")}`;
  };
  const reasoning: string[] = [],
    plans: number[][] = [];
  for (const first of balanced) {
    const whenYes = follow(first.yes),
      whenNo = follow(first.no);
    if (adaptive) {
      reasoning.push(
        split(first.n, "딱", first.yes, whenYes),
        split(first.n, "남음", first.no, whenNo),
      );
      for (const yes of whenYes)
        for (const no of whenNo) plans.push([first.n, yes.n, no.n]);
    } else {
      for (const second of balanced.filter((t) => t.n > first.n)) {
        const pair = [first.n, second.n];
        if (whenYes.includes(second) && whenNo.includes(second)) {
          plans.push(pair);
          reasoning.push(
            `${tuple(pair)}에서 처음이 ‘딱’이면 ${read(first.yes, second)}이다. 처음이 ‘남음’이면 ${read(first.no, second)}이다. 네 수가 모두 구별된다.`,
          );
        } else {
          const clash = whenYes.includes(second) ? first.no : first.yes;
          reasoning.push(
            `${tuple(pair)}에서는 나누는 수가 ${clash[0]}일 때와 ${clash[1]}일 때 모두 ‘${first.yes.includes(clash[0]) ? "딱" : "남음"}’, ‘${second.yes.includes(clash[0]) ? "딱" : "남음"}’이 나와 구별할 수 없다.`,
          );
        }
      }
    }
  }
  const answer = plans.map(tuple).join(", ");
  const rule = adaptive
    ? "첫 표시를 보고 다음 수를 골라도 됩니다. 두 번 만에 나누는 수를 꼭 알아내는 방법을 처음 수, 첫 표시가 ‘딱’일 때 넣을 수, ‘남음’일 때 넣을 수 순서로 모두 쓰고 이유를 설명하세요."
    : "두 수를 미리 골라 작은 수부터 넣습니다. 두 표시로 나누는 수를 꼭 알아낼 수 있는 두 수의 짝을 모두 쓰고 이유를 설명하세요.";
  const trap = others[0]!,
    crowd = trap.yes.length === 3 ? trap.yes : trap.no;
  const sample = balanced[0]!;
  return {
    parameters: { divisors, probes, adaptive },
    branch: adaptive ? "after-first" : "both-before",
    content: `나눗셈 상자는 넣은 수를 항상 ${divisors.join(", ")} 중 같은 한 수로 나눕니다. 나누어떨어지면 ‘딱’, 나머지가 있으면 ‘남음’만 표시합니다. 넣을 수 있는 수는 ${probes.join(", ")}입니다. ${rule}`,
    answer,
    steps: [
      `두 번째 표시는 두 가지뿐이다. 첫 표시를 보고도 나누는 수가 셋 이상 남으면 두 번째에 같은 표시가 나오는 수가 적어도 둘이다. 그러므로 첫 수로 네 가지를 둘씩 갈라야 한다.`,
      `나누어떨어진다는 것은 나머지가 0이라는 뜻이다. ${divisors.join(", ")} 순서로 각각 곱을 만들고 처음 수와 다를 때에는 남는 수도 확인한다.`,
      ...table.map((t) => t.detail),
      `네 수를 둘씩 가르는 수는 ${balanced.map((t) => t.n).join(", ")}뿐이다. 예를 들어 ${trap.n}을 먼저 넣어 ‘${trap.yes.length === 3 ? "딱" : "남음"}’이 나오면 ${crowd.join(", ")}를 두 번째 표시만으로 구별할 수 없다.`,
      adaptive
        ? "첫 표시마다 남은 두 수 중 하나로만 나누어떨어지는 수를 찾는다. 두 수에서 같은 표시가 나오면 둘 중 어느 것인지 알 수 없다."
        : "두 수를 미리 정하면 두 표시를 모두 받은 다음 뒤의 표시부터 보아도 된다. 따라서 뒤의 수도 네 가지를 둘씩 갈라야 한다. 또 첫 표시로 나뉜 두 무리 안에서 각각 다른 표시가 나와야 한다.",
      ...reasoning,
      adaptive
        ? `처음 수마다 ‘딱’일 때와 ‘남음’일 때의 선택을 하나씩 짝지으면 어느 표시가 나와도 네 수를 가려낼 수 있다. 따라서 답은 ${answer}이다.`
        : `두 무리를 모두 가르는 짝에서만 네 수의 표시가 서로 다르므로 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `각 수를 넣을 때 나머지가 0인 나누는 수와 나머지가 남는 나누는 수를 ${divisors.join(", ")}에서 정확히 나눈다.`,
        partial: `${sample.n}에서 ‘딱’이 되는 나누는 수 ${sample.yes.join(", ")}를 찾는다.`,
        alternative: `나누는 수마다 같은 수를 거듭 더하면서 ${probes.join(", ")} 중 꼭 맞게 도착하는 수에 표시한다.`,
        error: `${sample.n}을 ${sample.no[0]}로 나누면 몫이 나오므로 나머지가 있어도 ‘딱’이 나온다고 본다.`,
      },
      {
        full: `첫 표시 뒤 세 가지가 남으면 불가능함을 보이고 ${balanced.map((t) => t.n).join(", ")}만 네 수를 둘씩 가름을 밝힌다.`,
        partial: `${trap.n}을 넣고 나서 한쪽에 ${crowd.join(", ")}가 함께 남는 것을 찾는다.`,
        alternative: `모든 첫 수에서 다음 수를 하나씩 시험해 어떤 것을 골라도 구별할 수 없는 쪽이 있으면 지운다.`,
        error: `${trap.n}에서 한 표시로 답을 알 수 있는 경우만 보고 다른 표시가 나와도 된다고 한다.`,
      },
      {
        full: `${plans.length}가지 방법에서 네 수를 각각 가려낼 수 있음을 보이고 다른 방법은 불가능한 이유를 제시한다.`,
        partial: `${tuple(plans[0]!)}에서 네 수가 구별됨을 보이지만 다른 방법을 빠뜨린다.`,
        alternative: adaptive
          ? `처음 수와 두 번째에 넣을 두 수를 정한 뒤 네 가지 나누는 수로 상자의 표시를 따라가며 결과가 모두 다른 방법만 남긴다.`
          : `가능한 두 수의 짝을 모두 만들고 나누는 수 네 가지마다 두 표시를 적어 같은 결과가 없는 짝을 고른다.`,
        error: adaptive
          ? `${sample.n}에서 ‘딱’일 때 쓸 수를 ‘남음’일 때도 그대로 써서 남은 두 수를 가리지 못한다.`
          : `두 표시를 순서 없이 보고 ‘딱’ 다음 ‘남음’과 ‘남음’ 다음 ‘딱’을 같은 것으로 판단한다.`,
      },
    ],
  };
}
export const signalCases = machines.map(make);
