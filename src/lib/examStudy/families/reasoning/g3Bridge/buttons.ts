import type { ReasoningCase } from "../types";
import { bridge, list, mark, minus, plus, range, read, times } from "./common";
import { capacity, litres, measurePattern as qty } from "./measure";

type Given = readonly [
  small: number,
  large: number,
  presses: number,
  line: number,
  capacity: number,
];
const givens: readonly Given[] = [
  [220, 430, 4, 1090, 1540],
  [160, 450, 5, 1090, 1670],
  [120, 260, 6, 1040, 1470],
  [140, 290, 7, 1300, 1580],
  [120, 240, 8, 1200, 1480],
  [220, 490, 4, 1150, 1690],
  [180, 370, 5, 1300, 1690],
  [130, 390, 6, 1070, 1560],
  [120, 220, 7, 1140, 1390],
  [90, 340, 8, 1220, 1720],
  [170, 540, 4, 1080, 1830],
  [180, 470, 5, 1230, 1770],
  [130, 350, 6, 1440, 1910],
  [120, 230, 7, 1170, 1390],
  [80, 390, 8, 1300, 1930],
  [180, 540, 4, 1100, 1800],
];
const { format: amount, unit } = litres;
const result = (presses: number, water: number) =>
  `$${presses}$번에 ${amount(water)}`;
function make([small, large, presses, line, limit]: Given): ReasoningCase {
  const start = presses * small;
  const step = large - small;
  const first = Math.floor((line - start) / step) + 1;
  const last = Math.floor((limit - start) / step);
  const at = (t: number) => start + t * step;
  const equalLine = at(first - 1) === line;
  const equalCap = at(last) === limit;
  const passes = range(first, last);
  const answer = passes.map((x) => result(x, at(x))).join(", ");
  const trials = range(1, last + 1).map((x) => {
    const count = at(x);
    const reason =
      count < line
        ? `${line}보다 적어 표시선에 닿지 않는다.`
        : count === line
          ? `표시선의 ${line}와 같아서 선을 넘지 못한다.`
          : count > limit
            ? `통의 들이 ${limit}보다 ${minus(count, limit)}만큼 많아 넘친다.`
            : count === limit
              ? `표시선 ${line}을 넘고 통에 꼭 맞으므로 된다.`
              : `$${line}<${count}<${limit}$이므로 된다.`;
    return `큰 단추를 ${x}번 쓰면 ${plus(at(x - 1), step)}이다. ${reason}`;
  });
  const checks = passes.map((x) => {
    const y = presses - x;
    return `큰 단추가 ${x}번이면 작은 단추는 ${minus(presses, x)}번이다. 큰 단추로 ${times(large, x)}, 작은 단추로 ${times(small, y)}만큼 받아 합이 ${plus(large * x, small * y)}로 맞는다. ${unit} 단위의 수에서 ${minus(at(x), 1000)}이 남으므로 ${amount(at(x))}이다.`;
  });
  return {
    parameters: { small, large, presses, line, limit },
    branch: `표시선과 ${equalLine ? "일치" : "엇갈림"} 통은 ${equalCap ? "가득 참" : "빈자리 남음"}`,
    content: `급수기에서 작은 단추를 누르면 ${amount(small)}, 큰 단추를 누르면 ${amount(large)}의 물이 나옵니다. 두 단추 중 하나씩 골라 모두 ${presses}번 눌러 빈 통에 물을 받습니다. 통의 들이는 ${amount(limit)}이고 ${amount(line)}인 곳에 표시선이 있습니다. 물이 표시선을 꼭 넘어야 하고 통에서 넘치면 안 됩니다. 큰 단추를 누를 수 있는 횟수와 그때의 물의 양을 짝지어 모두 구하고, 그 이유를 써 보세요.`,
    answer,
    steps: [
      `누르는 횟수가 ${presses}번으로 정해져 있으므로 작은 단추 한 번을 큰 단추 한 번으로 바꾸어 가면 된다. 어느 단추를 먼저 눌러도 물은 계속 늘기만 하므로 마지막 양이 통의 들이를 넘지 않으면 중간에도 넘치지 않는다.`,
      litres.convert([line, limit]),
      `모두 작은 단추로 받으면 ${times(small, presses)}이므로 표시선 ${line}보다 적다. 큰 단추로 한 번 바꿀 때마다 받는 양은 ${minus(large, small)}만큼씩 늘어난다.`,
      ...trials,
      `큰 단추의 횟수가 늘수록 ${step}씩 더 많아진다. 따라서 ${first - 1}번까지는 표시선을 넘지 못하고 ${last + 1}번부터는 통이 넘친다. 가능한 횟수는 ${list(passes, "번")}뿐이다.`,
      `작은 단추로 받은 양과 큰 단추로 받은 양을 따로 더해 확인한다. ${litres.small(1000)}가 모일 때마다 ${litres.large(1)}로 바꾼다.`,
      ...checks,
      `따라서 큰 단추를 누르는 횟수와 그때의 물의 양은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `작은 단추만 쓴 양 ${start}에서 한 번씩 바꾸면 ${step}씩 늘어나는 이유를 밝힌다.`,
        `누르는 횟수를 유지하면서 작은 단추 한 번을 큰 단추로 바꾼다.`,
        `큰 단추를 ${presses}번 눌렀을 때부터 거꾸로 한 번에 ${step}씩 줄인다.`,
        `작은 단추를 한 번 줄인 양 ${small}을 빼지 않고 매번 ${large}를 더한다.`,
      ),
      mark(
        `${first - 1}번의 ${at(first - 1)}은 표시선을 넘지 못하고 ${last + 1}번의 ${at(last + 1)}은 통을 넘치게 하므로 두 끝을 제외한다.`,
        `표시선의 ${amount(line)}와 통의 들이 ${amount(limit)}를 같은 단위로 바꾼다.`,
        `남은 빈자리가 ${limit - line}보다 작아야 하고 물이 넘치면 안 된다는 조건으로 하나씩 확인한다.`,
        equalLine
          ? `표시선에 딱 맞는 ${first - 1}번도 포함한다.`
          : equalCap
            ? `통을 딱 채우는 ${last}번을 빼 버린다.`
            : `표시선을 넘었다는 이유만으로 ${last + 1}번도 넣는다.`,
      ),
      mark(
        `${list(passes, "번")}에서 두 단추의 횟수와 합을 확인하고 ${litres.small(1000)}씩 묶어 들이를 쓴다.`,
        `큰 단추 ${first}번일 때 작은 단추가 ${presses - first}번임을 확인해 합을 구한다.`,
        `같은 양을 여러 번 더하고 ${unit} 단위의 수에서 천씩 덜어 큰 단위로 나타낸다.`,
        `${first}번의 양 ${litres.small(at(first))}에서 천을 덜고 남은 ${litres.small(at(first) - 1000)}만 쓴다.`,
      ),
    ],
  };
}
export const buttons = bridge({
  id: "reasoning-g3-bridge-water-buttons",
  title: "표시선을 넘되 통을 넘치지 않는 급수기",
  section: capacity,
  difficulty: "심화중",
  insight:
    "총횟수를 유지하면서 한 번씩 바꿀 때 늘어나는 양을 찾고, 표시선과 같은 경우와 통에 꼭 맞는 경우를 다르게 판단한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [little, big, count, cap, mark] = read(
      content,
      figure,
      new RegExp(
        String.raw`^급수기에서 작은 단추를 누르면 ${qty}, 큰 단추를 누르면 ${qty}의 물이 나옵니다\. 두 단추 중 하나씩 골라 모두 \$([1-9]\d?)\$번 눌러 빈 통에 물을 받습니다\. 통의 들이는 ${qty}이고 ${qty}인 곳에 표시선이 있습니다\. 물이 표시선을 꼭 넘어야 하고 통에서 넘치면 안 됩니다\. 큰 단추를 누를 수 있는 횟수와 그때의 물의 양을 짝지어 모두 구하고, 그 이유를 써 보세요\.$`,
      ),
    );
    const [a, b, tank, line] = [little, big, cap, mark].map(litres.parse);
    if (a >= b || line >= tank) throw new Error("단추나 표시선을 확인하세요.");
    // Add a real cup in either direction at each press. Merge histories
    // that have the same number of large presses.
    let paths = new Map([[0, 0]]);
    for (let i = 0; i < +count; i++) {
      const next = new Map<number, number>();
      for (const [used, water] of paths) {
        if (water + a <= tank) next.set(used, water + a);
        if (water + b <= tank) next.set(used + 1, water + b);
      }
      paths = next;
    }
    const answers = [...paths]
      .filter(([, v]) => v > line)
      .map(([k, v]) => result(k, v));
    if (!answers.length) throw new Error("표시선을 넘을 수 없습니다.");
    return answers.join(", ");
  },
});
