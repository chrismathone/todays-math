import {
  count,
  deg,
  family,
  m,
  nth,
  range,
  spot,
  steps,
  write,
} from "./shared";

const pivots = family({
  key: "two-fixed-pivots",
  lesson: 4,
  difficulty: "심화하",
  title: "돌리는 중심만 바꾼 막대의 끝",
  insight:
    "직각만큼 돌리면 왼쪽을 향하던 선분이 위쪽을 향한다. 서로 다른 중심까지의 거리 차만큼 두 끝의 높이도 달라진다.",
  prerequisites: ["e3-1-2-1-c1", "e3-1-2-2-c4"],
  prompt:
    "모눈의 같은 가로선에 점 $\\mathrm{P}$, $\\mathrm{Q}$, $\\mathrm{R}$이 왼쪽부터 차례로 있다. 선분 $\\overline{\\mathrm{PQ}}$의 길이는 $@$칸, 선분 $\\overline{\\mathrm{QR}}$의 길이는 $@$칸이다. 점 $\\mathrm{P}$가 표시된 투명한 종이를 $\\mathrm{Q}$를 중심으로 시계 방향으로 직각만큼 돌렸을 때와, 처음 자리에서 $\\mathrm{R}$을 중심으로 같은 방향으로 직각만큼 돌렸을 때를 비교한다. 두 번째 경우에 점 $\\mathrm{P}$는 첫 번째 경우보다 어느 방향으로 몇 칸씩 더 옮겨져 있는지 가로와 세로로 나누어 설명하시오.",
  editions: [
    [3, 2],
    [2, 4],
    [5, 3],
    [4, 5],
  ],
  explain([a, b]) {
    const q = m("\\mathrm{Q}"),
      r = m("\\mathrm{R}");
    return write(
      `오른쪽 ${steps(b)}, 위쪽 ${steps(b)}`,
      "종이를 돌릴 때 중심은 움직이지 않고, 점과 중심 사이의 거리는 돌리기 전과 같다.",
      [
        `${q}에서 볼 때 점은 왼쪽 ${steps(a)}에 있다. 왼쪽에서 시계 방향으로 직각만큼 돌면 위쪽이므로 첫 번째 끝점은 ${q}의 위쪽 ${steps(a)}이다.`,
        "한 중심에서 왼쪽이 위쪽으로 바뀜을 찾았다.",
        "시곗바늘이 아홉 시에서 열두 시로 가는 방향을 생각해도 된다.",
        "왼쪽을 기준으로 시계 방향 돌리기를 하면 아래쪽을 향한다고 보았다.",
      ],
      [
        `${r}에서 볼 때 점은 왼쪽으로 ${m(`${a}+${b}=${a + b}`)}칸에 있다. 같은 방향으로 직각만큼 돌면 끝점은 ${r}의 위쪽 ${steps(a + b)}이다.`,
        "두 번째 중심에서 처음 점까지의 거리를 구했다.",
        "두 선분의 칸 수를 이어 세어도 된다.",
        "두 번째 중심에서도 위로 첫 번째와 같은 거리만큼 올라간다고 보았다.",
      ],
      [
        `두 끝점은 각각 중심과 같은 세로선에 있다. ${r}이 ${q}보다 오른쪽 ${steps(b)}이므로 두 번째 끝점도 오른쪽 ${steps(b)}이다. 두 중심의 높이는 같으므로 높이 차는 ${m(`${a + b}-${a}=${b}`)}칸이다.`,
        "두 끝점의 가로 차 또는 세로 차를 찾았다.",
        "두 중심과 끝점을 모눈에 그린 뒤 가로와 세로를 따로 비교해도 된다.",
        "중심이 오른쪽에 있으므로 높이 차는 없다고 보았다.",
      ],
      `따라서 두 번째 끝점은 첫 번째 끝점에서 오른쪽으로 ${steps(b)}, 위로 ${steps(b)} 간 곳에 있다.`,
    );
  },
  check([a, b]) {
    const turn = (center: number) => [center, center];
    const [u, v] = turn(a),
      [x, y] = turn(a + b);
    return [
      `오른쪽 ${steps(x - u)}, 위쪽 ${steps(y - v)}`,
      steps(v),
      `=${y}$`,
      `=${y - v}$`,
    ];
  },
});

const pass = family({
  key: "passing-angle-marks",
  lesson: 4,
  difficulty: "심화하",
  title: "두 번째 돌리기에서 새로 만나는 눈금",
  insight:
    "각 기록을 처음 눈금에서부터 잰 위치와 비교한다. 처음 돈 각을 넘어야 하고 합친 각을 넘으면 안 되는 눈금을 찾는다.",
  prerequisites: ["e4-1-2-2-c3", "e4-1-2-4-c2"],
  prompt:
    "돌림판의 바늘이 처음 $0^\\circ$ 눈금을 가리킨다. 눈금은 처음 자리부터 시계 방향으로 늘어나며 별 그림은 $@^\\circ$, $@^\\circ$, $@^\\circ$ 눈금에만 있다. 바늘을 시계 방향으로 $@^\\circ$만큼 돌려 잠시 멈춘 뒤, 같은 방향으로 $@^\\circ$만큼 더 돌렸다. 두 번째로 돌리는 동안 새로 만나는 별 눈금을 모두 쓰고 정지한 눈금에서 그다음 별 눈금까지 몇 도 더 돌려야 하는지 설명하시오.",
  editions: [
    [20, 55, 90, 30, 40],
    [15, 60, 120, 30, 60],
    [35, 85, 145, 45, 52],
    [45, 108, 160, 60, 55],
  ],
  explain([a, b, c, first, next]) {
    const end = first + next,
      gap = c - end;
    return write(
      `새로 만난 별 ${deg(b)}, 다음 별까지 ${deg(gap)}`,
      "처음부터 같은 방향으로 돌렸으므로 두 번째에 돈 각은 첫 번째에 돌아간 곳에서 더해진다.",
      [
        `첫 번째에 ${deg(first)}에서 멈춘다. 첫 별은 ${deg(a)}이므로 이미 첫 번째 돌리기에서 만났다.`,
        "첫 번째에 멈춘 각과 첫 별 눈금을 비교했다.",
        "눈금에 처음 이동 구간을 표시해도 된다.",
        "첫 번째에 지난 별을 두 번째에 다시 셌다.",
      ],
      [
        `두 번째까지 돌리면 처음부터 ${m(`${first}^\\circ+${next}^\\circ=${end}^\\circ`)}이다. 두 번째로 돌아간 구간에 ${deg(b)}는 들어가고 ${deg(c)}는 아직 들어가지 않는다.`,
        "두 번째까지 돈 각을 합했다.",
        "첫 번째 멈춘 눈금부터 눈금을 더 세어도 된다.",
        "두 번째에 돌린 각을 처음부터 잰 눈금으로 읽었다.",
      ],
      [
        `다음 별은 ${deg(c)}이므로 여기까지 더 필요한 각은 ${m(`${c}^\\circ-${end}^\\circ=${gap}^\\circ`)}이다.`,
        "다음 별에서 멈춘 눈금을 빼었다.",
        "멈춘 눈금에서 다음 별까지 남은 칸을 각으로 바꾸어도 된다.",
        "다음 별 눈금 값을 그대로 더 돌려야 하는 각으로 썼다.",
      ],
      `두 번째 돌리기에서 새로 만나는 눈금은 ${deg(b)}이고, 다음 별까지 ${deg(gap)} 더 돌려야 한다.`,
    );
  },
  check([a, b, c, p, q]) {
    const readings = range(p + 1, p + q);
    const [star] = [a, b, c].filter((x) => readings.includes(x)),
      [next] = [a, b, c].filter((x) => x > p + q);
    const gap = range(p + q + 1, next).length;
    return [
      `새로 만난 별 ${deg(star)}, 다음 별까지 ${deg(gap)}`,
      deg(a),
      `=${p + q}^\\circ$`,
      `=${gap}^\\circ$`,
    ];
  },
});

const fit = family({
  key: "hinged-card-clearance",
  lesson: 4,
  difficulty: "심화중",
  title: "모서리를 중심으로 돌린 직사각형의 자리",
  insight:
    "회전 각에 따라 어느 쪽으로 놓이는지와 각 방향으로 필요한 길이가 달라진다. 두 방향의 여유를 모두 확인한다.",
  prerequisites: ["e3-1-2-4-c2", "e3-1-2-2-c4"],
  prompt:
    "직사각형 종이의 왼쪽 아래 꼭짓점을 고정했다. 종이는 그 꼭짓점에서 오른쪽으로 $@$칸, 위로 $@$칸 뻗어 있다. 고정한 꼭짓점에서 왼쪽으로 $@$칸, 오른쪽으로 $@$칸, 위로 $@$칸, 아래로 $@$칸까지가 직사각형 판의 범위이다. 처음 자리에서 시계 방향으로 $90^\\circ$, $180^\\circ$, $270^\\circ$만큼 따로 돌린다. 돌리는 도중은 살피지 않는다. 멈춘 종이가 판의 가장자리에 닿아도 되지만 판 밖으로 나오면 안 된다. 가능한 각도를 모두 구하시오.",
  editions: [
    [6, 3, 5, 4, 7, 6],
    [7, 4, 8, 3, 6, 5],
    [5, 2, 6, 4, 4, 5],
    [8, 3, 5, 2, 8, 2],
  ],
  explain([w, h, l, r, u, d]) {
    const valid = [
      ...(h <= r && w <= d ? [90] : []),
      ...(w <= l && h <= d ? [180] : []),
      ...(h <= l && w <= u ? [270] : []),
    ];
    const cmp = (need: number, room: number) =>
      m(need + (need > room ? ">" : "\\le ") + room);
    const verdict = (angle: number) =>
      valid.includes(angle) ? "판 안에 놓인다" : "판 밖으로 나온다";
    return write(
      valid.map(deg).join(", "),
      "종이의 한 꼭짓점은 그대로 있고, 직각만큼 돌릴 때마다 꼭짓점에서 뻗어 나가는 두 변의 방향이 돌아간다. 변의 길이는 변하지 않는다.",
      [
        `${deg(90)}만큼 돌리면 위로 뻗은 ${steps(h)} 변이 오른쪽으로, 오른쪽으로 뻗은 ${steps(w)} 변이 아래로 간다. 판의 여유와 비교하면 오른쪽은 ${cmp(h, r)}, 아래는 ${cmp(w, d)}이므로 ${verdict(90)}.`,
        "직각만큼 돌린 뒤 어느 쪽에 놓이는지 찾았다.",
        "두 변을 차례로 시계 방향으로 돌려 그려도 된다.",
        "돌린 뒤에도 가로와 세로가 처음과 같은 길이라고 보았다.",
      ],
      [
        `${deg(180)}만큼 돌리면 양쪽 방향이 모두 반대가 되어 왼쪽으로 ${steps(w)}, 아래로 ${steps(h)} 뻗는다. 왼쪽은 ${cmp(w, l)}, 아래는 ${cmp(h, d)}이므로 ${verdict(180)}.`,
        "반 바퀴 뒤의 가로와 세로 중 하나의 방향을 구했다.",
        "직각만큼 두 번 돌려도 된다.",
        "반 바퀴를 돌린 뒤 가로와 세로의 길이를 맞바꿨다.",
      ],
      [
        `${deg(270)}만큼 돌리면 위로 뻗던 변은 왼쪽, 오른쪽으로 뻗던 변은 위쪽을 향한다. 왼쪽은 ${cmp(h, l)}, 위는 ${cmp(w, u)}이므로 ${verdict(270)}.`,
        "직각 세 번 뒤의 가로와 세로를 모두 살폈다.",
        "반시계 방향으로 직각만큼 돌아간 자리와 비교해도 된다.",
        "길이 두 방향이 아니라 한 방향만 비교했다.",
      ],
      `따라서 가능한 각도는 ${valid.map(deg).join(", ")}이다.`,
    );
  },
  check([w, h, l, r, u, d]) {
    let corners = [
      [w, 0],
      [0, -h],
      [w, -h],
    ];
    const angles: number[] = [];
    for (const a of [90, 180, 270]) {
      corners = corners.map(([x, y]) => [-y, x]);
      if (corners.every(([x, y]) => x >= -l && x <= r && y >= -u && y <= d))
        angles.push(a);
    }
    const cmp = (n: number, k: number) => m(n + (n > k ? ">" : "\\le ") + k);
    return [angles.map(deg).join(", "), cmp(h, r), cmp(w, l), cmp(h, l)];
  },
});

const log = family({
  key: "total-angle-and-position",
  lesson: 4,
  difficulty: "심화중",
  title: "눈금 위치와 전체 움직임으로 두 각 복원하기",
  insight:
    "최종 눈금까지의 짧은 방향은 반 바퀴보다 작다는 전체 이동 조건으로 확정한다. 왕복에서 상쇄된 두 몫과 남은 각을 구분한다.",
  prerequisites: ["e4-1-2-4-c2", "e3-1-3-1-c1"],
  prompt:
    "바늘을 $0^\\circ$ 눈금에서 시계 방향으로 한 번 돌린 뒤 반시계 방향으로 한 번 돌렸다. 두 번 움직인 각의 크기를 더하니 $@^\\circ$이고, 마지막 바늘이 가리킨 눈금은 $@^\\circ$이다. 눈금은 $0^\\circ$에서 시계 방향으로 늘어나고 한 바퀴는 $360^\\circ$이다. 두 번 각각 몇 도만큼 돌렸는지 설명하시오.",
  editions: [
    [140, 40],
    [154, 322],
    [168, 62],
    [158, 336],
  ],
  explain([total, mark]) {
    const cw = mark < 180,
      diff = cw ? mark : 360 - mark,
      shared = (total - diff) / 2;
    const first = shared + (cw ? diff : 0),
      second = shared + (cw ? 0 : diff);
    return write(
      `시계 방향 ${deg(first)}, 반시계 방향 ${deg(second)}`,
      "두 번 서로 반대 방향으로 돌렸으므로 두 각에서 크기가 같은 만큼을 없애면 더 많이 돌린 쪽의 각만 남는다.",
      [
        `두 각의 합 ${deg(total)}은 반 바퀴보다 작다. 남는 각은 합보다 작아서 반 바퀴를 넘을 수 없다. 마지막 눈금에는 처음 자리에서 ${cw ? "시계" : "반시계"} 방향으로 ${deg(diff)} 가는 짧은 쪽으로만 닿을 수 있다.`,
        "최종 눈금까지 반 바퀴보다 작은 방향을 찾았다.",
        "시계 방향과 반시계 방향 각을 따로 적어 합보다 큰 쪽을 제외해도 된다.",
        "마지막 눈금의 수를 항상 남은 각의 크기로 썼다.",
      ],
      [
        `전체 각에서 남은 ${deg(diff)}를 빼면 ${m(`${total}^\\circ-${diff}^\\circ=${total - diff}^\\circ`)}이다. 이 각은 두 방향에서 같은 크기로 돌린 각의 합이므로 둘로 나누면 각각 ${deg(shared)}이다.`,
        "두 방향에서 상쇄된 전체 각을 구했다.",
        "두 방향의 같은 몫을 두 막대로 그려 비교해도 된다.",
        "남는 각을 빼지 않고 전체를 둘로 나누었다.",
      ],
      [
        `더 많이 돌린 ${cw ? "시계" : "반시계"} 방향에만 ${deg(diff)}를 더한다. 처음에는 시계 방향으로 ${deg(first)}, 그다음에는 반시계 방향으로 ${deg(second)} 돌렸다. 두 각을 합하면 ${deg(total)}이고, 겹치는 각을 지우면 마지막 눈금과도 맞는다.`,
        "상쇄하고 남는 각을 더 많이 도는 방향에만 더했다.",
        "각각의 돌린 각을 눈금 위에 차례로 표시해 확인해도 된다.",
        "남는 각을 두 방향에 모두 더했다.",
      ],
      `따라서 시계 방향은 ${deg(first)}, 반시계 방향은 ${deg(second)}이다.`,
    );
  },
  check([total, mark]) {
    const candidates = range(1, total - 1).filter(
      (a) => (360 + a - (total - a)) % 360 === mark,
    );
    if (candidates.length !== 1) throw Error("돌린 두 각이 유일하지 않습니다.");
    const a = candidates[0],
      b = total - a,
      diff = Math.abs(a - b);
    return [
      `시계 방향 ${deg(a)}, 반시계 방향 ${deg(b)}`,
      deg(diff),
      deg(Math.min(a, b)),
      deg(a),
    ];
  },
});

const hinges = family({
  key: "interchange-pivots",
  lesson: 4,
  difficulty: "심화상",
  title: "돌리는 중심의 순서를 바꿨을 때",
  insight:
    "같은 각을 두 번 돌려도 중심이 바뀌면 두 번째 움직임의 시작점과 중심 사이의 가로·세로 간격이 달라진다. 두 경우의 중간 위치를 복원한 뒤 최종 범위와 비교한다.",
  prerequisites: ["e3-1-2-2-c4", "e4-1-4-1-c2", "e4-1-2-4-c2"],
  prompt:
    "모눈판의 줄과 칸 번호는 위와 왼쪽에서 센다. 위에서 $@$번 줄의 왼쪽 $@$번 칸에 투명판의 점을 놓았다. 같은 줄의 $@$번 칸을 중심 $\\mathrm{A}$, $@$번 칸을 중심 $\\mathrm{B}$로 표시했다. 두 중심은 바탕의 고정된 자리이다. 투명판을 $\\mathrm{A}$, $\\mathrm{B}$ 순서로 각각 시계 방향으로 $90^\\circ$씩 돌렸을 때와, 처음 자리에서 $\\mathrm{B}$, $\\mathrm{A}$ 순서로 각각 같은 방향으로 돌렸을 때를 비교한다. 각 경우의 끝점이 놓인 줄과 칸을 구하시오. 위에서 $@$번 줄부터 $@$번 줄까지에 끝점이 들어오는 순서도 모두 밝히시오.",
  editions: [
    [8, 2, 5, 7, 5, 7],
    [9, 3, 5, 8, 11, 13],
    [10, 2, 6, 9, 7, 13],
    [8, 1, 4, 6, 9, 11],
  ],
  explain([r, c, a, b, low, high]) {
    const gap = b - a,
      up = r - gap,
      down = r + gap,
      x = b + a - c;
    const inUp = low <= up && up <= high,
      inDown = low <= down && down <= high;
    const orders =
      inUp && inDown ? "두 순서 모두" : inUp ? "앞의 순서만" : "뒤의 순서만";
    return write(
      `앞의 순서 ${spot(up, x)}, 뒤의 순서 ${spot(down, x)}, ${orders}`,
      "중심에서 볼 때 시계 방향으로 직각만큼 돌리면 왼쪽 성분은 위로, 위쪽 성분은 오른쪽으로, 오른쪽 성분은 아래로 바뀐다. 중심이 두 곳이므로 두 번째로 돌릴 때에는 새 중심에서 점을 다시 바라본다.",
      [
        `처음 점은 첫 중심의 왼쪽 ${steps(a - c)}이라 앞의 순서에서는 첫 돌리기 뒤 ${spot(r - (a - c), a)}에 놓인다. 이곳은 둘째 중심에서 왼쪽 ${steps(gap)}, 위쪽 ${steps(a - c)}이다. 한 번 더 돌리면 둘째 중심에서 위쪽 ${steps(gap)}, 오른쪽 ${steps(a - c)}이므로 끝점은 ${spot(up, x)}이다.`,
        "앞의 순서에서 첫 돌리기 직후의 점을 찾았다.",
        "첫 이동 뒤 점의 가로와 세로 간격을 직각만큼 돌려 표시해도 된다.",
        "두 번째 돌리기에도 첫 중심을 그대로 썼다.",
      ],
      [
        `뒤의 순서는 처음 점이 둘째 중심 왼쪽 ${steps(b - c)}이므로 첫 돌리기 뒤 ${spot(r - (b - c), b)}에 놓인다. 이곳은 첫째 중심에서 오른쪽 ${steps(gap)}, 위쪽 ${steps(b - c)}이다. 또 돌리면 첫째 중심에서 아래쪽 ${steps(gap)}, 오른쪽 ${steps(b - c)}이므로 끝점은 ${spot(down, x)}이다.`,
        "뒤의 순서에서 첫 돌리기 직후의 점을 찾았다.",
        "두 번째 중심에서 그은 가로와 세로를 각각 돌려도 된다.",
        "두 순서에서 마지막 줄도 같다고 보았다.",
      ],
      [
        `두 끝점의 줄은 ${nth(up)} 줄과 ${nth(down)} 줄이다. ${nth(low)}부터 ${nth(high)} 줄까지와 각각 비교하면 ${orders} 끝점이 그 안에 들어간다.`,
        "끝점 한 곳을 주어진 줄 범위에 대조했다.",
        "바탕에 끝점 두 개와 표시 범위를 그려 비교해도 된다.",
        "끝점의 칸 번호를 줄 범위와 비교했다.",
      ],
      `따라서 앞의 순서는 ${spot(up, x)}, 뒤의 순서는 ${spot(down, x)}에 닿고, 주어진 줄 범위에는 ${orders} 들어간다.`,
    );
  },
  check([r, c, a, b, lo, hi]) {
    function run(x: number, y: number): [number, number] {
      let row: number = r;
      let col: number = c;
      for (const center of [x, y])
        [row, col] = [r + (col - center), center - (row - r)];
      return [row, col];
    }
    const p = run(a, b),
      q = run(b, a);
    const inside = range(lo, hi);
    const rule = inside.includes(p[0])
      ? inside.includes(q[0])
        ? "두 순서 모두"
        : "앞의 순서만"
      : "뒤의 순서만";
    return [
      `앞의 순서 ${spot(...p)}, 뒤의 순서 ${spot(...q)}, ${rule}`,
      spot(...p),
      spot(...q),
      rule,
    ];
  },
});

const safe = family({
  key: "safe-dial-orders",
  lesson: 4,
  difficulty: "심화상",
  title: "방향과 멈추는 눈금을 함께 복원하는 돌림판",
  insight:
    "마지막 눈금에서 단 한 번의 반시계 방향 돌림을 역으로 고르고, 남은 순서의 첫째와 둘째 멈춤을 금지 구간과 하나씩 비교한다.",
  prerequisites: ["e4-1-2-2-c3", "e4-1-2-4-c2", "e3-1-3-1-c1"],
  prompt:
    "돌림판 바늘은 $0^\\circ$에서 시작한다. 눈금은 시계 방향으로 늘어나고 한 바퀴는 $360^\\circ$이다. 바늘을 $@^\\circ$, $@^\\circ$, $@^\\circ$만큼 각각 한 번씩 돌린다. 순서는 알 수 없고 세 번 중 한 번만 반시계 방향이다. 마지막 눈금은 $@^\\circ$였다. 첫째와 둘째 돌림 직후에 바늘은 $@^\\circ$부터 $@^\\circ$까지의 눈금에 멈추지 않았다. 두 끝 눈금도 포함하고, 돌리는 중간에 지나가는 눈금은 살피지 않는다. 어느 크기의 각을 반시계 방향으로 돌렸는지와 가능한 각의 순서를 모두 구하시오.",
  editions: [
    [30, 50, 90, 70, 20, 60],
    [20, 45, 80, 105, 30, 100],
    [25, 55, 100, 70, 40, 102],
    [35, 65, 110, 80, 95, 170],
  ],
  explain([a, b, c, end, lo, hi]) {
    const sizes = [a, b, c],
      total = a + b + c,
      back = (total - end) / 2;
    const show = (order: readonly number[]) => order.map(deg).join(" → ");
    const routes = sizes.flatMap((x) =>
      sizes
        .filter((y) => y !== x)
        .map((y) => {
          const z = total - x - y;
          const afterOne = x === back ? 360 - x : x;
          let afterTwo: number;
          if (x === back || y === back) {
            const clockwise = x === back ? y : x;
            afterTwo =
              clockwise >= back ? clockwise - back : 360 - (back - clockwise);
          } else afterTwo = x + y;
          return { order: [x, y, z], afterOne, afterTwo };
        }),
    );
    const stays = (n: number) => lo <= n && n <= hi;
    const valid = routes.filter(
      ({ afterOne, afterTwo }) => !stays(afterOne) && !stays(afterTwo),
    );
    const answer = `반시계 방향 ${deg(back)}, ${valid.map(({ order }) => show(order)).join(" 또는 ")}`;
    return write(
      answer,
      "세 각을 모두 시계 방향으로 돌리는 경우와 비교하면, 반시계 방향으로 돌린 한 각은 더하는 대신 빼게 된다.",
      [
        `세 각을 더하면 ${deg(total)}로 한 바퀴보다 작다. 반시계 방향으로 돈 각은 한 번이고 그 크기는 반 바퀴보다 작다. 따라서 반시계 방향의 각이 더 많이 남았다면 마지막 눈금은 반 바퀴보다 큰 수였을 것이다. 실제 마지막 눈금 ${deg(end)}는 반 바퀴보다 작으므로 시계 방향의 각이 남았다. 모두 시계 방향일 때보다 ${deg(total - end)}가 줄어들었고, 그 차에는 반시계로 돌린 각이 두 번 들어 있다. 따라서 반시계 방향으로 돌린 각은 ${m(`${total - end}^\\circ\\div2=${back}^\\circ`)}이다.`,
        "세 번 모두 시계 방향이라면 갔을 눈금을 구했다.",
        "반시계 방향으로 돌릴 한 각을 차례로 골라 마지막 눈금을 비교해도 된다.",
        "모두 시계일 때와의 차 전체를 반시계 방향 각으로 보았다.",
      ],
      [
        `첫째 돌림이 시계 방향이면 돌린 각의 눈금에 바로 멈춘다. 반시계 방향으로 ${deg(back)} 돌면 ${deg(360 - back)} 눈금에 멈춘다. 첫째 멈춤이 ${deg(lo)}부터 ${deg(hi)} 사이에 있는 순서는 여기서 걸러 낸다.`,
        "반시계 방향 첫 돌림의 멈춤 눈금을 구했다.",
        "바늘이 반시계로 갈 때 눈금 수가 줄어드는 것을 따라가도 된다.",
        "반시계 방향을 돌린 각과 같은 눈금에 멈춘다고 보았다.",
      ],
      [
        `${m(6)}가지 순서에서 첫째와 둘째 멈춤은 다음과 같다. ${routes.map(({ order, afterOne, afterTwo }) => `${show(order)} 순서는 ${deg(afterOne)}와 ${deg(afterTwo)}${stays(afterOne) ? "로 첫째 멈춤이 범위 안이다" : stays(afterTwo) ? "로 둘째 멈춤이 범위 안이다" : "로 두 멈춤 모두 범위 밖이다"}`).join(". ")}. 첫째와 둘째가 모두 범위를 피한 ${count(valid.length)}가 남고, 돌린 방향과 각의 크기는 같아 마지막 눈금은 모두 ${deg(end)}이다.`,
        "둘째 멈춤까지 확인한 후보를 하나 만들었다.",
        "첫째 눈금이 범위를 피한 후보만 둘째 눈금을 대조해도 된다.",
        "마지막 눈금이 맞는다는 이유로 중간 멈춤을 확인하지 않았다.",
      ],
      `따라서 ${answer}의 순서로 돌릴 수 있다.`,
    );
  },
  check([a, b, c, end, lo, hi]) {
    const sizes = [a, b, c],
      valid: string[] = [];
    let reverse = 0;
    for (const x of sizes)
      for (const y of sizes.filter((k) => k !== x)) {
        const z = sizes.find((k) => k !== x && k !== y)!;
        for (const back of sizes) {
          let reading = 0;
          const stops = [x, y, z].map(
            (k) => (reading = (reading + 360 + (k === back ? -k : k)) % 360),
          );
          if (
            stops[2] !== end ||
            stops.slice(0, 2).some((k) => lo <= k && k <= hi)
          )
            continue;
          reverse = back;
          valid.push([x, y, z].map(deg).join(" → "));
        }
      }
    return [
      `반시계 방향 ${deg(reverse)}, ${valid.join(" 또는 ")}`,
      `=${reverse}^\\circ$`,
      deg(360 - reverse),
      count(valid.length),
    ];
  },
});

export const turnFamilies = [pivots, pass, fit, log, hinges, safe];
