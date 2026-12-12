import type { ReasoningCase } from "../types";
import {
  divisors,
  fifth,
  list,
  mark,
  pairs,
  read,
  requireList,
} from "../g5Depth/common";
import { fraction } from "./common";

type Exercise = [top: number, bottom: number, larger: boolean];
const inputs: Exercise[] = [
  [24, 36, true],
  [48, 64, true],
  [72, 90, true],
  [72, 96, true],
  [150, 180, true],
  [72, 108, true],
  [100, 120, false],
  [84, 112, false],
  [64, 96, false],
  [160, 200, false],
  [126, 168, false],
  [90, 135, false],
];

function make([top, bottom, larger]: Exercise): ReasoningCase {
  const common = bottom - top;
  const a = top / common;
  const b = bottom / common;
  const options = divisors(common).filter((x) => x * x <= common);
  const ways = options
    .filter((x) => x > 1 && x * x < common)
    .map((x) => (larger ? [common / x, x] : [x, common / x]))
    .sort(([x], [y]) => x - y);
  const equal = options.find((x) => x * x === common);
  const relation = larger ? "컸다" : "작았다";
  const mid = ways.map(
    ([first]) => `$${fraction(top / first, bottom / first)}$`,
  );
  const answer = ways
    .map(([p, q]) => `$(${p}, ${q}, ${fraction(top / p, bottom / p)})$`)
    .join(", ");
  return {
    parameters: { top, bottom, larger },
    branch: larger ? "larger-first" : "smaller-first",
    content: `처음 분수는 $${fraction(top, bottom)}$이다. 이 분수를 두 번 약분하여 기약분수를 얻었다. 처음 약분할 때 나눈 수가 그다음에 나눈 수보다 ${relation}.\n\n처음 나눈 수, 다음에 나눈 수, 처음 약분한 직후의 분수를 이 순서로 묶어 가능한 경우를 모두 쓰고 그 이유를 설명하시오. 중간 분수는 그때의 분모와 분자 그대로 쓰시오.`,
    answer,
    steps: [
      `약분할 때마다 분모와 분자를 같은 수로 나눈다. 두 번에 걸쳐 나누는 것은 두 번에 나눈 수의 곱으로 한 번에 나누는 것과 같다. 마지막에 기약분수가 되었으므로 한 번에 기약분수로 만드는 수를 먼저 찾는다.`,
      `분모와 분자는 모두 공약수만큼씩 남김없이 묶을 수 있다. 분모를 묶은 것에서 분자를 묶은 만큼 덜어 내도 온전한 묶음만 남으므로 두 수의 차도 그 공약수로 나누어떨어진다. 따라서 공약수는 모두 $${bottom}-${top}=${common}$의 약수이다.`,
      `실제로 $${top}\\div${common}=${a}$, $${bottom}\\div${common}=${b}$이므로 $${common}$이 최대공약수이다. $${b}-${a}=1$이어서 $${a}$과 $${b}$의 공약수는 $1$뿐이므로 $${fraction(a, b)}$는 기약분수이다.`,
      `두 번 나눈 수의 곱도 공약수이므로 $${common}$의 약수이다. 곱이 $${common}$보다 작다면 $${common}$을 그 곱으로 나눈 몫이 $1$보다 크고, 그 몫이 마지막 분모와 분자에 공통으로 남는다. 더 약분할 수 없으려면 두 수의 곱은 꼭 $${common}$이어야 한다.`,
      `$${common}$을 두 자연수의 곱으로 쓰면 ${options.map((x) => `$${x}\\times${common / x}$`).join(", ")}이다. $1$로 나누면 분수가 그대로여서 약분한 것이 아니므로 $1\\times${common}$은 제외한다.${equal ? ` $${equal}\\times${equal}$도 두 수가 같으므로 제외한다.` : ""}`,
      `처음 나눈 수가 더 ${larger ? "커야" : "작아야"} 하므로 (처음 나눈 수, 다음에 나눈 수)의 짝은 ${pairs(ways)}이다.`,
      ...ways.map(([first, next]) => {
        const x = top / first,
          y = bottom / first;
        return `먼저 $${first}$로 나누면 $${top}\\div${first}=${x}$, $${bottom}\\div${first}=${y}$이므로 $${fraction(x, y)}$이다. 여기에서 다시 $${next}$로 나누면 $${x}\\div${next}=${a}$, $${y}\\div${next}=${b}$이므로 기약분수 $${fraction(a, b)}$가 된다.`;
      }),
      `가능한 곱의 짝과 나누는 순서를 모두 살폈으므로 구하는 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `분모와 분자의 차 $${common}$이 두 수의 최대공약수이고 이것이 두 번 나눈 수의 곱이어야 하는 이유를 밝힌다.`,
        `$${common}$으로 나누어 기약분수 $${fraction(a, b)}$를 만들지만 두 번의 약분과 연결하지 않는다.`,
        `분모와 분자의 공약수를 각각의 약수 목록에서 찾고 기약분수가 될 때까지 나눈 두 수를 곱해 $${common}$을 얻는다.`,
        `기약분수를 만들 수 있다는 이유로 $${common}$으로 한 번에 나누는 경우를 포함한다.`,
      ),
      mark(
        `첫 번째에 나눌 수 ${list(ways.map(([n]) => n))}를 빠짐없이 찾고 각각의 중간 분수와 두 번째 약분을 확인한다.`,
        `${mid[0]}를 얻는 순서를 확인하지만 다른 경우를 모두 살폈는지 밝히지 않는다.`,
        `$${fraction(a, b)}$의 분모와 분자에 두 번째로 나눈 수를 곱하여 거꾸로 중간 분수를 만든 다음 처음 분수로 돌아가는지 확인한다.`,
        `나누는 순서를 거꾸로 해 $${ways[0][1]}$로 먼저 나눈 분수도 가능하다고 본다.`,
      ),
    ],
  };
}

export const twoReductions = fifth({
  id: "reasoning-g5-bridge-two-reductions",
  section: "1-4-2 분수를 간단하게 나타내기",
  title: "약분 도중의 기록",
  difficulty: "심화중",
  insight:
    "두 번에 나누어 약분할 때 나누는 수들의 곱과 최대공약수를 연결하고, 크기 조건을 적용해 같은 크기의 분수 중 중간에 실제로 쓰일 수 있는 꼴을 가려낸다.",
  cases: inputs.map(make),
  solve(content, figure) {
    const [n, d, word] = read(
      content,
      /^처음 분수는 \$\\frac\{([1-9]\d{0,2})\}\{([1-9]\d{0,2})\}\$이다\. 이 분수를 두 번 약분하여 기약분수를 얻었다\. 처음 약분할 때 나눈 수가 그다음에 나눈 수보다 (컸다|작았다)\.\n\n처음 나눈 수, 다음에 나눈 수, 처음 약분한 직후의 분수를 이 순서로 묶어 가능한 경우를 모두 쓰고 그 이유를 설명하시오\. 중간 분수는 그때의 분모와 분자 그대로 쓰시오\.$/,
      figure,
    );
    const answers: string[] = [];
    const top = Number(n),
      bottom = Number(d);
    for (let first = 2; first <= top; first++) {
      if (top % first || bottom % first) continue;
      const x = top / first,
        y = bottom / first;
      for (let last = 2; last <= x; last++) {
        if (
          x % last ||
          y % last ||
          (word === "컸다" ? first <= last : first >= last)
        )
          continue;
        let reduced = true;
        for (let k = 2; k <= x / last; k++)
          if ((x / last) % k === 0 && (y / last) % k === 0) reduced = false;
        if (reduced) answers.push(`$(${first}, ${last}, ${fraction(x, y)})$`);
      }
    }
    return requireList(answers).join(", ");
  },
});
