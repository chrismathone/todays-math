import { mark, read } from "../m1Medium/shared";
import { fraction } from "../middle/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const prompt =
  /대여 기록을 자전거 이용 시간에 따라 세 계급으로 나누어 집계했다\. 처음에 첫째와 둘째 계급의 상대도수는 각각 \$\\frac\{(\d+)\}\{(\d+)\}\$, \$\\frac\{(\d+)\}\{(\d+)\}\$이다\. 빠졌던 대여 기록을 각 계급에 \$(\d+)\$건씩 추가했다\. 추가 뒤 첫째 계급의 상대도수는 \$\\frac\{(\d+)\}\{(\d+)\}\$이다\.\n\n추가 뒤 둘째 계급의 상대도수에 관해 가 보고서에는 \$\\frac\{(\d+)\}\{(\d+)\}\$, 나 보고서에는 \$\\frac\{(\d+)\}\{(\d+)\}\$ 값이 적혀 있다\. 처음 기록의 총수를 구하고 어느 보고서가 맞는지 식으로 설명하시오\. 모든 상대도수는 정확한 값이다\./u;

const answer = (initial: number, after: string, report: string) =>
  `처음에는 $${initial}$건이었고 추가 뒤 둘째 계급의 상대도수는 $${after}$이므로 ${report} 보고서가 맞다.`;
const equation = (p: string, q: string, added: number) =>
  `$${p}n+${added}=${q}(n+${3 * added})$`;
const check = (b: number, added: number, n: number, after: string) =>
  `$\\frac{${b}+${added}}{${n}+${3 * added}}=${after}$`;

function make(
  n: number,
  a: number,
  b: number,
  added: number,
  firstReport: boolean,
): ReasoningCase {
  const p = fraction(a, n);
  const r = fraction(b, n);
  const q = fraction(a + added, n + 3 * added);
  const after = fraction(b + added, n + 3 * added);
  const wrong = firstReport
    ? fraction(b, n + 3 * added)
    : fraction(b + added, n + added);
  const reports = firstReport ? [after, wrong] : [wrong, after];
  const result = answer(n, after, firstReport ? "가" : "나");
  const setup = `처음 기록을 $n$건이라 하면 첫째 계급의 도수는 $${p}n$이다. 추가한 뒤의 첫째 계급 도수는 $${p}n+${added}$이고, 세 계급에 $${added}$건씩 넣었으므로 전체는 $n+${3 * added}$건이다.`;
  const [pNum, pDen] = p.match(/\d+/gu)!.map(Number);
  const [qNum, qDen] = q.match(/\d+/gu)!.map(Number);
  const left = qNum * pDen - pNum * qDen;
  const right = added * pDen * (qDen - 3 * qNum);
  const derive = `추가 뒤의 첫째 계급 도수는 새 전체에 상대도수 $${q}$을 곱한 값이기도 하므로 ${equation(p, q, added)}이다. 양변에 $${pDen}\\times${qDen}$을 곱한 뒤 이항하여 정리하면 $${Math.abs(left)}n=${Math.abs(right)}$이므로 $n=${n}$이다.`;
  const confirm = `실제로 첫째 계급은 $${a}$건에서 $${a + added}$건이 되었고, 전체 $${n + 3 * added}$건 중 이 계급의 상대도수는 $${q}$이다.`;
  const decide = `둘째 계급은 처음에 $${r}\\times${n}=${b}$건이므로, 기록을 추가한 뒤의 상대도수는 ${check(b, added, n, after)}이다.`;
  return {
    parameters: { n, a, b, added, firstReport },
    branch: `${a * 3 < n ? "첫째 상대도수 증가" : "첫째 상대도수 감소"} · ${firstReport ? "가" : "나"}`,
    content: `대여 기록을 자전거 이용 시간에 따라 세 계급으로 나누어 집계했다. 처음에 첫째와 둘째 계급의 상대도수는 각각 $${p}$, $${r}$이다. 빠졌던 대여 기록을 각 계급에 $${added}$건씩 추가했다. 추가 뒤 첫째 계급의 상대도수는 $${q}$이다.\n\n추가 뒤 둘째 계급의 상대도수에 관해 가 보고서에는 $${reports[0]}$, 나 보고서에는 $${reports[1]}$ 값이 적혀 있다. 처음 기록의 총수를 구하고 어느 보고서가 맞는지 식으로 설명하시오. 모든 상대도수는 정확한 값이다.`,
    answer: result,
    steps: [setup, derive, confirm, decide, result],
    methods: [
      mark(
        setup,
        "추가 뒤 전체 기록이 $3$개 계급에 더한 건수만큼 늘어남을 나타냈다.",
        "새 상대도수의 분자와 분모를 각각 처음 도수와 총수에 더해 나누는 식을 세웠다.",
        "전체에 더해진 기록도 한 계급에 추가된 수와 같다고 했다.",
      ),
      mark(
        derive,
        "첫째 계급의 추가 뒤 상대도수를 이용해 처음 기록 총수에 관한 식을 세웠다.",
        "상대도수가 처음 값에서 바뀐 폭과 전체의 증가량을 이용해 처음 총수를 구했다.",
        "추가 뒤의 상대도수를 처음 기록 총수에 곱해 새 도수로 보았다.",
      ),
      mark(
        decide,
        "처음 둘째 계급의 도수에 추가 건수를 더해 새 도수를 구했다.",
        "각 보고서의 상대도수에 추가 뒤 총수를 곱하여 실제 추가 뒤 도수와 일치하는지 확인했다.",
        "둘째 계급의 처음 도수를 바꾸지 않고 새 총수로만 나누었다.",
      ),
    ],
  };
}

function solvePrinted(content: string, figure?: Record<string, unknown>) {
  const [a, aDen, b, bDen, added, c, cDen, g, gDen, h, hDen] = read(
    content,
    figure,
    prompt,
  ).map(Number);
  const shares = [
    [a, aDen],
    [b, bDen],
    [c, cDen],
    [g, gDen],
    [h, hDen],
  ];
  if (
    added < 1 ||
    added > 99 ||
    shares.some(([x, y]) => !(0 < x && x < y && y <= 999)) ||
    a * cDen === c * aDen
  )
    throw Error("한 가지 총수를 정할 수 있는 상대도수가 필요합니다.");
  const n = (added * aDen * (cDen - 3 * c)) / (c * aDen - a * cDen);
  const first = (n * a) / aDen;
  const second = (n * b) / bDen;
  if (
    ![n, first, second].every(Number.isSafeInteger) ||
    first <= 0 ||
    second <= 0 ||
    n <= first + second
  )
    throw Error("처음 도수가 상대도수와 맞지 않습니다.");
  const newTotal = n + added * 3;
  const newSecond = second + added;
  const yesG = newSecond * gDen === g * newTotal;
  const yesH = newSecond * hDen === h * newTotal;
  if (yesG === yesH) throw Error("정확히 한 보고서가 맞아야 합니다.");
  return {
    n,
    second,
    added,
    p: fraction(a, aDen),
    q: fraction(c, cDen),
    after: fraction(newSecond, newTotal),
    report: yesG ? "가" : "나",
  };
}

export const equalAdditions: ReasoningFamily = {
  id: "reasoning-m1-phase2-equal-additions",
  grade: "중1",
  section: "상대도수",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-08-03-c3", "m1-03-06-c7"],
  title: "같은 도수를 더한 뒤 상대도수 보고서 검증하기",
  insight:
    "한 계급에 더해진 기록 수와 전체에 더해진 기록 수를 구별한다. 첫 계급의 정확한 상대도수 변화로 원래 전체를 복원하고 다른 계급에 대한 보고서를 검증한다.",
  cases: [
    make(20, 4, 7, 4, true),
    make(24, 11, 6, 5, false),
    make(30, 7, 11, 3, false),
    make(32, 14, 7, 4, true),
    make(36, 9, 10, 6, true),
    make(40, 16, 9, 8, false),
    make(42, 6, 19, 7, false),
    make(45, 21, 13, 10, true),
  ],
  solve(content, figure) {
    const { n, after, report } = solvePrinted(content, figure);
    return answer(n, after, report);
  },
  methodEvidence(content, figure) {
    const { n, second, added, p, q, after } = solvePrinted(content, figure);
    return [
      [`$n+${3 * added}$`],
      [equation(p, q, added)],
      [check(second, added, n, after)],
    ];
  },
};
