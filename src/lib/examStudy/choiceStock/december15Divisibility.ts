import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

function gcd(a: number, b: number): number {
  while (b !== 0) [a, b] = [b, a % b];
  return a;
}

export const DECEMBER_15_DIVISIBILITY_CONSTRUCTIONS = [
  construction({
    key: "maximize-common-group-size-by-transferring-stock",
    title: "한 상자에서 다른 상자로 옮겨 가장 큰 공통 묶음 만들기",
    grade: "중1",
    section: "공약수와 최대공약수",
    difficulty: "심화상",
    basis:
      "옮겨도 전체 개수가 같다는 사실을 써서 제한된 이동 범위에서 가장 큰 공약수를 찾는다.",
    stem: "두 상자에 구슬이 각각 $48$개, $72$개 있다. 두 번째 상자에서 첫 번째 상자로 구슬을 $1$개 이상 $11$개 이하로 옮긴 뒤, 상자별로 구슬을 모두 같은 개수씩 남김없이 묶는다. 두 상자에 같은 묶음 크기를 쓸 때, 묶음 하나에 넣을 수 있는 구슬의 최대 개수는?",
    answer: 10,
    distractors: [6, 8, 12, 24],
    solution:
      "두 상자의 전체 구슬 수는 항상 $120$개이므로 묶음의 크기는 $120$의 약수이다. 묶음에 $10$개보다 많이 넣으려면 첫 번째 상자의 구슬 수 $49$부터 $59$까지 중에 $12,15,20,24,30,40,60,120$의 배수가 있어야 하는데 없다. 구슬을 $2$개 옮기면 두 상자에 $50,70$개가 있어 $10$개씩 묶을 수 있다.",
    solve(stem) {
      const [first, second, low, high] = readNumbers(
        stem,
        /각각 \$(\d+)\$개, \$(\d+)\$개.*\$(\d+)\$개 이상 \$(\d+)\$개 이하/,
      );
      return Math.max(
        ...Array.from({ length: high - low + 1 }, (_, i) =>
          gcd(first + low + i, second - low - i),
        ),
      );
    },
  }),
  construction({
    key: "compare-common-group-sizes-after-removing-one-row",
    title: "제외한 묶음에 따라 달라지는 세 수의 최대공약수 비교하기",
    grade: "중1",
    section: "공약수와 최대공약수",
    difficulty: "심화상",
    basis:
      "어느 수를 제외했는지에 따라 남은 세 수의 공통 소인수가 어떻게 변하는지 확인하고 서로 다른 결과를 비교한다.",
    stem: "봉지 네 개에 각각 $84$, $105$, $126$, $140$개의 씨앗이 들어 있다. 봉지 하나를 제외하고, 남은 각 봉지의 씨앗을 모두 남김없이 같은 개수씩 가장 큰 묶음으로 나눈다. 제외할 봉지에 따라 가능한 묶음 크기 중 가장 큰 것과 그다음으로 큰 것의 합은? (같은 크기는 한 번만 센다.)",
    answer: 35,
    distractors: [7, 14, 21, 28],
    solution:
      "네 수는 모두 $7$의 배수이다. $7$로 먼저 나눈 수는 $12,15,18,20$이다. $20$을 빼면 나머지 셋의 최대공약수는 $3$, $15$를 빼면 $2$이다. $12$나 $18$을 빼면 남은 셋의 최대공약수는 각각 $1$이다. 원래 묶음 크기는 $21,14,7$이므로 가장 큰 두 값의 합은 $21+14=35$이다.",
    solve(stem) {
      const numbers = readNumbers(
        stem,
        /각각 \$(\d+)\$, \$(\d+)\$, \$(\d+)\$, \$(\d+)\$개의/,
      );
      const groups = numbers.map((_, skip) =>
        numbers.filter((_, i) => i !== skip).reduce(gcd),
      );
      const [first, second] = [...new Set(groups)].sort((a, b) => b - a);
      return first + second;
    },
  }),
  construction({
    key: "square-tiling-around-an-offset-rectangle",
    title: "가운데 장애물의 위치까지 맞추는 가장 큰 정사각형 타일",
    grade: "중1",
    section: "공약수와 최대공약수",
    difficulty: "심화상",
    basis:
      "바깥 치수와 안쪽 치수뿐 아니라 장애물까지의 거리도 격자의 배수여야 하는 이유를 적용한다.",
    stem: "가로 $240$ cm, 세로 $168$ cm인 직사각형 바닥에 가로 $90$ cm, 세로 $48$ cm인 직사각형 기둥이 있다. 기둥의 왼쪽 변은 바닥의 왼쪽 변에서 $72$ cm, 기둥의 아래쪽 변은 바닥의 아래쪽 변에서 $30$ cm 떨어져 있다. 바닥의 왼쪽 아래 꼭짓점에서 가로·세로 방향으로 같은 간격의 정사각형 격자를 그린다. 타일을 자르지 않고 기둥을 제외한 바닥을 모두 채울 때, 격자 한 칸의 변 길이는 최대 몇 cm인가?",
    answer: 6,
    distractors: [2, 3, 12, 24],
    solution:
      "바닥과 기둥의 모든 변은 격자선 위에 있어야 한다. 변 길이는 바닥의 가로·세로 $240,168$, 기둥의 시작 위치 $72,30$, 기둥의 가로·세로 $90,48$을 모두 나누어야 한다. 이 여섯 수의 최대공약수는 $6$이며, 변 길이가 $6$ cm이면 모든 경계가 격자에 맞는다.",
    solve(stem) {
      const lengths = [...stem.matchAll(/\$(\d+)\$ cm/g)].map(([, value]) =>
        Number(value),
      );
      if (lengths.length !== 6) return NaN;
      const [width, height, pillarWidth, pillarHeight, left, bottom] = lengths;
      for (let side = height; side > 0; side--) {
        if (
          [
            width,
            height,
            left,
            bottom,
            left + pillarWidth,
            bottom + pillarHeight,
          ].every((n) => n % side === 0)
        )
          return side;
      }
      return NaN;
    },
  }),
  construction({
    key: "minimum-sum-compatible-with-three-pairwise-gcds",
    title: "세 쌍의 최대공약수가 정해졌을 때 두 수의 합 최소화하기",
    grade: "중1",
    section: "공약수와 최대공약수",
    difficulty: "심화상",
    basis:
      "각 미지수에 두 쌍의 최대공약수가 동시에 들어가는 하한을 세우고, 그 하한에서 정확한 최대공약수까지 확인한다.",
    stem: "세 자연수 $60,a,b$에서 $60$과 $a$의 최대공약수는 $12$, $60$과 $b$의 최대공약수는 $30$, $a$와 $b$의 최대공약수는 $18$이다. $a+b$의 최솟값은?",
    answer: 126,
    distractors: [42, 66, 90, 150],
    solution:
      "$a$는 $12,18$의 공배수이므로 $36$ 이상이고, $b$는 $30,18$의 공배수이므로 $90$ 이상이다. 실제로 $a=36,b=90$이면 세 최대공약수는 차례로 $12,30,18$이다. 두 하한을 동시에 달성하므로 합의 최솟값은 $126$이다.",
    solve(stem) {
      const [fixed, left, right, pair] = readNumbers(
        stem,
        /세 자연수 \$(\d+),a,b\$.*최대공약수는 \$(\d+)\$, .*최대공약수는 \$(\d+)\$, .*최대공약수는 \$(\d+)\$/,
      );
      for (let sum = 2; sum <= pair * (left + right); sum++) {
        for (let a = left; a < sum; a += left) {
          const b = sum - a;
          if (
            gcd(fixed, a) === left &&
            gcd(fixed, b) === right &&
            gcd(a, b) === pair
          )
            return sum;
        }
      }
      return NaN;
    },
  }),
  construction({
    key: "offset-signals-with-an-open-start-and-closed-end",
    title: "처음 켜지는 시각이 다른 두 표시등의 동시 점등 찾기",
    grade: "중1",
    section: "공배수와 최소공배수",
    difficulty: "심화상",
    basis:
      "처음 만나는 시각은 두 시작점에서 직접 찾고, 이후의 동시 점등 간격에 구간의 양끝 조건을 적용한다.",
    stem: "가 표시등은 시작 후 $5$초에 처음 켜지고 이후 $12$초마다 한 번씩 켜진다. 나 표시등은 시작 후 $11$초에 처음 켜지고 이후 $18$초마다 한 번씩 켜진다. 시작 후 $65$초보다 늦고 $173$초 이하인 동안 두 표시등이 함께 켜지는 시각을 초 단위로 모두 더하면?",
    answer: 411,
    distractors: [238, 303, 476, 620],
    solution:
      "가의 점등 시각은 $5,17,29$초 순이고 나의 점등 시각은 $11,29$초 순이므로 처음 함께 켜지는 시각은 $29$초이다. 이후 두 주기의 최소공배수인 $36$초마다 함께 켜진다. $65$초는 제외하고 $173$초는 포함하므로 $101+137+173=411$이다.",
    solve(stem) {
      const [a, p, b, q, low, high] = readNumbers(
        stem,
        /가 표시등은 시작 후 \$(\d+)\$초에.*\$(\d+)\$초마다.*나 표시등은 시작 후 \$(\d+)\$초에.*\$(\d+)\$초마다.*후 \$(\d+)\$초보다 늦고 \$(\d+)\$초 이하/,
      );
      let sum = 0;
      for (let t = a; t <= high; t += p)
        if (t > low && t >= b && (t - b) % q === 0) sum += t;
      return sum;
    },
  }),
  construction({
    key: "shortest-period-of-the-union-of-three-multiples",
    title: "세 장치 중 하나라도 울리는 전체 기록의 가장 짧은 반복 간격",
    grade: "중1",
    section: "공배수와 최소공배수",
    difficulty: "심화상",
    basis:
      "개별 주기가 동시에 돌아오는 간격을 찾은 뒤, 더 짧은 간격이 합친 기록의 반복을 만드는지 반례로 확인한다.",
    stem: "세 장치가 $0$초에 모두 울린 뒤 각각 $4$, $6$, $9$초마다 울린다. 기록 장치는 하나 또는 여러 장치가 울린 시각에 모두 똑같이 표시 하나만 남긴다. 각 정수 시각에 표시가 있는지 없는지로 이루어진 기록이 $0$초부터 똑같이 반복되는 가장 짧은 간격은 몇 초인가?",
    answer: 36,
    distractors: [12, 18, 24, 72],
    solution:
      "세 주기의 최소공배수 $36$은 합친 기록의 반복 간격이다. 가장 짧은 반복 간격은 $36$의 약수이다. $36$을 더 짧은 주기로 나눈 나머지가 양수라면 그 나머지로 옮겨도 기록이 같아지기 때문이다. $0$초에 표시가 있으므로 주기만큼 지난 시각에도 표시가 있다. 따라서 $36$보다 작은 후보는 $4,6,9,12,18$이다. 각 후보에 대해 표시가 있는 $6,4,4,9,4$초에서 후보만큼 지난 $10,10,13,21,22$초에는 표시가 없으므로 모두 탈락한다.",
    solve(stem) {
      const periods = readNumbers(
        stem,
        /각각 \$(\d+)\$, \$(\d+)\$, \$(\d+)\$초마다/,
      );
      const cycle = periods.reduce((a, b) => (a * b) / gcd(a, b));
      const sequence = Array.from({ length: cycle }, (_, t) =>
        periods.some((period) => t % period === 0),
      );
      for (let shift = 1; shift <= cycle; shift++)
        if (sequence.every((mark, i) => mark === sequence[(i + shift) % cycle]))
          return shift;
      return NaN;
    },
  }),
  construction({
    key: "common-multiple-of-three-after-exactly-one-doubling",
    title: "한 주기만 두 배로 바꾼 뒤 동시 시각 합산하기",
    grade: "중1",
    section: "공배수와 최소공배수",
    difficulty: "심화상",
    basis:
      "한 주기의 변화가 최소공배수의 최대 지수를 바꾸는지 판단하고, 각 경우의 공배수 개수를 세어 합산한다.",
    stem: "세 작업이 각각 $8$, $18$, $30$분마다 돌아온다. 한 작업만 골라 그 주기를 두 배로 늘리고 세 작업을 같은 시각에 시작한다. 시작 직후부터 $1000$분까지 세 작업이 동시에 돌아오는 횟수를 구한다. 어느 작업의 주기를 늘렸는지에 따른 세 횟수의 합은?",
    answer: 5,
    distractors: [3, 4, 6, 8],
    solution:
      "처음 세 주기의 최소공배수는 $2^3\\times3^2\\times5=360$이다. $8$분을 늘리면 $2$의 최대 지수가 $4$로 올라가 최소공배수는 $720$, 동시 횟수는 $1$이다. $18$분이나 $30$분을 늘리면 여전히 $2$의 최대 지수는 $3$이므로 각각 $360,720$분에 동시에 돌아온다. 합은 $1+2+2=5$이다.",
    solve(stem) {
      const [a, b, c, limit] = readNumbers(
        stem,
        /각각 \$(\d+)\$, \$(\d+)\$, \$(\d+)\$분마다.*\$(\d+)\$분까지/,
      );
      const periods = [a, b, c];
      let count = 0;
      for (let doubled = 0; doubled < periods.length; doubled++) {
        for (let t = 1; t <= limit; t++)
          if (
            periods.every(
              (period, i) => t % (i === doubled ? 2 * period : period) === 0,
            )
          )
            count++;
      }
      return count;
    },
  }),
];
