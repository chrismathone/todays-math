import { mark, read, requireCondition, written } from "../foundations/shared";
import { proof, response } from "../lessons/shared";

function answerFor(values: readonly number[]) {
  return `조건에 맞는 카드의 수는 $${values.join(", ")}$이다.`;
}

function make(a: number, radius: number, offset: number, extraCard: boolean) {
  const b = a + offset;
  const right = radius ** 2 - a ** 2;
  const lower = (radius - offset) ** 2;
  const upper = (radius + offset) ** 2;
  const valid = [
    lower + 1,
    ...(extraCard ? [radius ** 2 + offset ** 2] : []),
    upper - 1,
  ];
  const cards = [-1, 0, lower, ...valid, upper, upper + 1];
  const answer = answerFor(valid);
  return {
    parameters: { a, b, right, cards },
    branch:
      offset < radius ? "오른쪽 근이 하한을 결정" : "왼쪽 근이 하한을 결정",
    content: `첫째 방정식은 $x^2-${2 * a}x=${right}$이다. 둘째 방정식은 $(x-${b})^2=k$이다. 카드에 적힌 수는 $${cards.join(", ")}$이다. 카드 한 장의 수를 $k$에 넣었을 때 두 방정식에 서로 다른 네 실근이 있고, 작은 근부터 차례로 놓으면 어느 방정식의 근인지가 번갈아 나타난다. 조건에 맞는 카드를 모두 고르고 그 이유를 설명하시오.`,
    ...response(
      answer,
      "두 방정식의 근을 각각 구하고 네 근이 놓일 수 있는 순서를 살핀다.",
      mark(
        `첫째 식의 양변에 $${a ** 2}$을 더하면 $(x-${a})^2=${radius ** 2}$이다. 두 근은 $${a - radius}, ${a + radius}$이다. 둘째 식에서 $k<0$이면 실근이 없고 $k=0$이면 중근 하나만 있으므로 $k>0$이어야 한다. $s=\\sqrt{k}$라 하면 둘째 식의 작은 근과 큰 근은 각각 $${b}-s$, $${b}+s$이다.`,
        "한 방정식의 두 근을 바르게 구했으나 다른 방정식의 근이나 근의 개수 조건을 빠뜨렸다.",
        "첫째 식을 영과 같게 놓고 두 일차인수로 인수분해해도 된다.",
        "제곱근의 한 부호만 취하거나 중근을 서로 다른 두 근으로 셌다.",
      ),
      mark(
        `각 방정식의 두 근의 평균은 각각 $${a}$와 $${b}$이다. 둘째 식의 근부터 번갈아 나열된다면 둘째 식의 작은 근과 큰 근이 각각 첫째 식의 작은 근과 큰 근보다 작아 평균도 더 작아진다. 그러나 $${a}<${b}$이므로 가능한 순서는 $${a - radius}<${b}-s<${a + radius}<${b}+s$뿐이다.`,
        "첫째 식의 근으로 시작하는 순서를 바르게 썼으나 반대 순서를 제외한 근거가 없다.",
        "둘째 식의 작은 근과 큰 근을 각각 첫째 식의 대응하는 근과 비교한 두 부등식을 더해 반대 순서의 모순을 보여도 된다.",
        "근이 같은 경우도 번갈아 나오는 순서로 인정했다.",
      ),
      mark(
        `인접한 세 부등식을 풀면 각각 $s<${offset + radius}$, $s>${offset - radius}$, $s>${radius - offset}$이다. 따라서 $${Math.abs(radius - offset)}<s<${offset + radius}$이다. 양수끼리는 제곱해도 대소가 같으므로 이 범위에 드는 것은 $${lower}<k<${upper}$일 때뿐이다. 이 범위에 드는 카드로는 위 순서가 성립한다. 경계에서는 서로 다른 식의 근 두 개가 같아진다. 주어진 카드에 이 범위를 적용하면 $${valid.join(", ")}$만 남는다.`,
        "세 부등식 가운데 일부를 바르게 풀었으나 두 경곗값이나 남는 카드를 모두 확인하지 못했다.",
        "각 카드의 양의 제곱근을 두 경곗값과 직접 비교하고 등호가 나오는 카드도 표시해도 된다.",
        "엄격한 부등식이므로 제외해야 하는 경계 카드를 포함했다.",
      ),
      answer,
    ),
  };
}

export const alternatingRoots = written({
  id: "reasoning-m3-high-quadratic-alternating-roots",
  grade: "중3",
  section: "이차방정식의 풀이",
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["m3-02-02-c5", "m3-01-01-c9"],
  title: "두 이차방정식의 네 근이 번갈아 놓이는 조건",
  insight:
    "각 식의 두 근의 평균으로 가능한 교대 순서를 정한다. 가운데 근의 순서와 양끝 근의 순서가 요구하는 서로 다른 부등식을 함께 적용한다.",
  cases: [
    make(4, 5, 2, false),
    make(6, 3, 5, true),
    make(5, 7, 4, true),
    make(5, 4, 6, false),
    make(7, 6, 3, false),
    make(3, 5, 7, true),
    make(8, 5, 4, true),
    make(2, 4, 7, false),
  ],
  inspect(content) {
    const [linear, right, center, printedCards] = read(
      content,
      /^첫째 방정식은 \$x\^2-(\d+)x=(-?\d+)\$이다\. 둘째 방정식은 \$\(x-(\d+)\)\^2=k\$이다\. 카드에 적힌 수는 \$(-?\d+(?:, -?\d+){6,7})\$이다\. 카드 한 장의 수를 \$k\$에 넣었을 때 두 방정식에 서로 다른 네 실근이 있고, 작은 근부터 차례로 놓으면 어느 방정식의 근인지가 번갈아 나타난다\. 조건에 맞는 카드를 모두 고르고 그 이유를 설명하시오\.$/,
    );
    const a = Number(linear) / 2;
    const b = Number(center);
    const square = Number(right) + a * a;
    const radius = Math.sqrt(square);
    const cards = printedCards.split(", ").map(Number);
    requireCondition(Number.isInteger(a) && a > 0 && a < b && b <= 30);
    requireCondition(
      Number.isInteger(radius) && radius > 0 && radius !== b - a,
    );
    requireCondition(
      cards.every((k, i) => Math.abs(k) <= 1000 && (!i || k > cards[i - 1])),
    );
    const valid = cards.filter((k) => {
      if (k <= 0) return false;
      const roots = [
        { value: a - radius, source: 1 },
        { value: a + radius, source: 1 },
        { value: b - Math.sqrt(k), source: 2 },
        { value: b + Math.sqrt(k), source: 2 },
      ].sort((left, right) => left.value - right.value);
      return roots
        .slice(1)
        .every(
          (root, i) =>
            root.value > roots[i].value && root.source !== roots[i].source,
        );
    });
    requireCondition(valid.length > 0);
    return proof(
      answerFor(valid),
      [`$(x-${a})^2=${square}$`, "$s=\\sqrt{k}$"],
      `$${a - radius}<${b}-s<${a + radius}<${b}+s$`,
      [
        `$${(a + radius - b) ** 2}<k<${(b - (a - radius)) ** 2}$`,
        `$${valid.join(", ")}$`,
      ],
    );
  },
});
