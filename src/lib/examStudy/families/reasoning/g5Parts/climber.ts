import { fmtFrac, lcm } from "@/lib/elementary/math";
import { fifth, mark, range, read } from "../g5Depth/common";
import type { ReasoningCase } from "../types";
import {
  expand,
  measure,
  measurePattern,
  readMixed,
  takeAway,
  regroup,
  type Mixed,
} from "./common";

type Trial = [up: Mixed, slide: Mixed, height: Mixed];
const trials: Trial[] = [
  [
    [2, 1, 2],
    [1, 5, 6],
    [5, 2, 3],
  ],
  [
    [3, 1, 4],
    [2, 5, 8],
    [7, 1, 2],
  ],
  [
    [3, 3, 5],
    [2, 4, 5],
    [8, 9, 10],
  ],
  [
    [3, 5, 6],
    [1, 11, 12],
    [15, 1, 3],
  ],
  [
    [4, 1, 5],
    [1, 11, 15],
    [19, 11, 15],
  ],
  [
    [4, 4, 9],
    [1, 11, 18],
    [10, 1, 3],
  ],
  [
    [4, 1, 6],
    [1, 2, 3],
    [9, 1, 6],
  ],
  [
    [4, 3, 8],
    [1, 7, 8],
    [11, 3, 4],
  ],
  [
    [4, 3, 5],
    [1, 7, 10],
    [15, 4, 5],
  ],
  [
    [3, 1, 12],
    [1, 1, 6],
    [12, 2, 3],
  ],
  [
    [3, 1, 5],
    [1, 8, 15],
    [13, 2, 15],
  ],
  [
    [4, 1, 9],
    [1, 7, 18],
    [9, 1, 3],
  ],
];
const metre = (n: number, d: number) => `$${fmtFrac(n, d)}\\,\\mathrm{m}$`;
const times = (rounds: number[]) => rounds.map((r) => `$${r}$번째`).join(", ");

function make([up, slide, height]: Trial): ReasoningCase {
  const base = [up[2], slide[2], height[2]].reduce(lcm);
  const unit = metre(1, base);
  const [rise, fall, goal] = [up, slide, height].map(
    ([w, n, d]) => w * base + n * (base / d),
  );
  const gain = rise - fall;
  if (gain <= 0 || rise % base >= fall % base || 2 * rise >= goal)
    throw Error("오르내리는 거리를 확인하세요.");
  const steps: string[] = [];
  let start = 0,
    peak = rise,
    count = 1,
    record = peak;
  while (record < goal) {
    const before = start;
    start += gain;
    count++;
    peak = start + rise;
    record = peak + fall;
    steps.push(
      `집게를 쓰지 않으면 $${count}$번째 출발 높이는 $${before}+${gain}=${start}$칸이고, 끝에서 멈추지 않는다고 보았을 때의 높이는 $${start}+${rise}=${peak}$칸이다. 그 전에 한 번 집게를 썼다면 $${peak}+${fall}=${record}${record < goal ? "<" : record === goal ? "=" : ">"}${goal}$이다.`,
    );
  }
  const optional = peak >= goal;
  const saved = goal - (start + fall);
  const unassisted = goal - start;
  const choices = times(range(1, count - 1));
  const m = (x: number) => metre(x, base);
  const answer = `최소 $${count}$번 올라야 한다. 집게를 ${choices} 오르기 직후 중 한 번 쓰면 마지막에 ${m(saved)} 오른다${optional ? `. 쓰지 않으면 마지막에 ${m(unassisted)} 오른다` : ". 쓰지 않으면 이 횟수로는 도착할 수 없다"}`;
  const toTicks = ([w, n, d]: Mixed) => {
    const top = n * (base / d);
    return `$${expand([n, d], base)}$이므로 $${w}\\times${base}+${top}=${w * base}+${top}=${w * base + top}$칸`;
  };
  const last = (from: number, left: number) =>
    `$${goal}-${from}=${left}$칸이고 $${from}+${left}=${goal}$이다. $${left}${left === rise ? "=" : "<"}${rise}$이므로 한 번에 오를 수 있다. $${left}$칸을 $\\mathrm{m}$ 단위로 나타내면 ${regroup(left, base)}이다.`;
  return {
    parameters: { up, slide, height },
    branch: optional ? "brake-optional" : "brake-needed",
    content: `높이가 ${measure(height, "m")}인 기둥 아래에서 로봇이 한 번에 ${measure(up, "m")}씩 오른다. 꼭대기에 닿으면 바로 멈추고 못 닿으면 ${measure(slide, "m")} 미끄러진 뒤 다시 오른다. 집게를 한 번만 써서 그때는 미끄러지지 않을 수 있다.\n\n꼭대기까지 최소 몇 번 올라야 하는지 구하시오. 그때 몇 번째 오르기 직후에 집게를 쓸 수 있는지, 쓰지 않아도 되는지와 마지막에 실제로 오르는 거리를 경우별로 구하고 이유를 설명하시오.`,
    answer,
    steps: [
      "꼭대기에 닿은 뒤에는 미끄러지지 않는다. 따라서 미끄러진 뒤가 아니라 올라가는 도중에 꼭대기에 닿을 수 있는지 살펴야 한다.",
      `한 번 오르고 미끄러지면 얼마나 높아지는지 $\\mathrm{m}$ 단위로 구한다. ${takeAway(up, slide, base)}`,
      `${unit}를 한 칸으로 세면 한 번에 오르는 거리는 ${toTicks(up)}, 미끄러지는 거리는 ${toTicks(slide)}, 기둥 높이는 ${toTicks(height)}이다. 한 번 오르고 미끄러질 때마다 $${rise}-${fall}=${gain}$칸씩 높아진다.`,
      `처음에는 $${rise}<${goal}$이므로 꼭대기에 닿지 않는다. 그 뒤 집게를 쓰면 딱 한 번 $${fall}$칸을 덜 내려온다. 이후에는 똑같이 오르내리므로 어느 때 집게를 썼든 그만큼 더 높은 곳에서 시작한다.`,
      ...steps,
      `집게를 써도 $${count - 1}$번째까지는 닿지 못한다. $${count}$번째에는 그 전에 한 번만 썼으면 닿는다. 따라서 ${choices} 오르기 직후가 모두 가능하고, 마지막에는 이미 도착하여 쓸 곳이 없다.`,
      `집게를 쓴 경우 마지막 출발 높이는 $${start}+${fall}=${start + fall}$칸이다. 남은 거리는 ${last(start + fall, saved)}`,
      optional
        ? `집게를 쓰지 않아도 $${peak}${peak === goal ? "=" : ">"}${goal}$이므로 닿는다. 이때 남은 거리는 ${last(start, unassisted)}`
        : `집게를 쓰지 않으면 $${peak}<${goal}$이고 $${goal}-${peak}=${goal - peak}$칸이 모자라므로 $${count}$번으로는 닿지 못한다.`,
      `따라서 ${answer}.`,
    ],
    methods: [
      mark(
        `자연수 $1$을 받아내려 오르고 미끄러진 뒤의 증가량 ${m(gain)}를 구하고 미끄러지기 전 높이를 따로 본다.`,
        `거리의 분모를 $${base}$로 맞추고 $${rise}$칸과 $${fall}$칸을 찾는다.`,
        `기둥을 ${unit} 간격으로 나타내어 매번 $${rise}$칸을 올린 직후 도착 여부를 보고, 미도착 때에만 $${fall}$칸을 내린다.`,
        `마지막까지 매번 $${gain}$칸씩만 높아진다고 본다.`,
      ),
      mark(
        `집게를 미리 한 번 쓰면 어느 때나 $${fall}$칸 높아져 $${count}$번째에 처음 닿을 수 있음을 보인다.`,
        `첫 번째 직후에만 집게를 쓴 경우에 $${count}$번째에 도착함을 확인한다.`,
        `집게를 쓰는 때를 한 번씩 늦추고, 쓰지 않는 경우까지 포함하여 매번 출발 높이를 따로 적어 $${goal}$칸에 처음 닿는 때를 비교한다.`,
        `집게를 쓸 때마다 오르는 거리까지 $${fall}$칸씩 늘어난다고 본다.`,
      ),
      mark(
        `집게 없이 계산한 $${peak}$칸을 목표 $${goal}$칸과 비교하고, 썼을 때 실제로 마지막에 오른 거리 ${m(saved)}도 확인한다.`,
        `$${goal}-${start + fall}=${saved}$칸을 구하지만 집게를 안 쓴 경우에 대한 판단은 없다.`,
        `기둥의 꼭대기에서 마지막 출발 지점까지 거꾸로 재어 $${rise}$칸을 넘지 않는 경우만 남긴다.`,
        `${optional ? "집게를 쓰지 않아도 되므로 썼을 때도 마지막 거리가 같다고 본다." : `집게를 안 쓰면 $${goal - peak}$칸 모자라는데도 도착했다고 본다.`}`,
      ),
    ],
  };
}

const length = measurePattern("m");
export const climber = fifth({
  id: "reasoning-g5-parts-climber",
  section: "1-5-4 대분수의 뺄셈",
  title: "기둥을 오르는 로봇",
  difficulty: "심화중",
  insight:
    "한 번 오르고 미끄러진 뒤의 증가량을 받아내려 구하고, 마지막에는 미끄러지지 않는다는 조건과 집게를 한 번 쓰는 효과로 가장 이른 도착과 마지막 이동 거리를 가린다.",
  cases: trials.map(make),
  solve(text, figure) {
    const data = read(
      text,
      new RegExp(
        String.raw`^높이가 ${length}인 기둥 아래에서 로봇이 한 번에 ${length}씩 오른다\. 꼭대기에 닿으면 바로 멈추고 못 닿으면 ${length} 미끄러진 뒤 다시 오른다\. 집게를 한 번만 써서 그때는 미끄러지지 않을 수 있다\.\n\n꼭대기까지 최소 몇 번 올라야 하는지 구하시오\. 그때 몇 번째 오르기 직후에 집게를 쓸 수 있는지, 쓰지 않아도 되는지와 마지막에 실제로 오르는 거리를 경우별로 구하고 이유를 설명하시오\.$`,
      ),
      figure,
    ).map(Number);
    const amounts = [0, 3, 6].map((at) => readMixed(data, at));
    const scale = amounts.reduce((s, p) => s * p[2], 1);
    const [top, up, slide] = amounts.map(
      ([w, n, d]) => (w * d + n) * (scale / d),
    );
    if (slide >= up || top <= up)
      throw Error("오르는 거리와 미끄러지는 거리를 확인하세요.");
    // A state remembers the one particular switch use, or zero if still unused.
    let states = [{ at: 0, used: 0 }];
    for (let i = 1; i <= 100; i++) {
      const hits = states.filter((s) => s.at + up >= top);
      if (hits.length) {
        const used = hits.filter((s) => s.used).sort((a, b) => a.used - b.used);
        const normal = hits.find((s) => !s.used);
        if (!used.length || new Set(used.map((s) => s.at)).size !== 1)
          throw Error("집게 사용 기록 오류");
        return `최소 $${i}$번 올라야 한다. 집게를 ${times(used.map((s) => s.used))} 오르기 직후 중 한 번 쓰면 마지막에 ${metre(top - used[0].at, scale)} 오른다${normal ? `. 쓰지 않으면 마지막에 ${metre(top - normal.at, scale)} 오른다` : ". 쓰지 않으면 이 횟수로는 도착할 수 없다"}`;
      }
      states = states.flatMap(({ at, used }) => [
        { at: at + up - slide, used },
        ...(!used ? [{ at: at + up, used: i }] : []),
      ]);
    }
    throw Error("확인할 수 있는 횟수를 벗어났습니다.");
  },
});
