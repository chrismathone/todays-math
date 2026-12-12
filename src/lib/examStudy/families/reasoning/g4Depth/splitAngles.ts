import type { ReasoningCase, ReasoningFamily } from "../types";
import {
  angle,
  degrees,
  nonempty,
  point,
  quadrilateralAngles,
  read,
} from "./shared";

type Split = readonly [
  b: number,
  c: number,
  d: number,
  ordered: boolean,
  relation: "gap" | "times" | "one",
  value: number,
  selection: "any" | "acute" | "obtuse",
];

const splits: readonly Split[] = [
  [49, 86, 118, true, "gap", 39, "any"],
  [75, 126, 46, true, "gap", 55, "acute"],
  [97, 103, 50, true, "gap", 40, "obtuse"],
  [74, 89, 129, true, "times", 3, "any"],
  [98, 152, 59, true, "times", 2, "acute"],
  [119, 124, 75, true, "times", 2, "obtuse"],
  [82, 101, 77, true, "one", 38, "any"],
  [54, 110, 51, true, "one", 39, "acute"],
  [64, 146, 53, true, "one", 26, "obtuse"],
  [41, 69, 135, false, "gap", 43, "any"],
  [54, 141, 78, false, "gap", 23, "acute"],
  [76, 128, 85, false, "gap", 53, "obtuse"],
  [63, 106, 136, false, "times", 4, "any"],
  [44, 126, 85, false, "times", 4, "acute"],
  [47, 141, 84, false, "times", 3, "obtuse"],
  [71, 106, 93, false, "one", 22, "any"],
  [71, 123, 73, false, "one", 19, "acute"],
  [52, 108, 134, false, "one", 28, "obtuse"],
];

const pair = (p: number, q: number) => `$(${p}^\\circ, ${q}^\\circ)$`;
const remaining = (x: number) => `$180^\\circ-${x}^\\circ=${180 - x}^\\circ$`;
const added = (x: number, y: number) =>
  `$${x}^\\circ+${y}^\\circ=${x + y}^\\circ$`;

function make([
  b,
  c,
  d,
  ordered,
  relation,
  value,
  selection,
]: Split): ReasoningCase {
  const a = 360 - b - c - d;
  const small =
    relation === "gap"
      ? (a - value) / 2
      : relation === "times"
        ? a / (value + 1)
        : value;
  const large = a - small;
  const info =
    relation === "gap"
      ? `두 각의 크기의 차는 ${degrees(value)}입니다.`
      : relation === "times"
        ? `두 각 중 큰 각의 크기는 작은 각의 크기의 ${value}배입니다.`
        : `두 각 중 한 각의 크기는 ${degrees(value)}입니다.`;
  const condition =
    selection === "any"
      ? ""
      : selection === "acute"
        ? `점 ${point("C")}에서 나뉜 두 각은 모두 예각입니다. `
        : `점 ${point("C")}에서 나뉜 두 각 중 하나는 둔각입니다. `;
  const divide =
    relation === "gap"
      ? `두 각을 합한 크기에서 큰 각과 작은 각의 차만큼 덜어 내면 작은 각 두 개가 남는다. $${a}^\\circ-${value}^\\circ=${2 * small}^\\circ$이고 $${2 * small}^\\circ\\div2=${small}^\\circ$이다. 큰 각은 ${added(small, value)}이다.`
      : relation === "times"
        ? `작은 각 하나와 그 ${value}배인 큰 각을 모으면 작은 각 $1+${value}=${value + 1}$개가 된다. 작은 각은 $${a}^\\circ\\div${value + 1}=${small}^\\circ$이고 큰 각은 $${small}^\\circ\\times${value}=${large}^\\circ$이다.`
        : `한쪽이 ${degrees(value)}이므로 다른 쪽은 $${a}^\\circ-${value}^\\circ=${large}^\\circ$이다. 어느 쪽이 ${degrees(value)}인지는 아직 정해지지 않았다.`;
  const checkSplit =
    relation === "gap"
      ? `$${large}^\\circ-${small}^\\circ=${value}^\\circ$이므로 차가 맞는다.`
      : relation === "times"
        ? `$${large}^\\circ\\div${value}=${small}^\\circ$이므로 큰 각은 작은 각의 ${value}배이다.`
        : `두 각 중 한 각의 크기도 ${degrees(value)}로 맞는다.`;
  const orders = ordered
    ? [[b, d]]
    : [
        [b, d],
        [d, b],
      ];
  const trials = orders.flatMap(([B, D]) =>
    [small, large].map((u) => {
      const v = a - u;
      const p = 180 - B - u,
        q = 180 - D - v;
      const start = `${angle("ABC")}, ${angle("CDA")}의 크기를 차례로 ${degrees(B)}, ${degrees(D)}로 놓고 ${angle("BAC")}, ${angle("CAD")}의 크기를 ${degrees(u)}, ${degrees(v)}로 놓는다.`;
      if (p <= 0 || q <= 0) {
        const sum = p <= 0 ? B + u : D + v;
        const reason = `삼각형 ${point(p <= 0 ? "ABC" : "ACD")}에서 두 각만으로 ${p <= 0 ? added(B, u) : added(D, v)}이다. ${sum === 180 ? `남은 각이 ${degrees(0)}가 되어` : "두 각의 합이 이미 $180^\\circ$보다 커서"} 삼각형을 만들 수 없다.`;
        return { p, q, valid: false, work: `${start} ${reason}` };
      }
      const biggest = Math.max(p, q);
      const valid =
        selection === "any" ||
        (selection === "acute" ? biggest < 90 : biggest > 90);
      const test =
        selection === "any"
          ? ""
          : ` ${biggest === 90 ? "한쪽이 직각이므로" : biggest > 90 ? "한쪽이 둔각이므로" : "두 각이 모두 예각이므로"} ${valid ? "조건에 맞는다" : "제외한다"}.`;
      return {
        p,
        q,
        valid,
        work: `${start} 삼각형 ${point("ABC")}에서는 ${added(B, u)}이므로 ${angle("BCA")}의 크기는 ${remaining(B + u)}이다. 삼각형 ${point("ACD")}에서는 ${added(D, v)}이므로 ${angle("ACD")}의 크기는 ${remaining(D + v)}이다. 두 각의 합은 ${added(p, q)}로 주어진 각과 같다.${test}`,
      };
    }),
  );
  const valid = trials.filter((t) => t.valid).sort((x, y) => x.p - y.p);
  if (!valid.length || !Number.isInteger(small) || small <= 0 || large <= small)
    throw new Error("각을 나눌 수 없습니다.");
  const answer = valid.map((t) => pair(t.p, t.q)).join(", ");
  const rejected = trials.find((t) => !t.valid);
  const risk = rejected
    ? Math.min(rejected.p, rejected.q) <= 0
      ? `두 각의 합이 ${degrees(180 - Math.min(rejected.p, rejected.q))}인 경우까지 삼각형으로 인정한다.`
      : `${pair(rejected.p, rejected.q)}도 합이 ${degrees(c)}이므로 ${selection === "acute" ? "두 각이 모두 예각" : "한쪽이 둔각"}이라고 본다.`
    : `${degrees(small)}인 쪽을 ${angle("BAC")}로만 정해 다른 순서를 빠뜨린다.`;
  return {
    parameters: { b, c, d, ordered, relation, value, selection },
    branch:
      selection === "any"
        ? "all-positions"
        : selection === "acute"
          ? "both-acute"
          : "one-obtuse",
    content: `네 각이 모두 ${degrees(180)}보다 작은 사각형 ${point("ABCD")}에서 점 ${point("A")}와 점 ${point("C")}를 이었습니다. ${angle("ABC")}와 ${angle("CDA")}의 크기는 ${ordered ? "차례로 " : ""}${degrees(b)}와 ${degrees(d)}입니다. ${ordered ? "" : "어느 것이 어느 각인지 모릅니다. "}${angle("BCD")}의 크기는 ${degrees(c)}입니다. 점 ${point("A")}에서 나뉜 ${info} ${condition}${angle("BCA")}와 ${angle("ACD")}의 크기를 이 순서로 짝지어 가능한 경우를 모두 쓰고 까닭을 설명하세요.`,
    answer,
    steps: [
      `점 ${point("A")}와 점 ${point("C")}를 이으면 삼각형 ${point("ABC")}와 삼각형 ${point("ACD")}가 된다. 두 삼각형의 각을 모으면 사각형의 네 각이 되므로 그 합은 ${added(180, 180)}이다.`,
      `알고 있는 세 각의 합은 $${b}^\\circ+${d}^\\circ+${c}^\\circ=${b + d + c}^\\circ$이다. 따라서 ${angle("DAB")}의 크기는 $360^\\circ-${b + d + c}^\\circ=${a}^\\circ$이다.`,
      divide,
      `${angle("BAC")}와 ${angle("CAD")} 중 어디에 ${degrees(small)}가 올지 두 가지를 살핀다. ${ordered ? `${angle("ABC")}의 크기는 ${degrees(b)}로 정해져 있다.` : `${angle("ABC")}의 크기도 ${degrees(b)}와 ${degrees(d)} 두 가지여서 모두 $2\\times2=4$가지를 살핀다.`}`,
      ...trials.map((t) => t.work),
      `남은 경우에 점 ${point("A")}에서 나뉜 두 각의 합은 ${added(small, large)}이다. ${checkSplit} 두 삼각형의 세 각의 합은 각각 ${degrees(180)}이다. 점 ${point("A")}와 점 ${point("C")}를 잇는 선의 양쪽에 한 삼각형씩 그리면 처음 사각형이 된다.`,
      `따라서 가능한 짝은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `두 삼각형의 각을 모아 사각형의 네 각이 됨을 설명하고 ${angle("DAB")}의 크기 ${degrees(a)}를 구한다.`,
        partial: `사각형의 네 각의 합이 ${degrees(360)}임을 이용해 세 각의 합 ${degrees(b + c + d)}을 구한다.`,
        alternative: `각 삼각형에서 ${degrees(b)}와 ${degrees(d)}를 각각 덜어 낸 뒤 남은 각을 모두 모아 ${degrees(c)}를 빼서 ${degrees(a)}를 찾는다.`,
        error: `삼각형 두 개로 나뉘었다는 이유로 ${degrees(c)}를 두 번 뺀다.`,
      },
      {
        full: `${degrees(small)}와 ${degrees(large)}로 나뉘는 이유와 이 두 각의 자리를 바꾸어야 하는 이유를 설명한다.`,
        partial: `${added(small, large)}인 한 가지 배치만 찾는다.`,
        alternative: `${angle("BAC")}의 크기를 ${degrees(1)}씩 늘릴 때마다 ${angle("CAD")}의 크기를 그만큼 줄여 합은 ${degrees(a)}로 유지하고 두 각의 관계를 확인한다.`,
        error: `선을 이으면 언제나 ${angle("DAB")}가 똑같이 반으로 나뉜다고 본다.`,
      },
      {
        full: `${trials.length}가지에서 삼각형의 남은 각을 각각 구하고 각의 크기 조건을 살펴 ${answer}을 남긴다.`,
        partial: `${pair(valid[0].p, valid[0].q)}에서 두 각의 합이 ${degrees(c)}임을 확인하지만 다른 배치를 따지지 않는다.`,
        alternative: `${angle("BCA")}를 한쪽 삼각형에서 먼저 구하고 ${degrees(c)}에서 빼서 ${angle("ACD")}를 구한 뒤 다른 삼각형의 세 각의 합으로 확인한다.`,
        error: risk,
      },
    ],
  };
}

export const splitAngles: ReasoningFamily = {
  id: "reasoning-g4-split-angles",
  grade: "초4",
  section: quadrilateralAngles,
  title: "사각형을 나누는 선의 양쪽 각",
  difficulty: "심화상",
  insight:
    "네 각의 합으로 한 꼭짓점의 두 조각을 알아내도 어느 삼각형에 속하는지는 정해지지 않는다. 두 삼각형을 모두 만들 수 있는 배치와 각의 종류를 확인한다.",
  cases: splits.map(make),
  solve(content, figure) {
    const [inOrder, b, d, unknown, c, diff, multiple, one, kind] = read(
      content,
      figure,
      /^네 각이 모두 \$180\^\\circ\$보다 작은 사각형 \$\\mathrm\{ABCD\}\$에서 점 \$\\mathrm\{A\}\$와 점 \$\\mathrm\{C\}\$를 이었습니다\. \$\\angle\\mathrm\{ABC\}\$와 \$\\angle\\mathrm\{CDA\}\$의 크기는 (차례로 )?\$([1-9]\d{0,2})\^\\circ\$와 \$([1-9]\d{0,2})\^\\circ\$입니다\. (어느 것이 어느 각인지 모릅니다\. )?\$\\angle\\mathrm\{BCD\}\$의 크기는 \$([1-9]\d{0,2})\^\\circ\$입니다\. 점 \$\\mathrm\{A\}\$에서 나뉜 두 각(?:의 크기의 차는 \$([1-9]\d{0,2})\^\\circ\$| 중 큰 각의 크기는 작은 각의 크기의 \$([2-9])\$배| 중 한 각의 크기는 \$([1-9]\d{0,2})\^\\circ\$)입니다\. (?:점 \$\\mathrm\{C\}\$에서 나뉜 두 각(은 모두 예각| 중 하나는 둔각)입니다\. )?\$\\angle\\mathrm\{BCA\}\$와 \$\\angle\\mathrm\{ACD\}\$의 크기를 이 순서로 짝지어 가능한 경우를 모두 쓰고 까닭을 설명하세요\.$/,
    );
    if (
      Boolean(inOrder) === Boolean(unknown) ||
      [b, c, d].some((x) => Number(x) >= 180)
    )
      throw new Error("사각형의 각과 순서를 확인하세요.");
    // Work backwards from C. For whole-degree input a split at A by a
    // difference can give halves, and a k-fold split can give (k+1)ths.
    // Test the full grid before rejecting out-of-domain fractional answers.
    const scale = diff ? 2 : multiple ? 1 + Number(multiple) : 1;
    const result = new Set<number>();
    for (let p = 1; p < Number(c) * scale; p++) {
      const q = Number(c) * scale - p;
      if (kind?.includes("예각") && Math.max(p, q) >= 90 * scale) continue;
      if (kind?.includes("둔각") && Math.max(p, q) <= 90 * scale) continue;
      for (const B of unknown ? [Number(b), Number(d)] : [Number(b)]) {
        const D = Number(b) + Number(d) - B;
        const first = (180 - B) * scale - p;
        const second = (180 - D) * scale - q;
        if (first <= 0 || second <= 0 || first + second >= 180 * scale)
          continue;
        if (diff && Math.abs(first - second) !== Number(diff) * scale) continue;
        if (
          multiple &&
          Math.min(first, second) * Number(multiple) !== Math.max(first, second)
        )
          continue;
        if (one && ![first, second].includes(Number(one) * scale)) continue;
        if (p % scale) throw new Error("한 도 단위로 표시할 수 없는 각입니다.");
        result.add(p / scale);
      }
    }
    return nonempty([...result])
      .map((p) => pair(p, Number(c) - p))
      .join(", ");
  },
};
