import { mark, only, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { readGivens } from "../m2Phase2Written/readGivens";
import { numbers } from "../m2Systems/common";

function prompt(
  n: number,
  shared: number,
  a: number,
  b: number,
  s: number,
  m: number,
) {
  return `가 강좌나 나 강좌를 듣는 학생은 모두 $${n}$명이고, 그중 두 강좌를 모두 듣는 학생은 $${shared}$명이다. 이 학생들이 같은 시험을 한 번씩 치렀다. 가 강좌 수강생의 평균은 $${a}$점, 나 강좌 수강생의 평균은 $${b}$점, 두 강좌를 모두 듣는 학생의 평균은 $${s}$점이다. 전체 평균은 모든 학생의 점수를 한 번씩만 넣어 구한 값으로 $${m}$점이다. 가 강좌만 듣는 학생과 나 강좌만 듣는 학생의 수를 각각 구하시오.`;
}

const result = (x: number, y: number) =>
  `가 강좌만 듣는 학생은 $${x}$명, 나 강좌만 듣는 학생은 $${y}$명이다.`;

function make(
  x: number,
  y: number,
  shared: number,
  a: number,
  b: number,
  s: number,
) {
  const n = x + y + shared;
  const recovered = s * shared;
  const sumA = a * (x + shared);
  const sumB = b * (y + shared);
  const total = sumA + sumB - recovered;
  const m = total / n;
  const rhs = total + recovered - (a + b) * shared;
  const answer = result(x, y);
  return {
    parameters: { n, shared, a, b, s, m },
    branch:
      x > y ? "가 강좌만 듣는 학생이 더 많음" : "나 강좌만 듣는 학생이 더 많음",
    content: prompt(n, shared, a, b, s, m),
    ...response(
      answer,
      mark(
        `가 강좌만 듣는 학생을 $x$명, 나 강좌만 듣는 학생을 $y$명이라 한다. 학생 전체에서 두 강좌를 모두 듣는 $${shared}$명을 빼면 $x+y=${n - shared}$이다. 가 강좌와 나 강좌의 수강생 수는 각각 $x+${shared}$명과 $y+${shared}$명이다.`,
        "전체 인원에서 두 강좌를 모두 듣는 인원을 한 번 빼었다.",
        "먼저 각 강좌의 전체 수강생 수를 문자로 두고 두 수의 합을 구해도 된다.",
        "전체 인원에서 두 강좌를 모두 듣는 인원을 두 번 빼었다.",
      ),
      "평균에 해당 인원수를 곱하면 그 학생들의 점수 합을 얻는다.",
      mark(
        `두 강좌의 총점을 더하면 두 강좌를 모두 듣는 학생의 총점 $${s}\\times${shared}=${recovered}$점이 두 번 들어간다. 전체 총점은 $${m}\\times${n}=${total}$점이므로 $${a}(x+${shared})+${b}(y+${shared})-${recovered}=${total}$이다. 이 식을 정리하면 $${a}x+${b}y=${rhs}$이다.`,
        "각 강좌의 평균에 그 강좌의 전체 수강생 수를 곱하여 총점을 만들었다.",
        "전체 총점에 중복 학생의 총점을 더하면 두 강좌 총점의 합이 된다고 식을 세워도 된다.",
        "각 강좌의 평균에 한 강좌만 듣는 학생 수를 곱했다.",
      ),
      mark(
        `$x+y=${n - shared}$의 양변에 $${a}$를 곱한 식을 총점에서 얻은 식에서 빼면 $${b - a}y=${(b - a) * y}$이다. 따라서 $y=${y}$이고 $x=${n - shared}-${y}=${x}$이다. 두 인원은 양의 정수이고, 두 강좌의 총점에서 중복 총점을 한 번 빼면 $${sumA}+${sumB}-${recovered}=${total}$점이므로 전체 평균은 $${m}$점이다. ${answer}`,
        "두 식에서 한 미지수를 소거해 각 강좌만 듣는 인원 중 하나를 구했다.",
        "인원 식을 한 미지수에 대해 정리하여 총점 식에 대입해도 된다.",
        "한 강좌만 듣는 학생 수 대신 그 강좌 전체의 인원을 답에 적었다.",
      ),
      `두 인원과 공통 수강생 수를 더하면 $${x}+${y}+${shared}=${n}$명이다.`,
    ),
  };
}

export const overlappingAverages = written({
  id: "reasoning-m2-lower-overlapping-averages",
  grade: "중2",
  section: numbers,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "두 강좌에 겹쳐 들어간 인원과 총점",
  insight:
    "겹치는 학생의 인원과 총점을 따로 추적한다. 두 명부를 합치면 공통 부분이 두 번 들어가는 것을 이용해 인원과 총점의 식을 세운다.",
  prerequisites: ["m2-03-02-c3", "m2-03-02-c6"],
  cases: [
    make(8, 5, 2, 65, 85, 75),
    make(6, 9, 3, 60, 84, 72),
    make(10, 6, 4, 62, 82, 72),
    make(4, 8, 2, 64, 84, 73),
    make(9, 6, 3, 64, 84, 76),
    make(5, 10, 5, 63, 85, 73),
    make(10, 5, 5, 65, 85, 73),
    make(7, 8, 3, 60, 84, 70),
  ],
  inspect(content) {
    const [n, k, a, b, s, m] = readGivens(content, prompt);
    requireCondition(
      n > k + 1 &&
        n < 50 &&
        k > 0 &&
        a < b &&
        [a, b, s, m].every((v) => v > 0 && v <= 100),
    );
    const { x, y } = only(
      range(1, n - 1).flatMap((first) => {
        const second = n - first;
        const firstOnly = first - k;
        const secondOnly = second;
        const scoreFirst = a * first - s * k;
        const scoreSecond = b * (second + k) - s * k;
        return firstOnly > 0 &&
          scoreFirst >= 0 &&
          scoreFirst <= 100 * firstOnly &&
          scoreSecond >= 0 &&
          scoreSecond <= 100 * secondOnly &&
          scoreFirst + scoreSecond + s * k === m * n
          ? [{ x: firstOnly, y: secondOnly }]
          : [];
      }),
    );
    return proof(
      result(x, y),
      [`$x+y=${n - k}$`, `$x+${k}$`, `$y+${k}$`],
      [`$${a}(x+${k})+${b}(y+${k})-${s * k}=${m * n}$`],
      [`$${b - a}y=${(b - a) * y}$`, `$x=${n - k}-${y}=${x}$`],
    );
  },
});
