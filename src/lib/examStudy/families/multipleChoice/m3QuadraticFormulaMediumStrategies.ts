import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const tex = String.raw;
const section = "이차방정식의 근의 공식과 응용";
const integers = (first: number, last: number) =>
  Array.from({ length: last - first + 1 }, (_, index) => first + index);

const editedCases = integers(10, 35).flatMap((root) =>
  integers(1, 5).flatMap((step) =>
    integers(step + 2, root - 2).flatMap((distance) => {
      const increase = distance ** 2 - 2 * step * root;
      const b = root - distance;
      const answer = b ** 2 - increase;
      if (increase <= 0 || answer <= 0) return [];
      const distractors = [
        (root + distance) ** 2 - increase,
        b ** 2,
        b ** 2 + increase,
        b,
      ] as const;
      return new Set([answer, ...distractors]).size === 5
        ? [{ root, step, distance, increase, b, answer, distractors }]
        : [];
    }),
  ),
);

export const M3_QUADRATIC_FORMULA_MEDIUM_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "quadratic-formula-restore-constant-from-two-edits",
    title: "두 번 고쳐 쓴 방정식의 근으로 원래 상수항 복원",
    grade: "중3",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "중근 조건으로 상수항을 없앤 뒤, 주어진 수가 큰 근인지 작은 근인지를 두 후보에서 판별한다.",
    make(rng) {
      const { root, step, distance, increase, b, answer, distractors } = pick(
        rng,
        editedCases,
      );
      const otherB = root + distance;
      const validCenter = b + step;
      const otherCenter = otherB + step;
      return {
        parameters: { root, step, increase },
        stem: tex`이차방정식 $x^2-2bx+c=0$에서 $b$, $c$는 상수이다. 원래 식에서 상수항만 $${increase}$만큼 늘려 만든 방정식은 중근을 갖는다. 원래 식에서 $x$의 계수만 $${2 * step}$만큼 줄여 만든 방정식은 서로 다른 두 실근을 갖고, 그중 큰 근이 $${root}$이다. 원래 식의 상수항 $c$의 값을 구하시오.`,
        answer,
        distractors,
        solution: tex`상수항만 $${increase}$만큼 늘린 식은 $x^2-2bx+c+${increase}=0$이다. 완전제곱식으로 정리하면 $(x-b)^2=b^2-c-${increase}$이다. 이 식이 중근을 가지려면 오른쪽이 $0$이어야 하므로 $c=b^2-${increase}$이다.

$x$의 계수만 $${2 * step}$만큼 줄인 식은 $x^2-2(b+${step})x+c=0$이다. 이 식에 $x=${root}$를 대입하고 $c=b^2-${increase}$를 쓰면 $${root ** 2}-${2 * root}(b+${step})+b^2-${increase}=0$이다. 정리하면 $(b-${root})^2=${2 * root * step}+${increase}=${distance ** 2}$이므로 $b=${b}$ 또는 $b=${otherB}$이다.

$x$의 계수를 줄인 식에 근의 공식을 적용하면 $x=b+${step}\pm\sqrt{(b+${step})^2-c}$이다. 서로 다른 두 실근 중 큰 근은 두 근의 가운데인 $b+${step}$보다 커야 한다. $b=${b}$일 때 가운데는 $${validCenter}$이므로 $${root}$가 큰 근이다. $b=${otherB}$일 때 가운데는 $${otherCenter}$이므로 $${root}$는 작은 근이다. 따라서 $b=${b}$이고 원래 상수항은 $c=${b}^2-${increase}=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [increase, decrease, root] = readNumbers(
        stem,
        /상수항만 \$(\d+)\$만큼.*계수만 \$(\d+)\$만큼.*큰 근이 \$(\d+)\$/,
      );
      // Reflect the stated root about the midpoint of the second
      // equation, then check the double-root condition for the first.
      const distance = Math.ceil(Math.sqrt(increase + decrease * root));
      const found = integers(root - distance, root + distance).filter((b) => {
        const linear = 2 * b + decrease;
        const other = linear - root;
        const c = root * other;
        return other < root && (2 * b) ** 2 === 4 * (c + increase);
      });
      return found.length === 1 ? root * (2 * found[0] + decrease - root) : NaN;
    },
  }),
  nativeNumericChoice({
    key: "quadratic-formula-absolute-equation-integer-sum",
    title: "절댓값 방정식의 실제 두 근 사이에 놓인 정수",
    grade: "중3",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "절댓값의 두 경우를 근의 공식으로 풀고, 우변의 부호를 만족하는 근만 남겨 인접한 완전제곱으로 정수 범위를 판정한다.",
    make(rng) {
      const a = intBetween(rng, 2, 5);
      const q = a + intBetween(rng, 2, 7);
      const increase = intBetween(rng, 1, 2 * a - 1);
      const h = intBetween(rng, 7, 19);
      const constant = q ** 2 - a ** 2;
      const lowSquare = q ** 2 - increase;
      const highSquare = q ** 2 + increase;
      const first = h - a + q;
      const last = h + a + q;
      const count = last - first + 1;
      const answer = count * (h + q);

      return {
        parameters: { a, h, constant, increase },
        stem: tex`방정식 $\left|(x-${h})^2-${constant}\right|=${2 * a}(x-${h})+${increase}$을 만족하는 두 실수를 각각 $u$, $v$라 하자. $u<v$일 때, $u$보다 크고 $v$보다 작은 모든 정수의 합을 구하시오.`,
        answer,
        distractors: [
          answer - first,
          answer + last + 1,
          count * q,
          (2 * q + 1) * (h + a),
        ],
        solution: tex`$t=x-${h}$라 하면 원래 식은 $|t^2-${constant}|=${2 * a}t+${increase}$이다. 왼쪽은 음수가 아니므로 $t\ge -\dfrac{${increase}}{${2 * a}}$여야 한다. 이 조건에서 $t^2-${constant}=${2 * a}t+${increase}$ 또는 $t^2-${constant}=-(${2 * a}t+${increase})$이면 원래 식도 성립한다.

이를 정리하면 $t^2-${2 * a}t-${constant + increase}=0$ 또는 $t^2+${2 * a}t-${constant - increase}=0$이다. 근의 공식으로 첫째 식의 근은 $t=${a}\pm\sqrt{${a ** 2}+${constant + increase}}=${a}\pm\sqrt{${highSquare}}$이고, 둘째 식의 근은 $t=-${a}\pm\sqrt{${a ** 2}+${constant - increase}}=-${a}\pm\sqrt{${lowSquare}}$이다.

$${(q - 1) ** 2}<${lowSquare}<${q ** 2}<${highSquare}<${(q + 1) ** 2}$이므로 $${q - 1}<\sqrt{${lowSquare}}<${q}$이고 $${q}<\sqrt{${highSquare}}<${q + 1}$이다. 두 식에서 제곱근을 뺀 근은 모두 $-1$보다 작고, $-\dfrac{${increase}}{${2 * a}}>-1$이므로 조건을 만족하지 않는다. 제곱근을 더한 근은 모두 양수이므로 조건을 만족한다. $${a}+\sqrt{${highSquare}}$가 $-${a}+\sqrt{${lowSquare}}$보다 크다.

$x=t+${h}$이므로 작은 근은 $u=${h - a}+\sqrt{${lowSquare}}$, 큰 근은 $v=${h + a}+\sqrt{${highSquare}}$이다. 앞의 제곱근 범위를 이용하면 $${first - 1}<u<${first}$, $${last}<v<${last + 1}$을 얻는다. 두 근 사이의 정수는 $${first}$부터 $${last}$까지 $${count}$개이다. 처음과 끝의 평균이 $\dfrac{${first}+${last}}2=${h + q}$이므로 그 합은 $${count}\times ${h + q}=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [h, constant, linear, increase] = readNumbers(
        stem,
        /\(x-(\d+)\)\^2-(\d+)\\right\|=(\d+)\(x-\d+\)\+(\d+)/,
      );
      // The quadratic terms dominate past this bound. Between the two
      // positive branch roots, the absolute value is strictly below the line.
      const bound = linear + constant + increase + 1;
      return integers(0, bound)
        .filter((t) => Math.abs(t ** 2 - constant) < linear * t + increase)
        .reduce((sum, t) => sum + h + t, 0);
    },
  }),
];
