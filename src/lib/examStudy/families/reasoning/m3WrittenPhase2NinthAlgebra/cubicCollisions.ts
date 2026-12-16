import { mark, read, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";

type Pair = readonly [number, number];
const tex = String.raw;
const pair = ([a, b]: Pair) => `$(${a},${b})$`;
const list = (values: readonly number[]) =>
  values.map((n) => `$${n}$`).join(", ");
const absent = "조건을 만족시키는 순서쌍은 없다.";
const finish = (pairs: readonly Pair[], values: readonly number[]) =>
  pairs.length
    ? `가능한 순서쌍은 ${pairs.map(pair).join(", ")}이고, 같아지는 값은 차례로 ${list(values)}이다.`
    : absent;

function make(k: number) {
  const limit = Math.floor(Math.sqrt((k - 1) / 3));
  const squares = range(1, limit).map((a) => 4 * k - 3 * a * a);
  const pairs = squares.flatMap((square, i) => {
    const a = i + 1;
    const b = (Math.sqrt(square) - a) / 2;
    return Number.isInteger(b) && b > a ? [[a, b] as const] : [];
  });
  const values = pairs.map(([a]) => a ** 3 - k * a);
  const answer = finish(pairs, values);
  return {
    parameters: { k },
    branch: pairs.length
      ? "서로 다른 두 쌍에서 값이 같음"
      : "모든 후보에서 값이 다름",
    content: `자연수 $n$에 대하여 $P(n)=n^3-${k}n$이다. $a<b$인 두 자연수 $a$, $b$에서 $P(a)=P(b)$가 되는 순서쌍 $(a,b)$를 모두 구하시오. 그런 쌍이 있으면 각 쌍에서 같아지는 값도 구하고, 없으면 그 이유를 설명하시오.`,
    ...response(
      answer,
      "두 입력에서 값이 같다는 것은 두 값을 뺀 결과가 영이라는 뜻이다.",
      mark(
        tex`$a^3-b^3=a^2(a-b)+ab(a-b)+b^2(a-b)$이므로 $P(a)-P(b)=(a-b)(a^2+ab+b^2-${k})$이다. $a<b$이면 $a-b\ne 0$이므로 $P(a)=P(b)$인 조건은 $a^2+ab+b^2=${k}$와 같다.`,
        "두 식을 빼고 공통인 $a-b$를 바르게 묶었다.",
        "$a^3-b^3$에 $a^2b$와 $ab^2$를 더했다 빼며 세 묶음을 만들 수도 있다.",
        "차가 영이라고 해서 두 인수가 모두 영이어야 한다고 했다.",
      ),
      "양수 조건을 이용하면 작은 입력의 범위를 제한하고 큰 입력을 복원할 수 있다.",
      mark(
        tex`$b>a>0$이므로 $ab>a^2$이고 $b^2>a^2$이다. 따라서 $3a^2<${k}$여서 $1\le a\le ${limit}$이다. 또 $4(a^2+ab+b^2)=3a^2+(2b+a)^2$이므로 $(2b+a)^2=${4 * k}-3a^2$이다. $a=1$부터 $${limit}$까지 오른쪽 값을 차례로 쓰면 ${list(squares)}이다.`,
        "$a$의 유한한 범위를 얻었거나 완전제곱을 만들어 $b$를 구할 식을 세웠다.",
        `$b^2<${k}$로 $b$의 범위를 정하여 각 $b$에서 $a^2+ab+b^2$의 값을 완전히 조사해도 된다.`,
        "작은 수 $a$의 상한만 구하고 큰 수 $b$도 같은 상한 안에 있다고 보았다.",
      ),
      mark(
        pairs.length
          ? tex`양의 제곱근을 갖는 경우에 $2b$는 그 제곱근에서 $a$를 뺀 값이다. 이를 $2$로 나누어 $a<b$인 자연수만 남기면 ${pairs.map(pair).join(", ")}이다. 이 쌍들은 제곱 등식을 만족하므로 $a^2+ab+b^2=${k}$이고 실제로 $P(a)=P(b)$이다. 각 작은 수를 대입하면 $P(a)$는 차례로 ${list(values)}이다. ${answer}`
          : `나열한 값 중 양의 정수의 제곱인 값이 없다. $2b+a$는 자연수이므로 제곱 등식을 만족시킬 수 없다. ${answer}`,
        "제곱수 후보를 찾아 자연수 조건을 확인했거나 제곱수가 없음을 밝혀 결론을 내렸다.",
        "두 입력을 원래 식에 각각 대입해 찾은 쌍의 같은 값을 확인해도 된다.",
        "제곱근이 자연수가 아닌 후보를 반올림해서 포함했다.",
      ),
    ),
  };
}

export const cubicCollisions = written({
  id: "reasoning-m3-high-factor-use-cubic-collisions",
  grade: "중3",
  section: "인수분해의 응용",
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["m3-02-02-c3", "m3-02-01-c3", "m3-01-01-c3"],
  title: "세제곱식의 값이 같아지는 서로 다른 자연수 모두 찾기",
  insight:
    "두 값의 차를 세 묶음으로 인수분해하고 양수 조건으로 탐색 범위를 제한한다. 제곱식의 후보 전체를 조사해 같은 값이 실현되는 쌍을 모두 복원한다.",
  cases: [91, 92, 133, 134, 217, 218, 259, 260].map(make),
  inspect(content) {
    const [k] = read(
      content,
      /^자연수 \$n\$에 대하여 \$P\(n\)=n\^3-(\d+)n\$(?:이다|다)\. \$a<b\$인 두 자연수 \$a\$, \$b\$에서 \$P\(a\)=P\(b\)\$가 되는 순서쌍 \$\(a,b\)\$(?:를|을) 모두 구하시오\. 그런 쌍이 있으면 각 쌍에서 같아지는 값도 구하고, 없으면 그 이유를 설명하시오\.$/,
    ).map(Number);
    requireCondition(k >= 3 && k <= 500);
    const evaluate = (n: number) => n ** 3 - k * n;
    // Once b² >= k, P(b) >= 0. Either P(a) < 0 or both
    // are in the nonnegative, strictly increasing range.
    const limit = Math.floor(Math.sqrt(k));
    const matches = range(1, limit).flatMap((a) =>
      range(a + 1, limit)
        .filter((b) => evaluate(a) === evaluate(b))
        .map((b) => [a, b] as const),
    );
    const values = matches.map(([a]) => evaluate(a));
    return proof(
      finish(matches, values),
      [`$P(a)-P(b)=(a-b)(a^2+ab+b^2-${k})$`],
      [tex`$3a^2<${k}$`, `$(2b+a)^2=${4 * k}-3a^2$`],
      matches.length
        ? [...matches.map(pair), ...values.map((n) => `$${n}$`)]
        : [absent],
    );
  },
});
