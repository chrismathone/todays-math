import { intBetween, pick } from "@/lib/elementary/rng";
import { pickDistinct } from "@/lib/middle/m1Shared";
import { eulReul, eunNeun, iGa } from "@/lib/middle/m2Josa";
import { nativeNumericChoice } from "./shared";

const tex = String.raw;
const section = "순환소수";

function repeatedDecimal(block: string) {
  return tex`0.\dot{${block[0]}}${block.slice(1, -1)}\dot{${block.at(-1)}}`;
}

const offsetsByRemainder = [
  [0],
  [0, 1, 2, 3, 4, 5],
  [0, 2, 4],
  [0, 3],
  [0, 2, 4],
  [0, 1, 2, 3, 4, 5],
];

export const M2_REPEATING_DECIMALS_LOWER_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "stride-selects-repeating-digit-positions",
    title: "일정한 간격으로 숫자를 뽑을 때 닿는 자리 고르기",
    grade: "중2",
    section,
    difficulty: "심화하",
    directSelectionOnly: true,
    basis:
      "간격이 같아도 순환마디 길이로 나눈 나머지에 따라 뽑히는 자리의 범위가 달라짐을 이용한다. 나와야 하는 숫자와 나오면 안 되는 숫자를 함께 확인한다.",
    make(rng) {
      const digits = pickDistinct(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9], 6);
      const block = digits.join("");
      const required = pick(rng, [2, 3]);
      const excluded = 5 - required;
      const first = intBetween(rng, 17, 78);
      const last = first + 5;
      const gaps = Array.from({ length: 6 }, (_, i) => first + i);
      const has = (position: number, gap: number) =>
        offsetsByRemainder[gap % 6].includes(position);
      const valid = gaps.filter(
        (gap) => has(required, gap) && !has(excluded, gap),
      );
      const sum = (values: number[]) =>
        values.reduce((total, n) => total + n, 0);
      const answer = sum(valid);
      return {
        parameters: { block, required, excluded, first },
        stem: tex`순환소수 $${repeatedDecimal(block)}$에서 소수점 아래 첫째 자리 숫자를 먼저 뽑는다. 그다음부터는 직전에 뽑은 자리보다 오른쪽으로 $k$칸 떨어진 자리의 숫자를 하나씩 끝없이 뽑는다. $${first}$ 이상 $${last}$ 이하인 자연수 $k$ 중 뽑은 숫자에 $${digits[required]}$${eunNeun(digits[required])} 들어 있고 $${digits[excluded]}$${eunNeun(digits[excluded])} 들어 있지 않게 하는 모든 $k$의 값의 합은?`,
        answer,
        distractors: [
          sum(gaps.filter((gap) => has(required, gap))),
          sum(gaps.filter((gap) => !has(excluded, gap))),
          sum(gaps.filter((gap) => has(excluded, gap) && !has(required, gap))),
          gaps.find((gap) => gap % 6 === 0)!,
        ],
        solution: tex`순환마디가 여섯 자리이므로 오른쪽으로 여섯 칸 옮기면 같은 숫자에 놓인다. 따라서 $k$를 $6$으로 나눈 나머지만큼 순환마디 안에서 옮기면 된다. 끝을 지나면 첫 자리부터 다시 센다.

첫 자리에서 출발할 때 나머지가 $0$이면 첫 자리만 뽑는다. $1$ 또는 $5$이면 한 자리씩 앞으로 또는 뒤로 움직이는 것과 같아 여섯 자리 모두를 뽑는다. $2$ 또는 $4$이면 두 자리씩 앞으로 또는 뒤로 움직이는 것과 같아 첫째, 셋째, 다섯째 자리만 뽑는다. $3$이면 첫째 자리와 넷째 자리만 번갈아 뽑는다.

$${digits[required]}$${eunNeun(digits[required])} 순환마디의 $${required + 1}$번째이고 $${digits[excluded]}$${eunNeun(digits[excluded])} $${excluded + 1}$번째이다. 두 숫자에 관한 조건을 함께 만족하려면 $k$를 $6$으로 나눈 나머지가 ${required === 2 ? "$2$ 또는 $4$" : "$3$"}이어야 한다. 주어진 범위에서 이에 맞는 $k$의 값은 $${valid.join(", ")}$이므로 구하는 합은 $${valid.length === 1 ? answer : `${valid.join("+")}=${answer}`}$이다.`,
      };
    },
    solve(stem) {
      const fields =
        /0\.\\dot\{(\d)\}(\d{4})\\dot\{(\d)\}.*\$(\d+)\$ 이상 \$(\d+)\$ 이하인 자연수 \$k\$ 중 뽑은 숫자에 \$(\d)\$[은는] 들어 있고 \$(\d)\$[은는] 들어 있지 않게/.exec(
          stem,
        );
      if (!fields) return NaN;
      const [, head, middle, end, min, max, required, excluded] = fields;
      const block = head + middle + end;
      let total = 0;
      for (let k = Number(min); k <= Number(max); k++) {
        const selected = new Set(
          Array.from({ length: 6 }, (_, step) => block[(step * k) % 6]),
        );
        if (selected.has(required) && !selected.has(excluded)) total += k;
      }
      return total;
    },
  }),
  nativeNumericChoice({
    key: "fewest-decimal-places-after-cross-block-rounding",
    title: "순환마디 경계를 넘는 받아올림 뒤 필요한 자릿수 찾기",
    grade: "중2",
    section,
    difficulty: "심화하",
    directSelectionOnly: true,
    basis:
      "반올림할 자리의 위치를 순환마디에서 찾고, 연속하는 9가 앞 마디 끝까지 이어질 때 마지막으로 바뀌는 자리를 판단한다.",
    make(rng) {
      const head = intBetween(rng, 2, 3);
      const tail = pick(
        rng,
        [1, 2, 3].filter((length) => length !== head),
      );
      const roundingDigit = intBetween(rng, 5, 8);
      const changedDigit = intBetween(rng, 1, 8);
      const middle = pick(rng, ["", String(intBetween(rng, 0, 8))]);
      const block =
        "9".repeat(head) +
        roundingDigit +
        middle +
        changedDigit +
        "9".repeat(tail);
      const repeats = intBetween(rng, 2, 11);
      const places = repeats * block.length + head;
      const carry = head + tail;
      const answer = places - carry;
      return {
        parameters: { block, places },
        stem: tex`순환소수 $${repeatedDecimal(block)}$${eulReul(Number(block.at(-1)))} 반올림하여 소수점 아래 $${places}$자리까지 나타냈다. 처음 순환소수를 다시 반올림하여 같은 값을 얻으려면 소수점 아래 몇 자리까지 나타내면 되는가? 가장 작은 자릿수를 구하시오. 오른쪽 끝에 붙은 $0$의 개수가 달라도 값이 같으면 같은 수로 본다.`,
        answer,
        distractors: [places, places - head, places - tail, answer - 1],
        solution: tex`순환마디는 $${block.length}$자리이다. $${places}=${block.length}\times${repeats}+${head}$이므로 남겨 두는 마지막 자리는 온전한 순환마디가 $${repeats}$번 나온 뒤 마디의 $${head}$번째 자리이다. 그다음 숫자가 $${roundingDigit}$이므로 마지막 자리를 올려야 한다.

마지막 자리까지 이어진 $9$는 지금 마디의 앞쪽 $${head}$개와 바로 앞 마디의 끝쪽 $${tail}$개로, 모두 $${head}+${tail}=${carry}$개이다. 받아올림을 하면 이 자리들이 모두 $0$이 되고, 그 왼쪽의 $${changedDigit}$만 $${changedDigit + 1}$로 바뀐다. 따라서 결과에서 오른쪽 끝의 $0$을 빼면 소수점 아래 $${places}-${carry}=${answer}$자리가 남는다.

처음 순환소수를 소수점 아래 $${answer}$자리까지 바로 반올림해도 그다음 숫자가 $9$이므로 같은 자리의 $${changedDigit}$${iGa(changedDigit)} $${changedDigit + 1}$로 바뀐다. 결과의 $${answer}$번째 숫자가 $0$이 아니므로 더 적은 자릿수로는 같은 값을 나타낼 수 없다.`,
      };
    },
    solve(stem) {
      const fields =
        /0\.\\dot\{(\d)\}(\d+)\\dot\{(\d)\}\$[을를] 반올림하여 소수점 아래 \$(\d+)\$자리까지/.exec(
          stem,
        );
      if (!fields) return NaN;
      const [, head, middle, end, count] = fields;
      const block = head + middle + end;
      const places = Number(count);
      const digits = block.repeat(Math.ceil((places + 1) / block.length));
      const rounded = (k: number) =>
        BigInt(digits.slice(0, k) || "0") + BigInt(Number(digits[k]) >= 5);
      const target = rounded(places);
      for (let k = 0; k <= places; k++) {
        if (rounded(k) * BigInt(10) ** BigInt(places - k) === target) return k;
      }
      return NaN;
    },
  }),
];
