import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "확률의 계산";
const tex = String.raw;

const spinnerCases = [
  [1, 2, 3],
  [1, 2, 4],
  [1, 2, 5],
  [1, 2, 6],
  [1, 3, 4],
  [1, 3, 5],
  [1, 3, 6],
  [1, 4, 5],
  [1, 4, 6],
  [1, 5, 6],
  [2, 3, 4],
  [2, 3, 5],
  [2, 3, 6],
  [2, 4, 5],
  [2, 4, 6],
  [3, 4, 5],
];
const checkpointOffsets = [
  { firstX: 1, firstY: 1, lastX: 1, lastY: 1 },
  { firstX: 1, firstY: 1, lastX: 2, lastY: 1 },
  { firstX: 1, firstY: 2, lastX: 1, lastY: 1 },
  { firstX: 2, firstY: 1, lastX: 1, lastY: 2 },
];

function routeCounts(width: number, height: number) {
  const rows: number[][] = [];
  for (let y = 0; y <= height; y++) {
    const row: number[] = [];
    for (let x = 0; x <= width; x++) {
      row.push(x === 0 || y === 0 ? 1 : row[x - 1]! + rows[y - 1]![x]!);
    }
    rows.push(row);
  }
  return rows;
}

function routeTable(counts: number[][]) {
  const columns = counts[0]!.map((_, x) => x);
  const headings = tex`s\backslash r&${columns.join("&")}`;
  const rows = counts.map((cells, y) => [y, ...cells].join("&"));
  return tex`\begin{array}{c|${"r".repeat(columns.length)}}${headings}\\\hline${rows.join(tex`\\`)}\end{array}`;
}

export const M2_ADVANCED_PROBABILITY_MCQ = [
  nativeNumericChoice({
    key: "four-spin-ring-adjacent-color-complement",
    title: "원형 배지에서 이웃한 같은 색이 한 쌍 이상 생길 확률",
    grade: "중2",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "서로 겹치는 이웃 쌍을 직접 더하지 않고 여사건을 취한 뒤, 마주 보는 두 자리의 색이 같은지에 따라 이웃 자리가 가질 수 있는 색을 센다.",
    make(rng) {
      const [red, blue, green] = pick(rng, spinnerCases) as [
        number,
        number,
        number,
      ];
      const slots = red + blue + green;
      const total = slots ** 4;
      const sameOpposite =
        red ** 2 * (blue + green) ** 2 +
        blue ** 2 * (red + green) ** 2 +
        green ** 2 * (red + blue) ** 2;
      const differentOpposite =
        2 *
        (red * blue * green ** 2 +
          red * green * blue ** 2 +
          blue * green * red ** 2);
      const none = sameOpposite + differentOpposite;
      const answer = total - none;
      return {
        parameters: { red, blue, green },
        stem: tex`돌림판에는 크기가 같은 칸이 여러 개 있다. 빨간 칸은 $${red}$개, 파란 칸은 $${blue}$개, 초록 칸은 $${green}$개이며 다른 칸은 없다. 돌림판을 돌릴 때 각 칸이 나올 가능성은 같고, 앞선 회전 결과는 다음 회전에 영향을 주지 않는다. 네 번 돌린 색을 순서대로 원형 배지의 첫째부터 넷째 자리까지 적는다. 이웃한 자리는 첫째와 둘째, 둘째와 셋째, 셋째와 넷째, 넷째와 첫째이다. 색이 같은 이웃한 자리가 한 쌍 이상 생길 확률이 $\dfrac{k}{${total}}$일 때, $k$를 구하시오.`,
        answer,
        distractors: [
          none,
          total - sameOpposite,
          total - differentOpposite,
          (red ** 2 + blue ** 2 + green ** 2) * slots ** 2,
        ],
        solution: tex`색이 같아도 돌림판의 서로 다른 칸은 구별한다. 매번 $${slots}$개 칸 중 하나가 같은 가능성으로 나오므로, 네 번에 나온 칸을 순서대로 적은 $${slots}^4=${total}$가지는 모두 같은 가능성으로 나온다. 색이 같은 이웃 쌍이 있는 경우를 직접 더하면 이웃 쌍이 여러 개인 결과가 중복될 수 있다. 따라서 이웃한 네 쌍에서 각각 두 자리의 색이 다른 경우를 세어 전체에서 빼자.

첫째와 셋째 자리의 색이 같은 경우, 둘째와 넷째 자리는 그 색만 피하면 되고 서로 이웃하지는 않는다. 첫째와 셋째가 모두 빨갛다면 두 자리에는 각각 $${red}$개 칸을 쓸 수 있고 나머지 두 자리에는 각각 $${blue}+${green}$개 칸을 쓸 수 있다. 첫째와 셋째가 모두 파랗거나 모두 초록인 경우도 같은 방법으로 센다. 세 색의 경우는 겹치지 않으므로 합은 $${red}^2(${blue}+${green})^2+${blue}^2(${red}+${green})^2+${green}^2(${red}+${blue})^2=${sameOpposite}$가지이다.

첫째와 셋째 자리의 색이 다르면 둘째와 넷째는 두 색을 모두 피해야 한다. 예를 들어 첫째와 셋째가 빨강과 파랑이면 둘째와 넷째는 모두 초록이어야 한다. 빨강과 파랑을 첫째와 셋째에 놓는 순서가 두 가지이므로 이때의 수는 $2\times${red}\times${blue}\times${green}^2$이다. 나머지 색 쌍도 각각 두 순서를 세어 더하면 $2(${red}\times${blue}\times${green}^2+${red}\times${green}\times${blue}^2+${blue}\times${green}\times${red}^2)=${differentOpposite}$가지이다.

첫째와 셋째 자리의 색이 같은 경우와 다른 경우는 겹치지 않는다. 색이 같은 이웃 쌍이 하나도 없는 결과는 $${sameOpposite}+${differentOpposite}=${none}$가지이다. 따라서 주어진 사건의 확률은 $1-\dfrac{${none}}{${total}}=\dfrac{${answer}}{${total}}$이고 $k=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [red, blue, green, denominator] = readNumbers(
        stem,
        /빨간 칸은 \$(\d+)\$개, 파란 칸은 \$(\d+)\$개, 초록 칸은 \$(\d+)\$개.*\\dfrac\{k\}\{(\d+)\}/,
      );
      const colors = [
        ...Array(red).fill(0),
        ...Array(blue).fill(1),
        ...Array(green).fill(2),
      ];
      if (colors.length ** 4 !== denominator) return NaN;
      let hits = 0;
      for (const first of colors)
        for (const second of colors)
          for (const third of colors)
            for (const fourth of colors)
              if (
                first === second ||
                second === third ||
                third === fourth ||
                fourth === first
              )
                hits++;
      return hits;
    },
  }),
  nativeNumericChoice({
    key: "uniform-grid-route-one-checkpoint-and-avoid-third",
    title: "금지 교차로를 피하고 안내소 한 곳만 지나는 경로의 확률",
    grade: "중2",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "격자에서 합의 법칙으로 이동 수를 쌓고 곱의 법칙으로 경로를 이어, 금지 교차로가 포함된 경우와 안내소 두 곳의 교집합을 순서대로 뺀다.",
    make(rng) {
      const ax = intBetween(rng, 1, 2);
      const ay = intBetween(rng, 0, 1);
      const { firstX, firstY, lastX, lastY } = pick(rng, checkpointOffsets);
      const cx = ax + firstX;
      const cy = ay + firstY;
      const bx = cx + lastX;
      const by = cy + lastY;
      const tx = bx + intBetween(rng, 1, 2);
      const ty = by + intBetween(rng, 1, 2);
      const counts = routeCounts(tx, ty);
      const paths = (x: number, y: number) => counts[y]![x]!;
      const total = paths(tx, ty);
      const oa = paths(ax, ay);
      const ac = paths(cx - ax, cy - ay);
      const ct = paths(tx - cx, ty - cy);
      const at = paths(tx - ax, ty - ay);
      const ob = paths(bx, by);
      const oc = paths(cx, cy);
      const cb = paths(bx - cx, by - cy);
      const bt = paths(tx - bx, ty - by);
      const ab = paths(bx - ax, by - ay);
      const passA = oa * (at - ac * ct);
      const passB = (ob - oc * cb) * bt;
      const both = oa * (ab - ac * cb) * bt;
      const aOnly = passA - both;
      const bOnly = passB - both;
      const answer = aOnly + bOnly;
      const wrong = [
        ...new Set([
          passA + passB,
          passA + passB - both,
          oa * at + ob * bt - 2 * oa * ab * bt,
          aOnly,
          bOnly,
          total - oc * ct,
        ]),
      ].filter((value) => value > 0 && value !== answer);
      return {
        parameters: { ax, ay, cx, cy, bx, by, tx, ty },
        stem: tex`격자에서 $\mathrm{O}(0,0)$을 출발해 $\mathrm{T}(${tx},${ty})$에 도착한다. 각 이동은 오른쪽으로 한 칸 또는 위로 한 칸만 가능하다. 이 규칙으로 갈 수 있는 모든 경로 중 한 경로를 뽑으며, 이동 순서가 다른 경로는 구별하고 각 경로가 뽑힐 가능성은 같다. 안내소는 $\mathrm{A}(${ax},${ay})$와 $\mathrm{B}(${bx},${by})$에 있고, 교차로 $\mathrm{C}(${cx},${cy})$에는 공사 표시가 있다. 추첨 대상에는 공사 표시가 있는 교차로를 지나는 경로도 포함된다. 두 안내소 중 정확히 한 곳만 지나고 $\mathrm{C}$는 지나지 않는 경로를 뽑을 확률이 $\dfrac{k}{${total}}$일 때, $k$를 구하시오.`,
        answer,
        distractors: [wrong[0]!, wrong[1]!, wrong[2]!, wrong[3]!],
        solution: tex`오른쪽으로 $r$칸, 위로 $s$칸 가는 경로의 수를 $N(r,s)$라 하자. 둘 중 하나가 $0$이면 한 방향으로만 가므로 한 가지이다. 두 수가 모두 양수이면 마지막 이동이 오른쪽인 경우와 위인 경우가 겹치지 않으므로 $N(r,s)=N(r-1,s)+N(r,s-1)$이다. 이 규칙으로 채운 아래 표에서 열은 오른쪽 이동 수 $r$, 행은 위쪽 이동 수 $s$이다. 두 지점 사이에서도 오른쪽과 위로 가야 할 칸 수가 같으면 같은 값을 쓴다. 전체 경로는 $N(${tx},${ty})=${total}$가지이며, 경로 하나하나가 같은 가능성으로 뽑힌다.

$${routeTable(counts)}$

$\mathrm{A}$를 지나되 $\mathrm{C}$를 지나지 않는 경로를 센다. $\mathrm{O}$에서 $\mathrm{A}$까지 가는 $${oa}$가지에 $\mathrm{A}$에서 $\mathrm{T}$까지 가는 경로를 이어 붙인다. 뒤 구간의 $${at}$가지 중 $\mathrm{C}$를 지나는 것은 $\mathrm{A}$에서 $\mathrm{C}$까지의 $${ac}$가지와 $\mathrm{C}$에서 $\mathrm{T}$까지의 $${ct}$가지를 이어 붙인 $${ac}\times${ct}$가지이다. 따라서 $\mathrm{A}$를 지나고 $\mathrm{C}$를 피하는 경로는 $${oa}(\,${at}-${ac}\times${ct}\,)=${passA}$가지이다. 같은 방식으로 $\mathrm{B}$를 지나되 $\mathrm{C}$를 피하려면 앞 구간 $\mathrm{O}$에서 $\mathrm{B}$까지의 경로에서 $\mathrm{C}$를 지나는 것을 빼야 하므로 $(${ob}-${oc}\times${cb})\times${bt}=${passB}$가지이다.

$\mathrm{A}$와 $\mathrm{B}$를 모두 지나는 경로는 $\mathrm{A}$를 먼저 지난다. $\mathrm{C}$는 두 안내소 사이에서만 지날 수 있으므로, $\mathrm{A}$에서 $\mathrm{B}$까지의 $${ab}$가지 중 $\mathrm{C}$를 지나는 $${ac}\times${cb}$가지만 빼고 앞뒤 구간을 이어 붙인다. 두 안내소를 모두 지나고 $\mathrm{C}$를 피하는 경로는 $${oa}(\,${ab}-${ac}\times${cb}\,)\times${bt}=${both}$가지이다. 이 경로는 앞에서 구한 두 경우에 모두 들어 있다.

$\mathrm{A}$만 지나는 경로는 $${passA}-${both}=${aOnly}$가지이고, $\mathrm{B}$만 지나는 경로는 $${passB}-${both}=${bOnly}$가지이다. 두 경우는 겹치지 않으므로 합은 $${aOnly}+${bOnly}=${answer}$가지이다. 따라서 확률은 $\dfrac{${answer}}{${total}}$이고 $k=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [tx, ty, ax, ay, bx, by, cx, cy, denominator] = readNumbers(
        stem,
        /\\mathrm\{T\}\((\d+),(\d+)\).*\\mathrm\{A\}\((\d+),(\d+)\).*\\mathrm\{B\}\((\d+),(\d+)\).*\\mathrm\{C\}\((\d+),(\d+)\).*\\dfrac\{k\}\{(\d+)\}/,
      );
      let all = 0;
      let hits = 0;
      const walk = (
        x: number,
        y: number,
        a: boolean,
        b: boolean,
        c: boolean,
      ) => {
        a ||= x === ax && y === ay;
        b ||= x === bx && y === by;
        c ||= x === cx && y === cy;
        if (x === tx && y === ty) {
          all++;
          if (!c && a !== b) hits++;
          return;
        }
        if (x < tx) walk(x + 1, y, a, b, c);
        if (y < ty) walk(x, y + 1, a, b, c);
      };
      walk(0, 0, false, false, false);
      return all === denominator ? hits : NaN;
    },
  }),
];
