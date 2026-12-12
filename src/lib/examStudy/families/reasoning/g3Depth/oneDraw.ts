import type { ReasoningCase } from "../types";
import { minus, plus } from "./shared";
import { cap, ml, toMillilitres } from "./volume";

type Job = readonly [
  bottles: readonly [number, number, number, number],
  draw: number,
];

const jobs: readonly Job[] = [
  [[950, 550, 300, 350], 1050],
  [[850, 900, 550, 200], 1100],
  [[650, 950, 750, 200], 1450],
  [[750, 850, 350, 950], 1150],
  [[950, 200, 450, 850], 1200],
  [[350, 950, 550, 850], 1250],
  [[600, 300, 900, 200], 1150],
  [[950, 850, 450, 550], 1300],
  [[300, 350, 950, 600], 1050],
  [[600, 950, 850, 600], 1400],
  [[600, 700, 300, 200], 1050],
  [[850, 550, 900, 850], 1450],
  [[750, 800, 200, 950], 1600],
  [[800, 250, 900, 200], 1050],
  [[200, 950, 250, 750], 1050],
  [[200, 300, 850, 850], 1050],
];

function make([bottles, draw]: Job): ReasoningCase {
  const labels = ["가", "나", "다", "라"];
  const [a, b, c, d] = bottles;
  const total = a + b + c + d,
    final = total - draw;
  // The amounts increase on both sides of the one withdrawal. It suffices
  // to compare the amounts just before the withdrawal and at the very end.
  const pairs = labels.flatMap((first, i) =>
    labels.slice(i + 1).map((other, k) => {
      const j = i + k + 1;
      return {
        name: first + "·" + other,
        amount: bottles[i] + bottles[j],
        work: plus(bottles[i], bottles[j]),
      };
    }),
  );
  const triples = [3, 2, 1, 0].map((j) => ({
    name: labels.filter((_, i) => i !== j).join("·"),
    amount: total - bottles[j],
    work: minus(total, bottles[j]),
  }));
  const groups = [...pairs, ...triples];
  const enough = groups.filter((g) => g.amount >= draw);
  const lowest = Math.min(...enough.map((t) => t.amount));
  const best = Math.max(lowest, final);
  const winners = enough.filter((g) => g.amount <= best);
  const tooSmall = pairs.find((g) => g.amount < draw)!;
  const tooMuch = pairs.find((g) => g.amount > best)!;
  const list = winners.map((g) => g.name).join(", ");
  const over = groups
    .filter((g) => g.amount > best)
    .map((g) => g.name)
    .join(", ");
  const tied = bottles.find((v, i) => bottles.indexOf(v) !== i);
  const distinct =
    tied === undefined
      ? ""
      : `${labels.filter((_, i) => bottles[i] === tied).join(", ")} 병은 물의 양이 ${tied}로 같아도 서로 다른 병이므로 따로 센다. `;
  const answer = `${cap(best)}, ${list}`;
  return {
    parameters: { bottles, draw },
    branch: lowest > final ? "before-draw" : "after-refill",
    content: `가, 나, 다, 라 병에 물이 차례로 ${bottles.map(ml).join(", ")} 들어 있습니다. 빈 통에 네 병의 물을 한 병씩 남김없이 붓습니다. 순서는 자유이고, 어느 한 병을 다 부은 직후에 딱 한 번 통에서 ${cap(draw)}를 덜어 냅니다. 통이 넘치거나 덜어 낼 물이 모자라면 안 됩니다. 쓸 수 있는 가장 작은 통의 들이를 구하고 그때 물을 덜기 전까지 고를 수 있는 병의 모임을 모두 찾아 설명하세요. 같은 병들을 골랐다면 붓는 순서가 달라도 한 가지로 셉니다.`,
    answer,
    steps: [
      `물을 덜기 전에는 부을 때마다 물이 늘고, 덜고 난 뒤에도 남은 물을 부을 때마다 물이 늘어난다. 그래서 덜기 직전과 맨 마지막의 양 중 더 많은 쪽까지 담을 수 있어야 한다.`,
      toMillilitres([draw]),
      `가 병과 나 병의 물을 합하면 ${plus(a, b)}, 다와 라의 양은 ${plus(c, d)}이다. 네 병은 전부 ${plus(a + b, c + d)}이고, 어느 때 덜어도 마지막에 남는 양은 ${minus(total, draw)}이다.`,
      `가장 많은 한 병도 ${Math.max(...bottles)}밖에 되지 않아 ${draw}을 덜 수 없다. ${distinct}두 병은 앞에 적힌 병과 뒤에 적힌 병을 차례로 짝지으면 ${pairs.map((p) => `${p.name}는 ${p.work}`).join(", ")}이다.`,
      `세 병은 전체에서 빠지는 한 병의 양만 빼면 된다. ${triples.map((g) => `${g.name}는 ${g.work}`).join(", ")}이다. 네 병을 먼저 부으면 ${total}을 전부 담아야 한다.`,
      `${draw}보다 적은 ${groups
        .filter((g) => g.amount < draw)
        .map((g) => g.name)
        .join(
          ", ",
        )}에서는 물이 모자란다. 남은 경우에서 덜기 직전의 양은 적어도 ${lowest}이다. ${lowest > final ? `마지막의 ${final}보다도 많으므로 ${lowest}보다 작은 통은 쓸 수 없다.` : `하지만 마지막에 ${final}을 담아야 하므로 ${final}보다 작은 통은 쓸 수 없다. 덜기 직전에도 이 양까지는 들어간다.`}`,
      `먼저 부을 모임을 ${over} 중 하나로 정하거나 네 병을 전부 부으면 덜기 전에 이미 ${best}을 넘는다. 따라서 덜기 직전에 ${draw} 이상이고 ${best} 이하인 ${list}만 남는다.`,
      ...winners.map(
        (g) =>
          `${g.name}를 먼저 부으면 덜고 남는 양은 ${minus(g.amount, draw)}이다. 아직 붓지 않은 물은 ${minus(total, g.amount)}이므로 마지막에는 ${plus(g.amount - draw, total - g.amount)}이 된다. 두 때 모두 ${best}을 넘지 않는다.`,
      ),
      `${ml(best)}에서 ${ml(1000)}를 ${cap(1000)}로 바꾸면 ${minus(best, 1000)}만큼의 물이 남는다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `한 번 덜어 내는 때를 기준으로 물이 늘어나는 두 구간을 찾아 덜기 직전의 양과 마지막 양 ${ml(final)}를 비교해야 함을 설명한다.`,
        partial: `네 병의 물 ${ml(total)}에서 ${ml(draw)}를 덜어 내면 순서와 관계없이 ${ml(final)}가 남음을 구한다.`,
        alternative: `부은 순서에 따라 물의 양을 하나씩 적어 가장 많이 담겨 있을 때를 표시한다.`,
        error:
          lowest > final
            ? `마지막에 ${ml(final)}가 남으므로 그만큼만 담을 수 있으면 된다고 본다.`
            : `덜기 전의 가장 작은 양 ${ml(lowest)}만 보고 나중에 넣을 물을 빠뜨린다.`,
      },
      {
        full: `네 병 중 먼저 부을 모임을 크기별로 빠짐없이 만들고 ${ml(draw)}를 덜 수 있는 가장 작은 합 ${ml(lowest)}를 찾는다.`,
        partial: `두 병씩 짝을 지어 ${tooSmall.name}의 ${ml(tooSmall.amount)}로는 물이 모자람을 보인다.`,
        alternative: `가 병을 먼저 넣는 쪽과 나중에 넣는 쪽으로 가른 다음 나, 다, 라 병을 먼저 넣을지 각각 정해 가능한 모임을 조사한다.`,
        error: `${tooSmall.name}에서 물을 덜고 나중에 다른 병을 부어 부족한 양을 채울 수 있다고 본다.`,
      },
      {
        full: `${cap(best)}보다 작으면 불가능한 이유를 대고 ${list}에서 덜기 전과 마지막의 양을 확인한다.`,
        partial: `${winners[0]!.name}를 먼저 붓는 방법이 가능함을 보이지만 더 작은 통을 쓸 수 없는 이유를 빠뜨린다.`,
        alternative: `통의 빈자리를 기준으로 ${cap(best)}일 때 가능한 모임을 찾고 그보다 작아지면 어느 때 물이 넘치는지 설명한다.`,
        error: `${tooMuch.name}를 먼저 부어도 마지막 양만 들어가면 된다고 보고 덜기 직전에 넘치는 것을 놓친다.`,
      },
    ],
  };
}
export const oneDrawCases = jobs.map(make);
