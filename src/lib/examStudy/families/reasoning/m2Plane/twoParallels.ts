import type { ReasoningCase } from "../types";
import {
  angle,
  gcd,
  isosceles,
  mark,
  pairs,
  plane,
  point,
  possible,
  questions,
  recover,
  roman,
  segment,
  triangle,
  tuples,
  type Balance,
} from "./common";

const [B, C, D, E, P] = [..."BCDEP"].map(point);
const [ab, ac, bc, bd, ce, pd, pe, ad, ae, ap] = [
  "AB",
  "AC",
  "BC",
  "BD",
  "CE",
  "PD",
  "PE",
  "AD",
  "AE",
  "AP",
].map(segment);
const abc = triangle("ABC"),
  inner = roman("ADPE");
const whole = {
  한변: `$${ab}=#$이다`,
  바깥둘레: `$${abc}$의 둘레는 $#$이고 $${bc}=#$이다`,
  안쪽둘레: `사각형 $${inner}$의 둘레는 $#$이다`,
};
const clue = {
  차: `$${pd}$와 $${pe}$의 길이의 차는 $#$이다`,
  비: `$${ad}:${ae}=#:#$이다`,
  합: `$${pd}+${ae}=#$이다`,
  최솟값: `$${ad}$와 $${ae}$ 중 짧은 쪽의 길이는 $#$이다`,
};
const prompt = questions(
  ["한변", "바깥둘레", "안쪽둘레"],
  ["차", "비", "합", "최솟값"],
  ["길이"],
  (total, part) =>
    `$${ab}=${ac}$인 $${abc}$의 변 $${bc}$ 내부에 점 ${P}를 잡는다. ${P}를 지나고 $${ac}$, $${ab}$에 각각 평행한 직선이 변 $${ab}$, $${ac}$와 만나는 점을 차례로 ${D}, ${E}라 한다. ${whole[total]}. ${clue[part]}. 가능한 $(${bd},${ce})$를 모두 구하고 그 이유를 설명하시오.`,
);

// Two parts of the equal side, and (only where observed) the base.
const cuts = [
  [4, 9],
  [12, 5],
  [7, 11],
  [6, 13],
  [8, 15, 18],
  [9, 12, 17],
  [13, 7, 24],
  [5, 16, 28],
  [9, 17],
  [15, 10],
  [8, 19],
  [11, 13],
] as const;

function make([x, y, base]: (typeof cuts)[number], i: number): ReasoningCase {
  const { a: total, b: part, print } = prompt.at(i);
  const length = x + y,
    perimeter = 2 * length + (base ?? 0),
    small = Math.min(x, y),
    large = Math.max(x, y);
  const g = gcd(x, y),
    p = y / g,
    q = x / g;
  const size = base
    ? [perimeter, base]
    : [total === "한변" ? length : perimeter];
  const detail =
    part === "비"
      ? [p, q]
      : [part === "차" ? large - small : part === "합" ? 2 * x : small];
  const [n] = detail;
  const both = part === "차" || part === "최솟값";
  const answers = both
    ? [
        [small, large],
        [large, small],
      ]
    : [[x, y]];
  const answer = tuples(answers);

  const start =
    total === "안쪽둘레"
      ? `사각형 $${inner}$의 둘레는 $y+x+y+x=2(x+y)$이다. 따라서 $2(x+y)=${perimeter}$에서 $x+y=${perimeter}\\div 2=${length}$이다.`
      : `$${ab}=${ad}+${bd}=y+x$이다. ${base ? `밑변의 길이를 빼면 $2${ab}=${perimeter}-${base}=${2 * length}$이므로 $${ab}=${2 * length}\\div 2=${length}$이다.` : `주어진 변의 길이는 $${length}$이다.`} 따라서 $x+y=${length}$이다.`;
  const split = {
    차: `합에서 차를 빼면 짧은 쪽의 두 배가 된다. 짧은 쪽은 $(${length}-${n})\\div 2=${2 * small}\\div 2=${small}$이고 긴 쪽은 $${length}-${small}=${large}$이다. 어느 쪽이 긴지 정해지지 않았으므로 두 순서가 남는다.`,
    비: `주어진 순서는 $y:x=${p}:${q}$이다. 합을 $${p}+${q}=${p + q}$등분한 한 몫은 $${length}\\div ${p + q}=${g}$이다. 따라서 $x=${g}\\times ${q}=${x}$, $y=${g}\\times ${p}=${y}$로 순서까지 정해진다.`,
    합: `$${pd}$와 $${ae}$는 모두 $x$이므로 $2x=${n}$이다. 따라서 $x=${n}\\div 2=${x}$이고 $y=${length}-${x}=${y}$이다.`,
    최솟값: `두 길이 중 짧은 쪽이 $${small}$이면 다른 쪽은 $${length}-${small}=${large}$이다. $${large}>${small}$이고 어느 쪽이 짧은지 주어지지 않았으므로 두 순서가 남는다.`,
  };
  const check = {
    차: `차는 $${large}-${small}=${n}$이다`,
    비: `두 길이의 비는 $${y}:${x}=${p}:${q}$이다`,
    합: `두 길이의 합은 $${x}+${x}=${n}$이다`,
    최솟값: `$${small}<${large}$이므로 짧은 쪽은 $${small}$이다`,
  };
  return {
    parameters: { whole: [total, ...size], measurement: [part, ...detail] },
    branch: both
      ? "두 길이를 맞바꾸어도 성립"
      : part === "비"
        ? "비에서 두 길이의 순서를 결정"
        : "같은 길이를 두 번 더함",
    content: print(...size, ...detail),
    answer,
    steps: [
      `구할 두 선분은 점 ${P}를 지나는 평행선과 각각 작은 삼각형을 이룬다. $${ab}=${ac}$이므로 $${angle("ABC")}=${angle("BCA")}$이다. $${pd}\\parallel ${ac}$이므로 $${angle("BPD")}=${angle("BCA")}=${angle("PBD")}$이다. 두 밑각이 같으므로 $${bd}=${pd}$이다.`,
      `마찬가지로 $${pe}\\parallel ${ab}$이므로 $${angle("CPE")}=${angle("ABC")}=${angle("PCE")}$이다. 따라서 $${ce}=${pe}$이다. $${bd}=x$, $${ce}=y$로 놓는다.`,
      `남은 두 길이를 알아내기 위해 $${ap}$를 긋는다. 평행선의 엇각이므로 $${angle("DAP")}=${angle("EPA")}$, $${angle("DPA")}=${angle("EAP")}$이다. 그 사이의 변 $${ap}$가 공통이므로 $${triangle("ADP")}\\equiv ${triangle("PEA")}$이다. 따라서 $${ad}=${pe}=y$, $${ae}=${pd}=x$이다.`,
      start,
      split[part],
      `${base ? `두 변의 합은 $${length}+${length}=${2 * length}>${base}$이고 둘레는 $${2 * length}+${base}=${perimeter}$이므로 주어진 삼각형을 그릴 수 있다.` : `길이가 $${length}$인 두 변을 직각으로 이어 이등변삼각형을 그릴 수 있다.`} $0<${small}<${large}<${length}$이므로 어느 후보에서나 ${B}에서 길이 $x$만큼 떨어진 점 ${D}가 변 $${ab}$의 내부에 있다.`,
      `그 점에서 $${ac}$에 평행한 직선을 그으면 변 $${bc}$의 내부에서 만나므로 이 점을 ${P}로 잡을 수 있다. 이어 ${P}에서 $${ab}$에 평행한 직선을 그으면 변 $${ac}$ 내부에 ${E}가 생긴다. 앞의 등식에 따라 $${ce}=${length}-x=y$가 된다.`,
      `실제로 $${small}+${large}=${length}$이고 ${total === "안쪽둘레" ? `안쪽 둘레는 $2\\times ${length}=${perimeter}$이다. ` : ""}${check[part]}. 따라서 가능한 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 작은 삼각형의 밑각이 같음을 보이고 $${bd}=${pd}$, $${ce}=${pe}$를 얻었다.`,
        `$${angle("BPD")}$가 큰 삼각형의 밑각과 같음을 설명했다.`,
        `평행선으로 세 꼭지각이 같음을 밝히고 내각의 합으로 두 작은 삼각형의 밑각을 비교했다.`,
        `평행이라는 이유만으로 $${pd}$의 길이를 큰 삼각형의 한 변의 길이 $${length}$로 보았다.`,
      ),
      mark(
        `합동으로 $${ad}=y$, $${ae}=x$를 얻고 $x+y=${length}$을 썼다. ${check[part]}.`,
        `사각형의 마주 보는 변 중 한 쌍의 길이가 같음을 보였다.`,
        `$${segment("DE")}$를 그어 양쪽 삼각형에 한 변과 양 끝 각이 같음을 적용하고 맞은편 길이를 옮겨 합 $${length}$을 구했다.`,
        `${part === "비" ? `주어진 비를 $x:y=${p}:${q}$로 읽어 순서를 바꾸었다.` : `$${ad}$와 같은 길이가 $${pe}$인데도 $${pd}$로 잘못 옮겼다.`}`,
      ),
      mark(
        `${answer}에 대하여 변 안에 점 ${D}를 잡고 평행선을 그어 모든 짝이 실현됨을 설명했다.`,
        `$${small}+${large}=${length}$을 확인했다.`,
        `변 $${ac}$에서 ${C}로부터 길이 $y$만큼 떨어진 ${E}를 먼저 잡고 두 평행선을 거꾸로 그어 ${answer}의 각 짝을 만들었다.`,
        both
          ? `$${large}$ 쪽을 한쪽에만 두어 뒤바뀐 경우를 빠뜨렸다.`
          : `$${bd}=${y}$인 경우도 된다고 보아 조건에 없는 순서를 추가했다.`,
      ),
    ],
  };
}

export const twoParallels = plane({
  id: "reasoning-m2-plane-two-parallels",
  section: isosceles,
  difficulty: "심화중",
  geometryPoints: "ABCDEP",
  title: "한 점을 지나는 두 직선과 양쪽에 남은 길이",
  insight:
    "서로 다른 두 작은 삼각형에서 같은 밑각을 찾아 길이를 옮기고, 가운데 사각형을 가르는 보조선으로 얻은 합동을 이용해 두 길이의 합을 밝혀야 한다.",
  cases: cuts.map(make),
  solve(content, figure) {
    const { a, b, values } = prompt.read(content, figure);
    const [total, base] = values;
    const [n, m] = values.slice(a === "바깥둘레" ? 2 : 1);
    const twice =
      a === "한변" ? 2 * total : a === "바깥둘레" ? total - base : total;
    possible(twice > 0 && (a !== "바깥둘레" || twice > base));
    // Read both equal-side pieces simultaneously. In the ratio statement
    // the first term belongs to CE, not BD.
    const rules: Balance[] =
      b === "차"
        ? [
            [1, -1, n],
            [-1, 1, n],
          ]
        : b === "비"
          ? [[n, -m, 0]]
          : b === "합"
            ? [[2, 0, n]]
            : [
                [1, 0, n],
                [0, 1, n],
              ];
    const rows: [number, number][] = [];
    let unit = 1;
    for (const eq of rules) {
      const hit = recover([2, 2, twice], eq);
      if (!hit || (b === "최솟값" && Math.max(hit.u, hit.v) <= n * hit.unit))
        continue;
      unit = hit.unit;
      rows.push([hit.u, hit.v]);
    }
    return pairs(rows, unit);
  },
});
