import { eulReul, iGa } from "@/lib/middle/m2Josa";
import { advanced } from "../m1Bridge/advanced";
import { total } from "../m1Depth/shared";
import { list, mark, read } from "../m1Medium/shared";
import { tuples } from "../middle/shared";
import type { ReasoningCase } from "../types";

// Original six numbers and the three printed constants in ub-vc+k.
// Each problem has another pairing that fails in just one direction.
const givens = [
  [[10, 12, 13, 14, 15, 16], 1, 2, 2],
  [[1, 3, 5, 6, 7, 9], 1, 2, 3],
  [[6, 7, 8, 9, 10, 12], 2, 1, 4],
  [[8, 10, 11, 12, 14, 16], 1, 1, 6],
  [[7, 8, 9, 10, 11, 12], 2, 3, 5],
  [[10, 11, 12, 13, 14, 15], 1, 2, 15],
  [[3, 7, 9, 11, 13, 15], 2, 1, 9],
  [[1, 5, 9, 11, 13, 17], 1, 1, 16],
  [[5, 7, 9, 11, 13, 17], 2, 1, 7],
  [[2, 4, 6, 8, 10, 12], 1, 1, 8],
  [[7, 9, 11, 13, 15, 17], 2, 3, 7],
  [[3, 5, 7, 9, 11, 13], 1, 2, 11],
  [[4, 6, 8, 10, 12, 14], 3, 2, 12],
  [[6, 8, 10, 12, 14, 16], 2, 1, 8],
  [[5, 7, 9, 11, 13, 15], 2, 3, 1],
  [[8, 10, 12, 14, 16, 18], 3, 2, 16],
] as const;

function make([cards, u, v, k]: (typeof givens)[number]): ReasoningCase {
  const [lo, , , above, , hi] = cards;
  const below = cards[2];
  const linear = `${u === 1 ? "" : u}b-${v === 1 ? "" : v}c+${k}`;
  const work = [
    `$x$에 대한 일차식이 되려면 $x^2$의 계수 $b+c-2a$가 $0$이고 $x$의 계수 $${linear}$${iGa(k)} $0$이 아니어야 한다. 따라서 $b+c=2a$여야 하고, $b$가 정해지면 $c$로 쓸 수 있는 수는 $2a-b$뿐이다.`,
    `$a$를 뺀 여섯 수 중 어느 것을 $b$로 골라도 짝이 있어야 한다. $b$의 짝이 $c$이면 $c$의 짝은 $b$이다. 서로 다른 두 수의 합이 $2a$이므로 한 수는 $a$보다 작고 다른 수는 $a$보다 크다.`,
    `따라서 $a$보다 작은 수와 큰 수가 세 개씩 있어 $a$는 일곱 수 중 네 번째로 작은 수이다. 짝은 $2a$에서 해당 수를 빼서 구하므로 작은 수일수록 짝이 크다. 작은 순서대로 맨 앞과 맨 뒤, 둘째와 여섯째, 셋째와 다섯째가 짝을 이룬다.`,
  ];
  const candidates: number[][] = [];
  function outside(left: boolean) {
    const a = left ? below : above;
    const edge = left ? hi : lo;
    const z = 2 * a - edge;
    const intro = `$z$가 $${left ? lo : hi}$보다 ${left ? "작으면" : "크면"} 네 번째 수는 $a=${a}$이다. 양 끝의 합은 $2\\times${a}=${2 * a}$이므로 $z=${2 * a}-${edge}=${z}$이다.`;
    if (z < 1) work.push(`${intro} 이 값은 자연수가 아니므로 제외한다.`);
    else if (cards.some((x) => x === z))
      work.push(`${intro} 이미 적힌 수와 같으므로 제외한다.`);
    else {
      candidates.push([z, a]);
      work.push(
        `${intro} $${left ? `${z}<${lo}` : `${z}>${hi}`}$이므로 후보로 남긴다.`,
      );
    }
  }
  outside(true);
  outside(false);
  const sum = lo + hi;
  const middle = `$z$가 $${lo}$보다 크고 $${hi}$보다 작으면 양 끝이 그대로여서 $2a=${lo}+${hi}=${sum}$이다.`;
  if (sum % 2) {
    work.push(
      `${middle} $${sum}=2\\times${Math.floor(sum / 2)}+1$이므로 자연수 $a$가 없다.`,
    );
  } else {
    const a = sum / 2;
    const first = `${middle} 따라서 $a=${sum}\\div2=${a}$이다.`;
    if (!cards.some((x) => x === a)) {
      work.push(
        `${first} 처음 여섯 수 중에는 이 수가 없으므로 새 수 자체가 $a$여야 한다. 따라서 $z=${a}$이다.`,
      );
      candidates.push([a, a]);
    } else {
      const others = cards.filter((x) => x !== a && x !== lo && x !== hi);
      const missing = others.filter((x) => !cards.some((t) => t === sum - x));
      const search = others.map((x) => `$${sum}-${x}=${sum - x}$`).join(", ");
      const z = sum - missing[0];
      work.push(
        `${first} 양 끝과 $a$를 제외한 ${list(others)}의 짝을 차례로 구하면 ${search}이다. 이 중 $${missing[0]}$의 짝만 없으므로 $z=${z}$여야 한다. 실제로 $${lo}<${z}<${hi}$이다.`,
      );
      candidates.push([z, a]);
    }
  }
  work.push(
    `가능한 후보마다 세 쌍의 합을 확인한다. 준호가 한 쌍의 어느 쪽을 골라도 되므로 각 쌍에서 $b$와 $c$를 서로 바꾸어 가며 $x$의 계수 $${linear}$의 값도 확인해야 한다.`,
  );

  const winners: number[][] = [];
  let trap = "",
    reversal = "";
  function calculation(b: number, c: number) {
    return `$${u}\\times${b}-${v}\\times${c}+${k}=${u * b}-${v * c}+${k}=${u * b - v * c}+${k}=${u * b - v * c + k}$`;
  }
  const pairsFor = (z: number) => {
    const sorted = [...cards, z].sort((a, b) => a - b);
    return sorted.slice(0, 3).map((x, i) => [x, sorted[6 - i]]);
  };
  candidates.sort(([a], [b]) => a - b);
  for (const [z, a] of candidates) {
    const pairs = pairsFor(z);
    work.push(
      `$(z,a)=(${z},${a})$이면 $2a=2\\times${a}=${2 * a}$이다. 각 쌍의 합은 ${pairs.map(([x, y]) => `$${x}+${y}=${x + y}$`).join(", ")}이므로 모두 $2a$와 같다.`,
    );
    let possible = true;
    for (const [x, y] of pairs) {
      const intro = `$(b,c)=(${x},${y})$일 때 $x$의 계수는 ${calculation(x, y)}이고, $(b,c)=(${y},${x})$일 때는 ${calculation(y, x)}이다.`;
      const forward = u * x - v * y + k;
      const reverse = u * y - v * x + k;
      if (forward && reverse) {
        work.push(intro);
        continue;
      }
      const [b, c] = forward ? [y, x] : [x, y];
      work.push(
        `${intro} 따라서 준호가 $b=${b}$을 고르면 $c=${2 * a}-${b}=${c}$일 수밖에 없는데, 이때 식은 $0x^2+0x+${a}=${a}$이므로 일차식이 아니다. 이 후보는 제외한다.`,
      );
      trap = `$(z,a)=(${z},${a})$일 때 $b=${b}$에서 계수가 $0$이 되는데도 반대 순서에서만 확인해 이 후보를 인정했다.`;
      reversal = `$(z,a)=(${z},${a})$에서 $b=${b}$을 고르면 $c=${c}$일 때 일차항이 사라짐을 보였다.`;
      possible = false;
      break;
    }
    if (possible) {
      winners.push([z, a]);
      work.push(
        `여섯 경우 모두 $x$의 계수가 $0$이 아니다. 따라서 $(z,a)=(${z},${a})$이면 어느 수를 골라도 그 짝을 $c$로 택해 일차식을 만들 수 있다.`,
      );
    }
  }

  const answer = tuples(winners);
  const [z, a] = winners[0];
  const pairs = pairsFor(z);
  const [b, c] = pairs[0];
  const givenTotal = total(cards);
  return {
    parameters: { cards, u, v, k },
    branch:
      winners.length === 2
        ? winners.some(([x, y]) => x === y)
          ? "새 수를 먼저 고르거나 양 끝에 추가"
          : "양 끝에 각각 추가 가능"
        : z === a
          ? "새 수가 첫 선택"
          : z < lo
            ? "더 작은 수를 추가"
            : z > hi
              ? "더 큰 수를 추가"
              : "기존 수 사이에 빠진 짝",
    content: `여섯 수 ${list(cards)}에 새로운 자연수 $z$를 하나 추가한다. 일곱 수는 모두 다르다. 민지, 준호, 민지가 차례로 남은 수 중 하나씩 골라 각각 $a,b,c$로 정한다. 준호가 어느 수를 골라도 민지가 식 $(b+c-2a)x^2+(${linear})x+a$를 $x$에 대한 일차식으로 만들 수 있는 $(z,a)$를 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      ...work,
      `새 수가 들어갈 위치를 모두 살피고 준호의 선택에 따른 결과를 확인했다. 따라서 가능한 $(z,a)$는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$b+c=2a$이고 $${linear}$${iGa(k)} $0$이 아니어야 함을 밝히고 세 쌍의 합에서 $a$가 네 번째 수임을 보였다.`,
        `$x^2$의 계수가 $0$이 되려면 $a=${a}$일 때 $b+c=${2 * a}$여야 함을 밝혔다.`,
        `작은 수부터 짝을 찾는 대신 가장 큰 수의 짝이 가장 작은 수임을 보였다. 예를 들어 $a=${a}$이면 가장 큰 수 $${c}$의 짝은 $${2 * a}-${c}=${b}$이고, 나머지에서도 같은 원리가 성립한다.`,
        `$b+c=${2 * a}$만 확인하고 일차항의 계수 $${linear}$도 $0$일 수 있음을 놓쳤다.`,
      ),
      mark(
        `새 수가 두 끝 밖에 있거나 그 사이에 있는 경우를 모두 검토해 짝의 합을 만족하는 후보 ${tuples(candidates)}${eulReul(candidates[candidates.length - 1][1])} 찾았다.`,
        `$z=${z}$, $a=${a}$이면 ${tuples(pairs)}에서 합이 모두 $${2 * a}$임을 확인했다.`,
        `세 쌍의 합에 $a$까지 더한 값이 $7a$이므로 처음 여섯 수의 합 $${givenTotal}$에서 $z=7a-${givenTotal}$을 얻었다. 원래 수를 하나씩 $a$로 택하거나 $z=a$인 경우를 살피고 각 짝을 검산했다.`,
        `$a$가 반드시 처음 여섯 수 중 하나라고 단정해 $z=a$일 때 $${lo}+${hi}=2a$가 가능한지 살피지 않았다.`,
      ),
      mark(
        `준호의 모든 선택에서 두 계수를 확인해 가능한 짝 ${answer}만 남겼다.`,
        reversal,
        `각 후보에서 $c=2a-b$를 대입한 뒤 여섯 수를 각각 $b$에 넣었다. 특히 $(z,a)=(${z},${a})$에서 $b=${b}$일 때 ${calculation(b, c)}임을 확인했다.`,
        trap,
      ),
    ],
  };
}

export const partners = advanced({
  id: "reasoning-m1-equations-partners",
  section: "일차식의 뜻Ⅰ",
  title: "일곱 수에서 차례로 고르기",
  insight:
    "이차항이 없어지려면 상대의 선택에 따라 쓸 수 있는 짝이 하나뿐이다. 여섯 수가 모두 짝을 갖는 위치를 먼저 찾고 각 쌍의 두 순서에서 일차항이 남는지 확인한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [printed, first, second, term] = read(
      content,
      figure,
      /^여섯 수 (\$[1-9]\d?\$(?:, \$[1-9]\d?\$){5})에 새로운 자연수 \$z\$를 하나 추가한다\. 일곱 수는 모두 다르다\. 민지, 준호, 민지가 차례로 남은 수 중 하나씩 골라 각각 \$a,b,c\$로 정한다\. 준호가 어느 수를 골라도 민지가 식 \$\(b\+c-2a\)x\^2\+\(([2-9]?)b-([2-9]?)c\+([1-9]\d?)\)x\+a\$를 \$x\$에 대한 일차식으로 만들 수 있는 \$\(z,a\)\$를 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const cards = printed.split(", ").map((s) => Number(s.slice(1, -1)));
    if (new Set(cards).size !== 6) throw Error("처음 여섯 수가 달라야 합니다.");
    const u = Number(first || 1),
      v = Number(second || 1),
      k = Number(term);
    // For z >= twice the original maximum, a=z is too large;
    // otherwise the reply to b=z would need a nonpositive c.
    const possible: number[][] = [];
    for (let z = 1; z < 2 * Math.max(...cards); z++) {
      if (cards.includes(z)) continue;
      const values = [...cards, z].sort((a, b) => a - b);
      for (const a of values) {
        const rest = values.filter((x) => x !== a);
        if (
          rest.every((b) =>
            rest.some(
              (c) => c !== b && b + c - 2 * a === 0 && u * b - v * c + k !== 0,
            ),
          )
        )
          possible.push([z, a]);
      }
    }
    if (!possible.length) throw Error("어느 수에도 대응하는 선택이 없습니다.");
    return tuples(possible);
  },
});
