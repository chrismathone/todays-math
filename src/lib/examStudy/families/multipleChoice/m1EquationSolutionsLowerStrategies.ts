import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "방정식과 그 해";

export const M1_EQUATION_SOLUTIONS_LOWER_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "linked-inputs-for-two-equations",
    title: "서로 다른 두 입력을 대입해 두 방정식의 해 확인",
    instructional: {
      abilityDomain: "reasoning",
      abilityEvidence: "두 등식을 동시에 참으로 만드는 첫 입력을 조건에 따라 선별한다.",
      conceptLinks: [
        { id: "m1-03-04-c4", role: "target" },
        { id: "m1-03-01-c3", role: "prerequisite" },
        { id: "m1-03-01-c5", role: "prerequisite" },
      ],
    },
    grade: "중1",
    section,
    difficulty: "심화하",
    directSelectionOnly: true,
    basis:
      "첫 방정식의 해인 후보만 남긴 뒤, 처음 수에 지정된 값을 더하여 만든 다른 입력을 둘째 방정식에 대입한다. 두 방정식을 모두 확인하되 같은 수를 대입하는 것으로 혼동하지 않는다.",
    make(rng) {
      const firstCenter = intBetween(rng, 2, 8);
      const firstDistance = intBetween(rng, 3, 7);
      const halfShift = pick(
        rng,
        Array.from({ length: firstDistance - 1 }, (_, i) => i + 1).filter(
          (value) => 2 * value !== firstDistance,
        ),
      );
      const shift = 2 * halfShift;
      const secondCenter = firstCenter + halfShift;
      const secondDistance = firstDistance - halfShift;
      const firstTarget = firstDistance ** 2;
      const secondTarget = secondDistance ** 2;
      const answer = firstCenter - firstDistance;
      const other = firstCenter + firstDistance;
      const received = answer + shift;
      const rejected = other + shift;
      const rejectedValue = (rejected - secondCenter) ** 2;
      const otherChoices = [other - shift, received, answer - shift];
      const otherValues = otherChoices.map((x) => (x - firstCenter) ** 2);
      return {
        parameters: {
          firstCenter,
          firstTarget,
          secondCenter,
          secondTarget,
          shift,
        },
        stem: `방정식 가는 $(x-${firstCenter})^2=${firstTarget}$이고, 방정식 나는 $(x-${secondCenter})^2=${secondTarget}$이다. 보기의 수를 가의 $x$에 대입하고, 그 수에 $${shift}$만큼 더한 값을 나의 $x$에 대입한다. 두 등식이 모두 참이 되는 처음 수는?`,
        answer,
        distractors: [other, other - shift, received, answer - shift],
        solution: `가에 $x=${answer}$와 $x=${other}$를 넣으면 좌변은 각각 $(${answer}-${firstCenter})^2=${firstTarget}$, $(${other}-${firstCenter})^2=${firstTarget}$이다. 두 값 모두 우변 $${firstTarget}$과 같다. 나머지 보기 $${otherChoices.join(", ")}$를 넣으면 좌변은 차례로 $${otherValues.join(", ")}$이므로 가의 해는 $${answer}$, $${other}$ 두 수만 남는다.

처음 수 $${answer}$에 $${shift}$만큼 더하면 나에 넣을 수는 $${received}$이다. 이 수를 대입하면 나의 좌변은 $(${received}-${secondCenter})^2=${secondTarget}$이므로 우변과 같다. 처음 수 $${other}$에 $${shift}$만큼 더하면 나에 넣을 수는 $${rejected}$이고, 좌변은 $(${rejected}-${secondCenter})^2=${rejectedValue}$이므로 우변과 다르다.

따라서 두 대입에서 모두 등식이 참이 되게 하는 처음 수는 $${answer}$이다.`,
      };
    },
    solve(stem, choices) {
      const [firstCenter, firstTarget, secondCenter, secondTarget, shift] =
        readNumbers(
          stem,
          /가는 \$\(x-(\d+)\)\^2=(\d+)\$이고, 방정식 나는 \$\(x-(\d+)\)\^2=(\d+)\$이다\..*그 수에 \$(\d+)\$만큼 더한 값/,
        );
      const matches = choices.filter(
        (x) =>
          (x - firstCenter) ** 2 === firstTarget &&
          (x + shift - secondCenter) ** 2 === secondTarget,
      );
      return matches.length === 1 ? matches[0] : NaN;
    },
  }),
  nativeNumericChoice({
    key: "area-equation-root-with-positive-remaining-sides",
    title: "넓이 방정식의 해 중 남은 변이 양수인 값 찾기",
    instructional: {
      abilityDomain: "problem_solving",
      abilityEvidence: "방정식의 해를 실제 직사각형이 성립하는 길이 조건으로 제한한다.",
      conceptLinks: [
        { id: "m1-03-04-c4", role: "target" },
        { id: "e5-1-6-2-c2", role: "prerequisite" },
        { id: "m1-02-04-c1", role: "prerequisite" },
      ],
    },
    grade: "중1",
    section,
    difficulty: "심화하",
    directSelectionOnly: true,
    basis:
      "후보를 넓이 방정식에 대입하면 두 음수의 곱도 목표 넓이와 같을 수 있다. 식의 양변이 같은 조건과 줄인 뒤 길이가 모두 양수여야 한다는 조건을 따로 확인한다.",
    make(rng) {
      const halfGap = intBetween(rng, 1, 4);
      const offset = halfGap + intBetween(rng, 3, 6);
      const center = offset + intBetween(rng, 3, 8);
      const width = center + halfGap;
      const height = center - halfGap;
      const area = (offset + halfGap) * (offset - halfGap);
      const answer = center - offset;
      const falseLength = center + offset;
      const lowerArea = (offset + halfGap - 1) * (offset - halfGap - 1);
      const higherArea = (offset + halfGap + 1) * (offset - halfGap + 1);
      return {
        parameters: { width, height, area },
        stem: String.raw`가로 $${width}\,\mathrm{cm}$, 세로 $${height}\,\mathrm{cm}$인 직사각형 종이의 두 변의 길이를 각각 $x\,\mathrm{cm}$씩 줄여 넓이가 $${area}\,\mathrm{cm}^2$인 새 직사각형을 만들려고 한다. 줄인 뒤의 두 변의 길이는 각각 양수여야 한다.

방정식 $(${width}-x)(${height}-x)=${area}$의 해이면서 실제로 줄일 수 있는 길이를 나타내는 $x$의 값은?`,
        answer,
        distractors: [falseLength, height, answer + 1, answer - 1],
        solution: String.raw`새 직사각형의 두 변은 $${width}-x$와 $${height}-x$이다. 방정식의 해인지 보려면 보기에 나온 수를 대입해 두 변의 식을 곱한 값이 $${area}$와 같은지 확인한다.

$x=${falseLength}$이면 두 식의 값은 각각 $${halfGap - offset}$, $${-halfGap - offset}$이다. 곱은 $${area}$이므로 방정식의 해이지만 두 변의 길이가 모두 음수가 되어 실제로 줄일 수 있는 길이는 아니다. $x=${height}$이면 짧은 변이 $0$이 되어 넓이도 $0$이다.

$x=${answer + 1}$과 $x=${answer - 1}$을 대입해 두 변의 식을 곱하면 각각 $${lowerArea}$와 $${higherArea}$이므로 둘 다 방정식의 해가 아니다. $x=${answer}$이면 두 변의 길이는 각각 $${width - answer}\,\mathrm{cm}$, $${height - answer}\,\mathrm{cm}$로 모두 양수이고, 두 값을 곱한 넓이는 $${area}\,\mathrm{cm}^2$이다. 따라서 실제로 줄일 수 있는 길이를 나타내는 $x$는 $${answer}$이다.`,
      };
    },
    solve(stem, choices) {
      const [width, height, area] = readNumbers(
        stem,
        /방정식 \$\((\d+)-x\)\((\d+)-x\)=(\d+)\$의 해이면서/,
      );
      const matches = choices.filter((x) => {
        const shorterWidth = width - x;
        const shorterHeight = height - x;
        return (
          x > 0 &&
          shorterWidth > 0 &&
          shorterHeight > 0 &&
          shorterWidth * shorterHeight === area
        );
      });
      return matches.length === 1 ? matches[0] : NaN;
    },
  }),
];
