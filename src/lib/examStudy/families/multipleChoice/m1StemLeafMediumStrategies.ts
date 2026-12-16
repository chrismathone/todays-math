import { z } from "zod";
import { intBetween, pick } from "@/lib/elementary/rng";
import { leafTable, readLeaves } from "../reasoning/m1Statistics/leaves";
import { nativeNumericChoice, readNumbers } from "./shared";

const tex = String.raw;
const section = "줄기와 잎 그림";
const leafDigits = Array.from({ length: 10 }, (_, digit) => digit);
const viewHeaders = ["줄기", "가 모둠의 잎", "전체의 잎"];
const viewAlign = ["center", "left", "left"];
const ordered = (leaves: number[]) => leaves.sort((a, b) => a - b).join(" ");
const seconds = (tenths: number) => (tenths / 10).toFixed(1);
const digitsCell = z.string().regex(/^\d(?: \d){0,7}$/);
const viewRow = z.tuple([z.string().regex(/^[1-9]$/), digitsCell, digitsCell]);
const combinedViews = z.strictObject({
  version: z.literal("elem-1"),
  kind: z.literal("table"),
  headers: z.tuple([
    z.literal("줄기"),
    z.literal("가 모둠의 잎"),
    z.literal("전체의 잎"),
  ]),
  align: z.tuple([z.literal("center"), z.literal("left"), z.literal("left")]),
  rows: z.tuple([viewRow, viewRow, viewRow]),
});

export const M1_STEM_LEAF_MEDIUM_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "stem-leaf-unit-key-and-digit-carries",
    title: "다음 줄기로 옮겨 간 잎의 수로 더한 시간 찾기",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    choiceUnit: tex`\,\text{배}`,
    figure: "elem-1",
    basis:
      "소수 단위인 잎을 같은 양만큼 바꿀 때 다음 줄기로 넘어가는 경계의 포함 여부를 두 줄기에서 대조해 공통 보정량을 찾는다.",
    make(rng) {
      const first = intBetween(rng, 3, 6);
      const correction = intBetween(rng, 3, 6);
      const gap = intBetween(rng, 2, Math.min(3, 9 - correction));
      const lead = intBetween(rng, 1, correction - 2);
      const shared = 10 - correction;
      const low = shared - gap;
      const middleShared = shared - 1;
      const middleHigh = shared + lead;
      const firstLeaves = [intBetween(rng, 0, low - 1), low, shared, shared];
      const middleLeaves = [
        intBetween(rng, 0, middleShared - 1),
        middleShared,
        middleShared,
        middleHigh,
      ];
      const lastLeaves = Array.from({ length: 3 }, () => intBetween(rng, 0, 9));
      const firstEdge = 10 * (first + 1);
      const secondEdge = firstEdge + 10;
      const firstUpper = correction + gap;
      const middleLower = correction - lead;
      return {
        parameters: { first, firstLeaves, middleLeaves, lastLeaves },
        figureSpec: leafTable(first, [
          ordered(firstLeaves),
          ordered(middleLeaves),
          ordered(lastLeaves),
        ]),
        stem: tex`표는 학생들의 달리기 기록을 나타낸 줄기와 잎 그림이다. 예를 들어 $${first}\mid3$은 $${first}.3$초를 뜻하고, 잎 하나는 학생 한 명의 기록이다. 모든 기록에 $0.1$초의 $k$배를 더하여 새 줄기와 잎 그림을 그렸다. $k$는 $1$ 이상 $9$ 이하인 정수이다. 원래 줄기 $${first}$에서 바로 다음 줄기로 옮겨 간 기록이 $2$개이고, 원래 줄기 $${first + 1}$에서 바로 다음 줄기로 옮겨 간 기록이 $1$개이다. 더한 시간은 $0.1$초의 몇 배인가?`,
        answer: correction,
        distractors: [
          correction - 1,
          correction + 1,
          firstUpper,
          middleLower - 1,
        ],
        solution: tex`잎은 $0.1$초 자리의 숫자이다. $0.1$초를 $k$번 더했을 때 기록이 다음 초에 도달하면 다음 줄기로 옮겨 간다. $k$가 $9$ 이하이므로 한 번에 두 줄기를 넘어가는 기록은 없다.

원래 줄기 $${first}$에서는 같은 잎 $${shared}$가 두 개이므로 $${seconds(10 * first + shared)}$초인 기록 두 개가 먼저 다음 줄기에 도달한다. 이를 위해서는 $0.1$초를 $${firstEdge}-${10 * first + shared}=${correction}$번 이상 더해야 한다. 이 차는 기록을 모두 $0.1$초 단위의 정수로 바꾸어 계산한 것이다. 바로 그다음으로 큰 기록은 $${seconds(10 * first + low)}$초이고, $${firstEdge}-${10 * first + low}=${firstUpper}$번을 더하면 이 기록도 넘어간다. 따라서 이 줄기에서는 $${correction}\le k<${firstUpper}$이다.

원래 줄기 $${first + 1}$에서 가장 큰 기록은 $${seconds(firstEdge + middleHigh)}$초이다. 이 기록이 넘어가려면 $0.1$초를 $${secondEdge}-${firstEdge + middleHigh}=${middleLower}$번 이상 더해야 한다. 다음으로 큰 기록은 $${seconds(firstEdge + middleShared)}$초인 두 기록이며, $${secondEdge}-${firstEdge + middleShared}=${correction + 1}$번을 더하면 이 두 기록도 넘어간다. 따라서 이 줄기에서는 $${middleLower}\le k<${correction + 1}$이다.

두 범위에 모두 속하는 정수는 $k=${correction}$뿐이다. 따라서 더한 시간은 $0.1$초의 $${correction}$배이다.`,
      };
    },
    solve(stem, _choices, figure) {
      const [
        first,
        keyLeaf,
        keyStem,
        shownLeaf,
        from,
        firstCount,
        next,
        secondCount,
      ] = readNumbers(
        stem,
        /\$(\d+)\\mid(\d)\$은 \$(\d+)\.(\d)\$초.*원래 줄기 \$(\d+)\$에서 바로 다음 줄기로 옮겨 간 기록이 \$(\d+)\$개이고, 원래 줄기 \$(\d+)\$에서 바로 다음 줄기로 옮겨 간 기록이 \$(\d+)\$개/,
      );
      const rows = readLeaves(figure ?? undefined);
      if (
        first !== keyStem ||
        keyLeaf !== shownLeaf ||
        first !== rows[0].stem ||
        from !== first ||
        next !== first + 1 ||
        rows.some(({ digits }) => digits.includes(null))
      )
        return NaN;
      const possible = leafDigits
        .slice(1)
        .filter((k) =>
          [firstCount, secondCount].every(
            (count, index) =>
              rows[index].digits.filter(
                (digit) => digit !== null && Math.floor((digit + k) / 10) === 1,
              ).length === count,
          ),
        );
      return possible.length === 1 ? possible[0] : NaN;
    },
  }),
  nativeNumericChoice({
    key: "stem-leaf-forced-ranks-across-views",
    title: "전체와 한 모둠의 그림을 비교하여 모둠이 확실한 자리 찾기",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    choiceUnit: tex`\,\text{자리}`,
    figure: "elem-1",
    basis:
      "같은 기록의 잎을 각각 남겨 전체와 한 모둠의 자료를 대조하고, 동점의 배열을 바꾸어도 특정 모둠에 속하는 순위만 판단한다.",
    make(rng) {
      const first = intBetween(rng, 1, 7);
      const records = [0, 1, 2].map((index) => {
        const stem = first + index;
        const a = pick(rng, leafDigits);
        const mixed = pick(
          rng,
          leafDigits.filter((digit) => digit !== a),
        );
        const b = pick(
          rng,
          leafDigits.filter((digit) => digit !== a && digit !== mixed),
        );
        const aMixed = index === 1 ? 2 : 1;
        const bMixed = intBetween(rng, 1, 2);
        const bOnly = index === 2 ? 1 : intBetween(rng, 2, 3);
        const groupA = [a, ...Array<number>(aMixed).fill(mixed)];
        const pooled = [
          ...groupA,
          ...Array<number>(bMixed).fill(mixed),
          ...Array<number>(bOnly).fill(b),
        ];
        return { stem, a, mixed, b, aMixed, bMixed, bOnly, pooled, groupA };
      });
      const rows = records.map(({ stem, pooled, groupA }) => [
        String(stem),
        ordered(groupA),
        ordered(pooled),
      ]);
      const pureB = records.map(({ bOnly }) => bOnly);
      const answer = pureB.reduce((sum, count) => sum + count, 0);
      const mixedB = records.reduce((sum, { bMixed }) => sum + bMixed, 0);
      const mixedA = records.reduce((sum, { aMixed }) => sum + aMixed, 0);
      return {
        parameters: { first, rows: rows.map((row) => row.join("|")) },
        figureSpec: {
          version: "elem-1",
          kind: "table",
          headers: viewHeaders,
          align: viewAlign,
          rows,
        },
        stem: tex`학생은 모두 가 모둠과 나 모둠 중 한 모둠에 속한다. 두 모둠의 줄넘기 기록을 합친 것과 가 모둠만의 기록을 한 줄기와 잎 그림에 나타냈다. 예를 들어 $${first}\mid3$은 $${10 * first + 3}$회를 뜻하고, 잎 하나는 학생 한 명의 기록이다. 전체 학생을 기록이 작은 순서대로 한 줄에 세우되 기록이 같은 학생들의 순서는 자유롭게 정한다. 어떻게 세워도 나 모둠 학생이 서는 자리는 모두 몇 자리인가?`,
        answer,
        distractors: [1, 3, answer + mixedB, answer + mixedB + mixedA],
        solution: tex`잎 하나는 기록 하나이고, 같은 잎도 적힌 횟수만큼 센다. 같은 줄기의 같은 잎을 두 열에서 비교하여 전체 인원에서 가 모둠 인원을 빼면 그 기록을 가진 나 모둠 인원을 알 수 있다.

${records
  .map(
    ({ stem, a, mixed, b, aMixed, bMixed, bOnly }) =>
      tex`줄기 $${stem}$에서 $${10 * stem + b}$회는 전체에 $${bOnly}$명 있고 가 모둠에는 없으므로 모두 나 모둠이다. $${10 * stem + mixed}$회는 전체 $${aMixed + bMixed}$명 중 가 모둠이 $${aMixed}$명이므로 나 모둠은 $${aMixed + bMixed}-${aMixed}=${bMixed}$명이다. $${10 * stem + a}$회는 두 열에 한 번씩 있으므로 가 모둠만 해당한다.`,
  )
  .join(" ")}

기록이 같은 학생은 그 기록에 해당하는 연속된 자리 안에서 순서를 바꿀 수 있다. 두 모둠이 섞여 있으면 그 자리마다 가 모둠 학생을 세우는 순서도 가능하다. 따라서 나 모둠 학생이 반드시 서는 자리는 나 모둠만 가진 기록에서 나온다. 그 자리의 수는 $${pureB.join("+")}=${answer}$이다.`,
      };
    },
    solve(stem, _choices, figure) {
      const [keyStem, keyLeaf, example] = readNumbers(
        stem,
        /\$(\d+)\\mid(\d)\$은 \$(\d+)\$회/,
      );
      const { rows } = combinedViews.parse(figure);
      if (keyStem !== Number(rows[0][0]) || 10 * keyStem + keyLeaf !== example)
        return NaN;
      let forced = 0;
      rows.forEach(([printedStem, groupA, pooled], index) => {
        if (Number(printedStem) !== keyStem + index)
          throw Error("줄기가 크기순으로 이어지지 않습니다.");
        const totalDigits = pooled.split(" ").map(Number);
        const aDigits = groupA.split(" ").map(Number);
        if (
          [totalDigits, aDigits].some((digits) =>
            digits.some((digit, i) => i > 0 && digit < digits[i - 1]),
          )
        )
          throw Error("잎이 크기순이 아닙니다.");
        for (const digit of leafDigits) {
          const total = totalDigits.filter((value) => value === digit).length;
          const a = aDigits.filter((value) => value === digit).length;
          if (a > total)
            throw Error("가 모둠의 잎이 전체에 포함되지 않습니다.");
          if (!a) forced += total;
        }
      });
      return forced;
    },
  }),
];
