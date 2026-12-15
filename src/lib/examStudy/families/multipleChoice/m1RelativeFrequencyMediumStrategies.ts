import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "상대도수";
const tex = String.raw;

const overlapCases = [
  48, 50, 55, 60, 64, 65, 70, 72, 75, 80, 84, 85, 90, 96,
].flatMap((participating) => {
  const cases = [];
  for (let both = 10; both <= participating - 20; both++) {
    const answer = (100 * both) / participating;
    if (!Number.isInteger(answer) || answer < 15 || answer > 65) continue;
    for (
      let readingOnly = 10;
      readingOnly <= participating - both - 10;
      readingOnly += 2
    ) {
      const reading = readingOnly + both;
      const art = participating - readingOnly;
      const distractors = [both, 100 - answer, participating, reading] as const;
      if (reading !== art && new Set([answer, ...distractors]).size === 5) {
        cases.push({
          reading,
          art,
          neither: 100 - participating,
          answer,
          distractors,
        });
      }
    }
  }
  return cases;
});

const sharedGroupCases = [
  [1, 3],
  [2, 5],
  [3, 7],
  [3, 8],
  [4, 9],
  [2, 7],
].flatMap(([p, q]) => {
  const cases = [];
  for (let group = 4; group <= 8; group++) {
    for (let gap = 1; gap <= 3; gap++) {
      for (let offset = 1; offset <= 4; offset++) {
        const added = q * group;
        const answer = p * group + offset;
        const distractors = [
          offset,
          added - answer,
          p * group,
          answer + p * gap,
        ] as const;
        if (
          new Set([answer, ...distractors]).size === 5 &&
          [answer, ...distractors].every((count) => 0 < count && count < added)
        ) {
          cases.push({ p, q, gap, offset, added, answer, distractors });
        }
      }
    }
  }
  return cases;
});

export const M1_RELATIVE_FREQUENCY_MEDIUM_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "relative-frequency-of-overlap-among-participants",
    title: "두 활동에 모두 참여한 학생의 상대도수 다시 구하기",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    choiceUnit: tex`\%`,
    basis:
      "중복 참가가 더해진 상대도수와 한 번씩만 센 상대도수의 차로 겹치는 도수를 찾고, 참가 학생만을 기준으로 상대도수를 다시 계산한다.",
    make(rng) {
      const { reading, art, neither, answer, distractors } = pick(
        rng,
        overlapCases,
      );
      const participating = 100 - neither;
      const listed = reading + art;
      const overlap = listed - participating;
      return {
        parameters: { reading, art, neither },
        stem: tex`어느 학교에서 독서 활동과 미술 활동의 참가 여부를 조사했다. 조사한 학생 전체에 대한 상대도수를 백분율로 나타내니 독서 활동에 참가한 학생은 $${reading}\%$, 미술 활동에 참가한 학생은 $${art}\%$, 어느 활동에도 참가하지 않은 학생은 $${neither}\%$였다. 두 활동 중 적어도 하나에 참가한 학생만을 전체로 할 때, 두 활동 모두에 참가한 학생의 상대도수를 백분율로 나타내시오.`,
        answer,
        distractors,
        solution: tex`어느 활동에도 참가하지 않은 학생을 제외하면, 적어도 하나에 참가한 학생은 조사한 학생 전체의 $(100-${neither})\%=${participating}\%$이다. 이때 한 활동에만 참가한 학생과 두 활동 모두에 참가한 학생을 각각 한 번씩 센다.

두 활동의 참가 비율을 각각 구해 더한 값은 같은 조사 전체를 기준으로 한 $(${reading}+${art})\%=${listed}\%$이다. 한 활동에만 참가한 학생은 이 합에 한 번 들어가고, 두 활동 모두에 참가한 학생은 두 번 들어간다. 따라서 이 합과 한 번씩만 센 비율의 차 $(${listed}-${participating})\%=${overlap}\%$가 조사 전체에서 두 활동 모두에 참가한 학생의 비율이다.

문제에서는 적어도 하나에 참가한 학생만을 전체로 삼는다. 조사 전체 학생 수에 대한 비율을 각각 분수로 쓰면, 두 활동 모두에 참가한 학생의 수와 참가 학생 전체 수의 비는 $\dfrac{${overlap}}{100}\div\dfrac{${participating}}{100}=\dfrac{${overlap}}{${participating}}$이다. 따라서 구하는 상대도수는 $\left(\dfrac{${overlap}}{${participating}}\times100\right)\%=${answer}\%$이다.`,
      };
    },
    solve(stem) {
      const [reading, art, neither] = readNumbers(
        stem,
        /독서 활동에 참가한 학생은 \$(\d+)\\%\$, 미술 활동에 참가한 학생은 \$(\d+)\\%\$, 어느 활동에도 참가하지 않은 학생은 \$(\d+)\\%\$/,
      );
      // Check categories on a scale of 100. Rescaling the underlying counts preserves all frequencies.
      const answers = [];
      for (let common = 0; common <= Math.min(reading, art); common++) {
        const categories = [reading - common, art - common, common];
        const participants = categories.reduce((sum, count) => sum + count, 0);
        if (participants > 0 && participants + neither === 100)
          answers.push((common * 100) / participants);
      }
      return answers.length === 1 ? answers[0]! : NaN;
    },
  }),
  nativeNumericChoice({
    key: "shared-new-group-from-equal-relative-frequencies",
    title: "같은 응답을 더한 두 표에서 추가된 찬성 인원 찾기",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    choiceUnit: tex`\,\text{명}`,
    basis:
      "같은 새 집단을 두 표에 각각 더하면 전체 도수의 차와 특정 도수의 차가 유지됨을 이용해 공통 상대도수와 미지의 도수를 구한다.",
    make(rng) {
      const { p, q, gap, offset, added, answer, distractors } = pick(
        rng,
        sharedGroupCases,
      );
      const scale = intBetween(rng, 6, 12);
      const firstSize = q * scale;
      const secondSize = q * (scale + gap);
      const firstYes = p * scale - offset;
      const secondYes = p * (scale + gap) - offset;
      const firstTotal = firstSize + added;
      const secondTotal = secondSize + added;
      const firstAfter = firstYes + answer;
      const secondAfter = secondYes + answer;
      return {
        parameters: { firstSize, secondSize, firstYes, secondYes, added },
        stem: tex`세 학교 학생을 대상으로 시립 도서관 운영 시간 연장에 대한 찬반 설문을 했다. 가 학교에서는 $${firstSize}$명 중 $${firstYes}$명, 나 학교에서는 $${secondSize}$명 중 $${secondYes}$명이 찬성했다. 다 학교의 응답자는 $${added}$명이다. 가 학교와 다 학교의 응답을 합친 표와 나 학교와 다 학교의 응답을 합친 표를 각각 만들었다. 두 표에서 찬성 학생의 상대도수가 같다. 다 학교의 찬성 학생은 몇 명인가?`,
        answer,
        distractors,
        solution: tex`가 학교와 다 학교의 응답을 합친 표의 전체 도수는 $${firstSize}+${added}=${firstTotal}$이고, 나 학교와 다 학교의 응답을 합친 표의 전체 도수는 $${secondSize}+${added}=${secondTotal}$이다. 둘째 표의 전체 도수에서 첫째 표의 전체 도수를 빼면 $${secondTotal}-${firstTotal}=${q * gap}$이다.

두 표에 다 학교의 찬성 학생 수가 똑같이 더해지므로 찬성 도수의 차는 $${secondYes}-${firstYes}=${p * gap}$으로 그대로이다. 두 표에 공통인 찬성의 상대도수를 $r$라 하면, 찬성 도수는 각각 $${firstTotal}r$, $${secondTotal}r$이다. 따라서 두 찬성 도수의 차는 $(${secondTotal}-${firstTotal})r=${q * gap}r$이다. 이 값이 $${p * gap}$이므로 $r=\dfrac{${p * gap}}{${q * gap}}=\dfrac{${p}}{${q}}$이다.

첫째 표의 찬성 도수는 $${firstTotal}\times\dfrac{${p}}{${q}}=${firstAfter}$이다. 그중 가 학교의 찬성 학생이 $${firstYes}$명이므로 다 학교의 찬성 학생은 $${firstAfter}-${firstYes}=${answer}$명이다. 실제로 둘째 표의 찬성 도수는 $${secondYes}+${answer}=${secondAfter}$이며, $\dfrac{${firstAfter}}{${firstTotal}}=\dfrac{${secondAfter}}{${secondTotal}}=\dfrac{${p}}{${q}}$이다.`,
      };
    },
    solve(stem) {
      const [firstSize, firstYes, secondSize, secondYes, added] = readNumbers(
        stem,
        /가 학교에서는 \$(\d+)\$명 중 \$(\d+)\$명, 나 학교에서는 \$(\d+)\$명 중 \$(\d+)\$명이 찬성했다\. 다 학교의 응답자는 \$(\d+)\$명/,
      );
      const answers = [];
      for (let shared = 0; shared <= added; shared++) {
        if (
          (firstYes + shared) * (secondSize + added) ===
          (secondYes + shared) * (firstSize + added)
        )
          answers.push(shared);
      }
      return answers.length === 1 ? answers[0]! : NaN;
    },
  }),
];
