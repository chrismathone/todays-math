import { intBetween } from "@/lib/elementary/rng";
import { elementaryChoice, type NumericTask } from "../elementary";
import { readNumbers } from "../shared";

const range = (a: number, b: number) =>
  Array.from({ length: b - a + 1 }, (_, i) => a + i);

function division(
  code: string,
  regroup: boolean,
  difficulty: "심화중" | "심화상",
) {
  return elementaryChoice("초3", code, {
    difficulty,
    title:
      difficulty === "심화중"
        ? "십의 자리와 몫의 끝자리로 나누어지는 수 찾기"
        : "두 몫 범위에서 내려 계산하는 나눗셈 세기",
    basis:
      difficulty === "심화중"
        ? "몫의 끝자리에서 나누어지는 수의 후보를 만들고 십의 자리 나눗셈 조건으로 가른다."
        : "나누어지는 수의 경계와 내려 계산하는 조건을 모두 맞춘 뒤 서로 다른 몫을 빠짐없이 센다.",
    make(rng): NumericTask {
      const b = 2;
      const note = regroup
        ? "십의 자리에서 나누고 남은 십이 있어야 합니다."
        : "십의 자리에서 나누고 남은 십이 없어야 합니다.";
      if (difficulty === "심화중") {
        const digit = regroup ? intBetween(rng, 5, 9) : intBetween(rng, 0, 4);
        const tens = intBetween(rng, 1, 3),
          q = 10 * tens + digit,
          n = b * q;
        const from = 20 * tens,
          to = from + 19;
        return {
          parameters: { from, to, b, digit },
          stem: `두 자리 수를 $2$로 나누었더니 나머지가 없었습니다. 나누어지는 수는 $${from}$ 이상 $${to}$ 이하이고, 몫의 일의 자리 숫자는 $${digit}$입니다. ${note} 나누어지는 수는?`,
          answer: n,
          distractors: [n + 1, n - 1, n + 10, n - 10],
          solution: `나누어지는 수가 $${from}$부터 $${to}$까지이므로 몫의 십의 자리 숫자는 $${tens}$입니다. 일의 자리가 $${digit}$이므로 몫은 $${q}$이고, 곱셈으로 확인하면 나누어지는 수는 $2\\times${q}=${n}$입니다. $${Math.floor(n / 10)}$십을 $2$로 나누었을 때 ${regroup ? "1십이 남으므로" : "남는 십이 없으므로"} 자리 조건도 맞습니다.`,
        };
      }
      const start = intBetween(rng, 5, 21),
        finish = start + intBetween(rng, 15, 23);
      const q = range(start, finish).filter((q) => q % 10 >= 5 === regroup);
      const answer = q.length;
      return {
        parameters: { start, finish, regroup },
        stem: `$${2 * start}$ 초과 $${2 * finish}$ 미만의 두 자리 수를 $2$로 나눕니다. 나머지가 없어야 하고, ${note} 조건을 만족하는 나누어지는 수는 몇 개입니까?`,
        answer: q.filter((x) => start < x && x < finish).length,
        distractors: [
          q.filter((x) => start < x && x < finish).length - 1,
          q.filter((x) => start < x && x < finish).length + 1,
          q.filter((x) => start < x && x < finish).length + 2,
          finish - start - 1,
        ],
        solution: `나머지가 없으므로 나누어지는 수는 $2\\times$(몫)입니다. 양 끝 수를 포함하지 않아 몫의 후보는 $${start + 1}$부터 $${finish - 1}$까지입니다. 몫의 일의 자리 숫자가 $5$ 이상이면 그 숫자의 두 배가 $10$ 이상이라 나누어지는 수의 십의 자리 숫자가 홀수가 됩니다. 따라서 ${regroup ? "일의 자리가 5 이상" : "일의 자리가 5 미만"}인 몫만 남겨 $${q.filter((x) => start < x && x < finish).join(", ")}$를 얻습니다. 조건에 맞는 수는 모두 $${q.filter((x) => start < x && x < finish).length}$개입니다.`,
      };
    },
    solve(stem) {
      const expectedRegroup = stem.includes("남은 십이 있어야");
      if (difficulty === "심화중") {
        const [a, b, digit] = readNumbers(
          stem,
          /수는 \$(\d+)\$ 이상 \$(\d+)\$ 이하이고, 몫의 일의 자리 숫자는 \$(\d+)\$/,
        );
        const matches = range(a, b).filter(
          (n) =>
            n % 2 === 0 &&
            (n / 2) % 10 === digit &&
            (Math.floor(n / 10) % 2 === 1) === expectedRegroup,
        );
        return matches.length === 1 ? matches[0] : NaN;
      }
      const [a, b] = readNumbers(stem, /\$(\d+)\$ 초과 \$(\d+)\$ 미만/);
      return range(a + 1, b - 1).filter(
        (n) =>
          n % 2 === 0 && (Math.floor(n / 10) % 2 === 1) === expectedRegroup,
      ).length;
    },
  });
}

export const E3_DIVISION_MCQ = [
  division("2-2-1", false, "심화중"),
  division("2-2-1", false, "심화상"),
  division("2-2-2", true, "심화중"),
  division("2-2-2", true, "심화상"),
];
