import { mark, read, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";

const tex = String.raw;
const conclusion = (value: number) => `두 수의 최대공약수는 $${value}$이다.`;

function make(a: number, b: number, c: number, n: number) {
  const first = n + a;
  const second = n + c;
  const gap = c - a;
  const remainder = first % gap;
  const common = range(1, gap).filter((d) => gap % d === 0 && first % d === 0);
  const gcd = common.at(-1)!;
  const factor = n * n + b;
  const answer = factor * gcd;
  return {
    parameters: { a, b, c, n },
    branch: gcd === 1 ? "남은 두 수는 서로소" : "남은 두 수에 공약수가 더 있음",
    content: `$P=x^3+${a}x^2+${b}x+${a * b}$, $Q=x^3+${c}x^2+${b}x+${c * b}$이다. $x=${n}$일 때 $P$와 $Q$의 값의 최대공약수를 구하시오. 두 다항식의 값을 각각 계산하지 않고, 공통인 인수를 묶은 뒤 남은 두 수의 공약수를 살펴 설명하시오.`,
    ...response(
      conclusion(answer),
      "다항식에 공통인 인수를 먼저 알아내면 대입한 두 수의 공약수를 찾기 쉽다.",
      mark(
        `$P$의 앞 두 항은 $x^2(x+${a})$, 뒤 두 항은 $${b}(x+${a})$이다. 따라서 $P=(x+${a})(x^2+${b})$이다. 같은 방법으로 $Q=(x+${c})(x^2+${b})$이다. $x=${n}$을 넣으면 공통으로 곱해진 수는 $${n}^2+${b}=${factor}$이고 남은 수는 각각 $${first}$, $${second}$이다.`,
        "두 식 중 하나를 올바르게 인수분해했다.",
        "네 항을 다른 순서로 짝지어 같은 인수분해를 얻어도 된다.",
        "같은 두 항을 공통인수라고 보고 나머지 항을 빠뜨렸다.",
      ),
      "두 수의 공약수는 두 수를 빼서 얻은 차도 나눈다.",
      mark(
        tex`$${second}-${first}=${gap}$이다. $${first}$와 $${gap}$의 공약수는 그 합인 $${second}$도 나누므로, 두 수의 공약수는 $${first}$와 $${gap}$의 공약수와 같다. $${first}=${gap}\times ${Math.floor(first / gap)}+${remainder}$이므로 $${gap}$의 약수 중 $${remainder}$를 나누는 수만 남긴다. 그 공약수는 ${common.map((v) => `$${v}$`).join(", ")}이고 가장 큰 수는 $${gcd}$이다.`,
        "두 수의 차를 구해 공약수가 그 차를 나눈다는 점을 설명했다.",
        "남은 두 수를 소인수분해하여 공통인 소인수의 지수를 비교해도 된다.",
        "두 수의 차가 두 수를 나누는지 확인하지 않고 차 자체를 최대공약수로 삼았다.",
      ),
      mark(
        tex`양의 정수를 두 수에 공통으로 곱하면, 각 소수에 대해 두 수에 들어 있는 지수가 모두 같은 만큼 늘어난다. 그러므로 최대공약수에 들어가는 작은 쪽 지수도 그만큼 늘어난다. 여기서는 두 수에 $${factor}$를 공통으로 곱했으므로 최대공약수는 $${factor}\times ${gcd}=${answer}$이다.`,
        "남은 두 수의 최대공약수에 공통으로 곱해진 수를 다시 곱했다.",
        "남은 두 수를 최대공약수로 나눈 몫은 서로소이므로 더 공통으로 곱해진 인수가 없다고 설명해도 된다.",
        "다항식에서 묶어 낸 공통인수의 값만 최대공약수로 삼았다.",
      ),
    ),
  };
}

export const groupedValueGcd = written({
  id: "reasoning-m3-medium-factor-use-grouped-value-gcd",
  grade: "중3",
  section: "인수분해의 응용",
  difficulty: "심화중",
  directSelectionOnly: true,
  prerequisites: ["m3-02-02-c3", "m1-01-03-c5"],
  title: "네 항에서 공통인수를 찾고 대입한 두 수의 최대공약수 구하기",
  insight:
    "각 식의 네 항을 묶어 공통인 이차인수를 얻고, 대입한 뒤 남은 두 수의 공약수를 그 차로 제한한다. 인수분해로 드러난 공통인수에 남은 최대공약수까지 반영한다.",
  cases: [
    [2, 3, 8, 33],
    [2, 5, 8, 38],
    [3, 2, 13, 38],
    [3, 7, 13, 44],
    [4, 3, 12, 41],
    [4, 6, 12, 46],
    [5, 4, 17, 48],
    [5, 6, 17, 52],
  ].map(([a, b, c, n]) => make(a, b, c, n)),
  inspect(content) {
    const [a, b, constant, c, repeat, other, n] = read(
      content,
      /^\$P=x\^3\+(\d+)x\^2\+(\d+)x\+(\d+)\$, \$Q=x\^3\+(\d+)x\^2\+(\d+)x\+(\d+)\$(?:이다|다)\. \$x=(\d+)\$일 때 \$P\$(?:와|과) \$Q\$의 값의 최대공약수를 구하시오\. 두 다항식의 값을 각각 계산하지 않고, 공통인 인수를 묶은 뒤 남은 두 수의 공약수를 살펴 설명하시오\.$/,
    ).map(Number);
    requireCondition(
      a < c &&
        b === repeat &&
        a * b === constant &&
        c * b === other &&
        n > 0 &&
        n <= 100,
    );
    const euclidean = (larger: number, smaller: number): number =>
      smaller === 0 ? larger : euclidean(smaller, larger % smaller);
    const p = ((n + a) * n + b) * n + constant;
    const q = ((n + c) * n + repeat) * n + other;
    const answer = euclidean(q, p);
    const residual = euclidean(n + c, n + a);
    return proof(
      conclusion(answer),
      [`$P=(x+${a})(x^2+${b})$`, `$Q=(x+${c})(x^2+${b})$`],
      [`$${n + c}-${n + a}=${c - a}$`, `가장 큰 수는 $${residual}$`],
      [tex`\times ${residual}=${answer}$`],
    );
  },
});
