import type { ReasoningCase } from "../types";
import {
  angle,
  deg,
  gcd,
  mark,
  plane,
  point,
  questions,
  ratio,
  roman,
  segment,
  special,
  triangle,
  possible,
} from "./common";

const O = point("O"),
  [ac, bd, oa, ob] = ["AC", "BD", "OA", "OB"].map(segment);
const [bac, aob, boc] = ["BAC", "AOB", "BOC"].map(angle);
const observations = {
  꼭짓점: `$${bac}=${deg("#")}$이다`,
  중심: `$${aob}=${deg("#")}$이다`,
  비: `$${aob}:${boc}=#:#$이다`,
  차: `$${aob}$와 $${boc}$의 크기의 차는 $${deg("#")}$이다`,
};
const limits = { 직각: 90, 반바퀴: 180, 한바퀴: 360 };
const bounds = {
  직각: "회전각이 예각일 때",
  반바퀴: "$0<x<180$일 때",
  한바퀴: "$0<x<360$이고 만들 수 있는 서로 다른 마름모가 한 개뿐일 때",
};
const prompt = questions(
  ["꼭짓점", "중심", "비", "차"],
  ["직각", "반바퀴", "한바퀴"],
  ["회전각"],
  (given, limit) =>
    `직사각형 $${roman("ABCD")}$의 두 대각선의 교점은 ${O}이고 ${observations[given]}. 이 직사각형을 ${O}를 중심으로 시계 방향으로 $x^{\\circ}$만큼 돌린다. 돌리기 전후의 여덟 꼭짓점이 모두 달라야 한다. 전후의 꼭짓점을 두 개씩 골라 마름모를 만들려고 한다. ${bounds[limit]} 가능한 $x$를 모두 구하고 그 이유를 설명하시오.`,
);

// The turn from OA to OB; reversing the orientation exchanges the
// two crossed choices and leaves the complete set of turns unchanged.
const centers = [122, 90, 46, 64, 135, 132, 45, 112, 154, 74, 140, 135];
const none = "조건에 맞는 값이 없다";
const label = (ns: readonly number[]) => ns.map((v) => `$${v}$`).join(", ");
function make(alpha: number, i: number): ReasoningCase {
  const { a: given, b: limit, print } = prompt.at(i);
  const beta = 180 - alpha,
    d = Math.min(alpha, beta),
    h = 180 - d;
  const g = gcd(alpha, beta),
    p = alpha / g,
    q = beta / g,
    cap = limits[limit];
  const m = given === "꼭짓점" ? beta / 2 : given === "중심" ? alpha : h - d;
  const printed = given === "비" ? [p, q] : [m];
  const derive = {
    꼭짓점: `$${oa}=${ob}$이므로 $${triangle("AOB")}$의 두 밑각은 각각 $${deg(m)}$이다. 따라서 $${aob}=(180-2\\times ${m})^{\\circ}=(180-${2 * m})^{\\circ}=${deg(alpha)}$이고 이웃한 $${boc}=(180-${alpha})^{\\circ}=${deg(beta)}$이다.`,
    중심: `주어진 $${aob}=${deg(m)}$와 $${boc}$의 합이 $180^{\\circ}$이므로 $${boc}=(180-${m})^{\\circ}=${deg(beta)}$이다.`,
    비: `이웃한 두 각의 합은 $180^{\\circ}$이고 비가 $${p}:${q}$이므로 $${p}+${q}=${p + q}$등분한 한 몫은 $180^{\\circ}\\div ${p + q}=${deg(g)}$이다. 따라서 두 각은 $${deg(g)}\\times ${p}=${deg(alpha)}$, $${deg(g)}\\times ${q}=${deg(beta)}$이다.`,
    차: `이웃한 두 각의 합은 $180^{\\circ}$이고 차는 $${deg(m)}$이다. 작은 각은 $(180-${m})^{\\circ}\\div 2=${deg(180 - m)}\\div 2=${deg(d)}$, 큰 각은 $(180-${d})^{\\circ}=${deg(h)}$이다. 어느 쪽에 작은 각이 놓이는지는 중요하지 않다.`,
  };
  const low = 90 - d,
    high = 90 + d;
  const steps: string[] = [];
  const candidates = d === 90 ? [90] : [low, 90, high];
  const retained = candidates.filter((v) => v !== d && v !== h);
  if (d === 90) {
    steps.push(
      `$90-90=0$과 $90+90=180$에서는 두 대각선의 자리가 처음과 같다. $90$에서도 서로의 자리를 바꿀 뿐이다. 반지름까지 같으므로 어느 쪽도 여덟 점이 모두 다를 수 없다.`,
    );
  } else {
    steps.push(
      `반 바퀴 안에서 꼭짓점이 겹치려면 한 대각선이 원래의 다른 대각선 위에 놓여야 한다. 두 대각선은 길이가 같고 중심도 같으므로 그때는 실제로 양 끝점이 겹친다. 이때의 값은 $${d}$와 $180-${d}=${h}$이다.`,
      `후보는 ${label(candidates)}이다. ${d === 45 ? `$${low}=${d}$와 $${high}=${h}$는 꼭짓점이 겹치므로 제외하고 $90$만 남긴다.` : `모두 $${d}$, $${h}$와 달라 꼭짓점이 겹치지 않는다.`}`,
    );
  }
  const final = retained.filter((x) => x < cap && (cap !== 360 || x !== 90));
  if (cap === 90) {
    steps.push(
      `$x<90$이므로 $90$과 그보다 큰 값은 쓸 수 없다. ${final.length ? `$0<${low}<90$인 값만 남는다.` : "직각보다 작으면서 겹치지 않는 후보는 없다."}`,
    );
  } else if (cap === 360) {
    steps.push(
      `$x=90$이면 원래 대각선 두 개가 각각 자신을 돌린 선분과 수직이다. 따라서 마름모가 두 개이므로 제외한다. 서로 다른 대각선끼리 수직인 두 각은 $${low}\\ne ${high}$이므로 겹침이 없는 각에서는 한 쌍만 수직이 된다.`,
    );
    const turns = final.map((v) => v + 180);
    steps.push(
      `$x=180$이면 모든 점이 원래 꼭짓점과 겹친다. 반 바퀴를 더 돌려도 각 대각선은 두 끝만 서로 바꾸므로 같은 조건을 만족한다. 따라서 ${final.length ? `${final.map((v) => `$${v}+180=${v + 180}<360$`).join(", ")}도 모두 포함한다.` : "앞의 반 바퀴와 마찬가지로 조건에 맞는 각은 없다."}`,
    );
    final.push(...turns);
  } else
    steps.push(
      `$x=0$과 $x=180$은 범위 밖이고 두 경우 모두 원래의 네 점과 겹친다.`,
    );
  const answer = final.length ? label(final) : none;
  return {
    parameters: {
      angles: [given, ...printed],
      upper: cap,
      exactlyOne: cap === 360,
    },
    branch:
      d === 90
        ? "두 대각선이 이미 수직"
        : d === 45
          ? "엇바꾸면 꼭짓점이 겹침"
          : cap === 360
            ? "반 바퀴를 더한 경우 포함"
            : cap === 180
              ? "서로 다른 세 방향이 모두 가능"
              : "직각보다 작은 방향만 가능",
    content: print(...printed),
    answer,
    steps: [
      `직사각형의 대각선은 길이가 같고 서로를 이등분한다. 따라서 네 꼭짓점은 중심이 ${O}인 한 원 위에 있다. 회전은 거리를 보존하므로 돌린 점들도 이 원 위에 있다.`,
      `마름모의 두 대각선은 서로를 수직이등분한다. 원의 중심은 두 끝점까지의 거리가 같아 각 수직이등분선 위에 있으므로 두 대각선의 교점은 ${O}이다.`,
      `원에서 ${O}를 사이에 두고 마주 보는 점은 하나뿐이다. 원래 점의 맞은편도 원래 점이고 여덟 점이 다르므로 회전 전후의 대각선을 하나씩 골라야 한다. 거꾸로 두 대각선이 서로를 이등분하면 평행사변형이 되고 수직이면 마름모가 된다.`,
      derive[given],
      `대각선 $${ac}$와 $${bd}$ 중 시계 방향으로 $${deg(d)}$만큼 돌리면 다른 대각선과 포개지는 쪽을 첫째 선분이라 부른다. 선분을 반 바퀴 돌리면 양 끝만 바뀌므로 먼저 반 바퀴 안에서 조사한다.`,
      `원래 자리의 같은 선분과 수직이 되려면 $x=90$이다. 둘째 선분을 돌려 첫째 선분에 수직으로 놓으려면 $x=90-${d}=${low}$이다. 첫째 선분을 돌려 둘째 선분에 수직으로 놓으려면 $x=${d}+90=${high}$이다. 이로써 모든 짝을 조사했다.`,
      ...steps,
      ...(final.length
        ? [
            `남긴 각도마다 서로 수직이 된 두 대각선의 양 끝을 원을 따라 차례로 잇는다. 이 마름모는 두 대각선의 길이도 같아 정사각형이다. 따라서 가능한 값은 ${answer}이다.`,
          ]
        : [
            `마름모가 되려면 반드시 앞의 후보여야 하는데 허용되는 후보가 없으므로 ${answer}.`,
          ]),
    ],

    methods: [
      mark(
        `하나의 원에 놓인 여덟 점과 수직이등분선을 이용해 마름모의 대각선이 ${O}에서 만난다는 것을 보였다.`,
        `직사각형과 회전한 직사각형의 대각선 길이가 모두 같음을 밝혔다.`,
        `마름모를 반 바퀴 돌려도 네 점과 외접원이 그대로이므로 회전의 중심이 ${O}임을 밝혔다.`,
        `모든 마름모의 대각선 길이가 같다고 잘못 가정했다.`,
      ),
      mark(
        `두 대각선의 방향 차이 $${deg(d)}$에서 같은 선분끼리와 다른 선분끼리의 수직 조건을 모두 찾았다.`,
        `같은 대각선을 돌리면 $90^{\\circ}$에서 수직이 됨을 확인했다.`,
        `원래 두 선분에 각각 수선을 미리 긋고 돌린 선분이 그 수선에 처음 놓이는 회전량 $${deg(low)}$, $90^{\\circ}$, $${deg(high)}$를 찾았다.`,
        `서로 다른 대각선을 고를 때 한 방향만 생각하여 $x=${high}$인 경우를 검토하지 않았다.`,
      ),
      mark(
        `$0<x<${cap}$에서 겹침을 빼고 마름모의 성립을 보였다. ${final.length ? `결과는 ${answer}이다.` : `${answer}.`}`,
        `$0<x<${cap}$에서 두 방향 차이 $${deg(d)}$에 따른 겹침을 확인했다.`,
        `한 반지름을 직각씩 돌려 얻은 네 점에 돌리기 전후의 두 점씩이 들어가는지 $0<x<${cap}$에서 전부 검사했다.`,
        `$0<x<${cap}$에서 $x=${d}$일 때 한 대각선의 길이와 방향이 모두 맞아떨어지는 점을 놓쳤다.`,
      ),
    ],
  };
}
export const rotatedRectangle = plane({
  id: "reasoning-m2-plane-rotated-rectangle",
  section: special,
  difficulty: "심화상",
  geometryPoints: "ABCDO",
  title: "직사각형을 돌리기 전후의 여덟 점",
  insight:
    "같은 원 위에 있다는 사실에서 마름모의 중심을 정한 뒤, 선택한 네 점의 짝을 제한해야 한다. 수직이 되는 후보 중 원래 꼭짓점에 겹치는 각도도 있다.",
  cases: centers.map(make),
  solve(content, figure) {
    const {
      a,
      b,
      values: [m, n],
    } = prompt.read(content, figure);
    // Directions of the four radii, measured in exact shares of a
    // degree. Any hit is the difference between two radii plus a right
    // angle, hence is represented on this same finite angular grid.
    const unit = a === "비" ? m + n : a === "차" ? 2 : 1;
    const first =
      a === "비"
        ? 180 * m
        : a === "차"
          ? 180 - m
          : a === "꼭짓점"
            ? 180 - 2 * m
            : m;
    const straight = 180 * unit,
      turn = 2 * straight;
    possible(first > 0 && first < straight);
    const initial = [0, first, straight, straight + first];
    const occupied = new Set(initial);
    const hits: string[] = [];
    for (let delta = 1; delta < limits[b] * unit; delta++) {
      const rotated = initial.map((v) => (v + delta) % turn);
      if (rotated.some((v) => occupied.has(v))) continue;
      const aligned = rotated.filter((v) =>
        occupied.has((v + 90 * unit) % turn),
      ).length;
      if (b === "한바퀴" ? aligned === 2 : aligned > 0)
        hits.push(`$${ratio(delta, unit)}$`);
    }
    return hits.length ? hits.join(", ") : none;
  },
});
