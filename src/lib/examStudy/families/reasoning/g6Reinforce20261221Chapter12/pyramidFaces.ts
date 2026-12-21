import {
  chapter12Family,
  mark,
  markMethods,
  proof,
  integer as num,
  equalityResult as result,
  numbers,
  cycle,
  range,
  solid,
  solidBaseSides,
  cm,
  square,
  requireCondition,
} from "./shared";

const parallelCut = chapter12Family({
  key: "pyramid-cut-faces",
  lesson: 4,
  difficulty: "심화하",
  title: "각뿔을 잘라 새 밑면과 남은 면 구별하기",
  prerequisites: ["e4-2-6-1-c6", "e5-2-5-3-c1"],
  insight:
    "밑면과 평행하게 자른 뒤에는 꼭대기가 남은 조각만 삼각형 옆면들이 한 점에 모인다는 점을 확인한다.",
  prompt:
    "그림과 같이 밑면이 $@$각형인 각뿔을 꼭대기 점 $\\mathrm{P}$와 원래 밑면을 지나지 않도록 밑면과 평행한 면으로 한 번 잘랐다. 잘린 두 조각을 떼어 놓았을 때 어느 조각이 각뿔인지 설명하시오. 그 각뿔의 옆면 수와, 두 조각을 통틀어 삼각형이 아닌 면의 수를 구하시오. 그림은 자르기 전의 각뿔을 나타낸다.",
  editions: [[4], [5], [6], [7]],
  figure: ([n]) => solid("pyramid", n),
  explain([n]) {
    const answer = `꼭대기가 있는 조각, ${num(n)}개, ${num(n + 3)}개`;
    return {
      answer,
      ...markMethods(
        "자르는 면이 밑면과 평행하므로 원래 각뿔의 삼각형 옆면을 한 장씩 가로지른다.",
        [
          mark(
            `꼭대기가 있는 조각에서 잘린 자리는 ${num(n)}각형 밑면이다. 꼭대기를 포함하는 삼각형 옆면 ${num(n)}개가 한 점에 모이므로 이 조각은 각뿔이다.`,
            "꼭대기를 포함하는 조각의 옆면이 삼각형임을 확인했다.",
            "새 밑면의 각 변을 꼭대기와 이어 옆면을 다시 세어도 된다.",
            "원래 밑면을 포함한 조각이 언제나 각뿔이라고 보았다.",
          ),
          mark(
            `꼭대기가 없는 조각에는 평행한 ${num(n)}각형 면 두 장이 있고, 원래 삼각형 옆면의 남은 부분은 모두 사각형이다. 삼각형 옆면들이 한 점으로 모이지 않으므로 이 조각은 각뿔이 아니다.`,
            "꼭대기를 잘라 낸 옆면이 사각형으로 남음을 찾았다.",
            "꼭대기에서 양쪽으로 나가는 두 변을 자른 뒤 남은 네 변을 세어도 된다.",
            "꼭대기가 없는 조각의 옆면도 삼각형으로 셌다.",
          ),
          mark(
            `삼각형이 아닌 면은 위 조각의 밑면 한 장, 아래 조각의 평행한 두 면과 사각형 옆면 ${num(n)}장이다. 모두 ${num(`1+2+${n}=${n + 3}`)}장이다.`,
            "아래 조각에서 삼각형이 아닌 면을 바르게 세었다.",
            "두 조각의 전체 면 수에서 삼각형 옆면 수를 빼도 된다.",
            "떼어 놓은 두 절단면을 한 번만 셌다.",
          ),
        ],
        `따라서 각뿔은 꼭대기가 있는 조각이고, 답은 차례로 옆면 ${num(n)}개와 삼각형이 아닌 면 ${num(n + 3)}개이다.`,
      ),
    };
  },
  check([n], figure) {
    requireCondition(solidBaseSides(figure) === n);
    const top = [n, ...Array<number>(n).fill(3)];
    const bottom = [n, n, ...Array<number>(n).fill(4)];
    const all = [...top, ...bottom].filter((x) => x !== 3).length;
    return proof(
      `꼭대기가 있는 조각, ${num(n)}개, ${num(all)}개`,
      n,
      "사각형",
      result(all),
    );
  },
});

const baseJoin = chapter12Family({
  key: "back-to-back-bases",
  lesson: 4,
  difficulty: "심화하",
  title: "각뿔 두 개를 맞붙였을 때 밖에 남는 삼각형",
  prerequisites: ["e5-2-3-1-c1", "e4-2-6-1-c6"],
  insight:
    "서로 합동인 밑면을 다 덮어 접합하면 삼각형 면들만 남지만, 그 면들의 꼭대기는 하나로 합쳐지지 않음을 구별한다.",
  prompt:
    "그림과 같이 꼭대기 점 $\\mathrm{P}$를 표시한 각뿔이 있다. 이와 밑면이 합동인 각뿔을 하나 더 만들었다. 두 밑면은 $@$각형이다. 두 밑면이 서로 완전히 포개지게 각뿔 두 개를 바깥쪽으로 맞붙인다. 맞붙인 곳의 둘레에서 서로 닿는 두 삼각형은 한 평면에 놓이지 않는다. 새 입체의 겉에 남은 면 중 삼각형은 몇 개이고, 꼭대기 두 점 중 어느 쪽에도 닿지 않는 면은 몇 개인지 구하시오. 옛날 밑면이 새 입체의 밑면으로 남는지도 함께 설명하시오.",
  editions: [[4], [5], [6], [8]],
  figure: ([n]) => solid("pyramid", n),
  explain([n]) {
    const answer = `삼각형 ${num(2 * n)}개, 어느 꼭대기에도 닿지 않는 면 ${num(0)}개, 맞붙인 밑면은 겉에 남지 않음`;
    return {
      answer,
      ...markMethods(
        "두 각뿔의 꼭대기는 맞붙이는 면의 서로 반대쪽에 있다.",
        [
          mark(
            "밑면끼리 완전히 맞붙으므로 합동인 두 밑면은 모두 입체 안에 들어간다. 따라서 맞붙인 밑면은 겉에 남지 않는다.",
            "맞붙인 자리에서 밑면 한 장 이상이 가려짐을 설명했다.",
            "둘을 떼어 내야 다시 보이는 면이 어느 면인지 살펴도 된다.",
            "맞붙인 자리 둘레가 겉에 보인다는 이유로 밑면 자체도 겉에 남는다고 보았다.",
          ),
          mark(
            `각뿔마다 밑면의 변 ${num(n)}개에 삼각형 옆면이 하나씩 닿는다. 이 옆면들은 가려지거나 한 평면으로 합쳐지지 않으므로 겉의 삼각형은 ${num(`${n}\\times2=${2 * n}`)}개이다.`,
            "한 각뿔에 남아 있는 삼각형 옆면 수를 구했다.",
            "두 모형의 겉면에 각각 다른 색을 붙여 한 색씩 세어도 된다.",
            "서로 닿는 삼각형 두 장을 언제나 한 면으로 합쳤다.",
          ),
          mark(
            `모든 삼각형은 처음 속했던 각뿔의 꼭대기에 닿는다. 따라서 둘 중 어느 꼭대기에도 닿지 않는 겉면은 ${num(0)}개이다.`,
            "한쪽 각뿔의 삼각형들이 그쪽 꼭대기에 닿음을 밝혔다.",
            "겉면을 한 장씩 훑어 어느 꼭대기에 닿는지 나누어도 된다.",
            "맞붙이기 전의 밑면을 꼭대기에 닿지 않는 겉면으로 세었다.",
          ),
        ],
        "두 꼭대기가 따로 있고 한 꼭대기에 모든 옆면이 모이지 않으므로 합친 입체는 각뿔이 아니다.",
      ),
    };
  },
  check([n]) {
    const triangles = range(1, n).flatMap((i) => [
      [i, "위"],
      [i, "아래"],
    ]);
    return proof(
      `삼각형 ${num(triangles.length)}개, 어느 꼭대기에도 닿지 않는 면 ${num(triangles.filter((parts) => parts.length === 1).length)}개, 맞붙인 밑면은 겉에 남지 않음`,
      "맞붙인 밑면",
      result(triangles.length),
      0,
    );
  },
});

const overlaps = chapter12Family({
  key: "two-laterals-overlap",
  lesson: 4,
  difficulty: "심화중",
  title: "각뿔에 붙인 두 색 띠에서 겹치는 삼각형",
  prerequisites: ["e4-2-6-2-c1", "e5-1-6-4-c4"],
  insight:
    "같은 넓이의 삼각형 옆면만 세도록 밑면 기록을 먼저 제외하고, 두 색의 면 수와 덮인 전체 면 수의 차로 겹침을 찾아낸다.",
  prompt:
    "그림과 같이 밑면이 정$@$각형인 각뿔의 옆면은 꼭대기 점 $\\mathrm{P}$에서 만나고 모두 합동인 삼각형이다. 옆면의 밑변은 $@\\,\\mathrm{cm}$, 이 밑변에 대한 삼각형의 높이는 $@\\,\\mathrm{cm}$이다. 파란 종이는 밑면의 일부와 옆면 몇 장 전체에, 노란 종이는 옆면 몇 장 전체에 붙였다. 파란 종이 중 밑면에 쓴 부분은 $@\\,\\mathrm{cm}^2$이고 파란 종이 전체는 $@\\,\\mathrm{cm}^2$, 노란 종이 전체는 $@\\,\\mathrm{cm}^2$이다. 어느 종이도 붙지 않은 옆면은 $@$장이다. 두 색이 모두 붙은 옆면은 몇 장인지 구하고 설명하시오.",
  editions: [
    [4, 6, 5, 30, 75, 45, 0],
    [5, 4, 6, 20, 56, 36, 1],
    [6, 4, 5, 30, 70, 40, 1],
    [8, 4, 5, 50, 100, 60, 1],
  ],
  figure: ([n]) => solid("pyramid", n),
  explain([n, b, h, base, blue, yellow, empty]) {
    const a = (b * h) / 2,
      pure = blue - base,
      p = pure / a,
      q = yellow / a,
      covered = n - empty,
      overlap = p + q - covered;
    const answer = `${num(overlap)}장`;
    return {
      answer,
      ...markMethods(
        "밑면은 꼭대기와 만나지 않는 정다각형이다. 두 색이 겹쳐 있는지는 밑면의 각 변에서 꼭대기로 이어지는 삼각형 옆면만 살핀다.",
        [
          mark(
            `옆면 한 장의 넓이는 ${square(`${b}\\times${h}\\div2=${a}`)}이다. 파란 종이에서 밑면에 붙인 부분을 빼면 ${square(`${blue}-${base}=${pure}`)}가 옆면에 쓰였다.`,
            "삼각형 옆면 한 장의 넓이를 구했다.",
            "파란 종이에서 밑면을 먼저 빼고 옆면의 한 장 넓이를 나중에 구해도 된다.",
            "밑면에 붙인 파란 종이도 삼각형 옆면 장수에 넣었다.",
          ),
          mark(
            `파란 종이가 붙은 옆면은 ${num(`${pure}\\div${a}=${p}`)}장이고, 노란 종이가 붙은 옆면은 ${num(`${yellow}\\div${a}=${q}`)}장이다. 종이가 붙은 실제 옆면 수는 ${num(`${n}-${empty}=${covered}`)}장이다.`,
            "한 색의 종이가 붙은 옆면 수를 구했다.",
            "색별 옆면과 실제로 종이가 붙은 옆면을 그림에서 따로 색칠해 세어도 된다.",
            "종이가 붙지 않은 옆면을 포함하여 모두 붙었다고 보았다.",
          ),
          mark(
            `각 색에서 센 옆면 수를 더하면 두 색이 모두 붙은 옆면만 두 번 센다. 실제로 종이가 붙은 옆면 수를 한 번 빼면 겹친 수 ${num(`${p}+${q}-${covered}=${overlap}`)}가 남는다.`,
            "두 색이 겹친 면이 두 번 세어졌음을 알아냈다.",
            "노란색이 붙은 면에서 파란색이 없는 면 수를 빼도 된다.",
            "두 색의 옆면 수 가운데 더 작은 수를 그대로 겹친 수로 보았다.",
          ),
        ],
        `따라서 두 색이 모두 붙은 옆면은 ${answer}이다.`,
      ),
    };
  },
  check([n, b, h, base, blue, yellow, empty]) {
    const a = (b * h) / 2;
    const k = range(0, n - empty);
    const [records] = k.flatMap((p) =>
      k.flatMap((q) =>
        k.flatMap((overlap) => {
          const all = p + q + overlap;
          return all === n - empty &&
            (p + overlap) * a + base === blue &&
            (q + overlap) * a === yellow
            ? [{ overlap, all }]
            : [];
        }),
      ),
    );
    return proof(
      `${num(records.overlap)}장`,
      result(square(a)),
      result(records.all),
      result(records.overlap),
    );
  },
});

const twoTriangleShapes = chapter12Family({
  key: "rectangle-base-pyramid-panels",
  lesson: 4,
  difficulty: "심화중",
  title: "각뿔 옆면 두 종류에서 복원하는 직사각형 밑면",
  prerequisites: ["e5-1-6-4-c4", "e5-1-6-1-c3"],
  insight:
    "마주 보는 두 삼각형이 각각 합동임을 이용해 빠진 종류의 넓이를 복원하고, 삼각형의 밑변에서 밑면의 두 변을 정한다.",
  prompt:
    "밑면이 직사각형인 각뿔이 있다. 꼭대기는 밑면의 중심 바로 위에 있다. 한 쌍의 마주 보는 삼각형 옆면 중 한 장의 넓이는 $@\\,\\mathrm{cm}^2$이고 그 삼각형에서 밑면의 변에 대한 높이는 $@\\,\\mathrm{cm}$이다. 다른 쌍의 삼각형 옆면에서 밑면의 변에 대한 높이는 $@\\,\\mathrm{cm}$이다. 옆면 네 장의 넓이의 합은 $@\\,\\mathrm{cm}^2$이다. 밑면을 두르는 끈의 길이를 구하시오.",
  editions: [
    [208, 13, 20, 616],
    [340, 17, 25, 1080],
    [450, 25, 30, 1320],
    [1230, 41, 50, 3360],
  ],
  explain([a, h1, h2, total]) {
    const b = (total - 2 * a) / 2,
      x = (2 * a) / h1,
      y = (2 * b) / h2,
      p = 2 * (x + y);
    const answer = cm(p);
    return {
      answer,
      ...markMethods(
        "삼각형 옆면의 밑변은 꼭대기에 닿지 않는 직사각형 밑면의 변이다. 이 변의 길이 두 종류를 구하면 밑면의 둘레를 알 수 있다.",
        [
          mark(
            `밑면의 중심 바로 위에 꼭대기가 있으므로 직사각형에서 마주 보는 두 밑변에 붙은 삼각형은 같은 크기이다. 넓이를 아는 쌍을 빼면 다른 쌍에는 ${square(`${total}-${a}\\times2=${2 * b}`)}가 남고, 한 장의 넓이는 ${square(b)}이다.`,
            "한 쌍의 넓이를 두 배로 세었다.",
            "옆면 네 장의 넓이의 합을 둘로 나눈 뒤 넓이를 아는 한 장을 빼도 된다.",
            "넓이를 아는 옆면 한 장만 빼었다.",
          ),
          mark(
            `삼각형 넓이의 두 배를 그 삼각형의 높이로 나누면 밑변의 길이이다. 두 종류의 밑변은 각각 ${cm(`${a}\\times2\\div${h1}=${x}`)}와 ${cm(`${b}\\times2\\div${h2}=${y}`)}이다.`,
            "한 종류의 밑변 길이를 바르게 찾았다.",
            "삼각형의 넓이와 높이에 맞는 밑변의 길이를 곱으로 확인해도 된다.",
            "옆면 삼각형의 높이를 밑면의 변으로 사용했다.",
          ),
          mark(
            `두 밑변이 직사각형의 이웃한 변이다. 각각 두 개씩 더한 둘레는 ${cm(`(${x}+${y})\\times2=${p}`)}이다.`,
            "밑면 둘레에 두 길이가 두 번씩 들어감을 설명했다.",
            "밑면의 네 변을 순서대로 더해도 된다.",
            "가로와 세로를 한 번씩만 더했다.",
          ),
        ],
        `따라서 필요한 끈의 길이는 ${answer}이다.`,
      ),
    };
  },
  check([a, h1, h2, total]) {
    const [found] = range(1, total).flatMap((x) =>
      range(1, Math.ceil(total / h2)).flatMap((y) => {
        const u = (x * h1) / 2,
          v = (y * h2) / 2;
        return a === u && u + v + u + v === total ? [{ x, y, v }] : [];
      }),
    );
    return proof(
      cm(found.x + found.y + found.x + found.y),
      square(found.v),
      [result(cm(found.x)), result(cm(found.y))],
      result(cm(2 * (found.x + found.y))),
    );
  },
});

function ringText(blues: readonly number[]) {
  return `${numbers(blues)}번`;
}

const twoColors = chapter12Family({
  key: "closed-colored-caps",
  lesson: 4,
  difficulty: "심화상",
  title: "옆면 삼각형의 색을 이으며 닫는 각뿔",
  prerequisites: ["e4-2-6-1-c6", "e5-2-5-5-c3"],
  insight:
    "이웃 삼각형이 공유하는 꼭대기 쪽 모서리의 색을 밑면 꼭짓점에 하나씩 대응시켜, 삼각형에 적힌 두 색과 맞는 모든 배치를 찾는다.",
  prompt:
    "한 각뿔에서 밑면의 꼭짓점에 둘레를 따라 $1$번부터 $@$번까지 번호를 붙였다. 꼭대기에서 밑면 꼭짓점으로 내려가는 각 모서리는 파랑 또는 빨강이다. 이웃한 삼각형에서 함께 쓰는 모서리에는 같은 색으로 칠해야 한다. 옆면 하나를 보면 꼭대기에서 내려오는 두 모서리의 색이 둘 다 파랑, 둘 다 빨강, 하나씩인 경우가 있다. 둘 다 파랑인 옆면이 $@$장이고, 하나씩인 옆면이 $@$장이다. $@$번 꼭짓점으로 내려가는 모서리가 파랑이라고 알려져 있다. 파란 모서리가 내려오는 꼭짓점 번호의 묶음을 가능한 대로 모두 쓰고, 빠짐없음을 설명하시오.",
  editions: [
    [5, 1, 2, 1],
    [6, 2, 2, 2],
    [7, 3, 2, 3],
    [8, 4, 2, 4],
  ],
  explain([n, bb, changes, known]) {
    const k = bb + 1;
    const rows = range(0, k - 1)
      .map((d) =>
        cycle(range(1, n), (known - d - 1 + n) % n, k).sort((a, b) => a - b),
      )
      .sort((a, b) => a.join().localeCompare(b.join()));
    const answer = rows.map(ringText).join(" 또는 ");
    return {
      answer,
      ...markMethods(
        "밑면의 이웃한 두 꼭짓점이 각 옆면의 밑변을 만든다. 따라서 그 두 번호에 내려오는 모서리의 색을 비교하면 삼각형의 색 기록을 읽을 수 있다.",
        [
          mark(
            `둘레를 한 바퀴 돌 때 두 색이 있는 삼각형 ${num(changes)}장을 지나는 순간에만 색이 바뀐다. 파랑으로 들어가는 자리와 빨강으로 돌아가는 자리가 한 곳씩이므로 파랑은 끊기지 않고 한 묶음이다.`,
            "두 색이 있는 옆면이 색이 바뀌는 자리임을 찾았다.",
            "빨강을 기준으로 바뀌는 자리를 표시해 파랑 묶음이 한 번만 나옴을 보여도 된다.",
            "색이 다른 옆면의 수를 파란 모서리의 수로 보았다.",
          ),
          mark(
            `파란 모서리 묶음 안에서 연달아 만나는 두 파란 모서리 사이에 파랑만 있는 삼각형이 ${num(bb)}장 있다. 따라서 이어진 파란 모서리는 ${num(`${bb}+1=${k}`)}개이다.`,
            "파랑만 있는 옆면이 이어진 묶음 안쪽에 있음을 찾았다.",
            "두 색이 있는 삼각형의 파란 쪽을 반 장씩 세고, 파랑만 있는 삼각형을 한 장씩 세어도 된다.",
            "두 모서리 사이의 삼각형 수를 모서리 수와 똑같이 셌다.",
          ),
          mark(
            `알려진 ${num(known)}번은 묶음의 첫째 자리부터 ${num(k)}번째 자리까지 어느 곳에도 올 수 있다. 그 자리를 한 칸씩 바꾸어 묶음을 찾으면 ${answer}이다. 각 묶음에서 한 번 파랑으로 들어가고 한 번 빨강으로 돌아오며, 묶음 안에는 파랑만 있는 삼각형이 ${num(bb)}장 있다.`,
            "알려진 번호를 포함하는 올바른 묶음을 한 가지 썼다.",
            "각 번호를 파란 묶음의 시작 번호로 차례로 정해 알려진 번호를 포함하는지 확인해도 된다.",
            "마지막 번호 뒤에 처음 번호가 이어지는 경우를 놓쳤다.",
          ),
        ],
        `따라서 가능한 파란 모서리의 밑면 꼭짓점 번호는 ${answer}이다.`,
      ),
    };
  },
  check([n, bb, changes, known]) {
    const nums = range(1, n);
    const masks = range(1, (1 << n) - 2).filter((mask) => {
      const blue = (i: number) => (mask & (1 << (i - 1))) !== 0;
      const mixed = nums.filter((i) => blue(i) !== blue((i % n) + 1)).length;
      const same = nums.filter((i) => blue(i) && blue((i % n) + 1)).length;
      return blue(known) && mixed === changes && same === bb;
    });
    const rows = masks
      .map((mask) => nums.filter((i) => (mask & (1 << (i - 1))) !== 0))
      .sort((a, b) => a.join().localeCompare(b.join()));
    const answer = rows.map(ringText).join(" 또는 ");
    return proof(answer, changes, result(rows[0].length), answer);
  },
});

function gapResult(min: number, max: number) {
  return min === max ? num(min) : numbers(range(min, max));
}

const wraps = chapter12Family({
  key: "paint-gap-range",
  lesson: 4,
  difficulty: "심화상",
  title: "색이 갈리는 모서리로 복원한 옆면 띠의 빈틈",
  prerequisites: ["e4-2-6-1-c6", "e5-1-6-1-c1"],
  insight:
    "옆면의 순환이 칠한 묶음과 비운 묶음을 번갈아 만든다는 점에서, 경계 수로 비운 묶음의 수를 되찾고 최대 빈틈의 범위를 구한다.",
  prompt:
    "밑면이 $@$각형인 각뿔에서 삼각형 옆면 중 $@$장을 골라 칠했다. 칠한 면과 칠하지 않은 면이 맞닿는 모서리는 $@$개이다. 밑면은 칠하지 않았으며, 여기서 모서리는 옆면 두 장이 맞닿는 모서리만 센다. 칠하지 않은 이웃 옆면을 한 덩어리씩 모을 때, 가장 큰 덩어리에 든 옆면의 수로 가능한 값을 모두 구하고 빠짐없는 이유를 쓰시오.",
  editions: [
    [10, 4, 4],
    [11, 4, 6],
    [12, 5, 6],
    [14, 6, 8],
  ],
  explain([n, paint, boundary]) {
    const blocks = boundary / 2,
      left = n - paint,
      min = Math.ceil(left / blocks),
      max = left - blocks + 1;
    const answer = `${gapResult(min, max)}장`;
    const witnesses = range(min, max).map((m) => {
      const remains = left - m;
      const q = Math.floor(remains / (blocks - 1)),
        extra = remains % (blocks - 1);
      return num(
        `(${[m, ...range(1, blocks - 1).map((i) => q + Number(i <= extra))].join(",")})`,
      );
    });
    return {
      answer,
      ...markMethods(
        "모든 옆면은 밑면의 한 변에서 꼭대기로 이어진다. 밑면의 둘레 순서로 돌면 이웃한 옆면도 차례로 만난다.",
        [
          mark(
            `칠하지 않은 덩어리 하나마다 들어가는 쪽과 나오는 쪽에서 칠한 면을 만나므로 색이 갈리는 모서리가 둘이다. 칠하지 않은 덩어리 수는 ${num(`${boundary}\\div2=${blocks}`)}이고, 칠하지 않은 면은 모두 ${num(`${n}-${paint}=${left}`)}장이다.`,
            "칠하지 않은 덩어리마다 색이 갈리는 곳이 둘임을 찾았다.",
            "칠한 덩어리와 칠하지 않은 덩어리가 번갈아 나온다고 생각해도 된다.",
            "밑면과 옆면 사이의 모서리도 색이 갈리는 모서리에 넣었다.",
          ),
          mark(
            `모든 덩어리를 ${num(min - 1)}장 이하로 놓으면 많아야 ${num((min - 1) * blocks)}장이라 ${num(left)}장에 미치지 못한다. 가장 큰 덩어리 이외에도 ${num(blocks - 1)}곳에 한 장씩은 있어야 하므로 가장 큰 덩어리는 많아야 ${num(max)}장이다.`,
            "가장 큰 덩어리의 하한이나 상한 중 한 가지를 구했다.",
            "작은 빈틈부터 모두 채워야 할 면 수에 이르는지 표로 확인해도 된다.",
            "빈 덩어리를 허용해 한 덩어리에 모든 면을 넣었다.",
          ),
          mark(
            `그 사이의 가장 큰 값을 하나씩 정하고 나머지를 다른 덩어리에 똑같이 또는 한 장 차이로 나누면 ${witnesses.join(", ")}과 같이 된다. 각 경우에 덩어리 사이에 칠한 면을 하나씩 놓을 수 있고, 남은 칠한 면은 이미 칠한 곳에 이어 놓으면 된다. 따라서 ${answer}가 각각 가능하다.`,
            "가능한 가장 큰 수 하나에 실제 배치를 제시했다.",
            "칠한 덩어리마다 한 장을 먼저 놓고 사이 빈틈에 원하는 수만큼 칠하지 않은 면을 배치해도 된다.",
            "상한과 하한 사이의 값이 모두 가능하다고 하면서 배치를 제시하지 않았다.",
          ),
        ],
        `따라서 가장 큰 덩어리에 든 옆면 수의 가능한 값은 ${answer}이다.`,
      ),
    };
  },
  check([n, paint, boundary]) {
    const values = new Set<number>();
    for (const selected of range(1, (1 << n) - 2)) {
      const rim = range(0, n - 1).map((i) => (selected & (1 << i)) !== 0);
      if (
        rim.filter(Boolean).length !== paint ||
        rim.filter((b, i) => b !== rim[(i + 1) % n]).length !== boundary
      )
        continue;
      const first = rim.indexOf(true);
      let max = 0,
        run = 0;
      for (const colored of cycle(rim, first, n)) {
        run = colored ? 0 : run + 1;
        max = Math.max(max, run);
      }
      values.add(max);
    }
    const found = [...values].sort((a, b) => a - b);
    return proof(
      `${gapResult(found[0], found.at(-1)!)}장`,
      [result(boundary / 2), result(n - paint)],
      [num(found[0] - 1), num(found.at(-1)!)],
      `${gapResult(found[0], found.at(-1)!)}장`,
    );
  },
});

export const chapter12PyramidFaceFamilies = [
  parallelCut,
  baseJoin,
  overlaps,
  twoTriangleShapes,
  twoColors,
  wraps,
];
