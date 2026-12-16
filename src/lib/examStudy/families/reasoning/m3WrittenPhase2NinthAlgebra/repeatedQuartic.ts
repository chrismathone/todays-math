import { mark, read, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";

const tex = String.raw;
const absent = "조건을 만족시키는 정수 $m$은 없다.";
const term = (n: number) => (n < 0 ? String(n) : `+${n}`);
const factor = (n: number) => `(x${term(n)})`;
const finish = (m: number, a: number, b: number) =>
  `$m=${m}$이고, 인수분해한 식은 $${factor(a)}^2${factor(b)}^2$이다.`;

function make(s: number, t: number, constant: number) {
  const cubic = 2 * s;
  const quadratic = s * s + 2 * t;
  const difference = s * s - 4 * t;
  const gap = Math.sqrt(difference);
  const a = (s - gap) / 2;
  const b = (s + gap) / 2;
  const possible =
    t * t === constant && gap > 0 && Number.isInteger(a) && Number.isInteger(b);
  const answer = possible ? finish(2 * s * t, a, b) : absent;
  const squareTest = `$t^2=${t * t}$`;
  const comparison =
    t * t !== constant
      ? `하지만 ${squareTest}이고 상수항 $${constant}$와 다르므로 어떤 $m$으로도 두 일차식의 제곱의 곱을 만들 수 없다.`
      : tex`상수항은 ${squareTest}이므로 맞다. 이제 $a+b=${s}$, $ab=${t}$여야 하므로 $(b-a)^2=(a+b)^2-4ab=${difference}$이다. `;
  return {
    parameters: { cubic, quadratic, constant },
    branch: possible
      ? "두 다른 일차인수가 각각 두 번"
      : "제곱 또는 서로 다름 조건 불충족",
    content: `다항식 $x^4+${cubic}x^3+${quadratic}x^2+mx+${constant}$가 서로 다른 두 정수 $a<b$에 대하여 $(x+a)^2(x+b)^2$로 인수분해되도록 하는 정수 $m$을 모두 구하시오. 가능하면 인수분해한 식을 쓰고, 불가능하면 그 이유를 설명하시오.`,
    ...response(
      answer,
      "두 일차식의 제곱을 곱한 식은 두 일차식의 곱 전체를 제곱한 식이다.",
      mark(
        `$(x+a)(x+b)=x^2+sx+t$로 놓으면 $s=a+b$, $t=ab$이다. 주어진 다항식이 이 이차식의 제곱이라면 $x^3$의 계수는 $2s$이고 $x^2$의 계수는 $s^2+2t$이다. 따라서 $2s=${cubic}$에서 $s=${s}$이고, $s^2+2t=${quadratic}$에서 $t=${t}$이다.`,
        "같은 두 이차식의 곱임을 밝혀 $s$ 또는 $t$를 정확히 구했다.",
        "이차식의 제곱을 한꺼번에 전개하지 않고 두 차수에 기여하는 항만 찾아도 된다.",
        "상수항의 제곱근을 양수로만 보고 $x^2$의 계수를 확인하지 않았다.",
      ),
      "이차식의 제곱이라는 조건과 두 일차인수가 서로 다르다는 조건을 모두 확인한다.",
      mark(
        t * t !== constant
          ? comparison
          : comparison +
              (difference === 0
                ? "$b-a=0$이 되어 서로 다른 두 정수라는 조건에 어긋난다."
                : !possible
                  ? "이 값은 양의 정수의 제곱이 아니므로 서로 다른 두 정수로 나눌 수 없다."
                  : tex`$b>a$이므로 $b-a=${gap}$이다. 합과 차로부터 $a=${a}$, $b=${b}$를 얻는다. 두 수의 합은 $${s}$, 곱은 $${t}$이다.`),
        "상수항 일치 여부를 확인했거나 두 정수의 차에 대한 식을 바르게 세웠다.",
        "상수항이 맞으면 $ab=t$의 모든 부호 있는 약수 쌍에서 합이 $s$인 서로 다른 두 정수를 찾아도 된다.",
        "이차식의 제곱 꼴이면 서로 다른 두 정수 일차인수가 반드시 있다고 보았다.",
      ),
      mark(
        possible
          ? `두 일차식의 곱을 제곱하면 일차항은 $2stx$이므로 $m=${2 * s * t}$이다. 이 값에서 최고차항과 나머지 계수는 앞에서 모두 일치함을 확인했다. 또 $s,t$와 양의 차 $b-a$가 정해져 다른 값은 없다. ${answer}`
          : `일차항의 계수 $m$을 바꾸어도 앞서 얻은 $s=${s}$와 $t=${t}$, 상수항 조건은 달라지지 않는다. ${answer}`,
        "일차항이 $2stx$임을 구했거나 $m$이 앞서 발견한 모순에 관여하지 않음을 설명했다.",
        "찾은 두 일차식의 제곱의 곱을 전개해서 $m$을 확인해도 된다.",
        "$m$을 조정하면 앞의 세 계수에서 생긴 모순도 없어질 수 있다고 했다.",
      ),
    ),
  };
}

export const repeatedQuartic = written({
  id: "reasoning-m3-high-factoring-repeated-quartic",
  grade: "중3",
  section: "인수분해",
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["m3-02-01-c3", "m3-02-01-c6", "m3-02-01-c5", "m3-01-01-c3"],
  title: "네 차수의 계수에서 서로 다른 두 반복 인수 판정하기",
  insight:
    "먼저 제곱을 만드는 이차식의 두 계수를 유일하게 복원하고, 상수항과 두 서로 다른 정수 일차인수의 존재 조건을 차례로 검사한다.",
  cases: [
    make(6, 5, 25),
    make(6, 5, 36),
    make(5, -6, 36),
    make(6, 9, 81),
    make(7, 10, 100),
    make(7, 11, 121),
    make(6, -7, 49),
    make(5, -8, 64),
  ],
  inspect(content) {
    const [cubic, quadratic, constant] = read(
      content,
      /^다항식 \$x\^4\+(\d+)x\^3\+(\d+)x\^2\+mx\+(\d+)\$(?:가|이) 서로 다른 두 정수 \$a<b\$에 대하여 \$\(x\+a\)\^2\(x\+b\)\^2\$(?:로|으로) 인수분해되도록 하는 정수 \$m\$(?:을|를) 모두 구하시오\. 가능하면 인수분해한 식을 쓰고, 불가능하면 그 이유를 설명하시오\.$/,
    ).map(Number);
    const limit = Math.floor(Math.sqrt(constant));
    requireCondition(limit >= 1 && limit <= 30);
    const matches: [number, number][] = [];
    for (const a of range(-constant, constant)) {
      if (a === 0) continue;
      for (const b of [-limit / a, limit / a]) {
        if (!Number.isInteger(b) || a >= b || a * a * b * b !== constant)
          continue;
        const coefficients = [a, a, b, b].reduce(
          (acc, root) => {
            const product = Array<number>(acc.length + 1).fill(0);
            acc.forEach((coefficient, i) => {
              product[i] += root * coefficient;
              product[i + 1] += coefficient;
            });
            return product;
          },
          [1],
        );
        if (coefficients[3] === cubic && coefficients[2] === quadratic)
          matches.push([a, b]);
      }
    }
    requireCondition(matches.length <= 1);
    const hit = matches[0];
    const s = cubic / 2;
    const t = (quadratic - s * s) / 2;
    return proof(
      hit ? finish(2 * (hit[0] + hit[1]) * hit[0] * hit[1], ...hit) : absent,
      [`$s=${s}$`, `$t=${t}$`],
      t * t !== constant
        ? [`$t^2=${t * t}$`, `$${constant}$`]
        : [`$(b-a)^2=(a+b)^2-4ab=${s * s - 4 * t}$`],
      hit ? [`$m=${2 * s * t}$`] : [absent],
    );
  },
});
