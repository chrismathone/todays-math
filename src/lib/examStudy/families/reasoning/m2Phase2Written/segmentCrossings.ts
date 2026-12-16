import { mark, read, requireCondition, written } from "../foundations/shared";
import { range, response } from "../lessons/shared";
import { ratio, signed } from "../m2Depth/shared";

const tex = String.raw;
const section = "일차함수의 그래프와 연립방정식의 해";
const [A, B, C, D] = ["A", "B", "C", "D"].map((name) => tex`\mathrm{${name}}`);
const point = (x: number, y: number) => `(${x},${y})`;
const answerFor = (first: string, second: string, t: number, hits: string[]) =>
  `교점이 두 개인 경우는 $${first}$ 또는 $${second}$이다. $t=${t}$일 때의 교점은 $${hits.join(",\\ ")}$이다.`;

function make(i: number, lastHigher: boolean) {
  const slope = 2 + (i % 3);
  const xA = i % 3;
  const xB = xA + 2 + (i % 4);
  const xC = xB + 2 + (i % 3);
  const xD = xC + 3 + (i % 3);
  const a = i - 5;
  const c = a - 2 - (i % 3);
  const b = a + 5 + (i % 4);
  const d = lastHigher ? b + 2 + (i % 3) : a + 2 + (i % 2);
  const yA = slope * xA + a;
  const yB = slope * xB + b;
  const yC = slope * xC + c;
  const yD = slope * xD + d;
  const first = `${c}<t<${a}`;
  const second = lastHigher ? `t=${b}` : `${d}<t<${b}`;
  const width = xD - xC;
  const rise = d - c;
  const scaledX = xC * rise + width * (b - c);
  const extra = `(${ratio(scaledX, rise)},${ratio(slope * scaledX + b * rise, rise)})`;
  const vertex = point(xB, yB);
  const hits = lastHigher ? [vertex, extra] : [vertex];
  const answer = answerFor(first, second, b, hits);
  return {
    parameters: { slope, xA, yA, xB, yB, xC, yC, xD, yD, sample: b },
    branch: lastHigher
      ? "끝점에서 두 번째 범위가 한 값"
      : "두 범위가 모두 열린 구간",
    content: tex`좌표평면에서 점 $${A}${point(xA, yA)}$, $${B}${vertex}$, $${C}${point(xC, yC)}$, $${D}${point(xD, yD)}$를 이 순서대로 선분으로 잇는다. 이어진 세 선분과 직선 $y=${slope}x+t$가 만나는 서로 다른 점이 정확히 두 개가 되는 실수 $t$의 범위를 모두 구하시오. 또한 $t=${b}$일 때에는 실제로 만나는 점의 좌표를 모두 구하고, 선분의 끝점도 포함하여 설명하시오.`,
    ...response(
      answer,
      mark(
        tex`어떤 점 $(x,y)$가 움직이는 직선 위에 있으려면 $t=y-${slope}x$여야 한다. 각 꼭짓점에서 이 식에 좌표를 넣으면 $${A},${B},${C},${D}$ 순서로 $${a},${b},${c},${d}$이다. 선분에서 $y$는 $x$에 관한 일차식이므로 $y-${slope}x$도 일차식이고, 두 끝의 값이 다르므로 그 사이 값을 각각 한 번씩 지난다.`,
        "꼭짓점에서 $t$의 값을 둘 이상 구했다.",
        "각 선분을 포함하는 직선의 방정식을 구하여 가로 좌표가 선분 범위에 속하도록 할 수 있다.",
        "같은 기울기의 직선이 여러 점을 지나므로 세 선분에서도 항상 여러 점을 지난다고 판단했다.",
      ),
      mark(
        tex`세 선분 위에서 가능한 값은 차례대로 $${a}\le t\le ${b}$, $${c}\le t\le ${b}$, $${c}\le t\le ${d}$이다. $t=${b}$에서는 첫째와 둘째 선분이 만나는 점이 모두 $${B}$이고, $t=${c}$에서는 둘째와 셋째 선분이 만나는 점이 모두 $${C}$이다. 각 꼭짓점은 한 점으로 센다.`,
        "세 선분의 범위를 모두 맞혔거나 공유하는 끝점 두 곳을 중복하여 세지 않아야 함을 밝혔다.",
        "끝점과 끝점 사이를 나누어 어느 선분에서 교점이 생기는지 기록해도 된다.",
        "선분 두 개에서 같은 끝점을 얻었을 때 두 점으로 셌다.",
      ),
      mark(
        lastHigher
          ? tex`$${first}$에서는 둘째와 셋째 선분에서 한 점씩 만나고, $${a}\le t<${b}$에서는 세 점을 만난다. $${second}$에서는 꼭짓점 $${B}$와 셋째 선분 위의 점만 남는다. $t=${c}$에서는 $${C}$ 하나, $${b}<t\le ${d}$에서는 셋째 선분 위의 점 하나가 남고, $t<${c}$ 또는 $t>${d}$에서는 만나는 점이 없다.`
          : tex`$${first}$에서는 둘째와 셋째 선분에서 한 점씩 만나고, $${a}\le t\le ${d}$에서는 세 점을 만난다. $${second}$에서는 첫째와 둘째 선분에서 한 점씩 만난다. $t=${c}$ 및 $t=${b}$에서는 각각 $${C}$ 및 $${B}$ 하나만 남고, $t<${c}$ 또는 $t>${b}$에서는 만나는 점이 없다.`,
        "교점이 두 개인 범위 중 하나를 찾고 해당하는 선분을 밝혔다.",
        "끝점이 만드는 값의 순서대로 수직선에 범위를 표시하고 교점의 개수를 셀 수 있다.",
        "선분을 연장한 부분의 교점도 포함했다.",
      ),
      mark(
        lastHigher
          ? tex`$t=${b}$일 때 꼭짓점의 좌표는 $${vertex}$이다. 셋째 선분을 따라 $x$가 $${xC}$에서 $${xD}$로 $${width}$만큼 늘면 $y-${slope}x$는 $${c}$에서 $${d}$로 $${rise}$만큼 늘어난다. 따라서 $y-${slope}x=${b}$인 점에서 $x=${xC}+\frac{${width}\times${b - c}}{${rise}}=${ratio(scaledX, rise)}$이다. 여기에 $y=${slope}x${signed(b)}$를 적용하면 다른 교점은 $${extra}$이다.`
          : `서로 다른 점을 확인할 때 $t=${b}$에서는 첫째와 둘째 선분의 공통 끝점 $${B}$의 좌표가 $${vertex}$이다. 셋째 선분에서 $y-${slope}x$의 최대는 $${d}$이고 $${d}<${b}$이므로 셋째 선분에는 교점이 없다.`,
        "$t$를 넣어 공통 끝점의 좌표를 확인했다.",
        "셋째 선분의 직선과 주어진 직선을 연립하고, 교점이 선분 위에 있는지 검사할 수 있다.",
        "공통 끝점을 두 번 적거나 셋째 선분 위의 다른 교점을 검사하지 않았다.",
      ),
      answer,
    ),
  };
}

export const segmentCrossings = written({
  id: "reasoning-m2-high-graph-system-segment-crossings",
  grade: "중2",
  section,
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["m2-04-03-c3", "m2-04-06-c5"],
  title: "이어진 세 선분을 두 곳에서 만나는 직선의 절편 찾기",
  insight:
    "교점의 조건을 각 선분이 허용하는 절편 범위로 바꾼 뒤, 범위의 겹침과 공유 꼭짓점의 중복을 함께 판정한다.",
  cases: range(0, 11).flatMap((i) => [make(i, false), make(i, true)]),
  inspect(content) {
    const values = read(
      content,
      /^좌표평면에서 점 \$\\mathrm\{A\}\((\d{1,2}),(-?\d{1,2})\)\$, \$\\mathrm\{B\}\((\d{1,2}),(-?\d{1,2})\)\$, \$\\mathrm\{C\}\((\d{1,2}),(-?\d{1,2})\)\$, \$\\mathrm\{D\}\((\d{1,2}),(-?\d{1,2})\)\$를 이 순서대로 선분으로 잇는다\. 이어진 세 선분과 직선 \$y=([2-4])x\+t\$가 만나는 서로 다른 점이 정확히 두 개가 되는 실수 \$t\$의 범위를 모두 구하시오\. 또한 \$t=(-?\d{1,2})\$일 때에는 실제로 만나는 점의 좌표를 모두 구하고, 선분의 끝점도 포함하여 설명하시오\.$/,
    ).map(Number);
    const [xA, yA, xB, yB, xC, yC, xD, yD, slope, t] = values;
    requireCondition(xA < xB && xB < xC && xC < xD);
    const vertices = [
      [xA, yA],
      [xB, yB],
      [xC, yC],
      [xD, yD],
    ];
    const levels = vertices.map(([x, y]) => y - slope * x);
    const [a, b, c, d] = levels;
    requireCondition(c < a && a < Math.min(b, d) && b !== d && t === b);
    // Intersect the supporting line with y=mx+t and retain its solution
    // only within the segment's x-domain. Reduced fractions dedupe endpoints.
    const crossings = (twiceT: number) => {
      const hits = new Set<string>();
      for (let i = 0; i < vertices.length - 1; i++) {
        const [x, y] = vertices[i];
        const [nextX, nextY] = vertices[i + 1];
        const dx = nextX - x;
        const dy = nextY - y;
        const denominator = 2 * (dy - slope * dx);
        const numerator = dx * (twiceT - 2 * y) + 2 * dy * x;
        const value = numerator / denominator;
        if (value >= x && value <= nextX) {
          hits.add(
            `(${ratio(numerator, denominator)},${ratio(2 * slope * numerator + twiceT * denominator, 2 * denominator)})`,
          );
        }
      }
      return [...hits];
    };
    // An intersection can enter or leave a segment only at its endpoints,
    // since no supporting line is parallel to the moving line.
    const sorted = [...levels].sort((u, v) => u - v);
    const ranges = sorted.flatMap((level, i) => {
      const result = crossings(2 * level).length === 2 ? [`t=${level}`] : [];
      const next = sorted[i + 1];
      if (next !== undefined && crossings(level + next).length === 2) {
        result.push(`${level}<t<${next}`);
      }
      return result;
    });
    const hits = crossings(2 * t);
    requireCondition(ranges.length === 2 && hits.length === (b < d ? 2 : 1));
    return {
      answer: answerFor(ranges[0], ranges[1], t, hits),
      methods: [
        [levels.join(",")],
        [
          tex`${a}\le t\le ${b}`,
          tex`${c}\le t\le ${b}`,
          tex`${c}\le t\le ${d}`,
        ],
        ranges,
        hits,
      ],
    };
  },
});
