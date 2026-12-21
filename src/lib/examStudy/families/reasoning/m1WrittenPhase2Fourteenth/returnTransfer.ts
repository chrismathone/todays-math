import { gcd } from "../middle/shared";
import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const tex = String.raw;
const opening = "가 상자와 나 상자에 구슬이 들어 있다.";
const ending =
  "구슬을 쪼개거나 더 넣거나 버리지 않았다. 두 상자에 처음 들어 있던 구슬 수와 나에서 가로 옮긴 구슬 수를 각각 구하고, 어떤 수를 기준으로 두 번째 비율을 적용하는지 설명하시오.";
const prompt = new RegExp(
  tex`^${opening.slice(0, -1)}\. 두 상자의 구슬은 합해서 \$(\d+)\$개이다\. 먼저 가 상자에 있던 구슬의 \$\\frac\{1\}\{(\d+)\}\$을 나 상자로 옮겼다\. 이어서 그때 나 상자에 들어 있는 구슬의 \$\\frac\{1\}\{(\d+)\}\$을 가 상자로 옮겼다\. 두 번 옮긴 뒤 가 상자와 나 상자의 구슬 수의 비는 \$(\d+):(\d+)\$이다\. ${ending.replaceAll(".", tex`\.`)}$`,
);

const amountInB = (total: number, outOf: number) =>
  tex`$${total}-x+\frac{x}{${outOf}}$`;
const equation = (
  total: number,
  outOf: number,
  backOf: number,
  finalA: number,
) =>
  tex`$x-\frac{x}{${outOf}}+\frac{${total}-x+\frac{x}{${outOf}}}{${backOf}}=${finalA}$`;
const conclusion = (initialA: number, initialB: number, returned: number) =>
  `처음에 가 상자에는 $${initialA}$개, 나 상자에는 $${initialB}$개가 들어 있었다. 나에서 가로 $${returned}$개를 옮겼다.`;

function make(
  total: number,
  initialA: number,
  outOf: number,
  backOf: number,
): ReasoningCase {
  const initialB = total - initialA;
  const sent = initialA / outOf;
  const returned = (initialB + sent) / backOf;
  const finalA = initialA - sent + returned;
  const finalB = total - finalA;
  const divisor = gcd(finalA, finalB);
  const a = finalA / divisor;
  const b = finalB / divisor;
  const track = tex`처음에 가 상자에 들어 있던 구슬을 $x$개라 하면 나 상자에는 $${total}-x$개가 들어 있었다. 가에서 나로 $\frac{x}{${outOf}}$개를 옮긴 뒤 나 상자의 구슬 수는 ${amountInB(total, outOf)}이다. 따라서 두 번째에는 이 수의 $\frac{1}{${backOf}}$을 가 상자로 옮긴다.`;
  const ratio = tex`구슬을 옮기기만 했으므로 전체는 여전히 $${total}$개이다. 마지막 비가 $${a}:${b}$이므로, 그중 가 상자에 있는 구슬은 $${total}\times\frac{${a}}{${a + b}}=${finalA}$개이다.`;
  const relate = `가 상자의 처음 구슬 수에서 처음 옮긴 수를 빼고 두 번째에 받은 수를 더하면 $${finalA}$가 되므로 ${equation(total, outOf, backOf, finalA)}이다.`;
  const solve = `양변에 $${outOf * backOf}$를 곱해 정리하면 $${(outOf - 1) * (backOf - 1)}x=${outOf * backOf * finalA - total * outOf}$이고, 따라서 $x=${initialA}$이다.`;
  const check = tex`처음 나 상자에는 $${initialB}$개가 있었다. 가에서 $${sent}$개를 받으면 $${initialB + sent}$개가 되므로 나에서 가로 $${initialB + sent}\div${backOf}=${returned}$개를 보낸다. 마지막에 가와 나에 각각 $${finalA}$개와 $${finalB}$개가 남아 그 비는 $${a}:${b}$이다.`;
  const answer = conclusion(initialA, initialB, returned);
  return {
    parameters: { total, outOf, backOf, a, b },
    branch:
      finalA > initialA
        ? "가 상자 순증가"
        : finalA < initialA
          ? "가 상자 순감소"
          : "가 상자 순변화 없음",
    content: tex`${opening} 두 상자의 구슬은 합해서 $${total}$개이다. 먼저 가 상자에 있던 구슬의 $\frac{1}{${outOf}}$을 나 상자로 옮겼다. 이어서 그때 나 상자에 들어 있는 구슬의 $\frac{1}{${backOf}}$을 가 상자로 옮겼다. 두 번 옮긴 뒤 가 상자와 나 상자의 구슬 수의 비는 $${a}:${b}$이다. ${ending}`,
    answer,
    steps: [track, `${ratio} ${relate}`, solve, check, answer],
    methods: [
      mark(
        track,
        "가에서 처음 옮기는 구슬 수를 미지수의 분수 배로 나타냈다.",
        "나 상자의 처음 구슬 수를 미지수로 놓고, 받은 구슬을 더한 양을 두 번째 이동의 기준으로 사용했다.",
        "나 상자의 처음 구슬 수에 두 번째 비율을 곱했다.",
      ),
      mark(
        `${ratio} ${relate}`,
        "전체가 보존됨을 이용해 마지막 가 상자의 구슬 수를 구했다.",
        "마지막 나 상자의 구슬 수를 구한 뒤, 처음 받은 양과 두 번째에 내보낸 양을 차례로 반영한 방정식을 세웠다.",
        "마지막 가 상자의 비율을 두 몫의 합에 대한 비율로 바꾸지 않았다.",
      ),
      mark(
        `${solve}\n${check}`,
        "일차방정식에서 처음 한 상자의 구슬 수를 바르게 구했다.",
        "옮기는 과정을 거꾸로 따라가 각각의 처음 구슬 수를 복원하고 두 번째 이동량을 확인했다.",
        "두 번째 이동량을 확인할 때 나 상자가 첫 이동에서 받은 구슬을 빠뜨렸다.",
      ),
    ],
  };
}

function fromPage(content: string, figure?: Record<string, unknown>) {
  const [total, outOf, backOf, a, b] = read(content, figure, prompt).map(
    Number,
  );
  const candidates = [];
  for (let initialA = outOf; initialA < total; initialA += outOf) {
    const initialB = total - initialA;
    const sent = initialA / outOf;
    const inB = initialB + sent;
    if (inB % backOf !== 0) continue;
    const returned = inB / backOf;
    const finalA = initialA - sent + returned;
    if (finalA * b === (inB - returned) * a)
      candidates.push({ initialA, initialB, returned, finalA, inB });
  }
  if (candidates.length !== 1)
    throw Error("처음 구슬 수가 하나로 정해지지 않습니다.");
  return { total, outOf, backOf, ...candidates[0] };
}

const returnCountStem =
  /^가 상자와 나 상자의 구슬은 합해서 \$(\d+)\$개이다\. 가가 처음 구슬의 \$\\frac\{1\}\{(\d+)\}\$을 나에 보냈다\. 나는 방금 받은 수의 \$\\frac\{1\}\{(\d+)\}\$만 가에 돌려주었다\. 두 번 옮긴 뒤 가 상자에는 \$(\d+)\$개가 들어 있다\. 처음 두 상자의 구슬 수와 돌려준 구슬 수를 모두 구하고, 두 번째 비율의 기준을 설명하시오\.$/u;
function returnCountCase(
  total: number,
  initialA: number,
  outOf: number,
  backOf: number,
): ReasoningCase {
  const initialB = total - initialA,
    sent = initialA / outOf,
    returned = sent / backOf;
  const finalA = initialA - sent + returned;
  const rule = tex`가의 처음 구슬 수를 $x$라 하면 가에서 나로 보낸 양은 $\frac{x}{${outOf}}$이다. 나에서 가로는 나 상자 전체가 아닌 이 양의 $\frac{1}{${backOf}}$만 돌려주므로 $\frac{x}{${outOf * backOf}}$를 보낸다.`;
  const equation = tex`따라서 가의 마지막 구슬 수는 $x-\frac{x}{${outOf}}+\frac{x}{${outOf * backOf}}=${finalA}$이다. 양변에 $${outOf * backOf}$을 곱해 정리하면 $x=${initialA}$이다.`;
  const back = tex`처음 나 상자에는 $${total}-${initialA}=${initialB}$개가 있다. 가가 보낸 $${sent}$개 중 $\frac{1}{${backOf}}$인 $${sent}\div${backOf}=${returned}$개만 돌아온다.`;
  const answer = conclusion(initialA, initialB, returned);
  return {
    parameters: { total, outOf, backOf, finalA, receivedOnly: true },
    branch: "상자 전체가 아닌 방금 받은 구슬만 돌아오는 비율",
    content: tex`가 상자와 나 상자의 구슬은 합해서 $${total}$개이다. 가가 처음 구슬의 $\frac{1}{${outOf}}$을 나에 보냈다. 나는 방금 받은 수의 $\frac{1}{${backOf}}$만 가에 돌려주었다. 두 번 옮긴 뒤 가 상자에는 $${finalA}$개가 들어 있다. 처음 두 상자의 구슬 수와 돌려준 구슬 수를 모두 구하고, 두 번째 비율의 기준을 설명하시오.`,
    answer,
    steps: [
      rule,
      equation,
      back,
      `가에 최종적으로 $${initialA}-${sent}+${returned}=${finalA}$개가 남으므로 조건을 만족한다.`,
      answer,
    ],
    methods: [
      mark(
        rule,
        "돌려주는 비율의 기준이 받은 구슬 수임을 밝혔다.",
        "나가 받은 구슬을 작은 묶음으로 나누어 그중 돌려주는 묶음을 나타냈다.",
        "나의 처음 수 또는 받은 뒤의 전체에 두 번째 비율을 적용했다.",
      ),
      mark(
        equation,
        "가의 마지막 구슬 수를 처음 구슬 수에서 이동량을 빼고 더한 식으로 나타냈다.",
        "나에 최종적으로 남은 수에서 시작해 가의 처음 구슬 수를 구했다.",
        "가가 받은 구슬 수를 빼었다.",
      ),
      mark(
        back,
        "처음 나의 구슬 수 또는 실제로 돌려준 수를 바르게 구했다.",
        "답에서 보낸 구슬과 돌아온 구슬의 비를 직접 확인했다.",
        "받은 양 전체를 돌려준 구슬로 셌다.",
      ),
    ],
  };
}

function verifyReturnCount(content: string, figure?: Record<string, unknown>) {
  const [total, outOf, backOf, finalA] = read(
    content,
    figure,
    returnCountStem,
  ).map(Number);
  const found = [];
  for (let x = outOf * backOf; x < total; x += outOf * backOf) {
    const sent = x / outOf;
    const returned = sent / backOf;
    if (x - sent + returned === finalA)
      found.push({ initialA: x, initialB: total - x, sent, returned });
  }
  if (found.length !== 1)
    throw Error("처음과 두 이동의 구슬 수를 확인해야 합니다.");
  return { ...found[0], outOf, backOf, finalA };
}

export const returnTransfer: ReasoningFamily = {
  id: "reasoning-m1-lower-return-transfer",
  grade: "중1",
  section: "일차방정식의 활용(비율, 시계, 규칙)",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-03-06-c7"],
  title: "구슬을 받고 일부를 돌려보낸 두 상자의 처음 수",
  insight:
    "두 번째 비율의 기준은 첫 이동으로 달라진다. 전체가 보존되므로 마지막 비에서 한 상자의 수를 정하고, 바뀐 기준을 포함하는 일차방정식으로 처음 수를 복원한다.",
  cases: [
    ...[
      [55, 25, 5, 5],
      [60, 36, 3, 4],
      [66, 36, 4, 3],
      [84, 48, 4, 4],
      [96, 36, 3, 4],
      [79, 42, 6, 2],
      [105, 60, 5, 3],
      [90, 30, 3, 5],
    ].map(([total, initialA, outOf, backOf]) =>
      make(total, initialA, outOf, backOf),
    ),
    returnCountCase(68, 36, 3, 2),
    returnCountCase(75, 48, 4, 3),
    returnCountCase(93, 60, 5, 2),
    returnCountCase(107, 84, 7, 3),
  ],
  solve(content, figure) {
    if (returnCountStem.test(content)) {
      const { initialA, initialB, returned } = verifyReturnCount(
        content,
        figure,
      );
      return conclusion(initialA, initialB, returned);
    }
    const { initialA, initialB, returned } = fromPage(content, figure);
    return conclusion(initialA, initialB, returned);
  },
  methodEvidence(content, figure) {
    if (returnCountStem.test(content)) {
      const { outOf, backOf, finalA, initialA, sent, returned } =
        verifyReturnCount(content, figure);
      return [
        [tex`$\frac{x}{${outOf * backOf}}$`],
        [
          tex`$x-\frac{x}{${outOf}}+\frac{x}{${outOf * backOf}}=${finalA}$`,
          `$x=${initialA}$`,
        ],
        [tex`${sent}\div${backOf}=${returned}`],
      ];
    }
    const { total, outOf, backOf, finalA, initialA, inB, returned } = fromPage(
      content,
      figure,
    );
    return [
      [amountInB(total, outOf)],
      [equation(total, outOf, backOf, finalA)],
      [`$x=${initialA}$`, tex`$${inB}\div${backOf}=${returned}$`],
    ];
  },
};
