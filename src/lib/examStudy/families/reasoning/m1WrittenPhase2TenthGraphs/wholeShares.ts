import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const tex = String.raw;
const stem =
  /^같은 봉투의 스티커를 여러 모둠에서 나누는 상황을 비교한다\. 매번 모든 학생이 같은 수를 받고, 스티커를 자르지 않으면서 한 사람에게 줄 수 있는 만큼 최대한 많이 준다\. \$(\d+)\$명이 나누면 한 사람에게 \$(\d+)\$장씩, \$(\d+)\$명이 나누면 한 사람에게 \$(\d+)\$장씩 돌아간다\. 가능한 전체 스티커 수를 모두 나타내고, \$(\d+)\$명이 나눌 때 한 사람에게 돌아갈 수 있는 스티커 수를 모두 구하시오\. 판단한 까닭도 설명하시오\.$/;
const between = (min: number, max: number) => tex`$${min}\le N\le ${max}$`;
const conclusion = (min: number, max: number, options: number[]) =>
  `전체는 $${min}$장부터 $${max}$장까지의 모든 자연수이고, 한 사람의 몫은 ${options.map((option) => `$${option}$장`).join(", ")}이다.`;

function make([a, q, b, r, third]: number[]): ReasoningCase {
  const minA = a * q;
  const limitA = minA + a;
  const minB = b * r;
  const limitB = minB + b;
  const min = Math.max(minA, minB);
  const max = Math.min(limitA, limitB) - 1;
  const start = Math.floor(min / third);
  const top = Math.floor(max / third);
  const options = Array.from({ length: top - start + 1 }, (_, i) => start + i);
  const first = tex`$${a}$명이 $${q}$장씩 받으려면 적어도 $${a}\times${q}=${minA}$장이 필요하다. $${a}\times${q + 1}=${limitA}$장이 있으면 한 장씩 더 줄 수 있으므로 $${minA}\le N<${limitA}$이다.`;
  const second = tex`같은 이유로 $${b}$명이 $${r}$장씩 받으려면 $${b}\times${r}=${minB}$장 이상이고 $${b}\times${r + 1}=${limitB}$장 미만이어야 한다. 즉 $${minB}\le N<${limitB}$이다.`;
  const interval = `두 범위를 동시에 만족하는 자연수를 남기면 ${between(min, max)}이다. 이 범위 안의 모든 수는 두 번의 나눔에서 기록된 만큼 나눌 수 있고, 어느 때에도 모든 학생에게 한 장씩 더 줄 수 없다.`;
  const thirdGroups = options
    .map((amount) => {
      const low = Math.max(min, third * amount);
      const high = Math.min(max, third * (amount + 1) - 1);
      const count = low === high ? `$N=${low}$` : between(low, high);
      return `가능한 전체 수 중 ${count}이면 한 사람당 $${amount}$장이다.`;
    })
    .join(" ");
  const byThird = tex`$${third}$명이 $k$장씩 받으려면 $${third}k\le N<${third}(k+1)$이어야 한다. 이 기준으로 전체 수의 범위를 나누면 다음과 같다. ${thirdGroups}`;
  const answer = conclusion(min, max, options);
  return {
    parameters: { a, q, b, r, third },
    branch:
      options.length === 1 ? "세 번째 몫이 한 가지" : "세 번째 몫이 여러 가지",
    content: `같은 봉투의 스티커를 여러 모둠에서 나누는 상황을 비교한다. 매번 모든 학생이 같은 수를 받고, 스티커를 자르지 않으면서 한 사람에게 줄 수 있는 만큼 최대한 많이 준다. $${a}$명이 나누면 한 사람에게 $${q}$장씩, $${b}$명이 나누면 한 사람에게 $${r}$장씩 돌아간다. 가능한 전체 스티커 수를 모두 나타내고, $${third}$명이 나눌 때 한 사람에게 돌아갈 수 있는 스티커 수를 모두 구하시오. 판단한 까닭도 설명하시오.`,
    answer,
    steps: [
      tex`전체 스티커 수를 $N$이라 한다. 스티커를 자를 수 있다면 $x$명에게 똑같이 나눈 한 사람의 몫은 $\frac{N}{x}$장이다. 실제로는 낱장을 자르지 않으므로 한 사람의 몫은 이 값 이하에서 가장 큰 자연수이다.`,
      first,
      second,
      interval,
      byThird,
      answer,
    ],
    methods: [
      mark(
        `${first} ${second}`,
        "두 기록 중 하나에서 같은 몫으로 나눌 수 있는 전체 수의 범위를 바르게 구했다.",
        "각 모둠에서 나눠 준 수에 남은 스티커가 없을 때부터 사람 수보다 한 장 적게 남을 때까지의 전체 수를 구했다.",
        "남는 스티커가 있을 수 있다는 조건을 놓치고 전체를 사람 수와 몫의 곱으로 정했다.",
      ),
      mark(
        interval,
        "두 범위가 겹치는 쪽의 끝값 하나를 바르게 골랐다.",
        "한 범위의 자연수를 모두 써서 다른 나눔 결과가 맞는 수만 남겼다.",
        "두 범위 중 하나에만 해당하는 전체 수까지 포함했다.",
      ),
      mark(
        byThird,
        "가능한 전체 수 하나를 택해 세 번째 모둠의 몫을 바르게 구했다.",
        "가능한 전체 수를 빠짐없이 세 번째 모둠의 사람 수로 나누고 몫만 모았다.",
        "남은 스티커를 더하여 몫을 올리거나 첫 두 기록의 몫 중 하나를 그대로 골랐다.",
      ),
    ],
  };
}

function distribute(
  prompt: string,
  figure: Record<string, unknown> | undefined,
) {
  const [a, q, b, r, third] = read(prompt, figure, stem).map(Number);
  const shares = (total: number, group: number) => {
    let amount = 0;
    while (total >= group) {
      total -= group;
      amount++;
    }
    return amount;
  };
  const possible: number[] = [];
  for (let n = 1; shares(n, a) <= q; n++) {
    if (shares(n, a) === q && shares(n, b) === r) possible.push(n);
  }
  return {
    a,
    q,
    b,
    r,
    possible,
    third,
    options: [...new Set(possible.map((n) => shares(n, third)))],
  };
}

export const wholeShares: ReasoningFamily = {
  id: "reasoning-m1-phase2-inverse-whole-shares",
  grade: "중1",
  section: "반비례 관계 y=a/x의 그래프",
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "나눔 기록의 몫으로 복원한 스티커 수의 범위",
  insight:
    "전체량이 일정하고 스티커를 자를 수 있다면 한 사람의 몫은 인원에 반비례한다. 낱장으로 나눈 두 기록에서 가능한 전체량의 공통 범위를 잡고 새 몫이 바뀌는 경계를 확인한다.",
  cases: [
    [5, 8, 7, 6, 10],
    [5, 8, 7, 6, 11],
    [6, 7, 8, 5, 9],
    [6, 7, 8, 5, 10],
    [7, 8, 9, 6, 10],
    [7, 8, 9, 6, 11],
    [7, 9, 10, 6, 8],
    [7, 9, 10, 6, 9],
    [8, 7, 11, 5, 9],
    [8, 7, 11, 5, 13],
    [9, 8, 11, 7, 12],
    [9, 8, 11, 7, 13],
  ].map(make),
  solve(prompt, figure) {
    const { possible, options } = distribute(prompt, figure);
    return conclusion(possible[0], possible[possible.length - 1], options);
  },
  methodEvidence(prompt, figure) {
    const { a, q, b, r, possible, options } = distribute(prompt, figure);
    return [
      [
        tex`$${a * q}\le N<${a * (q + 1)}$`,
        tex`$${b * r}\le N<${b * (r + 1)}$`,
      ],
      [between(possible[0], possible[possible.length - 1])],
      options.map((amount) => `한 사람당 $${amount}$장이다`),
    ];
  },
};
