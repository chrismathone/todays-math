import type { ReasoningCase } from "../types";
import {
  g,
  gramsOnPage,
  kg,
  list,
  mark,
  mass,
  measure,
  minus,
  n,
  plus,
  qty,
  read,
  times,
  weight,
} from "./common";

const parcels = [
  [205, 415, 1120, 1930, 2330],
  [180, 410, 850, 1260, 1585],
  [415, 615, 810, 1290, 2215],
  [245, 865, 1135, 1355, 2920],
  [330, 405, 1160, 1840, 1890],
  [430, 620, 905, 1550, 2110],
  [210, 475, 805, 1500, 2585],
  [280, 495, 590, 1370, 1750],
  [210, 320, 910, 1090, 1470],
  [340, 860, 1140, 1220, 2275],
  [50, 280, 480, 1170, 2920],
  [205, 835, 1115, 1315, 1425],
  [280, 630, 1405, 1840, 2090],
  [120, 580, 835, 1435, 2340],
  [340, 440, 1075, 1775, 2700],
  [450, 680, 740, 1080, 1370],
] as const;

function answerFor(stamps: number, singles: number[]) {
  return `우표 ${n(stamps)}장, 한 개만 담긴 소포의 무게는 ${singles.map(g).join(", ")}`;
}

function make(masses: readonly number[]): ReasoningCase {
  const items = masses.map((total, i) => ({
    total,
    whole: Math.floor(total / 1000),
    part: total % 1000,
    label: i === 4 ? g(total) : weight(total),
  }));
  const [a, b, c, d, e] = [...items].sort((x, y) => x.part - y.part);
  const full = items.map((x) => x.whole);
  const fixed = full.reduce((x, y) => x + y, 0);
  const separate = fixed + items.length;
  const minimum = separate - 2;
  const forced = e.part + a.part > 1000;
  const singles = [e];
  const work = items
    .filter((x) => x.whole)
    .map(({ total, whole, part, label }) => {
      const start = whole === 1 ? "1000" : times(1000, whole);
      return label === g(total)
        ? `${label}에서 ${start}을 빼면 ${minus(total, whole * 1000)}이 남는다.`
        : `${label}은 ${plus(whole * 1000, part)}이므로 ${whole}장을 쓰고 ${part}이 남는다.`;
    });
  const pairs: string[] = [];
  if (forced) {
    pairs.push(
      `남은 수가 가장 큰 ${e.part}에 가장 작은 ${a.part}을 더해도 ${plus(e.part, a.part)}으로 1000보다 크다. 따라서 ${g(e.total)}인 물건은 어느 물건과 짝지어도 우표를 줄일 수 없다. 이 물건을 따로 보내야 나머지 네 개로 우표를 줄이는 두 쌍을 만들 수 있다.`,
    );
  } else {
    pairs.push(
      `남은 수가 가장 큰 ${e.part}에 가장 작은 ${a.part}을 더하면 ${plus(e.part, a.part)}이므로 한 장을 줄일 수 있다. 두 번째로 작은 ${b.part}만 더해도 ${plus(e.part, b.part)}으로 1000보다 크다. 따라서 ${e.part}을 다른 수와 짝지을 때에는 꼭 ${a.part}과 짝지어야 한다.`,
      `우표를 두 장 줄이려면 ${g(a.total)}인 물건을 따로 보낼 수 없다. ${e.part}과 ${a.part}을 묶은 뒤에는 ${b.part}, ${c.part}, ${d.part} 중 둘을 묶고 하나를 따로 보낸다.`,
    );
    for (const [solo, x, y] of [
      [b, c, d],
      [c, b, d],
      [d, b, c],
    ]) {
      const can = x.part + y.part <= 1000;
      if (can) singles.push(solo);
      pairs.push(
        `${g(solo.total)}인 물건을 따로 보내면 남은 한 쌍의 합은 ${plus(x.part, y.part)}이다. ${can ? "1000을 넘지 않아 이 쌍에서도 한 장을 줄일 수 있다" : "1000보다 커서 한 장을 더 줄일 수 없으므로 이 경우는 안 된다"}.`,
      );
    }
  }
  const targets = singles.map((x) => x.total).sort((x, y) => x - y);
  const answer = answerFor(minimum, targets);
  function check(x: typeof a, y: typeof a) {
    const base = x.whole + y.whole,
      used = base + 1;
    return {
      used,
      proof: `${g(x.total)}과 ${g(y.total)}을 합하면 ${plus(x.total, y.total)}이다. ${kg(1)}씩 센 ${plus(x.whole, y.whole)}장에 한 장을 더한 ${plus(base, 1)}장으로 ${times(1000, used)}까지 보낼 수 있다.`,
    };
  }
  const p = check(a, d),
    r = check(b, c);
  return {
    parameters: { masses },
    branch: forced
      ? "한 물건은 짝을 지어도 줄지 않음"
      : singles.length === 4
        ? "꼭 필요한 한 쌍 외의 세 수가 모두 짝을 이룸"
        : "꼭 필요한 한 쌍 외에 함께 보낼 수 없는 짝도 있음",
    content: `우체국 놀이에서 무게가 각각 ${items.map((x) => x.label).join(", ")}인 물건을 한 개나 두 개씩 싸서 모두 보냅니다. 포장지 무게는 뺍니다. 소포마다 ${kg(1)}에 우표 한 장씩 붙이고, 무게가 조금이라도 남으면 한 장을 더 붙입니다. 우표는 적어도 몇 장 필요하며, 그때 물건이 한 개만 담긴 소포의 무게는 얼마인지 모두 구하고, 까닭을 써 보세요.`,
    answer,
    steps: [
      `어떤 물건의 무게에서 ${kg(1)}을 떼어 낼 때마다 우표 한 장이 필요하다. 다른 물건과 함께 보내도 이 장수는 줄지 않는다. 따라서 ${kg(1)}을 채우고 남은 무게를 합칠 때 몇 장을 줄일 수 있는지 살핀다.`,
      `${kg(1)}은 ${g(1000)}이므로 $\\mathrm{g}$ 단위로 맞춘다. ${work.join(" ")} 1000보다 가벼운 물건은 그 무게가 그대로 남는다.`,
      `적힌 순서대로 ${kg(1)}씩 센 우표 수는 ${list(full, "장")}으로 모두 $${full.join("+")}=${fixed}$장이다. 남은 무게는 차례로 ${list(items.map((x) => x.part))}이다. 모두 0보다 크므로 한 개씩 보내면 ${plus(fixed, 5)}장이 필요하다.`,
      `두 개를 함께 보낼 때 남은 두 수의 합이 1000보다 작으면 두 장 대신 한 장이면 된다. 꼭 1000이어도 한 장이다. 1000을 넘으면 많아야 ${plus(999, 999)}으로 ${plus(1000, 1000)}보다 작으므로 두 장이 필요하고 우표를 아낄 수 없다.`,
      `한 쌍마다 많아야 ${minus(2, 1)}장씩 줄어든다. 다섯 개에서 두 개씩 빼면 ${minus(5, 2)}, ${minus(3, 2)}로 한 개가 남으므로 두 쌍까지만 만들 수 있다. 따라서 우표는 적어도 ${minus(separate, 2)}장이다. 이만큼만 쓰려면 두 쌍에서 한 장씩 꼭 줄여야 한다.`,
      `남은 수를 작은 것부터 쓰면 ${list([a.part, b.part, c.part, d.part, e.part])}이다. ${e.part}이 남은 ${g(e.total)}인 물건을 따로 보내면 다른 네 수를 ${plus(a.part, d.part)}, ${plus(b.part, c.part)}로 묶을 수 있다. 둘 다 1000을 넘지 않으므로 두 장을 줄일 수 있다.`,
      `실제 무게로 확인한다. ${p.proof} ${r.proof} ${g(e.total)}인 물건은 따로 ${plus(e.whole, 1)}장이 든다. 두 쌍에 ${plus(p.used, r.used)}장, 따로 보내는 것까지 ${plus(p.used + r.used, e.whole + 1)}장으로 충분하다.`,
      ...pairs,
      `${forced ? "나머지가 가장 큰 물건을 따로 보내는 경우만 가능하다" : "나머지가 가장 큰 물건을 따로 보내거나 다른 물건과 함께 보내는 경우를 모두 확인했다"}. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `다섯 무게를 ${g(1000)}씩 나누어 그만큼에 필요한 우표 ${fixed}장과 남은 수 ${list(items.map((x) => x.part))}를 구한다.`,
        `${g(masses[4])}에서 ${kg(full[4])}을 떼면 ${g(items[4].part)}이 남음을 보인다.`,
        `물건마다 따로 보낼 때 필요한 우표 수를 구해 모두 ${separate}장이 되는지 확인하고 마지막 한 장씩이 맡는 무게를 구한다.`,
        `${g(e.total)}의 남은 무게 ${g(e.part)}을 버려도 된다고 생각한다.`,
      ),
      mark(
        `남은 수를 더해 1000을 넘지 않는 한 쌍에서 한 장씩만 줄어들고 두 쌍까지만 만들 수 있어 적어도 ${minimum}장이 든다고 보인다.`,
        `남은 수 ${a.part}과 ${d.part}을 묶으면 우표 한 장이 줄어든다는 것을 설명한다.`,
        `다섯 물건에서 ${kg(1)}씩 총 ${fixed}번 덜어 내도 각 물건의 무게가 남는다. 소포가 적어도 세 개이므로 적어도 세 장을 더 붙여야 함을 보인다.`,
        `모든 무게를 한 소포에 담은 것처럼 합하여 한 소포에 두 개까지만 담을 수 있다는 조건을 놓친다.`,
      ),
      mark(
        `${g(e.total)}인 물건을 따로 보내어 ${minimum}장을 실제로 쓰고, ${forced ? "이 물건과 묶어 줄일 수 있는 짝이 없음을" : `이 물건과 ${g(a.total)}인 물건을 묶을 때 남은 세 가지를`} 확인하여 가능한 무게 ${targets.length}가지를 모두 찾는다.`,
        `${g(a.total)}과 ${g(d.total)}, ${g(b.total)}과 ${g(c.total)}을 두 쌍으로 보내면 ${minimum}장으로 충분함을 보인다.`,
        `혼자 보낼 물건을 하나씩 정하고 남은 네 개로 두 쌍을 만드는 세 가지 방법마다 소포별로 우표를 세어 ${minimum}장이 되는 것을 고른다.`,
        forced
          ? `${g(e.total)}인 물건과 ${g(a.total)}인 물건을 한 쌍으로 보내도 한 장을 줄일 수 있다고 판단한다.`
          : `${g(e.total)}인 물건을 반드시 따로 보낸다고 생각해 ${g(d.total)}인 물건을 따로 보내는 방법을 빠뜨린다.`,
      ),
    ],
  };
}

export const post = measure({
  id: "reasoning-g3-measure-post",
  section: mass,
  difficulty: "심화상",
  title: "우체국 놀이",
  insight:
    "물건마다 꽉 찬 킬로그램과 그 뒤의 그램을 나누어, 함께 보내면 한 장을 줄일 수 있는 짝을 서로 겹치지 않게 두 쌍 만들 수 있는지 판단한다.",
  cases: parcels.map(make),
  solve(content, figure) {
    const masses = read(
      content,
      figure,
      new RegExp(
        String.raw`^우체국 놀이에서 무게가 각각 ${Array(5).fill(qty).join(", ")}인 물건을 한 개나 두 개씩 싸서 모두 보냅니다\. 포장지 무게는 뺍니다\. 소포마다 \$1\\,\\mathrm\{kg\}\$에 우표 한 장씩 붙이고, 무게가 조금이라도 남으면 한 장을 더 붙입니다\. 우표는 적어도 몇 장 필요하며, 그때 물건이 한 개만 담긴 소포의 무게는 얼마인지 모두 구하고, 까닭을 써 보세요\.$`,
      ),
    ).map(gramsOnPage);
    // Partition the actual five masses, charging every package from its
    // full weight. No remainder ordering or savings formula is used.
    let best = Infinity;
    const possible = new Set<number>();
    function pack(rest: number[], cost: number, alone: number[]) {
      if (!rest.length) {
        if (cost < best) {
          best = cost;
          possible.clear();
        }
        if (cost === best) for (const x of alone) possible.add(x);
        return;
      }
      const [first, ...others] = rest;
      pack(others, cost + Math.ceil(first / 1000), [...alone, first]);
      others.forEach((y, i) =>
        pack(
          others.filter((_, j) => i !== j),
          cost + Math.ceil((first + y) / 1000),
          alone,
        ),
      );
    }
    pack(masses, 0, []);
    return answerFor(
      best,
      [...possible].sort((x, y) => x - y),
    );
  },
});
