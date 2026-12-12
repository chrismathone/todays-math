import type { ReasoningCase, ReasoningFamily } from "../types";
import { readPrompt, requireResults } from "../upper/shared";
import { printed } from "../g6Depth/print";

type Disc = [
  cells: number,
  a: number,
  firstShown: number,
  b: number,
  secondShown: number,
  combined: "각각" | "가" | "나",
  reverse: boolean,
  anticlockwise: boolean,
  overlap: number,
  most: boolean,
];
const discs: Disc[] = [
  [20, 55, 25, 50, 20, "각각", false, false, 7, true],
  [40, 40, 25, 35, 20, "각각", false, true, 6, false],
  [25, 40, 24, 32, 24, "각각", true, false, 4, true],
  [50, 44, 22, 66, 24, "각각", true, true, 12, true],
  [20, 30, 50, 40, 25, "가", false, false, 3, false],
  [40, 30, 50, 35, 25, "가", false, true, 7, true],
  [50, 56, 82, 54, 24, "가", true, false, 16, true],
  [25, 40, 64, 32, 20, "가", true, true, 4, false],
  [40, 40, 25, 35, 50, "나", false, false, 6, true],
  [20, 50, 20, 60, 85, "나", false, true, 8, true],
  [50, 36, 22, 38, 62, "나", true, false, 8, false],
  [25, 36, 20, 40, 64, "나", true, true, 4, true],
];
const activities = ["관찰", "실험", "제작"];

// Use inclusive numbered cells for the printed construction. A piece
// crossing the top of the disc becomes two ordinary runs of cells.
type Run = [number, number];
function runs(start: number, width: number, n: number): Run[] {
  const begin = (start % n) + 1,
    end = begin + width - 1;
  return end <= n
    ? [[begin, end]]
    : [
        [begin, n],
        [1, end - n],
      ];
}
const positions = (segments: Run[]) =>
  segments
    .map(([a, b]) => (a === b ? `$${a}$번째` : `$${a}$번째부터 $${b}$번째`))
    .join(" 및 ");
function compareRuns(name: string, first: Run[], second: Run[]) {
  const matches: Run[] = [];
  for (const [a, b] of first)
    for (const [x, y] of second) {
      const l = Math.max(a, x),
        h = Math.min(b, y);
      if (l <= h) matches.push([l, h]);
    }
  const count = matches.reduce((sum, [a, b]) => sum + b - a + 1, 0);
  const work = matches
    .map(([a, b]) => (a === b ? "1" : `(${b}-${a}+1)`))
    .join("+");
  return {
    count,
    text: `${name}은 가 반에서 ${positions(first)} 칸, 나 반에서 ${positions(second)} 칸이다. ${count ? `겹치는 곳은 ${positions(matches)} 칸으로 ${count === 1 ? "한 칸" : `$${work}=${count}$칸`}이다.` : "같은 번호가 없으므로 겹치는 곳은 $0$칸이다."}`,
  };
}

function rotation([
  cells,
  a,
  firstShown,
  b,
  secondShown,
  combined,
  reverse,
  anticlockwise,
  overlap,
  most,
]: Disc): ReasoningCase {
  const tick = 100 / cells;
  function graph(label: string, p: number, q: number, flipped: boolean) {
    const total = combined === label;
    const middle = flipped ? "제작" : "실험";
    const last = flipped ? "실험" : "제작";
    const next = total ? q - p : q;
    const rest = 100 - p - next;
    const sizes = [p / tick, next / tick, rest / tick];
    return {
      sizes,
      given: `${label} 반은 관찰, ${middle}, ${last} 순서로 그렸고 관찰은 $${p}\\%$, ${total ? `관찰과 ${middle}을 합하면` : `${middle}은`} $${q}\\%$이다.`,
      text: `${label} 반에서 ${total ? `${middle}은 $${q}\\%-${p}\\%=${next}\\%$이고 ` : ""}${last}은 $100\\%-${p}\\%-${next}\\%=${rest}\\%$이다. 관찰은 $${p}\\%\\div${tick}\\%=${sizes[0]}$칸, ${middle}은 $${next}\\%\\div${tick}\\%=${sizes[1]}$칸, ${last}은 $${rest}\\%\\div${tick}\\%=${sizes[2]}$칸이다.`,
      layout(shift: number) {
        const one = runs(shift, sizes[0], cells);
        const two = runs(shift + sizes[0], sizes[1], cells);
        const three = runs(shift + sizes[0] + sizes[1], sizes[2], cells);
        return flipped ? [one, three, two] : [one, two, three];
      },
    };
  }
  const lower = graph("가", a, firstShown, false);
  const upper = graph("나", b, secondShown, reverse);
  const fixed = lower.layout(0),
    sizeA = lower.sizes[0],
    sizeB = upper.sizes[0];
  const right = sizeA - overlap,
    left = sizeB - overlap;
  const direction = anticlockwise ? "시계 반대 방향" : "시계 방향";
  const choices = [right, cells - left].map((clockwise, i) => {
    const shift = anticlockwise ? cells - clockwise : clockwise;
    const placement = upper.layout(clockwise);
    const results = activities.map((name, index) =>
      compareRuns(name, fixed[index], placement[index]),
    );
    const count = results.reduce((sum, r) => sum + r.count, 0);
    const [observation, middle] = upper.sizes;
    const firstEnd = clockwise + observation;
    const secondEnd = firstEnd + middle;
    const endOfRun = (before: number, width: number) => {
      const end = before + width;
      const start = before > cells ? before - cells : before;
      return end > cells && before <= cells
        ? `$${before}+${width}=${end}$이므로 $${end}-${cells}=${end - cells}$번째`
        : `$${start}+${width}=${start + width}$번째`;
    };
    const work =
      i === 0
        ? `가 반 관찰의 끝쪽 $${overlap}$칸이 겹치면 그 앞에 $${sizeA}-${overlap}=${right}$칸이 남는다. 이 자리는 나 반을 시계 방향으로 $${right}$칸 돌린 위치이다.${anticlockwise ? ` 시계 반대 방향으로는 $${cells}-${right}=${shift}$칸을 돌린다.` : ""}`
        : `가 반 관찰의 처음 $${overlap}$칸이 겹치면 나 반 관찰에서 맨 위 눈금보다 앞쪽에 $${sizeB}-${overlap}=${left}$칸이 놓인다. 시계 반대 방향으로 $${left}$칸 돌린 위치는 시계 방향으로 $${cells}-${left}=${clockwise}$칸 돌린 위치와 같다.`;
    return {
      shift,
      count,
      work: [
        work,
        `나 반 관찰은 $${clockwise}+1=${clockwise + 1}$번째 칸에서 시작한다. $${cells}$번째 다음은 다시 첫 칸이므로 관찰은 ${endOfRun(clockwise, observation)} 칸까지, 그다음 ${reverse ? "제작" : "실험"}은 ${endOfRun(firstEnd, middle)} 칸까지이다. 나머지 ${reverse ? "실험" : "제작"}은 ${endOfRun(secondEnd, upper.sizes[2])} 칸까지이다.`,
        ...results.map((r) => r.text),
        `따라서 ${direction}으로 $${shift}$칸 돌리면 같은 활동끼리 겹치는 곳은 $${results.map((r) => r.count).join("+")}=${count}$칸이다.`,
      ],
    };
  });
  const [winner, loser] = [...choices].sort((x, y) =>
    most ? y.count - x.count : x.count - y.count,
  );
  const goal = most ? "가장 많을" : "가장 적을";
  const answer = `같은 활동이 겹친 곳 $${winner.count}$칸, 돌린 칸 수 $${winner.shift}$칸`;
  return printed({
    parameters: {
      cells,
      a,
      firstShown,
      b,
      secondShown,
      combined,
      reverse,
      anticlockwise,
      overlap,
      most,
    },
    branch: `${reverse ? "나머지 순서 반대" : "같은 순서"} ${anticlockwise ? "시계 반대 방향" : "시계 방향"}`,
    content: `두 반의 희망 활동을 크기가 같은 원그래프로 그렸다. 각각 둘레를 똑같이 $${cells}$칸으로 나누고 맨 위 눈금부터 시계 방향으로 활동마다 한 조각씩 그렸다. ${lower.given} ${upper.given}\n\n중심과 맨 위 눈금을 맞춰 포갠 뒤 나 반의 원그래프만 ${direction}으로 한 칸씩 한 바퀴 미만 돌렸다. 두 반의 관찰끼리 겹친 곳은 $${overlap}$칸이다. 같은 활동끼리 겹친 칸 수의 합이 ${goal} 때 그 합과 돌린 칸 수를 모두 구하고, 다른 경우가 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `돌릴 수 있는 자리는 관찰 조각이 어디에서 겹치는지로 좁힐 수 있다. 먼저 두 원그래프에서 쓸 공통 눈금 한 칸의 비율은 $100\\%\\div${cells}=${tick}\\%$이다.`,
      lower.text,
      upper.text,
      `가 반의 맨 위 눈금부터 시계 방향으로 칸에 $1$부터 $${cells}$까지 번호를 붙인다. 가 반 관찰은 $1$번째부터 $${sizeA}$번째까지이고 실험은 그다음 칸부터 $${sizeA}+${lower.sizes[1]}=${sizeA + lower.sizes[1]}$번째까지이다. 그 뒤부터 마지막 칸까지는 제작이다. 겹친 $${overlap}$칸은 $${sizeA}$칸과 $${sizeB}$칸보다 모두 적으므로 어느 관찰 조각도 다른 쪽에 전부 들어 있지 않다.`,
      `나 반 관찰 중 가 반 관찰 밖에 있는 부분은 $${sizeB}-${overlap}=${left}$칸이다. 양 끝에 따로 겹치려면 가 반 관찰 밖의 $${cells}-${sizeA}=${cells - sizeA}$칸을 모두 지나야 하지만 $${left}<${cells - sizeA}$이다. 따라서 겹친 부분은 가 반 관찰의 끝쪽 또는 처음에 붙은 한 덩어리이다.`,
      ...choices.flatMap((t) => t.work),
      `두 위치 모두 관찰끼리 정확히 $${overlap}$칸이 겹치며 한 바퀴보다 적게 돌렸다. $${winner.count}${most ? ">" : "<"}${loser.count}$이므로 ${goal} 때의 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `눈금 한 칸이 $${tick}\\%$임을 구하고 두 반의 조각을 그린 순서로 각각 $${lower.sizes.join(", ")}$칸과 $${upper.sizes.join(", ")}$칸으로 바꾼다.`,
        partial: `한 칸의 비율 $${tick}\\%$로 관찰 두 조각의 칸 수 $${sizeA}$, $${sizeB}$를 구한다.`,
        alternative: `전체 $${cells}$칸을 기준으로 각 비율을 곱해 칸을 배정하고 남은 칸으로 각 반의 마지막 조각을 정한다.`,
        error: `가 반 관찰의 $${a}\\%$를 $${a}$칸으로 읽어 원 전체의 칸 수를 무시한다.`,
      },
      {
        full: `완전히 들어가는 경우와 양 끝에 걸치는 경우를 실제 칸 수로 제외하고 ${direction}으로 $${choices[0].shift}$칸, $${choices[1].shift}$칸 돌린 두 위치를 복원한다.`,
        partial: `관찰이 끝에서 $${overlap}$칸 겹치는 위치 하나만 찾는다.`,
        alternative: `맨 위에서 나 반을 ${direction}으로 $1$칸부터 $${cells - 1}$칸까지 차례로 돌리며 관찰이 $${overlap}$칸 겹치는 두 자리만 남긴다.`,
        error: `맨 위 눈금을 지나 이어지는 나 반 관찰 조각을 잘라 버리고 $${choices[1].shift}$칸 돌린 경우를 빠뜨린다.`,
      },
      {
        full: `두 자리에서 실험과 제작의 위치까지 확인하여 합 $${choices[0].count}$칸과 $${choices[1].count}$칸을 비교하고 ${goal} 때의 회전을 정한다.`,
        partial: `$${winner.shift}$칸 돌렸을 때 같은 활동이 $${winner.count}$칸 겹침을 확인하나 다른 자리에서는 세지 않는다.`,
        alternative: `겹치지 않은 칸을 각각 $${cells - choices[0].count}$칸, $${cells - choices[1].count}$칸으로 세어 전체 $${cells}$칸에서 뺀 뒤 두 합을 비교한다.`,
        error: `관찰이 $${overlap}$칸 겹치는 두 경우 모두 실험과 제작까지 합해 $${loser.count}$칸이라고 단정한다.`,
      },
    ],
  });
}

export const rotatingDiscs: ReasoningFamily = {
  id: "reasoning-g6-bridge-rotating-discs",
  grade: "초6",
  difficulty: "심화상",
  section: "1-5-4 원그래프로 나타내기",
  title: "포갠 원그래프에서 같은 활동이 겹치는 자리",
  insight:
    "원그래프의 비율을 칸 수로 바꾸어 처음 눈금을 지나 이어지는 두 가지 위치를 빠짐없이 찾고, 다른 조각의 순서와 돌리는 방향을 함께 따져야 한다.",
  cases: discs.map(rotation),
  solve(content, figure) {
    const [n, p, clueA, q, middle, last, r, clueB, s, dir, o, goal] =
      readPrompt(
        content,
        /^두 반의 희망 활동을 크기가 같은 원그래프로 그렸다\. 각각 둘레를 똑같이 \$([1-9]\d{1,2})\$칸으로 나누고 맨 위 눈금부터 시계 방향으로 활동마다 한 조각씩 그렸다\. 가 반은 관찰, 실험, 제작 순서로 그렸고 관찰은 \$([1-9]\d?)\\%\$, (실험은|관찰과 실험을 합하면) \$([1-9]\d?)\\%\$이다\. 나 반은 관찰, (실험|제작), (제작|실험) 순서로 그렸고 관찰은 \$([1-9]\d?)\\%\$, (실험은|제작은|관찰과 실험을 합하면|관찰과 제작을 합하면) \$([1-9]\d?)\\%\$이다\.\n\n중심과 맨 위 눈금을 맞춰 포갠 뒤 나 반의 원그래프만 (시계 방향|시계 반대 방향)으로 한 칸씩 한 바퀴 미만 돌렸다\. 두 반의 관찰끼리 겹친 곳은 \$([1-9]\d?)\$칸이다\. 같은 활동끼리 겹친 칸 수의 합이 (가장 많을|가장 적을) 때 그 합과 돌린 칸 수를 모두 구하고, 다른 경우가 없는 이유를 설명하시오\.$/,
        figure,
      );
    if (middle === last || !clueB.includes(middle))
      throw Error("활동의 순서를 확인하세요.");
    function fill(
      first: string,
      second: string,
      clue: string,
      next: string,
      final: string,
    ) {
      const sizes = [
        (+first * +n) / 100,
        (+second * +n) / 100 -
          (clue.startsWith("관찰") ? (+first * +n) / 100 : 0),
      ];
      sizes.push(+n - sizes[0] - sizes[1]);
      if (sizes.some((x) => !Number.isInteger(x) || x <= 0))
        throw Error("눈금에 맞는 조각이 아닙니다.");
      return sizes.flatMap((v, i) =>
        Array<string>(v).fill(["관찰", next, final][i]),
      );
    }
    const fixed = fill(p, q, clueA, "실험", "제작");
    const moving = fill(r, s, clueB, middle, last);
    let best = -1;
    const hits: string[] = [];
    for (let t = 1; t < +n; t++) {
      if (dir === "시계 방향") moving.unshift(moving.pop()!);
      else moving.push(moving.shift()!);
      let total = 0,
        observed = 0;
      for (let i = 0; i < fixed.length; i++) {
        if (fixed[i] !== moving[i]) continue;
        total++;
        if (fixed[i] === "관찰") observed++;
      }
      if (observed !== +o) continue;
      if (best >= 0 && (goal === "가장 많을" ? total < best : total > best))
        continue;
      if (total !== best) {
        best = total;
        hits.length = 0;
      }
      hits.push(`$${t}$칸`);
    }
    return `같은 활동이 겹친 곳 $${best}$칸, 돌린 칸 수 ${requireResults(hits).join(", ")}`;
  },
};
