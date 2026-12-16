import { pick } from "@/lib/elementary/rng";
import { pickDistinct } from "@/lib/middle/m1Shared";
import { eunNeun, iGa, waGwa } from "@/lib/middle/m2Josa";
import { nativeNumericChoice } from "./shared";

const tex = String.raw;
const section = "무리수와 실수";

const rootGapCases = [3, 4, 5, 6, 7, 9, 10, 12].flatMap((gain) =>
  Array.from({ length: 101 }, (_, index) => index + 42).flatMap((first) =>
    [1, 2].flatMap((smallStep) =>
      [2, 3, 4].flatMap((middleStep) => {
        const second = first + smallStep;
        const third = second + middleStep;
        const fourth = third + smallStep + 2;
        const starts = [first, second, third, fourth] as const;
        return starts.every(
          (n) =>
            !Number.isInteger(Math.sqrt(n)) &&
            !Number.isInteger(Math.sqrt(n + gain)),
        )
          ? [{ gain, starts }]
          : [];
      }),
    ),
  ),
);

const records = ["a,b", "a,x", "y,b", "x,y", "x,x"] as const;

export const M3_REAL_NUMBERS_LOWER_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "rank-equal-square-gain-root-gaps",
    title: "제곱값의 차가 같은 선분의 길이 비교",
    grade: "중3",
    section,
    difficulty: "심화하",
    directSelectionOnly: true,
    basis:
      "두 끝점의 제곱값 차가 같으면 두 좌표의 합이 큰 선분의 길이가 더 짧다. 근호의 어림값을 각각 구하지 않고 네 길이의 순서를 판단한다.",
    make(rng) {
      const { gain, starts } = pick(rng, rootGapCases);
      const [first, second, third, fourth] = starts;
      const printed = pickDistinct(rng, starts, starts.length);
      const answer = first + second;
      return {
        parameters: { gain, starts: printed },
        stem: tex`$x$가 $${printed.join(", ")}$ 중 하나일 때, 수직선에서 $\sqrt{x}$와 $\sqrt{x+${gain}}$에 각각 대응하는 두 점을 선분으로 이었다. 이렇게 만든 네 선분 중 길이가 가장 긴 선분과 두 번째로 긴 선분을 고른다. 두 선분에 각각 쓰인 $x$의 값의 합은?`,
        answer,
        distractors: [
          first + third,
          first + fourth,
          second + third,
          third + fourth,
        ],
        solution: tex`선분의 길이는 $\sqrt{x+${gain}}-\sqrt{x}$이다. 이 길이에 두 끝점의 좌표를 더한 값 $\sqrt{x+${gain}}+\sqrt{x}$를 곱하면 $(x+${gain})-x=${gain}$이 된다. 따라서 네 선분 모두에서 길이와 두 좌표의 합의 곱은 같다.

$x$가 클수록 $\sqrt{x}$와 $\sqrt{x+${gain}}$가 모두 커지므로 두 좌표의 합도 커진다. 양수인 두 수의 곱이 같을 때 한쪽이 크면 다른 쪽은 작으므로, 두 좌표의 합이 커질수록 선분은 짧아진다. 따라서 가장 긴 선분과 두 번째로 긴 선분에 쓰인 $x$는 가장 작은 두 수 $${first}$${waGwa(first)} $${second}$이다. 구하는 합은 $${first}+${second}=${answer}$이다.`,
      };
    },
    solve(stem) {
      const fields =
        /\$x\$가 \$(\d+(?:, \d+){3})\$ 중 하나일 때,.*수직선에서 \$\\sqrt\{x\}\$와 \$\\sqrt\{x\+(\d+)\}\$에 각각 대응하는 두 점/.exec(
          stem,
        );
      if (!fields) return NaN;
      const starts = fields[1].split(", ").map(Number);
      const gain = Number(fields[2]);
      const spans = starts.map((start) => ({
        start,
        length: Math.sqrt(start + gain) - Math.sqrt(start),
      }));
      spans.sort((a, b) => b.length - a.length);
      if (new Set(spans.map(({ length }) => length)).size !== 4) return NaN;
      return spans[0].start + spans[1].start;
    },
  }),
  nativeNumericChoice({
    key: "rational-decimal-from-alternating-digit-streams",
    title: "두 소수의 숫자를 번갈아 쓴 수가 유리수인지 판단하기",
    grade: "중3",
    section,
    difficulty: "심화하",
    directSelectionOnly: true,
    basis:
      "번갈아 적은 소수가 순환하면 홀수 자리와 짝수 자리만 읽어도 각각 순환한다는 점을 이용하여 두 원래 수의 종류로 판단한다.",
    make(rng) {
      const digits = pickDistinct(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9], 5);
      const a = digits.slice(0, 2).join("");
      const b = digits.slice(2).join("");
      const ordered = pickDistinct(rng, records, records.length);
      const answer = ordered.indexOf("a,b") + 1;
      const wrong = [1, 2, 3, 4, 5].filter((number) => number !== answer);
      const repeated = Array.from(
        { length: 6 },
        (_, i) => a[i % 2] + b[i % 3],
      ).join("");
      return {
        parameters: { a, b, records: ordered },
        stem: tex`$0$과 $1$ 사이의 네 실수 $a$, $b$, $x$, $y$가 있다. $a$와 $b$는 소수점 아래 첫째 자리부터 각각 $${a}$${waGwa(Number(a))} $${b}$${iGa(Number(b))} 반복되고, $x$와 $y$는 무리수이다. 기록에 있는 순서쌍마다 첫째 수의 소수점 아래 숫자를 새 소수의 홀수 번째 자리에, 둘째 수의 소수점 아래 숫자를 새 소수의 짝수 번째 자리에 첫째 자리부터 차례대로 옮겨 적는다. 새 소수의 정수 부분은 $0$이다.

${ordered.map((pair, i) => `기록 $${i + 1}$${eunNeun(i + 1)} $(${pair})$`).join(", ")}이다. 새 소수가 유리수가 되는 기록의 번호는?`,
        answer,
        distractors: [wrong[0], wrong[1], wrong[2], wrong[3]],
        solution: tex`새 소수가 유리수라면 소수점 아래 숫자는 어느 자리부터 일정한 길이의 마디를 반복한다. 유한소수도 뒤에 $0$을 계속 붙이면 이렇게 볼 수 있다. 마디 길이를 $p$라 하면 $2p$자리 떨어진 곳은 반복 부분에서 같은 숫자이고 자리 번호의 홀짝도 같다. 따라서 홀수 번째 자리의 숫자만 읽어도 어느 자리부터 $p$자리씩 반복하고, 짝수 번째 자리만 읽어도 마찬가지이다.

홀수 번째 자리와 짝수 번째 자리에서 각각 읽은 소수는 처음에 고른 두 수이다. 그러므로 새 소수가 유리수이려면 처음 두 수 모두 유리수여야 한다. 이 조건을 만족하는 순서쌍은 $(a,b)$뿐이다.

$a$는 두 자리마다, $b$는 세 자리마다 같은 숫자로 돌아오므로 두 수에서 여섯 자리씩 옮겨 적으면 다시 같은 순서로 시작한다. 따라서 이 기록에서 얻는 새 소수는 $${repeated}$가 계속 반복되는 순환소수이다. 답은 기록 $${answer}$이다.`,
      };
    },
    solve(stem) {
      const fields =
        /\$a\$와 \$b\$는 소수점 아래 첫째 자리부터 각각 \$(\d{2})\$[와과] \$(\d{3})\$[이가] 반복되고, \$x\$와 \$y\$는 무리수이다\./.exec(
          stem,
        );
      if (!fields) return NaN;
      const matches = [
        ...stem.matchAll(/기록 \$([1-5])\$[은는] \$\(([abxy]),([abxy])\)\$/g),
      ];
      if (
        matches.length !== 5 ||
        new Set(matches.map((match) => match[1])).size !== 5
      )
        return NaN;
      const rational = matches.filter(
        ([, , odd, even]) => !/[xy]/.test(odd + even),
      );
      return rational.length === 1 ? Number(rational[0][1]) : NaN;
    },
  }),
];
