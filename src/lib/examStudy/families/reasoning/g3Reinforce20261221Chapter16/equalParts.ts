import {
  add,
  div,
  family,
  list,
  mark,
  mul,
  n,
  only,
  p,
  range,
  sub,
} from "./shared";

export const equalParts = [
  family({
    key: "join-matching-parts",
    lesson: 1,
    difficulty: "심화하",
    title: "세 쌍의 붙임 종이",
    insight:
      "같은 크기의 칸을 기준으로 두 고정 조각의 상대를 정하고 세 묶음이 같은 크기인지 확인한다.",
    prerequisites: [p.divide, p.subtract],
    prompt:
      "같은 크기의 정사각형 칸으로 된 종이 한 장이 여러 조각으로 떨어졌습니다. 책상 위의 세 조각은 각각 $@$칸, $@$칸, $@$칸이고 다른 세 조각은 각각 $@$칸, $@$칸, $@$칸입니다. 책상 위의 조각마다 다른 세 조각 중 하나를 붙여 원래 종이를 똑같은 크기의 세 부분으로 나누려고 합니다. 책상 위에 놓인 순서대로 붙일 조각의 칸 수를 쓰고 이유를 설명하세요.",
    editions: [
      [2, 4, 5, 1, 2, 4],
      [3, 6, 5, 4, 2, 1],
      [4, 7, 6, 3, 2, 5],
      [5, 7, 8, 3, 2, 5],
    ],
    answer: list,
    explain([a, b, c, d, e, f]) {
      const total = a + b + c + d + e + f;
      const size = total / 3;
      const partners = [size - a, size - b, size - c];
      return [
        partners,
        mark(
          `칸의 크기가 같으므로 모든 조각의 칸을 합친 ${add(a, b, c, d, e, f)}칸이 종이 전체이다.`,
          "한 칸의 크기가 같다는 점을 확인했다.",
          "여섯 조각을 한 칸씩 세어도 된다.",
          "책상 위의 세 조각만 전체로 세었다.",
        ),
        mark(
          `전체를 똑같은 세 부분으로 만들려면 한 부분이 ${div(total, 3)}칸이어야 한다. 각 부분에 책상 위 조각을 하나씩 넣어야 하므로 붙일 조각은 부분마다 남은 칸만 채워야 한다.`,
          "전체 칸 수를 세 부분에 똑같이 나눈다고 했다.",
          "같은 칸 수 세 묶음을 합쳐 전체가 되는 값을 찾을 수 있다.",
          "조각이 여섯 개라서 전체 칸을 여섯으로 나누었다.",
        ),
        mark(
          `책상 위 조각에 각각 ${sub(size, a)}, ${sub(size, b)}, ${sub(size, c)}칸을 붙여야 한다. 이 칸 수의 조각이 하나씩 있고 모두 사용하므로 답은 ${list(partners)}이다.`,
          "한 조각의 짝을 정확히 찾았다.",
          "각 짝의 칸 수를 더해 모두 같은지 확인할 수 있다.",
          "붙인 뒤 크기가 서로 다른 짝을 골랐다.",
        ),
      ];
    },
    solve([a, b, c, d, e, f]) {
      const total = a + b + c + d + e + f;
      const [x, y, z] = only(
        [
          [d, e, f],
          [d, f, e],
          [e, d, f],
          [e, f, d],
          [f, d, e],
          [f, e, d],
        ].filter(([x, y, z]) => a + x === b + y && b + y === c + z),
      );
      return [
        [x, y, z],
        [[add(a, b, c, d, e, f)], [div(total, 3)], [list([x, y, z])]],
      ];
    },
  }),
  family({
    key: "minimum-extension-cells",
    lesson: 1,
    difficulty: "심화하",
    title: "빈칸 붙여 세 부분 맞추기",
    insight:
      "덜어 낼 수 없는 가장 큰 부분이 목표 크기의 하한이라는 점을 이용한다.",
    prerequisites: [p.subtract, p.groups],
    prompt:
      "정사각형 칸의 크기가 모두 같은 종이 조각 세 개에 각각 $@$칸, $@$칸, $@$칸이 있습니다. 조각에서 칸을 떼거나 옮기지 않고, 같은 크기의 여분 칸을 붙인 뒤 세 조각을 이어 원래 종이보다 큰 한 장으로 만듭니다. 세 조각이 새 종이를 똑같이 나눈 세 부분이 되게 하면서 붙이는 여분 칸을 가장 적게 하려면, 여분은 모두 몇 칸이고 새 종이는 모두 몇 칸인지 설명하세요.",
    editions: [
      [6, 4, 8],
      [7, 5, 9],
      [10, 9, 6],
      [8, 12, 5],
    ],
    answer: ([added, total]) => `${n(added)}칸, ${n(total)}칸`,
    explain(values) {
      const size = Math.max(...values);
      const needs = values.map((x) => size - x);
      const added = needs.reduce((a, b) => a + b);
      return [
        [added, size * 3],
        mark(
          `칸을 뗄 수 없으므로 세 부분의 칸 수는 가장 큰 조각인 ${n(size)}칸보다 적을 수 없다.`,
          "가장 큰 조각부터 살폈다.",
          "가장 큰 조각을 그대로 둘 때 붙일 칸이 가장 적음을 설명할 수 있다.",
          "가장 작은 조각의 칸 수에 맞출 수 있다고 했다.",
        ),
        mark(
          `세 부분을 ${n(size)}칸씩으로 맞추면 필요한 칸 수는 조각 순서대로 ${list(values.map((x) => size - x))}이다. 따라서 ${add(...needs)}칸만 붙이면 된다.`,
          "한 조각에서 부족한 칸을 정확히 셌다.",
          "각 조각을 가장 큰 조각과 나란히 놓고 빈칸을 세어도 된다.",
          "가장 큰 조각에도 칸을 붙여야만 한다고 했다.",
        ),
        mark(
          `붙인 뒤 세 부분의 칸 수는 같으므로 새 종이는 ${mul(size, 3)}칸이다. 목표를 더 크게 잡으면 붙일 칸도 늘어나므로 이때의 여분 ${n(added)}칸이 가장 적다.`,
          "새 종이의 칸 수를 정확히 구했다.",
          "처음 세 조각과 붙인 칸의 수를 모두 더해도 된다.",
          "여분 칸을 새 종이의 전체 칸 수로 썼다.",
        ),
      ];
    },
    solve(values) {
      const original = values.reduce<number>((a, b) => a + b, 0);
      const size = range(1, original).find((size) =>
        values.every((x) => size >= x),
      );
      if (size === undefined) throw Error("크기가 맞는 세 부분이 없습니다.");
      const needs = values.map((x) => size - x);
      return [
        [3 * size - original, 3 * size],
        [[n(size)], [add(...needs)], [mul(size, 3)]],
      ];
    },
  }),
  family({
    key: "most-matching-display-mats",
    lesson: 1,
    difficulty: "심화중",
    title: "두 색을 똑같이 나눈 전시판",
    insight:
      "색깔마다 남김없이 나눌 수 있는 판 수를 동시에 맞추고 최대를 판정한다.",
    prerequisites: [p.divide, p.groups],
    prompt:
      "크기가 같은 칸으로 된 전시 종이에 초록 칸이 $@$개, 보라 칸이 $@$개 있습니다. 칸을 하나씩 떼어 두 색이 모두 있는 전시판을 $@$개 이하로 만듭니다. 모든 칸을 쓰고, 어느 두 판을 골라도 초록 칸 수가 같고 보라 칸 수도 같게 만듭니다. 전시판을 가장 많이 만들 때 판 수와 한 판의 전체 칸 수를 구하고 이유를 설명하세요.",
    editions: [
      [24, 18, 8],
      [30, 20, 7],
      [24, 16, 7],
      [28, 21, 14],
    ],
    answer: ([count, size]) => `${n(count)}개, ${n(size)}칸`,
    explain([a, b, limit]) {
      const choices = range(1, limit).filter((x) => a % x === 0);
      const count = choices.filter((x) => b % x === 0).at(-1)!;
      const larger = choices.filter((x) => x > count);
      return [
        [count, (a + b) / count],
        mark(
          `한 판에 두 색의 칸을 각각 똑같은 수씩 넣으므로 초록 ${n(a)}칸과 보라 ${n(b)}칸을 같은 판 수로 각각 남김없이 나눌 수 있어야 한다.`,
          "두 색을 따로 나눈다는 점을 확인했다.",
          "모든 전시판의 색별 칸 수를 표로 나타내도 된다.",
          "두 색을 섞은 전체 칸 수만 나누었다.",
        ),
        mark(
          `${n(limit)}개까지 초록 칸을 남김없이 나누는 판 수는 ${list(choices)}이다. 그중 ${n(count)}보다 큰 후보를 검사하면 ${larger.map((x) => `${n(x)}판에는 보라를 ${n(Math.floor(b / x))}칸씩 넣고 ${sub(b, Math.floor(b / x) * x)}칸이 남는다.`).join(" ")} 따라서 그보다 많은 판은 만들 수 없다.`,
          "초록 칸에 맞는 판 수를 구했다.",
          "보라 칸에서 시작해도 같은 기준을 쓸 수 있다.",
          "한 색만 맞는 가장 큰 판 수를 골랐다.",
        ),
        mark(
          `${n(count)}개로는 초록이 ${div(a, count)}, 보라가 ${div(b, count)}칸씩 돌아간다. 따라서 가장 많은 판은 ${n(count)}개이고 한 판은 ${add(a / count, b / count)}칸이다.`,
          "두 색 중 한 색의 몫을 옳게 구했다.",
          "두 색의 전체 칸 수를 합쳐 확정한 판 수로 나누어도 된다.",
          "한 색의 칸 수만 한 판의 크기로 썼다.",
        ),
      ];
    },
    solve([a, b, limit]) {
      const legal = range(1, limit).filter(
        (k) =>
          range(1, a).some((x) => k * x === a) &&
          range(1, b).some((y) => k * y === b),
      );
      const count = Math.max(...legal);
      return [
        [count, (a + b) / count],
        [[n(a), n(b)], [n(count)], [div(a, count), div(b, count)]],
      ];
    },
  }),
  family({
    key: "one-stock-strip-set-aside",
    lesson: 1,
    difficulty: "심화중",
    title: "여분 띠를 빼고 같은 부분 만들기",
    insight:
      "떼어 놓을 띠의 길이를 전체에서 빼고, 같은 크기의 세 부분과 한 부분의 제한을 함께 검사한다.",
    prerequisites: [p.groups, p.subtract],
    prompt:
      "같은 크기의 칸으로 된 띠가 모두 $@$칸입니다. 단체 작업에 쓰기 전에 끝에서 $@$칸, $@$칸, $@$칸 중 한 가지 길이만큼 잘라 여분으로 둡니다. 남은 띠는 같은 크기의 세 부분으로 나누고, 각 부분은 $@$칸보다 길어야 합니다. 여분으로 둘 칸 수와 한 부분의 칸 수를 구하고 다른 방법이 안 되는 이유를 설명하세요.",
    editions: [
      [23, 2, 4, 8, 5],
      [28, 1, 4, 7, 8],
      [32, 2, 5, 8, 9],
      [35, 2, 5, 7, 10],
    ],
    answer: ([off, size]) => `${n(off)}칸, ${n(size)}칸`,
    explain([total, a, b, c, min]) {
      const options = [a, b, c];
      const remaining = options.map((x) => total - x);
      const off = only(
        options.filter((x) => (total - x) % 3 === 0 && (total - x) / 3 > min),
      );
      const size = (total - off) / 3;
      const details = remaining.map((x) => {
        const q = Math.floor(x / 3);
        return x % 3 === 0
          ? `${n(x)}칸은 ${div(x, 3)}칸씩이고 ${n(q)}칸은 기준 ${n(min)}칸보다 ${q > min ? "길다" : "길지 않다"}.`
          : `${n(x)}칸은 ${mul(q, 3)}칸을 쓰고 ${sub(x, q * 3)}칸이 남아 똑같이 나눌 수 없다.`;
      });
      return [
        [off, size],
        mark(
          `전체에서 여분을 먼저 떼어 놓으면 남는 칸 수는 각각 ${options.map((x) => sub(total, x)).join(", ")}이다.`,
          "여분을 뺀 한 경우의 남은 칸 수가 맞다.",
          "세 띠를 그려 잘라 내는 부분과 남는 부분을 구별할 수 있다.",
          "여분을 두 가지 이상 한꺼번에 떼었다.",
        ),
        mark(
          `남은 칸을 세 부분에 똑같이 나눈다. ${details.join(" ")}`,
          "나누어떨어지는 후보를 골랐다.",
          "기준보다 긴 한 부분을 세 번 반복한 칸 수와 맞춰 볼 수 있다.",
          "나누어떨어지기만 하면 된다고 보았다.",
        ),
        mark(
          `남김없이 세 부분이 되고 한 부분도 기준보다 긴 경우는 여분이 ${n(off)}칸, 한 부분이 ${n(size)}칸인 것뿐이다.`,
          "필요한 두 값 중 하나를 조건에 맞게 찾았다.",
          "맞는 한 부분 세 개와 여분의 합으로 처음 띠를 확인해도 된다.",
          "기준과 길이가 같은 부분도 허용했다.",
        ),
      ];
    },
    solve([total, a, b, c, min]) {
      const q = only(
        range(min + 1, total).filter((q) =>
          [a, b, c].some((x) => x === total - 3 * q),
        ),
      );
      return [
        [total - 3 * q, q],
        [
          [sub(total, total - 3 * q)],
          [div(3 * q, 3)],
          [n(q), n(total - 3 * q)],
        ],
      ];
    },
  }),
  family({
    key: "whole-pieces-in-two-banners",
    lesson: 1,
    difficulty: "심화상",
    title: "잘라 낼 수 없는 다섯 조각",
    insight:
      "두 부분의 같은 크기를 먼저 정한 뒤 한 띠에 필요한 나머지 칸을 구하고 가능한 묶음을 빠짐없이 검사한다.",
    prerequisites: [p.quotient, p.subtract],
    prompt:
      "크기가 같은 칸으로 된 조각 다섯 개가 있습니다. 별 조각은 $@$칸이고 나머지는 각각 $@$칸, $@$칸, $@$칸, $@$칸입니다. 조각을 더 자르지 않고 모두 이어 큰 종이띠를 만듭니다. 이어 붙인 곳 한 군데를 나누는 선으로 하여 종이띠를 똑같이 두 부분으로 나눕니다. 별 조각과 같은 부분에 있게 할 나머지 조각의 칸 수를 작은 것부터 모두 쓰고, 다른 선택이 없는 이유를 설명하세요.",
    editions: [
      [9, 2, 3, 6, 8],
      [4, 3, 5, 6, 8],
      [10, 2, 4, 7, 9],
      [8, 3, 4, 6, 9],
    ],
    answer: list,
    explain([star, a, b, c, d]) {
      const total = star + a + b + c + d;
      const target = total / 2 - star;
      const other = [a, b, c, d];
      const pairs = other.flatMap((x, i) =>
        other.slice(i + 1).map((y) => [x, y]),
      );
      const chosen = only(pairs.filter(([x, y]) => x + y === target));
      return [
        chosen,
        mark(
          `한 칸의 크기가 같으므로 전체 ${add(star, a, b, c, d)}칸을 똑같이 나누면 한 부분은 ${div(total, 2)}칸이다.`,
          "다섯 조각으로 전체를 셌다.",
          "두 줄의 칸 수를 맞추어 반을 확인할 수 있다.",
          "부분마다 조각 수가 같아야 한다고 했다.",
        ),
        mark(
          `별 조각을 둔 부분에 더 필요한 것은 ${sub(total / 2, star)}칸이다. 나머지 한 조각만으로 이 칸 수가 되는 것은 없다. 가장 작은 세 조각도 ${add(a, b, c)}칸으로 필요한 수보다 크므로 두 조각을 고르는 경우만 남는다.`,
          "별 조각을 제외한 부족분을 정확히 구했다.",
          "고를 수 있는 조각을 큰 것부터 넣어 보아도 된다.",
          "부족분을 전체 크기에서 별 조각만 빼 구했다.",
        ),
        mark(
          `두 조각의 칸 수를 작은 것부터 짝지어 더하면 ${pairs.map((pair) => add(...pair)).join(", ")}이다. 필요한 ${n(target)}칸이 되는 짝은 ${list(chosen)}뿐이다. 나머지 조각은 다른 부분을 이루며, 전체가 이미 두 부분 크기의 합이어서 그 부분도 같은 칸 수이다.`,
          "합이 맞는 두 조각을 찾았다.",
          "별이 없는 부분의 칸 수를 직접 더해 확인해도 된다.",
          "합이 맞아도 두 조각 이외의 경우를 살피지 않았다.",
        ),
      ];
    },
    solve([star, ...other]) {
      const total = star + other.reduce<number>((a, b) => a + b, 0);
      const subsets = other.reduce<number[][]>(
        (sets, x) => [...sets, ...sets.map((s) => [...s, x])],
        [[]],
      );
      const chosen = only(
        subsets.filter(
          (s) => 2 * (star + s.reduce((a, b) => a + b, 0)) === total,
        ),
      );
      return [
        chosen,
        [[div(total, 2)], [sub(total / 2, star)], [list(chosen)]],
      ];
    },
  }),
  family({
    key: "two-cut-plans-for-lost-length",
    lesson: 1,
    difficulty: "심화상",
    title: "두 나눔 계획으로 전체 길이 찾기",
    insight:
      "훼손 전후의 서로 다른 기준으로 가능한 전체 길이를 가르고, 두 몫의 차가 맞는 경우만 확정한다.",
    prerequisites: [p.divide, p.subtract],
    prompt:
      "한 칸의 크기가 같은 종이띠의 처음 길이가 $@$칸, $@$칸, $@$칸 중 하나라는 기록이 있습니다. 처음 길이 그대로라면 똑같은 두 부분으로 남김없이 나눌 수 있습니다. 끝에서 $@$칸을 잘라 낸 뒤에는 남은 띠를 똑같은 세 부분으로 남김없이 나눌 수 있습니다. 처음 한 부분은 줄어든 띠의 한 부분보다 $@$칸 더 깁니다. 처음 길이와 두 계획에서 한 부분씩의 칸 수를 순서대로 구하고 이유를 설명하세요.",
    editions: [
      [14, 20, 23, 2, 3],
      [16, 22, 27, 1, 4],
      [18, 24, 31, 3, 5],
      [20, 26, 29, 2, 5],
    ],
    answer: ([total, first, second]) =>
      `${n(total)}칸, ${n(first)}칸, ${n(second)}칸`,
    explain([a, b, c, trim, gap]) {
      const options = [a, b, c];
      const even = options.filter((x) => x % 2 === 0);
      const candidates = even.filter((x) => (x - trim) % 3 === 0);
      const total = only(
        candidates.filter((x) => x / 2 - (x - trim) / 3 === gap),
      );
      return [
        [total, total / 2, (total - trim) / 3],
        mark(
          `처음 한 부분의 두 배가 전체이다. ${even.map((x) => div(x, 2)).join(", ")}로 나눌 수 있고 ${n(c)}칸은 홀수여서 처음부터 두 같은 부분을 만들 수 없다.`,
          "처음 조건에 맞는 길이를 골랐다.",
          "같은 수를 두 번 더해 나오는 길이만 남겨도 된다.",
          "홀수 길이도 칸을 쪼개지 않고 나눌 수 있다고 했다.",
        ),
        mark(
          `남은 길이는 차례로 ${even.map((x) => sub(x, trim)).join(", ")}칸이다. 두 경우 모두 ${candidates.map((x) => div(x - trim, 3)).join(", ")}칸씩 세 부분을 만들 수 있다.`,
          "잘라 낸 칸을 뺀 뒤 나누었다.",
          "후보별로 잘라 내기 전후의 칸 수를 표로 나타내도 된다.",
          "처음 전체를 그대로 세 부분으로 나누었다.",
        ),
        mark(
          `각 경우에 처음 한 부분에서 나중 한 부분을 빼면 ${candidates.map((x) => sub(x / 2, (x - trim) / 3)).join(", ")}칸이다. 차가 ${n(gap)}칸인 처음 길이는 ${n(total)}칸뿐이고, 두 몫은 ${n(total / 2)}칸과 ${n((total - trim) / 3)}칸이다.`,
          "두 몫의 차를 올바르게 비교했다.",
          "나중의 몫에 주어진 차를 더해 처음의 몫과 맞춰도 된다.",
          "두 한 부분 대신 전체 길이의 차를 확인했다.",
        ),
      ];
    },
    solve([a, b, c, trim, gap]) {
      const [first, second] = only(
        range(1, Math.max(a, b, c)).flatMap((second) => {
          const first = second + gap;
          return 2 * first === 3 * second + trim &&
            [a, b, c].some((x) => x === 2 * first)
            ? [[first, second]]
            : [];
        }),
      );
      return [
        [first * 2, first, second],
        [[div(first * 2, 2)], [div(second * 3, 3)], [sub(first, second)]],
      ];
    },
  }),
];
