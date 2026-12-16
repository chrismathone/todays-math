import { mark, read, requireCondition, written } from "../foundations/shared";
import { response } from "../lessons/shared";

const tex = String.raw;

function answerFor(negativeOneWorks: boolean) {
  return negativeOneWorks ? "$-1, 0, 1$" : "$0, 1$";
}

function make(p: number, q: number, r: number, s: number) {
  const first = p + q;
  const second = r * s;
  const negativeOneWorks = (first - second) % 2 === 0;
  return {
    parameters: { p, q, r, s },
    branch: negativeOneWorks
      ? "두 지수의 홀짝이 같다"
      : "두 지수의 홀짝이 다르다",
    content: tex`정수 $a$에 대하여 두 식 $a^{${p}}\times a^{${q}}$와 $(a^{${r}})^{${s}}$의 값이 같아지는 $a$를 모두 구하시오. 두 지수가 달라도 값이 같아지는 밑이 있는 까닭과 다른 정수가 될 수 없는 까닭을 설명하시오.`,
    ...response(
      answerFor(negativeOneWorks),
      "한 밑을 곱하는 횟수가 달라져도 값이 같은지는 그 밑의 절댓값과 부호에 따라 달라진다.",
      mark(
        tex`첫째 식은 같은 밑을 곱하므로 지수를 더한 $a^{${first}}$이고, 둘째 식은 거듭제곱을 다시 거듭제곱하므로 지수를 곱한 $a^{${second}}$이다.`,
        "두 식 중 하나를 바르게 거듭제곱 하나로 나타냈다.",
        "각 식을 같은 인수의 곱으로 풀어 쓴 뒤 인수의 개수를 세어도 된다.",
        "두 식의 지수에 모두 덧셈을 적용했다.",
      ),
      mark(
        "밑의 절댓값이 $2$ 이상이면 같은 인수를 한 번 더 곱할 때마다 절댓값이 커진다. 두 지수가 서로 다르므로 이때에는 두 식의 절댓값이 달라 값이 같을 수 없다.",
        "두 지수가 서로 다르다는 점과 밑의 절댓값이 $2$ 이상인 경우를 구별했다.",
        "지수가 큰 식의 절댓값은 작은 식의 절댓값에 $1$보다 큰 수를 더 곱한 값이라고 설명해도 된다.",
        "밑의 부호나 크기를 따지지 않고 지수가 크면 언제나 값이 크다고 판단했다.",
      ),
      "따라서 확인할 정수는 $-1$, $0$, $1$뿐이다.",
      mark(
        `두 지수가 모두 양수이므로 $a=0$이면 두 값이 모두 $0$이고 $a=1$이면 모두 $1$이다. $a=-1$에서는 짝수 제곱은 $1$, 홀수 제곱은 $-1$이다. 두 지수의 홀짝이 ${negativeOneWorks ? "같으므로 이 밑도 가능하다" : "다르므로 이 밑은 제외된다"}.`,
        "$0$, $1$을 대입해 두 값이 같음을 확인했다.",
        "밑이 $-1$일 때 음의 인수를 두 개씩 짝지어 두 식의 부호를 비교해도 된다.",
        "두 지수가 다르다는 이유로 $0$이나 $1$을 제외했다.",
      ),
      `조건을 만족하는 정수는 ${answerFor(negativeOneWorks)}이다.`,
    ),
  };
}

export const exponentEqualityBases = written({
  id: "reasoning-m2-lower-exponent-equality-bases",
  grade: "중2",
  section: "지수법칙",
  difficulty: "심화하",
  title: "지수가 다른 두 거듭제곱의 값이 같아지는 밑",
  insight:
    "절댓값이 커지는 밑을 제외하고, 밑이 영이나 일 또는 음의 일일 때 값을 따로 판단한다.",
  directSelectionOnly: true,
  prerequisites: ["m1-02-02-c1", "m1-02-04-c5"],
  cases: [
    [3, 5, 2, 3],
    [3, 4, 3, 3],
    [2, 7, 2, 5],
    [4, 6, 3, 5],
    [2, 4, 4, 2],
    [3, 8, 3, 5],
    [3, 9, 3, 3],
    [5, 8, 2, 6],
  ].map(([p, q, r, s]) => make(p, q, r, s)),
  inspect(content) {
    const [p, q, r, s] = read(
      content,
      /^정수 \$a\$에 대하여 두 식 \$a\^\{(\d+)\}\\times a\^\{(\d+)\}\$(?:와|과) \$\(a\^\{(\d+)\}\)\^\{(\d+)\}\$의 값이 같아지는 \$a\$를 모두 구하시오\. 두 지수가 달라도 값이 같아지는 밑이 있는 까닭과 다른 정수가 될 수 없는 까닭을 설명하시오\.$/,
    ).map(Number);
    requireCondition(
      [p, q, r, s].every((n) => n > 0 && n <= 12) && p + q !== r * s,
    );
    const negativeOneWorks = (-1) ** p * (-1) ** q === ((-1) ** r) ** s;
    return {
      answer: answerFor(negativeOneWorks),
      methods: [
        [tex`$a^{${p + q}}$`, tex`$a^{${r * s}}$`],
        ["절댓값이 $2$ 이상"],
        ["$a=0$", "$a=1$", "$a=-1$"],
      ],
    };
  },
});
