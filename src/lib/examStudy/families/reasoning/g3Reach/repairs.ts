import { n } from "@/lib/elementary/format";
import type { ReasoningCase } from "../types";
import {
  addition,
  mark,
  minus,
  plus,
  range,
  reach,
  read,
  times,
} from "./common";
import { circles } from "./notation";

type Given = readonly [
  diameters: number,
  erased: number,
  intact: number,
  gain: boolean,
];
const pages: readonly Given[] = [
  [5, 5, 2, true],
  [6, 7, 1, true],
  [8, 8, 2, true],
  [6, 7, 2, true],
  [6, 8, 1, true],
  [9, 10, 2, true],
  [7, 10, 1, true],
  [8, 11, 1, true],
  [5, 6, 1, false],
  [7, 7, 2, false],
  [8, 9, 1, false],
  [5, 7, 1, false],
  [7, 8, 2, false],
  [7, 9, 1, false],
  [8, 10, 2, false],
  [9, 11, 2, false],
];

const result = (half: number, ways: number) =>
  `한쪽만 남은 것은 ${n(half)}개, 다시 그리는 방법은 ${n(ways)}가지`;

function make([diameters, erased, intact, gain]: Given): ReasoningCase {
  const changed = diameters - intact;
  const gone = erased - changed;
  const half = changed - gone;
  const locations = 2 * gone;
  const byFirst = range(1, gone - 1).reverse();
  const pairs = byFirst.reduce((x, y) => x + y, 0);
  const ways = gain ? gone + half * locations : 4 * pairs;
  const answer = result(half, ways);
  const target = gain ? "한 개만 더 생기게" : "더 생기지 않게";
  const count = gain
    ? [
        `${half === 1 ? "한쪽만 남은 지름은 한 개뿐이다." : "한쪽만 남은 곳에서 두 곳을 고르면 서로 다른 지름이 두 개 늘어 조건에 맞지 않는다."} 한쪽만 남은 곳을 하나 고르면 그 지름이 완성되므로 나머지 한 곳은 양쪽을 지운 지름에서 골라야 한다.`,
        `양쪽을 지운 지름 ${gone}개에는 ${times(gone, 2)}곳이 비어 있다. 한쪽만 남은 ${half}곳 중 어느 곳을 고르든 이 ${locations}곳에서 한 곳을 고를 수 있으므로 ${times(locations, half)}가지이다.`,
        `두 곳 모두 양쪽을 지운 지름에서 고를 수도 있다. 서로 다른 지름에 하나씩 그리면 지름이 하나도 늘지 않으므로 같은 지름의 두 쪽을 모두 그려야 한다. 어느 지름을 고를지만 정하면 되므로 ${gone}가지이다.`,
        `두 방법은 한쪽만 남은 곳을 쓰는지에 따라 나뉘므로 겹치지 않는다. 합하면 ${plus(locations * half, gone)}가지이다. 어느 방법이든 지름은 원래 남은 ${intact}개에서 ${plus(intact, 1)}개가 된다.`,
      ]
    : [
        `한쪽만 남은 ${half}곳에 반지름을 하나라도 그리면 지름이 늘어난다. 양쪽을 지운 지름에서도 같은 지름의 두 쪽을 그리면 지름이 하나 늘어난다. 따라서 양쪽을 지운 ${gone}개의 지름 중 서로 다른 두 개에 한쪽씩 그려야 한다.`,
        `양쪽을 지운 지름에 ${range(1, gone)
          .map((v) => n(v) + "번")
          .join(
            ", ",
          )}으로 번호를 붙인다. 두 개 중 번호가 작은 쪽을 먼저 세면 같은 짝을 두 번 세지 않는다.`,
        `${byFirst
          .map(
            (amount, i) =>
              `작은 번호가 ${i + 1}번이면 큰 번호로 ${range(i + 2, gone)
                .map((x) => n(x) + "번")
                .join(", ")}을 고를 수 있어 ${amount}가지이다.`,
          )
          .join(
            " ",
          )} ${gone}번보다 큰 번호는 없으므로 지름을 고르는 방법은 ${pairs === 1 ? "한 가지" : addition(byFirst) + "가지"}이다.`,
        `고른 지름마다 비어 있는 두 쪽 중 어느 쪽에 그려도 된다. 첫 지름에서 한쪽을 고르는 두 가지마다 다른 지름에서 한쪽을 고르는 두 가지가 있으므로 ${times(2, 2)}가지이다. 따라서 모두 ${times(4, pairs)}가지이다.`,
        `실제로 이렇게 그리면 두 지름에 한쪽씩만 생긴다. 이미 남아 있는 ${intact}개 말고 온전한 지름이 더 생기지 않는다.`,
      ];
  return {
    parameters: { diameters, erased, intact, gain },
    branch: gain ? "한 지름을 되살리는 두 방법" : "두 지름에 한쪽씩만 복원",
    content: `한 원에 서로 다른 지름 ${diameters}개를 그었습니다. 이 지름들에서 반지름 ${erased}개를 지웠더니 온전한 지름이 ${intact}개 남았습니다. 지운 자리 중 서로 다른 두 곳에 반지름을 다시 그려 온전한 지름이 ${target} 하려고 합니다. 그리는 순서는 따지지 않습니다. 다시 그리기 전에 한쪽만 남은 지름의 수와 다시 그리는 방법의 수를 구하고, 빠짐없이 센 이유를 써 보세요.`,
    answer,
    steps: [
      `지름은 원 위의 두 점을 이으면서 중심을 지난다. 중심에서 양쪽 끝까지가 각각 반지름이므로 한쪽만 남은 곳은 반지름 한 개, 양쪽을 모두 지운 곳은 두 개를 다시 그려야 지름이 된다.`,
      `처음 ${diameters}개 중 온전히 남은 ${intact}개를 빼면 ${minus(diameters, intact)}개에서는 적어도 한쪽을 지웠다. 이곳에서 한쪽씩 먼저 지웠다고 세면 벌써 ${changed}개를 지운 셈이다.`,
      `나머지 ${minus(erased, changed)}개는 두 번째로 지운 쪽이다. 한 지름에서 두 번째 쪽은 하나뿐이므로 양쪽을 모두 지운 지름은 ${gone}개, 한쪽만 남은 지름은 ${minus(changed, gone)}개이다.`,
      `온전한 것까지 합하면 ${addition([intact, half, gone])}개이다. 양쪽을 지운 곳에서 ${times(gone, 2)}개, 한쪽만 지운 곳에서 ${half}개를 지웠으므로 모두 ${plus(locations, half)}개로 맞는다.`,
      ...count,
      `따라서 ${answer}이다.`,
    ],
    methods: [
      mark(
        `지름 하나가 반지름 두 개로 나뉨을 이용하여 ${changed}개 중 양쪽을 지운 것 ${gone}개와 한쪽을 지운 것 ${half}개를 구한다.`,
        `처음 ${diameters}개 중 손댄 지름이 ${changed}개임을 구한다.`,
        `처음 반지름 ${diameters * 2}개에서 지운 ${erased}개와 온전한 지름에 들어 있는 ${intact * 2}개를 빼고 남은 ${half}개를 센다.`,
        `지운 반지름 ${erased}개가 모두 서로 다른 지름에서 나왔다고 본다.`,
      ),
      mark(
        gain
          ? `한쪽만 남은 ${half}곳 중 하나를 완성하고 양쪽을 지운 ${locations}곳 중 하나를 고르거나 같은 지름의 두 쪽을 그리는 방법으로 나눈다.`
          : `한쪽만 남은 ${half}곳을 피하고 양쪽을 지운 ${gone}개 중 서로 다른 두 지름에 그어야 하는 이유를 밝힌다.`,
        gain
          ? `양쪽을 지운 ${gone}개 중 하나에서 두 쪽을 모두 다시 그리면 조건에 맞음을 보인다.`
          : `한쪽만 남은 ${half}곳을 피해야 함을 보인다.`,
        `지운 ${erased}곳을 두 곳씩 짝지어 그려 보고 지름 수가 ${intact + Number(gain)}개가 되는 것만 따로 표시한다.`,
        gain
          ? `서로 다른 빈 지름에 한쪽씩 그어도 지름이 한 개 생긴다고 본다.`
          : `양쪽을 지운 곳 중 한 지름에 두 쪽을 모두 그어도 된다고 본다.`,
      ),
      mark(
        gain
          ? `서로 다른 지름을 쓰는 ${locations * half}가지와 한 지름을 쓰는 ${gone}가지를 중복 없이 더한다.`
          : `서로 다른 지름을 고르는 ${pairs}가지에 각각 한쪽씩 고르는 네 가지가 있음을 설명한다.`,
        gain
          ? `한쪽만 남은 지름 하나를 정했을 때 다른 반지름을 그릴 자리가 ${locations}곳임을 구한다.`
          : `서로 다른 두 지름을 정하면 각각의 한쪽을 고르는 방법이 네 가지임을 구한다.`,
        gain
          ? `새로 생길 지름을 하나씩 살펴 ${half}개에서는 각각 ${locations}가지, ${gone}개에서는 각각 한 가지임을 보인다.`
          : `한 자리를 먼저 고르는 ${locations}가지마다 다른 지름의 ${locations - 2}곳이 가능하고 같은 두 자리가 반대 순서로도 세어졌음을 설명하여 한 번씩만 센다.`,
        `같은 두 곳인데도 그리는 순서에 따라 두 번씩 세어 ${ways * 2}가지라고 한다.`,
      ),
    ],
  };
}

export const repairs = reach({
  id: "reasoning-g3-reach-repairs",
  section: circles,
  title: "지운 반지름 두 곳",
  difficulty: "심화중",
  insight:
    "한 지름의 반지름 두 개를 따로 생각하면 한쪽만 남아 있는 곳과 양쪽을 지운 곳을 알아낼 수 있다. 두 곳을 다시 그릴 때도 같은 지름의 양쪽인지에 따라 온전한 지름 수가 달라진다.",
  cases: pages.map(make),
  solve(content, figure) {
    const [all, lost, whole, goal] = read(
      content,
      figure,
      /^한 원에 서로 다른 지름 \$([1-9])\$개를 그었습니다\. 이 지름들에서 반지름 \$([1-9]\d?)\$개를 지웠더니 온전한 지름이 \$([1-9])\$개 남았습니다\. 지운 자리 중 서로 다른 두 곳에 반지름을 다시 그려 온전한 지름이 (한 개만 더 생기게|더 생기지 않게) 하려고 합니다\. 그리는 순서는 따지지 않습니다\. 다시 그리기 전에 한쪽만 남은 지름의 수와 다시 그리는 방법의 수를 구하고, 빠짐없이 센 이유를 써 보세요\.$/,
    );
    // Build an actual row of pairs. Any permutation of the diameters or
    // exchange of the ends preserves all counts. Test unordered repairs.
    const available = 2 * Number(all) - Number(lost);
    const remaining = available - 2 * Number(whole);
    if (remaining < 0 || +whole + remaining > +all)
      throw new Error("반지름의 수를 확인하세요.");
    const filled = Array.from(
      { length: 2 * Number(all) },
      (_, index) =>
        index < 2 * Number(whole) ||
        (index % 2 === 0 && index / 2 < +whole + remaining),
    );
    const missing = filled.flatMap((v, i) => (v ? [] : [i]));
    let ways = 0;
    for (const i of missing)
      for (const j of missing) {
        if (i >= j) continue;
        const restored = filled.slice();
        restored[i] = restored[j] = true;
        let full = 0;
        for (let k = 0; k < restored.length; k += 2)
          if (restored[k] && restored[k + 1]) full++;
        if (full === +whole + Number(goal === "한 개만 더 생기게")) ways++;
      }
    if (!ways) throw new Error("지름 수를 맞출 수 없습니다.");
    return result(remaining, ways);
  },
});
