import {
  chapter12Family,
  mark,
  markMethods,
  proof,
  integer as num,
  equalityResult as result,
  cm,
  square,
  numbers,
  range,
  cycle,
  pairs,
  requireCondition,
} from "./shared";

type Point = [number, number];

function crossNet(w: number, d: number, h: number) {
  const points: Record<string, Point> = {};
  const labels: Record<string, { text: string; dx: number; dy: number }> = {};
  const vertices = new Map<string, string>();
  const sides = new Map<string, { points: string[]; uses: number }>();
  const scale = 8;
  const rect = (
    face: string,
    text: string,
    x: number,
    y: number,
    width: number,
    height: number,
  ) => {
    const corners = [
      [x, y],
      [x + width, y],
      [x + width, y + height],
      [x, y + height],
    ];
    const keys = corners.map(([a, b]) => {
      const index = [a, b].join(",");
      const key = vertices.get(index) ?? `P${vertices.size}`;
      vertices.set(index, key);
      points[key] = [a * scale, b * scale];
      return key;
    });
    for (const [i, a] of keys.entries()) {
      const b = keys[(i + 1) % 4];
      const index = [a, b].sort().join(",");
      const side = sides.get(index) ?? { points: [a, b], uses: 0 };
      side.uses++;
      sides.set(index, side);
    }
    points[face] = [(x + width / 2) * scale, (y + height / 2) * scale];
    labels[face] = { text, dx: 0, dy: 4 };
  };
  rect("Top", "A", 0, -d, w, d);
  rect("Left", "B", -d, 0, d, h);
  rect("Front", "C", 0, 0, w, h);
  rect("Right", "D", w, 0, d, h);
  rect("Bottom", "E", 0, h, w, d);
  rect("Back", "F", 0, h + d, w, h);
  const segments = Object.fromEntries(
    [...sides.values()].map(({ points, uses }, i) => [
      `S${i}`,
      uses === 2 ? { points, dash: "5 4" } : points,
    ]),
  );
  return {
    version: 2,
    style: { padding: 18, font_size: 17 },
    points,
    segments,
    labels,
  };
}

function sameRimNet(n: number) {
  const width = 44;
  const h = 60;
  const points: Record<string, Point> = {};
  const segments: Record<
    string,
    string[] | { points: string[]; dash: string }
  > = {};
  const labels: Record<string, { text: string; dx: number; dy: number }> = {};
  const edge = (id: string, a: string, b: string, fold: boolean) => {
    segments[id] = fold ? { points: [a, b], dash: "5 4" } : [a, b];
  };
  for (const i of range(0, n)) {
    points[`T${i}`] = [i * width, 0];
    points[`B${i}`] = [i * width, h];
    edge(`V${i}`, `T${i}`, `B${i}`, i > 0 && i < n);
  }
  for (const i of range(0, n - 1)) {
    edge(`U${i}`, `T${i}`, `T${i + 1}`, i === 0 || i === n - 1);
    edge(`D${i}`, `B${i}`, `B${i + 1}`, false);
    const mid = `M${i}`;
    points[mid] = [(i + 0.5) * width, h / 2];
    labels[mid] = { text: String(i + 1), dx: 0, dy: 4 };
  }
  for (const [p, start] of [
    [0, 0],
    [1, n - 1],
  ]) {
    let x = start * width;
    let y = 0;
    let prev = `T${start}`;
    for (const k of range(1, n - 2)) {
      x += width * Math.cos(-Math.PI + (2 * Math.PI * k) / n);
      y += width * Math.sin(-Math.PI + (2 * Math.PI * k) / n);
      const next = `P${p}X${k}`;
      points[next] = [x, y];
      edge(`P${p}S${k}`, prev, next, false);
      prev = next;
    }
    edge(`P${p}S${n - 1}`, prev, `T${start + 1}`, false);
  }
  return {
    version: 2,
    style: { padding: 18, font_size: 17 },
    points,
    segments,
    labels,
  };
}

const sameEndRepair = chapter12Family({
  key: "same-rim-repair",
  lesson: 3,
  difficulty: "심화하",
  title: "같은 쪽에 붙인 두 밑면을 옮겨 전개도 고치기",
  prerequisites: ["e5-2-5-5-c3", "e4-2-6-2-c1"],
  insight:
    "옆면 띠의 위아래 두 둘레가 서로 다른 밑면을 닫고, 밑면의 한 변이 정다각형의 어느 변이든 될 수 있음을 이용한다.",
  prompt:
    "그림은 밑면이 정$@$각형인 각기둥을 만들려고 종이를 오려 붙인 것이다. 정다각형 두 장 중 왼쪽 장은 그대로 두고 오른쪽 장만 옮긴다. 단, 오른쪽 장을 붙일 직사각형의 번호는 $@$번 이상이어야 하며, 정다각형의 한 변을 직사각형의 가로 변 전체에 맞붙인다. 처음 그림을 그대로 접으면 왜 닫히지 않는지 설명하고, 제대로 접히도록 옮길 수 있는 자리를 위나 아래와 직사각형 번호로 모두 쓰시오.",
  editions: [
    [3, 2],
    [4, 2],
    [5, 3],
    [6, 3],
  ],
  figure: ([n]) => sameRimNet(n),
  explain([n, min]) {
    const places = range(min, n);
    const answer = `아래쪽 ${numbers(places)}번`;
    return {
      answer,
      ...markMethods(
        "직사각형 띠의 양끝 세로 변을 서로 맞대면 각기둥의 옆면이 만들어진다.",
        [
          mark(
            `띠의 위 가로 변 ${num(n)}개가 한 밑면의 둘레에 닿고 아래 가로 변 ${num(n)}개가 다른 밑면의 둘레에 닿는다.`,
            "위쪽 변들이 한 밑면에 닿음을 설명했다.",
            "띠를 세워 위와 아래 둘레를 각각 따라가도 된다.",
            "한 직사각형의 위아래 변이 같은 밑면에 닿는다고 생각했다.",
          ),
          mark(
            "처음에는 두 정다각형이 모두 위쪽에 붙어 있어 접으면 한쪽 밑면이 겹치고 아래쪽은 비어 있다. 오른쪽 장은 아래쪽으로 옮겨야 한다.",
            "아래쪽이 비어 있음을 찾았다.",
            "고정한 면을 먼저 닫은 뒤 다른 정다각형이 닿는 자리로 판단해도 된다.",
            "위쪽에서 다른 직사각형으로 옮기면 문제가 해결된다고 보았다.",
          ),
          mark(
            `정다각형의 모든 변은 길이가 같으므로 어느 아래쪽 가로 변에 붙여도 접어서 그 밑면을 맞게 닫을 수 있다. 아래쪽에서 ${num(min)}번 이상인 번호는 ${numbers(places)}번이다.`,
            "올바른 아래쪽 자리 한 곳을 찾았다.",
            "아래쪽의 번호를 하나씩 짚어 밑면의 변이 맞는지 확인해도 된다.",
            "번호 조건을 빠뜨려 아래쪽의 모든 직사각형을 답에 포함했다.",
          ),
        ],
        `따라서 옮겨 붙일 자리는 ${answer}이다.`,
      ),
    };
  },
  check([n, min], figure) {
    const { segments } = figure as ReturnType<typeof sameRimNet>;
    const topFolds = Object.entries(segments).filter(
      ([k, v]) => k.startsWith("U") && !Array.isArray(v),
    );
    const bottomFolds = Object.entries(segments).filter(
      ([k, v]) => k.startsWith("D") && !Array.isArray(v),
    );
    requireCondition(topFolds.length === 2 && bottomFolds.length === 0);
    const free = Object.keys(segments)
      .filter((k) => k.startsWith("D"))
      .map((k) => Number(k.slice(1)) + 1)
      .filter((i) => i >= min);
    return proof(
      `아래쪽 ${numbers(free)}번`,
      n,
      "아래쪽은 비어 있다",
      numbers(free),
    );
  },
});

const hingeReading = chapter12Family({
  key: "fold-line-total",
  lesson: 3,
  difficulty: "심화하",
  title: "접는 선 길이로 찾는 두 삼각형의 자리",
  prerequisites: ["e5-2-5-6-c1", "e5-2-5-6-c3"],
  insight:
    "종이에서 이미 이어진 옆면 두 곳과 두 밑면이 붙은 두 곳만 접는 선으로 구별하여 남은 붙임 길이를 찾는다.",
  prompt:
    "세 직사각형을 세로 변끼리 이어 한 줄로 놓고, 서로 합동인 삼각형 두 장을 띠의 위쪽과 아래쪽에 한 장씩 붙여 삼각기둥의 전개도를 만들었다. 직사각형 세 장의 세로는 모두 $@\\,\\mathrm{cm}$이고, 가로는 왼쪽부터 $@\\,\\mathrm{cm}$, $@\\,\\mathrm{cm}$, $@\\,\\mathrm{cm}$이다. 위쪽 삼각형은 $@$번째 직사각형에 붙였고, 이미 붙어 있는 면 사이의 접는 선 길이의 합은 $@\\,\\mathrm{cm}$이다. 아래쪽 삼각형은 몇 번째 직사각형에 붙였는지 구하고 까닭을 쓰시오.",
  editions: [
    [8, 3, 4, 5, 1, 24],
    [7, 5, 12, 13, 2, 31],
    [9, 6, 8, 10, 3, 36],
    [6, 9, 12, 15, 2, 36],
  ],
  explain([h, a, b, c, upper, total]) {
    const widths = [a, b, c],
      lid = widths[upper - 1],
      rest = total - 2 * h - lid;
    const lower = widths.indexOf(rest) + 1;
    const answer = `${num(lower)}번째`;
    return {
      answer,
      ...markMethods(
        "접는 선은 전개도에서 두 면이 이미 이어진 곳이다. 종이 가장자리에서 접을 때 서로 만나는 곳은 이 길이의 합에 넣지 않는다.",
        [
          mark(
            `직사각형 세 장을 한 줄로 이었으므로 이웃한 직사각형 사이의 접는 선은 두 군데이고 길이의 합은 ${cm(`${h}\\times2=${2 * h}`)}이다.`,
            "이웃한 직사각형이 세로 변을 공유함을 찾았다.",
            "직사각형의 공통 세로 변을 전개도에 표시해 세어도 된다.",
            "세 직사각형에 접는 선이 세로로 세 개 있다고 보았다.",
          ),
          mark(
            `위쪽 삼각형을 붙인 접는 선은 ${num(upper)}번째 직사각형의 위 가로 변으로 길이는 ${cm(lid)}이다. 옆면끼리 또는 위쪽 삼각형과 만나는 접는 선의 길이를 빼면 ${cm(`${total}-${2 * h}-${lid}=${rest}`)}이 남는다.`,
            "위쪽 삼각형을 붙인 선의 길이를 찾았다.",
            "위쪽과 아래쪽 삼각형 두 장을 붙인 선의 합을 먼저 구해도 된다.",
            "위쪽 삼각형과 띠가 맞닿은 변을 접는 선으로 세지 않았다.",
          ),
          mark(
            `아래쪽에서 가로가 ${cm(rest)}인 직사각형은 ${num(lower)}번째뿐이다. 이 가로 변에 삼각형의 같은 길이의 변을 붙이고 나머지 변의 길이가 이웃한 직사각형 가로와 맞게 놓으면 닫힌다.`,
            "가로 길이에서 아래쪽 자리를 바르게 찾았다.",
            "각 자리의 가로를 더해 주어진 접는 선 길이의 합과 맞는지 확인해도 된다.",
            "위쪽과 같은 직사각형에는 아래쪽 삼각형을 붙일 수 없다고 보았다.",
          ),
        ],
        `따라서 아래쪽 삼각형은 ${answer} 직사각형에 붙였다.`,
      ),
    };
  },
  check([h, a, b, c, up, total]) {
    const widths = [a, b, c];
    const [i] = range(1, 3).filter(
      (j) => h + widths[j - 1] + h + widths[up - 1] === total,
    );
    return proof(
      `${num(i)}번째`,
      result(cm(h + h)),
      result(cm(widths[i - 1])),
      i,
    );
  },
});

const oppositeFaces = chapter12Family({
  key: "opposite-stamp-areas",
  lesson: 3,
  difficulty: "심화중",
  title: "전개도를 접었을 때 마주 보는 면의 넓이",
  prerequisites: ["e5-2-5-6-c2", "e5-1-6-2-c2"],
  insight:
    "십자형 전개도의 맞은편 짝을 접은 뒤의 위치로 정하고, 한 쌍이라는 관계를 넓이의 차와 연결해 누락된 기록을 복원한다.",
  prompt:
    "그림은 직육면체의 전개도이다. $\\mathrm{A}$, $\\mathrm{B}$, $\\mathrm{C}$로 표시한 면의 넓이는 각각 $@\\,\\mathrm{cm}^2$, $@\\,\\mathrm{cm}^2$, $@\\,\\mathrm{cm}^2$이다. 전개도를 접었을 때 면 $\\mathrm{D}$의 맞은편, 면 $\\mathrm{E}$의 맞은편, 면 $\\mathrm{F}$의 맞은편이 각각 어디인지 쓰시오. 그런 다음 면 $\\mathrm{D}$와 면 $\\mathrm{E}$의 넓이 차, 면 $\\mathrm{F}$와 그 맞은편 면의 넓이의 합을 구하시오.",
  editions: [
    [24, 32, 48],
    [30, 42, 35],
    [40, 24, 60],
    [44, 28, 77],
  ],
  figure: ([a, b, c]) => {
    const w = Math.sqrt((a * c) / b);
    return crossNet(w, a / w, c / w);
  },
  explain([a, b, c]) {
    const diff = Math.abs(b - a),
      total = 2 * c;
    const answer = `$\\mathrm{B}$, $\\mathrm{A}$, $\\mathrm{C}$, ${square(diff)}, ${square(total)}`;
    return {
      answer,
      ...markMethods(
        "가운데 면 $\\mathrm{C}$를 바닥에 대고 그 네 변에 직접 이어진 직사각형을 접어 올린다.",
        [
          mark(
            "면 $\\mathrm{B}$와 면 $\\mathrm{D}$는 면 $\\mathrm{C}$의 왼쪽과 오른쪽에 붙어 있어 서로 마주 본다. 면 $\\mathrm{A}$와 면 $\\mathrm{E}$는 면 $\\mathrm{C}$의 위쪽과 아래쪽에 붙어 있어 이 둘도 서로 마주 본다.",
            "면 $\\mathrm{C}$에 붙은 두 쌍 중 한 쌍을 바르게 찾았다.",
            "중심 면 $\\mathrm{C}$에서 두 면을 하나씩 들어 올려 만나는지 살펴도 된다.",
            "그림에서 옆에 그려졌다는 이유로 두 면을 마주 보는 한 쌍으로 보았다.",
          ),
          mark(
            "면 $\\mathrm{F}$는 면 $\\mathrm{E}$의 바깥 변에서 한 번 더 접어 면 $\\mathrm{C}$의 맞은편을 막는다. 따라서 면 $\\mathrm{F}$의 맞은편은 면 $\\mathrm{C}$이다.",
            "면 $\\mathrm{F}$가 면 $\\mathrm{C}$에 직접 이어지지 않았음을 찾았다.",
            "면 $\\mathrm{C}$에 닿은 네 면을 제외하고 남은 한 면으로 면 $\\mathrm{C}$의 맞은편을 정해도 된다.",
            "면 $\\mathrm{F}$가 면 $\\mathrm{E}$에 이어져 있으므로 둘이 마주 본다고 보았다.",
          ),
          mark(
            `마주 보는 면은 서로 합동이다. 따라서 면 $\\mathrm{D}$의 넓이는 ${square(b)}, 면 $\\mathrm{E}$의 넓이는 ${square(a)}, 면 $\\mathrm{F}$의 넓이는 ${square(c)}이다. 면 $\\mathrm{D}$와 면 $\\mathrm{E}$의 넓이의 차는 ${square(diff)}이고, 면 $\\mathrm{F}$와 면 $\\mathrm{C}$의 넓이의 합은 ${square(total)}이다.`,
            "$\\mathrm{D}$, $\\mathrm{E}$, $\\mathrm{F}$ 중 한 면의 넓이를 구했다.",
            "같은 종류의 면에 같은 색칠을 하여 짝을 확인한 다음 넓이를 계산해도 된다.",
            "차를 물은 곳과 합을 물은 곳을 서로 바꾸었다.",
          ),
        ],
        `따라서 세 맞은편과 두 계산 결과는 차례로 ${answer}이다.`,
      ),
    };
  },
  check([a, b, c], figure) {
    const { labels, segments } = figure as ReturnType<typeof crossNet>;
    requireCondition(
      Object.values(segments).filter((edge) => !Array.isArray(edge)).length ===
        5,
    );
    return proof(
      `$\\mathrm{${labels.Left.text}}$, $\\mathrm{${labels.Top.text}}$, $\\mathrm{${labels.Front.text}}$, ${square(Math.abs(a - b))}, ${square(c + c)}`,
      "면 $\\mathrm{B}$와 면 $\\mathrm{D}$",
      "면 $\\mathrm{F}$의 맞은편은 면 $\\mathrm{C}$",
      [square(Math.abs(a - b)), square(c + c)],
    );
  },
});

const trapezoidOrder = chapter12Family({
  key: "swap-two-panels",
  lesson: 3,
  difficulty: "심화중",
  title: "사다리꼴 밑면에 맞게 직사각형의 자리 바꾸기",
  prerequisites: ["e5-2-5-6-c3", "e5-2-3-2-c5"],
  insight:
    "밑면의 변 길이뿐 아니라 둘레에서 이어지는 순서를 맞추고, 뒤집기와 회전을 허용한 모든 교환을 찾는다.",
  prompt:
    "각기둥의 두 밑면은 서로 합동인 사다리꼴이다. 밑면 둘레를 따라 네 변의 길이는 차례로 $@\\,\\mathrm{cm}$, $@\\,\\mathrm{cm}$, $@\\,\\mathrm{cm}$, $@\\,\\mathrm{cm}$이다. 알맞은 직사각형 옆면 네 장을 잘랐는데, 왼쪽부터 가, 나, 다, 라에 놓인 장의 가로 길이가 차례로 $@\\,\\mathrm{cm}$, $@\\,\\mathrm{cm}$, $@\\,\\mathrm{cm}$, $@\\,\\mathrm{cm}$이다. 높이는 모두 같고, 네 장을 옆자리와 이어 한 줄로 붙이려고 한다. 붙이기 전에 두 장의 자리만 한 번 맞바꿀 수 있다. 밑면은 돌리거나 뒤집어 놓을 수 있다. 접어 양쪽을 빈틈없이 막을 수 있도록 서로 바꿀 자리의 짝을 모두 쓰고 이유를 설명하시오.",
  editions: [
    [4, 5, 10, 5, 4, 10, 5, 5],
    [6, 5, 12, 5, 5, 6, 12, 5],
    [5, 6, 13, 6, 6, 6, 5, 13],
    [8, 7, 16, 7, 16, 8, 7, 7],
  ],
  explain(values) {
    const sides = values.slice(0, 4),
      widths = values.slice(4),
      names = ["가", "나", "다", "라"];
    const [short, leg, long] = sides;
    const solved = pairs(range(0, 3)).filter(([i, j]) => {
      const after = [...widths];
      [after[i], after[j]] = [after[j], after[i]];
      return Math.abs(after.indexOf(short) - after.indexOf(long)) === 2;
    });
    const answer = solved
      .map(([i, j]) => `${names[i]}와 ${names[j]}`)
      .join(", ");
    return {
      answer,
      ...markMethods(
        "띠의 맨 끝 두 직사각형도 접으면 모서리를 맞댄다. 따라서 가로 길이를 한 줄이 아니라 한 바퀴 도는 순서로 비교해야 한다.",
        [
          mark(
            `사다리꼴에서 길이 ${cm(short)}인 변과 길이 ${cm(long)}인 변은 마주 보고, 사이에 길이 ${cm(leg)}인 변이 하나씩 있어야 한다.`,
            "사다리꼴 둘레의 길이 순서를 읽었다.",
            "두 종류의 변을 서로 다른 색으로 칠해 서로 마주 보는 짝을 눈으로 찾아도 된다.",
            "길이의 목록만 같으면 순서는 아무래도 된다고 보았다.",
          ),
          mark(
            `두 마주 보는 길이의 직사각형은 처음에 둘레에서 이웃한다. 그 두 장끼리 바꾸어도 이웃이고, 길이 ${cm(leg)}인 장 둘끼리 바꾸어도 처음과 같다. 나머지는 마주 보는 길이 중 한 장과 ${cm(leg)}인 장 한 장을 서로 바꾸는 경우이다.`,
            "같은 길이인 두 장을 바꾸는 경우를 제외했다.",
            "서로 바꿀 수 있는 여섯 짝을 적고 두 길이의 자리를 추적해도 된다.",
            "띠의 맨 끝 두 장을 서로 이웃하지 않는다고 보았다.",
          ),
          mark(
            `그중 ${answer}를 서로 바꾸면 두 마주 보는 길이 사이에 ${cm(leg)}인 장이 하나씩 끼어든다. 다른 바꿈에서는 여전히 두 길이가 이웃한다. 이 조건이 맞으면 밑면을 맞는 위치로 돌리거나 뒤집어서 네 변을 모두 붙일 수 있다.`,
            "올바른 교환 한 쌍을 찾아 확인했다.",
            "사다리꼴 변의 순서를 시작 자리를 바꾸거나 거꾸로 읽어, 교환 뒤 띠의 순서와 모두 비교해도 된다.",
            "맞는 교환을 한 가지 찾은 뒤 나머지 짝을 확인하지 않았다.",
          ),
        ],
        `따라서 서로 맞바꿀 수 있는 자리의 짝은 ${answer}이다.`,
      ),
    };
  },
  check(values) {
    const [a, b, c, d, ...widths] = values;
    const possible = range(0, 3).flatMap((i) => [
      cycle([a, b, c, d], i, 4).join(),
      cycle([d, c, b, a], i, 4).join(),
    ]);
    const names = ["가", "나", "다", "라"];
    const swaps = pairs(range(0, 3)).filter(([i, j]) =>
      possible.includes(
        widths
          .map((n, k) => (k === i ? widths[j] : k === j ? widths[i] : n))
          .join(),
      ),
    );
    const answer = swaps
      .map(([i, j]) => `${names[i]}와 ${names[j]}`)
      .join(", ");
    return proof(answer, [cm(a), cm(c)], cm(b), answer);
  },
});

const tapeChoice = chapter12Family({
  key: "shortest-closure-tape",
  lesson: 3,
  difficulty: "심화상",
  title: "적게 드는 테이프로 두 전개도와 높이 비교하기",
  prerequisites: ["e5-2-5-6-c1", "e5-1-6-1-c2"],
  insight:
    "같은 삼각기둥에서도 그대로 남기는 접는 선의 종류가 다르므로, 주어진 최소 테이프 양을 두 전개도에 각각 되넣어 가능한 높이와 방식을 판별한다.",
  prompt:
    "한 변이 $@\\,\\mathrm{cm}$인 정삼각형을 밑면으로 하는 삼각기둥에 대해 두 전개도 가와 나를 만들 수 있다. 가는 직사각형 세 장을 가로로 이어 띠를 만든 뒤, 첫 직사각형의 위아래에 삼각형을 한 장씩 붙인다. 나는 한 삼각형의 세 변에 직사각형을 한 장씩 바깥쪽에 붙이고, 직사각형 한 장의 바깥 가로 변에 다른 삼각형을 붙인다. 접은 뒤 아직 이어지지 않은 모서리에만 테이프를 붙이고, 한 모서리는 한 번만 잰다. 두 전개도 중 테이프를 덜 쓰는 것을 골랐을 때의 테이프 길이는 $@\\,\\mathrm{cm}$이다. 높이가 자연수인 cm일 때 높이를 구하고, 가와 나 중 어느 것이 테이프를 덜 쓰는지 설명하시오. 같으면 같다고 쓰시오.",
  editions: [
    [6, 33],
    [8, 28],
    [7, 35],
    [9, 42],
  ],
  explain([w, total]) {
    const hA = total - 4 * w;
    const hB = (total - 2 * w) / 3;
    const h = hA >= w ? hA : hB;
    const la = 4 * w + h,
      lb = 2 * w + 3 * h;
    const winning = la === lb ? "같음" : la < lb ? "가" : "나";
    const answer = `${cm(h)}, ${winning}`;
    return {
      answer,
      ...markMethods(
        "접는 선에는 테이프를 붙이지 않고 두 면의 바깥 변이 포개져 생긴 모서리에만 붙인다.",
        [
          mark(
            `가는 높이 방향의 모서리 세 개 중 두 개가 띠 안에서 이어져 있다. 두 삼각형 둘레에서도 한 변씩 이어져 있어 가로 모서리 네 개만 테이프가 필요하다. 따라서 가에서 테이프는 밑면 변 ${num(4)}개와 높이 ${num(1)}개의 길이를 합한 만큼 든다.`,
            "가에서 테이프가 필요한 높이 방향의 모서리 수를 구했다.",
            "가의 자른 모서리를 한 쌍씩 포개 보며 그 길이를 더해도 된다.",
            "가의 옆면 띠 안에 접는 선을 테이프 길이에 넣었다.",
          ),
          mark(
            `나는 한 밑면의 세 변과 다른 밑면의 한 변이 이미 이어져 있다. 높이 방향 모서리는 모두 잘려 있으므로 밑면 변 ${num(2)}개와 높이 ${num(3)}개의 길이를 합한 만큼 테이프가 든다.`,
            "나에서 테이프가 필요한 밑면 모서리 수를 구했다.",
            "나에서 전개도를 접을 때 만나는 높이 방향 모서리를 모두 확인해도 된다.",
            "직사각형 세 장이 같은 삼각형에 붙어 있으므로 직사각형끼리도 이미 이어져 있다고 보았다.",
          ),
          mark(
            `두 길이를 비교하면 가에는 ${cm(w)}인 밑면 변이 두 개 더 들어가고, 나에는 높이가 두 번 더 들어간다. 높이가 ${cm(w)}보다 작을 때는 나가 더 적게, 클 때는 가가 더 적게 들고 같을 때는 두 양이 같다. 같은 때 테이프는 ${cm(5 * w)}이므로 주어진 ${cm(total)}를 기준으로 보면 ${winning === "같음" ? `높이는 ${cm(w)}이다.` : winning === "가" ? `가가 덜 쓰는 경우이다. 가의 네 가로 길이를 빼면 높이는 ${cm(`${total}-${4 * w}=${h}`)}이다.` : `나가 덜 쓰는 경우이다. 두 가로 길이를 빼고 셋으로 나누면 높이는 ${cm(`(${total}-${2 * w})\\div3=${h}`)}이다.`}`,
            "한 높이에서 가와 나의 테이프 길이를 각각 구했다.",
            "어느 전개도가 덜 드는지 두 경우의 높이를 각각 계산한 후 실제 테이프 양을 비교해도 된다.",
            "한 전개도에서 주어진 양이 나오면 다른 전개도가 더 적게 드는지는 확인하지 않았다.",
          ),
        ],
        `구한 높이에서 각각 테이프를 ${cm(la)}, ${cm(lb)} 쓰므로 조건에 맞는다.`,
      ),
    };
  },
  check([w, total]) {
    const [found] = range(1, total).flatMap((h) => {
      const all = 6 * w + 3 * h;
      const a = all - (2 * h + 2 * w),
        b = all - 4 * w;
      return Math.min(a, b) === total ? [{ h, a, b }] : [];
    });
    const { h, a, b } = found;
    return proof(
      `${cm(h)}, ${a === b ? "같음" : a < b ? "가" : "나"}`,
      [4, 1],
      [2, 3],
      a === b ? cm(h) : result(cm(h)),
    );
  },
});

const stripStart = chapter12Family({
  key: "all-allowed-seams",
  lesson: 3,
  difficulty: "심화상",
  title: "두 밑면을 붙인 면의 간격을 만드는 절개 위치",
  prerequisites: ["e6-1-2-2-c2", "e5-2-5-5-c1"],
  insight:
    "각기둥의 순환하는 옆면 번호를 한 줄로 펼칠 때 자르는 위치에 따라 두 사이 간격이 달라지는 경우를 모두 찾는다.",
  prompt:
    "밑면이 정$@$각형인 각기둥의 옆면에 한 방향으로 돌며 차례로 번호를 붙였다. 첫 번호는 $1$번이고 마지막 번호 뒤에는 다시 $1$번이 온다. 이 모형을 펼쳐 옆면을 한 줄로 잇고, 위쪽 밑면은 $@$번 옆면의 위에, 아래쪽 밑면은 $@$번 옆면의 아래에 한 변씩 붙여 둔다. 펼친 종이에서 두 밑면을 붙인 옆면 사이에 끼어 있는 직사각형은 정확히 $@$장이어야 한다. 자를 수 있는 높이 방향 모서리를 모두 찾고, 각 모서리의 양옆 면 번호를 짝지어 쓰시오.",
  editions: [
    [5, 1, 3, 1],
    [6, 2, 4, 3],
    [7, 2, 5, 3],
    [8, 3, 8, 4],
  ],
  explain([n, up, down, gap]) {
    const first = cycle(range(1, n), up - 1, ((down - up + n) % n) + 1);
    const second = cycle(range(1, n), down - 1, ((up - down + n) % n) + 1);
    const keep = first.length - 2 === gap ? first : second;
    const cut = first.length - 2 === gap ? second : first;
    const choices = cut
      .slice(0, -1)
      .map((a, i) => [a, cut[i + 1]].sort((p, q) => p - q))
      .sort(([a, b], [c, d]) => a - c || b - d);
    const display = choices
      .map((pair) => num(`(${pair.join(",")})`))
      .join(", ");
    const ends = `${numbers(keep)}번`;
    const answer = display;
    return {
      answer,
      ...markMethods(
        "옆면은 처음에 한 바퀴 이어져 있으나 높이 방향 모서리 한 곳을 자르면 그 양옆 면이 띠의 두 끝이 된다.",
        [
          mark(
            `두 밑면 붙임 자리 사이를 한 방향으로 돌면 ${numbers(first)}번, 다른 쪽 길을 따라가면 ${numbers(second)}번이다. 그 사이에 끼어 있는 직사각형은 각각 ${num(first.length - 2)}장과 ${num(second.length - 2)}장이다.`,
            "둘레에서 두 자리 사이의 한쪽 간격을 구했다.",
            "같은 번호 사이에서 양 방향으로 옆면을 한 장씩 세어도 된다.",
            "끝에 있는 두 붙임 자리까지 사이에 끼어 있는 장으로 셌다.",
          ),
          mark(
            `펼친 띠에서 사이에 정확히 ${num(gap)}장이 있으려면 ${ends}가 이어져 남아야 한다. 따라서 이쪽에서는 자를 수 없고 반대쪽에서 이웃한 두 면 사이만 자를 수 있다.`,
            "이어 두어야 할 옆면의 줄을 찾았다.",
            "각 높이 방향 모서리를 한 번씩 자른 것으로 보고 두 붙임 자리의 거리를 표시해도 된다.",
            "필요한 간격 안의 모서리를 잘라도 그 간격을 쓸 수 있다고 보았다.",
          ),
          mark(
            `반대쪽 줄에서 이웃한 두 면을 하나씩 찾으면 ${display}이다. 위쪽과 아래쪽 밑면은 띠의 서로 반대쪽 가장자리에 붙으므로 어느 경우든 접으면 다른 한쪽 끝을 각각 닫는다.`,
            "자를 모서리를 하나 맞게 찾았다.",
            "펴 놓은 띠의 양끝 면 번호를 거꾸로 검토해도 된다.",
            "마지막 번호와 처음 번호 사이의 모서리를 후보에서 빼었다.",
          ),
        ],
        `자를 수 있는 높이 방향 모서리는 두 옆면 번호가 각각 ${answer}인 곳이다.`,
      ),
    };
  },
  check([n, a, b, gap]) {
    const choices = range(1, n)
      .flatMap((cut) => {
        const end = (cut % n) + 1;
        const strip = cycle(range(1, n), end - 1, n);
        return Math.abs(strip.indexOf(a) - strip.indexOf(b)) - 1 === gap
          ? [[cut, end].sort((i, j) => i - j)]
          : [];
      })
      .sort(([a, b], [c, d]) => a - c || b - d);
    const answer = choices.map((pair) => num(`(${pair.join(",")})`)).join(", ");
    return proof(
      answer,
      [Math.abs(a - b) - 1, n - Math.abs(a - b) - 1],
      gap,
      answer,
    );
  },
});

export const chapter12PrismNetFamilies = [
  sameEndRepair,
  hingeReading,
  oppositeFaces,
  trapezoidOrder,
  tapeChoice,
  stripStart,
];
