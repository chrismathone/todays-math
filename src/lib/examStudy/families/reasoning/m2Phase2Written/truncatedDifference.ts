import { mark, read, requireCondition, written } from "../foundations/shared";
import { response } from "../lessons/shared";
import { ratio } from "../m2Depth/shared";

const tex = String.raw;
const conclusion = (difference: string, smaller: number, larger: number) =>
  `정확한 차는 $${difference}$이며, 소수점 아래 $${smaller}$자리까지 남겨 구한 차는 더 작고 $${larger}$자리까지 남겨 구한 차는 더 크다.`;

function make(p: number, ab: number, q: number, cd: number) {
  const a = Math.floor(ab / 10);
  const b = ab % 10;
  const c = Math.floor(cd / 10);
  const d = cd % 10;
  const exact = 99 * (p - q) + ab - cd;
  const two = 10 * (p - q) + a - c;
  const three = 10 * two + b - d;
  const fraction = ratio(exact, 990);
  const relation = (cut: number, numerator: number) =>
    tex`D_{${cut}}${numerator > 0 ? "<" : ">"}D`;
  return {
    parameters: { p, ab, q, cd },
    branch:
      b > d
        ? "두 자리에서 작고 세 자리에서 큼"
        : "두 자리에서 크고 세 자리에서 작음",
    content: tex`$A=0.${p}\overline{${ab}}$, $B=0.${q}\overline{${cd}}$이다. 각각에서 소수점 아래 두 자리까지 남기고 나머지를 버려 뺀 값을 $D_2$, 세 자리까지 남기고 나머지를 버려 뺀 값을 $D_3$이라 한다. 두 경우 모두 $A$에서 $B$를 빼는 순서이다. 정확한 차 $A-B$를 기약분수로 구하시오. 두 값 중 어느 것이 정확한 차보다 크고 어느 것이 작은지, 버리는 부분을 근거로 설명하시오.`,
    ...response(
      conclusion(fraction, b > d ? 2 : 3, b > d ? 3 : 2),
      mark(
        tex`순환하는 부분을 각각 분수로 바꾸면 $A=\frac{${p}}{10}+\frac{${ab}}{990}$, $B=\frac{${q}}{10}+\frac{${cd}}{990}$이다. 따라서 정확한 차를 $D$라고 하면 $D=A-B=\frac{${exact}}{990}=${fraction}$이다.`,
        "두 수 중 한 수를 분수로 바르게 고쳤다.",
        "각 수에 대해 $1000$배한 식과 $10$배한 식을 빼고 공통분모에서 계산해도 된다.",
        "첫째 자리부터 순환한다고 보고 순환마디에 해당하는 분모를 $99$로 두었다.",
      ),
      `두 수를 각각 줄인 뒤 빼면, 정확한 차에서는 버린 두 부분의 차만큼이 빠진다. 버린 두 부분의 크기가 다르면 결과가 변하는 방향도 달라진다.`,
      mark(
        tex`두 자리까지 남기면 $D_2=\frac{${two}}{100}$이다. 버린 부분은 셋째 자리부터이고 각각 $${b}${a}$와 $${d}${c}$가 반복된다. $D-D_2=\frac{${10 * b + a}-(${10 * d + c})}{9900}=${ratio(exact * 10 - two * 99, 9900)}$이므로 $${relation(2, b - d)}$이다.`,
        "두 자리에서 버린 두 부분 중 어느 쪽이 큰지 올바르게 판단했으나 차에 미치는 영향은 설명하지 못했다.",
        "셋째 자리의 두 숫자를 비교하여 버린 부분의 대소를 정한 뒤, $A$와 $B$에서 무엇을 더 많이 빼는지 설명할 수 있다.",
        "두 수가 모두 작아졌으므로 두 자리에서 구한 차도 반드시 작아진다고 보았다.",
      ),
      mark(
        tex`세 자리까지 남기면 $D_3=\frac{${three}}{1000}$이다. 버린 부분은 넷째 자리부터이고 각각 $${a}${b}$와 $${c}${d}$가 반복된다. $D-D_3=\frac{${ab}-(${cd})}{99000}=${ratio(exact * 100 - three * 99, 99000)}$이므로 $${relation(3, a - c)}$이다.`,
        "세 자리에서 버린 두 부분 중 어느 쪽이 큰지 올바르게 판단했으나 차에 미치는 영향은 설명하지 못했다.",
        "넷째 자리의 두 숫자를 비교하여 버린 부분의 대소를 정한 뒤, $A$와 $B$에서 무엇을 더 많이 빼는지 설명할 수 있다.",
        "세 자리까지 남겼을 때도 두 자리까지 남겼을 때와 같은 숫자부터 버린다고 보았다.",
      ),
      "남기는 자리를 한 자리 옮기면 버리기 시작하는 숫자가 두 수에서 모두 바뀐다. 이 경우에는 버린 부분의 대소가 뒤집히므로 계산한 차가 정확한 차의 서로 다른 쪽에 놓인다.",
    ),
  };
}

export const truncatedDifference = written({
  id: "reasoning-m2-lower-truncated-difference",
  grade: "중2",
  section: "순환소수를 포함한 식의 계산",
  difficulty: "심화하",
  title: "두 순환소수의 차에서 버린 부분 비교하기",
  directSelectionOnly: true,
  prerequisites: ["m2-01-03-c2", "m2-01-02-c3"],
  insight:
    "두 수를 함께 줄였을 때 뺄셈 결과의 오차는 버린 부분의 차로 정해지며, 버리기 시작하는 자리에 따라 그 부호가 바뀐다.",
  cases: [
    [7, 28, 3, 64],
    [6, 71, 2, 45],
    [8, 39, 4, 61],
    [5, 82, 1, 37],
    [7, 36, 2, 72],
    [9, 63, 5, 48],
    [6, 15, 3, 84],
    [8, 52, 4, 29],
  ].map(([p, ab, q, cd]) => make(p, ab, q, cd)),
  inspect(content) {
    const [p, ab, q, cd] = read(
      content,
      /^\$A=0\.(\d)\\overline\{(\d{2})\}\$, \$B=0\.(\d)\\overline\{(\d{2})\}\$이다\. 각각에서 소수점 아래 두 자리까지 남기고 나머지를 버려 뺀 값을 \$D_2\$, 세 자리까지 남기고 나머지를 버려 뺀 값을 \$D_3\$이라 한다\. 두 경우 모두 \$A\$에서 \$B\$를 빼는 순서이다\. 정확한 차 \$A-B\$를 기약분수로 구하시오\. 두 값 중 어느 것이 정확한 차보다 크고 어느 것이 작은지, 버리는 부분을 근거로 설명하시오\.$/,
    );
    // Treat each difference as the subtraction of shifted decimal readings.
    const numerator = Number(p + ab) - Number(p) - (Number(q + cd) - Number(q));
    const exact = ratio(numerator, 990);
    const compare = (n: number) => {
      const cut = Number((p + ab).slice(0, n)) - Number((q + cd).slice(0, n));
      return numerator * 10 ** n - 990 * cut;
    };
    const two = compare(2);
    const three = compare(3);
    requireCondition(two * three < 0);
    return {
      answer: conclusion(exact, two > 0 ? 2 : 3, two > 0 ? 3 : 2),
      methods: [
        [`=${exact}`],
        [ratio(two / 10, 9900), two > 0 ? "D_{2}<D" : "D_{2}>D"],
        [ratio(three / 10, 99000), three > 0 ? "D_{3}<D" : "D_{3}>D"],
      ],
    };
  },
});
