import type { ReasoningCase } from "../types";
import {
  angle,
  cyclic,
  deg,
  degrees,
  mark,
  point,
  questions,
  roman,
  segment,
} from "./shared";

const [A, B, C, D, I] = [..."ABCDI"].map(point);
const [aid, dab, bcd, adc, abc, bac, acb, abd, dbc, dac, acd] = [
  "AID",
  "DAB",
  "BCD",
  "ADC",
  "ABC",
  "BAC",
  "ACB",
  "ABD",
  "DBC",
  "DAC",
  "ACD",
].map(angle);
const ad = segment("AD"),
  cd = segment("CD");
const prompt = questions(
  ["AID", "AIB", "CID", "CIB"],
  ["gap", "smaller"],
  ["ADC", "ABC"],
  (outer, measure, goal) =>
    `원에 내접하는 사각형 $${roman("ABCD")}$에서 $${ad}=${cd}$이고 ${I}는 삼각형 $${roman("ABC")}$의 내심이다. $${angle(outer)}=${deg("#")}$이고 $${dab}$와 $${bcd}$${measure === "gap" ? "의 크기의 차는" : " 중 작은 각의 크기는"} $${deg("#")}$이다. $${angle(goal)}$의 크기로 가능한 값을 모두 구하고 그 이유를 설명하시오.`,
);

// With CID or CIB the same proof starts on the other side of BD.
// Exchange the actual point names in all geometric evidence, leaving
// variables, arc orientation and the printed givens alone.
function fromC(c: ReasoningCase): ReasoningCase {
  const reflect = (s: string) =>
    s
      .replace(/\\mathrm\{[A-Z]+\}/g, (name) =>
        name.replace(/[AC]/g, (x) => (x === "A" ? "C" : "A")),
      )
      .replaceAll(angle("CBA"), abc)
      .replaceAll(angle("CDA"), adc)
      .replaceAll(angle("DCB"), bcd)
      .replaceAll(angle("BAD"), dab);
  const flip = (m: ReasoningCase["methods"][number]) =>
    mark(
      reflect(m.full),
      reflect(m.partial),
      reflect(m.alternative),
      reflect(m.error),
    );
  return {
    ...c,
    steps: c.steps.map(reflect),
    methods: [
      flip(c.methods[0]),
      flip(c.methods[1]),
      ...c.methods.slice(2).map(flip),
    ],
  };
}

const givens = [
  [66, 22],
  [74, 38],
  [49, 28],
  [56, 30],
  [60, 18],
  [70, 40],
  [53, 32],
  [63, 26],
  [78, 12],
  [65, 52],
  [50, 20],
  [57, 38],
  [59, 44],
  [76, 32],
  [47, 24],
  [71, 20],
] as const;

function make([p, gap]: (typeof givens)[number], i: number): ReasoningCase {
  const { a: outer, b: measure, goal, print } = prompt.at(i);
  const interior = outer.endsWith("B");
  const first = interior ? 180 - p : p;
  const c = 180 - 2 * p;
  const small = (180 - gap) / 2,
    big = 180 - small;
  // The whole angle at C consists of ACB and half the angle at B.
  const candidates = [small, big].map((corner) => {
    const half = corner - c,
      b = 2 * half,
      a = 180 - b - c;
    return { corner, half, b, a, d: 180 - b };
  });
  const kept = candidates.filter((t) => t.a > 0 && t.b > 0);
  const answer = degrees(kept.map((t) => (goal === "ADC" ? t.d : t.b)));
  const second = measure === "gap" ? gap : small;
  if (c <= 0 || c >= 90 || small <= 0)
    throw new Error("내심을 정할 수 없습니다.");
  const entry: ReasoningCase = {
    parameters: { [outer]: first, [measure]: second },
    branch:
      kept.length === 2
        ? "두 내각 모두 성립"
        : candidates[0].b <= 0
          ? "밑각에서 제외"
          : "삼각형의 합에서 제외",
    content: print(first, second),
    answer,
    steps: [
      `내심에서 잰 각을 삼각형의 각과 연결하려면 ${I}와 ${D}의 위치가 필요하다. $${ad}=${cd}$이므로 $${dac}=${acd}$이다. 같은 호를 보는 원주각에서 $${abd}=${acd}$이고 $${dbc}=${dac}$이다.`,
      `따라서 $${segment("BD")}$는 $${abc}$를 이등분한다. ${I}는 이 이등분선 위에서 삼각형 안에 있고 ${D}는 대각선 $${segment("AC")}$ 너머에 있다. 그러므로 ${B}, ${I}, ${D}는 한 직선에 이 순서로 놓인다.`,
      ...(interior
        ? [`따라서 $${aid}=${deg(180)}-${deg(first)}=${deg(p)}$이다.`]
        : []),
      `$${bac}=a^{\\circ}$, $${abc}=b^{\\circ}$라 둔다. $${aid}$는 삼각형 $${roman("ABI")}$의 외각이고 두 내각은 내심의 성질로 각각 $(a/2)^{\\circ}$, $(b/2)^{\\circ}$이다. 따라서 $a+b=2\\times ${p}=${2 * p}$이고 $${acb}=${deg(180)}-${deg(2 * p)}=${deg(c)}$이다.`,
      `내접사각형의 마주 보는 두 각 $${dab}$와 $${bcd}$의 합은 $${deg(180)}$이다. ${measure === "gap" ? `큰 각에서 $${deg(gap)}$를 빼면 작은 각과 같다. 작은 각은 $(180-${gap})^{\\circ}\\div 2=${deg(small)}$이고 큰 각은 $${deg(small)}+${deg(gap)}=${deg(big)}$이다.` : `작은 각이 $${deg(small)}$이므로 큰 각은 $${deg(180)}-${deg(small)}=${deg(big)}$이다.`}`,
      `$${bcd}$는 $${acb}$와 $${acd}$의 합이고 $${acd}=${abd}$이다. 따라서 $${bcd}=(${c}+\\frac b2)^{\\circ}$이다. 어느 쪽이 큰지 정해지지 않았으므로 두 값을 각각 넣는다.`,
      ...candidates.map(({ corner, half, b, a, d }) => {
        const start = `$${bcd}=${deg(corner)}$이면 $\\frac b2=${corner}-${c}=${half}$이다.`;
        if (half <= 0)
          return `${start} 밑각은 $${deg(0)}$보다 커야 하므로 이 경우는 제외된다.`;
        const angles = `$b=2\\times ${half}=${b}$이고 $a=${2 * p}-${b}=${a}$이다.`;
        if (a <= 0)
          return `${start} ${angles} $a>0$에 어긋나 삼각형이 생기지 않는다.`;
        return `${start} ${angles} 모두 양수이므로 대각의 합에서 $${adc}=${deg(180)}-${deg(b)}=${deg(d)}$를 얻는다.`;
      }),
      `거꾸로 남은 값마다 세 내각이 $a^{\\circ}$, $b^{\\circ}$, $${deg(c)}$인 삼각형 $${roman("ABC")}$를 그린다. 세 각은 양수이고 합은 $${deg(2 * p)}+${deg(c)}=${deg(180)}$이므로 그릴 수 있다. 외접원에서 ${A}와 ${C}를 잇는 두 호 중 ${B}를 지나지 않는 호의 중점을 ${D}로 잡는다.`,
      `두 호가 같아서 $${ad}=${cd}$이고 ${I}는 다시 $${segment("BD")}$ 위에 있다. 따라서 $${aid}=${deg(2 * p)}\\div 2=${deg(p)}$이다. ${kept.length === 2 ? "두 경우에 차례로 " : ""}${kept.map(({ half, corner }) => `$${bcd}=${deg(c)}+${deg(half)}=${deg(corner)}$`).join(", ")}이다. 맞은편은 나머지 한 값이므로 ${measure === "gap" ? `차가 $${deg(big)}-${deg(small)}=${deg(gap)}$` : `작은 각이 $${deg(small)}$`}이다.${interior ? ` $${angle("AIB")}=${deg(180)}-${deg(p)}=${deg(first)}$이다.` : ""} 가능한 값은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `같은 호의 원주각을 이용해 ${B}, ${I}, ${D}가 이 순서임을 보인다.`,
        `$${dac}=${acd}$를 밝힌다.`,
        `두 현에 대응하는 연속한 두 호가 같아 ${D}가 호의 중점임을 보인다.`,
        `내심이 항상 대각선 $${segment("AC")}$ 위에 있다고 본다.`,
      ),
      mark(
        `삼각형의 외각으로 $a+b=${2 * p}$와 $${acb}=${deg(c)}$를 얻는다.`,
        `$${aid}$가 두 반각의 합임을 밝힌다.`,
        `$${angle("AIB")}=${deg(180 - p)}$에서 두 반각의 합을 역산한다.`,
        `$${aid}$를 삼각형 $${roman("ABI")}$의 내각으로 사용한다.`,
      ),
      mark(
        `대각의 ${measure === "gap" ? "합과 차로" : "합으로"} $${deg(small)}$, $${deg(big)}$를 구하고 $b$의 범위를 조사한다.`,
        `큰 각이 $${deg(big)}$임을 구한다.`,
        `$${dab}$와 $${bcd}$에서 같은 밑각을 빼고 $a$와 $${c}$의 차를 쓴다.`,
        `이유 없이 $${bcd}$가 큰 각이라고 단정한다.`,
      ),
      mark(
        `남는 각으로 삼각형을 만들고 호의 중점에서 ${measure === "gap" ? "차" : "작은 각"} $${deg(second)}$를 검산한다.`,
        goal === "ADC"
          ? `$${abc}$에서 맞은편 내각 $${adc}$를 구한다.`
          : `한 경우에 $${abc}=${deg(kept[0].b)}$를 얻는다.`,
        `${B}의 이등분선과 외접원의 두 번째 교점을 ${D}로 잡고 두 현을 비교한다.`,
        `$a=0$ 또는 $b=0$도 삼각형의 각으로 허용한다.`,
      ),
    ],
  };
  return outer.startsWith("C") ? fromC(entry) : entry;
}

export const incenterGap = cyclic({
  id: "reasoning-m3-incenter-gap",
  title: "삼각형의 내심과 두 꼭짓점에서 잰 각",
  geometryPoints: "ABCDI",
  difficulty: "심화중",
  insight:
    "내심과 네 번째 꼭짓점의 위치부터 증명하고 두 내각의 대소를 달리할 때 실제 삼각형이 생기는지 확인해야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const {
      a: name,
      b: measure,
      goal,
      values: [u, v],
    } = prompt.read(content, figure);
    const outer = name.endsWith("B") ? 180 - u : u,
      difference = measure === "gap" ? v : 180 - 2 * v;
    if (outer <= 0 || outer >= 90 || difference <= 0 || difference >= 180)
      throw new Error("내각의 범위 오류");
    // Enumerate the two base angles of ADC together. The difference of
    // the two whole angles is also the difference of BAC and ACB.
    const allowed: number[] = [];
    for (let d = 1; d < 180; d++) {
      const base = (180 - d) / 2;
      const a = 2 * (outer - base);
      const c = d - a;
      if (a > 0 && c > 0 && Math.abs(a - c) === difference)
        allowed.push(goal === "ADC" ? d : 180 - d);
    }
    return degrees(allowed);
  },
});
