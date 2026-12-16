import { divisors, gcd, lcm } from "@/lib/elementary/math";
import { intBetween, pick } from "@/lib/elementary/rng";
import { factorTex } from "@/lib/middle/m1Top";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "최대공약수와 최소공배수의 활용";
const tex = String.raw;

export const M1_GCD_LCM_APPLICATION_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "reduce-common-divisor-by-divider",
    title: "두 신호 횟수의 최대공약수가 달라지도록 한쪽 조정하기",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "한 수를 약수로 나눌 때 공통 소인수의 작은 지수가 언제 바뀌는지 거꾸로 판단한다.",
    make(rng) {
      const p = pick(rng, [2, 3]);
      const q = pick(rng, [5, 7]);
      const drop = intBetween(rng, 1, 2);
      const shared = drop + intBetween(rng, 1, 3);
      const extra = intBetween(rng, 2, 3);
      const qPower = intBetween(rng, 1, 2);
      const firstPower = shared + extra;
      const first = p ** firstPower * q ** qPower;
      const second = p ** shared * q ** (qPower + 1);
      const target = p ** (shared - drop) * q ** qPower;
      const answer = p ** (extra + drop);
      return {
        parameters: { first, second, target },
        stem: tex`가 장치가 보낸 신호는 $${first}$회, 나 장치가 보낸 신호는 $${second}$회이다. 가 장치의 신호 횟수만 처음의 $\dfrac{1}{k}$로 줄이려 한다. $k$와 조정 뒤의 신호 횟수는 모두 자연수이다. 두 장치의 신호 횟수의 최대공약수가 $${target}$이 되도록 하는 $k$의 값은?`,
        answer,
        distractors: [
          p ** drop,
          p ** (extra + drop - 1),
          p ** (extra + drop + 1),
          answer * q,
        ],
        solution: tex`처음 신호 횟수를 소인수분해하면 가는 $${first}=${factorTex(first)}$, 나는 $${second}=${factorTex(second)}$이다. 가의 횟수를 $k$로 나눈 값이 자연수이므로 $k$는 $${first}$의 약수이다. 목표로 하는 최대공약수의 소인수분해는 $${target}=${factorTex(target)}$이다.

공통인 소인수의 지수 중 작은 것을 택해 최대공약수를 구한다. 소인수 $${q}$의 지수는 처음에 가에서 $${qPower}$, 나에서 $${qPower + 1}$이다. 최대공약수에도 $${q}$의 지수가 $${qPower}$여야 하므로 가의 횟수에서 이 지수는 줄어들면 안 된다. 소인수 $${p}$의 지수는 나에서 $${shared}$이고 그대로이다. 목표 지수는 $${shared - drop}$로 이보다 작다. 따라서 조정 뒤 가의 횟수에서 $${p}$의 지수가 $${shared - drop}$여야 한다.

처음 가의 횟수에서 $${p}$의 지수는 $${firstPower}$이므로 $k$의 소인수분해에서 $${p}$의 지수는 $${firstPower}-${shared - drop}=${extra + drop}$이다. 따라서 $k=${p}^{${extra + drop}}=${answer}$이다. 이 수로 나누면 가의 횟수는 $${first / answer}=${factorTex(first / answer)}$가 되며, 나의 횟수와의 최대공약수는 실제로 $${target}$이다.`,
      };
    },
    solve(stem) {
      const [first, second, target] = readNumbers(
        stem,
        /보낸 신호는 \$(\d+)\$회, 나 장치가 보낸 신호는 \$(\d+)\$회.*최대공약수가 \$(\d+)\$/,
      );
      const matches = divisors(first).filter(
        (divider) => gcd(first / divider, second) === target,
      );
      return matches.length === 1 ? matches[0] : NaN;
    },
  }),
  nativeNumericChoice({
    key: "exclude-calibration-from-common-signals",
    title: "겹치는 두 신호에서 보정 신호를 빼고 횟수 세기",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "전체 동시 신호와 보정 신호가 섞인 동시 신호의 반복 간격을 각각 공배수로 구해 구간에서 뺀다.",
    make(rng) {
      const ratio = pick(rng, [4, 6, 8, 9, 10]);
      const unit = intBetween(rng, 2, 5);
      const periodA = (ratio + 1) * unit;
      const periodB = ratio * unit;
      const sharedFactor = ratio % 2 === 0 ? 2 : 3;
      const skip = pick(
        rng,
        [2, 3, 4, 5].filter((value) => gcd(value, ratio / sharedFactor) === 1),
      );
      const marked = sharedFactor * skip;
      const common = lcm(periodA, periodB);
      const blocked = lcm(marked * periodA, periodB);
      const groupsBefore = intBetween(rng, 1, 3);
      const excluded = intBetween(rng, 2, 4);
      const firstIndex = groupsBefore * skip + 1;
      const lastIndex = firstIndex + excluded * skip;
      const start = firstIndex * common;
      const end = lastIndex * common;
      const simultaneous = lastIndex - firstIndex + 1;
      const answer = simultaneous - excluded;
      return {
        parameters: { periodA, periodB, marked, start, end },
        stem: tex`기계 두 대를 동시에 켰다. 가 기계는 켠 뒤부터 $${periodA}$초마다, 나 기계는 $${periodB}$초마다 신호를 보낸다. 켜는 순간에는 신호를 보내지 않는다. 가 기계가 보낸 신호 중 $${marked}$번째, $${2 * marked}$번째, $${3 * marked}$번째와 같이 순번이 $${marked}$의 배수인 신호는 보정 신호이다. 가의 나머지 신호와 나의 모든 신호는 측정 신호이다. 켠 뒤 $${start}$초부터 $${end}$초까지 두 기계가 측정 신호를 동시에 보낸 시각은 몇 번인가? 구간의 양 끝 시각도 포함한다.`,
        answer,
        distractors: [answer - 2, simultaneous, simultaneous + 1, excluded],
        solution: tex`가와 나가 동시에 신호를 보내는 시각은 켠 뒤 두 신호 간격의 공배수에 해당하는 초만큼 지난 시각이다. $${periodA}=${factorTex(periodA)}$, $${periodB}=${factorTex(periodB)}$이므로 최소공배수는 $${common}$이다. $${start}=${common}\times${firstIndex}$이고 $${end}=${common}\times${lastIndex}$이다. 따라서 양 끝을 포함해 이 구간에서 두 신호가 함께 나오는 시각은 $${lastIndex}-${firstIndex}+1=${simultaneous}$번이다.

이 가운데 가가 보정 신호를 보내는 때를 빼야 한다. 가는 자기 신호를 $${marked}$번 보낼 때마다 보정 신호를 보내므로 그 간격은 $${marked}\times${periodA}=${marked * periodA}$초이다. $${marked * periodA}=${factorTex(marked * periodA)}$이므로 가의 보정 신호 간격과 나의 신호 간격의 최소공배수는 $${blocked}$이다. 두 신호가 함께 나오면서 가의 신호가 보정 신호가 되는 시각은 켠 뒤 $${blocked}$의 배수에 해당하는 초만큼 지난 시각이다.

$${blocked}\times${groupsBefore}=${blocked * groupsBefore}<${start}\leq ${blocked}\times${groupsBefore + 1}=${blocked * (groupsBefore + 1)}$이고 $${blocked}\times${groupsBefore + excluded}=${blocked * (groupsBefore + excluded)}\leq ${end}<${blocked}\times${groupsBefore + excluded + 1}=${blocked * (groupsBefore + excluded + 1)}$이다. 따라서 구간에서 제외할 시각은 $${groupsBefore + excluded}-${groupsBefore + 1}+1=${excluded}$번이다. 두 기계가 측정 신호를 동시에 보낸 시각은 $${simultaneous}-${excluded}=${answer}$번이다.`,
      };
    },
    solve(stem) {
      const [periodA, periodB, marked, start, end] = readNumbers(
        stem,
        /켠 뒤부터 \$(\d+)\$초마다, 나 기계는 \$(\d+)\$초마다.*신호 중 \$(\d+)\$번째.*켠 뒤 \$(\d+)\$초부터 \$(\d+)\$초까지/,
      );
      let count = 0;
      for (let index = 1; index * periodA <= end; index++) {
        const time = index * periodA;
        if (time >= start && time % periodB === 0 && index % marked !== 0)
          count++;
      }
      return count;
    },
  }),
];
