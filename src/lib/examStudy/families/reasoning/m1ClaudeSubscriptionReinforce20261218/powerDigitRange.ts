import { written } from "../foundations/shared";
import type { ReasoningCase } from "../types";
import {
  list,
  mark,
  prompt,
  proof,
  requireCondition,
  response,
  tex,
} from "./shared";

// 중1 소수와 거듭제곱 · 심화상. Two power cycles are combined into one
// residue set, then the count is reversed to the exact range of the bound m.
const question = prompt(
  tex`자연수 $n$에 대하여 $@^n+@^n$의 일의 자리 숫자를 생각한다. $1$부터 $m$까지의 자연수 $n$ 가운데 $@^n+@^n$의 일의 자리 숫자가 $@$인 것이 정확히 $@$개가 되도록 하는 자연수 $m$의 값을 모두 구하시오. 단, 거듭제곱의 일의 자리 숫자가 되풀이되는 규칙과 $m$이 그보다 작거나 클 수 없는 이유를 포함하여 답의 근거를 쓰시오.`,
);

const residueName = (r: number) => (r === 4 ? 0 : r);

/** Ones digits of base^1 … base^4, found by repeated multiplication. */
function cycle(base: number) {
  const digits: number[] = [];
  let d = 1;
  for (let i = 0; i < 4; i++) {
    d = (d * base) % 10;
    digits.push(d);
  }
  return digits;
}

function analyse(a: number, b: number, digit: number, count: number) {
  requireCondition(
    a >= 2 &&
      b >= 2 &&
      a < 10 &&
      b < 10 &&
      a !== b &&
      digit >= 0 &&
      digit <= 9 &&
      count >= 2 &&
      count <= 30,
  );
  const ca = cycle(a);
  const cb = cycle(b);
  const sums = ca.map((x, i) => x + cb[i]);
  const hits = [1, 2, 3, 4].filter((r) => sums[r - 1] % 10 === digit);
  requireCondition(hits.length > 0 && hits.length < 4);
  // Every n with a matching ones digit, in increasing order.
  const matching: number[] = [];
  for (let n = 1; matching.length < count + 1; n++)
    if (hits.includes(((n - 1) % 4) + 1)) matching.push(n);
  const kth = matching[count - 1];
  const next = matching[count];
  const answers = Array.from({ length: next - kth }, (_, i) => kth + i);
  return { ca, cb, sums, hits, kth, next, answers };
}

function powerLine(base: number, digits: readonly number[]) {
  return tex`$${base}^1=${base}$이고 $${base}^2=${base ** 2}$, $${base}^3=${base ** 3}$, $${base}^4=${base ** 4}$이므로 $${base}^n$의 일의 자리 숫자는 $n=1$, $2$, $3$, $4$일 때 차례로 ${list(digits)}이다. $${base}^5$의 일의 자리 숫자는 $${base}^4$의 일의 자리 숫자 $${digits[3]}$에 $${base}$를 곱한 값의 일의 자리이므로 다시 $${digits[0]}$이고, 그 뒤로도 같은 순서가 $4$개씩 되풀이된다.`;
}

function explain(a: number, b: number, digit: number, count: number) {
  const { ca, cb, sums, hits, kth, next, answers } = analyse(
    a,
    b,
    digit,
    count,
  );
  const residues = hits.map(residueName);
  const firstFour = [1, 2, 3, 4]
    .map((r) => tex`$${ca[r - 1]}+${cb[r - 1]}=${sums[r - 1]}$`)
    .join(", ");
  const blocks = hits.length;
  const answer = list(answers);
  return response(
    answer,
    tex`거듭제곱의 일의 자리 숫자는 바로 앞 거듭제곱의 일의 자리 숫자에 밑을 곱한 값의 일의 자리 숫자로 정해진다. 그래서 앞에서 나온 일의 자리 숫자가 다시 나오면 그 뒤의 숫자도 같은 순서로 되풀이된다.`,
    mark(
      `${powerLine(a, ca)} 같은 방법으로 ${powerLine(b, cb)}`,
      tex`두 거듭제곱 중 하나의 일의 자리 숫자가 $4$개씩 되풀이됨을 바르게 밝혔다.`,
      tex`$n$을 $1$부터 $8$까지 넣어 일의 자리 숫자를 표로 만들고 되풀이를 확인해도 된다.`,
      tex`$${a}^n+${b}^n$의 일의 자리 숫자를 $${a + b}$의 거듭제곱의 일의 자리 숫자로 바꾸어 생각한다.`,
    ),
    mark(
      tex`따라서 $n$을 $4$로 나눈 나머지가 $1$, $2$, $3$, $0$일 때 두 일의 자리 숫자의 합은 차례로 ${firstFour}이고, $${a}^n+${b}^n$의 일의 자리 숫자는 각 합의 일의 자리 숫자이다. 일의 자리 숫자가 $${digit}$인 것은 $n$을 $4$로 나눈 나머지가 ${list(residues)}인 경우뿐이므로 연속한 자연수 $4$개마다 조건에 맞는 $n$이 정확히 $${blocks}$개씩 있다.`,
      tex`나머지에 따른 일의 자리 숫자 중 일부만 옳거나, 조건에 맞는 나머지를 하나 빠뜨렸다.`,
      tex`조건에 맞는 $n$을 작은 것부터 직접 나열하여 간격이 되풀이됨을 보여도 된다.`,
      tex`두 거듭제곱의 일의 자리 숫자를 더한 뒤 그 합 전체를 일의 자리 숫자로 본다.`,
    ),
    tex`조건에 맞는 $n$을 작은 것부터 늘어놓으면 ${list(answersHead(hits, count + 1))}이다.`,
    mark(
      tex`조건에 맞는 $n$ 가운데 $${count}$번째 수는 $${kth}$이고 $${count + 1}$번째 수는 $${next}$이다. $m$이 $${kth}$보다 작으면 $${count}$번째 수가 포함되지 않아 개수가 $${count}$보다 작고, $m$이 $${next}$ 이상이면 $${next}$까지 포함되어 개수가 $${count + 1}$ 이상이다. 따라서 $${kth}\le m<${next}$이어야 하고, 이 범위의 자연수는 모두 조건에 맞는 $n$을 정확히 $${count}$개 포함한다.`,
      tex`$${count}$번째 수나 $${count + 1}$번째 수 중 하나만 바르게 찾았거나, 범위의 한쪽 끝을 잘못 포함했다.`,
      tex`$m$에 범위 근처의 값을 하나씩 넣어 개수를 세어 경계를 확인해도 된다.`,
      tex`$${count}$번째 수 하나만 답으로 쓰고 그 뒤의 자연수도 같은 개수를 가짐을 놓친다.`,
    ),
    tex`따라서 $m$의 값은 ${answer}이다.`,
  );
}

function answersHead(hits: readonly number[], size: number) {
  const out: number[] = [];
  for (let n = 1; out.length < size; n++)
    if (hits.includes(((n - 1) % 4) + 1)) out.push(n);
  return out;
}

const editions: readonly (readonly [number, number, number, number, string])[] =
  [
    [2, 3, 5, 11, "홀수 번째만 맞는 경우"],
    [3, 7, 8, 6, "네 번에 한 번 맞는 경우"],
    [2, 7, 1, 5, "네 번에 한 번 맞는 경우"],
    [4, 8, 2, 9, "네 번에 두 번 이웃하여 맞는 경우"],
  ];

const cases: ReasoningCase[] = editions.map(([a, b, digit, count, branch]) => ({
  parameters: { a, b, digit, count },
  branch,
  content: question.print([a, b, a, b, digit, count]),
  ...explain(a, b, digit, count),
}));

export const powerDigitRange = written({
  id: "reasoning-m1-csr1218-power-digit-count-range",
  grade: "중1",
  section: "소수와 거듭제곱",
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["e3-2-2-3-c1"],
  title: "두 거듭제곱의 일의 자리 주기로 범위의 끝 거꾸로 찾기",
  insight:
    "두 밑의 일의 자리 숫자가 각각 되풀이되는 규칙을 찾아 합의 일의 자리 숫자를 나머지별로 정리하고, 조건에 맞는 수의 개수가 정확히 주어진 값이 되는 범위의 양 끝을 거꾸로 결정해야 한다. 한 값만 찾으면 다음 수가 나오기 전까지 같은 개수가 유지된다는 완전성을 놓친다.",
  cases,
  inspect(content) {
    const [a, b, a2, b2, digit, count] = question.parse(content);
    requireCondition(
      a === a2 && b === b2 && a >= 2 && b >= 2 && count >= 1 && count <= 30,
    );
    // Independent check: build each power's ones digit by direct repeated
    // multiplication for every n, then try every bound m one at a time.
    const ones = (base: number, n: number) => {
      let d = 1;
      for (let i = 0; i < n; i++) d = (d * base) % 10;
      return d;
    };
    const hit = (n: number) => (ones(a, n) + ones(b, n)) % 10 === digit;
    const answers: number[] = [];
    let seen = 0;
    for (let m = 1; m <= 200; m++) {
      if (hit(m)) seen++;
      if (seen === count) answers.push(m);
    }
    requireCondition(answers.length > 0 && seen > count);
    const kth = answers[0];
    const next = answers[answers.length - 1] + 1;
    requireCondition(hit(kth) && hit(next));
    return proof(
      list(answers),
      [`$${a}^4=${a ** 4}$`, `$${b}^4=${b ** 4}$`],
      [`$${ones(a, 1)}+${ones(b, 1)}=${ones(a, 1) + ones(b, 1)}$`],
      [`$${kth}\\le m<${next}$`],
    );
  },
});
