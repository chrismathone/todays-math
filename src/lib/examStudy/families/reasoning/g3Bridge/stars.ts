import type { ReasoningCase } from "../types";
import {
  bridge,
  comparison,
  frac,
  list,
  mark,
  minus,
  range,
  read,
} from "./common";

type Given = readonly [parts: number, fixed: number, between: number];
// One side must be packed from end to end. The other has room to move
// every selection one place, so none of those cards is compulsory.
const givens: readonly Given[] = [
  [11, 5, 1],
  [13, 8, 1],
  [15, 5, 1],
  [13, 6, 1],
  [15, 7, 1],
  [17, 10, 1],
  [15, 9, 1],
  [17, 8, 1],
  [15, 7, 2],
  [16, 9, 2],
  [18, 7, 2],
  [19, 12, 2],
  [18, 10, 2],
  [19, 9, 2],
  [21, 10, 2],
  [22, 12, 2],
];

function make([parts, fixed, between]: Given): ReasoningCase {
  const skip = between + 1;
  const required = frac(fixed, parts);
  const side = (name: string, start: number, last: number) => {
    const picks = range(start, last).filter((x) => (x - start) % skip === 0);
    const groups = picks.map(
      (x) => `$(${range(x, Math.min(x + between, last)).join(", ")})$`,
    );
    return {
      name,
      start,
      last,
      picks,
      tight: picks.at(-1) === last,
      description: `${name} 쪽의 분자를 앞에서부터 ${skip}개씩 묶으면 ${groups.join(", ")}이다. 한 묶음에서 두 장을 고르면 분자의 차는 많아야 ${minus(skip, 1)}이므로 사이를 충분히 띄울 수 없다. 따라서 마지막 묶음에 몇 장이 남아도 묶음마다 많아야 한 장, 모두 많아야 ${picks.length}장이다.`,
    };
  };
  const left = side("작은", 1, fixed - skip);
  const right = side("큰", fixed + skip, parts - 1);
  const [tight, free] = left.tight ? [left, right] : [right, left];
  const total = left.picks.length + right.picks.length + 1;
  const positions = [...left.picks, fixed, ...right.picks];
  const gaps = (values: number[]) =>
    values
      .slice(1)
      .map((x, i) => minus(x, values[i]))
      .join(", ");
  const shifted = free.picks.map((x) => x + 1);
  const compulsory = tight.picks.map((x) => frac(x, parts)).join(", ");
  const answer = `${total}장, ${compulsory}`;
  const trial = free === left ? [...shifted, fixed] : [fixed, ...shifted];

  return {
    parameters: { parts, fixed, between },
    branch: `${tight.name} 분수 쪽이 꽉 차고 ${between === 1 ? "한" : "두"} 장씩 띄우기`,
    content: `크기가 같은 카드를 각각 똑같이 ${parts}칸으로 나누어, 한 칸만 칠한 것부터 한 칸만 남기고 칠한 것까지 칸 수마다 한 장씩 만들었습니다. 한 장의 전체 칸 수를 분모로 하여 칠한 부분을 분수로 나타내고 분수가 작은 카드부터 늘어놓았습니다. ${required}인 카드에는 꼭 별을 붙이고, 별이 붙은 어느 두 장 사이에도 별이 없는 카드를 적어도 ${between}장 둡니다. 가장 많이 별을 붙일 수 있는 장수와 그때 처음 정한 카드 말고도 반드시 별이 붙는 카드의 분수를 모두 구하고, 그 이유를 써 보세요.`,
    answer,
    steps: [
      `같은 크기의 카드를 똑같이 ${parts}칸으로 나누었으므로 한 칸의 크기가 같다. 분모가 ${parts}로 같아서 칠한 칸 수인 분자가 클수록 분수가 크다. 따라서 분자는 1부터 ${minus(parts, 1)}까지 차례로 놓인다.`,
      `별이 없는 카드가 사이에 적어도 ${between}장 있어야 하므로 별을 붙인 카드만 순서대로 읽으면 옆의 두 분자는 적어도 $${between}+1=${skip}$만큼 차이 나야 한다. 분자가 ${fixed}인 카드에는 별이 붙으므로 작은 쪽은 $${fixed}-${skip}=${left.last}$까지, 큰 쪽은 $${fixed}+${skip}=${right.start}$부터 붙일 수 있다.`,
      left.description,
      right.description,
      `처음 정한 한 장까지 더하면 많아야 $${left.picks.length}+1+${right.picks.length}=${total}$장이다. 각 묶음의 첫 장을 골라 분자가 ${list(positions)}인 카드에 붙이면 차가 차례로 ${gaps(positions)}이므로 실제로 ${total}장에 붙일 수 있다.`,
      `어느 한쪽에서라도 한 장을 덜 고르면 다른 쪽에서 더 고를 수 없으므로 ${tight.name} 쪽에서는 꼭 ${tight.picks.length}장을 골라야 한다. 분자 ${tight.start}부터 ${skip}씩 커지게 골라도 ${list(tight.picks)}로 끝 번호 ${tight.last}까지 다 쓴다.`,
      `이 중 한 자리라도 늦추면 그다음 자리도 ${skip}씩은 떨어져야 하므로 마지막은 빨라도 $${tight.last}+1=${tight.last + 1}$이 된다. ${tight.last}을 넘어서므로 이쪽은 다른 선택이 없다.`,
      `${free.name} 쪽에서는 ${list(free.picks)} 대신 한 자리씩 늦춘 ${list(shifted)}도 고를 수 있다. ${shifted.at(-1) === free.last ? `마지막 분자가 끝 번호 ${free.last}에 맞고` : `마지막 분자 ${shifted.at(-1)}은 끝 번호 ${free.last}보다 작고`}, 처음 정한 카드까지 넣어 이웃한 분자끼리 빼면 ${gaps(trial)}이다. 두 선택에 함께 들어가는 분자가 없으므로 이쪽에서 반드시 고를 카드는 없다.`,
      `따라서 가장 많은 장수와 처음 정한 카드 외에 반드시 별이 붙는 카드의 분수는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `분모가 ${parts}인 분수의 순서를 이용해 분자 ${fixed} 양쪽에서 ${left.last}까지와 ${right.start}부터만 남긴다.`,
        `분자가 1부터 ${parts - 1}까지 차례로 놓이는 이유를 설명한다.`,
        `같은 크기의 그림 카드를 칠한 칸 수대로 놓고 ${required} 양쪽으로 ${between}장씩 뒤집어 제외한다.`,
        `분자의 차를 ${between}로 잡아 사이에 놓이는 카드가 한 장 모자란다.`,
      ),
      mark(
        `두 쪽의 한계를 각각 ${left.picks.length}장과 ${right.picks.length}장으로 밝히고 ${total}장이 되는 배치를 확인한다.`,
        `분자 ${list(positions)}를 골라 조건에 맞게 ${total}장을 놓는다.`,
        `각 쪽의 첫 장에서 시작해 ${skip}칸씩 움직여도 한 장을 더 놓으려면 각 쪽의 끝을 넘게 됨을 보인다.`,
        `묶음에서 한 장씩 고른 뒤 처음 정한 ${required}를 세지 않는다.`,
      ),
      mark(
        `${tight.name} 쪽의 분자 ${list(tight.picks)}가 밀릴 수 없음을 끝 번호 ${tight.last}로 보이고 반대쪽에서 공통인 카드가 없는 두 배치를 제시한다.`,
        `${free.name} 쪽에서 ${list(shifted)}도 선택할 수 있음을 확인한다.`,
        `양쪽 끝에서부터 거꾸로 붙인 배치와 앞에서부터 붙인 배치를 비교하고, 두 방향에서 같은 자리에 이르는 ${tight.picks.length}장은 더 앞에도 뒤에도 놓일 수 없음을 보인다.`,
        `한 가지 배치만 보고 분자가 ${free.start}인 카드에도 반드시 별이 붙는다고 한다.`,
      ),
    ],
  };
}

export const stars = bridge({
  id: "reasoning-g3-bridge-fraction-stars",
  section: comparison,
  title: "별을 가장 많이 붙여도 바꿀 수 없는 분수 카드",
  difficulty: "심화상",
  insight:
    "분자 사이의 간격으로 양쪽에서 고를 수 있는 장수를 제한한다. 그 장수를 채울 때 한쪽은 한 자리도 밀 수 없고 다른 쪽은 전부 다른 카드로 바꿀 수 있음을 밝혀야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [parts, fixed, whole, between] = read(
      content,
      figure,
      /^크기가 같은 카드를 각각 똑같이 \$([1-9]\d?)\$칸으로 나누어, 한 칸만 칠한 것부터 한 칸만 남기고 칠한 것까지 칸 수마다 한 장씩 만들었습니다\. 한 장의 전체 칸 수를 분모로 하여 칠한 부분을 분수로 나타내고 분수가 작은 카드부터 늘어놓았습니다\. \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\$인 카드에는 꼭 별을 붙이고, 별이 붙은 어느 두 장 사이에도 별이 없는 카드를 적어도 \$([1-9])\$장 둡니다\. 가장 많이 별을 붙일 수 있는 장수와 그때 처음 정한 카드 말고도 반드시 별이 붙는 카드의 분수를 모두 구하고, 그 이유를 써 보세요\.$/,
    ).map(Number);
    if (parts !== whole || parts > 30 || fixed >= parts)
      throw new Error("카드의 분수가 맞지 않습니다.");
    // Visit the legal subsets of the actual deck. Intersect all largest
    // subsets, without partitioning the deck into the author's two sides.
    let best = 0,
      common: number[] = [];
    const chosen: number[] = [];
    function choose(next: number) {
      if (next > fixed && !chosen.includes(fixed)) return;
      if (next >= parts) {
        if (chosen.length > best) {
          best = chosen.length;
          common = chosen.filter((value) => value !== fixed);
        } else if (chosen.length === best)
          common = common.filter((value) => chosen.includes(value));
        return;
      }
      chosen.push(next);
      choose(next + between + 1);
      chosen.pop();
      if (next !== fixed) choose(next + 1);
    }
    choose(1);
    if (!common.length) throw new Error("추가로 꼭 고를 카드가 없습니다.");
    return `$${best}$장, ${common.map((x) => frac(x, parts)).join(", ")}`;
  },
});
