import {
  cells,
  family,
  list,
  m,
  nth,
  range,
  spot,
  steps,
  write,
} from "./shared";

const crease = family({
  key: "paired-sticker-crease",
  lesson: 3,
  difficulty: "심화하",
  title: "두 자국의 가운데에 있는 접는 선",
  insight:
    "뒤집기 전후의 두 자리가 접는 선의 양쪽에서 같은 거리에 있어 두 자리 사이의 가운데가 접는 선이다.",
  prerequisites: ["e3-1-2-1-c1", "e3-1-3-1-c1"],
  prompt:
    "모눈의 세로선에 왼쪽부터 번호를 붙였다. 같은 가로선에서 별은 $@$번 세로선, 꽃은 $@$번 세로선 위에 있다. 번호가 붙은 세로선을 따라 판을 한 번 뒤집었더니 별이 같은 가로선의 $@$번 세로선 위로 옮겼다. 어느 세로선을 따라 뒤집었는지와 꽃이 도착한 세로선 번호를 구하시오.",
  editions: [
    [2, 4, 8],
    [3, 9, 11],
    [10, 3, 2],
    [5, 12, 13],
  ],
  explain([a, flower, b]) {
    const middle = (a + b) / 2,
      d = Math.abs(a - b) / 2;
    const dist = Math.abs(flower - middle),
      next = 2 * middle - flower;
    return write(
      `접는 선 ${nth(middle)}, 꽃 ${nth(next)}`,
      "세로선을 따라 뒤집으면 같은 가로선 위에서 접는 선의 반대편으로 옮겨지고, 접는 선까지의 거리는 그대로이다.",
      [
        `별의 두 자리 사이가 ${steps(2 * d)}이다. 접는 선까지 양쪽 거리가 같으므로 가운데에 놓인 선은 별의 각 자리에서 ${m(`${2 * d}\\div2=${d}`)}칸 떨어져 있다.`,
        "별의 두 자리 사이의 거리를 구했다.",
        "두 자리에서 한 칸씩 동시에 가운데로 들어와도 된다.",
        "별이 도착한 자리가 접는 선이라고 보았다.",
      ],
      [
        `번호가 작은 ${nth(Math.min(a, b))} 선에서 오른쪽으로 ${steps(d)} 가면 ${nth(middle)} 선이다. 이 선만 두 별의 자리에서 같은 거리에 있다.`,
        "두 자리의 가운데 선을 찾았다.",
        "번호가 큰 별 자리에서 왼쪽으로 세어도 된다.",
        "두 별의 자리 번호의 차를 접는 선 번호로 썼다.",
      ],
      [
        `꽃은 ${nth(middle)} 선에서 ${flower < middle ? "왼쪽" : "오른쪽"}으로 ${steps(dist)} 떨어져 있다. 뒤집으면 같은 수만큼 ${flower < middle ? "오른쪽" : "왼쪽"}인 ${nth(next)} 선에 온다.`,
        "접는 선을 기준으로 꽃이 있는 쪽과 거리를 구했다.",
        "꽃을 접는 선 양쪽에 같은 거리가 되게 짝지어도 된다.",
        "별이 움직인 칸 수만큼 꽃을 옮겼다.",
      ],
      `따라서 접는 선은 ${nth(middle)}이고, 꽃은 ${nth(next)} 선에 온다.`,
    );
  },
  check([a, f, b]) {
    const line = range(Math.min(a, b), Math.max(a, b)).find(
      (k) => a - k === k - b,
    )!;
    const next = line + (line - f);
    return [
      `접는 선 ${nth(line)}, 꽃 ${nth(next)}`,
      `=${Math.abs(line - a)}$`,
      nth(line),
      nth(next),
    ];
  },
});

const ink = family({
  key: "matching-mirror-marks",
  lesson: 3,
  difficulty: "심화하",
  title: "뒤집은 투명 띠의 점과 밑판의 점",
  insight:
    "띠를 뒤집으면 왼쪽에서 센 칸은 오른쪽에서 센 같은 번호로 간다. 바뀐 위치를 고정한 점과 대조한다.",
  prerequisites: ["e3-1-2-4-c2", "e4-1-4-1-c2"],
  prompt:
    "한 줄에 $@$칸인 투명 띠와 같은 크기의 밑판이 있다. 왼쪽부터 세어 투명 띠의 $@$번, $@$번, $@$번 칸에 점이 있고, 밑판의 $@$번, $@$번 칸에도 점이 있다. 투명 띠만 좌우로 뒤집어 길이가 변하지 않게 밑판 위에 포갰다. 밑판과 투명 띠의 점이 겹친 칸, 투명 띠의 점만 있는 칸을 각각 모두 구하시오.",
  editions: [
    [8, 1, 3, 4, 2, 6],
    [9, 2, 4, 7, 3, 8],
    [10, 1, 6, 8, 3, 5],
    [11, 2, 5, 8, 4, 7],
  ],
  explain([w, a, b, c, x, y]) {
    const reversed = [w + 1 - c, w + 1 - b, w + 1 - a],
      common = reversed.filter((k) => k === x || k === y);
    const unique = reversed.filter((k) => k !== x && k !== y);
    return write(
      `겹친 칸 ${list(common)}, 띠의 점만 있는 칸 ${list(unique)}`,
      "밑판의 점은 움직이지 않는다. 띠의 왼쪽 첫 칸이 오른쪽 첫 칸으로 가듯이 띠의 칸 순서만 반대로 바뀐다.",
      [
        `띠의 맨 오른쪽 칸 번호는 ${nth(w)}이다. 뒤집은 뒤 오른쪽 ${m(a)}번째에 온 점은 오른쪽 끝에서 ${steps(a - 1)} 왼쪽인 ${nth(reversed[2])} 칸에 놓인다.`,
        "띠의 왼쪽에서 센 번호를 바른 쪽으로 바꾸었다.",
        "밑판 위에서 오른쪽부터 세어도 된다.",
        "뒤집어도 왼쪽에서 센 번호가 같다고 보았다.",
      ],
      [
        `마찬가지로 나머지 두 점은 오른쪽 ${m(b)}번째와 ${m(c)}번째에 온다. 왼쪽부터 다시 읽으면 띠의 점은 ${list(reversed)}번 칸에 있다.`,
        "나머지 두 점 중 한 점의 새 자리를 찾았다.",
        "왼쪽 끝과 오른쪽 끝에서 같은 수의 칸을 한 쌍으로 묶어도 된다.",
        "띠의 점 중 하나를 뒤집기 전 자리에 남겼다.",
      ],
      [
        `밑판의 점은 ${list([x, y])}번 칸에 있다. 띠의 자리와 비교하면 ${list(common)}번은 양쪽에 점이 있고, ${list(unique)}번에는 띠의 점만 있다.`,
        "겹친 칸을 찾았다.",
        "점이 있는 칸을 두 줄에 나누어 쓰고 같은 칸에 표시해도 된다.",
        "밑판에만 있는 점도 띠에만 있는 점으로 셌다.",
      ],
      `겹친 칸은 ${list(common)}번이고, 띠의 점만 있는 칸은 ${list(unique)}번이다.`,
    );
  },
  check([w, a, b, c, x, y]) {
    const transparent: readonly number[] = [a, b, c];
    const fixed: readonly number[] = [x, y];
    const dots = range(1, w)
      .map((i) => transparent.includes(i))
      .reverse();
    const output = range(1, w).filter((k) => dots[k - 1]);
    const common = output.filter((k) => fixed.includes(k)),
      unique = output.filter((k) => !fixed.includes(k));
    return [
      `겹친 칸 ${list(common)}, 띠의 점만 있는 칸 ${list(unique)}`,
      nth(output.at(-1)!),
      list(output),
      list(unique),
    ];
  },
});

const parallel = family({
  key: "two-parallel-creases",
  lesson: 3,
  difficulty: "심화중",
  title: "평행한 두 접는 선 사이의 거리",
  insight:
    "같은 쪽으로 접었을 때의 기준과 두 번째 선에서 접었을 때를 비교한다. 선 사이의 차가 선까지의 거리와 선을 넘은 뒤의 거리에 모두 반영된다.",
  prerequisites: ["e3-1-3-2-c1", "e4-1-4-2-c3"],
  prompt:
    "세로선에 왼쪽부터 번호를 붙인 긴 모눈에서 같은 가로선 위의 점을 뒤집어 옮긴다. 점은 처음에 $@$번 세로선 위에 있다. 먼저 $@$번 세로선을 따라 뒤집고, 다시 그 자리에서 다른 세로선을 따라 뒤집었다. 마지막에는 점이 $@$번 세로선 위에 왔다. 두 번째 접는 선은 첫 번째 선과 마찬가지로 첫 뒤집기 직후의 점보다 오른쪽에 있다. 두 번째로 사용한 세로선의 번호와 접는 선 사이의 거리를 설명하시오.",
  editions: [
    [8, 5, 12],
    [12, 7, 8],
    [11, 7, 17],
    [13, 8, 7],
  ],
  explain([start, first, end]) {
    const mid = 2 * first - start,
      diff = Math.abs(end - start),
      gap = diff / 2;
    const direction = end > start ? "오른쪽" : "왼쪽",
      second = (mid + end) / 2;
    return write(
      `둘째 접는 선 ${nth(second)}, 사이 거리 ${steps(gap)}`,
      "같은 세로선을 따라 한 번 더 뒤집으면 처음 자리로 돌아온다. 그래서 마지막 자리를 처음 자리와 비교하면 두 번째 접는 선을 바꾼 효과만 알 수 있다.",
      [
        `처음 점은 ${nth(first)} 선 오른쪽 ${steps(start - first)}에 있다. 첫 뒤집기 뒤에는 ${nth(first)} 선 왼쪽으로 같은 수만큼 간 ${nth(mid)} 선에 놓인다.`,
        "첫 뒤집기 전 접는 선에서 점까지의 거리를 구했다.",
        "처음 점과 첫 접는 선을 모눈에 그려 반대편 점을 찍어도 된다.",
        "처음 점부터 두 번째 뒤집기를 시작했다.",
      ],
      [
        `첫 뒤집기 뒤의 점은 두 선보다 왼쪽에 있다. 둘째 선이 첫째 선보다 ${direction}에 있으면 첫 뒤집기 뒤의 점에서 접는 선까지 거리가 두 선 사이 거리만큼 ${direction === "오른쪽" ? "늘어난다" : "줄어든다"}. 접는 선의 번호도 같은 수만큼 ${direction === "오른쪽" ? "커진다" : "작아진다"}. 그래서 첫 자리에서 마지막 자리까지의 차 ${steps(diff)}는 두 접는 선 사이의 두 배이다.`,
        "접는 선의 위치가 달라질 때 점에서 선까지의 거리도 달라짐을 밝혔다.",
        "종이를 그려 접는 선 두 곳에서 짝을 따로 만들고 차이를 비교해도 된다.",
        "첫 자리와 마지막 자리의 차가 두 접는 선 차이라고 보았다.",
      ],
      [
        `두 선 사이는 ${m(`${diff}\\div2=${gap}`)}칸이다. 마지막 점이 첫 점보다 ${direction}에 있으므로 둘째 선도 첫째 선에서 ${direction}으로 ${steps(gap)} 간 ${nth(second)} 선이다.`,
        "두 접는 선 사이의 거리를 찾았다.",
        "첫 뒤집기 직후의 점과 마지막 점 사이의 가운데 선을 구해도 된다.",
        "두 번째 선을 마지막 점과 반대 방향에서 골랐다.",
      ],
      `둘째 접는 선은 ${nth(second)}이고 두 접는 선의 사이는 ${steps(gap)}이다.`,
    );
  },
  check([s, a, e]) {
    const mid = a - (s - a);
    const b = range(mid + 1, e - 1).find((k) => k - mid === e - k)!;
    const gap = Math.abs(a - b);
    return [
      `둘째 접는 선 ${nth(b)}, 사이 거리 ${steps(gap)}`,
      nth(mid),
      steps(Math.abs(e - s)),
      nth(b),
    ];
  },
});

const cover = family({
  key: "one-flap-cover",
  lesson: 3,
  difficulty: "심화중",
  title: "표식 하나만 가리는 접는 선의 범위",
  insight:
    "왼쪽 조각을 뒤집으면 접는 선 오른쪽에서 원래 조각과 같은 길이를 차지한다. 그 구간에 들어오는 표식과 바탕의 끝을 함께 확인한다.",
  prerequisites: ["e3-1-2-1-c1", "e3-1-3-2-c1"],
  prompt:
    "한 줄에 $@$칸인 모눈판에서 왼쪽 $@$번 칸에 빨간 표식, $@$번 칸에 파란 표식이 있다. 모눈판과 같은 크기의 불투명한 띠를 포갠다. 이웃한 두 칸 사이에 선을 골라 띠를 자르고, 왼쪽 조각만 그 선을 따라 오른쪽으로 뒤집어 놓는다. 오른쪽 조각은 치운다. 뒤집은 조각이 모눈판을 벗어나지 않으면서 빨간 표식만 가려야 한다. 왼쪽에서 몇 번째 칸 바로 뒤에 선을 고를 수 있는지 모두 구하시오.",
  editions: [
    [12, 8, 10],
    [14, 10, 13],
    [16, 9, 12],
    [18, 13, 17],
  ],
  explain([w, red, blue]) {
    const max = Math.floor(w / 2);
    const redLines = range(1, max).filter((k) => k < red && red <= 2 * k);
    const good = redLines.filter((k) => 2 * k < blue);
    return write(
      `${list(good)}번째 칸 바로 뒤`,
      "왼쪽 조각을 뒤집으면 길이는 같고 잘랐던 선만 그대로이다. 뒤집힌 조각은 선의 바로 오른쪽부터 연속해서 덮는다.",
      [
        `선이 몇 번째 칸 뒤에 있으면 왼쪽 조각 칸 수는 그 자리 번호와 같다. 오른쪽까지 같은 수의 칸이 있어야 하므로 ${nth(max)} 칸 뒤보다 오른쪽에 있는 선을 고르면 조각이 판을 벗어난다.`,
        "선 왼쪽과 오른쪽에 같은 칸 수가 필요함을 밝혔다.",
        "왼쪽 칸 수를 두 번 합해 바탕 길이와 비교해도 된다.",
        "조각이 모눈판을 벗어나는 조건을 빠뜨렸다.",
      ],
      [
        `빨간 표식은 ${nth(red)} 칸이다. 접는 선 오른쪽에 있어야 하고, 뒤집힌 조각의 끝 칸 번호는 선 바로 왼쪽 칸 번호의 두 배이므로 끝 칸이 빨간 표식에 닿아야 한다. 판 안에서 이 두 조건을 맞추는 선은 ${list(redLines)}번째 칸 바로 뒤이다.`,
        "빨간 칸이 선 오른쪽에 있어야 함을 찾았다.",
        "가능한 선마다 조각 끝 칸에 표시할 수 있다.",
        "빨간 표식까지 닿지 않는 선을 남겼다.",
      ],
      [
        `파란 표식은 빨간 표식보다 오른쪽 ${nth(blue)} 칸에 있다. 빨간 표식을 덮는 선 중 조각 끝이 파란 표식보다 왼쪽인 것은 ${list(good)}번째 칸 바로 뒤이다. 나머지는 파란 표식까지 덮는다.`,
        "남은 후보에서 파란 표식의 가림 여부를 살폈다.",
        "두 표식의 가림 여부를 표로 확인해도 된다.",
        "빨간 표식만 살피고 파란 표식도 가려지는 선을 남겼다.",
      ],
      `따라서 뒤집을 선은 ${list(good)}번째 칸 바로 뒤에 고를 수 있다.`,
    );
  },
  check([w, a, b]) {
    const candidates = range(1, w - 1)
      .map((k) => ({ k, cells: range(1, k).map((x) => 2 * k + 1 - x) }))
      .filter(({ cells }) => cells.every((x) => x <= w));
    const red = candidates.filter(({ cells }) => cells.includes(a));
    const hits = red
      .filter(({ cells }) => !cells.includes(b))
      .map(({ k }) => k);
    return [
      `${list(hits)}번째 칸 바로 뒤`,
      nth(candidates.at(-1)!.k),
      list(red.map(({ k }) => k)),
      list(hits),
    ];
  },
});

const pair = family({
  key: "paired-crossed-creases",
  lesson: 3,
  difficulty: "심화상",
  title: "표적의 짝으로 찾는 가로선과 세로선",
  insight:
    "두 번 뒤집어도 두 점 사이의 가로와 세로 간격은 그대로다. 대각 방향이 맞는 표적 짝에서 두 접는 선을 복원하고 선 번호의 관계로 걸러 낸다.",
  prerequisites: ["e3-1-2-1-c1", "e3-1-2-2-c4", "e3-1-3-1-c1"],
  prompt:
    "위에서 센 가로선 번호를 먼저, 왼쪽에서 센 세로선 번호를 나중에 써서 선이 만나는 점을 나타낸다. 투명판의 두 점은 $(@, @)$과 $(@, @)$에 있다. 고정 표적은 $(@, @)$, $(@, @)$, $(@, @)$, $(@, @)$에 있다. 투명판을 번호가 붙은 가로선 하나에 대해 위아래로 뒤집고, 이어 번호가 붙은 세로선 하나에 대해 좌우로 뒤집으니 두 점이 서로 다른 두 표적에 맞았다. 두 점 이외의 부분은 모눈 밖으로 나가도 된다. 사용한 세로선 번호가 가로선 번호보다 작을 때 두 선의 번호와 맞은 표적을 구하시오.",
  editions: [
    [1, 1, 3, 3, 1, 5, 3, 7, 5, 1, 7, 3],
    [2, 2, 4, 4, 2, 6, 4, 8, 6, 2, 8, 4],
    [1, 3, 5, 5, 5, 1, 9, 3, 1, 7, 5, 9],
    [3, 1, 5, 5, 7, 1, 9, 5, 1, 5, 3, 9],
  ],
  explain([u, v, s, t, a, b, c, d, e, f, g, h]) {
    const targets = [
      [a, b],
      [c, d],
      [e, f],
      [g, h],
    ];
    const candidates = targets.flatMap((p, i) =>
      targets.slice(i + 1).map((q) => (p[0] < q[0] ? [p, q] : [q, p])),
    );
    const pairs = candidates.filter(
      ([p, q]) => q[0] - p[0] === s - u && q[1] - p[1] === t - v,
    );
    const screened = candidates.map(([p, q]) => {
      const key = cells([p, q]);
      if (q[0] === p[0]) return `${key}은 같은 가로선 위에 있다`;
      if (q[1] <= p[1]) return `${key}은 아래쪽 표적이 오른쪽에 있지 않다`;
      return `${key}은 줄 간격이 ${steps(q[0] - p[0])}, 칸 간격이 ${steps(q[1] - p[1])}이다`;
    });
    const trials = pairs.map(([p, q]) => ({
      p,
      q,
      row: (u + q[0]) / 2,
      col: (v + q[1]) / 2,
    }));
    const fit = trials.find(({ row, col }) => col < row)!;
    return write(
      `가로선 ${nth(fit.row)}, 세로선 ${nth(fit.col)}, 표적 ${cells([fit.p, fit.q])}`,
      "위아래로 한 번 뒤집으면 두 점의 위아래 순서가 바뀌고, 좌우로 한 번 뒤집으면 두 점의 왼쪽과 오른쪽 순서도 바뀐다.",
      [
        `두 점 사이의 줄 간격은 ${steps(s - u)}, 칸 간격은 ${steps(t - v)}이다. 뒤집어도 두 간격은 그대로이고, 위에 있는 표적은 왼쪽에도 있어야 한다. ${screened.join(". ")}. 따라서 두 간격에 맞는 짝은 ${pairs.map((p) => cells(p)).join(" 또는 ")}이다.`,
        "두 점 사이에서 변하지 않는 두 간격을 찾았다.",
        "표적 사이를 모눈 위에서 가로와 세로로 꺾어 그려도 된다.",
        "줄 간격 또는 칸 간격 한 가지만 비교했다.",
      ],
      [
        `처음 위쪽이면서 왼쪽에 있던 ${spot(u, v)}는 각 짝의 아래쪽이면서 오른쪽인 표적에 간다. 뒤집기 전후의 줄 번호를 더해 둘로 나누면 가로선 번호이고, 칸 번호를 더해 둘로 나누면 세로선 번호이다. ${trials.map(({ q, row, col }) => `${spot(q[0], q[1])}에 가면 줄은 ${m(`(${u}+${q[0]})\\div2=${row}`)}, 칸은 ${m(`(${v}+${q[1]})\\div2=${col}`)}이다`).join(". ")}. 따라서 ${trials.map(({ row, col }) => `가로선 ${nth(row)}과 세로선 ${nth(col)}`).join(" 또는 ")}이다.`,
        "한 짝에서 대응하는 두 점을 찾아 두 접는 선 중 하나를 구했다.",
        "대응하는 줄과 칸에서 같은 거리로 가까워지는 선을 찾아도 된다.",
        "처음 위쪽 점을 위쪽 표적과 짝지었다.",
      ],
      [
        `세로선 번호가 더 작은 경우는 가로선 ${nth(fit.row)}, 세로선 ${nth(fit.col)}뿐이다. 이 두 선으로 뒤집으면 처음 두 점이 각각 ${spot(fit.q[0], fit.q[1])}과 ${spot(fit.p[0], fit.p[1])}에 놓인다.`,
        "두 후보에서 선 번호를 비교했다.",
        "한 쌍의 실제 뒤집기를 차례로 그려 확인해도 된다.",
        "두 선 번호의 크기 조건을 반대로 적용했다.",
      ],
      `따라서 가로선은 ${nth(fit.row)}, 세로선은 ${nth(fit.col)}이고 표적 ${cells([fit.p, fit.q])}에 맞는다.`,
    );
  },
  check([u, v, s, t, a, b, c, d, e, f, g, h]) {
    const targets = cells([
      [a, b],
      [c, d],
      [e, f],
      [g, h],
    ]);
    const hits: { r: number; c: number; points: number[][] }[] = [];
    for (const r of range(1, Math.max(u, s, a, c, e, g)))
      for (const c of range(1, r - 1)) {
        const points = [
          [2 * r - s, 2 * c - t],
          [2 * r - u, 2 * c - v],
        ];
        if (points.every(([y, x]) => targets.includes(spot(y, x))))
          hits.push({ r, c, points });
      }
    if (hits.length !== 1) throw Error("표적의 접는 선이 유일하지 않습니다.");
    const { r, c: col, points } = hits[0];
    return [
      `가로선 ${nth(r)}, 세로선 ${nth(col)}, 표적 ${cells(points)}`,
      steps(s - u),
      nth(r),
      nth(col),
    ];
  },
});

const unfold = family({
  key: "two-fold-punches",
  lesson: 3,
  difficulty: "심화상",
  title: "두 번 접고 구멍을 뚫은 종이 펼치기",
  insight:
    "나중 접기를 먼저 펼친다. 접은 조각이 닿았던 범위에 있는 구멍만 반대편에 짝을 만들고, 그 결과를 첫 접기에서 다시 검사한다.",
  prerequisites: ["e3-1-2-4-c2", "e4-1-4-2-c3"],
  prompt:
    "가로와 세로가 각각 $10$칸인 모눈 종이의 줄과 칸은 위와 왼쪽에서 센다. 줄 번호를 먼저, 칸 번호를 나중에 적는다. 왼쪽 $@$칸을 잘리지 않게 오른쪽으로 접어 포갠 뒤, 위쪽 $@$줄을 아래로 접어 포갰다. 접은 상태에서 처음 종이의 칸 번호로 $(@, @)$와 $(@, @)$에 꽂은 두 바늘이 각 자리의 종이 층을 모두 뚫었다. 종이를 모두 펼쳤을 때 구멍 난 칸을 줄과 칸 번호를 짝지어 모두 찾으시오.",
  editions: [
    [3, 2, 3, 4, 6, 7],
    [4, 3, 5, 6, 4, 9],
    [2, 4, 6, 3, 7, 5],
    [4, 2, 4, 8, 6, 5],
  ],
  explain([wide, tall, a, b, c, d]) {
    const holes = [
      [a, b],
      [c, d],
    ];
    const halfway = holes.flatMap(([r, x]) =>
      r <= 2 * tall
        ? [
            [r, x],
            [2 * tall + 1 - r, x],
          ]
        : [[r, x]],
    );
    const final = halfway
      .flatMap(([r, x]) =>
        x <= 2 * wide
          ? [
              [r, x],
              [r, 2 * wide + 1 - x],
            ]
          : [[r, x]],
      )
      .sort(([r, c], [s, d]) => r - s || c - d);
    return write(
      `${cells(final)}, 모두 ${steps(final.length)}`,
      "접은 자리를 펼치면 구멍이 좌우나 위아래의 반대쪽에 생길 수 있다. 나중에 접은 윗부분부터 먼저 펼친다.",
      [
        `윗부분의 ${m(tall)}줄은 접혔을 때 ${nth(tall + 1)}부터 ${nth(2 * tall)} 줄까지를 덮는다. 이 줄에 뚫은 자리만 접는 선의 반대편 줄에도 구멍이 생긴다. ${holes.map(([r, x]) => (r <= 2 * tall ? `${spot(r, x)}에는 ${spot(2 * tall + 1 - r, x)}이 짝으로 생긴다` : `${spot(r, x)}은 덮였던 줄 밖이라 그대로 있다`)).join(". ")}.`,
        "두 번째 접기에서 덮인 줄의 범위를 구했다.",
        "덮인 두 줄을 위쪽 줄과 하나씩 짝지어도 된다.",
        "윗부분이 덮지 않은 줄에도 짝을 만들었다.",
      ],
      [
        `왼쪽 ${steps(wide)}을 접으면 ${nth(wide + 1)}부터 ${nth(2 * wide)} 칸까지를 덮는다. 지금 구멍은 ${cells(halfway)}에 있다. ${halfway.map(([r, x]) => (x <= 2 * wide ? `${spot(r, x)}에서 줄은 그대로 두고 ${spot(r, 2 * wide + 1 - x)}에도 구멍이 생긴다` : `${spot(r, x)}은 덮인 칸 밖이어서 짝이 없다`)).join(". ")}.`,
        "첫 접기를 펼칠 때 짝이 생기는 칸 범위를 구했다.",
        "왼쪽 칸과 덮였던 오른쪽 칸을 한 쌍씩 연결해도 된다.",
        "처음 바늘을 꽂은 자리만 확인하고 먼저 펼쳐 생긴 자리를 빠뜨렸다.",
      ],
      [
        `두 번 펼쳐 나온 칸을 위에서부터 정리하면 ${cells(final)}이다. 모든 자리를 한 번씩 세면 ${steps(final.length)}이다.`,
        "서로 겹치지 않게 구멍의 칸 번호를 정리했다.",
        "완성된 모눈에 구멍을 표시해도 된다.",
        "같은 뚫린 자리를 여러 번 셌다.",
      ],
      `펼친 종이의 구멍은 ${cells(final)}이고, 구멍 난 칸은 모두 ${steps(final.length)}이다.`,
    );
  },
  check([w, h, a, b, c, d]) {
    const folded = [
      [a, b],
      [c, d],
    ];
    const plain: [number, number][] = [];
    for (const r of range(1, 10))
      for (const x of range(1, 10)) {
        const row = r <= h ? 2 * h + 1 - r : r,
          col = x <= w ? 2 * w + 1 - x : x;
        if (folded.some(([i, j]) => row === i && col === j)) plain.push([r, x]);
      }
    return [
      `${cells(plain)}, 모두 ${steps(plain.length)}`,
      nth(2 * h),
      nth(2 * w),
      cells(plain),
    ];
  },
});

export const flipFamilies = [crease, ink, parallel, cover, pair, unfold];
