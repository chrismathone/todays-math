import { mark, only, written } from "../foundations/shared";
import { range, response } from "../lessons/shared";
import { angle, line, right, segment, triangle } from "../m2Plane/common";
import { point } from "../m2Medium/geometry";
import { readGivens } from "./readGivens";

const tex = String.raw;
const [A, B, C, D, E] = [..."ABCDE"].map(point);
const [AB, BC, CD, DE, BD, AC, CE, BF, DG, FA, FC, GC, GE] = [
  "AB",
  "BC",
  "CD",
  "DE",
  "BD",
  "AC",
  "CE",
  "BF",
  "DG",
  "FA",
  "FC",
  "GC",
  "GE",
].map(segment);
const [ABF, CBF, CDG, EDG] = ["ABF", "CBF", "CDG", "EDG"].map(triangle);
const [abf, cbf, cdg, edg] = ["ABF", "CBF", "CDG", "EDG"].map(angle);
const track = line("AE");
const cm = (n: number) => tex`${n}\,\mathrm{cm}`;

function prompt(span: number, extra: number) {
  return tex`점 $${A}$, $${B}$, $${C}$, $${D}$, $${E}$는 이 순서로 한 직선 위에 있다. $${BF}\perp${track}$, $${DG}\perp${track}$이다. 두 선분은 기둥이고, 각 기둥에 연결된 두 줄의 길이는 $${FA}=${FC}$, $${GC}=${GE}$이다. 두 기둥의 밑점 사이 거리 $${BD}$는 $${span}$ 센티미터이고, 선분 $${AC}$는 선분 $${CE}$보다 $${extra}$ 센티미터 길다. 직각삼각형의 합동을 이용해 $${BC}$와 $${CD}$의 길이를 각각 구하시오.`;
}

function answerFor(left: number, right: number) {
  return `$${BC}=${cm(left)}$, $${CD}=${cm(right)}$이다.`;
}

function make(left: number, right: number) {
  const span = left + right;
  const extra = 2 * (left - right);
  const answer = answerFor(left, right);
  return {
    parameters: { span, extra },
    branch: "두 기둥의 직각삼각형 합동",
    content: prompt(span, extra),
    ...response(
      answer,
      `두 기둥이 놓인 선분은 점 $${B}$와 점 $${D}$에서 바닥 직선과 수직으로 만난다.`,
      mark(
        tex`$${abf}$와 $${cbf}$가 직각이어서 두 빗변은 $${FA}$와 $${FC}$이다. 두 빗변의 길이가 같고 직각을 끼는 한 변 $${BF}$가 공통이므로 $${ABF}$와 $${CBF}$는 $\mathrm{RHS}$ 합동이다. 대응변의 길이가 같아 $${AB}=${BC}$이다.`,
        "왼쪽 두 직각삼각형의 같은 빗변과 공통 직각변을 구별했다.",
        "기둥 쪽의 꼭짓점부터 같은 순서로 대응시켜 합동을 나타내어도 된다.",
        "두 줄을 직각을 끼는 변이라고 보았다.",
      ),
      mark(
        tex`$${cdg}$와 $${edg}$가 직각이어서 두 빗변은 $${GC}$와 $${GE}$이다. 두 빗변의 길이가 같고 직각을 끼는 한 변 $${DG}$가 공통이므로 $${CDG}$와 $${EDG}$도 $\mathrm{RHS}$ 합동이다. 대응변의 길이가 같아 $${CD}=${DE}$이다.`,
        "오른쪽 두 직각삼각형의 같은 빗변과 공통 직각변을 구별했다.",
        `점 $${D}$가 $${CE}$의 중점임을 두 직각삼각형의 합동으로 보여도 된다.`,
        "왼쪽 기둥의 줄과 오른쪽 기둥의 줄을 대응시켰다.",
      ),
      mark(
        tex`센티미터를 단위로 $${BC}=x$, $${CD}=y$라 놓으면 점의 순서에서 $${BD}=x+y$, $${AC}=2x$, $${CE}=2y$이다. 두 기록을 식으로 쓰면 $x+y=${span}$와 $2x-2y=${extra}$이다. 따라서 $x-y=${extra / 2}$이고, 밑점 사이 거리와 함께 풀면 $x=${left}$, $y=${right}$이다.`,
        "두 합동에서 얻은 선분의 같음을 이용해 길이의 합 또는 차에 대한 식 하나를 바르게 썼다.",
        "두 바깥 구간 길이의 합이 밑점 사이 거리의 두 배임을 구하고, 두 바깥 구간의 합과 차로 각 길이를 구해 반으로 나누어도 된다.",
        "두 바깥 구간 길이의 차를 안쪽 두 구간 길이의 차로 그대로 썼다.",
      ),
      tex`이때 가운데 두 구간을 더하면 $${left}+${right}=${span}$ 센티미터이고, 바깥 구간의 길이를 비교하면 $2\times${left}-2\times${right}=${extra}$ 센티미터이므로 두 기록과 일치한다.`,
    ),
  };
}

const spanEnd = tex`두 기둥에서 만들어지는 직각삼각형의 합동을 이용해 양쪽 끝 구간 $${AB}$와 $${DE}$의 길이를 각각 구하시오.`;
function spanPrompt(total: number, partial: number) {
  return tex`점 $${A}$, $${B}$, $${C}$, $${D}$, $${E}$는 이 순서로 한 직선 위에 있다. $${BF}\perp${track}$, $${DG}\perp${track}$이고 두 기둥에 연결된 줄의 길이는 $${FA}=${FC}$, $${GC}=${GE}$이다. 두 끝 $${A}$, $${E}$ 사이의 거리는 $${total}$ 센티미터이고, $${A}$에서 둘째 기둥의 밑점 $${D}$까지의 거리는 $${partial}$ 센티미터이다. ${spanEnd}`;
}
const spanAnswer = (left: number, right: number) =>
  tex`$${AB}=${cm(left)}$, $${DE}=${cm(right)}$이다.`;

function makeSpan(left: number, right: number) {
  const total = 2 * (left + right);
  const partial = 2 * left + right;
  const source = make(left, right);
  const distance = tex`점 $${D}$가 두 끝점 $${A}$와 $${E}$ 사이에 있으므로 오른쪽 끝 구간은 $${DE}=(${total}-${partial})\,\mathrm{cm}=${cm(right)}$이다. 오른쪽 직각삼각형의 합동으로 $${CD}$도 $${cm(right)}$이다. 따라서 $${AC}$는 $${partial}-${right}=${2 * left}$ 센티미터이고, 왼쪽 합동에 의해 $${B}$는 이 구간의 중점이므로 $${AB}=${cm(left)}$이다.`;
  const answer = spanAnswer(left, right);
  return {
    parameters: { total, partial, endToFoot: true },
    branch: "끝점에서 밑점까지 잰 거리로 한쪽 구간부터 복원",
    content: spanPrompt(total, partial),
    ...response(
      answer,
      source.steps[0],
      source.methods[0],
      source.methods[1],
      mark(
        distance,
        "전체 길이와 부분 길이로 끝 구간 하나를 바르게 구했다.",
        "왼쪽 끝 구간을 $x$, 오른쪽 끝 구간을 $y$로 놓고 두 기록을 연립해도 된다.",
        "두 기둥 사이의 거리와 끝점에서 둘째 기둥까지의 거리를 같다고 보았다.",
      ),
      answer,
    ),
  };
}

function checkSpan(content: string) {
  const [total, partial] = readGivens(content, spanPrompt);
  const [left, right] = only(
    range(1, total - 1).flatMap((l) => {
      const r = total / 2 - l;
      return r > 0 && Number.isInteger(r) && 2 * l + r === partial
        ? [[l, r]]
        : [];
    }),
  );
  return { total, partial, left, right };
}

export const rightCableStations = written({
  id: "reasoning-m2-lower-right-congruence-cable-stations",
  grade: "중2",
  section: right,
  difficulty: "심화하",
  directSelectionOnly: true,
  geometryPoints: "ABCDEFG",
  prerequisites: ["m1-05-02-c9", "m2-03-02-c3"],
  title: "두 기둥의 같은 줄 길이로 가운데 점의 위치 찾기",
  insight:
    "각 기둥의 직각삼각형을 따로 합동으로 대응시켜 두 밑점이 각각 중점임을 알아내고, 바깥 길이의 차를 안쪽 길이의 차로 바꾼다.",
  cases: [
    ...range(0, 7).flatMap((i) => [
      make(9 + 2 * i, 3 + i),
      make(15 + 2 * i, 11 + i),
    ]),
    ...range(0, 7).flatMap((i) => [
      makeSpan(8 + i, 3 + i),
      makeSpan(17 + i, 7 + i),
    ]),
  ],
  inspect(content) {
    if (content.endsWith(spanEnd)) {
      const { total, partial, left, right } = checkSpan(content);
      return {
        answer: spanAnswer(left, right),
        methods: [
          [tex`${AB}=${BC}`, tex`\mathrm{RHS}`],
          [tex`${CD}=${DE}`, tex`\mathrm{RHS}`],
          [
            tex`(${total}-${partial})`,
            tex`${partial}-${right}=${2 * left}`,
            cm(left),
          ],
        ],
      };
    }
    const [span, extra] = readGivens(content, prompt);
    // Place B at coordinate 0 and D at span. For each possible C, reflect
    // it across the two feet; these are the only endpoints at equal cable
    // distances (equal horizontal offsets from a fixed vertical post).
    const left = only(
      range(1, span - 1).filter((c) => {
        const a = -c;
        const e = 2 * span - c;
        return extra > 0 && c - a - (e - c) === extra;
      }),
    );
    const rightLength = span - left;
    return {
      answer: answerFor(left, rightLength),
      methods: [
        [`$${FA}$와 $${FC}$`, `$${BF}$가 공통`, "\\mathrm{RHS}", `${AB}=${BC}`],
        [`$${GC}$와 $${GE}$`, `$${DG}$가 공통`, "\\mathrm{RHS}", `${CD}=${DE}`],
        [`x+y=${span}`, `2x-2y=${extra}`, `$x=${left}$`, `$y=${rightLength}$`],
      ],
    };
  },
});
