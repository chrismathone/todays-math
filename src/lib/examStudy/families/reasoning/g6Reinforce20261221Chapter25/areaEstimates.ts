import { only } from "../foundations/shared";
import {
  area,
  bounds,
  cm,
  family,
  m,
  mark,
  proof,
  range,
  response,
  sq,
} from "./shared";

const areaResult = (value: number) => `=${value}\\,\\mathrm{cm}^2$`;
const label = (index: number) => ["가", "나", "다"][index];
const whole = (g: readonly number[]) => g[1] * sq(g[0]);
const edge = (g: readonly number[]) => g[2] * sq(g[0]);
const upper = (g: readonly number[]) => whole(g) + edge(g);
const grid = (name: string) =>
  `${name}을 조사한 결과, 한 변이 ${cm("@")}인 모눈에서 원 안에 온전히 든 칸이 ${m("@")}칸이고 원의 테두리가 칸 안을 지나는 칸이 ${m("@")}칸이다.`;
const midAnswer = (name: string, gap: number) =>
  `${name} 장식의 합이 더 넓고 넓이의 차는 ${area(gap)}보다 크다.`;
const precisionAnswer = (i: number, estimate: number, cost: number) =>
  `${label(i)} 모눈, 어림값 ${area(estimate)}, 확인 비용 ${m(cost)}원`;
const mixAnswer = (i: number, n: number) => `가 ${m(i)}장, 나 ${m(n - i)}장`;

export const areaEstimates = [
  family({
    key: "paint-outside",
    lesson: 3,
    difficulty: "심화하",
    title: "원 바깥에 남는 바탕색의 넓이",
    insight:
      "모눈으로 원을 채우는 대신 정사각형 안에서 원을 뺀 부분의 두 경계를 구한다.",
    prerequisites: ["e5-1-6-2-c3"],
    prompt: `정사각형 종이를 가로와 세로 각각 ${m("@")}칸인 모눈으로 나누었다. 한 칸의 한 변은 ${cm("@")}이다. 종이 안에 원을 그리고 원 안을 칠했다. 색이 전혀 없는 칸은 ${m("@")}칸, 색이 일부만 있는 칸은 ${m("@")}칸이다. 실제로 색이 없는 부분의 넓이가 어느 두 넓이 사이인지 구하고, 왜 두 끝값이 될 수 없는지도 설명하시오.`,
    editions: [
      [8, 2, 12, 28],
      [12, 2, 24, 44],
      [8, 3, 4, 28],
      [12, 3, 20, 44],
    ],
    explain([n, side, outside, shared]) {
      const s = sq(side),
        low = outside * s,
        high = (outside + shared) * s;
      return response(
        bounds(low, high),
        mark(
          `종이는 모두 ${m(`${n}\\times${n}=${sq(n)}`)}칸이다. 한 칸은 한 변이 ${cm(side)}인 정사각형이므로 넓이는 ${area(`${side}\\times${side}=${s}`)}이다.`,
          "한 칸의 넓이를 구했다.",
          "한 줄의 칸 수와 줄 수를 이용해 종이 넓이를 구해도 된다.",
          "한 칸의 한 변 길이를 한 칸의 넓이로 썼다.",
        ),
        mark(
          `색이 전혀 안 든 칸의 넓이는 ${area(`${outside}\\times${s}=${low}`)}이다. 색이 일부 든 칸에도 색이 없는 부분이 있으므로 실제 넓이는 이 값보다 크다.`,
          "색이 전혀 안 든 칸만 세어 작은 쪽 값을 구했다.",
          "색이 일부 든 칸을 뺀 바깥 부분을 먼저 계산해도 된다.",
          "걸친 칸의 색 없는 부분을 빠뜨리고 정확한 넓이라고 했다.",
        ),
        mark(
          `종이 ${m(sq(n))}칸 중 온전히 칠한 칸은 ${m(`${sq(n)}-${outside}-${shared}=${sq(n) - outside - shared}`)}칸이다. 종이 전체에서 온전히 칠한 칸만 빼면 ${area(`(${sq(n)}-${sq(n) - outside - shared})\\times${s}=${high}`)}가 남는다. 여기에는 일부 칠해진 칸의 색칠 부분도 들어가므로 실제 넓이는 이 값보다 작다.`,
          "색이 일부 든 칸까지 세어 큰 쪽 값을 구했다.",
          "색이 전혀 없는 칸과 색이 일부 든 칸의 넓이를 더해도 된다.",
          "색이 조금이라도 있는 칸을 전부 빼고 큰 쪽 값을 구했다.",
        ),
      );
    },
    check([n, side, outside, shared]) {
      const total = sq(n) * sq(side);
      const full = sq(n) - outside - shared;
      const low = total - (full + shared) * sq(side),
        high = total - full * sq(side);
      return proof(
        bounds(low, high),
        [`=${sq(n)}$`, areaResult(sq(side))],
        [areaResult(low), "보다 크다"],
        [areaResult(high), "보다 작다"],
      );
    },
  }),
  family({
    key: "quarter-grid-reflection",
    lesson: 3,
    difficulty: "심화하",
    title: "한쪽만 센 모눈으로 원 전체 어림",
    insight:
      "중심을 지나는 두 직선으로 생긴 네 부분의 넓이가 같으므로 한 부분에서 얻은 어림을 네 배 한다.",
    prerequisites: ["e5-1-6-2-c3", "e3-2-3-1-c1"],
    prompt: `원의 중심이 정사각형 모눈의 교차점에 있다. 모눈 한 칸의 한 변은 ${cm("@")}이다. 중심을 지나는 가로·세로 모눈선으로 나뉜 네 부분 중 오른쪽 위 부분만 보았다. 그 안에 온전히 든 칸은 ${m("@")}칸이고, 원의 테두리가 칸 안을 지나는 곳의 원 안쪽 조각들을 모으니 한 칸을 네 등분한 작은 조각 ${m("@")}개 정도였다. 이 기록으로 원 전체의 넓이를 어림하고, 네 부분 중 하나만 세어도 되는 까닭을 설명하시오.`,
    editions: [
      [1, 15, 18],
      [2, 41, 35],
      [3, 69, 38],
      [4, 119, 54],
    ],
    explain([side, full, quarters]) {
      const s = sq(side),
        one = full + quarters / 4;
      const total = 4 * one * s;
      return response(
        `약 ${area(total)}`,
        mark(
          `한 칸을 네 등분한 조각이 ${m(quarters)}개이므로 걸친 부분의 합은 약 ${m(`${quarters}\\div4=${quarters / 4}`)}칸이다. 온전히 든 칸까지 더하면 오른쪽 위는 약 ${m(`${full}+${quarters / 4}=${one}`)}칸이다.`,
          "작은 조각 수를 큰 모눈의 칸 수로 바꾸었다.",
          "온전히 든 칸도 작은 조각 수로 바꾸어 더해도 된다.",
          "작은 조각 하나를 큰 모눈 한 칸으로 셌다.",
        ),
        mark(
          "두 모눈선은 원의 중심을 지난다. 원을 가로 모눈선이나 세로 모눈선에서 접어 보면 서로 마주 보는 부분이 완전히 겹치므로 네 부분의 넓이는 서로 같다.",
          "네 부분의 넓이가 같음을 밝혔다.",
          "원의 중심을 기준으로 같은 만큼 돌렸을 때 네 부분이 겹친다고 설명해도 된다.",
          "중심을 지나지 않는 선으로 잘라도 네 부분이 같다고 했다.",
        ),
        mark(
          `한 칸의 넓이는 ${area(`${side}\\times${side}=${s}`)}이다. 한 부분의 어림 넓이를 네 배 하면 원 전체는 약 ${area(`${one}\\times${s}\\times4=${total}`)}이다.`,
          "한 부분 넓이나 전체 어림 칸 수를 구했다.",
          "큰 모눈의 칸 수를 네 배 한 뒤 한 칸 넓이를 곱해도 된다.",
          "한 부분의 넓이를 그대로 전체 넓이로 썼다.",
        ),
      );
    },
    check([side, full, quarters]) {
      const total = (4 * full + quarters) * sq(side);
      return proof(
        `약 ${area(total)}`,
        [`=${quarters / 4}$`, `=${full + quarters / 4}$`],
        ["중심", "네 부분의 넓이는 서로 같다"],
        [areaResult(sq(side)), areaResult(total)],
      );
    },
  }),
  family({
    key: "compare-stacks-of-cutouts",
    lesson: 3,
    difficulty: "심화중",
    title: "모눈으로 두 꾸러미 색칠 넓이의 차 보장",
    insight:
      "수량을 반영한 두 넓이 범위가 떨어져 있는지 확인하고 가까운 경계끼리 빼서 차의 하한을 찾는다.",
    prerequisites: ["e5-1-6-2-c3", "e5-2-1-2-c3"],
    prompt: `가 장식은 크기가 같은 원 ${m("@")}장이고, ${grid("가의 원 한 장")} 나 장식은 크기가 같은 원 ${m("@")}장이고, ${grid("나의 원 한 장")} 각 장식에서 원들이 겹치지 않게 놓여 있다. 어느 장식의 원 넓이 합이 반드시 더 큰지 밝히고, 넓이의 차가 반드시 그보다 큰 값으로 두 넓이 범위의 가장 가까운 끝끼리 뺀 값을 구하시오.`,
    editions: [
      [2, 2, 16, 20, 2, 1, 164, 60],
      [3, 2, 12, 20, 2, 2, 52, 36],
      [2, 1, 332, 84, 3, 2, 24, 28],
      [4, 3, 4, 12, 3, 2, 88, 44],
    ],
    explain([n, s, a, b, k, t, c, d]) {
      const g = [s, a, b],
        h = [t, c, d];
      const lowG = n * whole(g),
        highG = n * upper(g),
        lowH = k * whole(h),
        highH = k * upper(h);
      const first = lowG > highH;
      const name = first ? "가" : "나",
        low = first ? lowG : lowH,
        high = first ? highH : highG;
      return response(
        midAnswer(name, low - high),
        mark(
          `가의 한 모눈은 ${area(sq(s))}이다. 온전히 든 칸만 세면 한 장이 ${area(whole(g))}, 걸친 칸까지 세면 ${area(upper(g))}이다. ${m(n)}장의 넓이 합은 ${bounds(lowG, highG)}`,
          "가 장식의 한 장 또는 여러 장의 넓이 범위를 구했다.",
          "모든 원의 온전한 칸 수와 걸친 칸 수를 각각 구한 뒤 칸의 넓이를 곱해도 된다.",
          "원 한 장의 범위를 장식 전체의 범위로 썼다.",
        ),
        mark(
          `나의 한 모눈은 ${area(sq(t))}이다. 나의 한 장 넓이는 ${area(whole(h))}와 ${area(upper(h))} 사이이므로 ${m(k)}장의 넓이 합은 ${bounds(lowH, highH)}`,
          "나 장식의 한 장 또는 여러 장의 넓이 범위를 구했다.",
          "나의 모눈 칸과 가의 모눈 칸을 같은 넓이 단위로 먼저 바꾸어도 된다.",
          "모눈의 크기를 고려하지 않고 두 칸 수만 비교했다.",
        ),
        mark(
          `${name} 장식의 낮은 쪽 끝 ${area(low)}가 다른 장식의 높은 쪽 끝 ${area(high)}보다 크다. 따라서 실제 넓이 차는 ${area(`${low}-${high}=${low - high}`)}보다 크다.`,
          "두 범위를 이용해 더 큰 장식을 골랐다.",
          "두 범위를 수직선에 표시해 가까운 끝에서 차를 구해도 된다.",
          "두 범위의 먼 끝끼리 빼어 항상 보장되는 차로 썼다.",
        ),
      );
    },
    check([n, s, a, b, k, t, c, d]) {
      const u = [sq(s) * n * a, sq(s) * n * (a + b)];
      const v = [sq(t) * k * c, sq(t) * k * (c + d)];
      const first = u[0] > v[1],
        gap = first ? u[0] - v[1] : v[0] - u[1];
      return proof(
        midAnswer(first ? "가" : "나", gap),
        u.map(area),
        v.map(area),
        [areaResult(gap), "보다 크다"],
      );
    },
  }),
  family({
    key: "intersect-two-grids",
    lesson: 3,
    difficulty: "심화중",
    title: "같은 원판의 두 모눈 기록을 겹쳐 범위 좁히기",
    insight:
      "서로 다른 두 모눈에서 얻은 하한과 상한을 독립적으로 비교하여 교집합을 구한다.",
    prerequisites: ["e5-1-6-2-c3", "e5-2-1-1-c3"],
    prompt: `같은 원판을 가 모눈과 나 모눈에 각각 옮겨 그렸다. ${grid("가 기록")} ${grid("나 기록")} 두 기록을 모두 사용하면 원판의 실제 넓이가 어느 두 값 사이인지 구하고, 작은 쪽 끝과 큰 쪽 끝에 각각 어느 기록을 사용했는지 설명하시오.`,
    editions: [
      [2, 9, 16, 1, 61, 40],
      [2, 21, 24, 3, 4, 12],
      [2, 45, 32, 3, 21, 24],
      [3, 32, 28, 2, 89, 48],
    ],
    explain([s, a, b, t, c, d]) {
      const g = [s, a, b],
        h = [t, c, d];
      const low = Math.max(whole(g), whole(h)),
        high = Math.min(upper(g), upper(h));
      const u = low === whole(g) ? "가" : "나",
        v = high === upper(g) ? "가" : "나";
      return response(
        bounds(low, high),
        mark(
          `가 모눈 한 칸은 ${area(sq(s))}이다. 안쪽 칸만 센 넓이와 걸친 칸까지 센 넓이를 구하면 실제 넓이는 ${bounds(whole(g), upper(g))}`,
          "가 기록에서 한쪽 끝의 넓이를 구했다.",
          "걸친 칸에 해당하는 넓이를 작은 쪽 값에 더해도 된다.",
          "온전히 든 칸 수에 한 변의 길이만 곱했다.",
        ),
        mark(
          `나 모눈 한 칸은 ${area(sq(t))}이다. 같은 방법으로 나 기록에서도 실제 넓이는 ${bounds(whole(h), upper(h))}`,
          "나 기록에서 한쪽 끝의 넓이를 구했다.",
          "나 기록도 작은 값과 큰 값을 따로 계산해도 된다.",
          "가 모눈 한 칸의 넓이를 나 기록에 적용했다.",
        ),
        mark(
          `실제 넓이는 두 작은 값보다 모두 커야 하므로 더 큰 ${u} 기록의 ${area(low)}를 쓴다. 두 큰 값보다 모두 작아야 하므로 더 작은 ${v} 기록의 ${area(high)}를 쓴다.`,
          "두 범위에서 한쪽 끝을 바르게 선택했다.",
          "두 범위를 수직선에 겹쳐 놓을 때 공통인 구간을 찾아도 된다.",
          "두 범위를 모두 포함하는 가장 넓은 구간을 골랐다.",
        ),
      );
    },
    check([s, a, b, t, c, d]) {
      const [u, v] = [a * s * s, (a + b) * s * s],
        [w, z] = [c * t * t, (c + d) * t * t];
      const low = u < w ? w : u,
        high = v > z ? z : v;
      return proof(
        bounds(low, high),
        [area(u), area(v)],
        [area(w), area(z)],
        [
          `${u < w ? "나" : "가"} 기록의 ${area(low)}`,
          `${v > z ? "나" : "가"} 기록의 ${area(high)}`,
        ],
      );
    },
  }),
  family({
    key: "precision-for-cost",
    lesson: 3,
    difficulty: "심화상",
    title: "넓이 오차 기준을 지키는 가장 싼 모눈",
    insight:
      "어림값에서 두 경계까지의 거리로 보장 가능한 오차를 판단하고, 통과한 모눈만 비용으로 비교한다.",
    prerequisites: ["e5-1-6-2-c3", "e5-2-1-1-c2"],
    prompt: `같은 원판을 세 가지 모눈으로 따로 조사했다. ${grid("가 기록")} ${grid("나 기록")} ${grid("다 기록")} 어느 모눈을 쓰든 안쪽 칸만 센 넓이와 걸친 칸까지 센 넓이의 한가운데를 어림값으로 삼는다. 안쪽 칸과 걸친 칸을 합친 칸 수만큼 한 칸에 ${m(1)}원씩 확인 비용을 낸다. 각 모눈의 기록만으로 어림값과 실제 넓이의 차가 ${area("@")} 이하임을 보장할 수 있는지를 판단하시오. 보장되는 모눈 중 확인 비용이 가장 싼 모눈과 그 어림값, 확인 비용을 구하시오.`,
    editions: [
      [1, 60, 28, 2, 12, 20, 3, 4, 12, 45],
      [2, 24, 28, 1, 120, 52, 3, 12, 20, 32],
      [1, 276, 68, 2, 60, 28, 3, 24, 28, 128],
      [3, 32, 28, 1, 392, 92, 2, 88, 44, 88],
    ],
    explain([s, a, b, t, c, d, w, e, f, limit]) {
      const trials = [
        [s, a, b],
        [t, c, d],
        [w, e, f],
      ].map((g, i) => ({
        i,
        low: whole(g),
        high: upper(g),
        mid: whole(g) + edge(g) / 2,
        error: edge(g) / 2,
        cost: g[1] + g[2],
      }));
      const allowed = trials.filter(({ error }) => error <= limit);
      const { i, mid, cost } = allowed.reduce((a, b) =>
        a.cost < b.cost ? a : b,
      );
      return response(
        precisionAnswer(i, mid, cost),
        mark(
          `한 칸의 넓이를 곱해 안쪽만 센 값과 걸친 칸까지 센 값을 구하면 실제 넓이는 그 사이이다. 두 값은 ${trials.map(({ i, low, high }) => `${label(i)}에서 ${area(low)}와 ${area(high)}`).join(", ")}이다.`,
          "한 기록에서 실제 넓이의 양쪽 경계를 구했다.",
          "온전히 든 칸의 넓이와 걸친 칸 전체의 넓이를 따로 계산해도 된다.",
          "칸 수의 차를 그대로 넓이의 차라고 했다.",
        ),
        mark(
          `어림값이 두 경계의 가운데에 있으므로 어느 쪽으로도 벗어날 수 있는 거리는 두 경계 차의 절반을 넘지 않는다. 이 한계는 ${trials.map(({ i, error }) => `${label(i)}에서 ${area(error)}`).join(", ")}이다. 한계가 기준을 넘으면 실제 넓이가 그 끝에 가까울 때 기준을 넘을 수 있으므로 기록만으로는 보장할 수 없다. 기준 ${area(limit)} 이하가 보장되는 것은 ${allowed.map(({ i }) => label(i)).join(", ")}이다.`,
          "경계 차의 절반을 기준과 비교했다.",
          "한가운데에서 각 경계까지 차를 구하여 확인해도 된다.",
          "실제 넓이가 반드시 두 경계의 가운데라고 보았다.",
        ),
        mark(
          `안쪽과 걸친 칸을 합친 확인 비용은 ${trials.map(({ i, cost }) => `${label(i)}에서 ${m(cost)}원`).join(", ")}이다. 보장되는 것 중 가장 싼 것은 ${label(i)}이고 두 경계를 더해 둘로 나눈 어림값은 ${area(mid)}이다.`,
          "기준을 만족하는 후보만 비용으로 비교했다.",
          "통과한 모눈만 안쪽 칸과 걸친 칸을 더하여 비교해도 된다.",
          "기준을 충족하지 않아도 비용이 싼 모눈을 골랐다.",
        ),
      );
    },
    check([s, a, b, t, c, d, w, e, f, limit]) {
      const grids = [
        [s, a, b],
        [t, c, d],
        [w, e, f],
      ];
      const okay = grids
        .map((g, i) => ({ g, i }))
        .filter(({ g }) => aGridWidth(g) <= 2 * limit);
      const price = Math.min(...okay.map(({ g: [, n, k] }) => n + k));
      const { i, g } = only(okay.filter(({ g: [, n, k] }) => n + k === price));
      const mid = (whole(g) + upper(g)) / 2;
      return proof(
        precisionAnswer(i, mid, price),
        grids.flatMap((g) => [area(whole(g)), area(upper(g))]),
        grids.map((g) => area(aGridWidth(g) / 2)),
        [area(mid), m(price), "가장 싼"],
      );
    },
  }),
  family({
    key: "identify-mixed-packet",
    lesson: 3,
    difficulty: "심화상",
    title: "총넓이 구간으로 두 종류 원형 스티커 수 알아내기",
    insight:
      "한 종류를 다른 종류로 바꿀 때 두 경계가 어떻게 움직이는지 살피고, 실제 총넓이 기록과 겹치는 경우를 찾는다.",
    prerequisites: ["e5-2-1-1-c3", "e5-2-1-2-c3", "e5-1-6-2-c3"],
    prompt: `봉투에 원형 스티커가 ${m("@")}장 있다. 두 종류 중 한 종류만 들어 있을 수도 있다. 두 종류는 각각 같은 크기로 만들었으며, 한 장씩 모눈에 그려 조사했다. ${grid("가 한 장")} ${grid("나 한 장")} 봉투 속 스티커의 실제 넓이 합을 알아보니 ${area("@")} 이상 ${area("@")} 미만이다. 모눈으로 얻은 넓이 범위와 봉투의 기록을 함께 이용하여 가와 나 스티커가 각각 몇 장인지 구하고, 다른 장 수는 왜 안 되는지 설명하시오.`,
    editions: [
      [4, 1, 16, 20, 1, 164, 60, 631, 632],
      [6, 1, 32, 28, 1, 216, 68, 914, 915],
      [6, 1, 60, 28, 1, 276, 68, 1413, 1414],
      [7, 1, 120, 52, 1, 648, 108, 2736, 2737],
    ],
    explain([n, s, a, b, t, c, d, low, high]) {
      const g = [s, a, b],
        h = [t, c, d];
      const lower = (i: number) => whole(g) * i + whole(h) * (n - i);
      const higher = (i: number) => upper(g) * i + upper(h) * (n - i);
      const i = only(
        range(0, n).filter((x) => lower(x) < high && higher(x) > low),
      );
      return response(
        mixAnswer(i, n),
        mark(
          `안쪽만 센 넓이와 걸친 칸까지 센 넓이를 구하면 한 장의 넓이는 가에서 ${area(whole(g))}와 ${area(upper(g))} 사이, 나에서 ${area(whole(h))}와 ${area(upper(h))} 사이이다.`,
          "한 종류 스티커에서 한 장의 넓이 범위를 구했다.",
          "표로 각 종류의 작은 쪽 값과 큰 쪽 값을 정리해도 된다.",
          "걸친 모눈까지 센 값이 실제 넓이와 같다고 했다.",
        ),
        mark(
          `가가 ${m(i)}장, 나가 ${m(n - i)}장이면 작은 쪽 값끼리 더한 결과는 ${area(lower(i))}, 큰 쪽 값끼리 더한 결과는 ${area(higher(i))}이다. 이 사이에 봉투 기록 ${area(low)} 이상 ${area(high)} 미만과 겹치는 부분이 있다.`,
          "한 조합에서 넓이 범위의 한쪽 끝을 계산했다.",
          "장 수별로 넓이 범위를 모두 구하여 봉투의 기록과 나란히 놓아도 된다.",
          "한 종류 스티커의 범위만 사용했다.",
        ),
        mark(
          `나 한 장을 가 한 장으로 바꾸면 두 끝값은 모두 작아진다. 가가 ${m(i - 1)}장 이하면 작은 쪽 값도 ${area(lower(i - 1))} 이상이어서 ${area(high)} 미만이 될 수 없다. 가가 ${m(i + 1)}장 이상이면 큰 쪽 값도 ${area(higher(i + 1))} 이하이어서 ${area(low)} 이상이 될 수 없다. 따라서 가 ${m(i)}장일 때만 가능하다.`,
          "가가 한 장 더 적거나 더 많은 쪽 중 한쪽을 바르게 제외했다.",
          "가능한 장 수마다 범위가 겹치는지 모두 조사해도 된다.",
          "두 범위의 가운데 값이 꼭 일치해야 한다고 했다.",
        ),
      );
    },
    check([n, s, a, b, t, c, d, low, high]) {
      const lowA = s * s * a,
        highA = s * s * (a + b);
      const lowB = t * t * c,
        highB = t * t * (c + d);
      // Determine the admissible change from the all-B packet at each endpoint.
      const first = Math.floor((n * lowB - high) / (lowB - lowA)) + 1;
      const last = Math.ceil((n * highB - low) / (highB - highA)) - 1;
      const i = only(range(Math.max(first, 0), Math.min(last, n)));
      return proof(
        mixAnswer(i, n),
        [lowA, highA, lowB, highB].map(area),
        [
          area(n * lowB - i * (lowB - lowA)),
          area(n * highB - i * (highB - highA)),
          "겹치는",
        ],
        [
          area(n * lowB - (i - 1) * (lowB - lowA)),
          area(n * highB - (i + 1) * (highB - highA)),
          "모두 작아진다",
        ],
      );
    },
  }),
];

function aGridWidth(g: readonly number[]) {
  return upper(g) - whole(g);
}
