/**
 * 3-3 내분점이 주어질 때 한 끝점 (기본 · 단답형 · 그림 ○ 한 끝점과 내분점). 설계 문서 §7.3(원 #4).
 *
 * 판단 하나: 내분점의 공식을 거꾸로 쓴다 — 모르는 끝점의 좌표를 (x, y)로 놓고 x, y 각각 일차방정식을 푼다.
 * 그림에는 아는 끝점 A 와 내분점 P 만 그린다(답인 점 B 는 그리지 않는다). 가로와 세로를 같은 축척으로 그린다(G1).
 *
 * 같은 수: 평행이동 · 배수 · 부호 · 대칭 · 회전을 지우면 비 m:n(아는 끝점 쪽이 앞)과 선분의 방향
 * (|Δx|, |Δy| 를 약분해 작은 것부터)이 남는다. 맞바꿈은 같은 문항이 아니다 — 아는 끝점이 바뀌면 m 과 n 의 자리가
 * 바뀌어 푸는 식이 다르다. 축에 나란한 선분은 한 좌표만 계산해 3-1(수직선)과 같은 문항이므로 뺀다.
 */
import { int, need, res } from "../../check";
import { withGraph } from "../../graph";
import { sgn } from "../../mp";
import { plot } from "../../plot";
import { spec } from "../../spec";
import { pick, roomy } from "./kit";

const KEY = "endpoint-from-division";
type Args = [
  ax: number,
  ay: number,
  m: number,
  k: number,
  px: number,
  py: number,
];
const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : Math.abs(x));
/** 아는 끝점 A 쪽이 앞인 비 */
const RATIOS: readonly (readonly [number, number])[] = [
  [1, 1],
  [1, 2],
  [2, 1],
  [1, 3],
  [3, 1],
  [2, 3],
  [3, 2],
];
const A_RANGE = [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6];
const B_RANGE = [-8, -7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8];
const pt = "\\mathrm";
/** 내분점 P 와 끝점 A 에서 끝점 B */
const endOf = (a: number, m: number, k: number, p: number) =>
  ((m + k) * p - k * a) / m;
const keyOf = (
  ax: number,
  ay: number,
  m: number,
  k: number,
  px: number,
  py: number,
) => {
  const [dx, dy] = [Math.abs(px - ax), Math.abs(py - ay)];
  const g = gcd(dx, dy);
  const [u, v] = [dx / g, dy / g].sort((s, t) => s - t);
  return `end:${m}:${k}:${u}:${v}`;
};
const figureOf = (ax: number, ay: number, px: number, py: number) =>
  plot({
    equal: true,
    x: [ax, px],
    y: [ay, py],
    dots: [
      { at: [ax, ay], name: "A", guide: "xy" },
      { at: [px, py], name: "P", guide: "xy" },
    ],
    lines: [
      [
        [ax, ay],
        [px, py],
      ],
    ],
  });

export const endpointFromDivision = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "내분점이 주어질 때 한 끝점의 좌표",
  ability: "calculation",
  plan: "점 B 의 좌표를 (x, y)로 놓고 내분점의 x좌표, y좌표가 각각 점 P 의 좌표와 같다는 일차방정식을 푼다.",
  why: "내분점의 공식을 거꾸로 쓰는 한 번의 판단이다. 두 좌표에서 같은 꼴의 일차방정식을 푼다.",
  concepts: [2],
  pre: [],
  // 묶음의 첫 유형이라 `drop` 이 없다(3-4 · 3-5 · 3-22 가 이 판단에 하나씩 더한다).
  bundle: "내분점의 공식을 거꾸로",
  figure: { both: "끝점 A 와 내분점 P 의 좌표" },
  // 그림에는 A 와 P 만 있다 — «그림과 같이»는 그 둘만 가리킨다(첫 검토 2-4). 1:1 은 «중점»으로 쓴다(2-5).
  prompt: [
    `그림과 같이 좌표평면 위에 두 점 $${pt}{A}(@, @)$, $${pt}{P}(@, @)$가 있다. 선분 $\\overline{${pt}{AB}}$를 $@:@$로 내분하는 점이 $${pt}{P}$일 때, 점 $${pt}{B}$의 좌표를 구하시오.`,
    `그림과 같이 좌표평면 위에 두 점 $${pt}{A}(@, @)$, $${pt}{P}(@, @)$가 있다. 선분 $\\overline{${pt}{AB}}$의 중점이 $${pt}{P}$일 때, 점 $${pt}{B}$의 좌표를 구하시오.`,
  ],
  args: [],
  more: {
    domain:
      "A 의 좌표는 절댓값이 2 이상 6 이하, B 의 좌표는 -8 ~ 8 의 정수, 비는 1:1 · 1:2 · 2:1 · 1:3 · 3:1 · 2:3 · 3:2",
    when: "내분점 P 의 두 좌표가 절댓값 2 이상의 정수이다(그림에서 점선으로 읽는다 — ±1 이면 이름표가 다른 축의 수처럼 보인다). 선분이 축에 나란하지 않다. B 의 두 좌표가 같으면 x, y 를 바꾸어 적은 답도 맞아 뺀다.",
    branch: "중점(1:1) / 아는 끝점 쪽 비가 작다 / 아는 끝점 쪽 비가 크다",
    load: "모든 좌표의 절댓값 8 이하",
    each: () =>
      pick(
        A_RANGE.flatMap((ax) =>
          A_RANGE.flatMap((ay) =>
            B_RANGE.flatMap((bx) =>
              B_RANGE.flatMap((by) =>
                RATIOS.flatMap(([m, k]): Args[] => {
                  const [px, py] = [
                    (k * ax + m * bx) / (m + k),
                    (k * ay + m * by) / (m + k),
                  ];
                  return Number.isInteger(px) && Number.isInteger(py)
                    ? [[ax, ay, m, k, px, py]]
                    : [];
                }),
              ),
            ),
          ),
        ),
        KEY,
      ),
    test: (ax, ay, m, k, px, py) =>
      ((px === ax || py === ay) && "선분이 축에 나란하다") ||
      (!roomy([ax, ay], [px, py]) && "점이 축에 붙는다") ||
      ((Math.abs(px) > 8 || Math.abs(py) > 8) && "내분점이 멀다") ||
      (endOf(ax, m, k, px) === endOf(ay, m, k, py) && "B 의 두 좌표가 같다") ||
      // 재검토 1(26): 선분 AP 의 두 좌표의 차가 모두 m 이면 «P 에서 n 만큼 더 간다»가 비의 합 없이 정답을 낸다.
      // 중점(1:1)은 «같은 만큼 더 간다»가 곧 바른 풀이라 둔다.
      (m !== k &&
        Math.abs(px - ax) === m &&
        Math.abs(py - ay) === m &&
        "선분 AP 의 두 좌표의 차가 모두 m 이다"),
    twin: keyOf,
    same: (...a) => [keyOf(...a)],
    count: 10,
  },
  make(ax, ay, m, k, px, py) {
    const [bx, by] = [endOf(ax, m, k, px), endOf(ay, m, k, py)];
    const c = m === 1 ? "" : `${m}`;
    const part = (letter: string, a: number) =>
      `\\dfrac{${c}${letter}${sgn(k * a)}}{${m + k}}`;
    const line = (letter: string, a: number, p: number, b: number) =>
      m === 1
        ? `$${part(letter, a)}=${p}$에서 $${letter}=${b}$이다.`
        : `$${part(letter, a)}=${p}$에서 $${c}${letter}=${(m + k) * p - k * a}$이므로 $${letter}=${b}$이다.`;
    return {
      branch:
        m === k
          ? "중점(1:1)"
          : m < k
            ? "아는 끝점 쪽 비가 작다"
            : "아는 끝점 쪽 비가 크다",
      form: m === k ? 1 : 0,
      slots: m === k ? [ax, ay, px, py] : [ax, ay, px, py, m, k],
      answer: `$(${bx}, ${by})$`,
      steps: [
        m === k
          ? `점 $${pt}{B}$의 좌표를 $(x, y)$라 하면 선분 $\\overline{${pt}{AB}}$의 중점의 좌표는 $\\left(${part("x", ax)}, ${part("y", ay)}\\right)$이다.`
          : `점 $${pt}{B}$의 좌표를 $(x, y)$라 하면 선분 $\\overline{${pt}{AB}}$를 $${m}:${k}$로 내분하는 점의 좌표는 $\\left(${part("x", ax)}, ${part("y", ay)}\\right)$이다.`,
        `이 점이 $${pt}{P}(${px}, ${py})$이므로 ${line("x", ax, px, bx)}`,
        `같은 방법으로 ${line("y", ay, py, by)}`,
        `따라서 점 $${pt}{B}$의 좌표는 $(${bx}, ${by})$이다.`,
      ],
      figure: figureOf(ax, ay, px, py),
    };
  },
  check(slots, form, _choices, g) {
    const v = slots.map(int);
    const [AX, AY, PX, PY] = v;
    const [M, K] = form === 1 ? [1, 1] : [v[4], v[5]];
    need(M > 0 && K > 0, "내분이 아닙니다.");
    need(
      g.names.includes("A") && g.names.includes("P") && g.marks.length === 2,
      "그림에 두 점 A, P 가 없습니다.",
    );
    // 다른 길: B = P + (P-A)×n/m (A 에서 P 까지가 m 칸, P 에서 B 까지가 n 칸)
    const [BX, BY] = [PX + ((PX - AX) * K) / M, PY + ((PY - AY) * K) / M];
    need(
      Number.isInteger(BX) && Number.isInteger(BY),
      "끝점이 정수가 아닙니다.",
    );
    return withGraph(res(`$(${BX}, ${BY})$`), {
      equal: true,
      x: [AX, PX],
      y: [AY, PY],
      dots: [
        { at: [AX, AY], name: "A" },
        { at: [PX, PY], name: "P" },
      ],
      lines: [
        [
          [AX, AY],
          [PX, PY],
        ],
      ],
    });
  },
});
