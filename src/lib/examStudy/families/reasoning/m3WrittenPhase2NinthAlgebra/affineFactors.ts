import { mark, read, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";

const tex = String.raw;
const absent = "정수 계수인 두 일차식의 곱으로 인수분해할 수 없다.";
const factors = (r: number, s: number, a: number, b: number) =>
  `(x+${r === 1 ? "" : r}y+${a})(x+${s}y+${b})`;
const finish = (r: number, s: number, a: number, b: number) =>
  `인수분해한 식은 $${factors(r, s, a, b)}$이다.`;

function make(r: number, s: number, a: number, b: number, shift: number) {
  const sum = r + s;
  const product = r * s;
  const alongX = a + b;
  const alongY = s * a + r * b;
  const constant = a * b + shift;
  const possible = shift === 0;
  const answer = possible ? finish(r, s, a, b) : absent;
  return {
    parameters: { sum, product, alongX, alongY, constant },
    branch: possible ? "세 차수 모두 일치" : "상수항 불일치",
    content: `두 문자 $x$, $y$로 이루어진 다항식 $x^2+${sum}xy+${product}y^2+${alongX}x+${alongY}y+${constant}$를 정수 계수인 두 일차식의 곱으로 인수분해하시오. 가능하지 않으면 그 이유를 설명하시오.`,
    ...response(
      answer,
      "두 일차식을 곱할 때 이차항은 각 인수의 문자 부분에서 나온다.",
      mark(
        tex`$x^2$의 계수가 $1$이므로 두 일차식에서 $x$의 계수는 모두 $1$이거나 모두 $-1$이다. 모두 $-1$이면 두 일차식의 부호를 함께 바꾼다. 따라서 $(x+ry+a)(x+sy+b)$로 놓을 수 있다. $xy$, $y^2$의 계수에서 $r+s=${sum}$, $rs=${product}$이다. 합과 곱이 양수이므로 $r,s$는 모두 양수이다. $(s-r)^2=(r+s)^2-4rs=${(s - r) ** 2}$이고 두 인수의 순서를 필요하면 바꾸어 $r\le s$로 놓을 수 있으므로 $r=${r}$, $s=${s}$로 정해진다.`,
        "두 일차식의 $x$의 계수를 정하고 $r+s$ 또는 $rs$를 정확히 구했다.",
        "$rs$의 양의 약수 쌍을 빠짐없이 대조해 $r,s$를 얻어도 된다.",
        "$x$의 계수를 모두 $1$로 정할 수 있는 이유 없이 한 괄호의 부호만 바꾸었다.",
      ),
      "각 인수의 문자 부분이 정해지면 일차항에서 두 상수의 관계를 얻을 수 있다.",
      mark(
        tex`일차항의 계수는 각각 $a+b$와 $sa+rb$이다. 따라서 $a+b=${alongX}$이고 $${s}a+${r}b=${alongY}$이다. 둘째 식에서 첫째 식의 $${r}$배를 빼면 $${s - r}a=${alongY - r * alongX}$이다. 따라서 $a=${a}$, $b=${b}$이다. $r$과 $s$가 서로 다르므로 두 일차항을 만족하는 다른 상수 쌍은 없다.`,
        "$a+b$와 $sa+rb$를 각각 일차항의 계수에 맞추었다.",
        `$b=${alongX}-a$를 $y$의 계수에 대입해도 된다.`,
        "$y$의 계수에 들어가는 두 곱을 같은 괄호 안의 수끼리 곱했다.",
      ),
      mark(
        tex`두 일차식의 상수항의 곱은 $ab=${a}\times ${b}=${a * b}$이다. ${
          possible
            ? `주어진 상수항과 같으며 일차항과 이차항의 계수도 앞에서 모두 일치함을 확인했다. ${answer}`
            : `주어진 상수항 $${constant}$와 다르다. 앞의 계수가 두 일차식을 정했으므로 상수항만 달리 맞출 수 없다. ${answer}`
        }`,
        "구한 두 일차식의 상수항의 곱을 주어진 값과 비교했다.",
        "두 일차식을 전개하여 각 항의 계수가 맞는지 검사해도 된다.",
        "이차항과 일차항이 맞으므로 상수항도 맞는다고 판단했다.",
      ),
    ),
  };
}

export const affineFactors = written({
  id: "reasoning-m3-high-factoring-affine-factors",
  grade: "중3",
  section: "인수분해",
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["m3-02-01-c7", "m2-03-02-c4", "m3-01-01-c3"],
  title: "이차항과 일차항을 나누어 두 문자 일차인수 복원하기",
  insight:
    "두 문자의 이차항이 인수의 문자 부분을 정하고 두 일차항이 상수 부분을 정한다. 끝으로 상수항이 같아야 인수분해를 실현할 수 있다.",
  cases: [
    [2, 5, 4, 1],
    [3, 4, 2, 5],
    [1, 6, 3, 4],
    [2, 6, 1, 6],
  ].flatMap(([r, s, a, b]) => [make(r, s, a, b, 0), make(r, s, a, b, 2)]),
  inspect(content) {
    const [sum, product, alongX, alongY, constant] = read(
      content,
      /^두 문자 \$x\$, \$y\$(?:로|으로) 이루어진 다항식 \$x\^2\+(\d+)xy\+(\d+)y\^2\+(\d+)x\+(\d+)y\+(\d+)\$(?:를|을) 정수 계수인 두 일차식의 곱으로 인수분해하시오\. 가능하지 않으면 그 이유를 설명하시오\.$/,
    ).map(Number);
    requireCondition(sum <= 30 && alongX <= 40 && constant <= 100);
    const candidates: [number, number, number, number][] = [];
    for (const r of range(1, sum)) {
      const s = sum - r;
      if (s <= r || r * s !== product) continue;
      // The two constants have positive sum and positive product.
      for (const a of range(1, alongX - 1)) {
        const b = alongX - a;
        if (s * a + r * b === alongY) candidates.push([r, s, a, b]);
      }
    }
    requireCondition(candidates.length === 1);
    const [r, s, a, b] = candidates[0];
    return proof(
      a * b === constant ? finish(r, s, a, b) : absent,
      [`$r=${r}$`, `$s=${s}$`],
      [`$a=${a}$`, `$b=${b}$`],
      [
        tex`$ab=${a}\times ${b}=${a * b}$`,
        a * b === constant ? `$${factors(r, s, a, b)}$` : absent,
      ],
    );
  },
});
