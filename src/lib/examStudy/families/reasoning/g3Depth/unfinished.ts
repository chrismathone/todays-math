import type { ReasoningCase } from "../types";
import { minus, plus, times } from "./shared";

// In every task at least one finished record also passes the proposed
// check. Switching the repetition rule changes the set of counterexamples.
type Clue = readonly [total: number, digits: readonly number[], reuse: boolean];
const clues: readonly Clue[] = [
  [13, [2, 3, 4, 5], false],
  [24, [3, 4, 5, 6], true],
  [14, [2, 4, 5, 6], false],
  [32, [4, 5, 7], true],
  [18, [2, 3, 4, 6, 7], false],
  [28, [3, 4, 6, 8], true],
  [22, [2, 3, 4, 6, 8], false],
  [33, [3, 5, 6, 8, 9], true],
  [21, [2, 3, 5, 6, 9], false],
  [36, [4, 5, 6, 8], true],
  [22, [3, 4, 5, 6, 7], false],
  [31, [3, 5, 6, 7, 8], true],
  [22, [2, 4, 6, 8, 9], false],
  [27, [3, 6, 8, 9], true],
  [14, [2, 3, 4, 5, 8], false],
  [43, [4, 6, 7, 9], true],
] as const;

function make([total, digits, reuse]: (typeof clues)[number]): ReasoningCase {
  const rule = reuse
    ? "같은 숫자를 여러 번 써도 됩니다"
    : "한 기록 안에서는 같은 숫자를 두 번 쓸 수 없습니다";
  const products = digits.flatMap((a) =>
    digits
      .filter((b) => (reuse ? a <= b : a < b))
      .map((b) => ({ a, b, value: a * b })),
  );
  const allowed = digits.flatMap((r) =>
    products
      .filter(
        ({ a, b, value }) =>
          value === total - r && (reuse || (r !== a && r !== b)),
      )
      .flatMap(({ a, b }) =>
        a === b
          ? [{ d: a, q: b, r }]
          : [
              { d: a, q: b, r },
              { d: b, q: a, r },
            ],
      ),
  );
  const tuple = ({ d, q, r }: (typeof allowed)[number]) =>
    `$(${d}, ${q}, ${r})$`;
  const errors = allowed
    .filter((t) => t.r >= t.d)
    .sort((a, b) => a.d - b.d || a.q - b.q);
  const correct = allowed.filter((t) => t.r < t.d);
  const first = errors[0]!,
    good = correct[0]!;
  const answer = errors.map(tuple).join(", ");
  const exclusion = products
    .filter(({ a, b, value }) => !reuse && [a, b].includes(total - value))
    .map(
      ({ a, b, value }) =>
        `${times(a, b)}에 ${total - value}를 더해도 ${total}이 되지만 ${total - value}를 두 번 쓰게 되어 뺀다. `,
    )
    .join("");
  const check = ({ d, q, r }: typeof first) => {
    const more = Math.floor(r / d),
      left = r - d * more;
    return `${tuple({ d, q, r })}에서는 ${plus(d * q, r)}이지만 ${r}에서 ${d}씩 ${more}번 더 나눌 수 있다. ${times(d, more)}, ${minus(r, d * more)}이므로 바른 몫은 ${plus(q, more)}, 나머지는 ${left}이다.`;
  };
  return {
    parameters: { total, digits, reuse },
    branch: reuse ? "reusable" : "distinct",
    content: `${total}을 나눈 기록을 만듭니다. 나누는 수, 몫, 나머지 자리에 ${digits.join(", ")} 중 하나씩을 씁니다. ${rule}. 유나는 “나누는 수와 몫을 곱한 값에 나머지를 더해 ${total}이 되면 언제나 바른 기록이야.”라고 했습니다. 유나의 확인을 통과해도 틀린 기록을 모두 찾아 위 세 자리 순서로 쓰고 그 까닭을 설명하세요.`,
    answer,
    steps: [
      `유나의 방법으로는 처음 수를 다시 만들었는지만 알 수 있다. 나머지가 나누는 수와 같거나 크면 더 나눌 수 있으므로, 계산이 끝났는지도 따로 살펴야 한다.`,
      `먼저 나머지 자리에 쓸 수를 정해 ${total}에서 뺀다. ${digits.map((r) => minus(total, r)).join(", ")}이므로 나누는 수와 몫의 곱은 이 중 하나여야 한다.`,
      `두 수를 바꾸어 곱해도 값이 같으므로 작은 수부터 놓고 ${reuse ? "같은 수를 두 번 쓰는 경우도 넣어" : "같은 수를 두 번 쓰는 경우는 빼고"} 곱을 구한다. ${products.map(({ a, b }) => times(a, b)).join(", ")}이다.`,
      `앞에서 구한 곱과 맞추고 서로 다른 두 수는 순서도 바꾸어 본다. ${exclusion}유나의 확인을 통과하는 기록은 ${allowed.map(tuple).join(", ")}이다.`,
      `이 중 나머지가 나누는 수보다 작아 이미 끝난 기록은 ${correct.map(tuple).join(", ")}이다. ${correct.map((t) => `${tuple(t)}에서는 ${plus(t.d * t.q, t.r)}이고 ${t.r}에서 ${t.d}씩 더 나눌 수 없다.`).join(" ")}`,
      ...errors.map(check),
      `따라서 처음 수만 맞고 아직 나눗셈이 끝나지 않은 기록은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `나머지로 쓸 수를 하나씩 빼서 가능한 곱 ${digits.map((r) => total - r).join(", ")}을 빠짐없이 구한다.`,
        partial: `나머지가 ${first.r}이면 곱은 ${total - first.r}여야 한다는 관계를 찾는다.`,
        alternative: `가능한 나누는 수마다 몫을 바꾸어 곱한 뒤 ${total}에 모자란 만큼을 나머지 칸에 쓸 수 있는지 조사한다.`,
        error: `${total}이 되도록 더할 수를 생각하지 않고 곱이 ${total}인 두 수만 찾는다.`,
      },
      {
        full: `숫자의 사용 규칙을 지키고 곱하는 순서도 모두 고려하여 유나의 확인을 통과하는 ${allowed.length}가지 기록을 구성한다.`,
        partial: `${tuple(first)}처럼 숫자를 알맞게 쓴 기록을 찾았으나 다른 곱이나 순서를 놓친다.`,
        alternative: `세 자리를 허용된 숫자로 직접 채워 ${total}이 되는 경우를 표에 빠짐없이 적는다.`,
        error: reuse
          ? `숫자의 반복을 막아 ${tuple(errors.find((t) => new Set([t.d, t.q, t.r]).size < 3)!)}까지 제외한다.`
          : `한 기록에 같은 숫자를 두 번 써서도 ${total}을 만들 수 있다고 보고 그런 기록까지 넣는다.`,
      },
      {
        full: `${tuple(good)}에서 나눗셈이 끝났지만 ${answer}에서는 모두 남은 수로 한 번 이상 더 나눌 수 있음을 보인다.`,
        partial: `${tuple(first)}에서 ${first.r}이 나누는 수 ${first.d}보다 작지 않다고 바르게 지적한다.`,
        alternative: `${total}을 각 기록의 첫째 수로 끝까지 나눈 뒤 바른 몫과 나머지가 적힌 값과 다른 기록만 골라낸다.`,
        error: `${tuple(first)}에서 ${plus(first.d * first.q, first.r)}이라는 이유만으로 이 기록이 맞는다고 한다.`,
      },
    ],
  };
}

export const unfinishedCases = clues.map(make);
