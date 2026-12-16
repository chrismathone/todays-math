import { divisors, gcd, lcm } from "@/lib/elementary/math";
import { intBetween, pick } from "@/lib/elementary/rng";
import { factorTex } from "@/lib/middle/m1Top";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "최대공약수와 최소공배수의 활용";
const packingRules = [
  [2, 3],
  [3, 4],
  [3, 5],
  [4, 5],
  [4, 7],
  [5, 6],
].flatMap(([red, blue]) =>
  [2, 4, 6].flatMap((redTime) =>
    [2, 4, 6].flatMap((blueTime) => {
      const periodA = red * redTime;
      const periodB = blue * blueTime;
      const shorter = Math.min(periodA, periodB);
      const common = lcm(periodA, periodB);
      const groupsPerSignal = common / shorter;
      return groupsPerSignal >= 3 && groupsPerSignal <= 12
        ? [
            {
              red,
              blue,
              redTime,
              blueTime,
              periodA,
              periodB,
              shorter,
              common,
              groupsPerSignal,
            },
          ]
        : [];
    }),
  ),
);

const scheduleRecords = Array.from({ length: 871 }, (_, i) => 30 + i).flatMap(
  (end) => {
    const candidates = divisors(end).filter(
      (count) => count >= 2 && count <= 24,
    );
    const pairs = candidates.flatMap((b, i) =>
      candidates.slice(i + 1).map((a) => ({ a, b, common: gcd(a, b) })),
    );
    if (pairs.filter(({ common }) => common === 1).length < 2) return [];
    return pairs.flatMap(({ a, b, common }) => {
      if (common !== 1 || a + b > 23) return [];
      const moments = a + b - 1;
      const matchingSum = pairs.filter((pair) => pair.a + pair.b === a + b);
      const alternatives = pairs.filter(
        (pair) => pair.common > 1 && pair.a + pair.b - pair.common === moments,
      );
      return matchingSum.length > 1 &&
        matchingSum.filter((pair) => pair.common === 1).length === 1 &&
        alternatives.length > 0
        ? [{ end, a, b, moments, matchingSum }]
        : [];
    });
  },
);

export const M1_COMMON_MULTIPLE_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "gcd-lcm-group-and-return",
    title: "가장 많이 만들 수 있는 묶음과 검사 완료 신호가 함께 울리는 횟수",
    grade: "중1",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "최대공약수로 정한 묶음마다 걸리는 검사 시간을 구하고, 두 검사가 모두 진행되는 동안의 공배수를 센다.",
    make(rng) {
      const {
        red,
        blue,
        redTime,
        blueTime,
        periodA,
        periodB,
        shorter,
        common,
        groupsPerSignal,
      } = pick(rng, packingRules);
      const rounds = intBetween(rng, 2, 5);
      const bundles =
        2 *
        (rounds * groupsPerSignal + intBetween(rng, 0, groupsPerSignal - 1));
      const allRed = bundles * red;
      const allBlue = bundles * blue;
      const end = bundles * shorter;
      const answer = Math.floor(end / common);
      return {
        parameters: { allRed, allBlue, redTime, blueTime },
        stem: `빨간 부품 $${allRed}$개와 파란 부품 $${allBlue}$개를 남김없이 사용해 같은 구성의 묶음을 최대한 많이 만들려고 한다. 모든 묶음의 빨간 부품 수는 같고 파란 부품 수도 같다. 가 검사대는 빨간 부품을 하나씩 검사하며 한 개에 $${redTime}$초가 걸린다. 나 검사대는 파란 부품을 하나씩 검사하며 한 개에 $${blueTime}$초가 걸린다. 두 검사대는 동시에 시작하여 쉬지 않고 검사한다. 각 검사대는 한 묶음에 들어갈 자기 색 부품을 모두 검사할 때마다 신호를 한 번 울리며, 맡은 부품의 검사를 모두 마친 뒤에는 신호를 울리지 않는다. 마지막 묶음의 검사를 마친 순간도 세어, 두 신호가 동시에 울리는 횟수는?`,
        answer,
        distractors: [answer - 1, answer + 1, rounds, bundles],
        solution: `묶음 수로 두 색의 부품 수를 각각 나누었을 때 나머지가 없어야 한다. 부품 수를 소인수분해하면 $${allRed}=${factorTex(allRed)}$, $${allBlue}=${factorTex(allBlue)}$이다. 공통인 소인수의 작은 지수끼리 골라 곱한 최대공약수는 $${bundles}$이다. 따라서 최대 $${bundles}$묶음을 만들 수 있고, 한 묶음에 빨간 부품은 $${allRed}\\div${bundles}=${red}$개, 파란 부품은 $${allBlue}\\div${bundles}=${blue}$개가 들어간다.\n\n신호는 가에서 $${red}\\times${redTime}=${periodA}$초마다, 나에서 $${blue}\\times${blueTime}=${periodB}$초마다 울린다. 두 신호가 함께 울리는 시각은 두 검사 시간의 공배수이다. 두 시간을 소인수분해하면 $${periodA}=${factorTex(periodA)}$, $${periodB}=${factorTex(periodB)}$이다. 각 소인수의 큰 지수를 택해 곱하면 최소공배수는 $${common}$이므로, 처음 함께 울리는 시각은 시작 후 $${common}$초이고 그 뒤에도 $${common}$초 간격이다.\n\n한 묶음 검사 시간이 더 짧은 검사대는 시작 후 $${bundles}\\times${shorter}=${end}$초에 맡은 검사를 모두 마친다. 그 순간까지 두 신호가 함께 울릴 수 있다. $${common}\\times${answer}=${common * answer}\\leq${end}$이고 $${common}\\times${answer + 1}=${common * (answer + 1)}>${end}$이므로, 두 신호가 동시에 울리는 횟수는 $${answer}$회이다.`,
      };
    },
    solve(stem) {
      const [red, blue, timeA, timeB] = readNumbers(
        stem,
        /빨간 부품 \$(\d+)\$개와 파란 부품 \$(\d+)\$개.*한 개에 \$(\d+)\$초가 걸린다\. 나 검사대는.*한 개에 \$(\d+)\$초/,
      );
      const bundles = divisors(Math.min(red, blue))
        .filter((d) => red % d === 0 && blue % d === 0)
        .at(-1)!;
      const signalsA = new Set(
        Array.from(
          { length: bundles },
          (_, i) => (i + 1) * (red / bundles) * timeA,
        ),
      );
      const signalsB = Array.from(
        { length: bundles },
        (_, i) => (i + 1) * (blue / bundles) * timeB,
      );
      return signalsB.filter((time) => signalsA.has(time)).length;
    },
  }),
  nativeNumericChoice({
    key: "gcd-lcm-hidden-schedules",
    title: "처음 다시 겹치는 시각과 신호가 기록된 횟수로 주기 복원",
    grade: "중1",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    choiceUnit: "\\,\\mathrm{s}",
    basis:
      "동시에 울린 시각을 한 번만 센 기록에서 두 장치의 신호 횟수 합을 복원하고, 처음 재회 조건을 그 횟수가 서로소라는 조건으로 바꾼다.",
    make(rng) {
      const { end, a, b, moments, matchingSum } = pick(rng, scheduleRecords);
      const answer = end / a;
      const wrongCounts = matchingSum.filter((pair) => pair.common > 1);
      const rejected = wrongCounts
        .map(
          (pair) =>
            `$(${pair.a},${pair.b})$의 두 횟수는 $${pair.common}$의 배수라서 시작 후 $${end}\\div${pair.common}=${end / pair.common}$초에도 두 신호가 함께 울린다.`,
        )
        .join(" ");
      const options = [
        ...new Set([
          end / b,
          ...wrongCounts.map((pair) => end / pair.a),
          answer - 1,
          answer + 1,
          answer + 2,
          end,
          end + 1,
        ]),
      ].filter((value) => value !== answer);
      return {
        parameters: { end, moments },
        stem: `가 장치와 나 장치는 각각 정해진 일정한 간격으로 신호를 울린다. 두 장치는 동시에 울리며 시작했고, 시작 후 $${end}$초에 처음으로 다시 함께 울렸다. 두 장치 모두 이 시각 전에 적어도 한 번씩 더 울렸고, 가 장치가 나 장치보다 더 짧은 간격으로 울린다. 시작할 때의 신호는 빼고, 처음 다시 함께 울린 순간까지 적어도 한 장치가 울린 시각을 세었더니 $${moments}$번이다. 두 장치가 함께 울린 시각은 한 번만 센다. 가 장치의 신호 간격은?`,
        answer,
        distractors: [options[0], options[1], options[2], options[3]],
        solution: `시작할 때를 제외하고 다시 함께 울릴 때까지 가와 나가 각각 울린 횟수를 $a,b$라 하자. 두 신호가 겹친 시각은 마지막 한 번뿐이고 기록에서는 그 시각을 한 번만 셌다. 따라서 $a+b-1=${moments}$에서 $a+b=${moments + 1}$이다. 가 장치가 더 짧은 간격으로 울리므로 $a>b$이고, 두 장치 모두 마지막 전에 한 번 이상 울렸으므로 $b\\geq2$이다.\n\n각 장치는 정해진 간격으로 울리고 마지막 신호가 모두 $${end}$초에 있었으므로 $a,b$는 모두 $${end}$의 약수이다. 이때 두 횟수의 공약수 중 $1$보다 큰 수가 있다면, 전체 시간을 그 공약수로 나눈 시각에도 두 장치가 각자 정해진 횟수만큼 울리게 된다. 이는 그 시각에 먼저 함께 울린다는 뜻이므로 두 횟수는 서로소여야 한다.\n\n$${end}=${factorTex(end)}$의 약수에서 합이 $${moments + 1}$이고 $a>b\\geq2$인 짝을 찾으면 $(a,b)$는 $${matchingSum.map((pair) => `(${pair.a},${pair.b})`).join(",")}$이다. ${rejected} 따라서 조건에 맞는 횟수는 $(${a},${b})$뿐이다. 가 장치는 $${end}$초 동안 $${a}$번 울렸으므로 신호 간격은 $${end}\\div${a}=${answer}\\,\\mathrm{s}$이다.`,
      };
    },
    solve(stem) {
      const [end, moments] = readNumbers(
        stem,
        /시작 후 \$(\d+)\$초에 처음으로 다시.*울린 시각을 세었더니 \$(\d+)\$번/,
      );
      const periods = divisors(end).filter((time) => time < end);
      const matches = [];
      for (const a of periods) {
        for (const b of periods) {
          if (a < b && lcm(a, b) === end && end / a + end / b - 1 === moments)
            matches.push(a);
        }
      }
      return matches.length === 1 ? matches[0] : NaN;
    },
  }),
];
