import { mark, read, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";

const tex = String.raw;
const list = (values: readonly number[]) =>
  values.map((n) => `$${n}$`).join(", ");
const finish = (hits: readonly number[]) =>
  `조건을 만족시키는 $n$은 ${list(hits)}이다.`;
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

function make(p: number, q: number, r: number) {
  const left = p + q;
  const right = q - r;
  const divisor = gcd(left, right);
  const positive = range(1, divisor).filter((n) => divisor % n === 0);
  const offsets = [...positive.map((n) => -n).reverse(), ...positive];
  const candidates = offsets.map((n) => q + n);
  const hits = candidates.filter((n) => n !== p && n !== q && n !== -r);
  const excluded = candidates.includes(p);
  const answer = finish(hits);
  return {
    parameters: { p, q, r },
    branch: excluded
      ? "약분 전에 정의되지 않는 후보 제외"
      : "약수 후보가 모두 정의됨",
    content: tex`두 분수는 차례로 $\frac{n^2-${p * p}}{(n-${p})(n-${q})}$, $\frac{n^2-${r * r}}{(n+${r})(n-${q})}$이다. 두 분수가 모두 정의되고 그 값이 각각 정수가 되는 정수 $n$을 모두 구하시오. 가능한 값을 빠짐없이 얻는 과정을 설명하시오.`,
    ...response(
      answer,
      "두 분수의 값이 정수인지 판단하기 전에 두 분모가 영이 되는 값을 확인한다.",
      mark(
        tex`분모가 $0$이 되면 안 되므로 처음부터 $n=${p}$, $n=${q}$, $n=-${r}$는 제외한다. 분자를 제곱의 차로 인수분해한다. 첫째 분자에서는 $n-${p}$, 둘째 분자에서는 $n+${r}$을 분모와 약분할 수 있다. 남은 두 분수는 각각 $\frac{n+${p}}{n-${q}}$, $\frac{n-${r}}{n-${q}}$이다.`,
        "제외할 값들을 확인했거나 두 분수 중 하나를 바르게 약분했다.",
        "두 분수의 분자와 분모를 각각 인수의 곱으로 정리한 뒤 공통인수를 표시해도 된다.",
        "약분하면 사라지는 인수가 영인 경우에도 처음 분수가 정의된다고 했다.",
      ),
      "약분한 두 분수는 분모가 같으므로 그 분모가 두 식을 언제 동시에 나누는지 조사한다.",
      mark(
        tex`분자를 공통 분모만큼 떼어 쓰면 두 분수는 차례로 $1+\frac{${left}}{n-${q}}$, $1+\frac{${right}}{n-${q}}$이다. 따라서 두 값이 모두 정수인 조건은 $n-${q}$가 $${left}$와 $${right}$를 모두 나누는 것과 같다. 두 수의 최대공약수는 $${divisor}$이므로 $n-${q}$의 가능한 값은 최대공약수의 양의 약수와 그 부호를 바꾼 수인 ${list(offsets)}이다.`,
        "두 분수를 각각 정수와 분수 꼴의 합으로 바꾸고 공약수 조건을 찾았다.",
        "양의 공약수를 두 수의 약수 목록에서 직접 구한 뒤 음수인 약수를 함께 써도 된다.",
        "$n$ 자체가 두 수를 나누어야 한다고 하거나 음의 약수를 빠뜨렸다.",
      ),
      mark(
        tex`각 수에 $${q}$를 더한 후보는 ${list(candidates)}이다. ${
          excluded
            ? `그중 $n=${p}$에서는 첫째 분모가 $0$이므로 제외한다. $n=${q}$와 $n=-${r}$는 후보에 없다.`
            : `이 후보 중 $n=${p}$, $n=${q}$, $n=-${r}$에 해당하는 값은 없다.`
        } 남은 후보에서는 처음 분수가 모두 정의되고 $n-${q}$가 나머지 분수의 두 분자를 나누므로 처음 두 분수의 값이 모두 정수이다. ${answer}`,
        "약수에서 $n$을 복원하고 원래 분모가 영인지 검사했다.",
        "최종 후보를 처음 두 분수에 직접 대입해 정수인지 확인해도 된다.",
        "약분한 식으로 후보를 얻은 뒤 처음 분모를 확인하지 않았다.",
      ),
    ),
  };
}

export const integerQuotients = written({
  id: "reasoning-m3-high-factor-use-integer-quotients",
  grade: "중3",
  section: "인수분해의 응용",
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["m3-02-02-c6", "m1-01-03-c3"],
  title: "인수분해로 두 분수가 정수가 되는 모든 입력 찾기",
  insight:
    "두 분자에서 인수를 약분하되 원래 분모가 영인 입력을 기억한다. 약분 후 두 정수 조건을 하나의 공약수 조건으로 합쳐 양수와 음수 후보를 모두 복원한다.",
  cases: [
    [6, 8, 2],
    [4, 8, 2],
    [11, 12, 9],
    [6, 12, 9],
    [8, 10, 6],
    [5, 10, 6],
    [12, 15, 6],
    [7, 15, 6],
  ].map(([p, q, r]) => make(p, q, r)),
  inspect(content) {
    const [pSquare, p, q, rSquare, r, repeated] = read(
      content,
      /^두 분수는 차례로 \$\\frac\{n\^2-(\d+)\}\{\(n-(\d+)\)\(n-(\d+)\)\}\$, \$\\frac\{n\^2-(\d+)\}\{\(n\+(\d+)\)\(n-(\d+)\)\}\$(?:이다|다)\. 두 분수가 모두 정의되고 그 값이 각각 정수가 되는 정수 \$n\$(?:을|를) 모두 구하시오\. 가능한 값을 빠짐없이 얻는 과정을 설명하시오\.$/,
    ).map(Number);
    requireCondition(
      p > 0 &&
        q > r &&
        r > 0 &&
        q !== p &&
        q === repeated &&
        q <= 30 &&
        p * p === pSquare &&
        r * r === rSquare,
    );
    // A nonzero divisor of q-r has magnitude at most q-r, so
    // every solution lies in this interval. Test the original fractions.
    const hits = range(r, 2 * q - r).filter((n) => {
      const d1 = (n - p) * (n - q);
      const d2 = (n + r) * (n - q);
      return (
        d1 !== 0 &&
        d2 !== 0 &&
        (n * n - pSquare) % d1 === 0 &&
        (n * n - rSquare) % d2 === 0
      );
    });
    return proof(
      finish(hits),
      [`$n=${p}$`, `$n=${q}$`, `$n=-${r}$`],
      [tex`$1+\frac{${p + q}}{n-${q}}$`, tex`$1+\frac{${q - r}}{n-${q}}$`],
      [finish(hits)],
    );
  },
});
