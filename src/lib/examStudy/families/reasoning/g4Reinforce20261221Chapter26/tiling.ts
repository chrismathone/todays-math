import {
  col,
  family,
  list,
  m,
  only,
  range,
  requireCondition,
  result,
  write,
} from "./shared";

const oneDirection = family({
  key: "one-direction-strip-tiling",
  lesson: 4,
  difficulty: "심화하",
  title: "같은 방향의 띠로 빈틈없이 덮기",
  insight:
    "놓는 방향마다 한 행이나 한 열이 따로 채워져야 하므로, 나머지가 있는 방향을 가린다.",
  prerequisites: ["e4-1-3-5-c1", "e4-1-3-6-c2"],
  prompt:
    "모눈판의 가로는 $@$칸, 세로는 $@$칸이다. 모눈 $@$칸을 한 줄로 이은 띠 조각으로 판을 빈틈도 겹침도 없이 덮는다. 조각을 자르거나 판 밖으로 내밀 수 없고, 모든 조각의 긴 쪽은 같은 방향을 향해야 한다. 가로와 세로 중 어느 방향으로 두어야 하는지와 필요한 조각 수를 구하시오.",
  editions: [
    [9, 8, 3],
    [8, 10, 5],
    [12, 9, 4],
    [10, 12, 3],
  ],
  explain([w, h, length]) {
    const horizontal = w % length === 0;
    const direction = horizontal ? "가로" : "세로";
    const per = (horizontal ? w : h) / length;
    const lines = horizontal ? h : w;
    const count = per * lines;
    return write(
      `${direction}, ${m(count)}개`,
      "띠 조각을 가로로 놓으면 행마다 따로 채워야 한다. 세로로 놓으면 열마다 따로 채워야 한다.",
      [
        `가로로 놓을 때 한 행의 ${m(w)}칸을 ${m(length)}칸씩 덮으면 몫은 ${m(Math.floor(w / length))}, 나머지는 ${m(w % length)}이다. 따라서 가로로는 ${horizontal ? "빈틈없이 덮을 수 있다" : "행마다 빈칸이 남는다"}.`,
        "가로로 한 행을 채우는 나눗셈을 했다.",
        "한 행의 왼쪽부터 조각을 직접 놓아 확인해도 된다.",
        "모눈판의 모든 칸을 한꺼번에 나누어 가로 방향을 정했다.",
      ],
      [
        `세로로 놓을 때는 한 열의 ${m(h)}칸을 덮는다. ${m(length)}칸씩 나누면 몫은 ${m(Math.floor(h / length))}, 나머지는 ${m(h % length)}이다. 따라서 세로로는 ${horizontal ? "열마다 빈칸이 남는다" : "빈틈없이 덮을 수 있다"}.`,
        "세로에서 행 대신 열을 보았다.",
        "한 열의 위쪽부터 조각을 놓아 확인해도 된다.",
        "세로로 놓는데 가로 칸 수를 나누었다.",
      ],
      [
        `${direction}로 두면 한 ${horizontal ? "행" : "열"}에 ${m(per)}개씩 ${m(lines)}줄을 덮을 수 있어 필요한 조각은 ${m(`${per}\\times${lines}=${count}`)}개이다.`,
        "나누어떨어지는 방향을 골랐다.",
        "각 행이나 열의 조각 수를 더해도 된다.",
        "한 줄에 필요한 조각 수만 답했다.",
      ],
      `따라서 ${direction} 방향으로 조각 ${m(count)}개를 놓는다.`,
    );
  },
  check([w, h, length]) {
    const candidate = only(
      [
        { side: w, direction: "가로" },
        { side: h, direction: "세로" },
      ].filter(({ side }) =>
        range(1, side).some((count) => count * length === side),
      ),
    );
    const n = (w * h) / length;
    return [
      `${candidate.direction}, ${m(n)}개`,
      m(w % length),
      m(h % length),
      result(n),
    ];
  },
});

const rotated = family({
  key: "half-turn-board-coverage",
  lesson: 4,
  difficulty: "심화하",
  title: "반 바퀴 돌려 덧놓은 조각의 빈칸과 겹치는 칸",
  insight:
    "반 바퀴 돌리면 위아래와 좌우가 함께 바뀌므로, 각 행의 양 끝에서 차지한 길이를 비교한다.",
  prerequisites: ["e4-1-4-4-c2", "e4-2-6-1-c1"],
  prompt:
    "가로 $@$칸, 세로 $3$칸인 모눈판이 있다. 종이 조각 가는 위 행, 가운데 행, 아래 행의 왼쪽 끝에서 각각 $@$칸, $@$칸, $@$칸을 빈틈없이 차지한다. 같은 조각을 하나 더 만들어 같은 자리에 포갠 뒤, 위에 있는 조각만 모눈판 한가운데를 중심으로 반 바퀴 돌렸다. 조각이 한 장도 없는 칸 수와 두 장이 겹친 칸 수를 각각 구하시오.",
  editions: [
    [9, 3, 3, 4],
    [10, 4, 5, 5],
    [10, 3, 6, 5],
    [12, 8, 7, 6],
  ],
  explain([w, a, b, c]) {
    const totals = [a + c, b + b, c + a];
    const blank = totals.map((sum) => Math.max(0, w - sum));
    const overlap = totals.map((sum) => Math.max(0, sum - w));
    const empty = blank.reduce((sum, v) => sum + v);
    const double = overlap.reduce((sum, v) => sum + v);
    const answer = `빈칸 ${m(empty)}개, 겹친 칸 ${m(double)}개`;
    return write(
      answer,
      "처음 조각은 각 행 왼쪽 끝에 붙어 있다. 반 바퀴 돌린 조각은 각 행 오른쪽 끝에 붙으므로 두 조각 사이에 빈칸이 생기는지, 맞닿거나 겹치는지 비교할 수 있다.",
      [
        `반 바퀴 돌리면 위 행과 아래 행은 서로 바뀌고 가운데 행은 그대로이다. 따라서 오른쪽 끝에서 위, 가운데, 아래에 차례로 ${list([c, b, a])}칸을 채운다.`,
        "위 행과 아래 행을 바꾸었다.",
        "각 칸의 반대편 위치를 모눈에서 찾는 방법도 된다.",
        "위아래만 바꾸고 오른쪽으로 옮기지 않았다.",
      ],
      [
        `겹치는 칸을 한 번씩 더 세어 행별 두 길이를 합하면 ${m(`${a}+${c}=${totals[0]}`)}, ${m(`${b}+${b}=${totals[1]}`)}, ${m(`${c}+${a}=${totals[2]}`)}칸이다. ${m(w)}칸보다 모자라면 가운데가 비고, 넘으면 그만큼 포개진다.`,
        "각 행에서 두 조각의 길이를 더했다.",
        "행별로 왼쪽과 오른쪽을 다른 표시로 칠해도 된다.",
        "판 전체 길이와 세 행의 합을 비교했다.",
      ],
      [
        `위, 가운데, 아래의 빈칸은 차례로 ${list(blank)}개이고, 겹친 칸은 ${list(overlap)}개이다. 따라서 빈칸은 ${m(`${blank.join("+")}=${empty}`)}개, 겹친 칸은 ${m(`${overlap.join("+")}=${double}`)}개이다.`,
        "각 행에서 빈칸과 겹친 칸을 따로 구했다.",
        "두 색 가운데 칠하지 않은 곳과 두 색인 곳을 세어도 된다.",
        "한 행의 빈칸으로 다른 행의 겹친 칸을 지웠다.",
      ],
      `따라서 답은 ${answer}이다.`,
    );
  },
  check([w, a, b, c]) {
    const original = [a, b, c].flatMap((len, r) =>
      range(1, len).map((x) => [r, x]),
    );
    const first = new Set(original.map((cell) => cell.join(",")));
    const second = new Set(
      original.map(([r, x]) => [2 - r, w + 1 - x].join(",")),
    );
    let vacant = 0;
    let double = 0;
    for (const r of range(0, 2))
      for (const x of range(1, w)) {
        const key = [r, x].join(",");
        if (!first.has(key) && !second.has(key)) vacant++;
        if (first.has(key) && second.has(key)) double++;
      }
    return [
      `빈칸 ${m(vacant)}개, 겹친 칸 ${m(double)}개`,
      list([c, b, a]),
      m(w),
      [result(vacant), result(double)],
    ];
  },
});

const colorHole = family({
  key: "checkerboard-missing-cell",
  lesson: 4,
  difficulty: "심화중",
  title: "두 후보 중 짝으로 덮을 수 있는 구멍",
  insight:
    "한 조각은 두 색을 하나씩 덮는다는 사실로 후보를 거른 뒤, 실제로 덮는 배치를 만들어 가능성을 증명한다.",
  prerequisites: ["e4-1-6-1-c1", "e3-1-3-1-c7"],
  prompt:
    "가로 $@$칸, 세로 $3$칸인 모눈판에서 위 행의 왼쪽부터 $@$번째 칸이나 $@$번째 칸 중 한 곳을 잘라 낸다. 서로 이웃한 두 칸을 한 줄로 붙인 조각으로 나머지를 빈틈도 겹침도 없이 덮으려 한다. 조각은 가로나 세로로 놓을 수 있다. 어느 칸을 잘라 내야 하는지, 그때 필요한 조각 수와 실제로 덮을 수 있는 배치를 설명하시오.",
  editions: [
    [5, 2, 3],
    [7, 3, 6],
    [9, 4, 7],
    [11, 5, 8],
  ],
  explain([w, a, b]) {
    const hole = a % 2 === 1 ? a : b;
    const other = a + b - hole;
    const count = (3 * w - 1) / 2;
    const answer = `${col(hole)}, 조각 ${m(count)}개`;
    return write(
      answer,
      "왼쪽 위를 흰색으로 칠하고 변을 맞댄 칸끼리 색이 다르도록 흰색과 검은색을 번갈아 칠한다. 조각 한 개는 이웃한 두 칸을 덮으므로 흰색과 검은색을 한 칸씩 덮는다.",
      [
        `가로 칸 수가 ${m(w)}로 홀수라 위 행과 아래 행에는 흰색이 한 칸씩 더 많고, 검은색으로 시작하는 가운데 행에는 검은색이 한 칸 더 많다. 세 행을 합하면 흰색이 한 칸 더 많다.`,
        "한 행에서 두 색의 수가 같지 않음을 찾았다.",
        "판에서 두 색 칸을 직접 세어도 된다.",
        "세 행이 모두 흰색으로 시작한다고 보았다.",
      ],
      [
        `따라서 흰 칸을 잘라 내야 두 색의 수가 같아진다. 위 행의 ${col(hole)}은 홀수 번째여서 흰색이다. ${col(other)}은 검은색이라 잘라 내면 흰색이 두 칸 더 많아져 덮을 수 없다.`,
        "흰색을 잘라 내야 함을 설명했다.",
        "검은색을 잘랐을 때 짝 없는 흰 칸 두 개를 찾아도 된다.",
        "수가 더 적은 검은색을 잘라 내야 한다고 보았다.",
      ],
      [
        `${col(hole)}을 빼면 위 행의 왼쪽에 ${m(hole - 1)}칸, 오른쪽에 ${m(w - hole)}칸이 남는다. 두 수 모두 짝수이므로 위 행은 가로로 덮고, 남은 두 행은 열마다 세로로 묶어 덮는다. 남은 ${m(`3\\times${w}-1=${3 * w - 1}`)}칸을 두 칸씩 덮어 ${m(`${3 * w - 1}\\div2=${count}`)}개를 쓴다.`,
        "위 행 양쪽과 두 아래 행을 따로 덮을 수 있음을 밝혔다.",
        "모눈판에 실제 조각 자리를 그려 표시해도 된다.",
        "두 색의 수가 같다는 것만으로 실제 배치는 확인하지 않았다.",
      ],
      `따라서 위 행의 ${col(hole)}을 잘라 내고 조각 ${m(count)}개를 쓴다.`,
    );
  },
  check([w, a, b]) {
    function canCover(hole: number) {
      const cells = new Set(
        range(0, 3 * w - 1).filter((id) => id !== hole - 1),
      );
      const place = (): boolean => {
        if (cells.size === 0) return true;
        const first = Math.min(...cells);
        const partners = [
          first + w,
          ...(first % w === w - 1 ? [] : [first + 1]),
        ];
        for (const second of partners) {
          if (!cells.has(second)) continue;
          cells.delete(first);
          cells.delete(second);
          if (place()) return true;
          cells.add(first);
          cells.add(second);
        }
        return false;
      };
      return place();
    }
    const hole = only([a, b].filter(canCover));
    const count = (3 * w - 1) / 2;
    return [
      `${col(hole)}, 조각 ${m(count)}개`,
      "흰색이 한 칸 더",
      col(hole),
      [m(hole - 1), m(w - hole), result(count)],
    ];
  },
});

const labels = ["가", "나", "다", "라", "마"];
const orderText = (order: readonly number[]) =>
  order.map((i) => labels[i]).join(", ");
const cornerFit = family({
  key: "flush-corner-tile-order",
  lesson: 4,
  difficulty: "심화중",
  title: "맞댄 모서리 길이로 고르는 네 조각",
  insight:
    "직각 네 개로 한 바퀴가 차지만, 맞댄 변의 길이도 차례대로 같아야 하므로 배치 순서를 걸러 낸다.",
  prerequisites: ["e4-1-2-2-c2", "e3-1-2-4-c1"],
  prompt:
    "직사각형 조각 다섯 개 중 네 개를 골라 각 조각의 표시한 직각 꼭짓점을 한 점에 모은다. 각 꼭짓점에서 직각을 이루는 두 변의 길이를 시계 방향의 첫째, 둘째 순서로 쓰면 단위 센티미터로 가는 $(@,@)$, 나는 $(@,@)$, 다는 $(@,@)$, 라는 $(@,@)$, 마는 $(@,@)$이다. 조각을 돌려 놓을 수 있고 뒤집을 수는 없다. 한 점 둘레에 빈틈과 겹침 없이 놓고, 이웃한 조각끼리 맞댄 두 변은 끝까지 포개져야 한다. 가에서 시작하여 시계 방향의 조각 순서를 구하시오.",
  editions: [
    [2, 3, 3, 5, 5, 4, 4, 2, 3, 4],
    [4, 6, 8, 4, 6, 9, 6, 8, 9, 8],
    [3, 7, 7, 5, 9, 3, 7, 9, 5, 9],
    [5, 8, 8, 11, 10, 5, 11, 10, 8, 10],
  ],
  explain(values) {
    const first = (i: number) => values[2 * i];
    const last = (i: number) => values[2 * i + 1];
    const others = range(1, 4);
    const starters = others.filter((i) => first(i) === last(0));
    const fourth = only(others.filter((i) => last(i) === first(0)));
    const paths = starters.flatMap((second) =>
      others
        .filter(
          (third) =>
            third !== second &&
            third !== fourth &&
            first(third) === last(second),
        )
        .map((third) => [second, third]),
    );
    const [second, third] = only(
      paths.filter(([, third]) => last(third) === first(fourth)),
    );
    const answer = orderText([0, second, third, fourth]);
    return write(
      answer,
      "네 조각의 표시한 각은 모두 직각이므로 시계 방향으로 맞대면 $90^\\circ\\times4=360^\\circ$가 된다. 다만 두 변의 전체를 포개려면 이웃끼리 닿는 변의 길이도 같아야 한다.",
      [
        `뒤집지 않으므로 앞 조각의 둘째 변을 뒷 조각의 첫째 변에 맞댄다. 가의 둘째 변이 ${m(last(0))}센티미터이므로 가 바로 다음에는 ${orderText(starters)} 중 하나를 놓는다.`,
        "변을 맞대는 순서를 확인했다.",
        "각 조각의 두 변에 방향을 적어 놓고 비교해도 된다.",
        "둘째 변끼리 맞대어 두었다.",
      ],
      [
        `맨 마지막 조각의 둘째 변은 가의 첫째 변과 같은 ${m(first(0))}센티미터여야 하므로 마지막은 ${labels[fourth]}이다. 따라서 셋째 조각의 둘째 변은 ${labels[fourth]}의 첫째 변과 같은 ${m(first(fourth))}센티미터여야 한다.`,
        "마지막 조각이 처음 조각에 맞아야 함을 확인했다.",
        "가에서 반시계 방향으로 이어지는 조각을 먼저 찾아도 된다.",
        "마지막 변이 가로 이어지는지 확인하지 않았다.",
      ],
      [
        `${starters
          .map((i) => {
            const fits = paths
              .filter(([second]) => i === second)
              .map(([, t]) => t);
            return `${labels[i]} 다음에는 첫째 변이 ${m(last(i))}센티미터인 다른 조각을 골라야 한다. ${fits.length ? `${orderText(fits)} 중 마지막 조각으로 이어지는 데 필요한 ${m(first(fourth))}센티미터를 둘째 변에 가진 조각만 된다.` : "남은 조각으로 셋째 자리를 채울 수 없다."}`;
          })
          .join(
            " ",
          )} 이를 통과하는 순서는 ${answer}이며 맞댄 길이는 차례로 ${list([last(0), last(second), last(third), last(fourth)])}센티미터이다.`,
        "둘째와 셋째 조각을 골라 이었다.",
        "가능한 순서를 모두 시도하고 이웃 변 길이를 검산해도 된다.",
        "중간 한 자리의 길이만 확인했다.",
      ],
      `따라서 ${answer} 순서로 네 조각을 놓는다.`,
    );
  },
  check(values) {
    const orders = range(1, 4).flatMap((a) =>
      range(1, 4).flatMap((b) => range(1, 4).map((c) => [0, a, b, c])),
    );
    const order = only(
      orders.filter(
        (p) =>
          new Set(p).size === 4 &&
          p.every((i, j) => values[2 * i + 1] === values[2 * p[(j + 1) % 4]]),
      ),
    );
    return [orderText(order), m(values[1]), labels[order[3]], orderText(order)];
  },
});

function strips(width: number): number[][] {
  if (width === 0) return [[]];
  return [2, 3].flatMap((size) =>
    size > width ? [] : strips(width - size).map((tail) => [size, ...tail]),
  );
}
function seams(sequence: number[]) {
  let sum = 0;
  return sequence.slice(0, -1).map((size) => (sum += size));
}
const stripPair = ([a, b]: number[][]) =>
  `위 ${m(`(${a.join(", ")})`)}, 아래 ${m(`(${b.join(", ")})`)}`;

const offsetSeams = family({
  key: "staggered-seam-strip-tiling",
  lesson: 4,
  difficulty: "심화상",
  title: "두 행의 맞댄 자리가 겹치지 않는 배치",
  insight:
    "행마다 사용할 조각의 순서를 만든 뒤 전체 재고와 첫 조각 조건을 적용하고, 맞댄 자리의 누적 길이가 같은 경우를 지운다.",
  prerequisites: ["e4-1-6-1-c2", "e3-1-3-2-c1"],
  prompt:
    "가로 $@$칸, 세로 $2$칸인 모눈판을 가로로 놓는 띠 조각으로 덮는다. 길이가 $2$칸인 조각 $@$개와 길이가 $3$칸인 조각 $@$개를 모두 쓴다. 위 행과 아래 행에는 두 길이의 조각이 각각 한 개 이상 들어가고, 맨 왼쪽에서는 위 행 조각이 아래 행 조각보다 길다. 판의 양 끝을 빼고 위 행의 두 조각이 맞닿는 세로선과 아래 행의 두 조각이 맞닿는 세로선이 같으면 안 된다. 두 행을 왼쪽부터 채우는 조각 길이의 순서를 모두 구하시오.",
  editions: [
    [7, 4, 2],
    [8, 2, 4],
    [10, 4, 4],
    [11, 5, 4],
  ],
  explain([width, twos, threes]) {
    const plans = strips(width).filter(
      (sequence) => new Set(sequence).size === 2,
    );
    const shortCount = (seq: number[]) =>
      seq.filter((size) => size === 2).length;
    const upper = plans.filter(([a]) => a === 3);
    const lower = plans.filter(([a]) => a === 2);
    const trials = upper.map((a) => ({
      a,
      eligible: lower.filter(
        (b) =>
          shortCount(a.concat(b)) === twos &&
          a.length + b.length - twos === threes,
      ),
    }));
    const meets = (a: number[], b: number[]) =>
      seams(a).filter((x) => seams(b).includes(x));
    const hits = trials.flatMap(({ a, eligible }) =>
      eligible.filter((b) => !meets(a, b).length).map((b) => [a, b]),
    );
    const answer = hits.map(stripPair).join(" / ");
    return write(
      answer,
      "한 행의 조각은 길이의 합이 가로 칸 수와 같아야 한다. 왼쪽 조각은 위 행에 $3$칸, 아래 행에 $2$칸짜리를 놓는다.",
      [
        `각 행에 두 길이를 모두 쓴다. ${m(width)}칸이 될 때까지 왼쪽부터 두 길이를 더하면 가능한 위 행은 ${upper.map((a) => m(`(${a.join(", ")})`)).join(", ")}, 아래 행은 ${lower.map((b) => m(`(${b.join(", ")})`)).join(", ")}이다.`,
        "각 행이 두 길이를 모두 쓰고 왼쪽 조건을 만족하도록 순서를 만들었다.",
        "먼저 조각 수를 정하고 조각의 위치를 모두 바꾸어 보아도 된다.",
        "길이 순서 없이 조각 수만 고려했다.",
      ],
      [
        `위와 아래를 짝지을 때 두 행의 $2$칸 조각 수의 합이 ${m(twos)}개, $3$칸 조각 수의 합이 ${m(threes)}개인 짝만 남긴다. ${trials.map(({ a, eligible }) => `위가 ${m(`(${a.join(", ")})`)}이면 아래는 ${eligible.length ? eligible.map((b) => m(`(${b.join(", ")})`)).join(", ") : "가능한 순서가 없다"}.`).join(" ")}`,
        "위아래 합하여 모든 조각을 쓰는지 확인했다.",
        "행마다 필요한 두 종류의 개수를 세어 표로 짝지어도 된다.",
        "두 행 각각에 전체 조각 수를 적용했다.",
      ],
      [
        `왼쪽에서 조각 길이를 차례로 더한 값은 두 조각이 맞닿는 위치이다. ${trials
          .filter(({ eligible }) => eligible.length)
          .map(
            ({ a, eligible }) =>
              `위가 ${m(`(${a.join(", ")})`)}이면 위의 맞댄 자리는 ${list(seams(a))}이다. ${eligible
                .map((b) => {
                  const common = meets(a, b);
                  return `아래 ${m(`(${b.join(", ")})`)}는 ${common.length ? `${list(common)}에서 겹쳐 제외한다` : "한 곳도 겹치지 않아 남긴다"}.`;
                })
                .join(" ")}`,
          )
          .join(" ")}`,
        "행 안쪽의 맞댄 자리를 누적 길이로 찾았다.",
        "위아래 맞댄 자리를 모눈 세로선에 그려 대조해도 된다.",
        "항상 겹치는 맨 오른쪽 테두리도 맞댄 자리로 보았다.",
      ],
      `따라서 가능한 배치는 ${answer}이다.`,
    );
  },
  check([width, twos, threes]) {
    const layouts = (first: number) => {
      const result: { sizes: number[]; boundaries: Set<number> }[] = [];
      for (const mask of range(0, 2 ** (width - 1) - 1)) {
        const cuts = range(1, width - 1).filter(
          (x) => (mask & (1 << (x - 1))) !== 0,
        );
        const sizes = [...cuts, width].map(
          (cut, i) => cut - (cuts[i - 1] ?? 0),
        );
        if (
          sizes[0] === first &&
          sizes.every((v) => v === 2 || v === 3) &&
          new Set(sizes).size === 2
        )
          result.push({ sizes, boundaries: new Set(cuts) });
      }
      return result.sort((a, b) =>
        a.sizes.join("").localeCompare(b.sizes.join("")),
      );
    };
    const hits = layouts(3).flatMap((a) =>
      layouts(2).flatMap((b) => {
        const stock = a.sizes.concat(b.sizes);
        return stock.filter((s) => s === 2).length === twos &&
          stock.filter((s) => s === 3).length === threes &&
          [...a.boundaries].every((cut) => !b.boundaries.has(cut))
          ? [[a.sizes, b.sizes]]
          : [];
      }),
    );
    requireCondition(hits.length > 0);
    return [
      hits.map(stripPair).join(" / "),
      m(width),
      [m(twos), m(threes)],
      "한 곳도 겹치지 않아",
    ];
  },
});

const shortBoard = family({
  key: "least-horizontal-tiles-between-holes",
  lesson: 4,
  difficulty: "심화상",
  title: "두 구멍 사이에서 가로 조각을 최소로 놓기",
  insight:
    "각 세로선 왼쪽의 칸을 두 칸씩 묶어 보아 반드시 선을 건너는 구간을 찾고, 그 구간을 번갈아 덮는 배치를 만든다.",
  prerequisites: ["e3-1-3-1-c7", "e4-1-6-1-c1"],
  prompt:
    "가로 $@$칸, 세로 두 행인 모눈판의 위 행 $@$열과 아래 행 $@$열 칸에 구멍이 있다. 열 번호는 왼쪽부터 센다. 이웃한 두 칸을 덮는 조각으로 구멍을 제외한 나머지를 빈틈도 겹침도 없이 채운다. 쓰는 가로 조각 수가 가장 적을 때 가로 조각과 세로 조각의 수를 각각 구하고, 그렇게 놓는 방법을 설명하시오.",
  editions: [
    [7, 1, 3],
    [8, 2, 6],
    [10, 3, 9],
    [11, 2, 10],
  ],
  explain([w, a, b]) {
    const horizontal = b - a;
    const vertical = w - 1 - horizontal;
    const describe = range(a, b - 1)
      .map(
        (c, i) =>
          `${i % 2 === 0 ? "아래" : "위"} 행의 ${col(c)}과 ${col(c + 1)}`,
      )
      .join(", ");
    const answer = `가로 ${m(horizontal)}개, 세로 ${m(vertical)}개`;
    return write(
      answer,
      "두 열 사이에 세로선을 그으면 선 왼쪽 칸을 두 개씩 덮을 수 있는지 확인할 수 있다. 선을 넘어가는 조각은 양쪽에 한 칸씩 놓인다.",
      [
        `위 행의 구멍이 있는 ${col(a)}부터 아래 행의 구멍 바로 앞인 ${col(b - 1)}까지, 각 열 바로 오른쪽에 세로선을 생각한다. 선 왼쪽에는 구멍이 하나만 있어 남은 칸 수가 홀수이다. 한 조각이 선 한쪽에서 두 칸씩 덮으므로 세로선마다 적어도 가로 조각 하나가 건너야 한다.`,
        "두 구멍 사이에 선을 긋고 한쪽 칸 수가 홀수임을 발견했다.",
        "선 왼쪽의 완전한 열마다 두 칸씩 묶어 한 칸이 남음을 표시해도 된다.",
        "판 전체의 칸 수가 짝수라는 이유로 각 세로선 왼쪽도 짝수라고 했다.",
      ],
      [
        `한 가로 조각이 건너는 세로선은 하나뿐이다. 따라서 가로 조각은 적어도 ${m(`${b}-${a}=${horizontal}`)}개 필요하다. 이 수만 쓰려면 첫 구멍의 아래 칸부터 차례로 가로 조각을 아래 행과 위 행에 번갈아 놓는다. 놓는 자리는 ${describe}이며 마지막 조각이 둘째 구멍의 위 칸에서 끝난다.`,
        "가로 조각마다 세로선 하나만 건넘을 밝혔다.",
        "모눈판의 두 구멍 사이에 가로 조각을 번갈아 그어도 된다.",
        "한 가로 조각을 서로 다른 세로선 두 곳에 썼다.",
      ],
      [
        `두 구멍 사이를 이렇게 채우면 나머지 ${m(a - 1)}열과 ${m(w - b)}열은 윗칸과 아랫칸이 함께 비어 있어 열마다 세로 조각 하나를 놓는다. 세로 조각은 ${m(`${a - 1}+${w - b}=${vertical}`)}개이다. 필요한 최소 수만큼의 가로 조각으로 실제로 덮었으므로 더 줄일 수 없다.`,
        "두 구멍 바깥에 세로 조각을 배치했다.",
        "구멍 두 칸을 뺀 전체 칸을 두 칸씩 나눈 뒤 가로 조각 수를 빼도 된다.",
        "두 구멍이 있는 열에 세로 조각을 놓았다.",
      ],
      `따라서 조각 수는 ${answer}이다.`,
    );
  },
  check([w, a, b]) {
    const occupied = new Set([a - 1, w + b - 1]);
    let best = Infinity;
    function cover(horizontal: number) {
      if (horizontal >= best) return;
      const head = range(0, 2 * w - 1).find((id) => !occupied.has(id));
      if (head === undefined) {
        best = horizontal;
        return;
      }
      const partners = [
        ...(head < w ? [head + w] : []),
        ...(head % w < w - 1 ? [head + 1] : []),
      ];
      for (const tail of partners) {
        if (occupied.has(tail)) continue;
        occupied.add(head);
        occupied.add(tail);
        cover(horizontal + Number(tail - head === 1));
        occupied.delete(head);
        occupied.delete(tail);
      }
    }
    cover(0);
    requireCondition(Number.isFinite(best));
    return [
      `가로 ${m(best)}개, 세로 ${m(w - 1 - best)}개`,
      "남은 칸 수가 홀수",
      result(best),
      result(w - 1 - best),
    ];
  },
});

export const tilingFamilies = [
  oneDirection,
  rotated,
  colorHole,
  cornerFit,
  offsetSeams,
  shortBoard,
];
