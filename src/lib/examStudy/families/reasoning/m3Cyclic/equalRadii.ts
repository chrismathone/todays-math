import type { ReasoningCase } from "../types";
import {
  angle,
  arc,
  cyclic,
  deg,
  line,
  mark,
  point,
  questions,
  roman,
  segment,
} from "./shared";

const [A, B, C, D] = [..."ABCD"].map(point);
const [bac, bca, abc, adc, cad, acd, bcd, bad] = [
  "BAC",
  "BCA",
  "ABC",
  "ADC",
  "CAD",
  "ACD",
  "BCD",
  "BAD",
].map(angle);
const [ab, cd, ac] = ["AB", "CD", "AC"].map(segment);
const first = roman("ABC"),
  second = roman("ACD");
const printedAngle = (key: string) =>
  key.startsWith("arc")
    ? `호 $${arc(key.slice(3))}$에 대한 중심각은 $${deg("#")}$`
    : `$${angle(key)}=${deg("#")}$`;
const prompt = questions(
  ["BAC", "ABC", "arcBAC", "arcABC"],
  ["BCA", "arcACB"],
  ["BCD", "ACD"],
  (left, right, goal) =>
    `볼록사각형 $${roman("ABCD")}$에서 삼각형 $${first}$와 $${second}$의 외접원은 반지름의 길이가 같다. $${ab}=${cd}$이고 ${printedAngle(left)}, ${printedAngle(right)}이다. $${angle(goal)}$의 크기로 가능한 값을 모두 구하고, 각 경우에 이 사각형이 원에 내접하는지 그 이유와 함께 설명하시오.`,
);
const givens = [
  [46, 57],
  [51, 72],
  [75, 63],
  [61, 38],
  [36, 83],
  [68, 68],
  [57, 44],
  [45, 79],
  [68, 56],
  [32, 65],
  [35, 99],
  [64, 68],
  [52, 61],
  [15, 115],
  [25, 112],
  [44, 52],
] as const;
function list(entries: { corner: number; same: boolean }[]) {
  if (!entries.length) throw new Error("볼록사각형을 만들 수 없습니다.");
  return entries
    .sort((u, v) => u.corner - v.corner)
    .map(
      ({ corner, same }) =>
        `$${deg(corner)}$(${same ? "내접" : "내접하지 않음"})`,
    )
    .join(", ");
}

function make([a, c]: readonly [number, number], i: number): ReasoningCase {
  const { a: left, b: right, goal, print } = prompt.at(i);
  const b = 180 - a - c,
    opposite = 180 - b,
    flip = 180 - c;
  if (b <= 0 || b >= 90 || c === 90)
    throw new Error("서로 다른 두 호가 필요합니다.");
  const fromB = left.endsWith("ABC");
  const value = fromB ? b : a;
  const u = left.startsWith("arc") ? 360 - 2 * value : value;
  const v = right === "BCA" ? c : 360 - 2 * c;
  const missing = fromB ? a : b;
  const observations = [
    left.startsWith("arc")
      ? `$${fromB ? abc : bac}=(360-${u})^{\\circ}\\div 2=${deg(value)}$`
      : "",
    right !== "BCA" ? `$${bca}=(360-${v})^{\\circ}\\div 2=${deg(c)}$` : "",
  ].filter(Boolean);
  const common = b > c;
  const other = c > b && a + flip < 180 && 2 * c - b < 180;
  const entries = [{ corner: a + c, same: false }];
  if (common) entries.push({ corner: b, same: true });
  if (other) entries.push({ corner: 2 * c - b, same: false });
  const answer = list(
    entries.map(({ corner, same }) => ({
      corner: goal === "BCD" ? corner : corner - c,
      same,
    })),
  );
  const examine = (x: number, y: number) => {
    const z = 180 - x - y,
      atA = a + y,
      atC = c + z;
    const start = `$x=${x}$, $y=${y}$이면 $z=180-${x}-${y}=${z}$이다.`;
    if (z <= 0) return `${start} $z>0$에 어긋난다.`;
    const cornerA = `$${bad}=(${a}+${y})^{\\circ}=${deg(atA)}$`;
    if (atA >= 180)
      return `${start} ${A}에서 합친 각이 $(${a}+${y})^{\\circ}=${deg(atA)}$로 $${deg(180)}$ 이상이어서 볼록하지 않다.`;
    const cornerC = `$${bcd}=(${c}+${z})^{\\circ}=${deg(atC)}$`;
    if (atC >= 180)
      return `${start} ${C}에서 합친 각이 $(${c}+${z})^{\\circ}=${deg(atC)}$로 $${deg(180)}$ 이상이어서 볼록하지 않다.`;
    return `${start} ${cornerA}이고 ${cornerC}이다. 두 각 모두 범위에 든다.`;
  };
  const minor = Math.min(c, flip);
  return {
    parameters: { [left]: u, [right]: v },
    branch: common
      ? "같은 원도 성립"
      : other
        ? "다른 원에서 두 위치"
        : "다른 원에서 한 위치",
    content: print(u, v),
    answer,
    steps: [
      `삼각형의 외접원은 하나이다. 따라서 반지름뿐 아니라 두 외심까지 같아야 네 점이 한 원 위에 있다.`,
      `길이가 같은 두 현에 반지름을 이으면 세 변이 각각 같아 합동이므로 작은 중심각이 같다. 원주각은 어느 호를 보느냐에 따라 같거나 합이 $${deg(180)}$이다.`,
      ...(observations.length
        ? [`주어진 호의 나머지를 보는 원주각은 ${observations.join(", ")}이다.`]
        : []),
      `$${fromB ? bac : abc}=(180-${value}-${c})^{\\circ}=${deg(missing)}$이다. 공통인 현 $${ac}$를 보는 $${adc}=x^{\\circ}$는 $x=${b}$ 또는 $x=180-${b}=${opposite}$를 만족한다.`,
      `$${ab}=${cd}$이므로 $${bca}$와 $${cad}=y^{\\circ}$에도 같은 성질이 적용된다. 따라서 $y=${c}$ 또는 $y=180-${c}=${flip}$이다. $${acd}=z^{\\circ}$로 놓으면 $z=180-x-y$이다.`,
      `볼록하려면 $z>0$이고 ${A}, ${C}에서 합친 각이 각각 $${deg(180)}$보다 작아야 한다.`,
      examine(b, c),
      examine(b, flip),
      examine(opposite, c),
      examine(opposite, flip),
      `남은 쌍은 $y,z>0$이고 $y+z<180$이다. $${ac}$를 밑변으로 ${B}의 반대쪽에 두 밑각 $y^{\\circ}$, $z^{\\circ}$를 그리면 ${D}가 정해진다. ${A}, ${C}의 두 내각도 앞에서 확인했으므로 볼록하다.`,
      `두 원에서 현 $${ac}$의 작은 중심각은 $${deg(b)}\\times 2=${deg(2 * b)}$이다. 이등변삼각형의 공통 밑변이 $${ac}$이고 밑각도 각각 $(180-${2 * b})^{\\circ}\\div 2=${deg(90 - b)}$로 같아 합동이다. 따라서 두 반지름은 같다.`,
      `현 $${ab}$와 $${cd}$의 작은 중심각은 $${deg(minor)}\\times 2=${deg(2 * minor)}$이다. 두 변과 끼인각이 각각 같아 두 현도 같다.`,
      `$x=${b}$이면 대각의 합이 $${deg(2 * b)}$여서 내접하지 않는다. ${common ? `$x=${opposite}$이면 ${B}는 큰 호, ${D}는 작은 호에 있어 두 외심은 모두 ${B} 쪽이다. 앞의 합동으로 외심이 일치하여 내접한다.` : `$x=${opposite}$인 경우는 모두 제외되었다.`} 결론은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `공통 현에서 $x$의 후보 $${b}$, $${opposite}$를 찾고 두 원의 일치 여부를 구별한다.`,
        `$${abc}=${deg(b)}$에서 작은 중심각을 구한다.`,
        `직선 $${line("AC")}$에 대해 두 외심이 일치하거나 서로 대칭임을 이용한다.`,
        `반지름이 같다는 이유로 외접원도 같다고 단정한다.`,
      ),
      mark(
        `같은 길이의 현에서 $y$의 후보 $${c}$, $${flip}$를 얻는다.`,
        `$${cad}$와 $${bca}$가 각각 보는 현을 찾는다.`,
        `두 원을 포개고 같은 길이의 호를 양방향으로 옮긴다.`,
        `원주각 $${deg(c)}$와 보각인 경우를 빠뜨린다.`,
      ),
      mark(
        `네 쌍에서 $z$의 부호와 두 꼭짓점의 내각을 검사해 ${entries.length === 2 ? "두 쌍을" : "한 쌍을"} 남긴다.`,
        `$x=${b}$, $y=${c}$인 쌍의 세 번째 각을 구한다.`,
        `$0<z<${180 - c}$, $0<y<${180 - a}$인 범위로 먼저 제한한다.`,
        `$${deg(180)}$인 각도 볼록사각형의 내각으로 허용한다.`,
      ),
      mark(
        `공통 밑변과 두 밑각 $${deg(90 - b)}$로 두 반지름이 같음을 역으로 확인한다.`,
        `남은 각을 이용해 ${B}의 반대편에 ${D}를 놓는다.`,
        `주어진 외접원과 그 대칭인 원에 현 $${cd}$를 옮겨 실현한다.`,
        `같은 중심각이면 반지름을 몰라도 현의 길이가 같다고 한다.`,
      ),
      mark(
        `$x=${b}$에서 대각의 합 $${deg(2 * b)}$를 검토하여 남은 배치의 내접 여부를 가른다.`,
        `내접하려면 $x=${opposite}$이어야 함을 밝힌다.`,
        `같은 원에 놓일 때 ${B}와 ${D}가 보는 두 호의 합을 한 바퀴와 비교한다.`,
        `$${ab}=${cd}$인 모든 사각형이 내접한다고 한다.`,
      ),
    ],
  };
}

export const equalRadii = cyclic({
  id: "reasoning-m3-equal-radii",
  title: "두 외접원과 사각형의 네 번째 꼭짓점",
  geometryPoints: "ABCD",
  difficulty: "심화상",
  insight:
    "외접원의 크기와 위치를 구별하고 서로 다른 두 현에서 생기는 각의 조합을 볼록성까지 따져 실제 배치로 되돌려야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const {
      a: left,
      b: right,
      goal,
      values: [u, v],
    } = prompt.read(content, figure);
    const c = right === "BCA" ? v : 180 - v / 2;
    const seen = left.startsWith("arc") ? 180 - u / 2 : u;
    const a = left.endsWith("ABC") ? 180 - c - seen : seen;
    if (a <= 0 || c <= 0 || a + c >= 180)
      throw new Error("삼각형의 각이 올바르지 않습니다.");
    const b = 180 - a - c;
    const positions: { corner: number; same: boolean }[] = [];
    // Count in half-arc degrees along AC on D's side. The original circle
    // and its reflection supply different arc lengths unless AC is a diameter.
    for (const total of new Set([b, 180 - b])) {
      for (let ad = 0.5; ad < total; ad += 0.5) {
        const dc = total - ad;
        if (Math.min(dc, 180 - dc) !== Math.min(c, 180 - c)) continue;
        if (a + dc >= 180 || c + ad >= 180) continue;
        positions.push({
          corner: goal === "BCD" ? c + ad : ad,
          same: total === b,
        });
      }
    }
    return list(positions);
  },
});
