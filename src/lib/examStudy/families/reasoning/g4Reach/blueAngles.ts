import { degrees as deg, range } from "../g4Depth/shared";
import { check, mark, read } from "../g4Medium/common";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { angleGroup, bySize, degreeDiff, degreeSum } from "./angles";

type Kind = "예각" | "둔각";
type Link = "합" | "가의 각이 작음" | "가의 각이 큼" | "차" | "같음";
type Drawing = readonly [
  redA: number,
  redB: number,
  kindA: Kind,
  kindB: Kind,
  link: Link,
  amount: number,
];
const drawings: readonly Drawing[] = [
  [28, 82, "예각", "예각", "합", 73],
  [14, 60, "예각", "둔각", "합", 115],
  [71, 77, "둔각", "예각", "합", 105],
  [39, 50, "둔각", "둔각", "합", 88],
  [60, 77, "예각", "둔각", "가의 각이 작음", 5],
  [67, 71, "둔각", "예각", "가의 각이 작음", 1],
  [74, 80, "둔각", "둔각", "가의 각이 작음", 77],
  [10, 46, "예각", "둔각", "가의 각이 큼", 40],
  [67, 73, "둔각", "예각", "가의 각이 큼", 3],
  [37, 71, "둔각", "둔각", "가의 각이 큼", 76],
  [32, 33, "예각", "예각", "차", 30],
  [41, 46, "둔각", "예각", "같음", 0],
];
type Span = readonly [number, number];
const describe = ([l, h]: Span) =>
  l === h ? deg(l) : `${deg(l)}부터 ${deg(h)}까지`;
function bands(name: string, red: number, kind: Kind) {
  const total = 180 - red;
  const head = `${name}에서 파란 각과 칠하지 않은 각의 합은 ${degreeDiff(180, red)}이다.`;
  if (kind === "예각") {
    const zone: Span = [total - 89, 89];
    return {
      zones: [zone],
      reason: `${head} 둘 다 예각이려면 각각 커도 ${deg(89)}여야 한다. 칠하지 않은 각이 가장 클 때 파란 각은 ${degreeDiff(total, 89)}이다. 따라서 파란 각은 ${describe(zone)}이고 이때 두 각 모두 예각이다.`,
    };
  }
  const zones: Span[] = [
    [1, total - 91],
    [91, total - 1],
  ];
  return {
    zones,
    reason: `${head} 칠하지 않은 각이 둔각이면 적어도 ${deg(91)}이므로 파란 각은 ${degreeDiff(total, 91)}보다 클 수 없다. 파란 각이 둔각이면 나머지 각을 위해 ${deg(1)}는 남겨야 하므로 커도 ${degreeDiff(total, 1)}이다. 따라서 파란 각은 ${describe(zones[0])} 또는 ${describe(zones[1])}이다.`,
  };
}

function draw([
  redA,
  redB,
  kindA,
  kindB,
  link,
  amount,
]: Drawing): ReasoningCase {
  const first = bands("가", redA, kindA),
    second = bands("나", redB, kindB);
  const sum = link === "합",
    same = link === "같음";
  const relation = sum
    ? `두 파란 각의 크기의 합은 ${deg(amount)}이다`
    : same
      ? "두 파란 각의 크기는 같다"
      : link === "차"
        ? `두 파란 각의 크기 차는 ${deg(amount)}이다`
        : `가의 파란 각은 나의 파란 각보다 ${deg(amount)} ${link === "가의 각이 큼" ? "크다" : "작다"}`;
  const lines: string[] = [];
  const valid: number[][] = [];
  // Move each of the second triangle's possible bands onto the first
  // triangle's scale. Keep the inverse direction for the sum clue.
  const shifts =
    link === "차"
      ? [-amount, amount]
      : link === "가의 각이 작음"
        ? [-amount]
        : [amount];
  for (const shift of shifts)
    for (const zone of second.zones) {
      const [lo, hi] = zone;
      const why = sum
        ? `합이 ${deg(amount)}이므로`
        : same
          ? "두 각의 크기가 같으므로"
          : `가의 파란 각이 ${deg(amount)} ${shift > 0 ? "큰" : "작은"} 경우`;
      if (sum && lo >= amount) {
        lines.push(
          `나의 파란 각이 ${describe(zone)}이면 그 각만으로도 합 ${deg(amount)}보다 작지 않으므로 가에 남는 각이 없다.`,
        );
        continue;
      }
      if (shift < 0 && hi <= amount) {
        lines.push(
          `${why} 나의 파란 각은 ${deg(amount)}보다 커야 한다. ${describe(zone)}에서는 가의 파란 각이 될 수 있는 크기가 없다.`,
        );
        continue;
      }
      const start = shift < 0 ? Math.max(lo, amount + 1) : lo;
      const end = sum ? Math.min(hi, amount - 1) : hi;
      const low = sum ? amount - end : start + shift,
        high = sum ? amount - start : end + shift;
      const cut =
        start > lo
          ? `가의 각이 적어도 ${deg(1)}이려면 나의 각은 ${degreeSum(amount, 1)}부터이다. `
          : end < hi
            ? `가에 ${deg(1)}를 남기려면 나의 각은 커도 ${degreeDiff(amount, 1)}이다. `
            : "";
      const expr = (v: number) =>
        sum
          ? degreeDiff(amount, v)
          : shift < 0
            ? degreeDiff(v, amount)
            : degreeSum(v, amount);
      const limits = same
        ? describe(zone)
        : `가장 작으면 ${expr(sum ? end : start)}, 가장 크면 ${expr(sum ? start : end)}`;
      const matches: Span[] = [];
      for (const [a, b] of first.zones) {
        const l = Math.max(a, low),
          h = Math.min(b, high);
        if (l > h) continue;
        matches.push([l, h]);
        for (const x of range(l, h))
          valid.push([x, sum ? amount - x : x - shift]);
      }
      const conclusion = matches.length
        ? `겹치는 크기는 ${matches.map(describe).join(", ")}이다.`
        : "겹치는 크기가 없다.";
      lines.push(
        `${why} 나의 파란 각이 ${describe(zone)}일 때를 살핀다. ${cut}가의 파란 각은 ${limits}이다. 가에서 허용된 크기(${first.zones.map(describe).join(", ")})와 비교하면 ${conclusion}`,
      );
    }
  valid.sort((a, b) => bySize(a[0], b[0]) || bySize(a[1], b[1]));
  check(valid.length >= 2 && valid.length <= 4);
  const answer = valid.map(angleGroup).join(", ");
  function confirm(label: string, red: number, blue: number) {
    const third = 180 - red - blue;
    const high = Math.max(red, blue, third);
    return `${label}의 남은 각은 ${degreeDiff(180 - red, blue)}이고 가장 큰 각은 ${deg(high)}`;
  }
  function secondBlue(a: number, b: number) {
    if (same) return `두 파란 각이 같으므로 나의 파란 각도 ${deg(a)}이다.`;
    const compute = sum
      ? degreeDiff(amount, a)
      : b > a
        ? degreeSum(a, amount)
        : degreeDiff(a, amount);
    const direction = sum
      ? "두 각의 합에서 이 각을 빼면"
      : b > a
        ? "가의 각에 차를 더하면"
        : "가의 각에서 차를 빼면";
    return `${direction} 나의 파란 각은 ${compute}이다.`;
  }
  return {
    parameters: { redA, redB, kindA, kindB, link, amount },
    branch: sum
      ? "파란 각의 합으로 반대쪽 끝부터 비교"
      : same
        ? "두 파란 각이 같음"
        : link === "차"
          ? "큰 쪽을 모두 바꾸어 비교"
          : link,
    content: `삼각형 가와 나에서 한 각은 빨간색, 다른 한 각은 파란색으로 칠했다. 빨간 각은 가에서 ${deg(redA)}, 나에서 ${deg(redB)}이다. ${relation}.\n\n가는 ${kindA}삼각형이고 나는 ${kindB}삼각형이다. 모든 각의 크기는 ${deg(1)} 단위이다. 두 파란 각의 크기를 가, 나 순서로 짝지어 가능한 경우를 모두 구하고, 그 이유를 설명하시오.`,
    answer,
    steps: [
      `삼각형의 세 각을 더하면 ${deg(180)}이므로 직각이나 둔각이 두 개 있으면 나머지 각이 들어갈 수 없다. 따라서 가장 큰 각이 ${deg(90)}보다 작으면 예각삼각형, 크면 둔각삼각형이고 같으면 어느 쪽에도 들지 않는다.`,
      `빨간 각 ${deg(redA)}와 ${deg(redB)}는 둘 다 예각이다. 파란 각과 칠하지 않은 각은 각각 적어도 ${deg(1)}이다. 직각삼각형은 없으므로 ${deg(90)}는 제외한다.`,
      first.reason,
      second.reason,
      `${link === "차" ? "차만 알면 가의 파란 각이 더 작은 경우와 더 큰 경우를 나누어야 한다. " : ""}나의 파란 각을 ${deg(1)}씩 늘리면 가의 파란 각은 ${deg(1)}씩 ${sum ? "줄어든다" : "늘어난다"}. 따라서 양쪽 끝을 가의 크기로 바꾸면 그 사이의 크기도 빠짐없이 알 수 있다.`,
      ...lines,
      ...valid.map(
        ([a, b]) =>
          `가의 파란 각이 ${deg(a)}인 경우이다. ${secondBlue(a, b)} 두 각의 짝 ${angleGroup([a, b])}에서 ${sum ? "합을" : "차를"} 확인하면 ${sum ? degreeSum(a, b) : degreeDiff(Math.max(a, b), Math.min(a, b))}이다. ${confirm("가", redA, a)}이며, ${confirm("나", redB, b)}이다. 따라서 가는 ${kindA}삼각형, 나는 ${kindB}삼각형이 된다.`,
      ),
      `남은 짝은 두 삼각형 모두 빨간 각과 파란 각의 합이 ${deg(180)}보다 작다. 한 변의 양 끝에서 두 각을 같은 쪽으로 그리면 두 선이 만나 확인한 크기의 삼각형을 만들 수 있다. 따라서 가능한 두 파란 각의 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `빨간 두 각이 예각임을 이용해 가에서 ${first.zones.map(describe).join(", ")}, 나에서 ${second.zones.map(describe).join(", ")}를 빠짐없이 구했다.`,
        `가에서 파란 각과 칠하지 않은 각을 합하면 ${deg(180 - redA)}임을 밝혔다.`,
        `각 삼각형에서 칠하지 않은 각이나 파란 각이 직각이 되는 ${deg(90 - redA)}, ${deg(90 - redB)}, ${deg(90)}를 기준으로 양쪽의 종류를 판별했다.`,
        `가에서 파란 각이 ${deg(90 - redA)}일 때 남은 각이 직각인데도 ${kindA}삼각형으로 분류했다.`,
      ),
      mark(
        `‘${relation}’를 두 삼각형에 함께 적용하고 가장 큰 각으로 ${answer}를 확인했다.`,
        `${angleGroup(valid[0])}에서 두 삼각형의 나머지 각을 구해 종류를 확인했다.`,
        `가의 파란 각을 ${first.zones.map(describe).join(", ")}에서 하나씩 골라 나의 파란 각을 구한 뒤 세 각을 모두 확인했다.`,
        `${angleGroup(valid.at(-1)!)}에서는 나머지 각이 두 조건과 맞는데도 끝의 크기를 빼 버렸다.`,
      ),
    ],
  };
}

export const blueAngles: ReasoningFamily = {
  id: "reasoning-g4-reach-blue-angles",
  grade: "초4",
  difficulty: "심화중",
  section: "2-2-4 삼각형을 각의 크기에 따라 분류하기",
  title: "빨간 각과 파란 각",
  insight:
    "두 삼각형의 가장 큰 각이 어디에 놓일 수 있는지 각각 따지고, 직각이 되는 경계를 제외한 뒤 두 색칠한 각의 조건을 함께 만족시킨다.",
  cases: drawings.map(draw),
  solve(content, figure) {
    const [redA, redB, what, size, same, howMuch, way, aKind, bKind] = read(
      content,
      /^삼각형 가와 나에서 한 각은 빨간색, 다른 한 각은 파란색으로 칠했다\. 빨간 각은 가에서 \$([1-9]\d?)\^\\circ\$, 나에서 \$([1-9]\d?)\^\\circ\$이다\. (?:두 파란 각의 (크기의 합은|크기 차는) \$([1-9]\d{0,2})\^\\circ\$이다|(두 파란 각의 크기는 같다)|가의 파란 각은 나의 파란 각보다 \$([1-9]\d{0,2})\^\\circ\$ (크다|작다))\.\n\n가는 (예각|둔각)삼각형이고 나는 (예각|둔각)삼각형이다\. 모든 각의 크기는 \$1\^\\circ\$ 단위이다\. 두 파란 각의 크기를 가, 나 순서로 짝지어 가능한 경우를 모두 구하고, 그 이유를 설명하시오\.$/,
      figure,
    );
    function fits(red: number, blue: number, kind: string) {
      const triangle = [red, blue, 180 - red - blue];
      return kind === "예각"
        ? triangle.every((v) => v < 90)
        : triangle.some((v) => v > 90);
    }
    const result: string[] = [];
    for (let a = 1; a + Number(redA) < 180; a++) {
      if (!fits(+redA, a, aKind)) continue;
      for (let b = 1; b + Number(redB) < 180; b++) {
        if (!fits(+redB, b, bKind)) continue;
        const accepts = same
          ? a === b
          : what === "크기의 합은"
            ? a + b === +size
            : what === "크기 차는"
              ? Math.abs(a - b) === +size
              : way === "크다"
                ? a === b + Number(howMuch)
                : b === a + Number(howMuch);
        if (accepts) result.push(angleGroup([a, b]));
      }
    }
    check(result.length);
    return result.join(", ");
  },
};
