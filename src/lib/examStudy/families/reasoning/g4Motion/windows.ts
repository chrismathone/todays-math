import { range } from "../g4Depth/shared";
import { check, mark, read } from "../g4Medium/common";
import { bySize } from "../g4Reach/angles";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { grid, readGrid } from "./grid";

// Printed holes and the four observed counts, starting before the first turn.
const covers: [
  number[],
  number[],
  "quarter" | "middle" | "ends",
  "시계 방향" | "시계 반대 방향",
  "보인" | "가려진",
][] = [
  [[2, 5, 8, 12, 13], [0, 1, 0, 2], "quarter", "시계 방향", "보인"],
  [
    [2, 6, 9, 11, 13, 14, 16],
    [0, 2, 1, 2],
    "middle",
    "시계 반대 방향",
    "가려진",
  ],
  [[2, 4, 8, 13, 15], [1, 1, 1, 2], "ends", "시계 방향", "보인"],
  [[2, 5, 7, 8, 12, 15, 16], [1, 0, 1, 2], "middle", "시계 방향", "보인"],
  [[4, 5, 6, 7, 8, 9, 13], [2, 1, 2, 0], "quarter", "시계 반대 방향", "가려진"],
  [[3, 5, 6, 7, 10, 12, 14], [2, 2, 2, 1], "ends", "시계 반대 방향", "보인"],
  [[4, 6, 7, 11, 16], [1, 2, 1, 1], "quarter", "시계 반대 방향", "보인"],
  [[3, 5, 8, 10, 11, 12], [1, 0, 2, 1], "middle", "시계 방향", "가려진"],
  [[2, 4, 5, 11, 14, 15], [2, 2, 1, 0], "ends", "시계 반대 방향", "가려진"],
  [[1, 5, 6, 7, 8, 11, 15], [1, 2, 1, 0], "quarter", "시계 방향", "가려진"],
  [[2, 4, 5, 6, 7, 11, 14, 15], [2, 1, 1, 0], "ends", "시계 방향", "가려진"],
  [
    [1, 2, 3, 4, 9, 10, 11, 15, 16],
    [1, 0, 2, 1],
    "middle",
    "시계 반대 방향",
    "보인",
  ],
];
const times = ["처음", "한 번 돌린 뒤", "두 번 돌린 뒤", "세 번 돌린 뒤"];
const slots = (ns: number[]) => ns.map((n) => `$${n}$번`).join("·");
const show = (pairs: number[][]) =>
  pairs.map((row) => `$(${row.join(",")})$`).join(", ");
const report = (pairs: number[][], fixed?: number) =>
  `가능한 짝은 ${show(pairs)}이다. ${fixed ? `어느 경우에도 $${fixed}$번에는 별이 있다` : "어느 짝에나 들어 있는 번호는 없다"}`;
function make([
  holes,
  observations,
  plan,
  direction,
  view,
]: (typeof covers)[number]): ReasoningCase {
  const quarter = `${direction}으로 $90^\\circ$`;
  const route =
    plan === "quarter"
      ? `${quarter}씩 세 번 돌렸다`
      : plan === "middle"
        ? `${quarter} 돌리고 반 바퀴 돌린 다음, 처음과 반대 방향으로 직각만큼 돌렸다`
        : `반 바퀴 돌리고 ${quarter} 돌린 다음, 다시 반 바퀴 돌렸다`;
  // Number the four orientations by clockwise quarter-turns from the start.
  const forward = direction === "시계 방향" ? 1 : 3;
  const back = 4 - forward;
  const order =
    plan === "quarter"
      ? [0, forward, 2, back]
      : plan === "middle"
        ? [0, forward, back, 2]
        : [0, 2, back, forward];
  const visible = observations.map((n) => (view === "보인" ? n : 2 - n));
  const lines = range(0, 3).map((i) =>
    holes.filter((p) => p > 4 * i && p <= 4 * (i + 1)).map((p) => p - 4 * i),
  );
  // Each row of the cover becomes one column, starting at the right.
  const columns = [
    [4, 8, 12, 16],
    [3, 7, 11, 15],
    [2, 6, 10, 14],
    [1, 5, 9, 13],
  ];
  const second = lines.flatMap((row, i) => row.map((c) => columns[i][c - 1]));
  const reverse = (xs: number[]) => xs.map((n) => 17 - n);
  const third = reverse(holes),
    fourth = reverse(second);
  const orientations = [holes, second, third, fourth].map((xs) =>
    xs.slice().sort(bySize),
  );
  const windows = order.map((i) => orientations[i]);
  const changes = (a: number[], b: number[]) =>
    a.map((v, i) => `${v}번은 ${b[i]}번`).join(", ");
  const screening: string[] = [];
  let keep = range(1, 16);
  for (const count of [2, 0])
    for (const [i, n] of visible.entries()) {
      if (n !== count) continue;
      const before = keep;
      keep = before.filter((x) => windows[i].includes(x) === (n === 2));
      if (screening.length === 0) {
        screening.push(
          `${times[i]}에 별이 두 개 다 보이므로 두 별 모두 ${slots(keep)} 중에 있다.`,
        );
      } else {
        const removed = before.filter((x) => !keep.includes(x));
        check(removed.length);
        screening.push(
          `${times[i]}에 ${n === 2 ? "둘 다 보여야 하므로 구멍이 없는" : "하나도 보이지 않아야 하므로 구멍이 있는"} ${slots(removed)}을 빼면 ${slots(keep)}이 남는다.`,
        );
      }
    }
  const one = visible.flatMap((n, i) => (n === 1 ? [i] : []));
  const a = keep.filter((n) => windows[one[0]].includes(n)),
    b = keep.filter((n) => !a.includes(n));
  let pairs = a
    .flatMap((p) => b.map((q) => [p, q].sort(bySize)))
    .sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  const first = `${times[one[0]]}에 한 개만 보여야 한다. 후보 중 구멍이 있는 ${slots(a)}에서 한 칸, 구멍이 없는 ${slots(b)}에서 한 칸을 고른다. 짝은 $${a.length}\\times${b.length}=${pairs.length}$가지로 ${show(pairs)}이다.`;
  const reduce: string[] = [];
  for (const i of one.slice(1)) {
    const count = (row: number[]) =>
      row.filter((x) => windows[i].includes(x)).length;
    const both = pairs.filter((p) => count(p) === 2),
      neither = pairs.filter((p) => !count(p));
    check(both.length + neither.length);
    pairs = pairs.filter((p) => count(p) === 1);
    reduce.push(
      `${times[i]}에도 한 개만 보여야 한다. ${both.length ? `${show(both)}에서는 두 개가 다 보인다. ` : ""}${neither.length ? `${show(neither)}에서는 하나도 보이지 않는다. ` : ""}이 경우를 빼면 ${show(pairs)}만 남는다.`,
    );
  }
  check(pairs.length >= 2);
  const fixed = pairs[0].find((p) => pairs.every((row) => row.includes(p)));
  const answer = report(pairs, fixed);
  const list = (ns: number[]) => ns.map((n) => `$${n}$개`).join(", ");
  const counts = list(observations);
  const checkCounts = list(visible);
  const orderText = order
    .slice(1)
    .map(
      (i) =>
        [
          "처음 자리",
          "시계 방향으로 직각",
          "반 바퀴",
          "시계 반대 방향으로 직각",
        ][i],
    )
    .join(", ");
  const verify = pairs.map((row) => {
    const seen = windows.map((ws, i) => {
      const here = row.filter((p) => ws.includes(p));
      return `${times[i]}에는 ${here.length === 0 ? "별이 보이지 않는다" : `${slots(here)}의 별이 보인다`}.`;
    });
    return `${show([row])}에 별을 놓은 경우이다. ${seen.join(" ")}`;
  });
  const example = holes.find((p, i) => second[i] !== fourth[i])!;
  const turned = second[holes.indexOf(example)];
  const other = pairs[1].find((v) => !pairs[0].includes(v))!;
  return {
    figureSpec: grid(4, lines),
    parameters: { cols: 4, lines, observations, plan, direction, view },
    branch: fixed
      ? "한 별의 자리가 정해짐"
      : "두 별의 자리가 모두 달라질 수 있음",
    content: `모눈판의 서로 다른 두 칸에 별이 하나씩 있다. 그림에서 점이 있는 칸만 뚫린 덮개를 모눈판에 꼭 맞게 포갰다. 덮개만 한가운데를 중심으로 ${route}. 돌리기 전과 한 번씩 돌린 직후에 ${view} 별의 수는 차례로 ${counts}이다.\n\n모눈판의 왼쪽 위 칸을 $1$번으로 하여 맨 윗줄부터 한 줄씩 왼쪽에서 오른쪽으로 번호를 붙인다. 별이 있는 두 칸의 짝을 모두 찾고 반드시 별이 있는 칸이 있는지도 설명하시오.`,
    answer,
    steps: [
      `별은 움직이지 않으므로 덮개의 구멍이 어느 칸 위에 오는지 살핀다. 첫째 줄은 $1$번부터 $4$번, 둘째 줄은 $5$번부터 $8$번, 셋째 줄은 $9$번부터 $12$번, 넷째 줄은 $13$번부터 $16$번까지이다. 처음에 구멍이 있는 칸은 ${slots(holes)}이다.`,
      `시계 방향으로 $90^\\circ$ 돌리면 맨 윗줄은 맨 오른쪽 세로줄이 되고 나머지 가로줄들은 차례로 그 왼쪽 세로줄이 된다. 왼쪽에서 오른쪽으로 읽던 순서가 위에서 아래로 읽는 순서가 된다. 구멍의 자리를 따라가면 ${changes(holes, second)}으로 옮겨진다. 이때 ${slots(orientations[1])}이 보인다.`,
      `직각만큼 같은 방향으로 두 번 돌리면 $90^\\circ+90^\\circ=180^\\circ$로 반 바퀴이다. 같은 중심에서 반 바퀴 돌리면 위아래와 좌우가 모두 바뀌어 칸 번호가 거꾸로 된다. 처음 자리에서 ${changes(holes, third)}으로 옮겨져 ${slots(orientations[2])}이 보인다.`,
      `시계 반대 방향으로 직각만큼 돌린 자리는 시계 방향으로 직각만큼 돌린 자리와 반 바퀴 차이이다. ${changes(second, fourth)}으로 옮겨져 ${slots(orientations[3])}이 보인다.`,
      `${plan === "middle" ? "두 번째에 반 바퀴를 돌리면 처음에 돌린 쪽과 반대쪽으로 직각만큼 돌린 자리가 된다. 그쪽으로 직각만큼 더 돌리면 처음 자리와 반 바퀴 차이가 난다." : plan === "ends" ? "반 바퀴를 돌리고 직각만큼 더 돌리면 반대 방향으로 직각만큼 돌린 자리가 된다. 다시 반 바퀴를 돌리면 두 번의 반 바퀴가 한 바퀴이므로 두 번째에 돌린 만큼만 남는다." : "직각만큼 세 번 돌린 자리는 반대 방향으로 직각만큼 한 번 돌린 자리와 같다."} 따라서 처음 자리와 비교하면 차례로 ${orderText}만큼 돌린 자리이다.`,
      `${view === "가려진" ? "별은 두 개이므로 두 개에서 매번 가려진 별의 수를 빼면 된다. " : ""}처음부터 보인 별은 차례로 ${checkCounts}이다.`,
      ...screening,
      first,
      ...reduce,
      ...verify,
      `이처럼 남은 짝에서는 모두 ${checkCounts}가 보여 기록과 맞는다. ${fixed ? `모든 짝에 ${fixed}번이 들어 있고 다른 한 칸은 서로 다르다.` : "남은 짝을 모두 비교하면 한 번도 빠지지 않는 번호가 없다."}`,
      `따라서 ${answer}.`,
    ],
    methods: [
      mark(
        `처음 구멍 ${slots(holes)}을 따라 반 바퀴 차이가 나는 두 무늬씩을 구하고 ${orderText} 순서로 놓았다.`,
        `시계 방향으로 직각만큼 돌리면 ${example}번의 구멍이 ${turned}번으로 옮겨져 ${slots(orientations[1])}이 보임을 밝혔다.`,
        `덮개에 ${slots(holes)}을 표시한 뒤 실제로 돌려 가며 아래 판에 드러나는 칸을 네 번 모두 기록했다.`,
        `${example}번에서 시계 방향으로 직각만큼 돌린 곳을 찾을 때 반대쪽으로 돌려 ${turned}번 대신 ${17 - turned}번으로 옮겼다.`,
      ),
      mark(
        `${view} 별의 수를 바탕으로 두 별이 있을 수 있는 ${slots(keep)}에서 한 개가 보이는 기록까지 적용해 ${show(pairs)}을 찾고 공통인 칸이 있는지 설명했다.`,
        `두 개가 보이는 때의 구멍을 확인하고 ${show([pairs[0]])}으로 ${checkCounts}가 보임을 확인했다.`,
        `${slots(keep)}의 각 칸에서 별이 보이는 때를 적은 뒤 두 칸의 표시를 합해 ${checkCounts}가 되는 짝을 모두 찾았다.`,
        `${show([pairs[0]])}에서 멈추어 ${other}번을 포함한 다른 후보를 끝까지 비교하지 않았다.`,
      ),
    ],
  };
}
export const windows: ReasoningFamily = {
  id: "reasoning-g4-motion-windows",
  grade: "초4",
  section: "1-4-4 평면도형 돌리기",
  difficulty: "심화중",
  title: "덮개 아래 두 별",
  insight:
    "같은 중심으로 반 바퀴 차이가 나는 두 덮개를 짝지으면 어느 칸에 구멍이 오는지 알 수 있다. 보이는 별이 하나일 때는 두 자리 중 한 곳에만 구멍이 온다.",
  cases: covers.map(make),
  solve(content, figure) {
    const [half, direction, rest, view, record] = read(
      content,
      /^모눈판의 서로 다른 두 칸에 별이 하나씩 있다\. 그림에서 점이 있는 칸만 뚫린 덮개를 모눈판에 꼭 맞게 포갰다\. 덮개만 한가운데를 중심으로 (반 바퀴 돌리고 )?(시계 방향|시계 반대 방향)으로 \$90\^\\circ\$(씩 세 번 돌렸다| 돌리고 반 바퀴 돌린 다음, 처음과 반대 방향으로 직각만큼 돌렸다| 돌린 다음, 다시 반 바퀴 돌렸다)\. 돌리기 전과 한 번씩 돌린 직후에 (보인|가려진) 별의 수는 차례로 ((?:\$[012]\$개, ){3}\$[012]\$개)이다\.\n\n모눈판의 왼쪽 위 칸을 \$1\$번으로 하여 맨 윗줄부터 한 줄씩 왼쪽에서 오른쪽으로 번호를 붙인다\. 별이 있는 두 칸의 짝을 모두 찾고 반드시 별이 있는 칸이 있는지도 설명하시오\.$/,
    );
    const { cols, rows, lines } = readGrid(figure);
    check(cols === 4 && rows === 4);
    check(Boolean(half) === rest.includes("다시"));
    const turns = direction === "시계 방향" ? 1 : 3;
    const steps = half
      ? [2, turns, 2]
      : rest.includes("반 바퀴")
        ? [turns, 2, 4 - turns]
        : [turns, turns, turns];
    const counts = record.match(/\d/g)!.map(Number);
    const original = lines.flatMap((row, i) => row.map((c) => 4 * i + c));
    // Read backwards from a fixed cell on the board. In the cover's
    // frame the two stars travel opposite to each successive turn.
    const step = (v: number) => 4 * (3 - ((v - 1) % 4)) + Math.ceil(v / 4);
    const fits: number[][] = [];
    for (let p = 1; p <= 15; p++)
      for (let q = p + 1; q <= 16; q++) {
        let left = p,
          right = q;
        if (
          counts.every((n, i) => {
            if (i)
              for (let j = 0; j < steps[i - 1]; j++) {
                left = step(left);
                right = step(right);
              }
            const seen =
              Number(original.includes(left)) +
              Number(original.includes(right));
            return (view === "보인" ? seen : 2 - seen) === n;
          })
        )
          fits.push([p, q]);
      }
    check(fits.length);
    const common = range(1, 16).filter(
      (n) => fits.filter((row) => row.includes(n)).length === fits.length,
    );
    if (common.length === 2)
      return `가능한 짝은 ${show(fits)}이다. ${slots(common)}에 모두 별이 있다`;
    return report(fits, common[0]);
  },
};
