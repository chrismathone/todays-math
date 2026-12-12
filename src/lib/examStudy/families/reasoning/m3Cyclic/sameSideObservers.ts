import type { ReasoningCase } from "../types";
import {
  angle,
  arc,
  cyclic,
  deg,
  degrees,
  line,
  mark,
  point,
  questions,
  roman,
  segment,
} from "./shared";

const [A, B, C, D, E] = [..."ABCDE"].map(point);
const [bac, abc, acb, adb, aeb, bae, bad, abd] = [
  "BAC",
  "ABC",
  "ACB",
  "ADB",
  "AEB",
  "BAE",
  "BAD",
  "ABD",
].map(angle);
const [ab, ce, cd, de] = ["AB", "CE", "CD", "DE"].map(segment);
const measurements = {
  base: ["BAC", "ABC"],
  left: ["XAC", "ABC"],
  right: ["BAC", "YBC"],
  external: ["XAC", "YBC"],
  throughA: ["BAC", "ACB"],
  outerA: ["XAC", "ACB"],
  throughB: ["ABC", "ACB"],
  outerB: ["YBC", "ACB"],
} as const;
const prompt = questions(
  [
    "base",
    "left",
    "right",
    "external",
    "throughA",
    "outerA",
    "throughB",
    "outerB",
  ],
  ["CE"],
  ["ABD", "BAD"],
  (pair, _, goal) => {
    const [l, r] = measurements[pair];
    const onA = l === "XAC",
      onB = l === "YBC" || r === "YBC";
    const more =
      onA && onB
        ? ` 직선 위의 순서는 ${point("X")}, ${A}, ${B}, ${point("Y")}이다.`
        : onA
          ? ` $${ab}$를 ${A} 쪽으로 연장한 곳에 ${point("X")}가 있다.`
          : onB
            ? ` $${ab}$를 ${B} 쪽으로 연장한 곳에 ${point("Y")}가 있다.`
            : "";
    return `직선 $${line("AB")}$의 같은 쪽에 서로 다른 세 점 ${C}, ${D}, ${E}가 있다.${more} $${acb}=${adb}=${aeb}$이고 $${ce}=${ab}$, $${cd}=${de}$이다. $${angle(l)}=${deg("#")}$, $${angle(r)}=${deg("#")}$일 때 $${angle(goal)}$의 크기로 가능한 값을 모두 구하고 그 이유를 설명하시오.`;
  },
);

const angles = [
  [40, 100],
  [18, 122],
  [52, 84],
  [32, 132],
  [92, 30],
  [112, 34],
  [100, 60],
  [121, 45],
  [64, 58],
  [26, 116],
  [58, 92],
  [54, 112],
  [12, 116],
  [128, 26],
  [39, 107],
  [130, 38],
] as const;

function make([a, b]: (typeof angles)[number], i: number): ReasoningCase {
  const { a: pair, goal, print } = prompt.at(i);
  const [l, r] = measurements[pair];
  const span = a + b,
    t = 180 - span;
  const observed = { BAC: a, ABC: b, XAC: 180 - a, YBC: 180 - b, ACB: t };
  const converted = [
    l === "XAC" ? `$${bac}=${deg(180)}-${deg(180 - a)}=${deg(a)}$` : "",
    l === "YBC" || r === "YBC"
      ? `$${abc}=${deg(180)}-${deg(180 - b)}=${deg(b)}$`
      : "",
  ].filter(Boolean);
  const fromB = l === "ABC" || l === "YBC";
  const third =
    r === "ACB"
      ? `$${fromB ? bac : abc}=(180-${fromB ? b : a}-${t})^{\\circ}=${deg(fromB ? a : b)}$이다.`
      : `$${acb}=(180-${a}-${b})^{\\circ}=${deg(t)}$이다.`;
  const inside = (n: number) => 0 < n && n < span;
  const es = [a - t, a + t].filter(inside);
  if (!(0 < t && t < 90) || !es.length)
    throw new Error("주어진 쪽에 점을 놓을 수 없습니다.");
  const valid: number[] = [];
  const explain = es.map((e) => {
    const middle = (a + e) / 2;
    const other = middle >= 90 ? middle - 90 : middle + 90;
    valid.push(middle);
    if (inside(other)) valid.push(other);
    const check = inside(other)
      ? `둘 다 $0$과 $${span}$ 사이이다.`
      : other === 0
        ? `$v=0$은 ${B}와 겹친다.`
        : other === span
          ? `$v=${span}$은 ${A}와 겹친다.`
          : `$${other}>${span}$이므로 둘째 점은 반대쪽에 있다.`;
    return `$u=${e}$이면 $v=(${a}+${e})\\div 2=${middle}$ 또는 $v=${middle}${middle >= 90 ? "-" : "+"}90=${other}$이다. ${check}`;
  });
  const answer = degrees(goal === "ABD" ? valid.map((v) => span - v) : valid);
  const omitted = a - t <= 0 ? a - t : a + t;
  const reason =
    omitted === 0
      ? `${B}와 겹친다`
      : omitted === span
        ? `${A}와 겹친다`
        : `범위 밖이다`;
  return {
    parameters: { [l]: observed[l], [r]: observed[r] },
    branch: ["", "중점 한 곳", "중점 두 곳", "중점 세 곳", "중점 네 곳"][
      valid.length
    ],
    content: print(observed[l], observed[r]),
    answer,
    steps: [
      `세 점은 직선 $${line("AB")}$의 같은 쪽에 있고 $${ab}$를 보는 각이 같다. 원주각의 성질의 역으로 ${D}도 ${E}도 삼각형 $${roman("ABC")}$의 외접원 위에 있다. 따라서 다섯 점을 한 원에서 비교할 수 있다.`,
      ...(converted.length
        ? [`일직선에서 이웃한 두 각은 보각이므로 ${converted.join(", ")}이다.`]
        : []),
      `삼각형의 내각의 합에서 ${third} ${C}를 지나지 않는 호의 중심각은 $${deg(t)}\\times 2=${deg(2 * t)}$이고 호 $${arc("BCA")}$의 중심각은 $${deg(360)}-${deg(2 * t)}=${deg(2 * span)}$이다.`,
      `호 $${arc("BCA")}$를 따라 ${B}에서부터 잰 중심각의 절반으로 각 점을 구별한다. $${bae}=u^{\\circ}$, $${bad}=v^{\\circ}$로 놓으면 ${C}, ${E}, ${D}까지의 절반은 차례로 $${deg(a)}$, $u^{\\circ}$, $v^{\\circ}$이다. 양 끝은 제외하므로 $0<u,v<${span}$이다.`,
      `$${ce}=${ab}$이므로 ${C}와 ${E} 사이의 호는 중심각이 $${deg(2 * t)}$ 또는 $${deg(2 * span)}$이다. 두 점은 모두 호 $${arc("BCA")}$의 안쪽이므로 그 안에서 잰 각은 전체보다 작다. 따라서 $|u-${a}|=${2 * t}\\div 2=${t}$이다.`,
      `$u=${a}-${t}=${a - t}$ 또는 $u=${a}+${t}=${a + t}$이다. ${es.length === 2 ? `$0<${a - t}<${a + t}<${span}$이므로 두 값 모두 가능하다.` : `$u=${omitted}$이면 ${reason}. $0<${es[0]}<${span}$이므로 $u=${es[0]}$만 남는다.`}`,
      `$${cd}=${de}$이므로 ${D}는 $${ce}$의 수직이등분선 위에 있다. 이 직선은 원의 중심을 지나며 두 호의 중점을 모두 지난다. 한 중점은 두 값의 평균에 있고, 반 바퀴 떨어진 다른 중점은 절반으로 잰 값이 $180\\div 2=90$만큼 다르다.`,
      ...explain,
      `거꾸로 삼각형 $${roman("ABC")}$의 외접원에서 ${B}부터 중심각 $2u^{\\circ}$만큼 가서 ${E}를 잡고, 남은 중점마다 ${D}를 잡는다. 중심각의 차는 $${deg(t)}\\times 2=${deg(2 * t)}$이므로 $${ce}=${ab}$이고 두 중점은 각각 양 끝에서 같은 거리에 있다.`,
      `모두 양 끝을 제외한 호 $${arc("BCA")}$ 위에 있어 주어진 쪽에서 같은 호를 본다. 중점은 ${C}, ${E}와 다르므로 겹치는 점도 없다.`,
      ...(goal === "ABD"
        ? [
            `삼각형 $${roman("ABD")}$에서 $${abd}=(180-${t}-v)^{\\circ}=(${span}-v)^{\\circ}$이다. 차례로 ${valid.map((v) => `$${deg(span)}-${deg(v)}=${deg(span - v)}$`).join(", ")}이다.`,
          ]
        : [
            `호의 정의에 따라 $${bad}=v^{\\circ}$이므로 남은 각을 그대로 쓴다.`,
          ]),
      `따라서 가능한 값은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `같은 쪽 조건을 두 번 적용해 다섯 점을 중심각 $${deg(2 * span)}$인 호와 연결한다.`,
        `${A}, ${B}, ${C}, ${D}가 한 원 위에 있음을 보인다.`,
        `두 원이 세 점 ${A}, ${B}, ${C}를 공유하므로 같은 원임을 보인다.`,
        `같은 각의 꼭짓점이 어느 쪽인지 확인하지 않는다.`,
      ),
      mark(
        `현의 길이로 $|u-${a}|=${t}$를 얻고 $0<u<${span}$에서 후보를 정한다.`,
        `작은 호의 중심각 $${deg(2 * t)}$를 찾는다.`,
        `${C}에서 두 방향으로 현의 길이 $${ab}$를 옮기고 ${A}, ${B}를 지나는지 본다.`,
        `두 점 사이에서 큰 호 전체인 $${deg(2 * span)}$도 가능하다고 본다.`,
      ),
      mark(
        `두 호의 중점이 모두 후보인 이유를 설명하고 ${degrees(valid)}를 남긴다.`,
        `현 $${ce}$의 수직이등분선을 찾는다.`,
        `두 중점이 지름의 양 끝이라는 사실로 나머지 위치를 구한다.`,
        `반드시 ${C}와 ${E} 사이의 작은 호에만 ${D}가 있다고 본다.`,
      ),
      mark(
        `허용된 위치를 구성하고 $${angle(goal)}$의 값 ${answer}를 확인한다.`,
        `한 배치에서 $${angle(goal)}=${deg(goal === "ABD" ? span - valid[0] : valid[0])}$를 구한다.`,
        `${goal === "ABD" ? A : B}에서 호를 따라 ${D}까지 잰 중심각을 이등분한다.`,
        `$${angle(goal)}$ 대신 $${goal === "ABD" ? bad : abd}$의 값을 쓴다.`,
      ),
    ],
  };
}

export const sameSideObservers = cyclic({
  id: "reasoning-m3-same-side-observers",
  title: "같은 쪽에 놓인 세 점과 선분의 길이",
  geometryPoints: "ABCDEXY",
  difficulty: "심화상",
  insight:
    "세 점을 같은 원에 놓을 수 있는 이유를 보이고, 같은 거리에 놓일 수 있는 점을 양쪽에서 모두 찾은 뒤 주어진 쪽만 가려야 한다.",
  cases: angles.map(make),
  solve(content, figure) {
    const {
      a,
      goal,
      values: [p, q],
    } = prompt.read(content, figure);
    const [l, r] = measurements[a];
    const atA = l === "BAC" ? p : l === "XAC" ? 180 - p : undefined;
    const atB =
      l === "ABC"
        ? p
        : l === "YBC"
          ? 180 - p
          : r === "ABC"
            ? q
            : r === "YBC"
              ? 180 - q
              : undefined;
    const first = atA ?? 180 - q - atB!;
    const second = atB ?? 180 - q - first;
    if (first <= 0 || second <= 0)
      throw new Error("각의 위치를 확인해야 합니다.");
    const end = 2 * (first + second);
    if (end >= 360) throw new Error("삼각형이 생기지 않습니다.");
    // Search by full central angles, matching chords by the shorter arc.
    // C, A and thus E are at even degrees; both possible half-way points
    // have integral central angles. Do not assume which of C,D,E comes first.
    const chord = (x: number, y: number) => {
      const gap = Math.abs(x - y);
      return Math.min(gap, 360 - gap);
    };
    const c = 2 * first,
      solutions: number[] = [];
    for (let e = 2; e < end; e += 2) {
      if (chord(c, e) !== chord(0, end)) continue;
      for (let d = 1; d < end; d++) {
        if (d === c || d === e || chord(c, d) !== chord(e, d)) continue;
        solutions.push(goal === "ABD" ? (end - d) / 2 : d / 2);
      }
    }
    return degrees(solutions);
  },
});
