import { family, list, m, nth, range, steps, write } from "./shared";

const margins = family({
  key: "shared-sheet-margins",
  lesson: 2,
  difficulty: "심화하",
  title: "한 판에 붙인 두 무늬의 밀기 한계",
  insight:
    "두 무늬는 판에 붙어 있어 같은 거리만큼 움직인다. 각 무늬의 오른쪽 여유 중 작은 쪽이 전체의 한계이다.",
  prerequisites: ["e3-1-2-4-c2"],
  prompt:
    "가로 한 줄이 $@$칸인 직사각형 바탕의 윗줄과 아랫줄에 띠 무늬를 하나씩 놓았다. 윗줄 무늬 앞에는 왼쪽에 빈칸이 $@$칸, 무늬 자체는 $@$칸이다. 아랫줄 무늬 앞에는 왼쪽에 빈칸이 $@$칸, 무늬 자체는 $@$칸이다. 두 무늬를 한 투명판에 그대로 베껴 포갠 다음 판을 오른쪽으로 민다. 두 무늬 모두 바탕을 벗어나지 않게 가장 멀리 밀 때 몇 칸 미는지, 끝까지 밀어도 오른쪽에 빈칸이 남는 무늬는 무엇이고 몇 칸이 남는지 설명하시오.",
  editions: [
    [12, 2, 6, 3, 4],
    [15, 3, 4, 4, 6],
    [15, 4, 8, 2, 5],
    [16, 2, 5, 3, 6],
  ],
  explain([width, a, x, b, y]) {
    const top = width - a - x,
      bottom = width - b - y;
    const limit = Math.min(top, bottom),
      extra = Math.max(top, bottom) - limit;
    const spare = top > bottom ? "윗줄" : "아랫줄";
    return write(
      `${steps(limit)} 밀기, ${spare}에 ${steps(extra)} 남음`,
      "한 투명판을 오른쪽으로 밀면 두 무늬의 가로 길이는 그대로이고, 두 무늬의 오른쪽 끝은 같은 칸 수만큼 옮겨 간다.",
      [
        `윗줄에서는 왼쪽 빈칸과 무늬가 ${m(`${a}+${x}=${a + x}`)}칸을 차지한다. 오른쪽에는 ${m(`${width}-${a + x}=${top}`)}칸이 남는다.`,
        "윗줄에서 무늬의 오른쪽 끝을 구했다.",
        "윗줄 무늬를 모눈에 그리고 오른쪽 빈칸을 세어도 된다.",
        "왼쪽 빈칸을 오른쪽의 여유로 보았다.",
      ],
      [
        `아랫줄에서는 같은 방법으로 ${m(`${b}+${y}=${b + y}`)}칸까지 차지하므로 오른쪽에 ${m(`${width}-${b + y}=${bottom}`)}칸이 남는다.`,
        "아랫줄에서 무늬의 오른쪽 끝을 구했다.",
        "아랫줄의 오른쪽 빈칸을 직접 세어도 된다.",
        "아랫줄 무늬의 길이만 바탕에서 뺐다.",
      ],
      [
        `두 무늬가 함께 옮겨지므로 더 작은 여유인 ${steps(limit)}까지 밀 수 있다. 그보다 더 밀면 ${spare === "윗줄" ? "아랫줄" : "윗줄"}의 무늬가 바탕을 벗어난다. ${spare}에는 ${m(`${Math.max(top, bottom)}-${limit}=${extra}`)}칸이 남는다.`,
        "더 작은 여유로 밀 수 있는 한계를 정했다.",
        "두 오른쪽 끝을 동시에 한 칸씩 옮겨도 된다.",
        "남는 칸이 많은 쪽만 보고 더 멀리 밀었다.",
      ],
      `가장 멀리 밀 수 있는 거리는 ${steps(limit)}이고, 그때 ${spare} 무늬 오른쪽에는 ${steps(extra)}이 남는다.`,
    );
  },
  check([w, a, x, b, y]) {
    const d = range(0, w)
      .filter((k) => a + x + k <= w && b + y + k <= w)
      .at(-1)!;
    const upper = w - (a + x + d),
      lower = w - (b + y + d);
    return [
      `${steps(d)} 밀기, ${upper ? "윗줄" : "아랫줄"}에 ${steps(upper + lower)} 남음`,
      `=${upper + d}$`,
      `=${lower + d}$`,
      `=${upper + lower}$`,
    ];
  },
});

const lap = family({
  key: "overlap-and-new-edge",
  lesson: 2,
  difficulty: "심화하",
  title: "두 띠가 함께 덮은 부분과 새로 덮은 부분",
  insight:
    "두 띠의 길이가 같으므로 겹친 부분을 제외한 한쪽 끝의 길이가 민 거리이다. 같은 부분을 한 번만 센다.",
  prerequisites: ["e3-1-2-1-c1", "e3-1-2-4-c2"],
  prompt:
    "모눈 한 줄에 서로 길이가 같은 두 띠를 꼭 포갰다. 한 띠의 길이는 $@$칸이다. 아랫띠를 그대로 두고 윗띠를 같은 줄에서 오른쪽으로 밀었더니 $@$칸이 포개졌다. 윗띠를 몇 칸 밀었는지와 두 띠 중 적어도 하나로 덮인 전체 칸 수를 구하고 그 이유를 설명하시오.",
  editions: [
    [7, 4],
    [10, 6],
    [11, 3],
    [14, 5],
  ],
  explain([width, common]) {
    const shift = width - common,
      total = width + shift;
    return write(
      `${steps(shift)} 밀기, 전체 ${steps(total)}`,
      "미는 동안 윗띠는 오른쪽으로 그대로 옮겨지므로 윗띠와 아랫띠의 길이는 여전히 같다.",
      [
        `윗띠 중 아랫띠와 포개진 곳은 ${steps(common)}이다. 포개지지 않은 윗띠의 오른쪽 부분은 ${m(`${width}-${common}=${shift}`)}칸이다.`,
        "포개진 부분을 제외했다.",
        "두 띠에 겹치는 부분을 먼저 색칠해도 된다.",
        "포개진 칸 수를 남은 칸 수로 읽었다.",
      ],
      [
        `처음에는 오른쪽 끝이 같았다. 민 뒤 윗띠의 오른쪽 끝이 아랫띠 끝에서 ${steps(shift)}만큼 나왔으므로 민 거리도 ${steps(shift)}이다.`,
        "윗띠 끝이 옮겨진 거리를 민 거리와 연결했다.",
        "두 왼쪽 끝 사이의 칸 수를 세어도 된다.",
        "겹친 칸 수만큼 밀었다고 보았다.",
      ],
      [
        `아랫띠가 덮은 ${steps(width)}에는 포개진 칸도 들어 있다. 오른쪽에서 윗띠만 새로 덮은 ${steps(shift)}을 보태면 ${m(`${width}+${shift}=${total}`)}칸이다.`,
        "포개진 부분을 한 번만 세어 전체를 구했다.",
        "두 띠의 칸 수 합에서 겹친 칸 수를 한 번 빼도 된다.",
        "두 띠의 칸 수를 그대로 더했다.",
      ],
      `윗띠는 오른쪽으로 ${steps(shift)} 밀었고, 두 띠가 덮은 전체는 ${steps(total)}이다.`,
    );
  },
  check([w, o]) {
    const fixed = range(1, w);
    const d = range(1, w - 1).find(
      (x) => range(1 + x, w + x).filter((p) => fixed.includes(p)).length === o,
    )!;
    const total = new Set([...fixed, ...range(1 + d, w + d)]).size;
    return [
      `${steps(d)} 밀기, 전체 ${steps(total)}`,
      `=${d}$`,
      steps(d),
      `=${total}$`,
    ];
  },
});

const balance = family({
  key: "equal-empty-margins",
  lesson: 2,
  difficulty: "심화중",
  title: "빈칸을 양쪽에 똑같이 남기는 띠",
  insight:
    "도형 길이를 유지한 채 밀면 왼쪽과 오른쪽의 빈칸 합은 그대로이고, 한쪽이 늘어난 만큼 반대쪽은 줄어든다.",
  prerequisites: ["e4-1-4-1-c2", "e3-1-3-1-c1"],
  prompt:
    "붙어 있는 여러 칸을 가로로 가린 종이 띠가 한 줄에 있다. 지금 띠 왼쪽에는 빈칸이 $@$칸, 오른쪽에는 $@$칸 있다. 종이 띠를 줄에서 벗어나지 않게 한 번만 밀어 양쪽 빈칸 수를 같게 만들려 한다. 어느 쪽으로 몇 칸 밀어야 하며, 밀고 난 뒤 양쪽에 각각 몇 칸이 비는지 이유를 설명하시오.",
  editions: [
    [2, 8],
    [9, 1],
    [3, 7],
    [12, 2],
  ],
  explain([a, b]) {
    const half = (a + b) / 2,
      d = Math.abs(a - half),
      side = a < b ? "오른쪽" : "왼쪽";
    return write(
      `${side} ${steps(d)}, 양쪽에 각각 ${steps(half)}`,
      "종이 띠는 밀어도 가리는 칸 수가 그대로이므로 양쪽 빈칸을 모두 합한 칸 수도 변하지 않는다.",
      [
        `빈칸은 모두 ${m(`${a}+${b}=${a + b}`)}칸이다. 양쪽에 똑같이 남기려면 ${m(`${a + b}\\div2=${half}`)}칸씩 남아야 한다.`,
        "양쪽 빈칸의 합을 구했다.",
        "큰 쪽에서 작은 쪽과의 차의 절반을 옮겨도 된다.",
        "차를 둘로 나눈 값을 한쪽 빈칸의 수라고 보았다.",
      ],
      [
        `왼쪽에 지금 ${steps(a)}이 비어 있으므로 ${steps(half)}이 되려면 왼쪽 빈칸을 ${steps(d)} ${a < b ? "늘려야" : "줄여야"} 한다. 띠를 ${side}으로 ${steps(d)} 밀면 그렇게 된다.`,
        "왼쪽 빈칸을 늘릴지 줄일지 정했다.",
        "오른쪽 빈칸의 변화를 기준으로 구해도 된다.",
        "빈칸이 적은 쪽으로 밀었다.",
      ],
      [
        `왼쪽 빈칸이 ${steps(d)} ${a < b ? "늘 때" : "줄 때"} 오른쪽은 같은 수만큼 ${a < b ? "줄어" : "늘어"} ${steps(half)}이 된다. 이보다 조금이라도 덜 밀거나 더 밀면 한쪽이 더 커지므로 이 거리에서만 양쪽이 같다.`,
        "반대쪽도 변해 같은 수가 됨을 확인했다.",
        "두 끝의 이동을 같은 수직선에 표시해도 된다.",
        "띠를 밀면 양쪽 빈칸이 모두 늘어난다고 보았다.",
      ],
      `따라서 ${side}으로 ${steps(d)} 밀어 빈칸이 양쪽에 ${steps(half)}씩 남게 한다.`,
    );
  },
  check([a, b]) {
    const left = range(0, a + b).find((x) => a + b - x === x)!;
    const side = left > a ? "오른쪽" : "왼쪽",
      d = Math.abs(left - a);
    return [
      `${side} ${steps(d)}, 양쪽에 각각 ${steps(left)}`,
      `=${left}$`,
      steps(d),
      steps(left),
    ];
  },
});

const passing = family({
  key: "first-slide-overlap",
  lesson: 2,
  difficulty: "심화중",
  title: "서로 다가가는 두 띠가 처음 포개질 때",
  insight:
    "서로를 향해 밀면 한 번에 줄어드는 간격은 두 이동의 합이다. 틈이 사라진 때와 실제로 같은 칸을 덮는 때를 구별한다.",
  prerequisites: ["e4-1-4-1-c1", "e3-1-3-2-c1"],
  prompt:
    "한 줄에서 서로 떨어진 두 종이 띠 사이에 빈칸이 $@$칸 있다. 왼쪽 띠는 $@$칸 길이이고 오른쪽 띠는 $@$칸 길이이다. 신호가 울릴 때마다 왼쪽 띠를 오른쪽으로 $@$칸, 오른쪽 띠를 왼쪽으로 $@$칸씩 민 뒤 멈춘다. 도중의 위치는 보지 않고 두 띠가 모두 멈출 때만 살핀다. 같은 칸을 처음 덮는 때는 몇 번째 신호 뒤이며, 그때 몇 칸을 함께 덮는지 설명하시오.",
  editions: [
    [8, 6, 7, 1, 3],
    [10, 7, 5, 2, 1],
    [8, 7, 8, 3, 2],
    [15, 9, 6, 1, 4],
  ],
  explain([gap, a, b, x, y]) {
    const together = x + y,
      n = Math.floor(gap / together) + 1,
      overlap = n * together - gap;
    return write(
      `${nth(n)}째 신호 뒤, ${steps(overlap)}`,
      "두 띠를 밀어도 각각의 길이는 그대로이다. 가까이 있는 두 끝이 차례마다 서로를 향해 움직인다.",
      [
        `한 번에 두 끝은 ${m(`${x}+${y}=${together}`)}칸만큼 가까워진다. 비어 있던 ${steps(gap)}을 다 채운 때에 두 띠 끝이 닿더라도 아직 같은 칸을 덮지는 않는다.`,
        "두 띠가 밀리는 거리를 더했다.",
        "한 띠를 고정하고 다른 띠만 두 거리의 합만큼 옮겨 생각해도 된다.",
        "두 이동 거리의 차만큼 가까워진다고 보았다.",
      ],
      [
        `${m(n - 1)}번째 신호 뒤까지 좁힌 거리는 ${m(`${n - 1}\\times${together}=${(n - 1) * together}`)}칸으로 빈칸 수를 넘지 않는다. ${m(n)}번째 신호 뒤에는 ${m(`${n}\\times${together}=${n * together}`)}칸으로 처음 빈칸 수를 넘는다.`,
        "연속한 두 차례의 가까워진 거리를 구했다.",
        "신호마다 남은 틈을 그려 확인해도 된다.",
        "두 띠 끝이 닿은 때를 겹치기 시작한 때로 셌다.",
      ],
      [
        `넘어간 거리는 ${m(`${n * together}-${gap}=${overlap}`)}칸이다. 두 띠의 길이 ${steps(a)}와 ${steps(b)}보다 짧으므로 그만큼 두 띠가 함께 덮는다.`,
        "가까워진 거리에서 처음 빈칸 수를 빼었다.",
        "두 띠의 오른쪽 끝과 왼쪽 끝 사이에서 함께 덮는 칸을 세어도 된다.",
        "가까워진 거리를 모두 포개진 길이로 보았다.",
      ],
      `처음 포개지는 때는 ${nth(n)}째 신호 뒤이며, 그때 ${steps(overlap)}을 함께 덮는다.`,
    );
  },
  check([gap, a, b, x, y]) {
    for (const n of range(1, gap + 1)) {
      const covered = new Set(range(1 + n * x, a + n * x));
      const hits = range(a + gap + 1 - n * y, a + gap + b - n * y).filter((p) =>
        covered.has(p),
      );
      if (hits.length)
        return [
          `${nth(n)}째 신호 뒤, ${steps(hits.length)}`,
          `=${x + y}$`,
          `=${n * (x + y)}$`,
          `=${hits.length}$`,
        ];
    }
    throw Error("두 띠가 포개지는 차례가 없습니다.");
  },
});

const sweep = family({
  key: "swept-rectangle",
  lesson: 2,
  difficulty: "심화상",
  title: "꺾어 민 직사각형이 한 번이라도 덮은 칸",
  insight:
    "가로 밀기와 세로 밀기의 자국을 따로 구하고, 꺾이는 자리의 직사각형을 중복해 세지 않는다.",
  prerequisites: ["e3-1-2-4-c2", "e3-1-3-2-c1", "e4-1-4-1-c2"],
  prompt:
    "모눈에 가로 $@$칸, 세로 $@$칸인 직사각형 틀을 놓았다. 처음 놓은 자리와 오른쪽으로 한 칸씩 모두 $@$칸 미는 동안 멈춘 자리에 자국을 찍었다. 오른쪽으로 다 민 자리에서 시작하여 아래로도 한 칸씩 모두 $@$칸 밀었다. 아래로 밀 때에는 시작한 자리와 한 칸씩 민 뒤의 모든 자리에도 자국을 찍었다. 자국 하나는 그 자리에서 직사각형 틀이 덮는 칸 전체를 표시한다. 가로로 밀 때와 세로로 밀 때 모두 표시한 칸은 몇 칸이며, 한 번이라도 표시한 칸은 모두 몇 칸인지 설명하시오.",
  editions: [
    [3, 2, 4, 3],
    [2, 4, 3, 2],
    [4, 3, 2, 5],
    [3, 5, 3, 2],
  ],
  explain([w, h, x, y]) {
    const horizontal = (w + x) * h,
      vertical = w * (h + y),
      common = w * h,
      total = horizontal + vertical - common;
    return write(
      `두 구간 모두 ${steps(common)}, 전체 ${steps(total)}`,
      "틀은 방향을 바꾸어 밀어도 돌아가거나 모양이 변하지 않는다. 한 칸씩 밀므로 이웃한 자국 사이에 빠진 칸이 없다.",
      [
        `오른쪽으로 밀 때에는 줄은 그대로이고 오른쪽이 ${steps(x)} 늘어난다. 가로 ${steps(w + x)}, 세로 ${steps(h)}를 덮어 ${m(`${w + x}\\times${h}=${horizontal}`)}칸이다.`,
        "가로 밀기 자국의 가로와 세로를 구했다.",
        "처음 자국에 오른쪽으로 한 줄씩 보태어도 된다.",
        "오른쪽으로 밀 때 세로가 늘어난다고 보았다.",
      ],
      [
        `아래로 밀 때는 꺾이는 자리의 가로 ${steps(w)}가 그대로이고 세로가 ${steps(y)} 늘어난다. ${m(`${w}\\times${h + y}=${vertical}`)}칸이다. 이 구간에서 앞의 가로 자국과 같은 줄에 있는 것은 꺾이는 자리의 세로 ${steps(h)}뿐이므로 두 자국은 꺾이는 자리의 ${m(`${w}\\times${h}=${common}`)}칸에서만 겹친다.`,
        "세로 밀기 자국의 전체 칸 수를 구했다.",
        "꺾이는 자리보다 아래에 새로 생기는 줄을 구해도 된다.",
        "가로 이동 중 지나온 모든 칸도 세로 자국이라고 보았다.",
      ],
      [
        `두 구간의 칸 수를 더하면 겹친 칸이 두 번 들어간다. 그 칸을 한 번씩만 세려면 ${m(`${horizontal}+${vertical}-${common}=${total}`)}칸이다.`,
        "겹친 칸을 합에서 한 번 뺐다.",
        "가로 자국에 세로로 새로 덮은 줄만 더해도 된다.",
        "겹친 칸을 두 번 다 빼었다.",
      ],
      `두 구간에 모두 든 칸은 ${steps(common)}이고, 한 번이라도 든 칸은 ${steps(total)}이다.`,
    );
  },
  check([w, h, x, y]) {
    const a = new Set<string>(),
      b = new Set<string>();
    for (const r of range(1, h))
      for (const c of range(1, w)) {
        for (const d of range(0, x)) a.add(`${r},${c + d}`);
        for (const d of range(0, y)) b.add(`${r + d},${c + x}`);
      }
    const shared = [...a].filter((p) => b.has(p)).length,
      total = new Set([...a, ...b]).size;
    return [
      `두 구간 모두 ${steps(shared)}, 전체 ${steps(total)}`,
      `=${a.size}$`,
      `=${shared}$`,
      `=${total}$`,
    ];
  },
});

const stops = family({
  key: "two-sliding-windows",
  lesson: 2,
  difficulty: "심화상",
  title: "두 표시창을 맞추고 검은 칸을 피하는 정차",
  insight:
    "두 표시가 들어갈 창을 각각 허용 이동 거리로 바꿔 교차시킨다. 남은 거리마다 전체 띠가 금지 칸을 가리는지 확인한다.",
  prerequisites: ["e4-1-4-1-c2", "e3-1-2-1-c1"],
  prompt:
    "가로로 긴 모눈 한 줄의 맨 왼쪽부터 $@$칸을 연속해서 덮는 띠가 있다. 띠 위에는 왼쪽에서 $@$번째 칸에 빨간 표시, $@$번째 칸에 파란 표시가 있다. 띠를 통째로 오른쪽으로 한 칸 이상 밀어 멈춘다. 멈춘 자리에서 빨간 표시는 모눈의 왼쪽 $@$번부터 $@$번 칸까지, 파란 표시는 $@$번부터 $@$번 칸까지에 있어야 한다. 띠 전체가 왼쪽 $@$번의 검은 칸을 덮지 않아야 한다. 지나가는 동안에는 검은 칸을 덮어도 되고 모눈은 충분히 길다. 몇 칸 밀 수 있는지 모두 구하고 이유를 설명하시오.",
  editions: [
    [6, 2, 5, 4, 8, 8, 13, 5],
    [7, 3, 6, 5, 9, 10, 13, 6],
    [6, 2, 6, 3, 10, 10, 16, 7],
    [7, 2, 5, 5, 10, 9, 16, 5],
  ],
  explain([w, a, b, l1, h1, l2, h2, block]) {
    const low = Math.max(1, l1 - a, l2 - b),
      high = Math.min(h1 - a, h2 - b);
    const options = range(low, high);
    const reject = options.filter((d) => d < block && block <= d + w);
    const good = options.filter((d) => !reject.includes(d));
    return write(
      list(good) + "칸 밀기",
      "띠를 통째로 밀면 빨간 표시, 파란 표시, 띠의 양 끝이 모두 오른쪽으로 같은 칸 수만큼 움직인다.",
      [
        `빨간 표시는 지금 ${nth(a)} 칸이므로 창에 들어가려면 ${steps(l1 - a)}부터 ${steps(h1 - a)}까지 밀어야 한다. 파란 표시는 지금 ${nth(b)} 칸이므로 ${steps(l2 - b)}부터 ${steps(h2 - b)}까지이다.`,
        "표시 한 개가 창에 들어가는 이동 거리 범위를 구했다.",
        "두 창의 가장자리 칸에 표시가 올 때를 먼저 맞추어도 된다.",
        "창에 적힌 칸 번호를 그대로 미는 거리로 썼다.",
      ],
      [
        `두 범위가 겹치는 이동 거리는 ${list(options)}칸이다. 각 거리에서는 빨간 표시와 파란 표시가 각각 자기 창에 들어간다.`,
        "두 창의 조건을 함께 만족하는 범위를 구했다.",
        "미는 거리를 표에 넣어 두 표시의 위치를 비교해도 된다.",
        "한 표시만 창에 들어가는 거리를 남겼다.",
      ],
      [
        `밀고 나면 처음 칸과 끝 칸도 밀린다. ${options.map((d) => `${steps(d)} 밀면 ${nth(d + 1)}부터 ${nth(d + w)} 칸까지 덮는다`).join(". ")}. 이 중 ${nth(block)} 칸을 덮는 ${list(reject)}칸 이동을 빼면 ${list(good)}칸 이동이 남는다.`,
        "한 후보에서 띠 전체의 양 끝을 찾아 검은 칸을 지나는지 확인했다.",
        "각 후보의 띠 자국을 모눈에 표시해도 된다.",
        "색 표시만 검은 칸에 닿지 않는지 확인했다.",
      ],
      `따라서 두 창을 맞추고 검은 칸을 가리지 않는 이동 거리는 ${list(good)}칸이다.`,
    );
  },
  check([w, a, b, l1, h1, l2, h2, block]) {
    const red = range(1, h1).filter((d) => range(l1, h1).includes(a + d));
    const blue = range(1, h2).filter((d) => range(l2, h2).includes(b + d));
    const options = red.filter((d) => blue.includes(d));
    const good = options.filter((d) => !range(d + 1, d + w).includes(block));
    return [list(good) + "칸 밀기", steps(red[0]), list(options), list(good)];
  },
});

export const slideFamilies = [margins, lap, balance, passing, sweep, stops];
