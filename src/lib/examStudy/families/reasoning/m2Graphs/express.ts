import { unitNum } from "@/lib/elementary/format";
import { readGridLines, unitLineGrid } from "../../../unitLineGrid";
import type { ReasoningCase } from "../types";
import {
  applicationSection,
  medium,
  mark,
  ratio,
  read,
} from "../m2Bridge/common";

const km = (n: number | string) => unitNum(n, "km");
const route =
  "열차가 시청역에서 출발하여 한 선로를 따라 공원역까지 갔다가 시청역으로 돌아오는 운행을 반복한다";
const figure =
  "그림은 시청역을 떠난 지 $x$분 뒤 공원역까지 남은 거리 $y\\,\\mathrm{km}$의 관계를 나타내는 직선을 연장한 것이다";
const scales =
  "두 축의 한 눈금은 각각 $1$이고 갈 때와 올 때의 속력은 각각 일정하다";
const end =
  "그 순간까지 첫 출발 후 몇 분이 지났는지와 그때 공원역까지의 거리를 구하고 그 이유를 설명하시오";

// Length, outward minutes per km, return trip, stop, radius and target.
const records = [
  [3, 2, 3, 2, 2, 25],
  [4, 1, 8, 2, 3, 46],
  [4, 2, 4, 1, 3, 35],
  [3, 1, 6, 2, 2, 27],
  [4, 2, 4, 3, 2, 42],
  [2, 1, 4, 2, 1, 27],
  [4, 2, 4, 2, 2, 31],
  [4, 1, 8, 3, 3, 31],
  [3, 1, 6, 1, 2, 41],
  [4, 1, 8, 1, 2, 21],
  [3, 2, 3, 2, 1, 25],
  [2, 2, 2, 3, 1, 36],
] as const;
const distance = (n: number, d: number) => km(ratio(n, d));
function make([
  length,
  w,
  back,
  wait,
  d,
  target,
]: (typeof records)[number]): ReasoningCase {
  const v = back / length;
  const toPark = w * length,
    cycle = toPark + wait + back;
  const enter = (length - d) * w,
    near = w * d + wait + v * d;
  // An exact multiple is first attained on LEAVING, never on re-entry.
  const earlier = Math.ceil(target / near) - 1,
    r = target - earlier * near;
  const time = earlier * cycle + enter + r;
  const leg =
    r < w * d
      ? "접근"
      : r <= w * d + wait
        ? "정차"
        : r === near
          ? "마지막 경계"
          : "귀로";
  const away = r - w * d - wait;
  const where =
    r < w * d
      ? distance(d * w - r, w)
      : r <= w * d + wait
        ? km(0)
        : distance(away, v);
  const answer = `$${time}$분, ${where}`;
  const fromGraph = w === 1 ? "x" : "\\frac{x}{2}";
  const rest =
    r === near
      ? `$${target}=${near}\\times ${earlier + 1}$이다. $${earlier + 1}$번째 왕복에서 조건에 맞는 시간이 끝나는 바로 그 순간 처음으로 $${target}$분이 된다. 앞의 $${earlier}$회가 끝났을 때까지는 $${near}\\times ${earlier}=${near * earlier}$분이므로 이번에는 $${target}-${near * earlier}=${r}$분이 더 필요하다.`
      : `$${target}=${near}\\times ${earlier}+${r}$이고 $0<${r}<${near}$이다. 따라서 $${earlier}$회 왕복한 뒤, 다음 왕복에서 범위 안에 있는 시간이 $${r}$분 더 필요하다.`;
  const last =
    r < w * d
      ? `범위에 들어온 뒤 $${r}$분은 공원역까지 가는 $${w * d}$분보다 짧다. 아직 다가가는 중이므로 공원역까지 남은 거리는 $${d}-${r}\\div ${w}=${ratio(w * d - r, w)}\\,(\\mathrm{km})$이다.`
      : r <= w * d + wait
        ? `범위에 들어온 뒤 $${r}-${w * d}=${r - w * d}$분만큼 정차한 순간이다. 정차 시간 $${wait}$분을 넘지 않아 공원역까지의 거리는 ${km(0)}이다.`
        : `범위에 들어온 뒤 공원역에 가는 $${w * d}$분과 정차하는 $${wait}$분을 빼면 돌아오는 길을 $${r}-${w * d}-${wait}=${away}$분 달렸다. 따라서 공원역까지의 거리는 $${away}\\div ${v}=${ratio(away, v)}\\,(\\mathrm{km})$이다.`;
  return {
    parameters: { length, minutesPerKm: w, back, wait, range: d, target },
    answer,
    branch: leg,
    figureSpec: unitLineGrid({ slope: -1 / w, yIntercept: length }),
    content: `${route}. ${figure}. ${scales}. 공원역에서는 매번 $${wait}$분간 정차한 뒤 $${back}$분 동안 달려 시청역으로 돌아오고 시청역에서는 곧바로 출발한다.\n\n정차 시간을 포함하여 공원역에서 선로를 따라 ${km(d)} 이내에 있었던 시간이 처음으로 모두 $${target}$분이 되었다. ${end}.`,
    steps: [
      `그림의 직선은 두 점 $(0,${length})$, $(${w},${length - 1})$을 지난다. 따라서 두 역 사이는 ${km(length)}이고 갈 때 $${w}$분마다 남은 거리가 ${km(1)}씩 줄어든다. 직선의 기울기는 $\\dfrac{${length - 1}-${length}}{${w}-0}=${ratio(-1, w)}$이므로 식은 $y=${length}-${fromGraph}$이다.`,
      `공원역에 갈 때는 $${length}\\times ${w}=${toPark}$분 걸린다. 돌아올 때는 ${km(length)}를 $${back}$분 동안 달리므로 ${km(1)}에 $${back}\\div ${length}=${v}$분 걸린다. 한 번 왕복하는 시간은 정차를 포함하여 $${toPark}+${wait}+${back}=${cycle}$분이다.`,
      `공원역에서 ${km(d)} 이내인 구간은 갈 때의 마지막 ${km(d)}와 돌아올 때의 첫 ${km(d)}이다. 이 구간에 처음 들어오는 때는 시청역에서 출발한 지 $(${length}-${d})\\times ${w}=${enter}$분 후이다.`,
      `한 번 들어오면 공원역까지 $${d}\\times ${w}=${w * d}$분, 정차하는 동안 $${wait}$분, 다시 범위를 벗어날 때까지 $${d}\\times ${v}=${d * v}$분이 연달아 지나간다. 한 번의 왕복에서 범위 안에 있는 시간은 $${w * d}+${wait}+${v * d}=${near}$분이다.`,
      rest,
      `앞선 왕복에 걸린 시간은 $${cycle}\\times ${earlier}=${cycle * earlier}$분이다. 여기에 다시 범위에 들어갈 때까지 $${enter}$분과 그 뒤의 $${r}$분을 더하면 처음부터 $${cycle * earlier}+${enter}+${r}=${time}$분이 지났다.`,
      last,
      `이때까지 범위 안에 있었던 시간은 $${near}\\times ${earlier}+${r}=${target}$분이다. 이번에 범위 안에 들어온 뒤 그 시간이 계속 늘었으므로 이보다 일찍 $${target}$분이 될 수 없다. 따라서 구하는 시간과 거리는 각각 $${time}$분, ${where}이다.`,
    ],
    methods: [
      mark(
        `그래프에서 편도 거리와 갈 때의 속력을 읽어 한 번의 왕복 시간이 $${cycle}$분임을 보인다.`,
        "두 점의 좌표를 읽어 거리와 시간의 관계를 구한다.",
        "가로축과 만나는 점이 그림 밖이라도 모눈 한 칸의 변화량을 이용해 도착 시각을 구할 수 있다.",
        "왕복할 때의 두 속력을 같다고 본다.",
      ),
      mark(
        `왕복에 걸리는 시간과 따로, 정차를 포함하여 범위 안에서 보내는 시간이 한 번에 $${near}$분임을 보인다.`,
        "범위 안에서 갈 때와 올 때에 해당하는 거리를 구별한다.",
        "선로 위의 위치를 시간에 따른 그래프로 나타내 구간을 나누어도 된다.",
        "정차 시간을 빼거나 한 방향의 시간만 센다.",
      ),
      mark(
        `목표 시간에 처음 도달하는 때를 $${earlier + 1}$번째 왕복에서 찾아 그 순간의 위치까지 판정한다.`,
        "목표 시간에 이르는 왕복의 순서를 구한다.",
        "전체 시간에서 범위 밖에 있었던 시간을 빼어 처음 조건을 만족하는 시각을 구해도 된다.",
        r === near
          ? "시간이 더 늘지 않는 구간의 끝을 첫 도달 시각으로 정한다."
          : "범위에 들어오기 전 시청역부터의 시간을 빠뜨린다.",
      ),
    ],
  };
}
export const express = medium({
  id: "reasoning-m2-express-stops",
  section: applicationSection,
  title: "두 역을 오가는 열차의 운행 기록",
  insight:
    "같은 왕복에서 실제 흐른 시간과 범위 안에 있던 시간을 나란히 추적하고 누적 시간이 처음 목표에 닿는 구간을 판정한다.",
  cases: records.map(make),
  solve(content, figureSpec) {
    const [line] = readGridLines(figureSpec, 1);
    const [, , , [h, b], [d, t]] = read(
      content.replace(".\n\n", ". "),
      undefined,
      route,
      figure,
      scales,
      /^공원역에서는 매번 \$([1-9])\$분간 정차한 뒤 \$([1-9]\d?)\$분 동안 달려 시청역으로 돌아오고 시청역에서는 곧바로 출발한다$/,
      /^정차 시간을 포함하여 공원역에서 선로를 따라 \$([1-9])\\,\\mathrm\{km\}\$ 이내에 있었던 시간이 처음으로 모두 \$([1-9]\d?)\$분이 되었다$/,
      end,
    );
    const home = line.yIntercept,
      forward = -2 * line.slope,
      reverse = (2 * home) / Number(b);
    if (!(
      home > Number(d) &&
      [1, 2].includes(forward) &&
      [1, 2].includes(reverse)
    ))
      throw Error("열차의 구간과 속력을 확인하세요.");
    // Move one minute at a time in half-kilometres. All the relevant
    // crossings are on minute marks; a minute counts only with both ends in.
    let position = 2 * home,
      returning = false,
      stopped = 0,
      minutes = 0;
    for (let clock = 1; clock <= 2000; clock++) {
      const old = position;
      if (stopped) stopped--;
      else if (returning) {
        position += reverse;
        if (position === 2 * home) returning = false;
      } else {
        position -= forward;
        if (position === 0) {
          returning = true;
          stopped = Number(h);
        }
      }
      if (Math.max(old, position) <= 2 * Number(d)) minutes++;
      if (minutes === Number(t))
        return `$${clock}$분, ${km(ratio(position, 2))}`;
    }
    throw Error("운행 기록 오류");
  },
});
