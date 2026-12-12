import type { ReasoningCase, ReasoningFamily } from "../types";
import { numbers, range, readPrompt, requireResults } from "./shared";

type Rows = readonly (readonly number[])[];
type Row = readonly number[];
type Board = readonly [number, Row, Row] | readonly [number, Row, Row, Row];

function describe(rows: Rows) {
  const labels =
    rows.length === 2 ? ["윗줄", "아랫줄"] : ["윗줄", "가운데 줄", "아랫줄"];
  return rows
    .flatMap((row, i) =>
      row.length ? [`${labels[i]} $${row.join(", ")}$번`] : [],
    )
    .join(", ");
}

function answerText(count: number, ways: Rows[]) {
  if (count === 0) return "$0$칸";
  return `$${count}$칸 ${ways.map((rows) => `(${describe(rows)})`).join(" 또는 ")}`;
}

function writePattern([width, ...rows]: Board): ReasoningCase {
  const three = rows.length === 3;
  const start = Math.max(...rows.flat()) + 1;
  const end = Math.min(...rows.flat()) + width;
  // The top and bottom rows both have ink, so only the horizontal
  // coordinate of the centre is free. Each unpaired square forces one fill.
  const trials = range(start, end).map((sum) => {
    const targets = rows.map((_, i) =>
      rows[rows.length - 1 - i].map((column) => sum - column).reverse(),
    );
    const fill = targets.map((row, i) =>
      row.filter((column) => !rows[i].includes(column)),
    );
    const count = fill.flat().length;
    const fixed =
      three && rows[1].includes(sum / 2)
        ? `가운데 줄 $${sum / 2}$번은 제자리로 돌아온다. `
        : "";
    const missing =
      count === rows.flat().length
        ? "모두 빈칸이다."
        : `이 중 빈칸은 ${describe(fill)} 칸이다.`;
    const detail = `합이 $${sum}$이면 짝의 자리는 ${describe(targets)} 칸이다. ${fixed}${missing} 따라서 $${fill.map((row) => row.length).join("+")}=${count}$칸을 더 칠해야 한다.`;
    return { sum, fill, count, detail };
  });
  const least = Math.min(...trials.map((t) => t.count));
  const best = trials.filter((t) => t.count === least);
  const sums = numbers(best.map((t) => t.sum));
  const answer = answerText(
    least,
    best.map((t) => t.fill),
  );
  const example = best[0];
  const top = rows[0][0];
  const inPlace = three && rows[1].includes(example.sum / 2);
  const checks = best.map(({ sum, fill }) => {
    const final = rows.map((row, i) =>
      [...row, ...fill[i]].sort((a, b) => a - b),
    );
    const verify = (a: number[], b: number[], limit: number) =>
      `$${a
        .slice(0, limit)
        .map((c, i) => `${c}+${b[b.length - 1 - i]}`)
        .join("=")}=${sum}$`;
    const outer = verify(final[0], final[final.length - 1], final[0].length);
    const centre = three
      ? ` 가운데 줄의 양 끝에서부터 안쪽으로 짝지어도 ${verify(final[1], final[1], Math.ceil(final[1].length / 2))}이다.`
      : "";
    return `합이 $${sum}$일 때 빈 짝을 채운 뒤 윗줄은 왼쪽부터, 아랫줄은 오른쪽부터 짝지으면 ${outer}이다.${centre} 모든 짝의 한가운데가 같으므로 무늬를 반 바퀴 돌리면 꼭 겹친다.`;
  });
  const counts = numbers(
    trials.map((t) => t.count),
    "칸",
  );
  const centre = trials.find((t) => t.sum === width + 1)!;

  return {
    parameters: { width, rows },
    branch: three ? "middle-row" : "paired-rows",
    content: `한 줄에 $${width}$칸씩 ${three ? "세" : "두"} 줄인 모눈종이가 있어요. 각 줄에서 맨 왼쪽 칸이 $1$번이고 오른쪽으로 갈수록 번호가 하나씩 커져요. ${describe(rows)} 칸만 칠해져 있어요.\n\n칠한 칸을 지우지 않고 이 종이 안에서 색칠한 무늬를 점대칭도형으로 만들려고 해요. 대칭의 중심은 자유롭게 정할 수 있어요. 최소 몇 칸을 더 칠해야 할까요? 그때 더 칠할 칸을 줄과 번호로 나타내어 모든 방법을 찾고, 왜 그것이 전부인지 설명하세요.`,
    answer,
    steps: [
      `칠해진 무늬의 맨 위와 맨 아래는 반 바퀴 돌리면 서로 바뀐다. 윗줄과 아랫줄에 이미 칠한 칸이 있으므로 윗줄의 짝은 반드시 아랫줄에 있다.${three ? " 가운데 줄의 칸은 같은 줄 안에서 짝을 이룬다." : ""}`,
      `짝인 두 칸의 한가운데가 늘 대칭의 중심이다. 어떤 칸의 바로 오른쪽 칸은 그 짝의 바로 왼쪽 칸에 대응한다. 한쪽 번호가 하나 커질 때 다른 쪽은 하나 작아지므로 두 번호의 합은 일정하다.${three ? " 가운데 줄에서 제자리로 돌아오는 칸은 자기 번호를 두 번 더한다." : ""}`,
      `처음 칠한 칸 중 맨 오른쪽 $${start - 1}$번의 짝은 $1$번보다 왼쪽일 수 없으므로 합은 $${start - 1}+1=${start}$ 이상이다. 맨 왼쪽 $${end - width}$번의 짝은 $${width}$번보다 오른쪽일 수 없으므로 합은 $${end - width}+${width}=${end}$ 이하이다.`,
      `이 범위에서 합을 정하면 양 끝 칸의 짝과 그 사이 칸들의 짝이 모두 종이 안에 들어온다. 짝의 번호는 정한 합에서 원래 번호를 빼서 구한다. 예를 들어 합이 $${example.sum}$이면 윗줄 $${top}$번의 짝은 아랫줄 $${example.sum}-${top}=${example.sum - top}$번이다.`,
      "칠한 칸을 지울 수 없으므로 짝이 빈칸이면 반드시 채워야 한다. 서로 다른 칸은 반 바퀴 돌려도 서로 다른 자리로 가므로 같은 빈칸을 두 번 셀 일이 없다. 윗줄부터 더 칠할 칸 수를 세어 더한다.",
      ...trials.map((t) => t.detail),
      `필요한 칸 수는 차례로 ${counts}이다. 합이 ${sums}일 때만 $${least}$칸으로 가장 적다. 새로 칠한 칸의 짝은 원래 칠해진 칸이므로 더 칠할 필요가 없다.`,
      ...checks,
      `가능한 합을 모두 확인했고 각 합에서 꼭 채울 자리는 정해져 있다. 따라서 정답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `반 바퀴 돌렸을 때 짝인 두 칸의 번호의 합이 일정한 이유와 그 합이 $${start}$ 이상 $${end}$ 이하인 이유를 밝혔다.`,
        partial: `반 바퀴 돌리면 윗줄 $${top}$번의 짝은 아랫줄에 있어야 함을 설명했다.`,
        alternative: `$${start - 1}$번 칸의 짝이 될 수 있는 칸을 왼쪽부터 짚고, $${end - width}$번 칸의 짝이 종이 밖으로 나가는 순간 멈춰 가능한 중심을 모두 찾았다.`,
        error: `합이 $${end + 1}$이면 $${end - width}$번의 짝이 종이 밖 $${width + 1}$번인데도 가능한 중심으로 보았다.`,
      },
      {
        full: `합이 $${start}$부터 $${end}$까지일 때 이미 짝인 칸을 제외하고 필요한 칸 수를 ${counts}으로 구했다.`,
        partial: `합이 $${example.sum}$일 때 ${describe(example.fill)} 칸을 더 칠하면 된다고 보였다.`,
        alternative: `각 중심에서 이미 짝이 맞는 칸을 세어 처음에 칠한 $${rows.flat().length}$칸에서 뺐다. 합이 $${example.sum}$일 때는 $${rows.flat().length}-${rows.flat().length - least}=${least}$칸이다.`,
        error: inPlace
          ? `가운데 줄 $${example.sum / 2}$번이 제자리로 돌아오는데도 짝을 하나 더 칠해야 한다고 했다.`
          : `이미 짝인 두 칸까지 각각 새로 한 칸씩 필요하다고 세어 합이 $${example.sum}$일 때도 $${least}$칸보다 많이 잡았다.`,
      },
      {
        full: `합이 ${sums}일 때의 방법을 모두 제시하고, 빈 짝을 반드시 채워야 하며 그것만으로도 충분하므로 최솟값이 $${least}$칸임을 설명했다.`,
        partial: `각 중심에서 필요한 칸 수를 비교하여 가장 작은 값 $${least}$칸을 찾았다.`,
        alternative: `완성한 무늬가 꼭 맞게 들어갈 직사각형을 모두 고른 뒤, 첫 칸부터 읽은 색과 끝 칸부터 거꾸로 읽은 색이 같으려면 적어도 $${least}$칸을 더 칠해야 함을 보였다.`,
        error:
          centre.count === least
            ? `종이 한가운데를 중심으로 한 방법만 써서 합이 $${best.find((t) => t.sum !== centre.sum)!.sum}$일 때도 $${least}$칸이면 된다는 점을 놓쳤다.`
            : `종이 한가운데만 중심으로 삼아 $${centre.count}$칸이 최소라고 했다.`,
      },
    ],
  };
}

// Try every tight bounding rectangle for the completed pattern. Its row-major
// bitmap must equal its reversal. Compare bits, without computing column sums.
const solve: ReasoningFamily["solve"] = (content, figure) => {
  const [size, lines, top, middle, bottom] = readPrompt(
    content,
    /^한 줄에 \$([1-9]\d?)\$칸씩 (두|세) 줄인 모눈종이가 있어요\. 각 줄에서 맨 왼쪽 칸이 \$1\$번이고 오른쪽으로 갈수록 번호가 하나씩 커져요\. 윗줄 \$([1-9]\d?(?:, [1-9]\d?)*)\$번, (?:가운데 줄 \$([1-9]\d?(?:, [1-9]\d?)*)\$번, )?아랫줄 \$([1-9]\d?(?:, [1-9]\d?)*)\$번 칸만 칠해져 있어요\.\n\n칠한 칸을 지우지 않고 이 종이 안에서 색칠한 무늬를 점대칭도형으로 만들려고 해요\. 대칭의 중심은 자유롭게 정할 수 있어요\. 최소 몇 칸을 더 칠해야 할까요\? 그때 더 칠할 칸을 줄과 번호로 나타내어 모든 방법을 찾고, 왜 그것이 전부인지 설명하세요\.$/,
    figure,
  );
  const width = Number(size);
  const ink = [top, middle, bottom]
    .filter(Boolean)
    .map((line) => line.split(", ").map(Number));
  if (
    ink.length !== (lines === "두" ? 2 : 3) ||
    ink.some((row) =>
      row.some((c, i) => c > width || (i > 0 && c <= row[i - 1])),
    )
  ) {
    throw new Error("줄 수나 칸 번호가 맞지 않습니다.");
  }
  const leftEdge = Math.min(...ink.flat());
  const rightEdge = Math.max(...ink.flat());
  let minimum = Infinity;
  const ways: Rows[] = [];
  for (let left = 1; left <= leftEdge; left++) {
    for (let right = rightEdge; right <= width; right++) {
      // Two wholly new outer columns would pair only with one another.
      if (left < leftEdge && right > rightEdge) continue;
      const span = right - left + 1;
      const bits = ink.flatMap((row) =>
        Array.from({ length: span }, (_, i) => row.includes(left + i)),
      );
      const additions = ink.map(() => [] as number[]);
      let count = 0;
      bits.forEach((on, i) => {
        if (!on && bits[bits.length - 1 - i]) {
          additions[Math.floor(i / span)].push(left + (i % span));
          count++;
        }
      });
      if (count < minimum) {
        minimum = count;
        ways.length = 0;
      }
      if (count === minimum) ways.push(additions);
    }
  }
  return answerText(minimum, requireResults(ways));
};

const boards: readonly Board[] = [
  [10, [3, 6, 8], [2, 5, 7]],
  [8, [5, 7, 8], [4, 6, 7]],
  [9, [7, 8], [4, 5, 6, 7]],
  [11, [4, 5, 8], [2, 3, 6, 9]],
  [10, [8, 9, 10], [4, 6, 7, 8]],
  [11, [7, 9, 11], [6, 7, 9, 11]],
  [9, [5, 6, 9], [4, 5, 8, 9]],
  [11, [5, 6, 7, 11], [4, 6, 10, 11]],
  [10, [5, 7, 9], [5, 10], [4, 6, 8]],
  [10, [8, 10], [7, 9], [8, 10]],
  [7, [4, 7], [4, 6, 7], [4, 6]],
  [10, [8, 10], [5, 6, 8], [6, 8]],
  [11, [4, 8], [6, 11], [7, 9]],
  [9, [4, 8], [5, 6, 8], [6, 8]],
  [11, [2, 7], [5, 6, 9], [5, 8]],
  [11, [5, 6, 9], [4, 8, 9], [8, 9]],
];

export const halfTurn: ReasoningFamily = {
  id: "reasoning-g5-half-turn",
  grade: "초5",
  section: "2-3-4 점대칭도형과 그 성질 알아보기",
  title: "모눈종이에 남은 무늬",
  difficulty: "심화상",
  insight:
    "종이의 중심에 한정하지 않고 가능한 대칭의 중심을 찾아, 이미 서로 겹치는 칸과 제자리로 돌아오는 칸을 구별하여 최소로 채울 칸을 모두 결정한다.",
  cases: boards.map(writePattern),
  solve,
};
