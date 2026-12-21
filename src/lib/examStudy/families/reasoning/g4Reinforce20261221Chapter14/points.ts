import { grid } from "../g4Motion/grid";
import {
  count,
  family,
  list,
  m,
  nth,
  range,
  steps,
  times,
  write,
} from "./shared";

const detour = family({
  key: "checkpoint-detour",
  lesson: 1,
  difficulty: "심화하",
  title: "도착점을 지나쳐야 찍을 수 있는 표식",
  insight:
    "도착 칸보다 오른쪽에 있는 표식을 찍으면 지나친 거리를 다시 왼쪽으로 돌아와야 한다.",
  prerequisites: ["e3-1-2-2-c4"],
  prompt:
    "모눈판의 위에서 $1$번째 줄, 왼쪽에서 $1$번째 칸에 점이 있다. 한 번에 위, 아래, 왼쪽, 오른쪽 중 한 방향으로 한 칸씩 옮긴다. 목표는 위에서 $@$번째 줄, 왼쪽에서 $@$번째 칸이다. 위에서 $1$번째 줄, 왼쪽에서 $@$번째 칸에 있는 표식을 꼭 밟는다면 가장 짧은 이동은 몇 칸이며, 표식을 밟을 필요가 없을 때보다 몇 칸 더 긴지 설명하시오.",
  editions: [
    [4, 4, 6],
    [3, 5, 8],
    [6, 3, 7],
    [5, 6, 11],
  ],
  explain([r, c, marker]) {
    const vertical = r - 1;
    const back = marker - c;
    const direct = vertical + c - 1;
    const total = marker - 1 + back + vertical;
    return write(
      `가장 짧은 이동 ${steps(total)}, ${steps(total - direct)} 더 긺`,
      "가로와 세로로 각각 필요한 칸 수를 따로 센다. 두 방향의 거리를 합하면 가로와 세로로 꺾어 가는 길의 길이가 된다.",
      [
        `표식을 거치지 않으면 오른쪽 ${steps(c - 1)}과 아래 ${steps(vertical)}을 가면 되므로 가장 짧은 길은 ${steps(direct)}이다.`,
        "한 방향의 이동 거리를 구했다.",
        "출발 칸에서 목표 칸까지 모눈을 그려 세어도 된다.",
        "출발 칸까지 이동으로 세었다.",
      ],
      [
        `표식까지는 오른쪽 ${steps(marker - 1)}이다. 표식에서 목표까지는 왼쪽으로 ${steps(back)}, 아래로 ${steps(vertical)}을 가야 한다.`,
        "목표보다 더 오른쪽까지 가야 함을 찾았다.",
        "표식을 꺾는 꼭짓점으로 하여 두 길을 이어 그려도 된다.",
        "표식에서 목표까지도 오른쪽으로 갔다.",
      ],
      [
        `두 구간에서 필요한 방향으로만 가면 ${m(`${marker - 1}+${back}+${vertical}=${total}`)}칸이다. 표식을 거치지 않는 길과의 차는 ${m(`${total}-${direct}=${total - direct}`)}칸이다.`,
        "표식을 거치는 가장 짧은 길을 구했다.",
        "목표를 지나친 가로 거리를 두 번 더해도 된다.",
        "지나친 가로 거리를 한 번만 더했다.",
      ],
      `표식을 밟는 가장 짧은 길은 ${steps(total)}이고, 밟지 않아도 될 때보다 ${steps(total - direct)} 더 길다.`,
    );
  },
  check([r, c, marker]) {
    const distance = (u: number, v: number, y: number, x: number) =>
      Math.abs(u - y) + Math.abs(v - x);
    const direct = distance(1, 1, r, c);
    const total = distance(1, 1, 1, marker) + distance(1, marker, r, c);
    return [
      `가장 짧은 이동 ${steps(total)}, ${steps(total - direct)} 더 긺`,
      steps(direct),
      steps(marker - c),
      `=${total - direct}$`,
    ];
  },
});

const checker = family({
  key: "checkerboard-arrivals",
  lesson: 1,
  difficulty: "심화하",
  title: "멈춤 신호가 섞인 모눈 이동 기록",
  insight:
    "한 칸 옮길 때마다 색이 바뀌고 제자리에서 멈춘 차례에는 색이 유지된다. 멈춤을 빼고 두 차례씩 묶는다.",
  prerequisites: ["e3-1-3-1-c7"],
  prompt:
    "모눈판을 색칠하여 변을 맞댄 두 칸은 언제나 흰색과 검은색이 되게 했다. 점을 흰 칸에 놓았다. 신호가 $@$번 울렸고 그중 $@$번은 움직이지 않았다. 나머지 신호마다 점을 변을 맞댄 한 칸으로 옮겼다. 실제로 옮겨 닿은 칸을 매번 기록하되, 같은 칸에 다시 닿아도 한 번 더 기록한다. 검은 칸에 닿은 횟수와 마지막 신호 뒤 점이 놓인 칸의 색을 구하시오.",
  editions: [
    [9, 4],
    [12, 4],
    [15, 4],
    [17, 3],
  ],
  explain([signals, pauses]) {
    const moves = signals - pauses,
      black = Math.ceil(moves / 2),
      odd = moves % 2 !== 0;
    const color = odd ? "검은색" : "흰색";
    return write(
      `검은 칸 ${times(black)}, ${color}`,
      "한 칸 옮길 때마다 변을 건너므로 흰 칸에서는 검은 칸으로, 검은 칸에서는 흰 칸으로 간다.",
      [
        `그대로 멈춘 때는 새 칸에 닿지 않았으므로, 기록에 들어가는 이동은 ${m(`${signals}-${pauses}=${moves}`)}번이다.`,
        "멈춘 신호를 제외했다.",
        "이동한 신호에만 표시를 해서 세어도 된다.",
        "멈춘 차례의 칸도 기록했다.",
      ],
      [
        `흰 칸에서 출발하므로 두 번씩 묶을 때마다 검은 칸에 한 번 닿고 흰 칸으로 돌아온다. 두 번씩 ${m(Math.floor(moves / 2))}묶음${odd ? "과 한 번이 남으므로 남은 한 번에도 검은 칸에 닿아" : "이므로"} 검은 칸에 ${times(black)} 닿는다.`,
        "이어지는 두 이동에서 검은 칸에 한 번 닿음을 밝혔다.",
        "검은색과 흰색을 이동 순서대로 적어도 된다.",
        "처음부터 검은 칸을 센 것으로 보았다.",
      ],
      [
        `${odd ? "묶음 뒤 한 번이 남아 흰 칸에서 검은 칸으로 간다" : "마지막 묶음까지 끝나면 흰 칸으로 돌아온다"}. 멈추어도 칸의 색은 바뀌지 않으므로 마지막 신호 뒤에는 ${color}이다.`,
        "남는 이동이 있는지 확인했다.",
        "마지막으로 기록한 색을 찾아도 된다.",
        "전체 신호 횟수의 홀짝으로 마지막 색을 정했다.",
      ],
      `검은 칸에 닿은 횟수는 ${times(black)}이고, 마지막 칸은 ${color}이다.`,
    );
  },
  check([signals, pauses]) {
    let black = 0;
    let dark = false;
    for (let n = pauses; n < signals; n++) {
      dark = !dark;
      if (dark) black++;
    }
    const color = dark ? "검은색" : "흰색";
    return [
      `검은 칸 ${times(black)}, ${color}`,
      `=${signals - pauses}$`,
      times(black),
      color,
    ];
  },
});

const wall = family({
  key: "wall-gates",
  lesson: 1,
  difficulty: "심화중",
  title: "같은 높이로 돌아오는 두 통로",
  insight:
    "벽을 건너는 줄을 각각 가정하고, 출발 줄까지 되돌아오는 거리와 꼭 필요한 가로 이동을 합쳐 비교한다.",
  prerequisites: ["e3-1-2-2-c4", "e3-1-3-2-c1"],
  prompt:
    "모눈판의 왼쪽 끝부터 세어 $3$번째 칸과 $4$번째 칸 사이에 세로로 벽이 있다. 모눈판 안에서 벽을 건널 수 있는 곳은 위에서 $@$번째 줄과 $@$번째 줄뿐이다. 점은 위에서 $@$번째 줄의 왼쪽 $1$번째 칸에서 같은 줄의 왼쪽 $6$번째 칸까지 간다. 한 번에 변을 맞댄 한 칸으로만 옮긴다. 가장 짧은 길은 어느 줄에서 벽을 건너며, 몇 칸 이동하는지 두 통로를 비교해 설명하시오.",
  editions: [
    [1, 6, 3],
    [1, 8, 6],
    [2, 9, 3],
    [1, 9, 6],
  ],
  explain([upper, lower, row]) {
    const u = row - upper,
      l = lower - row;
    const up = 5 + 2 * u,
      down = 5 + 2 * l;
    const gate = up < down ? upper : lower,
      best = Math.min(up, down);
    return write(
      `${nth(gate)} 줄, ${steps(best)}`,
      "어느 통로를 쓰든 왼쪽 첫 칸에서 여섯째 칸으로 가므로 가로로 적어도 다섯 칸 움직인다.",
      [
        `위쪽 ${nth(upper)} 줄로 가려면 위로 ${steps(u)}을 가고 벽을 지난 뒤 아래로 ${steps(u)}을 돌아와야 한다. 가로 이동을 합한 가장 짧은 길은 ${m(`5+${u}+${u}=${up}`)}칸이다.`,
        "위쪽 통로까지 올라갈 칸 수를 구했다.",
        "위쪽 통로를 지나는 꺾은 길을 그려 세어도 된다.",
        "위로 간 뒤 아래로 돌아오는 거리를 빼먹었다.",
      ],
      [
        `아래쪽 ${nth(lower)} 줄로 가려면 아래로 ${steps(l)}, 통과한 뒤 위로 ${steps(l)}을 가야 한다. 가로 이동을 합한 가장 짧은 길은 ${m(`5+${l}+${l}=${down}`)}칸이다.`,
        "아래쪽 통로의 세로 거리를 구했다.",
        "아래쪽 통로에서 출발 칸과 끝 칸까지 따로 세어도 된다.",
        "통로의 줄 번호를 이동 거리로 썼다.",
      ],
      [
        `각 통로에서는 먼저 통로가 있는 줄까지 간 뒤 그 줄을 따라 쭉 오른쪽으로 지나고 끝 줄로 돌아가면 센 거리만큼만 움직인다. 두 거리를 비교하면 ${m(Math.min(up, down) + "<" + Math.max(up, down))}이므로 ${nth(gate)} 줄로 지나는 길이 더 짧다.`,
        "두 길의 거리를 비교했다.",
        "같은 가로 이동을 제외하고 세로 왕복 거리만 비교해도 된다.",
        "줄 번호가 작은 통로를 무조건 골랐다.",
      ],
      `가장 짧은 길은 ${nth(gate)} 줄에서 벽을 건너는 ${steps(best)}의 길이다.`,
    );
  },
  check([a, b, r]) {
    const from = (g: number) => Math.abs(r - g) + 2 + 1 + 2 + Math.abs(g - r);
    const up = from(a),
      down = from(b);
    const [best, next] = [up, down].sort((x, y) => x - y);
    return [
      `${nth(up === best ? a : b)} 줄, ${steps(best)}`,
      `=${up}$`,
      `=${down}$`,
      m(best + "<" + next),
    ];
  },
});

const singleTurn = family({
  key: "one-upward-move",
  lesson: 1,
  difficulty: "심화중",
  title: "두 장애물 사이에서 위로 올라가는 자리",
  insight:
    "위로 올라가는 칸을 기준으로 아래 줄에서 밟는 구간과 위 줄에서 밟는 구간을 나누어 가능한 자리를 모두 센다.",
  prerequisites: ["e3-1-2-1-c1", "e3-1-2-2-c4"],
  prompt:
    "모눈판은 위아래 두 줄이고 한 줄에 $@$칸씩 있다. 점을 맨 아랫줄 왼쪽 첫 칸에 놓고 오른쪽 또는 위로만 한 칸씩 옮겨 맨 윗줄 오른쪽 끝에 놓는다. 아랫줄의 왼쪽 $@$번째 칸과 윗줄의 왼쪽 $@$번째 칸은 막혀 들어갈 수 없다. 위로 올라가는 곳이 왼쪽에서 몇 번째 칸일 수 있는지 모두 쓰고 길의 가짓수를 구하시오.",
  editions: [
    [8, 6, 2],
    [9, 8, 3],
    [10, 9, 2],
    [11, 7, 4],
  ],
  explain([width, b, t]) {
    const choices = range(t + 1, b - 1);
    return write(
      `${list(choices)}번째 칸, ${count(choices.length)}`,
      `아랫줄에서 윗줄로 올라갈 때에만 줄이 바뀐다. 위로 정확히 한 번 올라가고 나머지는 모두 오른쪽으로 움직여야 한다.`,
      [
        `아랫줄의 ${nth(b)} 칸에 닿기 전에 올라가야 하므로 늦어도 ${nth(b - 1)} 칸에서 올라간다.`,
        "아랫줄 장애물이 정하는 오른쪽 한계를 찾았다.",
        "아랫줄에서 갈 수 있는 칸을 표시해도 된다.",
        "막힌 칸에서 올라갈 수 있다고 보았다.",
      ],
      [
        `윗줄에 닿은 뒤에는 ${nth(width)} 칸까지 계속 오른쪽으로 간다. 윗줄의 ${nth(t)} 칸을 밟지 않으려면 빨라도 ${nth(t + 1)} 칸에서 올라가야 한다.`,
        "윗줄 장애물이 정하는 왼쪽 한계를 찾았다.",
        "도착점에서 윗줄을 거꾸로 따라가도 된다.",
        "윗줄 장애물 왼쪽에서 올라가도 된다고 보았다.",
      ],
      [
        `두 조건을 모두 만족하는 곳은 ${list(choices)}번째 칸이다. 이 중 한 칸을 고르면 올라가기 전과 뒤에는 오른쪽으로만 갈 수 있으므로 칸마다 길은 하나씩이다. 따라서 ${count(choices.length)}이다.`,
        "조건을 함께 적용해 올라갈 칸을 골랐다.",
        "가능한 칸마다 길을 모눈에 그려 세어도 된다.",
        "위로 올라갈 수 있는 칸이 같아도 여러 길로 중복해 셌다.",
      ],
      `위로 올라갈 수 있는 곳은 ${list(choices)}번째 칸이고, 길은 ${count(choices.length)}이다.`,
    );
  },
  check([w, b, t]) {
    const valid = range(1, w).filter(
      (x) => !range(1, x).includes(b) && !range(x, w).includes(t),
    );
    return [
      `${list(valid)}번째 칸, ${count(valid.length)}`,
      nth(valid.at(-1)!),
      nth(valid[0]),
      count(valid.length),
    ];
  },
});

const routes = family({
  key: "three-row-paths",
  lesson: 1,
  difficulty: "심화상",
  title: "가운데 장애물을 비켜 가는 두 번의 올라가기",
  insight:
    "가운데 줄에 올라오는 칸과 떠나는 칸을 짝짓는다. 가운데 장애물의 양쪽을 갈라 세고 맨 위와 맨 아래의 장애물로 각 짝을 제한한다.",
  prerequisites: ["e3-1-2-1-c1", "e3-1-2-2-c4"],
  prompt:
    "모눈판의 맨 아랫줄 왼쪽 끝에서 맨 윗줄 오른쪽 끝으로 점을 옮긴다. 그림에서 점으로 표시한 세 칸에는 들어갈 수 없다. 한 번에 오른쪽이나 위로만 한 칸씩 옮긴다. 한 줄은 $@$칸이다. 왼쪽부터 세어 윗줄 $@$번째, 가운데 줄 $@$번째, 아랫줄 $@$번째가 막혀 있다. 가운데 줄에서 막힌 칸의 왼쪽만 지나는 길과 오른쪽만 지나는 길은 각각 몇 가지인지 구하시오.",
  editions: [
    [8, 1, 4, 7],
    [9, 2, 5, 8],
    [9, 1, 5, 7],
    [10, 3, 6, 9],
  ],
  figure([w, t, d, b]) {
    return grid(w, [[t], [d], [b]]);
  },
  explain([width, top, middle, bottom]) {
    const leftExits = range(top + 1, middle - 1);
    const rightEntries = range(middle + 1, bottom - 1);
    const leftCount = leftExits.reduce((sum, exit) => sum + exit, 0);
    const rightCount = rightEntries.reduce(
      (sum, entry) => sum + (width - entry + 1),
      0,
    );
    return routeExplanation(
      top,
      middle,
      bottom,
      leftExits,
      rightEntries,
      leftCount,
      rightCount,
      width,
    );
  },
  check([w, t, d, b]) {
    const histories: [number, number][] = [];
    for (const u of range(1, w))
      for (const v of range(1, w))
        if (
          u <= v &&
          !range(1, u).includes(b) &&
          !range(u, v).includes(d) &&
          !range(v, w).includes(t)
        )
          histories.push([u, v]);
    const left = histories.filter(([, v]) => v < d).length;
    const right = histories.filter(([u]) => u > d).length;
    return [
      `왼쪽 ${count(left)}, 오른쪽 ${count(right)}`,
      nth(b - 1),
      count(left),
      count(right),
    ];
  },
});
function routeExplanation(
  top: number,
  middle: number,
  bottom: number,
  leftExits: number[],
  rightEntries: number[],
  left: number,
  right: number,
  width: number,
) {
  const combinations = (amounts: number[], total: number) =>
    m(amounts.join("+") + "=" + total);
  return write(
    `왼쪽 ${count(left)}, 오른쪽 ${count(right)}`,
    "가운데 줄에 들어가는 칸과 윗줄로 나가는 칸을 고르면 나머지는 오른쪽으로만 가므로 길이 하나로 정해진다. 두 칸은 같아도 된다.",
    [
      `아랫줄의 막힌 칸 앞인 ${nth(bottom - 1)} 칸까지에서 가운데 줄로 올라와야 한다. 윗줄의 막힌 칸 다음인 ${nth(top + 1)} 칸부터 윗줄로 올라갈 수 있다. 가운데 줄에서는 오른쪽으로만 가므로 그 줄의 막힌 칸 양쪽을 한 길에서 모두 지날 수 없다.`,
      "맨 위와 맨 아래 장애물 중 한 곳에서 올라갈 한계를 정했다.",
      "두 바깥 줄에서 올라갈 수 있는 칸에 표시해도 된다.",
      "가운데 줄에서 막힌 칸을 건너뛰었다.",
    ],
    [
      `가운데의 ${nth(middle)} 칸 왼쪽에서는 윗줄로 나가는 칸이 ${list(leftExits)}번째 중 하나이다. 나가는 칸의 번호만큼, 그 칸까지 왼쪽에서 들어갈 수 있으므로 차례로 ${list(leftExits)}가지이다. 합하면 ${combinations(leftExits, left)}이므로 왼쪽 길은 ${count(left)}이다.`,
      "왼쪽에서 윗줄로 나갈 수 있는 칸을 모두 찾았다.",
      "왼쪽에서 들어오는 칸과 나가는 칸을 짝으로 나열해도 된다.",
      "들어오는 칸이 나가는 칸보다 오른쪽인 짝까지 셌다.",
    ],
    [
      `오른쪽에서는 가운데 줄에 들어오는 칸이 ${list(rightEntries)}번째 중 하나이다. 들어온 칸부터 ${nth(width)} 칸까지에서 윗줄로 나갈 수 있다. 차례로 ${list(rightEntries.map((x) => width - x + 1))}가지이므로 ${combinations(
        rightEntries.map((x) => width - x + 1),
        right,
      )}로 오른쪽 길은 ${count(right)}이다.`,
      "오른쪽에서 가운데 줄에 들어갈 수 있는 칸을 모두 찾았다.",
      "오른쪽의 짝을 표로 정리해도 된다.",
      "같은 칸에서 바로 윗줄로 올라가는 길을 뺐다.",
    ],
    `따라서 가운데의 막힌 칸 왼쪽으로 가는 길은 ${count(left)}, 오른쪽으로 가는 길은 ${count(right)}이다.`,
  );
}

const sensors = family({
  key: "two-sensor-windows",
  lesson: 1,
  difficulty: "심화상",
  title: "서로 다른 범위를 비춘 두 감지창",
  insight:
    "두 번째 창의 범위를 위쪽 이동 전의 범위로 되돌려 두 창을 같은 순간에 비교하고, 겹친 부분을 출발 칸으로 되돌린다.",
  prerequisites: ["e3-1-2-4-c1", "e3-1-3-2-c1"],
  prompt:
    "모눈판의 줄은 위에서, 칸은 왼쪽에서 센다. 점 하나를 오른쪽으로 $@$칸 옮겼더니 첫 감지창에 보였다. 첫 창은 $@$번 줄부터 $@$번 줄까지, $4$번 칸부터 $@$번 칸까지의 직사각형 부분이다. 그 점을 이어 위로 $@$칸 더 옮겼더니 둘째 창에 보였다. 둘째 창은 $1$번 줄부터 $@$번 줄까지, $@$번 칸부터 $@$번 칸까지의 직사각형 부분이다. 각 창은 가장자리 칸도 비춘다. 점이 출발할 수 있는 줄과 칸의 범위를 각각 구하고 가능한 출발 칸의 수를 설명하시오.",
  editions: [
    [2, 2, 7, 9, 3, 2, 7, 10],
    [1, 4, 9, 7, 2, 3, 6, 10],
    [3, 2, 9, 10, 4, 3, 8, 11],
    [2, 5, 10, 8, 3, 3, 5, 10],
  ],
  explain([
    east,
    firstTop,
    firstBottom,
    firstRight,
    north,
    secondBottom,
    secondLeft,
    secondRight,
  ]) {
    const lo = Math.max(firstTop, 1 + north),
      hi = Math.min(firstBottom, secondBottom + north);
    const left = Math.max(4, secondLeft),
      right = Math.min(firstRight, secondRight);
    const n = (hi - lo + 1) * (right - left + 1);
    const rows = `${nth(lo)}부터 ${nth(hi)} 줄`;
    const cols = `${nth(left - east)}부터 ${nth(right - east)} 칸`;
    return write(
      `${rows}, ${cols}, 모두 ${steps(n)}`,
      "첫 창은 오른쪽으로 옮긴 직후의 위치를 알려 준다. 둘째 창이 본 위치를 위로 옮기기 전으로 되돌리면 두 창이 같은 때의 어느 부분을 가리켰는지 비교할 수 있다.",
      [
        `둘째 창에서 본 곳을 아래로 ${steps(north)} 되돌리면 ${nth(1 + north)}부터 ${nth(secondBottom + north)} 줄까지이다. 그때 왼쪽부터 세는 칸 번호는 바뀌지 않으므로 ${nth(secondLeft)}부터 ${nth(secondRight)} 칸까지이다.`,
        "둘째 창의 윗줄과 아랫줄 중 하나를 되돌렸다.",
        "둘째 창을 아래로 평행하게 옮겨 그려도 된다.",
        "위로 옮긴 기록을 되돌릴 때 다시 위로 갔다.",
      ],
      [
        `첫 창과 나란히 비교하여 두 범위에 모두 들어가는 곳은 ${rows}의 ${nth(left)}부터 ${nth(right)} 칸이다. 이 부분 밖에 있으면 적어도 한 창이 점을 비추지 못한다.`,
        "두 줄 범위나 두 칸 범위 중 하나의 공통 부분을 찾았다.",
        "두 직사각형을 모눈에 그려 겹친 곳을 표시해도 된다.",
        "어느 한 창에만 보이는 곳도 남겼다.",
      ],
      [
        `오른쪽 이동을 되돌려 왼쪽으로 ${steps(east)} 옮겨도 줄은 그대로이고 칸 범위만 ${cols}이 된다. 줄이 ${m(hi - lo + 1)}개이고 한 줄에 ${m(right - left + 1)}칸씩이므로 ${m(`${hi - lo + 1}\\times${right - left + 1}=${n}`)}칸이다.`,
        "공통 범위를 출발 칸으로 되돌렸다.",
        "되돌린 직사각형의 칸을 모두 표시해 세어도 된다.",
        "두 끝 칸 중 하나를 빼고 셌다.",
      ],
      `이 직사각형의 모든 칸에서 두 이동을 그대로 하면 두 창에 모두 보이므로 출발 칸은 모두 ${steps(n)}이다.`,
    );
  },
  check([e, a, b, c, n, d, f, g]) {
    const at: [number, number][] = [];
    for (const r of range(1, b))
      for (const x of range(1, c))
        if (
          r >= a &&
          x + e >= 4 &&
          x + e <= c &&
          r - n >= 1 &&
          r - n <= d &&
          x + e >= f &&
          x + e <= g
        )
          at.push([r, x]);
    const [lo, left] = at[0],
      [hi, right] = at.at(-1)!;
    const rows = `${nth(lo)}부터 ${nth(hi)} 줄`;
    return [
      `${rows}, ${nth(left)}부터 ${nth(right)} 칸, 모두 ${steps(at.length)}`,
      nth(d + n),
      rows,
      `=${at.length}$`,
    ];
  },
});

export const pointFamilies = [
  detour,
  checker,
  wall,
  singleTurn,
  routes,
  sensors,
];
