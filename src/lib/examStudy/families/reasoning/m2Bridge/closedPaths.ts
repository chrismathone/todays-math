import type { ReasoningCase } from "../types";
import { advanced, mark, read, tuples } from "./common";

const grids = [
  [5, 4, [1, 1], [1, 2], [2, 2], "점", "하나 이상"],
  [5, 4, [4, 2], [1, 1], [2, 1], "점", "한 곳만"],
  [5, 4, [3, 2], [3, 3], [1, 2], "점", "둘 다 안"],
  [5, 5, [2, 3], [1, 2], [1, 1], "점", "같이"],
  [5, 4, [2, 1], [4, 3], [3, 1], "가로", "하나 이상"],
  [5, 4, [4, 2], [3, 2], [4, 3], "가로", "한 곳만"],
  [5, 5, [1, 2], [3, 3], [4, 4], "가로", "둘 다 안"],
  [5, 4, [2, 1], [1, 1], [3, 2], "가로", "같이"],
  [5, 4, [1, 1], [1, 3], [3, 3], "세로", "하나 이상"],
  [5, 5, [2, 4], [2, 2], [3, 4], "세로", "한 곳만"],
  [5, 5, [1, 1], [2, 1], [4, 2], "세로", "둘 다 안"],
  [5, 5, [4, 4], [1, 2], [1, 3], "세로", "같이"],
] as const;

const instruction = "매번 오른쪽이나 위로 한 칸씩만 움직인다";
const goals = {
  "하나 이상": "‘가’와 ‘나’ 중 적어도 한 곳을 지나는",
  "한 곳만": "‘가’와 ‘나’ 중 정확히 한 곳만 지나는",
  "둘 다 안": "‘가’와 ‘나’ 중 어느 곳도 지나지 않는",
  같이: "‘가’와 ‘나’를 모두 지나거나 어느 곳도 지나지 않는",
};
const ask = "구하고, 막힌 곳과 두 지점을 함께 고려한 방법을 설명하시오";
type Point = readonly [number, number];

function make([
  w,
  h,
  a,
  b,
  c,
  block,
  goal,
]: (typeof grids)[number]): ReasoningCase {
  const tip: Point = [
    c[0] + Number(block === "가로"),
    c[1] + Number(block === "세로"),
  ];
  const closure =
    block === "점"
      ? `지점 $(${c})$에서 길이 막혀 이 점을 통과할 수 없다`
      : `$(${c})$에서 ${block === "가로" ? "오른쪽으로" : "위로"} 한 칸 가는 길만 막혀 있다`;
  const table: number[][] = [];
  for (let y = 0; y <= h; y++) {
    const line: number[] = [1];
    for (let x = 1; x <= w; x++)
      line.push(y ? line[x - 1] + table[y - 1][x] : 1);
    table.push(line);
  }
  const chart = `\\begin{array}{c|${"r".repeat(w + 1)}}j\\backslash i&${table[0].map((_, x) => x).join("&")}\\\\ ${table.map((line, y) => [y, ...line].join("&")).join("\\\\ ")}\\end{array}`;
  const order = ([x, y]: Point) => x + y;
  const fixed = block === "점" ? [c] : [c, tip];
  function via(points: Point[]) {
    const seq: Point[] = [
      [0, 0],
      ...points.sort((p, q) => order(p) - order(q)),
      [w, h],
    ];
    const moves = seq
      .slice(1)
      .map(([x, y], i) => [x - seq[i][0], y - seq[i][1]]);
    const counts = moves.map(([x, y]) => table[y][x]);
    const total = counts.reduce((p, q) => p * q, 1);
    const work = `이동할 칸 수가 구간별로 ${tuples(moves)}이므로 $${counts.join("\\times")}${counts.length > 1 ? `=${total}` : ""}$`;
    return { work, total };
  }
  function through(points: Point[], label: string) {
    const all = via([...points]),
      closed = via([...points, ...fixed]);
    const count = all.total - closed.total;
    const line = `${label} 길은 통제 전 ${all.work}가지이다. 이 중 막힌 곳도 지나는 길은 ${closed.work}가지이다. 따라서 남는 길은 $${all.total}-${closed.total}=${count}$가지이다.`;
    return { all, closed, count, line };
  }
  const first = through([a], "‘가’를 지나는"),
    second = through([b], "‘나’를 지나는");
  const common = through([a, b], "‘가’와 ‘나’를 모두 지나는"),
    whole = through([], "출발점에서 도착점까지 가는");
  const reverse = order(a) > order(b);
  const except = goal === "둘 다 안" || goal === "같이";
  const once = goal === "한 곳만" || goal === "같이";
  const overlap = common.count,
    alpha = first.count - overlap,
    beta = second.count - overlap;
  const selected = first.count + second.count - (once ? 2 : 1) * overlap;
  const result = except ? whole.count - selected : selected;
  const answer = `$${result}$가지`;
  const target = once ? "정확히 한 곳만" : "적어도 한 곳을";
  return {
    parameters: { w, h, a, b, c, block, goal },
    branch: {
      점: "통제된 지점을 지나는 길 제거",
      가로: "막힌 가로 한 칸을 고정",
      세로: "막힌 세로 한 칸을 고정",
    }[block],
    content: `격자 길에서 출발점 $(0,0)$부터 도착점 $(${w},${h})$까지 간다. ${instruction}. $(x,y)$는 출발점에서 오른쪽으로 $x$칸, 위로 $y$칸 간 지점이다. 두 지점 ‘가’와 ‘나’는 각각 $(${a})$, $(${b})$이다. ${closure}. ${goals[goal]} 길의 수를 ${ask}.`,
    answer,
    steps: [
      `막힌 곳을 지나도 된다고 보고 오른쪽으로 $i$칸, 위로 $j$칸 이동하는 경우를 $(i,j)$로 나타낸다. 출발한 곳에 그대로 있는 경우와 한 방향으로만 움직이는 경우에는 길이 한 가지씩이다. 두 방향으로 모두 움직이면 마지막 한 칸은 반드시 왼쪽에서 오거나 아래에서 온다. 두 경우는 겹치지 않으므로 두 곳까지 가는 길의 수를 더한다.`,
      `예를 들어 $(1,1)$은 $1+1=2$가지, $(2,1)$은 $2+1=3$가지, $(1,2)$는 $1+2=3$가지이므로 $(2,2)$는 $3+3=6$가지이다. 표의 행은 위로 간 칸 수 $j$, 열은 오른쪽으로 간 칸 수 $i$이다. 표에서는 $j$가 아래로 갈수록 커지므로 각 칸에는 바로 왼쪽과 바로 위의 두 수를 더해 쓴다.`,
      `$${chart}$에서 각 구간의 길의 수를 읽는다. 정해진 지점에서는 앞 구간의 어느 길을 택해도 뒤 구간의 길을 모두 이어 갈 수 있으므로 구간별 가짓수를 곱한다.`,
      `한 번 움직일 때마다 $x+y$가 $1$씩 늘어난다. 지점 ‘가’는 $${a[0]}+${a[1]}=${order(a)}$번째, 지점 ‘나’는 $${b[0]}+${b[1]}=${order(b)}$번째에만 지날 수 있으므로 두 곳을 모두 지나면 ${reverse ? "‘나’, ‘가’" : "‘가’, ‘나’"} 순서이다. ${block === "점" ? `막힌 지점을 지나는 길은 $${order(c)}$번째에 $(${c})$에 이른다.` : `막힌 길을 쓰는 경우에는 $${order(c)}$번째에 도착한 곳이 $(${c})$이고, $${order(tip)}$번째에 도착한 곳이 $(${tip})$이다. 두 점 사이는 한 칸이므로 이어지는 길은 한 가지이다. 한쪽 끝만 지나는 길은 빼지 않는다.`} 각 구간에서 가로와 세로로 이동할 칸 수는 끝 지점의 두 수에서 시작 지점의 두 수를 각각 빼서 얻는다.`,
      ...(except ? [whole.line] : []),
      first.line,
      second.line,
      common.line,
      `‘가’를 지나는 길의 수와 ‘나’를 지나는 길의 수를 더하면 두 곳을 모두 지나는 $${overlap}$가지가 두 번씩 들어간다. ${once ? "이 길은 하나도 남기지 않아야 하므로 두 번 뺀다." : "이 길도 한 번씩은 세어야 하므로 한 번만 뺀다."} 따라서 ${target} 지나는 길은 $${first.count}+${second.count}-${once ? "2\\times" : ""}${overlap}=${selected}$가지이다.`,
      `다시 확인하면 ‘가’만 지나는 길은 $${first.count}-${overlap}=${alpha}$가지, ‘나’만 지나는 길은 $${second.count}-${overlap}=${beta}$가지이다. 이들은 서로 겹치지 않으므로 ${target} 지나는 길의 수는 $${alpha}+${beta}${once ? "" : `+${overlap}`}=${selected}$로 맞는다.`,
      ...(except
        ? [
            `문제에서 구하는 길은 지나갈 수 있는 모든 길 중 ${target} 지나는 길을 제외한 것이다. 그러므로 $${whole.count}-${selected}=${result}$가지가 남는다.`,
          ]
        : []),
      `구간마다 택한 길을 이어 붙이면 해당하는 길이 하나씩 만들어지고, 지나는 지점에서 다시 나누면 원래 선택이 정해진다. 따라서 빠지거나 더 센 길은 없으며 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `왼쪽과 아래쪽에서 오는 길을 더하고 지점을 순서대로 거칠 때는 곱하여 두 지점을 모두 지나는 길이 통제 전 $${common.all.total}$가지임을 구했다.`,
        `‘가’와 ‘나’를 함께 지나는 순서를 정하고 ‘가’를 지나는 길을 통제 전 $${first.all.total}$가지로 계산했다.`,
        `오른쪽 이동 $${w}$개와 위 이동 $${h}$개를 순서대로 쓰는 모든 방법에서 ‘가’와 ‘나’를 거치는 위치를 표시했다.`,
        `먼저 지나는 곳을 자유롭게 바꿀 수 있다고 보아 ${reverse ? "‘가’ 다음 ‘나’" : "‘나’ 다음 ‘가’"}로 가는 길도 있다고 판단했다.`,
      ),
      mark(
        `막힌 곳을 쓰는 길을 각각 제외하여 ‘가’를 지나는 $${first.count}$가지, ‘나’를 지나는 $${second.count}$가지와 공통인 $${overlap}$가지를 구했다.`,
        `‘가’를 지나는 길 중 막힌 곳까지 지나는 $${first.closed.total}$가지를 바르게 제외했다.`,
        `격자마다 지금까지 지나온 지점에 따라 가짓수를 따로 쓰며 ${block === "점" ? `$(${c})$의 가짓수를 $0$으로 두었다.` : `$(${tip})$에서 $(${c})$로부터 오는 길만 더하지 않았다.`}`,
        `각 지점의 수에서는 통제된 길을 뺐지만 공통인 길에서 $${common.closed.total}$가지를 빼지 않았다.`,
      ),
      mark(
        `${target} 지나는 길을 구할 때 공통인 $${overlap}$가지를 ${once ? "두 번" : "한 번"} 빼고 ${except ? "전체에서 다시 제외하여 " : ""}${answer}를 구했다.`,
        `두 곳 중 ‘가’만 지나는 길이 $${alpha}$가지임을 구했다.`,
        `‘가’만 지나는 $${alpha}$가지, ‘나’만 지나는 $${beta}$가지, 두 곳을 모두 지나는 $${overlap}$가지와 어느 곳도 지나지 않는 길을 구분해 필요한 것만 더했다.`,
        `공통인 $${overlap}$가지를 ${once ? "한 번만 빼서 두 곳을 모두 지나는 길을 남겼다." : "두 번 빼서 두 곳을 모두 지나는 길이 남지 않았다."}`,
      ),
    ],
  };
}

export const closedPaths = advanced({
  id: "reasoning-m2-bridge-closed-paths",
  section: "경우의 수",
  title: "통제된 격자 길과 두 지점을 지나는 경로",
  insight:
    "‘가’와 ‘나’를 모두 지나는 길 중에도 막힌 곳을 지나는 길이 있다. 각 구간에서 독립적으로 이어 갈 수 있는 길을 곱하고 통제를 반영한 뒤 두 지점의 중복 횟수를 조정한다.",
  cases: grids.map(make),
  solve(content, figure) {
    const [[w, h], , , stops, [closure], [target]] = read(
      content,
      figure,
      /격자 길에서 출발점 \$\(0,0\)\$부터 도착점 \$\(([1-8]),([1-8])\)\$까지 간다/,
      instruction,
      "$(x,y)$는 출발점에서 오른쪽으로 $x$칸, 위로 $y$칸 간 지점이다",
      /두 지점 ‘가’와 ‘나’는 각각 \$\((\d),(\d)\)\$, \$\((\d),(\d)\)\$이다/,
      /(지점 \$\(\d,\d\)\$에서 길이 막혀 이 점을 통과할 수 없다|\$\(\d,\d\)\$에서 (?:오른쪽으로|위로) 한 칸 가는 길만 막혀 있다)/,
      /(‘가’와 ‘나’ 중 적어도 한 곳을 지나는|‘가’와 ‘나’ 중 정확히 한 곳만 지나는|‘가’와 ‘나’ 중 어느 곳도 지나지 않는|‘가’와 ‘나’를 모두 지나거나 어느 곳도 지나지 않는) 길의 수를 구하고, 막힌 곳과 두 지점을 함께 고려한 방법을 설명하시오/,
    );
    const W = Number(w),
      H = Number(h),
      [a, b, r, s] = stops.map(Number),
      [u, v] = closure.match(/\d/g)!.map(Number);
    const across = closure.includes("오른쪽"),
      up = closure.includes("위");
    if (
      a > W ||
      r > W ||
      b > H ||
      s > H ||
      u + Number(across) > W ||
      v + Number(up) > H ||
      (a === r && b === s)
    )
      throw Error("격자의 범위와 두 지점을 확인하세요.");
    let count = 0;
    function walk(x: number, y: number, visited: number) {
      const blocked = x === u && y === v;
      if (blocked && !across && !up) return;
      const hits =
        visited + Number((x === a && y === b) || (x === r && y === s));
      if (x === W && y === H) {
        if (
          target.includes("모두")
            ? hits !== 1
            : target.includes("적어도")
              ? hits > 0
              : target.includes("정확히")
                ? hits === 1
                : hits === 0
        )
          count++;
        return;
      }
      if (x < W && !(blocked && across)) walk(x + 1, y, hits);
      if (y < H && !(blocked && up)) walk(x, y + 1, hits);
    }
    walk(0, 0, 0);
    return `$${count}$가지`;
  },
});
