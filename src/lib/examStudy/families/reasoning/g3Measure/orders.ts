import type { ReasoningCase } from "../types";
import {
  bottle,
  capacity,
  list,
  litresWork,
  mark,
  measure,
  ml,
  n,
  plus,
  qty,
  read,
  tuple,
  volume,
} from "./common";

type Request = readonly [from: number, to: number];
type Order = readonly [step: number, ...teams: Request[]];
// The two outer requests cannot share. In the four-team orders either or
// both of the inner teams may need the larger size.
const batches: readonly Order[] = [
  [100, [800, 1000], [900, 1400], [1300, 1500]],
  [100, [900, 1000], [1000, 1500], [1300, 1600]],
  [100, [1200, 1400], [1400, 1700], [1700, 1800]],
  [200, [800, 1200], [1200, 1800], [1600, 2000]],
  [200, [1000, 1200], [1200, 1600], [1600, 2200]],
  [50, [700, 850], [800, 1350], [1300, 1400]],
  [50, [900, 1000], [1000, 1150], [1100, 1250]],
  [50, [1150, 1300], [1200, 1500], [1500, 1550]],
  [100, [600, 800], [700, 1200], [800, 1300], [1200, 1400]],
  [100, [800, 1100], [1000, 1400], [1100, 1500], [1400, 1600]],
  [100, [1200, 1400], [1300, 1700], [1400, 1800], [1700, 2000]],
  [200, [800, 1200], [1000, 1600], [1200, 1800], [1600, 2000]],
  [200, [800, 1400], [1000, 1800], [1400, 2000], [1800, 2200]],
  [50, [950, 1050], [1000, 1200], [1050, 1300], [1200, 1350]],
  [50, [800, 900], [850, 1150], [900, 1250], [1100, 1300]],
  [50, [1150, 1300], [1250, 1450], [1300, 1550], [1450, 1600]],
];
const names = ["가", "나", "다", "라"];
const result = (count: number, sets: readonly number[][]) =>
  `${n(count)}종류, ${sets.map(tuple).join(", ")}`;

function make([step, ...teams]: Order): ReasoningCase {
  const last = teams.length - 1;
  const requests = teams
    .map(([a, b], i) => `${names[i]} 모둠은 ${ml(a)}부터 ${bottle(b)}까지`)
    .join(", ");
  function sizes(i: number) {
    const [lo, hi] = teams[i];
    const available = [lo],
      sums: string[] = [];
    for (let size = lo; size < hi; size += step) {
      available.push(size + step);
      sums.push(plus(size, step));
    }
    return {
      available,
      work: `${names[i]} 모둠은 ${lo}부터 ${step}씩 더하면 ${sums.join(", ")}이다. 양 끝도 되므로 고를 수 있는 들이는 ${list(available)}이다.`,
    };
  }
  const small = sizes(0),
    big = sizes(last);
  const ways: number[][] = [];
  const checks = small.available.map((left) => {
    const missed = teams
      .slice(1, last)
      .map(([low, high], j) => ({ low, high, name: names[j + 1] }))
      .filter((t) => t.low > left);
    const why = teams
      .slice(1, last)
      .map(([low, high], j) => {
        const who = names[j + 1];
        return low > left
          ? `${who} 모둠은 ${low}부터라서 작은 병을 쓸 수 없다.`
          : `${who} 모둠은 ${low}부터 ${high}까지이므로 작은 병을 쓸 수 있다.`;
      })
      .join(" ");
    const cap = Math.min(big.available.at(-1)!, ...missed.map((t) => t.high));
    const keep = big.available.filter((n) => n <= cap);
    const reject = big.available.filter((n) => n > cap);
    const limit = missed.find((t) => t.high === cap);
    const detail = limit
      ? `${missed.map((t) => t.name).join(", ")} 모둠은 큰 병을 써야 한다. 큰 병은 모두 ${big.available[0]}부터이므로 원하는 가장 작은 들이보다 작지는 않다. ${missed.map((t) => `${t.name} 모둠은 ${t.high}까지만 허용한다.`).join(" ")} 그러므로 큰 병은 ${cap}까지만 된다. 그래서 ${list(reject)}는 안 되고 ${list(keep)}만 된다.`
      : `가운데 모둠은 모두 작은 병을 쓸 수 있어 큰 병은 ${list(keep)} 중 어느 것이든 된다.`;
    for (const right of keep) ways.push([left, right]);
    return `작은 병이 ${left}이면 ${why} ${detail}`;
  });
  const answer = result(2, ways);
  const one = ways[0];
  return {
    parameters: { step, teams },
    branch:
      teams.length === 4
        ? "가운데 두 모둠이 서로 다른 크기를 쓸 수도 있음"
        : "가운데 한 모둠만 맞추면 됨",
    content: `물병의 들이는 ${ml(step)} 단위로만 정합니다. ${requests}를 원합니다. 두 끝의 들이도 고를 수 있습니다. 모둠마다 한 크기씩 골라 가장 적은 종류로 주문하려 합니다. 종류 수와 가능한 들이의 모임을 모두 구하고, 까닭을 써 보세요.`,
    answer,
    steps: [
      "한 크기가 여러 모둠의 조건에 맞으면 같은 종류로 주문할 수 있다. 먼저 원하는 들이가 전혀 겹치지 않아 꼭 다른 종류를 써야 하는 두 모둠을 찾는다.",
      litresWork(teams.map((t) => t[1])),
      `가 모둠이 고를 수 있는 가장 큰 들이는 ${teams[0][1]}이고 ${names[last]} 모둠이 고를 수 있는 가장 작은 들이는 ${teams[last][0]}이다. $${teams[0][1]}<${teams[last][0]}$이므로 한 종류로는 안 된다. 두 종류라면 가 모둠은 작은 병, ${names[last]} 모둠은 큰 병을 써야 한다.`,
      small.work,
      big.work,
      `가 모둠의 작은 병을 먼저 고른다. 그 병이 맞는 모둠은 가 모둠과 같은 종류를 쓰면 된다. 작은 병이 맞지 않는 모둠은 모두 ${names[last]} 모둠과 같은 큰 병을 쓸 수 있어야 한다.`,
      ...checks,
      `실제로 작은 병을 ${one[0]}, 큰 병을 ${one[1]}로 고르면 가 모둠은 ${one[0]}, ${names[last]} 모둠은 ${one[1]}을 쓴다. ${teams
        .slice(1, last)
        .map(
          ([a, b], i) =>
            `${names[i + 1]} 모둠은 ${a}부터 ${b}까지에 드는 ${one[1]}을 쓸 수 있다.`,
        )
        .join(" ")} 따라서 두 종류면 충분하다.`,
      `가 모둠의 선택을 하나도 빠뜨리지 않았고 각 경우에 남긴 큰 병으로 나머지 모둠의 조건도 맞출 수 있다. 들이를 작은 것부터 $\\mathrm{mL}$ 단위로 묶으면 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `가 모둠에 가능한 가장 큰 ${ml(teams[0][1])}보다 ${names[last]} 모둠에 필요한 ${ml(teams[last][0])}가 커서 두 종류가 꼭 필요함을 보인다.`,
        `가 모둠이 원하는 가장 큰 들이를 ${ml(teams[0][1])}로 고쳐 나타낸다.`,
        `한 병이 ${names[last]} 모둠의 조건을 만족하면 적어도 ${ml(teams[last][0])}이므로 가에는 쓸 수 없다고 설명한다.`,
        `이웃한 두 모둠끼리 원하는 들이가 겹치므로 한 종류면 된다고 본다.`,
      ),
      mark(
        `${ml(step)} 단위로 가 모둠의 ${small.available.length}가지와 ${names[last]} 모둠의 ${big.available.length}가지를 양 끝까지 찾는다.`,
        `가 모둠에 쓸 수 있는 ${list(small.available)}을 빠짐없이 적는다.`,
        `각 모둠이 원하는 큰 들이에서 ${ml(step)}씩 빼서 작은 들이에 닿을 때까지 적는다.`,
        `끝값이 빠진다고 생각하여 ${ml(small.available[0])}를 제외한다.`,
      ),
      mark(
        `작은 병이 맞지 않는 모둠을 큰 병으로 모두 채워야 한다고 설명하고 ${ways.length}가지 모두 가능함을 보인다.`,
        `${tuple(one)}로 모든 모둠이 쓸 수 있는 병을 각각 하나씩 정한다.`,
        `큰 들이 ${list(big.available)} 중 하나씩을 먼저 정한 뒤 쓸 수 없는 모둠끼리 함께 고를 수 있는 작은 들이를 남긴다.`,
        `가 모둠과 ${names[last]} 모둠만 보고 ${tuple([small.available[0], big.available.at(-1)!])}까지 포함한다.`,
      ),
    ],
  };
}

const band = String.raw`${qty}부터 ${qty}까지`;
export const orders = measure({
  id: "reasoning-g3-measure-orders",
  section: capacity,
  difficulty: "심화상",
  title: "모둠별 물병 주문",
  insight:
    "원하는 들이가 겹치지 않는 모둠은 반드시 다른 크기를 써야 한다. 한 크기를 고를 때마다 그 병을 못 쓰는 모둠이 모두 같은 다른 크기를 쓸 수 있는지 따져야 한다.",
  cases: batches.map(make),
  solve(content, figure) {
    const [step, ...printed] = read(
      content,
      figure,
      new RegExp(
        String.raw`^물병의 들이는 \$([1-9]\d{1,2})\\,\\mathrm\{mL\}\$ 단위로만 정합니다\. 가 모둠은 ${band}, 나 모둠은 ${band}, 다 모둠은 ${band}(?:, 라 모둠은 ${band})?를 원합니다\. 두 끝의 들이도 고를 수 있습니다\. 모둠마다 한 크기씩 골라 가장 적은 종류로 주문하려 합니다\. 종류 수와 가능한 들이의 모임을 모두 구하고, 까닭을 써 보세요\.$`,
      ),
    );
    const pitch = Number(step);
    const requests: number[][] = [];
    for (let i = 0; i < printed.length; i += 2) {
      if (printed[i] === undefined) break;
      const low = volume(printed[i]),
        high = volume(printed[i + 1]);
      if (low > high || high > 3000 || pitch < 50)
        throw Error("주문 범위를 확인하세요.");
      const choices: number[] = [];
      for (let x = pitch; x <= high; x += pitch) if (x >= low) choices.push(x);
      if (!choices.length) throw Error("고를 물병이 없습니다.");
      requests.push(choices);
    }
    // Satisfy the requests one at a time. Keep all and only minimum sets,
    // without assuming how many sizes are needed or which teams share.
    const best = new Map<string, number[]>();
    let bound = requests.length;
    function fill(index: number, used: number[]) {
      if (used.length > bound) return;
      if (index === requests.length) {
        const sorted = used.slice().sort((a, b) => a - b);
        if (used.length < bound) best.clear();
        bound = used.length;
        best.set(sorted.join(","), sorted);
        return;
      }
      const choices = requests[index];
      if (used.some((x) => choices.includes(x))) fill(index + 1, used);
      else for (const x of choices) fill(index + 1, [...used, x]);
    }
    fill(0, []);
    const ordered = [...best.values()].sort((a, b) => {
      for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
      return 0;
    });
    return result(bound, ordered);
  },
});
