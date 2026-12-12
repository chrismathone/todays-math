import { degrees as deg, range } from "../g4Depth/shared";
import { check, mark, read } from "../g4Medium/common";
import { degreeDiff, degreeSum } from "../g4Reach/angles";
import type { ReasoningCase, ReasoningFamily } from "../types";

type Fan = readonly [
  start: number,
  opens: boolean,
  change: number,
  kind: "예각" | "둔각",
];
const devices: readonly (readonly [Fan, Fan])[] = [
  [
    [82, true, 2, "예각"],
    [85, true, 4, "둔각"],
  ],
  [
    [79, true, 5, "둔각"],
    [78, true, 2, "예각"],
  ],
  [
    [67, true, 3, "예각"],
    [106, false, 5, "예각"],
  ],
  [
    [114, false, 6, "예각"],
    [70, true, 3, "예각"],
  ],
  [
    [125, false, 4, "둔각"],
    [60, true, 6, "둔각"],
  ],
  [
    [77, true, 2, "둔각"],
    [133, false, 4, "둔각"],
  ],
  [
    [140, false, 5, "둔각"],
    [105, false, 2, "예각"],
  ],
  [
    [94, false, 3, "예각"],
    [120, false, 5, "둔각"],
  ],
  [
    [77, true, 6, "둔각"],
    [15, false, 3, "예각"],
  ],
  [
    [102, false, 4, "예각"],
    [138, true, 6, "둔각"],
  ],
  [
    [162, true, 2, "둔각"],
    [74, true, 4, "둔각"],
  ],
  [
    [116, false, 5, "예각"],
    [16, false, 2, "예각"],
  ],
];
const counts = (hits: number[]) => hits.map((n) => `$${n}$번`).join(", ");
const colors = ["빨간", "파란"];
function stop([start, opens, delta, kind]: Fan, i: number) {
  const obtuse = kind === "둔각";
  const exit = opens ? (obtuse ? 180 : 90) : obtuse ? 90 : 0;
  const until = opens ? exit - start : start - exit;
  const last = Math.floor((until - 1) / delta);
  const before = opens ? 90 - start : start - 90;
  const first =
    opens === obtuse && before >= 0 ? Math.floor(before / delta) + 1 : 1;
  const color = colors[i];
  const at = (n: number) => start + (opens ? 1 : -1) * delta * n;
  const moved = (n: number) =>
    `$${delta}^\\circ\\times${n}=${delta * n}^\\circ$`;
  const equation = (n: number) =>
    opens ? degreeSum(start, delta * n) : degreeDiff(start, delta * n);
  const toward = opens ? "커지" : "작아지";
  const edge = (v: number) =>
    v === 90
      ? "직각"
      : v === 0
        ? "완전히 접힌 상태"
        : v === 180
          ? "곧게 펴진 상태"
          : v < 90
            ? "예각"
            : "둔각";
  return {
    start,
    opens,
    delta,
    kind,
    color,
    exit,
    first,
    last,
    at,
    moved,
    equation,
    toward,
    edge,
  };
}
function make([red, blue]: readonly [Fan, Fan]): ReasoningCase {
  const fans = [red, blue].map(stop);
  const [enter, leave] =
    fans[0].first > fans[1].first ? fans : [fans[1], fans[0]];
  const lo = enter.first,
    hi = leave.last;
  check(lo > 1 && hi < enter.last && hi >= lo && leave.first === 1);
  const below = lo - 1,
    above = hi + 1;
  const firstGap = degreeDiff(
    Math.max(enter.start, 90),
    Math.min(enter.start, 90),
  );
  const endGap = degreeDiff(
    Math.max(leave.start, leave.exit),
    Math.min(leave.start, leave.exit),
  );
  const countsInRange = range(lo, hi);
  const answer = counts(countsInRange);
  const lastBad = leave.at(above),
    firstBad = enter.at(below);
  const record = (f: typeof enter, n: number) =>
    `${f.moved(n)}만큼 바뀌어 ${f.equation(n)}`;
  const fan = (f: Fan) => `${deg(f[2])}씩 ${f[1] ? "커" : "작아"}`;
  return {
    parameters: { red, blue },
    branch:
      leave.exit === 90
        ? lastBad === 90
          ? "직각에서 끝남"
          : "직각을 건너뜀"
        : "완전히 펴지거나 접힘",
    content: `버튼을 누르면 두 부채가 함께 움직인다. 처음에 빨간 부채의 각도는 ${deg(red[0])}, 파란 부채의 각도는 ${deg(blue[0])}이다. 한 번 누를 때마다 빨간 부채의 각도는 ${fan(red)}지고 파란 부채의 각도는 ${fan(blue)}진다.\n\n버튼을 몇 번 눌렀더니 빨간 부채의 각은 ${red[3]}, 파란 부채의 각은 ${blue[3]}이 되었다. 누른 횟수를 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `예각은 ${deg(0)}보다 크고 ${deg(90)}보다 작다. 둔각은 ${deg(90)}보다 크고 ${deg(180)}보다 작다. 두 부채가 같은 횟수만큼 움직이므로 두 조건이 함께 맞는 때를 찾는다.`,
      `${enter.color} 부채는 ${deg(enter.start)}에서 ${enter.toward}므로 ${enter.kind}이 되려면 직각을 지나야 한다. 처음 각과 직각의 차는 ${firstGap}이다.`,
      `${below}번 누르면 ${record(enter, below)}로 ${enter.edge(firstBad)}이다. 한 번 더 눌러 $${below}+1=${lo}$번이면 ${record(enter, lo)}로 처음 ${enter.kind}이 된다. 이보다 적게 누르면 ${enter.kind}이 되지 않는다.`,
      `${leave.color} 부채는 처음부터 ${leave.kind}이고 계속 ${leave.toward}므로 ${deg(leave.exit)}에 닿거나 그 값을 지나면 ${leave.kind}이 될 수 없다. 처음 크기와 이 경계의 차는 ${endGap}이다.`,
      `${hi}번이면 ${record(leave, hi)}로 아직 ${leave.kind}이다. $${hi}+1=${above}$번이면 ${record(leave, above)}로 ${leave.edge(lastBad)}이므로 ${hi}번까지만 가능하다.`,
      ...countsInRange.map((n, index) =>
        index === 0
          ? `${n}번일 때 ${leave.color} 부채는 ${record(leave, n)}이다. 따라서 빨간 부채는 ${deg(fans[0].at(n))}로 ${red[3]}, 파란 부채는 ${deg(fans[1].at(n))}로 ${blue[3]}이다.`
          : `${n - 1}번에서 한 번 더 누르면 빨간 부채는 ${red[1] ? degreeSum(fans[0].at(n - 1), red[2]) : degreeDiff(fans[0].at(n - 1), red[2])}로 ${red[3]}, 파란 부채는 ${blue[1] ? degreeSum(fans[1].at(n - 1), blue[2]) : degreeDiff(fans[1].at(n - 1), blue[2])}로 ${blue[3]}이다.`,
      ),
      `따라서 가능한 횟수는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `${enter.color} 부채에서 ${deg(firstBad)}와 ${deg(enter.at(lo))}를 비교해 ${lo}번부터 ${enter.kind}이 됨을 설명했다.`,
        `${enter.color} 부채의 처음 각이 직각과 ${deg(Math.abs(enter.start - 90))}만큼 차이 난다는 것을 구했다.`,
        `${deg(enter.start)}부터 한 번 누를 때마다 ${deg(enter.delta)}씩 바꾸어 처음으로 ${enter.kind}이 되는 때를 표시했다.`,
        `${enter.color} 부채가 ${deg(firstBad)}인 ${below}번도 ${enter.kind}으로 셌다.`,
      ),
      mark(
        `${leave.color} 부채가 ${deg(lastBad)}가 되는 ${above}번을 제외하고 ${lo}번부터 ${hi}번까지 두 각의 종류를 확인했다.`,
        `${hi}번 눌렀을 때 ${leave.color} 부채의 각도가 ${deg(leave.at(hi))}임을 구했다.`,
        `${leave.color} 부채에서 ${deg(leave.exit)}에 이르기 전까지의 횟수를 먼저 나열하고 각 횟수에서 ${enter.color} 부채의 각이 ${enter.kind}인지 살폈다.`,
        `${leave.color} 부채가 ${deg(lastBad)}인 ${above}번도 ${leave.kind}이라고 했다.`,
      ),
    ],
  };
}

export const shutters: ReasoningFamily = {
  id: "reasoning-g4-motion-shutters",
  grade: "초4",
  section: "1-2-3 각의 크기에 따라 분류하기",
  difficulty: "심화중",
  title: "두 부채를 움직이는 버튼",
  insight:
    "직각을 지나는 때와 완전히 펴지거나 접히는 때를 구별하고, 한 부채가 원하는 각이 되기 시작할 때 다른 부채도 조건을 만족하는지 확인한다.",
  cases: devices.map(make),
  solve(content, figure) {
    const [a, b, x, r, y, s, red, blue] = read(
      content,
      /^버튼을 누르면 두 부채가 함께 움직인다\. 처음에 빨간 부채의 각도는 \$([1-9]\d{0,2})\^\\circ\$, 파란 부채의 각도는 \$([1-9]\d{0,2})\^\\circ\$이다\. 한 번 누를 때마다 빨간 부채의 각도는 \$([1-9])\^\\circ\$씩 (커|작아)지고 파란 부채의 각도는 \$([1-9])\^\\circ\$씩 (커|작아)진다\.\n\n버튼을 몇 번 눌렀더니 빨간 부채의 각은 (예각|둔각), 파란 부채의 각은 (예각|둔각)이 되었다\. 누른 횟수를 모두 구하고 그 이유를 설명하시오\.$/,
      figure,
    );
    check(+a < 180 && +b < 180);
    const values = [+a, +b],
      hits: number[] = [];
    for (let n = 1; n < 180; n++) {
      values[0] += r === "커" ? +x : -Number(x);
      values[1] += s === "커" ? +y : -Number(y);
      if (values.some((v) => v <= 0 || v >= 180)) break;
      if (
        values.every(
          (v, i) => v !== 90 && (v < 90 ? "예각" : "둔각") === [red, blue][i],
        )
      )
        hits.push(n);
    }
    check(hits.length);
    return counts(hits);
  },
};
