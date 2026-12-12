import { eulReul, euroRo, iGa } from "@/lib/middle/m2Josa";
import { fraction, gcd } from "../middle/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { proportionSection, read } from "./shared";

// Test input, individual outputs, input to both machines, observed final
// output. Allowing two machines of the same type adds a solution in each row.
const trials = [
  [6, 2, 4, 3, 6],
  [6, 2, 3, 2, 3],
  [6, 2, 9, 18, 9],
  [6, 9, 4, 4, 9],
  [14, 4, 2, 7, 14],
  [10, 2, 5, 5, 2],
  [6, 8, 4, 9, 8],
  [10, 4, 5, 10, 2],
  [6, 9, 3, 2, 6],
  [12, 3, 4, 4, 3],
  [6, 12, 4, 3, 4],
  [12, 4, 9, 12, 3],
  [10, 12, 6, 5, 10],
  [14, 7, 4, 7, 4],
  [12, 3, 2, 8, 12],
  [15, 5, 9, 15, 3],
] as const;

function make([
  test,
  a,
  b,
  start,
  observed,
]: (typeof trials)[number]): ReasoningCase {
  const shared = fraction(a * b, start);
  const answers: string[] = [];
  const rejects: string[] = [];
  const explanations: string[] = [];
  const checks: string[] = [];
  for (const direct of ["가", "나"]) {
    const inverse = direct === "가" ? "나" : "가";
    const d = direct === "가" ? a : b,
      h = direct === "가" ? b : a;
    const scale = fraction(d, test);
    const fixed = test * h;
    const mid = fraction(start * d, test);
    const divide =
      (start * d) % test === 0
        ? ""
        : `=${fixed}\\times${fraction(test, start * d)}`;
    const result = fraction(fixed * test, start * d);
    explanations.push(
      `${direct} 기계가 정비례하면 출력과 입력의 몫은 $${d}\\div${test}=${scale}$이고, ${inverse} 기계는 반비례하므로 입력과 출력의 곱이 $${test}\\times${h}=${fixed}$이다.`,
      `${direct} 기계부터 쓰면 $${start}\\times${scale}=${mid}$이고 이어서 $${fixed}\\div${mid}${divide}=${result}$이다. 거꾸로 ${inverse} 기계부터 쓰면 $${fixed}\\div${start}=${fraction(fixed, start)}$이고 이어서 $${fraction(fixed, start)}\\times${scale}=${shared}$이다.`,
    );
    const matchDirect = fixed * test === observed * start * d;
    const matchInverse = a * b === observed * start;
    for (const firstDirect of [true, false]) {
      const first = firstDirect ? direct : inverse;
      const second = firstDirect ? inverse : direct;
      const label = `정비례 ${direct}, ${first} 다음 ${second}`;
      if (firstDirect ? matchDirect : matchInverse) {
        answers.push(`${label}, 반대 순서 $${firstDirect ? shared : result}$`);
      } else {
        rejects.push(
          `${direct} 기계가 정비례하고 ${first} 기계부터 쓰면 $${firstDirect ? result : shared}$`,
        );
      }
    }
    if (matchDirect || matchInverse)
      checks.push(
        `${direct} 기계가 정비례하는 경우 처음 시험값도 $${test}\\times${scale}=${d}$, $${fixed}\\div${test}=${h}$${euroRo(h)} 맞는다.`,
      );
  }
  const answer = answers.join(" / ");
  return {
    parameters: { test, a, b, start, observed },
    branch: answers.length === 1 ? "direct-first" : "inverse-first-ambiguous",
    content: `양수를 넣는 두 기계 가, 나 중 하나는 나오는 수가 넣은 수에 정비례하고 다른 하나는 반비례한다. 각 기계에 따로 $${test}$씩 넣었을 때 나온 수는 가에서 $${a}$, 나에서 $${b}$이다. 두 기계를 한 번씩 쓰되 먼저 나온 수를 그대로 다음 기계에 넣었다. 처음 넣은 수는 $${start}$, 마지막에 나온 수는 $${observed}$이다. 정비례하는 기계와 거친 순서를 가능한 대로 모두 찾고, 각 경우 같은 시작값으로 순서를 뒤집었을 때 나오는 수를 구하시오.`,
    answer,
    steps: [
      `각 기계의 기록은 한 쌍뿐이어서 그 기계만 보고는 어느 쪽이 정비례하는지 정할 수 없다. 정비례라면 입력에 일정한 수를 곱하고, 반비례라면 일정한 수를 입력으로 나누므로 두 가정을 따로 계산한다.`,
      ...explanations,
      `나 기계가 반비례하고 이 기계를 먼저 쓰면 $(${test}\\times${b}\\div${start})\\times\\frac{${a}}{${test}}=${a}\\times${b}\\div${start}=${shared}$이다. 곱하고 나누는 $${test}$${iGa(test)} 서로 지워진다. 가 기계가 반비례하고 이를 먼저 써도 $${a}$, $${b}$의 곱셈 순서만 바뀌므로 결과가 같다.`,
      `마지막 수가 $${observed}$이어야 한다. ${rejects.join(", ")}이므로 이 경우들은 제외한다. 남은 ${answers.length === 1 ? "한 경우가" : "두 경우가 모두"} 마지막 기록에 맞는다.`,
      `${checks.join(" ")} 순서를 뒤집어도 두 기계의 규칙은 그대로이므로 같은 가정에서 계산한 반대 순서의 결과를 읽는다. 따라서 답은 ‘${answer}’이다.`,
    ],
    methods: [
      {
        full: `두 기계의 역할을 바꾸어 가며 정비례의 몫과 반비례의 곱을 모두 구했다. 반비례의 곱은 가에서 $${test * a}$, 나에서 $${test * b}$이다.`,
        partial: `가 기계의 출력이 입력에 정비례한다고 할 때 일정한 몫 $${fraction(a, test)}$${eulReul(a / gcd(a, test))} 구했다.`,
        alternative: `처음 넣은 $${test}$에 비해 입력이 몇 배가 되는지 구해 정비례이면 같은 배수, 반비례이면 그 역수를 출력에 곱했다.`,
        error: `가 기계가 반비례하는 경우에도 처음의 몫 $${fraction(a, test)}$만큼 곱했다.`,
      },
      {
        full: `두 역할과 두 순서를 빠짐없이 대조하여 $${observed}$${iGa(observed)} 나오는 경우가 $${answers.length}$가지임을 보였다.`,
        partial: `반비례를 먼저 거치면 결과가 항상 $${shared}$임을 계산했다.`,
        alternative: `마지막 수 $${observed}$에서 두 번째 기계의 입력을 역으로 구해 첫 기계에 $${start}$${eulReul(start)} 넣은 결과와 비교했다.`,
        error: `${rejects[0]}인데도 마지막 수 $${observed}$에 맞는다고 보았다.`,
      },
      {
        full: `가능한 경우마다 기계의 규칙은 그대로 두고 순서만 뒤집어 $${start}$에서부터 나오는 수를 확인했다.`,
        partial: `순서를 뒤집었을 때 첫 기계에 $${start}$${eulReul(start)} 넣어 중간값을 바르게 계산했다.`,
        alternative: `반비례를 먼저 쓰면 $${a}\\times${b}\\div${start}=${shared}$임을 이용하고, 정비례를 먼저 쓸 때는 그 출력에 마지막 수를 곱해 반비례의 곱과 일치하는지 확인했다.`,
        error: `같은 두 기계를 쓰므로 순서를 바꾸어도 항상 $${observed}$${iGa(observed)} 나온다고 단정했다.`,
      },
    ],
  };
}

export const machineOrder: ReasoningFamily = {
  id: "reasoning-m1-machine-order",
  grade: "중1",
  section: proportionSection,
  title: "두 비례 기계의 순서를 뒤집었을 때의 결과",
  difficulty: "심화상",
  insight:
    "기계의 규칙과 순서를 따로 가정해야 한다. 반비례를 먼저 거치면 두 기계의 역할을 바꾸어도 마지막 값이 같아 기록 하나로 순서가 정해지지 않을 수 있다.",
  cases: trials.map(make),
  solve(content, figure) {
    const [test, a, b, start, observed] = read(
      content,
      figure,
      /^양수를 넣는 두 기계 가, 나 중 하나는 나오는 수가 넣은 수에 정비례하고 다른 하나는 반비례한다\. 각 기계에 따로 \$([1-9]\d*)\$씩 넣었을 때 나온 수는 가에서 \$([1-9]\d*)\$, 나에서 \$([1-9]\d*)\$이다\. 두 기계를 한 번씩 쓰되 먼저 나온 수를 그대로 다음 기계에 넣었다\. 처음 넣은 수는 \$([1-9]\d*)\$, 마지막에 나온 수는 \$([1-9]\d*)\$이다\. 정비례하는 기계와 거친 순서를 가능한 대로 모두 찾고, 각 경우 같은 시작값으로 순서를 뒤집었을 때 나오는 수를 구하시오\.$/,
    ).map(Number);
    // Match the intermediate value obtained from each end exactly. Only
    // after an order is admissible do we run its reversal, in fractions.
    type Rational = readonly [number, number];
    const answers: string[] = [];
    for (const label of ["가", "나"]) {
      const other = label === "가" ? "나" : "가";
      const multiplier = label === "가" ? a : b;
      const divider = label === "가" ? b : a;
      const direct = ([x, y]: Rational): Rational => [x * multiplier, y * test];
      const undoDirect = ([x, y]: Rational): Rational => [
        x * test,
        y * multiplier,
      ];
      const inverse = ([x, y]: Rational): Rational => [y * test * divider, x];
      for (const first of [label, other]) {
        const last = first === label ? other : label;
        const enter = first === label ? direct : inverse;
        const exit = last === label ? direct : inverse;
        const undo = last === label ? undoDirect : inverse;
        const [m, n] = enter([start, 1]);
        const [u, v] = undo([observed, 1]);
        if (m * v !== u * n) continue;
        const [x, y] = enter(exit([start, 1]));
        answers.push(
          `정비례 ${label}, ${first} 다음 ${last}, 반대 순서 $${fraction(x, y)}$`,
        );
      }
    }
    if (!answers.length) throw new Error("기록에 맞는 기계 순서가 없습니다.");
    return answers.join(" / ");
  },
};
