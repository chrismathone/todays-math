import {
  add,
  div,
  family,
  F,
  fraction,
  list,
  mark,
  mul,
  n,
  only,
  p,
  range,
  sub,
} from "./shared";

const show = ([numerator, denominator]: readonly number[]) =>
  fraction(numerator, denominator);

export const fractionNames = [
  family({
    key: "reversed-fraction-tag",
    lesson: 2,
    difficulty: "심화하",
    title: "위아래가 뒤집힌 기록",
    insight:
      "선택한 칸과 전체 칸의 역할을 바로잡고 뒤집힌 기록으로 표시하지 않은 칸까지 복원한다.",
    prerequisites: [p.total, p.subtract],
    prompt: F`책갈피의 같은 크기 칸에 파란 도장을 찍었습니다. 파란 칸이 여러 개이고 빈칸도 있습니다. 도장을 찍은 부분을 분수로 적다가 분모와 분자를 바꾸어 $\frac{@}{@}$로 썼습니다. 올바른 분수와 빈칸 수를 구하고, 처음 기록에서 위아래 수가 각각 무엇을 뜻했는지 설명하세요.`,
    editions: [
      [7, 3],
      [9, 4],
      [10, 2],
      [12, 5],
    ],
    answer: ([m, d, blank]) => `${fraction(m, d)}, ${n(blank)}칸`,
    explain([d, m]) {
      return [
        [m, d, d - m],
        mark(
          `분수의 분모는 똑같이 나눈 전체 칸 수이고 분자는 그중 도장을 찍은 칸 수이다. 도장을 찍은 칸과 빈칸을 합쳐야 전체가 된다.`,
          "분모와 분자의 역할 중 하나를 설명했다.",
          "전체와 도장 칸을 칸 모형에 따로 표시할 수 있다.",
          "빈칸 수가 곧 분모라고 했다.",
        ),
        mark(
          `두 수를 바꾸어 썼으므로 잘못 쓴 분수의 위 ${n(d)}는 전체 칸, 아래 ${n(m)}은 도장 칸이다. 바로 놓으면 ${fraction(m, d)}이다.`,
          "두 수의 제자리 중 하나를 알아냈다.",
          "도장 칸이 전체보다 적다는 점과 기록 조건으로도 확인할 수 있다.",
          "처음 분수를 그대로 읽었다.",
        ),
        mark(
          `도장 칸을 뺀 나머지가 빈칸이므로 ${sub(d, m)}칸이다.`,
          "빈칸을 뺄셈으로 구한다는 점을 알아냈다.",
          "도장 칸에 얼마를 더하면 전체인지 세어도 된다.",
          "두 수를 더해 빈칸 수로 썼다.",
        ),
      ];
    },
    solve([top, bottom]) {
      const blank = only(
        range(1, top).filter((x) => x + bottom === top && bottom > 1),
      );
      return [
        [bottom, top, blank],
        [
          ["전체 칸 수", "도장을 찍은 칸 수"],
          [fraction(bottom, top)],
          [sub(top, bottom)],
        ],
      ];
    },
  }),
  family({
    key: "same-pattern-across-pocket-rows",
    lesson: 2,
    difficulty: "심화하",
    title: "줄마다 반복된 안내판",
    insight:
      "각 줄의 배치를 반복한 전체와 선택한 칸을 별도로 세어 분자와 분모를 작성한다.",
    prerequisites: [p.total, p.groups],
    prompt:
      "안내판은 크기가 같은 칸으로 되어 있고 같은 칸 수의 줄이 $@$줄 있습니다. 각 줄은 $@$칸이고 줄마다 앞에서부터 같은 수만큼 노란 종이를 붙였습니다. 한 줄에는 빈칸이 $@$칸씩 남습니다. 안내판의 한 칸을 한 부분으로 세어 전체에서 노란 부분을 분수로 쓰고 이유를 설명하세요.",
    editions: [
      [3, 4, 2],
      [4, 3, 1],
      [2, 7, 3],
      [3, 5, 2],
    ],
    answer: show,
    explain([r, c, empty]) {
      const m = c - empty;
      return [
        [m * r, c * r],
        mark(
          `한 줄에서 노란 칸은 전체 한 줄의 칸 수에서 빈칸을 뺀 ${sub(c, empty)}칸이다. 어느 줄에서도 이 칸 수가 같다.`,
          "한 줄의 전체에서 빈칸을 빼야 한다고 했다.",
          "빈칸을 남긴 뒤 앞에서부터 필요한 칸을 세어도 된다.",
          "빈칸 수를 노란 칸 수로 사용했다.",
        ),
        mark(
          `전체 칸은 ${mul(c, r)}칸이다. 노란 칸도 같은 수씩 ${n(r)}줄에 있으므로 ${mul(m, r)}칸이다.`,
          "전체와 노란 칸 중 하나의 총수를 구했다.",
          "반복되는 칸 수를 덧셈으로 구해도 된다.",
          "줄 수를 분모로 삼았다.",
        ),
        mark(
          `한 줄만 전체로 삼는 것이 아니라 안내판 전체를 기준으로 한다. 따라서 분모는 ${n(c * r)}, 분자는 ${n(m * r)}이고 노란 부분은 ${fraction(m * r, c * r)}이다.`,
          "한 칸이 한 부분이라는 점을 적용했다.",
          "줄마다 수를 표시한 표에서 전체와 노란 칸을 각각 합쳐도 된다.",
          "한 줄의 분수를 전체의 답으로 썼다.",
        ),
      ];
    },
    solve([r, c, empty]) {
      const cells = range(1, r).flatMap(() => range(1, c));
      const marked = cells.filter((pos) => pos <= c - empty).length;
      return [
        [marked, cells.length],
        [
          [sub(c, empty)],
          [mul(c, r), mul(c - empty, r)],
          [fraction(marked, cells.length)],
        ],
      ];
    },
  }),
  family({
    key: "separate-box-receipts-and-loose-slips",
    lesson: 2,
    difficulty: "심화중",
    title: "상자 기록과 바깥의 표",
    insight:
      "겹치지 않는 두 묶음의 선택 수와 전체를 각각 복구하고 바깥 표는 분모에만 보탠다.",
    prerequisites: [p.equal, p.carry],
    prompt: F`크기가 같은 이름표를 가 상자와 나 상자에 서로 겹치지 않게 담았습니다. 둥근 표시가 있는 것은 가 상자 표의 $\frac{@}{@}$, 나 상자 표의 $\frac{@}{@}$입니다. 표시 없는 이름표 $@$장이 상자 바깥에도 따로 있습니다. 모든 이름표를 한 장씩 셉니다. 표시 있는 표가 차지하는 부분을 두 상자 안만 셀 때와 바깥까지 셀 때 각각 분수로 쓰고 이유를 설명하세요.`,
    editions: [
      [2, 5, 3, 7, 2],
      [3, 6, 4, 8, 3],
      [2, 7, 5, 9, 1],
      [4, 9, 5, 8, 4],
    ],
    answer: ([m, d, total]) => `${fraction(m, d)}, ${fraction(m, total)}`,
    explain([a, b, c, d, x]) {
      return [
        [a + c, b + d, b + d + x],
        mark(
          `상자별 분모는 그 상자의 전체 표 수이고, 분자는 그중 표시 있는 표 수이다. 두 상자에는 같은 표가 함께 들어 있지 않으므로 표시 있는 표는 ${add(a, c)}장이다.`,
          "표시 있는 표가 분자에 들어간다는 점을 확인했다.",
          "두 상자의 표시 있는 표 목록을 이을 수 있다.",
          "분자가 아니라 분모를 표시 있는 표 수로 읽었다.",
        ),
        mark(
          `두 상자 안의 전체 표는 ${add(b, d)}장이다. 따라서 상자 안만 전체로 보면 분수는 ${fraction(a + c, b + d)}이다.`,
          "상자 안 전체 표 수를 정확히 구했다.",
          "상자별로 표시 있는 표와 없는 표를 다시 합쳐도 된다.",
          "표시 없는 표만 분모로 셌다.",
        ),
        mark(
          `바깥에 있는 표는 모두 표시가 없어 분자는 그대로이다. 전체는 ${add(b, d, x)}장이므로 바깥까지 포함한 분수는 ${fraction(a + c, b + d + x)}이다.`,
          "바깥의 표를 어디에 보태는지 밝혔다.",
          "세 곳에 있는 모든 표를 분류하여 세어도 된다.",
          "바깥의 표도 분자에 보탰다.",
        ),
      ];
    },
    solve([a, b, c, d, x]) {
      const flags = [
        [a, b],
        [c, d],
      ].flatMap(([m, size]) => range(1, size).map((i) => i <= m));
      const marked = flags.filter(Boolean).length;
      const all = [...flags, ...range(1, x).map(() => false)].length;
      return [
        [marked, flags.length, all],
        [
          [add(a, c)],
          [fraction(marked, flags.length)],
          [fraction(marked, all)],
        ],
      ];
    },
  }),
  family({
    key: "labels-after-two-color-changes",
    lesson: 2,
    difficulty: "심화중",
    title: "표시를 바꾼 뒤 고칠 분수",
    insight:
      "서로 다른 두 색 사이의 옮김과 새로 한 칸을 더하는 변화를 구분해 분모와 분자를 추적한다.",
    prerequisites: [p.subtract, p.total],
    prompt: F`같은 크기의 칸으로 만든 견본에 빨강, 파랑, 흰색을 칸마다 한 색씩 칠했습니다. 빨강은 전체의 $\frac{@}{@}$이고 파랑은 $@$칸입니다. 파랑 중 $@$칸을 빨강으로 다시 칠하고, 바깥에 같은 크기의 흰 칸 $@$개를 붙였습니다. 바꾼 뒤 빨강과 흰색이 차지하는 부분을 칸 하나를 한 부분으로 하여 각각 분수로 쓰고 이유를 설명하세요.`,
    editions: [
      [3, 10, 4, 2, 2],
      [4, 13, 5, 3, 1],
      [2, 12, 6, 1, 3],
      [5, 14, 4, 2, 2],
    ],
    answer: ([r, w, d]) => `${fraction(r, d)}, ${fraction(w, d)}`,
    explain([r, d, b, move, extra]) {
      const w = d - r - b;
      return [
        [r + move, w + extra, d + extra],
        mark(
          `처음 빨강은 분자에서 읽은 ${n(r)}칸이고 전체는 분모에서 읽은 ${n(d)}칸이다. 따라서 흰색은 전체에서 빨강과 파랑을 빼어 ${n(`${d}-${r}-${b}=${w}`)}칸이다.`,
          "처음 빨강 칸 수와 전체를 구별했다.",
          "빨강과 파랑을 먼저 합쳐 빼도 된다.",
          "파랑을 제외한 모두를 흰색으로 셌다.",
        ),
        mark(
          `파랑을 빨강으로 칠하면 빨강은 ${add(r, move)}칸으로 늘지만 전체 칸은 그대로이다. 흰 칸을 붙일 때 흰색은 ${add(w, extra)}칸, 전체는 ${add(d, extra)}칸이 된다.`,
          "덧붙이는 변화와 다시 칠하는 변화 중 하나를 정확히 기록했다.",
          "색별로 처음과 나중의 칸 수를 표로 나타낼 수 있다.",
          "다시 칠한 칸도 전체에 새로 보탰다.",
        ),
        mark(
          `새 견본 전체인 ${n(d + extra)}가 두 분수의 분모이고 각 색의 칸 수가 분자이다. 빨강은 ${fraction(r + move, d + extra)}, 흰색은 ${fraction(w + extra, d + extra)}이다.`,
          "두 분수 중 하나를 옳게 썼다.",
          "나중 파랑 칸까지 합하여 전체를 확인할 수 있다.",
          "덧붙이기 전의 전체를 분모로 삼았다.",
        ),
      ];
    },
    solve([r, d, b, move, extra]) {
      const before = [
        ...range(1, r).map(() => "red"),
        ...range(1, b).map(() => "blue"),
        ...range(1, d - r - b).map(() => "white"),
      ];
      const after = [
        ...before.map((color, i) => (i >= r && i < r + move ? "red" : color)),
        ...range(1, extra).map(() => "white"),
      ];
      const red = after.filter((x) => x === "red").length;
      const white = after.filter((x) => x === "white").length;
      return [
        [red, white, after.length],
        [
          [n(`${d}-${r}-${b}=${d - r - b}`)],
          [add(d, extra)],
          [fraction(red, after.length), fraction(white, after.length)],
        ],
      ];
    },
  }),
  family({
    key: "reference-counts-from-sealed-tins",
    lesson: 2,
    difficulty: "심화상",
    title: "봉한 통의 두 기록 맞추기",
    insight:
      "분모로 두 포장 규격에서 통의 개수를 각각 복원한 뒤, 분자가 알려 주는 표시 장수로 규격과 통 수를 함께 확정한다.",
    prerequisites: [p.groups, p.subtract, p.divide],
    prompt: F`크기가 같은 표를 가 통과 나 통에 담았습니다. 가 통 하나에는 표가 $@$장이고 그중 별 표시가 $@$장입니다. 나 통은 두 규격 중 하나만 사용합니다. 첫째 규격은 통 하나에 표 $@$장 중 별 표시 $@$장, 둘째 규격은 표 $@$장 중 별 표시 $@$장입니다. 두 종류의 통은 각각 한 개 이상이며 통은 모두 $@$개입니다. 전체 표 중 별 부분은 $\frac{@}{@}$이고 분모에는 실제 표의 수, 분자에는 실제 별 표시의 수를 적었습니다. 나 통의 규격과 가, 나 통의 개수를 구하고 이유를 설명하세요.`,
    editions: [
      [4, 1, 6, 3, 8, 4, 5, 9, 24],
      [5, 2, 7, 5, 9, 6, 6, 16, 34],
      [6, 2, 7, 4, 9, 5, 5, 16, 33],
      [7, 1, 10, 3, 13, 4, 6, 12, 54],
    ],
    answer: ([spec, x, y]) =>
      `${spec === 1 ? "첫째" : "둘째"} 규격, ${n(x)}개, ${n(y)}개`,
    explain([a, r, b, s, c, t, count, marked, total]) {
      const old = count * a;
      const delta = total - old;
      const options = [
        [b, s],
        [c, t],
      ].map(([papers, stars]) => {
        const y = delta / (papers - a);
        return { papers, stars, y, x: count - y };
      });
      const chosen = only(
        options.filter(({ x, y, stars }) => x * r + y * stars === marked),
      );
      return [
        [options.indexOf(chosen) + 1, chosen.x, chosen.y],
        mark(
          `분모 ${n(total)}는 전체 표의 장수이다. 통이 모두 가 통이라고 잠시 생각하면 ${mul(a, count)}장이다. 실제 장수와의 차인 ${sub(total, old)}장은 나 통을 넣어서 늘어난 장수이다.`,
          "분모를 표 전체의 장수로 읽었다.",
          "나 통이 하나도 없을 때의 전체 표 수를 먼저 구할 수 있다.",
          "분모를 통의 수로 읽었다.",
        ),
        mark(
          `첫째 규격으로 바꾸면 한 통마다 ${sub(b, a)}장씩 늘므로 나 통은 ${div(delta, b - a)}개이고 가 통은 ${sub(count, options[0].y)}개이다. 둘째 규격으로 바꾸면 한 통마다 ${sub(c, a)}장씩 늘므로 나 통은 ${div(delta, c - a)}개이고 가 통은 ${sub(count, options[1].y)}개이다. 두 규격 모두 분모에는 맞는다.`,
          "한 규격에서 통 개수를 바르게 구했다.",
          "규격별로 나 통 수를 한 개씩 늘려 분모에 맞는 짝을 찾아도 된다.",
          "통을 바꿀 때 가 통에 들었던 장수를 빼지 않았다.",
        ),
        mark(
          `분자 ${n(marked)}는 별 표시가 있는 표의 장수이다. ${options.map(({ x, y, stars }, i) => `${i === 0 ? "첫째" : "둘째"} 규격이면 가 통에서 ${mul(x, r)}장, 나 통에서 ${mul(y, stars)}장이므로 별은 ${add(x * r, y * stars)}장이다.`).join(" ")} 분자와 일치하는 것은 ${options.indexOf(chosen) === 0 ? "첫째" : "둘째"} 규격뿐이다. 그래서 가 통은 ${n(chosen.x)}개, 나 통은 ${n(chosen.y)}개이다.`,
          "별 표시 장수로 두 규격 중 맞는 쪽을 확인했다.",
          "표 전체와 별 표시에 맞는 통의 수를 한 표에서 검사할 수 있다.",
          "표 전체 수만 맞는 규격을 둘 다 답했다.",
        ),
      ];
    },
    solve([a, r, b, s, c, t, count, marked, total]) {
      const options = [
        [b, s],
        [c, t],
      ];
      const [spec, x, y] = only(
        options.flatMap(([papers, stars], index) =>
          range(1, count - 1)
            .filter(
              (x) =>
                a * x + papers * (count - x) === total &&
                r * x + stars * (count - x) === marked,
            )
            .map((x) => [index + 1, x, count - x]),
        ),
      );
      return [
        [spec, x, y],
        [
          [sub(total, a * count)],
          [sub(b, a), sub(c, a)],
          [add(r * x, options[spec - 1][1] * y)],
        ],
      ];
    },
  }),
  family({
    key: "one-surviving-display-with-two-log-entries",
    lesson: 2,
    difficulty: "심화상",
    title: "남은 안내판의 표시 분수",
    insight:
      "전체의 표시 칸 수 조건과 일부 줄의 빈칸 수 범위로 서로 다른 후보를 제외하고, 분모와 분자를 전체 판으로 되돌려 적는다.",
    prerequisites: [p.total, p.groups, p.subtract],
    prompt: F`크기가 같은 칸에 표시를 한 안내판이 있었습니다. 원래 판은 $@$줄짜리, $@$줄짜리, $@$줄짜리 중 하나이고, 어느 판이든 한 줄에는 $@$칸이 있습니다. 맨 윗줄만 표시 칸이 $@$개이고, 그 아래 줄에는 각각 표시 칸이 $@$개입니다. 첫 기록에 모든 표시 칸이 $@$개 이상이라고 적혀 있습니다. 둘째 기록에는 맨 윗줄을 빼고 센 빈칸이 $@$개 이상 $@$개 이하라고 적혀 있습니다. 원래 판 전체에서 표시 칸이 차지한 부분을 한 칸을 한 부분으로 하여 분수로 쓰고, 어느 판인지 판단한 이유를 설명하세요.`,
    editions: [
      [3, 5, 6, 6, 4, 2, 10, 8, 16],
      [3, 4, 6, 5, 3, 2, 8, 6, 9],
      [3, 6, 7, 7, 5, 3, 12, 8, 20],
      [3, 4, 5, 8, 3, 4, 14, 8, 12],
    ],
    answer: show,
    explain([a, b, c, width, top, selected, min, atLeast, atMost]) {
      const sizes = [a, b, c];
      const marked = (rows: number) => top + (rows - 1) * selected;
      const blanks = (rows: number) => (rows - 1) * (width - selected);
      const rows = only(
        sizes.filter(
          (x) =>
            marked(x) >= min && blanks(x) >= atLeast && blanks(x) <= atMost,
        ),
      );
      const m = marked(rows);
      return [
        [m, rows * width],
        mark(
          `전체 표시 칸을 세려면 각 후보에서 윗줄을 뺀 줄 수 ${sizes.map((x) => sub(x, 1)).join(", ")}에 한 줄의 표시 수를 곱한 뒤 윗줄의 ${n(top)}칸을 더한다. 판의 표시 칸은 차례로 ${sizes.map((x) => add(top, (x - 1) * selected)).join(", ")}칸이다. 첫 기록의 ${n(min)}개 이상에 맞는 것은 ${list(sizes.filter((x) => marked(x) >= min))}줄짜리이다.`,
          "맨 윗줄과 그 아래 줄의 표시 수를 구별했다.",
          "윗줄과 아래 줄의 표시를 한 줄씩 더해서 세어도 된다.",
          "윗줄까지 아래 줄과 같은 표시를 했다고 생각했다.",
        ),
        mark(
          `아래쪽 한 줄에서 빈칸은 ${sub(width, selected)}개이다. 따라서 윗줄을 제외하면 빈칸 수는 차례로 ${sizes.map((x) => mul(x - 1, width - selected)).join(", ")}개이다. ${n(atLeast)}개 이상 ${n(atMost)}개 이하인 것은 ${list(sizes.filter((x) => blanks(x) >= atLeast && blanks(x) <= atMost))}줄짜리이다.`,
          "아래 한 줄의 빈칸을 바르게 구했다.",
          "아래 줄 전체 칸에서 아래 줄의 표시 칸 수를 빼도 된다.",
          "빈칸 기록에 윗줄까지 넣었다.",
        ),
        mark(
          `두 기록에 모두 맞는 것은 ${n(rows)}줄짜리뿐이다. 판 전체에는 ${mul(rows, width)}칸이 있고 표시 칸은 ${add(top, (rows - 1) * selected)}개이다. 전체 칸이 분모이고 표시 칸이 분자이므로 답은 ${fraction(m, rows * width)}이다.`,
          "분모와 분자 중 하나를 정확히 결정했다.",
          "맞은 판에서 표시와 빈칸을 각각 세고 다시 합쳐 전체를 확인해도 된다.",
          "윗줄을 뺀 수를 최종 분모에 썼다.",
        ),
      ];
    },
    solve([a, b, c, width, top, marked, min, low, high]) {
      const possible = [a, b, c].map((rows) =>
        range(1, rows).map((r) =>
          range(1, width).map((i) => i <= (r === 1 ? top : marked)),
        ),
      );
      const board = only(
        possible.filter((grid) => {
          const blank = grid
            .slice(1)
            .flat()
            .filter((x) => !x).length;
          return (
            grid.flat().filter(Boolean).length >= min &&
            blank >= low &&
            blank <= high
          );
        }),
      );
      const cells = board.flat(),
        m = cells.filter(Boolean).length;
      return [
        [m, cells.length],
        [
          [n(min), add(top, m - top)],
          [mul(board.length - 1, width - marked), n(low), n(high)],
          [fraction(m, cells.length)],
        ],
      ];
    },
  }),
];
