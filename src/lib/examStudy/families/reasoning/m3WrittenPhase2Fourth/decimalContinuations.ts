import { mark, read, requireCondition, written } from "../foundations/shared";
import { response } from "../lessons/shared";

const tex = String.raw;

function examples(prefix: string, a: string, b: string) {
  return {
    periodic: tex`0.${prefix}\overline{${a}${b}}`,
    nonperiodic: tex`0.${prefix}${a}${b}${a}${a}${b}${a}${a}${a}${b}\ldots`,
  };
}

function conclusion(periodic: string, nonperiodic: string) {
  return `판정할 수 없다. 유리수의 예는 $${periodic}$이고, 무리수의 예는 $${nonperiodic}$이다. 무리수의 예에서는 두 번째 숫자 앞에 오는 첫 번째 숫자의 개수를 하나씩 늘린다.`;
}

function make(prefix: string, a: string, b: string) {
  const { periodic, nonperiodic } = examples(prefix, a, b);
  const answer = conclusion(periodic, nonperiodic);
  return {
    parameters: { prefix, a, b },
    branch: a < b ? "작은 숫자부터 묶음 시작" : "큰 숫자부터 묶음 시작",
    content: tex`어떤 수의 소수 표시가 $0.${prefix}\ldots$로 시작한다. 표시된 자리 뒤에는 숫자 $${a}$와 $${b}$만 나오고, 두 숫자는 각각 무한히 많이 나온다. 이 정보만으로 유리수인지 무리수인지 정할 수 있는지 판단하시오. 정할 수 없다면 두 종류의 수를 하나씩 만들고, 뒤에 숫자를 붙이는 규칙과 그 수가 해당 종류인 까닭을 각각 설명하시오.`,
    ...response(
      answer,
      "이미 표시된 소수 자리는 그대로 두고 그 뒤의 자리만 정한다.",
      mark(
        tex`뒤에 $${a}${b}$를 한 묶음씩 반복해 붙이면 $${periodic}$이 된다. 두 숫자가 계속 나오고, 반복되는 묶음이 있으므로 이 수는 순환소수인 유리수이다.`,
        "주어진 앞자리와 두 숫자를 지키는 순환소수의 예를 만들었으나 유리수인 이유를 설명하지 않았다.",
        "두 숫자가 모두 든 다른 순환마디를 써도 된다.",
        "뒤에 한 숫자만 반복하여 다른 숫자가 무한히 나온다는 조건을 어겼다.",
      ),
      mark(
        tex`다른 방법으로는 $${a}$를 한 개 쓴 뒤 $${b}$를 쓰고, $${a}$를 두 개 쓴 뒤 $${b}$를 쓰는 식으로 이어 붙인다. 매 묶음에 $${b}$가 한 개 들어가고 $${a}$의 개수는 한 개씩 늘어난다. 이렇게 만든 $${nonperiodic}$에도 두 숫자가 무한히 나온다.`,
        "두 숫자가 무한히 나오게 붙였지만 숫자 사이의 간격이 어떻게 변하는지 분명하게 쓰지 않았다.",
        "두 숫자의 역할을 바꾸어 한 숫자 사이에 다른 숫자가 갈수록 길게 나오게 해도 된다.",
        "처음 몇 자리만 제시하여 그 뒤에 어떻게 쓰는지 알 수 없다.",
      ),
      mark(
        tex`이 수가 어느 자리부터 길이가 $p$인 묶음을 반복한다면, 묶음 중에 $${b}$가 있어야 한다. 따라서 반복 구간의 연속한 $p$자리 안에는 항상 $${b}$가 들어 있다. 그러나 뒤로 갈수록 $${a}$만 $p$자리 이상 이어지는 부분을 찾을 수 있으므로 모순이다. 이 수는 순환하지 않는 무한소수여서 무리수이다.`,
        "한 숫자만 이어지는 구간이 갈수록 길어진다는 사실을 찾아냈으나 일정한 순환마디와 왜 맞지 않는지 설명하지 않았다.",
        "순환한다면 같은 숫자가 나오는 간격에 일정한 상한이 있다는 점을 이용해도 된다.",
        "두 숫자가 모두 무한히 나오므로 순환하지 않는다고 단정했다.",
      ),
      "주어진 조건을 모두 만족하는 유리수와 무리수를 각각 만들 수 있으므로, 주어진 정보로는 어느 종류인지 정할 수 없다.",
    ),
  };
}

export const decimalContinuations = written({
  id: "reasoning-m3-lower-real-decimal-continuations",
  grade: "중3",
  section: "무리수와 실수",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m2-01-02-c1", "m2-01-02-c2"],
  title: "같은 소수 앞자리에서 유리수와 무리수 만들기",
  insight:
    "두 숫자가 모두 무한히 나오는 조건을 지키면서 순환하는 예와 순환하지 않는 예를 따로 구성하여, 주어진 앞자리와 숫자 조건만으로 수의 종류를 정할 수 없음을 밝힌다.",
  cases: [
    ["503", "2", "7"],
    ["081", "0", "5"],
    ["254", "1", "6"],
    ["302", "4", "8"],
    ["643", "3", "5"],
    ["052", "2", "6"],
    ["776", "1", "4"],
    ["380", "0", "7"],
  ].flatMap(([prefix, a, b]) => [make(prefix, a, b), make(prefix, b, a)]),
  inspect(content) {
    const [prefix, a, b] = read(
      content,
      /^어떤 수의 소수 표시가 \$0\.(\d{3})\\ldots\$로 시작한다\. 표시된 자리 뒤에는 숫자 \$([0-8])\$(?:와|과) \$([0-8])\$만 나오고, 두 숫자는 각각 무한히 많이 나온다\. 이 정보만으로 유리수인지 무리수인지 정할 수 있는지 판단하시오\. 정할 수 없다면 두 종류의 수를 하나씩 만들고, 뒤에 숫자를 붙이는 규칙과 그 수가 해당 종류인 까닭을 각각 설명하시오\.$/,
    );
    requireCondition(a !== b);
    const block = a + b;
    const firstBlocks = [1, 2, 3].map((width) => a.repeat(width) + b).join("");
    const periodic = tex`0.${prefix}\overline{${block}}`;
    const nonperiodic = tex`0.${prefix}${firstBlocks}\ldots`;
    return {
      answer: conclusion(periodic, nonperiodic),
      methods: [
        [periodic, "순환소수", "유리수"],
        [nonperiodic, "한 개씩 늘어난다"],
        ["$p$자리", "모순", "무리수"],
      ],
    };
  },
});
