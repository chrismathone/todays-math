import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "대푯값";
const offsets = Array.from({ length: 8 }, (_, i) => i + 2);

const overlapRecords = [2, 3, 4].flatMap((shared) =>
  [2, 3, 4, 5].flatMap((left) =>
    [2, 3, 4, 5].flatMap((right) => {
      const total = left + shared + right;
      const firstCount = left + shared;
      const lastCount = shared + right;
      return offsets.flatMap((firstShift) =>
        offsets.flatMap((lastShift) => {
          const overallShift =
            (lastCount * lastShift - firstCount * firstShift) / total;
          const unweighted = lastShift - firstShift - overallShift;
          return Number.isInteger(overallShift) &&
            overallShift !== 0 &&
            overallShift > -firstShift &&
            overallShift < lastShift &&
            unweighted !== 0 &&
            unweighted !== overallShift
            ? [
                {
                  total,
                  firstCount,
                  lastCount,
                  shared,
                  firstShift,
                  lastShift,
                  overallShift,
                  unweighted,
                },
              ]
            : [];
        }),
      );
    }),
  ),
);

export const M1_CENTRAL_VALUE_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "overlap-mean-from-prefix-and-suffix",
    title: "처음과 마지막 기록의 평균으로 겹치는 부분의 평균 복원",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "평균을 각각 합으로 바꾸어 처음과 마지막에 모두 속하는 기록이 한 번 더 더해졌음을 찾아낸다.",
    make(rng) {
      const {
        total,
        firstCount,
        lastCount,
        shared,
        firstShift,
        lastShift,
        overallShift,
        unweighted,
      } = pick(rng, overlapRecords);
      const answer = intBetween(rng, 36, 62);
      const firstMean = answer - firstShift;
      const lastMean = answer + lastShift;
      const wholeMean = answer + overallShift;
      const firstSum = firstCount * firstMean;
      const lastSum = lastCount * lastMean;
      const wholeSum = total * wholeMean;
      const overlapSum = firstSum + lastSum - wholeSum;
      return {
        parameters: {
          total,
          firstCount,
          lastCount,
          wholeMean,
          firstMean,
          lastMean,
        },
        stem: `하루에 한 번씩 연속하여 $${total}$일 동안 자전거가 지나간 대수를 기록했다. 전체 기록의 평균은 $${wholeMean}$이다. 처음 $${firstCount}$일 동안의 기록의 평균은 $${firstMean}$이고 마지막 $${lastCount}$일 동안의 기록의 평균은 $${lastMean}$이다. 처음과 마지막 두 기간에 모두 포함된 날의 기록만 모으면 평균은?`,
        answer,
        distractors: [firstMean, lastMean, wholeMean, answer + unweighted],
        solution: `평균에 날수를 곱하면 그 기간의 기록의 합을 구할 수 있다. 처음 $${firstCount}$일의 합은 $${firstCount}\\times${firstMean}=${firstSum}$이고 마지막 $${lastCount}$일의 합은 $${lastCount}\\times${lastMean}=${lastSum}$이다. 전체 합은 $${total}\\times${wholeMean}=${wholeSum}$이다.\n\n두 기간의 날수를 더하면 $${firstCount + lastCount}$일로 전체 $${total}$일보다 많다. 따라서 처음과 마지막 두 기간은 중간에서 겹치고, 두 기간을 합치면 기록한 날을 모두 포함한다. 두 기간의 날수를 더한 $${firstCount}+${lastCount}=${firstCount + lastCount}$일에서 전체 $${total}$일을 빼면, 두 번 센 날이 $${firstCount + lastCount}-${total}=${shared}$일이다. 같은 이유로 두 기간의 합을 더한 뒤 전체 합을 빼면, 두 기간에 모두 포함된 날의 합은 $${firstSum}+${lastSum}-${wholeSum}=${overlapSum}$이다.\n\n두 기간에 모두 포함된 날의 평균은 이 날들의 합을 그 날수로 나눈 값이다. 따라서 구하는 평균은 $${overlapSum}\\div${shared}=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [total, wholeMean, firstCount, firstMean, lastCount, lastMean] =
        readNumbers(
          stem,
          /연속하여 \$(\d+)\$일.*전체 기록의 평균은 \$(\d+)\$이다\. 처음 \$(\d+)\$일.*평균은 \$(\d+)\$이고 마지막 \$(\d+)\$일.*평균은 \$(\d+)\$/,
        );
      // The days before the last period appear only in the first period.
      const earlierDays = total - lastCount;
      const earlierSum = total * wholeMean - lastCount * lastMean;
      return (firstCount * firstMean - earlierSum) / (firstCount - earlierDays);
    },
  }),
  nativeNumericChoice({
    key: "mode-frequency-from-median-split",
    title: "가운데 경계와 두 최빈값에서 최빈값의 횟수 복원",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "짝수 개 자료의 중앙값이 어느 두 값의 사이에 있는지로 자료를 절반씩 나누고, 동률인 두 최빈값의 횟수를 연결한다.",
    make(rng) {
      const a = intBetween(rng, 6, 25);
      const b = a + intBetween(rng, 2, 6);
      const c = b + intBetween(rng, 2, 9);
      const d = c + intBetween(rng, 2, 6);
      const center = (b + c) / 2;
      const knownCount = intBetween(rng, 2, 5);
      const answer = knownCount + intBetween(rng, 4, 8);
      const half = knownCount + answer;
      const lower = pick(rng, [
        [a, b],
        [b, a],
      ]);
      const upper = pick(rng, [
        [c, d],
        [d, c],
      ]);
      const [known, target] = pick(rng, [
        [lower, upper],
        [upper, lower],
      ]);
      const [knownMode, recordedValue] = known;
      const [targetMode] = target;
      const smallerSide = recordedValue < center;
      const pair = smallerSide ? [a, b] : [c, d];
      const modes = [knownMode, targetMode].sort((x, y) => x - y);
      const total = 2 * half;
      return {
        parameters: {
          total,
          values: [a, b, c, d],
          recordedValue,
          knownCount,
          modes,
          center,
          targetMode,
        },
        stem: `자료 $${total}$개에는 $${a},${b},${c},${d}$의 네 값이 적어도 한 번씩 나오고 그 밖의 값은 나오지 않는다. 이 중 값이 $${recordedValue}$인 자료는 $${knownCount}$개이다. 최빈값은 $${modes[0]},${modes[1]}$ 두 개뿐이고 중앙값은 $${center}$이다. 최빈값 $${targetMode}$의 출현 횟수는?`,
        answer,
        distractors: [knownCount, half, answer - 1, answer + 1],
        solution: `자료가 $${total}$개이므로 크기순으로 놓았을 때 $${total}\\div2=${half}$번째와 $${half}+1=${half + 1}$번째 값의 평균이 중앙값이다. 중앙값인 $${center}$의 위치는 두 값 $${b},${c}$ 사이이고 네 값 중 어느 것과도 같지 않으므로 가운데 두 자리의 값은 서로 다르다. 네 값이 모두 나오므로 이웃한 이 두 값 사이에 다른 값이 끼어 있을 수 없다. 따라서 가운데 두 자리의 값은 각각 $${b},${c}$이며, 실제로 $(${b}+${c})\\div2=${center}$이다.\n\n$${b}$까지의 자료는 앞의 $${half}$개이고, $${c}$부터의 자료는 뒤의 $${half}$개이다. ${smallerSide ? "앞의" : "뒤의"} $${half}$개의 값은 $${pair[0]}$ 또는 $${pair[1]}$이다. 그중 값이 $${recordedValue}$인 자료가 $${knownCount}$개이므로 값이 $${knownMode}$인 자료는 $${half}-${knownCount}=${answer}$번 나온다.\n\n두 최빈값 $${knownMode},${targetMode}$의 출현 횟수는 서로 같다. 따라서 구하는 횟수는 $${answer}$번이다.`,
      };
    },
    solve(stem) {
      const data =
        /자료 \$(\d+)\$개에는 \$(\d+),(\d+),(\d+),(\d+)\$의 네 값.*이 중 값이 \$(\d+)\$인 자료는 \$(\d+)\$개이다\. 최빈값은 \$(\d+),(\d+)\$ 두 개뿐이고 중앙값은 \$(\d+(?:\.5)?)\$이다\. 최빈값 \$(\d+)\$의 출현 횟수는\?/.exec(
          stem,
        );
      if (!data) return NaN;
      const [
        total,
        a,
        b,
        c,
        d,
        known,
        count,
        firstMode,
        secondMode,
        median,
        target,
      ] = data.slice(1).map(Number);
      const values = [a, b, c, d];
      const knownIndex = values.indexOf(known);
      const [i, j, k] = values
        .map((_, i) => i)
        .filter((index) => index !== knownIndex);
      const answers = [];
      for (let first = 1; first < total - count - 1; first++) {
        for (let second = 1; second < total - count - first; second++) {
          const counts: number[] = [];
          counts[knownIndex] = count;
          counts[i] = first;
          counts[j] = second;
          counts[k] = total - count - first - second;
          const maximum = Math.max(...counts);
          const modes = values.filter((_, i) => counts[i] === maximum);
          if (
            modes.length !== 2 ||
            modes[0] !== firstMode ||
            modes[1] !== secondMode
          )
            continue;
          const ordered = values.flatMap((value, i) =>
            Array<number>(counts[i]).fill(value),
          );
          if ((ordered[total / 2 - 1] + ordered[total / 2]) / 2 === median) {
            answers.push(counts[values.indexOf(target)]);
          }
        }
      }
      return answers.length === 1 ? answers[0] : NaN;
    },
  }),
];
