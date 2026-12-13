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
  times,
  volume,
} from "./common";

type Request = readonly [from: number, to: number];
type Order = readonly [step: number, ...teams: Request[]];
// Some orders have one isolated request. For the remaining teams the
// two outer requests cannot share, but either may serve the inner teams.
const batches: readonly Order[] = [
  [100, [800, 1000], [900, 1400], [1300, 1500]],
  [100, [900, 1000], [1000, 1500], [1300, 1600]],
  [100, [1200, 1400], [1400, 1700], [1700, 1800]],
  [200, [800, 1200], [1200, 1800], [1600, 2000]],
  [200, [1000, 1200], [1200, 1600], [1600, 2200]],
  [50, [750, 850], [800, 1350], [1300, 1400]],
  [50, [900, 1000], [1000, 1150], [1100, 1250]],
  [50, [1150, 1300], [1200, 1500], [1500, 1550]],
  [100, [600, 800], [700, 1200], [800, 1300], [1200, 1400]],
  [100, [800, 1100], [1000, 1400], [1100, 1500], [1400, 1600]],
  [100, [1200, 1400], [1300, 1600], [1400, 1800], [1600, 1900]],
  [200, [800, 1200], [1000, 1600], [1200, 1800], [1600, 2000]],
  [200, [800, 1000], [1000, 1400], [1400, 1600], [1800, 2000]],
  [50, [850, 900], [1050, 1100], [1100, 1250], [1250, 1300]],
  [50, [950, 1000], [1000, 1200], [1200, 1250], [1400, 1450]],
  [100, [800, 900], [1100, 1200], [1200, 1500], [1500, 1600]],
];
const names = ["가", "나", "다", "라"];
const result = (count: number, sets: readonly number[][]) =>
  `${n(count)}종류, 들이는 $\\mathrm{mL}$ 단위로 ${sets.map(tuple).join(", ")}`;

function make([step, ...teams]: Order): ReasoningCase {
  const end = teams.length - 1;
  const first = teams[0][1] < teams[1][0] ? 1 : 0;
  const last = teams[end - 1][1] < teams[end][0] ? end - 1 : end;
  const outside = first ? 0 : last < end ? end : -1;
  const smallTeam = names[first],
    bigTeam = names[last];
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
      work: `${names[i]} 모둠은 ${lo}부터 ${step}씩 더해 ${sums.join(", ")}이므로 ${list(available)}을 고를 수 있다.`,
    };
  }
  const small = sizes(first),
    big = sizes(last);
  const extra = outside === -1 ? null : sizes(outside);
  const count = extra ? 3 : 2;
  const whySeparate = extra
    ? [
        first
          ? `가 모둠은 ${teams[0][1]}까지인데 나, 다, 라 모둠은 각각 ${list(teams.slice(1).map((t) => t[0]))}부터라서 가 모둠에는 한 종류가 따로 필요하다.`
          : `라 모둠은 ${teams[end][0]}부터인데 가, 나, 다 모둠은 각각 ${list(teams.slice(0, end).map((t) => t[1]))}까지라서 라 모둠에는 한 종류가 따로 필요하다.`,
        extra.work,
      ]
    : [];
  const middle = teams
    .slice(first + 1, last)
    .map(([low, high], j) => ({ low, high, name: names[first + 1 + j] }));
  const ways: number[][] = [];
  // Group consecutive choices only while exactly the same teams can use
  // the small bottle. All rejected large sizes remain visible in the proof.
  const groups: { lefts: number[]; missed: typeof middle }[] = [];
  for (const left of small.available) {
    const missed = middle.filter((t) => t.low > left);
    const previous = groups.at(-1);
    if (previous && previous.missed.length === missed.length)
      previous.lefts.push(left);
    else groups.push({ lefts: [left], missed });
  }
  const checks = groups.map(({ lefts, missed }) => {
    const why = middle
      .map((t) =>
        missed.includes(t)
          ? `${t.name} 모둠은 ${t.low}부터라서 큰 병이 필요하다.`
          : `${t.name} 모둠은 ${t.low}부터 ${t.high}까지라서 작은 병이 맞는다.`,
      )
      .join(" ");
    const cap = Math.min(big.available.at(-1)!, ...missed.map((t) => t.high));
    const keep = big.available.filter((n) => n <= cap);
    const reject = big.available.filter((n) => n > cap);
    const detail = missed.length
      ? `${missed.map((t) => `${t.name} 모둠은 ${t.high}`).join(", ")}까지만 되므로 큰 병은 ${cap}까지이다. ${reject.length ? `${list(reject)}을 빼면 ` : ""}${list(keep)}만 남는다.`
      : `큰 병은 ${list(keep)} 중 어느 것이든 된다.`;
    for (const left of lefts)
      for (const right of keep) ways.push([left, right]);
    return `작은 병이 ${lefts.map(n).join(" 또는 ")}이면 ${why} ${detail}`;
  });
  const combine = (pair: number[], other: number) =>
    first ? [other, ...pair] : [...pair, other];
  const choices = !extra
    ? ways
    : first
      ? extra.available.flatMap((x) => ways.map((pair) => combine(pair, x)))
      : ways.flatMap((pair) => extra.available.map((x) => combine(pair, x)));
  const answer = result(count, choices);
  const one = ways[0];
  const miss = [small.available[0], big.available.at(-1)!];
  const example = extra ? combine(miss, extra.available[0]) : miss;
  const finalGroup = extra
    ? ` ${names[outside]} 모둠에는 ${extra.available[0]}을 고르면 된다.`
    : "";
  return {
    parameters: { step, teams },
    branch: extra
      ? first
        ? "첫 모둠에 따로 한 종류가 필요"
        : "마지막 모둠에 따로 한 종류가 필요"
      : teams.length === 4
        ? "가운데 두 모둠이 서로 다른 크기를 쓸 수도 있음"
        : "가운데 한 모둠만 맞추면 됨",
    content: `물병은 ${ml(step)} 단위로 만듭니다. ${requests}를 원합니다. 양 끝도 고를 수 있습니다. 모둠마다 한 크기씩 고를 때 가장 적은 종류 수와 그때 가능한 들이를 묶어 모두 구하고, 까닭을 써 보세요.`,
    answer,
    steps: [
      "같은 크기를 고르면 한 종류로 센다. 원하는 들이가 겹치지 않는 모둠부터 찾는다.",
      litresWork(teams.map((t) => t[1])),
      ...whySeparate,
      `${smallTeam} 모둠은 ${teams[first][1]}까지이고 ${bigTeam} 모둠은 ${teams[last][0]}부터이다. $${teams[first][1]}<${teams[last][0]}$이므로 두 모둠에는 각각 작은 병과 큰 병이 필요하다. ${extra ? `${names[outside]} 모둠까지 적어도 세 종류가 필요하다.` : "적어도 두 종류가 필요하다."}`,
      small.work,
      big.work,
      `종류가 늘지 않으려면 작은 병이 맞지 않는 모둠은 큰 병을 써야 한다. 큰 병은 ${big.available[0]}부터여서 ${middle.map((t) => `${t.name} 모둠의 ${t.low}`).join(", ")}보다 크므로 어디까지 되는지 살핀다.`,
      ...checks,
      `실제로 ${smallTeam} 모둠이 ${one[0]}, ${bigTeam} 모둠이 ${one[1]}을 고르면 ${middle.map((t) => `${t.name} 모둠도 ${t.low}부터 ${t.high}까지여서 ${one[1]}을 쓸 수 있다.`).join(" ")}${finalGroup} ${count}종류면 충분하다.`,
      `작은 병마다 가능한 큰 병을 모두 찾았다. ${extra ? `각 짝에 ${names[outside]} 모둠이 고를 수 있는 ${list(extra.available)} 중 하나씩을 넣는다. ${ways.length}쌍에 ${extra.available.length}가지씩이므로 ${times(ways.length, extra.available.length)}가지이다. ` : ""}따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `${smallTeam} 모둠의 ${ml(teams[first][1])}보다 ${bigTeam} 모둠의 ${ml(teams[last][0])}가 크고${extra ? ` ${names[outside]} 모둠도 따로 골라야 하므로` : " 두 모둠이 함께 쓸 크기가 없으므로"} 적어도 ${count}종류가 필요함을 보인다.`,
        `${smallTeam} 모둠이 원하는 가장 큰 들이를 ${ml(teams[first][1])}로 나타낸다.`,
        `${ml(teams[last][0])}부터 고르는 ${bigTeam} 모둠의 병을 먼저 정하고 ${smallTeam} 모둠${extra ? `과 ${names[outside]} 모둠이 모두 다른 병을 고를 수밖에 없음` : "이 같은 병을 고를 수 없음"}을 보인다.`,
        extra
          ? `${names[outside]} 모둠이 원하는 들이는 다른 모둠과 전혀 겹치지 않는다는 점을 놓친다.`
          : `이웃한 두 모둠끼리 원하는 들이가 겹치므로 한 종류면 된다고 본다.`,
      ),
      mark(
        `${ml(step)} 단위로 ${smallTeam} 모둠의 ${small.available.length}가지와 ${bigTeam} 모둠의 ${big.available.length}가지${extra ? `, ${names[outside]} 모둠의 ${extra.available.length}가지` : ""}를 양 끝까지 찾는다.`,
        `${smallTeam} 모둠에 쓸 수 있는 ${list(small.available)}을 빠짐없이 적는다.`,
        `각 모둠이 원하는 큰 들이에서 ${ml(step)}씩 빼서 작은 들이에 닿을 때까지 적는다.`,
        `끝값이 빠진다고 생각하여 ${ml(small.available[0])}를 제외한다.`,
      ),
      mark(
        `작은 병이 맞지 않는 모둠을 큰 병으로 모두 채워야 한다고 설명하고 ${choices.length}가지 모두 가능함을 보인다.`,
        `${tuple(choices[0])}로 모든 모둠이 쓸 수 있는 병을 각각 하나씩 정한다.`,
        `큰 병을 ${list(big.available)} 중 하나씩 정한 뒤 가운데에서 그 병을 못 쓰는 모둠끼리 함께 고를 수 있는 작은 병을 남긴다.${extra ? ` 여기에 ${names[outside]} 모둠에 맞는 들이를 하나씩 붙인다.` : ""}`,
        `${middle[0].name} 모둠이 쓸 수 있는 병이 없는데도 ${tuple(example)}까지 포함한다.`,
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
        String.raw`^물병은 \$([1-9]\d{1,2})\\,\\mathrm\{mL\}\$ 단위로 만듭니다\. 가 모둠은 ${band}, 나 모둠은 ${band}, 다 모둠은 ${band}(?:, 라 모둠은 ${band})?를 원합니다\. 양 끝도 고를 수 있습니다\. 모둠마다 한 크기씩 고를 때 가장 적은 종류 수와 그때 가능한 들이를 묶어 모두 구하고, 까닭을 써 보세요\.$`,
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
