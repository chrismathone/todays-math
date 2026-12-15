import { intBetween } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const tex = String.raw;
const section = "도수분포표";
const fineBands = [
  [0, 10],
  [10, 20],
  [20, 30],
  [30, 40],
] as const;
const groupedBands = [
  [0, 10],
  [10, 30],
  [30, 40],
] as const;

function table(
  bands: readonly (readonly [number, number])[],
  counts: readonly number[],
) {
  const rows = bands.map(
    ([low, high], i) => tex`${low}\leq x<${high}&${counts[i]}`,
  );
  return tex`\begin{array}{c|r}\text{점수 }x\text{ (점)}&\text{인원 (명)}\\\hline ${rows.join(tex`\\`)}\end{array}`;
}

function readTable(
  stem: string,
  bands: readonly (readonly [number, number])[],
) {
  const rows = [...stem.matchAll(/(\d+)\\leq x<(\d+)&(\d+)/g)];
  if (
    rows.length !== bands.length ||
    !bands.every(
      ([low, high], i) =>
        Number(rows[i][1]) === low && Number(rows[i][2]) === high,
    )
  )
    throw new Error("발문의 계급 경계가 도수분포표와 맞지 않습니다.");
  return rows.map((row) => Number(row[3]));
}

export const M1_FREQUENCY_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "frequency-boundary-crossing-corrections",
    title: "계급 경계 양쪽에서 오간 기록을 두 표와 수정 내역으로 복원",
    grade: "중1",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "계급 경계에 따라 이동을 구별하고, 다시 묶은 계급의 순변화와 점수가 내려간 인원을 함께 사용해 같은 경계를 반대로 넘은 두 인원을 구한다.",
    make(rng) {
      const from9 = intBetween(rng, 2, 7);
      const from19 = intBetween(rng, 2, 8);
      const from20 = intBetween(rng, 2, 8);
      const from30 = intBetween(rng, 2, 7);
      const a = from9 + intBetween(rng, 6, 10);
      const b = from19 + intBetween(rng, 7, 13);
      const c = from20 + intBetween(rng, 7, 13);
      const d = from30 + intBetween(rng, 6, 10);
      const lowAfter = a - from9;
      const highAfter = d - from30;
      const wideAfter = c + d + from19 - from20;
      const decreased = from20 + from30;
      const answer = from9 + from19 + from20 + from30;
      return {
        parameters: { a, b, c, d, lowAfter, highAfter, wideAfter, decreased },
        stem: `어떤 시험에서 학생마다 점수를 하나씩 기록했다. 수정 전 점수는 모두 정수이고 분포는 다음과 같다.\n\n$$\n${table(fineBands, [a, b, c, d])}\n$$\n\n처음 기록이 $9,19,20,30$점인 학생의 점수를 각각 $10,20,19,29$점으로 한 번씩 수정했다. 나머지 점수는 그대로 두었다. 수정 뒤 $10$점 미만은 $${lowAfter}$명이고 $30$점 이상은 $${highAfter}$명이다. 또한 계급을 $0$점 이상 $20$점 미만, $20$점 이상 $40$점 미만의 두 계급으로 다시 묶었을 때 높은 계급은 $${wideAfter}$명이다. 점수가 내려간 학생이 모두 $${decreased}$명이라면, 점수를 수정한 학생은 모두 몇 명인가?`,
        answer,
        distractors: [
          from9 + from30,
          answer - from19,
          answer + 1,
          answer + from19 + from20,
        ],
        solution: `$9$점은 $10$점 미만에 들어가지만 $10$점은 그 계급에 들어가지 않는다. 이 경계에서 $9$점이 $10$점으로 바뀌면 $10$점 미만 인원이 줄고, 다른 수정은 이 인원을 바꾸지 않는다. 따라서 $9$점에서 $10$점으로 바뀐 학생은 $${a}-${lowAfter}=${from9}$명이다. 같은 이유로 $30$점은 $30$점 이상에 들어가고 $29$점은 들어가지 않으므로, $30$점에서 $29$점으로 바뀐 학생은 $${d}-${highAfter}=${from30}$명이다.\n\n점수가 내려간 학생은 $20$점에서 $19$점으로 바뀐 학생과 $30$점에서 $29$점으로 바뀐 학생뿐이다. 그러므로 $20$점에서 $19$점으로 바뀐 학생은 $${decreased}-${from30}=${from20}$명이다. $20$점 이상 $40$점 미만이었던 학생은 처음에 $${c}+${d}=${c + d}$명이었다. $30$점에서 $29$점으로 바뀌어도 이 계급에 남고, $9$점에서 $10$점으로 바뀐 학생은 여기에 들어오지 않는다. 이 계급에서 $20$점이 $19$점으로 바뀐 $${from20}$명이 빠지므로, 수정 뒤의 인원 $${wideAfter}$명을 만들려면 $19$점에서 $20$점으로 바뀌어 들어온 학생이 $${wideAfter}-(${c + d}-${from20})=${from19}$명이어야 한다.\n\n처음 점수에 따라 네 종류로 나누어 한 번씩만 수정했으므로 같은 학생을 두 번 세는 일이 없다. 따라서 점수를 수정한 학생은 $${from9}+${from19}+${from20}+${from30}=${answer}$명이다.`,
      };
    },
    solve(stem) {
      const [a, b, c, d] = readTable(stem, fineBands);
      const [low, high, wide, decreased] = readNumbers(
        stem,
        /수정 뒤 \$10\$점 미만은 \$(\d+)\$명이고 \$30\$점 이상은 \$(\d+)\$명[^\n]*높은 계급은 \$(\d+)\$명[^\n]*내려간 학생이 모두 \$(\d+)\$명/,
      );
      const from9 = a - low;
      const from30 = d - high;
      const results = [];
      for (let from19 = 0; from19 <= b; from19++) {
        for (let from20 = 0; from20 <= c; from20++) {
          const third = c + from19 - from20 + from30;
          const fourth = d - from30;
          if (third + fourth === wide && from20 + from30 === decreased)
            results.push(from9 + from19 + from20 + from30);
        }
      }
      return results.length === 1 ? results[0] : NaN;
    },
  }),
  nativeNumericChoice({
    key: "frequency-matching-cumulative-gaps",
    title: "겹치는 두 구간의 인원 차에서 양끝 계급의 도수 복원",
    grade: "중1",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "겹치는 구간의 반별 인원 차를 양쪽에서 없애 양끝 계급의 도수 차를 구하고, 한 반의 합과 연결한다.",
    make(rng) {
      const lastA = intBetween(rng, 6, 12);
      const outerGap = intBetween(rng, 3, 7);
      const firstA = lastA + outerGap;
      const advantage = intBetween(rng, 2, 5);
      const firstB = firstA - advantage;
      const lastB = lastA - advantage;
      const middleA = intBetween(rng, 14, 22);
      const middleGap = intBetween(rng, 3, 8);
      const middle = 2 * middleA - middleGap;
      const first = firstA + firstB;
      const last = lastA + lastB;
      const totalA = firstA + middleA + lastA;
      const endsA = firstA + lastA;
      return {
        parameters: { first, middle, last, totalA, middleGap },
        stem: `가반과 나반의 시험 점수는 모두 $0$점 이상 $40$점 미만이다. 점수대별로 두 반을 합친 인원은 표와 같다.\n\n$$\n${table(groupedBands, [first, middle, last])}\n$$\n\n가반은 전체 $${totalA}$명이다. $10$점 이상 $30$점 미만에서는 가반이 나반보다 $${middleGap}$명 많다. $0$점 이상 $30$점 미만에서도 가반이 더 많고, $10$점 이상 $40$점 미만에서도 가반이 더 많다. 이 두 구간에서 가반이 나반보다 많은 인원수는 서로 같다. 나반에서 $10$점 미만인 학생은 몇 명인가?`,
        answer: firstB,
        distractors: [firstA, lastB, firstB + 1, first],
        solution: `$10$점 이상 $30$점 미만에서는 두 반을 합쳐 $${middle}$명이고 가반이 $${middleGap}$명 더 많다. 가반에서 더 많은 $${middleGap}$명을 뺀 뒤 남은 인원을 둘로 나누면 나반 인원이므로 가반은 $(${middle}-${middleGap})\\div2+${middleGap}=${middleA}$명이다. 따라서 가반에서 $10$점 미만인 인원과 $30$점 이상인 인원의 합은 $${totalA}-${middleA}=${endsA}$명이다.\n\n$0$점 이상 $30$점 미만과 $10$점 이상 $40$점 미만에서 반별 인원 차는 같다. 두 구간에 공통으로 들어 있는 $10$점 이상 $30$점 미만의 인원 차를 양쪽에서 빼면, $10$점 미만과 $30$점 이상의 반별 인원 차도 같아진다. 가반에서 두 끝 구간의 인원을 각각 $a,b$명이라 하면 나반에서는 각각 $(${first}-a),(${last}-b)$명이다. 따라서 $a-(${first}-a)=b-(${last}-b)$이므로 $2(a-b)=${first}-${last}=${2 * outerGap}$이고, $a-b=${outerGap}$이다.\n\n$a+b=${endsA}$이고 $a-b=${outerGap}$이므로 $a$는 $(${endsA}+${outerGap})\\div2=${firstA}$이다. $10$점 미만인 학생은 두 반에 모두 $${first}$명이므로 나반의 인원은 $${first}-${firstA}=${firstB}$명이다.`,
      };
    },
    solve(stem) {
      const [first, middle, last] = readTable(stem, groupedBands);
      const [totalA, middleGap] = readNumbers(
        stem,
        /가반은 전체 \$(\d+)\$명이다\. \$10\$점 이상 \$30\$점 미만에서는 가반이 나반보다 \$(\d+)\$명/,
      );
      const results = [];
      for (let a = 0; a <= first; a++) {
        for (let b = 0; b <= last; b++) {
          const centerA = totalA - a - b;
          const centerB = middle - centerA;
          if (centerA < 0 || centerB < 0 || centerA - centerB !== middleGap)
            continue;
          const leftGap = a + centerA - (first - a + centerB);
          const rightGap = b + centerA - (last - b + centerB);
          if (leftGap > 0 && leftGap === rightGap) results.push(first - a);
        }
      }
      return results.length === 1 ? results[0] : NaN;
    },
  }),
];
