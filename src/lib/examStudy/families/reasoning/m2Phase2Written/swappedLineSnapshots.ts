import { mark, requireCondition, written } from "../foundations/shared";
import { range, response } from "../lessons/shared";

function mathLine(line: readonly number[]) {
  return `$${line.join(",\\,")}$`;
}

function prompt(left: readonly number[], right: readonly number[]) {
  return `서로 다른 학생들의 대기 순서를 학생 번호로 기록했다. 가 기록은 왼쪽부터 ${mathLine(left)}이고, 나 기록은 ${mathLine(right)}이다. 가와 나는 각각 실제 줄에서 서로 다른 두 자리의 학생을 맞바꾼 기록이다. 실제 줄은 두 기록을 만들 때 같았다. 가능한 실제 순서를 모두 쓰고, 두 자리를 고르는 경우를 이용해 다른 답이 없는 이유를 설명하시오.`;
}

function swap(line: readonly number[], i: number, j: number) {
  const copy = [...line];
  [copy[i], copy[j]] = [copy[j], copy[i]];
  return copy;
}

function answerFor(lines: readonly number[][]) {
  return `$${lines.length}$가지로, ${[...lines]
    .sort((a, b) => a.join(",").localeCompare(b.join(",")))
    .map(mathLine)
    .join(" 또는 ")}`;
}

function make(left: number[], positions: number[]) {
  const [a, b, c, d] = positions;
  const loop = d === undefined;
  const right = loop
    ? swap(swap(left, a, b), b, c)
    : swap(swap(left, a, b), c, d);
  const lines = loop
    ? [swap(left, a, b), swap(left, a, c), swap(left, b, c)]
    : [swap(left, a, b), swap(left, c, d)];
  const answer = answerFor(lines);
  const places = mathLine(positions.map((i) => i + 1));
  const k = positions.length;
  return {
    parameters: { left, right },
    branch: loop ? "세 자리가 서로 다름" : "네 자리가 서로 다름",
    content: prompt(left, right),
    ...response(
      answer,
      "두 기록은 같은 실제 줄에서 출발했으므로, 두 기록에서 각각 한 번 바꾸어 얻을 수 있는 순서만 답이 된다.",
      mark(
        `바꾸기는 되돌려도 같은 두 자리의 교환이다. 두 기록에서 같은 자리의 학생을 실제 줄에서 옮겼다고 하면, 그 학생을 옮겨 놓을 실제 자리도 두 기록에서 같아야 한다. 그러면 두 기록에서 같은 두 자리를 바꾸게 되는데, 이렇게 해서 같은 실제 줄이 되려면 두 기록이 처음부터 같아야 한다. 따라서 ${places}번째처럼 두 기록이 서로 다른 자리에서만 두 자리를 골라야 한다.`,
        "두 기록의 학생이 서로 다른 자리를 빠짐없이 찾았다.",
        "실제 줄에서 두 기록을 만든 두 교환을 차례로 하여 한 기록을 다른 기록으로 바꾼다고 보아도 된다.",
        "두 기록의 학생이 같은 자리 중 한 곳도 바꿀 수 있다고 보았다.",
      ),
      mark(
        `가 기록에서 바꿀 첫 자리를 고르는 방법이 $${k}$가지이고 그다음 자리는 $${k - 1}$가지이다. 먼저 고른 자리와 다음에 고른 자리를 바꾸어도 같은 교환이므로 확인할 두 자리의 쌍은 $${k}\\times${k - 1}\\div2=${(k * (k - 1)) / 2}$쌍이다. ${loop ? "세 자리에서 고른 두 학생은 나 기록에서 원래 자리에 없다. 둘 다 고르지 않은 나머지 한 자리로 갈 수는 없으므로 한 사람은 고른 상대의 자리로 간다. 두 사람이 서로 자리를 바꾸는 경우라면 세 번째 학생이 그대로 남으므로, 상대의 자리로 가는 사람은 한 명뿐이다. 따라서 가에서 이 두 자리를 바꾸면 나와 두 자리만 달라진다." : "가에서 한 번, 나에서 한 번만 바꿔 같은 줄이 되려면 서로 다른 네 자리 모두를 고쳐야 하므로 두 교환의 자리가 겹칠 수 없다. 따라서 가에서 바꾸는 두 자리는 교환한 뒤 그 두 자리가 모두 나와 일치해야 한다."}`,
        "두 자리를 순서만 달리 골라도 같은 교환임을 밝혔다.",
        "왼쪽 자리를 먼저 적는 방식으로 바꿀 자리의 쌍을 직접 나열해도 된다.",
        "같은 두 자리를 고르는 순서가 다르면 다른 교환으로 세었다.",
      ),
      mark(
        loop
          ? `두 자리를 고른 세 경우가 모두 조건을 만족하고, 가의 서로 다른 두 자리를 교환한 결과는 모두 다르다. 가능한 실제 줄은 ${answer}이다.`
          : `가에서 바꾸어 두 자리가 모두 나와 일치하는 쌍은 ${mathLine([a + 1, b + 1])}번째와 ${mathLine([c + 1, d + 1])}번째이다. 각각을 바꾼 줄은 나에서 다른 한 쌍을 바꾸어도 얻을 수 있다. 나머지 쌍은 두 자리가 모두 나와 일치하지 않는다. 가능한 실제 줄은 ${answer}이다.`,
        "실제 줄 하나를 제시하고 두 기록에서 각각 한 번의 교환으로 만들 수 있음을 확인했다.",
        "가에서 한 번 바꾼 결과들과 나에서 한 번 바꾼 결과들을 대조해 양쪽에 공통인 줄을 골라도 된다.",
        "가에서 한 번 바꿀 수 있으면 나에서의 교환을 확인하지 않고 답에 넣었다.",
      ),
      "교환하지 않은 자리는 처음부터 두 기록과 실제 줄에서 같은 학생의 자리로 남는다.",
    ),
  };
}

export const swappedLineSnapshots = written({
  id: "reasoning-m2-lower-swapped-line-snapshots",
  section: "여러 가지 경우의 수",
  grade: "중2",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m2-09-01-c3", "m2-09-01-c5"],
  title: "두 번의 기록에서 실제 줄 되찾기",
  insight:
    "두 기록에서 같은 자리는 후보에서 제외한다. 다른 두 자리를 고르는 순서만 바뀌면 같은 교환이므로 한 번만 세고, 양쪽 기록으로 실제 줄을 되돌릴 수 있는지 확인한다.",
  cases: range(0, 5).flatMap((i) => {
    const length = i + 5;
    const left = range(1, length).map((n) => ((n + i) % length) + 1);
    return [
      make(left, [0, 2, length - 1]),
      make(left, [0, length - 2, 1, length - 1]),
    ];
  }),
  inspect(content) {
    const recorded = [...content.matchAll(/\$([\d,\\ ]+)\$/g)].map(([, raw]) =>
      raw.split(",\\,").map(Number),
    );
    requireCondition(recorded.length === 2);
    const [left, right] = recorded;
    const k = left.filter((n, i) => n !== right[i]).length;
    requireCondition(left.length === right.length && (k === 3 || k === 4));
    requireCondition(
      left.every((n) => Number.isSafeInteger(n) && n > 0 && right.includes(n)),
    );
    requireCondition(
      new Set(left).size === left.length && content === prompt(left, right),
    );
    const candidates = [];
    for (const i of left.keys()) {
      for (const j of range(i + 1, left.length - 1)) {
        const original = swap(left, i, j);
        // For equal sets of distinct labels, exactly two mismatches imply
        // that the two displaced labels are exchanged.
        if (original.filter((n, index) => n !== right[index]).length === 2)
          candidates.push(original);
      }
    }
    requireCondition(candidates.length === (k === 3 ? 3 : 2));
    const answer = answerFor(candidates);
    return {
      answer,
      methods: [
        ["같은 실제 줄", "서로 다른 자리에서만"],
        [`$${k}\\times${k - 1}\\div2`, "같은 교환"],
        [answer],
      ],
    };
  },
});
