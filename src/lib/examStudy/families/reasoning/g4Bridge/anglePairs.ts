import {
  angle,
  degrees as deg,
  point,
  length,
  quadrilateralAngles,
  only,
} from "../g4Depth/shared";
import { check, mark, read } from "../g4Medium/common";
import type { ReasoningCase, ReasoningFamily } from "../types";

const A = angle("DAB"),
  B = angle("ABC"),
  C = angle("BCD"),
  D = angle("CDA");
const clues = {
  bAcute: `${B}는 예각이다`,
  cAcute: `${C}는 예각이다`,
  bObtuse: `${B}는 둔각이다`,
  cObtuse: `${C}는 둔각이다`,
  rising: `${B}의 크기는 ${C}보다 작다`,
  falling: `${B}의 크기는 ${C}보다 크다`,
  right: "네 각 중에 직각이 있다",
  acute: "네 각 중 세 각이 예각이다",
  obtuse: "네 각 중 세 각이 둔각이다",
} as const;
type Clue = keyof typeof clues;
type Notes = readonly [
  ab: number,
  bc: number,
  relation: "차" | "배",
  value: number,
  clue: Clue,
];

const notes: readonly Notes[] = [
  [165, 190, "차", 50, "bAcute"],
  [175, 190, "차", 50, "cAcute"],
  [185, 205, "차", 65, "rising"],
  [160, 155, "차", 65, "right"],
  [170, 235, "차", 45, "acute"],
  [195, 140, "차", 30, "obtuse"],
  [175, 210, "배", 2, "bObtuse"],
  [185, 160, "배", 3, "cObtuse"],
  [190, 200, "배", 3, "falling"],
  [160, 195, "배", 2, "right"],
  [165, 240, "배", 2, "acute"],
  [155, 195, "배", 2, "obtuse"],
];

function decide(clue: Clue, values: number[]) {
  const [, b, c] = values;
  if (clue === "rising" || clue === "falling") {
    return {
      yes: clue === "rising" ? b < c : b > c,
      why: `${B}와 ${C}의 크기를 비교하면 $${b}^\\circ${b < c ? "<" : b > c ? ">" : "="}${c}^\\circ$이다.`,
    };
  }
  if (
    clue === "bAcute" ||
    clue === "bObtuse" ||
    clue === "cAcute" ||
    clue === "cObtuse"
  ) {
    const isB = clue.startsWith("b"),
      v = isB ? b : c;
    return {
      yes: clue.endsWith("Acute") ? v < 90 : v > 90,
      why: `${isB ? B : C}는 ${deg(v)}로 ${v < 90 ? "예각" : v === 90 ? "직각" : "둔각"}이다.`,
    };
  }
  const kind = clue === "right" ? "직각" : clue === "acute" ? "예각" : "둔각";
  const list = values.filter((x) =>
    clue === "right" ? x === 90 : clue === "acute" ? x < 90 : x > 90,
  );
  return {
    yes: clue === "right" ? list.length > 0 : list.length === 3,
    why: `네 각을 ${deg(90)}와 비교하면 ${kind}은 ${list.length ? `${list.map(deg).join(", ")}로 모두 $${list.length}$개이다.` : "하나도 없다."}`,
  };
}

function anglePairs([ab, bc, relation, value, clue]: Notes): ReasoningCase {
  const ad = 360 - bc;
  const gap = relation === "차";
  const small = gap ? (ad - value) / 2 : ad / (value + 1),
    big = ad - small;
  check(Number.isInteger(small) && 0 < small && small < big);
  const options = [small, big].map((a) => {
    const b = ab - a,
      c = bc - b,
      d = ad - a;
    const row = [a, b, c, d];
    check(row.every((x) => x > 0 && x < 180));
    const { yes, why } = decide(clue, row);
    return {
      a,
      b,
      c,
      d,
      yes,
      row,
      explanation: `${A}가 ${deg(a)}이고 ${D}가 ${deg(d)}이면 ${B}는 $${ab}^\\circ-${a}^\\circ=${b}^\\circ$, ${C}는 $${bc}^\\circ-${b}^\\circ=${c}^\\circ$이다. ${why} 따라서 이 경우는 ${yes ? "조건에 맞는다" : "제외한다"}.`,
    };
  });
  const { a, b, c, d, row } = only(options.filter((o) => o.yes));
  const other = options.find((o) => !o.yes)!;
  // A concrete construction on a common diagonal, not just an angle sum.
  const low = Math.max(0, 180 - b - c),
    high = Math.min(180 - b, a);
  const u = 5 * Math.round((low + high) / 2 / 5);
  const v = 180 - b - u;
  check(u > 0 && u < a && v > 0 && v < c);
  const answer = row.map(deg).join(", ");
  const link = gap
    ? `${A}와 ${D}의 크기의 차는 ${deg(value)}이다`
    : `${A}와 ${D} 중 큰 각의 크기는 작은 각의 크기의 $${value}$배이다`;
  return {
    parameters: { ab, bc, relation, value, clue: clues[clue] },
    branch: gap ? "차만큼 덜고 두 몫으로 나누기" : "작은 각 몇 개로 바꾸기",
    content: `사각형 ${point("ABCD")}에서 ${A}와 ${B}의 크기의 합은 ${deg(ab)}이고, ${B}와 ${C}의 크기의 합은 ${deg(bc)}이다. ${link}.\n\n${clues[clue]}. ${A}, ${B}, ${C}, ${D}의 크기를 차례로 구하고, 한 가지로 정해지는 이유를 설명하시오.`,
    answer,
    steps: [
      `${A}와 ${D}의 크기를 비교한 기록이 있으므로 두 각의 합도 구하면 두 각을 나누어 정할 수 있다. 처음 두 합을 바로 더하면 ${B}가 두 번 들어가고 ${D}는 빠진다.`,
      `사각형을 선분 ${length("AC")}로 나누면 두 삼각형이 된다. 두 삼각형의 각을 모으면 사각형의 네 각이 되므로 그 합은 $180^\\circ+180^\\circ=360^\\circ$이다. 여기서 ${B}와 ${C}의 합을 빼면 ${A}와 ${D}의 합은 $360^\\circ-${bc}^\\circ=${ad}^\\circ$이다.`,
      gap
        ? `큰 각에서 차만큼 덜면 두 각의 크기가 같아진다. 따라서 작은 각 두 개의 합은 $${ad}^\\circ-${value}^\\circ=${ad - value}^\\circ$이다. 작은 각은 $${ad - value}^\\circ\\div2=${small}^\\circ$이고 큰 각은 $${small}^\\circ+${value}^\\circ=${big}^\\circ$이다.`
        : `큰 각을 작은 각 $${value}$개로 바꾸어 생각하면 두 각을 합쳐 작은 각 $${value}+1=${value + 1}$개가 된다. 작은 각은 $${ad}^\\circ\\div${value + 1}=${small}^\\circ$이고 큰 각은 $${small}^\\circ\\times${value}=${big}^\\circ$이다.`,
      `더 큰 쪽이 어느 각인지는 정해지지 않았다. ${A}에 두 크기를 하나씩 놓으면 ${D}는 남은 크기로 정해지고 앞의 두 합에서 ${B}와 ${C}도 차례로 정해진다.`,
      ...options.map((o) => o.explanation),
      `남은 경우는 $${a}^\\circ+${b}^\\circ=${ab}^\\circ$이고 $${b}^\\circ+${c}^\\circ=${bc}^\\circ$이다. ${gap ? `$${big}^\\circ-${small}^\\circ=${value}^\\circ$` : `$${big}^\\circ\\div${small}^\\circ=${value}$`}이므로 두 각을 비교한 기록과도 맞는다.`,
      `${B}가 들어 있는 삼각형에서 나머지 두 각의 합은 $180^\\circ-${b}^\\circ=${u + v}^\\circ$이다. ${A}와 ${C}에서 각각 한 부분만 써야 하므로 이 합을 ${deg(a)}와 ${deg(c)}보다 각각 작은 두 각으로 나누면 된다.`,
      `실제로 선분 ${length("AC")}의 한쪽에서 점 ${point("A")}와 점 ${point("C")}의 각을 ${deg(u)}와 ${deg(v)}로 그리면 ${B}는 $180^\\circ-${u}^\\circ-${v}^\\circ=${b}^\\circ$이다. 반대쪽 두 각은 $${a}^\\circ-${u}^\\circ=${a - u}^\\circ$, $${c}^\\circ-${v}^\\circ=${c - v}^\\circ$로 그릴 수 있어 ${D}도 $180^\\circ-${a - u}^\\circ-${c - v}^\\circ=${d}^\\circ$가 된다.`,
      `따라서 네 각의 크기는 차례로 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 합 중 ${B}와 ${C}의 합 ${deg(bc)}를 골라 네 각의 합에서 빼 ${A}와 ${D}의 합 ${deg(ad)}를 구한다.`,
        `네 각이 두 삼각형의 각으로 나뉘어 합이 ${deg(360)}임을 보이지만 ${deg(ab)}와 ${deg(bc)} 중 어떤 합을 뺄지 결정하지 못한다.`,
        `두 삼각형에서 ${B}와 ${C}에 해당하는 각을 표시하고 남은 부분을 모아 ${deg(ad)}를 찾는다.`,
        `${B}가 겹치는데도 ${deg(ab)}와 ${deg(bc)}를 더해 네 각의 합으로 쓴다.`,
      ),
      mark(
        `두 각의 ${gap ? "차" : "크기가 몇 배인지"}를 이용해 ${deg(small)}와 ${deg(big)}를 구하고 두 자리를 모두 살핀다.`,
        `${deg(small)}와 ${deg(big)}를 구했지만 어느 쪽이 ${A}인지 미리 정해 버린다.`,
        gap
          ? `두 각의 합에 차 ${deg(value)}를 더한 뒤 반으로 나누어 큰 각을 먼저 구한다.`
          : `${deg(ad)}의 각을 똑같은 크기 $${value + 1}$개로 나누어 작은 각과 큰 각에 나누어 붙인다.`,
        gap
          ? `차를 빼지 않고 ${deg(ad)}를 곧바로 반으로 나눈다.`
          : `작은 각 하나를 빼놓고 합을 $${value}$로만 나눈다.`,
      ),
      mark(
        `두 경우의 네 각을 모두 구하고 ${other.row.map(deg).join(", ")}인 경우가 ‘${clues[clue]}’라는 단서에 어긋남을 밝힌다.`,
        `${A}가 ${deg(a)}일 때 ${B}와 ${C}를 바르게 구했지만 다른 경우를 제외하지 않는다.`,
        `${C}와 ${D}의 합이 ${deg(360 - ab)}임을 이용해 ${D}부터 두 경우를 거꾸로 확인한다.`,
        `두 합이 맞다는 이유만으로 ${other.row.map(deg).join(", ")}까지 답에 넣는다.`,
      ),
    ],
  };
}

export const anglePairsFamily: ReasoningFamily = {
  id: "reasoning-g4-bridge-angle-pairs",
  grade: "초4",
  geometryPoints: "ABCD",
  section: quadrilateralAngles,
  title: "겹치는 두 합으로 네 각의 자리 찾기",
  difficulty: "심화중",
  insight:
    "두 합에서 겹치는 각을 구별하고 네 각의 합에서 따로 묶을 두 각을 찾는다. 두 크기를 바꾸어 놓았을 때 나머지 각의 종류나 순서가 어떻게 달라지는지 확인한다.",
  cases: notes.map(anglePairs),
  solve(content, figure) {
    const [ab, bc, diff, mult, kind] = read(
      content,
      /^사각형 \$\\mathrm\{ABCD\}\$에서 \$\\angle\\mathrm\{DAB\}\$와 \$\\angle\\mathrm\{ABC\}\$의 크기의 합은 \$([1-9]\d{1,2})\^\\circ\$이고, \$\\angle\\mathrm\{ABC\}\$와 \$\\angle\\mathrm\{BCD\}\$의 크기의 합은 \$([1-9]\d{1,2})\^\\circ\$이다\. \$\\angle\\mathrm\{DAB\}\$와 \$\\angle\\mathrm\{CDA\}\$(?:의 크기의 차는 \$([1-9]\d{0,2})\^\\circ\$이다| 중 큰 각의 크기는 작은 각의 크기의 \$([2-9])\$배이다)\.\n\n(\$\\angle\\mathrm\{(?:ABC|BCD)\}\$는 (?:예각|둔각)이다|\$\\angle\\mathrm\{ABC\}\$의 크기는 \$\\angle\\mathrm\{BCD\}\$보다 (?:작다|크다)|네 각 중에 직각이 있다|네 각 중 세 각이 (?:예각|둔각)이다)\. \$\\angle\\mathrm\{DAB\}\$, \$\\angle\\mathrm\{ABC\}\$, \$\\angle\\mathrm\{BCD\}\$, \$\\angle\\mathrm\{CDA\}\$의 크기를 차례로 구하고, 한 가지로 정해지는 이유를 설명하시오\.$/,
      figure,
    );
    const scale = diff ? 2 : Number(mult) + 1;
    // B fixes the remaining three angles. A+D is integral; their
    // difference or multiple ensures the scaled angles are integers.
    const results: string[] = [];
    for (let y = 1; y < 180 * scale; y++) {
      const x = +ab * scale - y,
        z = +bc * scale - y,
        w = 360 * scale - x - y - z;
      const all = [x, y, z, w];
      if (all.some((v) => v <= 0 || v >= 180 * scale)) continue;
      if (
        diff
          ? Math.abs(x - w) !== Number(diff) * scale
          : Math.max(x, w) !== Number(mult) * Math.min(x, w)
      )
        continue;
      const right = 90 * scale;
      const holds = kind.includes("직각")
        ? all.includes(right)
        : kind.includes("세 각")
          ? all.filter((u) => (kind.includes("예각") ? u < right : u > right))
              .length === 3
          : kind.includes("보다")
            ? kind.includes("작다")
              ? y < z
              : y > z
            : kind.includes("예각")
              ? (kind.includes("ABC") ? y : z) < right
              : (kind.includes("ABC") ? y : z) > right;
      if (!holds) continue;
      check(all.every((v) => v % scale === 0));
      results.push(all.map((v) => `$${v / scale}^\\circ$`).join(", "));
    }
    return only(results);
  },
};
