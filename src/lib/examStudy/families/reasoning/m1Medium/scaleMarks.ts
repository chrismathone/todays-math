import type { ReasoningCase } from "../types";
import { tuples } from "../middle/shared";
import { list, mark, medium, read } from "./shared";

// Move one mark in either direction, or require a direction that removes
// one of two closest ticks or forces a strictly longer move.
const givens = [
  [42, 4, 6, "양쪽"],
  [48, 24, 30, "양쪽"],
  [42, 2, 35, "양쪽"],
  [36, 6, 15, "양쪽"],
  [48, 8, 20, "오른쪽"],
  [42, 15, 36, "왼쪽"],
  [60, 12, 26, "오른쪽"],
  [30, 8, 12, "오른쪽"],
  [42, 9, 24, "오른쪽"],
  [48, 30, 39, "왼쪽"],
  [45, 18, 33, "왼쪽"],
  [48, 22, 40, "왼쪽"],
] as const;

function fixedMark(length: number, position: number, color: string) {
  const right = length - position;
  const smaller = Math.min(position, right),
    larger = Math.max(position, right);
  const divisors = Array.from({ length: smaller }, (_, i) => i + 1).filter(
    (n) => smaller % n === 0,
  );
  const common = divisors.filter((n) => larger % n === 0);
  const greatest = common[common.length - 1];
  const usable = common.filter((n) => length / n >= 3);
  const spacing = usable[usable.length - 1];
  const explanation =
    smaller === larger
      ? `양쪽 길이가 같으므로 $${smaller}$의 약수 ${list(divisors)}이 모두 공약수이다.`
      : `$${smaller}$의 약수 ${list(divisors)} 중 $${larger}$의 약수이기도 한 수는 ${list(common)}이다.`;
  const explain = `${color} 표시를 그대로 두면 양쪽의 길이는 $${position}$ cm와 $${length}-${position}=${right}$ cm이다. ${explanation}`;
  return { color, position, greatest, spacing, explain };
}

function make([
  length,
  red,
  blue,
  direction,
]: (typeof givens)[number]): ReasoningCase {
  const r = fixedMark(length, red, "빨간"),
    b = fixedMark(length, blue, "파란");
  const [fixed, moving] = r.spacing > b.spacing ? [r, b] : [b, r];
  const d = fixed.spacing;
  const interior = Array.from(
    { length: length / d - 1 },
    (_, i) => (i + 1) * d,
  );
  const from = moving.position;
  const free = interior.filter((x) => x !== fixed.position);
  const choices = free.filter(
    (x) => direction === "양쪽" || (direction === "왼쪽" ? x < from : x > from),
  );
  const distance = Math.min(...choices.map((x) => Math.abs(x - from)));
  const targets = choices.filter((x) => Math.abs(x - from) === distance);
  if (moving.greatest >= d || !distance || targets.length === choices.length)
    throw Error("고정할 표시와 옮길 곳을 차례로 비교해야 합니다.");
  const positions = targets.map((x) => (fixed === r ? [red, x] : [x, blue]));
  const occupied = fixed.position;
  const middle = fixed.greatest > d;
  const directionText = direction === "양쪽" ? "" : `${direction}으로 `;
  const subtraction = (x: number) =>
    `$${Math.max(x, from)}-${Math.min(x, from)}=${Math.abs(x - from)}$`;
  function explainChoice() {
    if (direction !== "양쪽") {
      const reverse = direction === "왼쪽" ? "오른쪽" : "왼쪽";
      const opposite = free.filter((x) => !choices.includes(x));
      const nearest =
        direction === "왼쪽" ? opposite[0] : opposite[opposite.length - 1];
      if (nearest === undefined || Math.abs(nearest - from) > distance)
        throw Error("이동 방향에 따라 답이 달라져야 합니다.");
      return {
        branch:
          Math.abs(nearest - from) === distance
            ? `거리가 같은 두 곳 중 ${direction} 선택`
            : `더 가까운 눈금을 제외하고 ${direction}으로 이동`,
        exclusion: `$${nearest}$ cm 지점까지는 ${subtraction(nearest)} cm이지만 이곳은 $${from}$ cm 지점의 ${reverse}에 있으므로 제외한다.`,
        movementError: `${direction}으로 옮겨야 하는데 $${nearest}$ cm 지점도 허용했다.`,
      };
    }
    if (middle)
      return {
        branch: "안쪽 눈금이 하나인 간격 제외",
        exclusion: `가운데 눈금이 이미 차 있으므로 그 양옆으로 눈금을 살핀다.`,
        movementError: `이동 전과의 차를 구하지 않고 옮긴 곳의 위치 $${targets[0]}$ cm를 이동 거리로 썼다.`,
      };
    if (Math.abs(occupied - from) < distance)
      return {
        branch: "다른 표시가 차지한 눈금 제외",
        exclusion: `$${occupied}$ cm 지점까지는 ${subtraction(occupied)} cm이지만 두 표시를 한 눈금에 겹쳐 놓을 수 없다.`,
        movementError: `가까운 $${occupied}$ cm 지점에 ${fixed.color} 표시가 있는데도 그곳으로 옮겼다.`,
      };
    if (Math.min(from, length - from) < distance) {
      const endpoint = 2 * from < length ? 0 : length;
      return {
        branch: "가장 가까운 끝 눈금 제외",
        exclusion: `가까운 끝까지는 ${subtraction(endpoint)} cm이지만 안쪽 눈금에만 표시를 놓을 수 있다.`,
        movementError: `안쪽 눈금에만 표시를 놓아야 하는데 왼쪽 끝에서 $${endpoint}$ cm인 끝 눈금을 골랐다.`,
      };
    }
    if (targets.length !== 2)
      throw Error("양쪽에 같은 거리인 두 눈금이 필요합니다.");
    return {
      branch: "거리가 같은 두 눈금",
      exclusion: `양쪽으로 같은 거리만큼 움직일 수 있으면 두 위치를 모두 남겨야 한다.`,
      movementError: `같은 거리 $${distance}$ cm만큼 옮길 수 있는 두 곳 중 한 곳만 제시했다.`,
    };
  }
  const { branch, exclusion, movementError } = explainChoice();
  const limit = middle
    ? `가장 큰 공약수 $${fixed.greatest}$를 간격으로 잡으면 $${length}\\div ${fixed.greatest}=2$이므로 안쪽 눈금은 가운데 하나뿐이다. 그다음으로 큰 공약수 $${d}$를 쓰면 $${length}\\div ${d}=${length / d}$이므로 안쪽에 눈금이 $${length / d}-1=${interior.length}$개 생긴다.`
    : `$${length}\\div ${d}=${length / d}$이므로 최대공약수 $${d}$를 간격으로 잡아도 안쪽에 눈금이 $${length / d}-1=${interior.length}$개 생긴다.`;
  const distances = choices.map(subtraction).join(", ");
  const paired = tuples(positions);
  const result = `눈금 간격 $${d}$ cm, 이동 거리 $${distance}$ cm, 두 위치 ${paired}`;
  const wrong = middle
    ? `$${fixed.greatest}$ cm 간격으로 눈금을 새기면 두 표시를 놓을 수 없다는 점을 놓쳤다.`
    : `${moving.color} 표시를 고정할 때의 최대 간격 $${moving.spacing}$ cm만 구하고 다른 경우를 확인하지 않았다.`;
  return {
    parameters: { length, red, blue, direction },
    branch,
    content: `길이가 $${length}$ cm인 막대의 왼쪽 끝에서 $${red}$ cm인 곳에 빨간 표시가, $${blue}$ cm인 곳에 파란 표시가 있다. 양 끝에 눈금이 오도록 막대 전체에 같은 간격으로 눈금을 새긴다. 눈금 간격은 cm 단위로 자연수이다.\n\n표시 하나만 ${directionText}옮겨 두 표시를 서로 다른 안쪽 눈금에 맞춘다. 두 표시의 좌우 순서는 바뀌어도 된다. 먼저 눈금 간격을 가장 크게 하고, 그중 이동 거리를 가장 짧게 한다. 눈금 간격과 이동 거리를 구하고, 옮긴 뒤 왼쪽 끝에서 각 표시까지의 거리(cm)를 (빨간 표시, 파란 표시)의 순서로 짝지어 모두 쓰시오. 이보다 더 나은 결과를 얻을 수 없는 이유를 설명하시오.`,
    answer: result,
    steps: [
      `한 표시는 그대로 남아야 하므로 그 표시에서 양 끝까지의 길이가 모두 눈금 간격의 배수여야 한다. 거꾸로 두 길이의 공약수를 간격으로 정하면 양 끝과 그 표시에 눈금이 온다.`,
      r.explain,
      b.explain,
      `서로 다른 안쪽 눈금이 두 개 이상 필요하므로 막대가 적어도 세 구간으로 나뉘어야 한다. ${fixed.color} 표시를 그대로 둘 때 ${limit}`,
      `${moving.color} 표시를 그대로 두면 최대공약수가 $${moving.greatest}$이므로 간격이 $${moving.greatest}$ cm를 넘을 수 없다. $${d}>${moving.greatest}$이므로 ${fixed.color} 표시를 그대로 두고 간격을 $${d}$ cm로 잡을 수 있는지 확인한다.`,
      `왼쪽 끝에서 $${d}$ cm씩 나아가면 안쪽 눈금의 위치는 cm 단위로 ${list(interior)}이다. ${exclusion} ${fixed.color} 표시가 있는 $${occupied}$ cm 지점을 빼고 $${from}$ cm 지점에서 ${directionText}옮길 수 있는 위치는 ${list(choices)}이다.`,
      `${moving.color} 표시가 있던 $${from}$ cm 지점에서 각 위치까지의 거리를 cm 단위로 구하면 차례로 ${distances}이다. 가장 짧은 거리는 $${distance}$ cm이므로 옮긴 뒤의 두 위치는 ${paired}이다.`,
      `실제로 $${length}=${length / d}\\times ${d}$이고 $${occupied}=${occupied / d}\\times ${d}$이며 ${targets.map((x) => `$${x}=${x / d}\\times ${d}$`).join(", ")}이다. 따라서 양 끝과 두 표시에 모두 눈금이 오고, ${moving.color} 표시만 ${directionText}움직여 서로 다른 두 안쪽 눈금에 맞출 수 있다.`,
      `따라서 구하는 답은 ${result}이다.`,
    ],
    methods: [
      mark(
        `고정한 표시 양쪽 길이의 공약수를 찾는 이유를 밝히고 두 경우의 최대공약수 $${r.greatest}$와 $${b.greatest}$를 구했다.`,
        `${fixed.color} 표시를 고정한 경우 양쪽 길이의 최대공약수 $${fixed.greatest}$를 구했다.`,
        `전체 길이 $${length}$ cm와 각 표시까지의 거리 $${red}$ cm, $${blue}$ cm를 각각 한 쌍으로 보아 공약수를 구했다.`,
        `두 표시를 모두 고정해야 한다고 보고 $${length}$, $${red}$, $${blue}$의 공약수만 구했다.`,
      ),
      mark(
        `서로 다른 두 안쪽 눈금이 생기는지 확인하고 두 경우를 비교하여 ${fixed.color} 표시를 고정할 때 간격 $${d}$ cm가 가장 큼을 보였다.`,
        `간격이 $${d}$ cm이면 안쪽 눈금이 $${interior.length}$개 생김을 보였다.`,
        `$${length}$의 약수를 큰 수부터 조사하여 안쪽에 눈금이 두 개 이상 생기고 한 눈금이 원래 표시와 맞는 가장 큰 간격을 찾았다.`,
        wrong,
      ),
      mark(
        `$${occupied}$ cm 지점과 양 끝을 빼고 ${directionText}옮길 때 가장 짧은 이동 거리가 $${distance}$ cm이며 가능한 짝이 ${paired}임을 빠짐없이 확인했다.`,
        `${moving.color} 표시를 ${directionText}옮겨 $${targets[0]}$ cm 지점에 놓을 수 있음을 보였다.`,
        `$${from}$ cm 지점에서 ${direction}으로 같은 거리만큼씩 나아가며 처음으로 만나는 빈 안쪽 눈금을 모두 찾았다.`,
        movementError,
      ),
    ],
  };
}

export const scaleMarks = medium({
  id: "reasoning-m1-scale-marks",
  section: "최대공약수와 최소공배수의 활용",
  title: "표시 하나만 옮겨 맞추는 가장 넓은 눈금 간격",
  insight:
    "두 표시를 각각 고정했을 때의 공약수를 비교하고, 가장 큰 간격에서 비어 있는 안쪽 눈금까지의 거리를 따진다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [rawSize, rawR, rawB, direction] = read(
      content,
      figure,
      /^길이가 \$([1-9]\d?)\$ cm인 막대의 왼쪽 끝에서 \$([1-9]\d?)\$ cm인 곳에 빨간 표시가, \$([1-9]\d?)\$ cm인 곳에 파란 표시가 있다\. 양 끝에 눈금이 오도록 막대 전체에 같은 간격으로 눈금을 새긴다\. 눈금 간격은 cm 단위로 자연수이다\.\n\n표시 하나만 ((?:왼쪽으로 |오른쪽으로 )?)옮겨 두 표시를 서로 다른 안쪽 눈금에 맞춘다\. 두 표시의 좌우 순서는 바뀌어도 된다\. 먼저 눈금 간격을 가장 크게 하고, 그중 이동 거리를 가장 짧게 한다\. 눈금 간격과 이동 거리를 구하고, 옮긴 뒤 왼쪽 끝에서 각 표시까지의 거리\(cm\)를 \(빨간 표시, 파란 표시\)의 순서로 짝지어 모두 쓰시오\. 이보다 더 나은 결과를 얻을 수 없는 이유를 설명하시오\.$/,
    );
    const size = Number(rawSize),
      r = Number(rawR),
      b = Number(rawB);
    if (r === b || r >= size || b >= size)
      throw Error("두 표시가 막대 안쪽의 서로 다른 곳에 있어야 합니다.");
    // Try grids directly in decreasing order. On each grid enumerate red/blue
    // assignments, retaining exactly one original position. No GCD shortcut.
    for (let step = size - 1; step > 0; step--) {
      if (size % step) continue;
      let shortest = Infinity;
      const solutions: number[][] = [];
      for (let x = step; x < size; x += step)
        for (let y = step; y < size; y += step) {
          if (x === y || (x === r) === (y === b)) continue;
          if (direction === "왼쪽으로 " && (x > r || y > b)) continue;
          if (direction === "오른쪽으로 " && (x < r || y < b)) continue;
          const moved = Math.abs(r - x) + Math.abs(b - y);
          if (moved < shortest) {
            shortest = moved;
            solutions.length = 0;
          }
          if (moved === shortest) solutions.push([x, y]);
        }
      if (solutions.length)
        return `눈금 간격 $${step}$ cm, 이동 거리 $${shortest}$ cm, 두 위치 ${tuples(solutions)}`;
    }
    throw Error("표시 하나만 옮겨 맞출 방법이 없습니다.");
  },
});
