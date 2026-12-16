import { mark, read, requireCondition, written } from "../foundations/shared";
import { proof, response } from "../lessons/shared";

function answerFor(counts: readonly number[]) {
  return `가능한 장수는 $${counts.join(", ")}$장이다.`;
}

function make(small: number, large: number, cap: number) {
  const base = small + large;
  const total = small * large;
  const floor = base - cap;
  const fixedPriceCount = total / floor;
  const fixedPriceWorks =
    Number.isInteger(fixedPriceCount) && fixedPriceCount > cap;
  const counts = [
    small,
    ...(large <= cap ? [large] : []),
    ...(fixedPriceWorks ? [fixedPriceCount] : []),
  ];
  const fixedPriceResult = !Number.isInteger(fixedPriceCount)
    ? "이 값은 자연수가 아니므로 가능한 장수가 아니다."
    : fixedPriceWorks
      ? `이 값은 $${cap}$보다 큰 자연수이므로 가능한 장수이다.`
      : `이 값은 $${cap}$보다 크지 않으므로 이 가격 규칙에서는 제외한다.`;
  const answer = answerFor(counts);
  return {
    parameters: { base, cap, total },
    branch: `가능한 장수 ${counts.length}개`,
    content: `체험권의 정가는 한 장에 $${base}$점이다. 한 번에 산 장수가 $${cap}$장 이하이면 산 장수와 같은 점수를 각 체험권의 정가에서 뺀다. $${cap}$장보다 많이 사면 각 체험권에서 $${cap}$점씩만 깎는다. 전체에 쓴 점수가 $${total}$점일 때 한 번에 산 체험권의 가능한 장수를 모두 구하시오. 두 가격 규칙이 각각 적용되는 범위를 근거로 설명하시오.`,
    ...response(
      answer,
      "낱장 가격은 같은 주문 안에서 모두 같다. 할인 상한까지의 주문과 그 상한을 넘는 주문을 각각 조사한다.",
      mark(
        `산 장수를 자연수 $n$이라 하면 $n\\le ${cap}$일 때 한 장 가격은 $${base}-n$점이다. 전체 가격이 $${total}$점이므로 $n(${base}-n)=${total}$이다.`,
        "이 구간의 한 장 가격을 정가에서 산 장수를 뺀 값으로 구했으나 전체 가격의 등식을 세우지 못했다.",
        "정가로 본 전체 가격에서 전체 할인액을 빼어 같은 방정식을 세울 수 있다.",
        "한 장마다 깎이는 점수를 전체에서 한 번만 뺐다.",
      ),
      mark(
        `식을 정리하면 $(n-${small})(n-${large})=0$이므로 근은 $${small}$과 $${large}$이다. ${large <= cap ? `두 근 모두 $${cap}$ 이하이므로 두 장수가 이 규칙에 맞는다.` : `$${small}$만 $${cap}$ 이하이므로 이 규칙에 맞는다.`}`,
        "두 근을 구했으나 각 근이 이 가격 규칙의 장수 범위에 드는지 검토하지 못했다.",
        "근의 공식으로 두 근을 구한 뒤 상한과 대조해도 된다.",
        "이차방정식의 양의 근은 모두 실제 장수가 된다고 보았다.",
      ),
      mark(
        `$n>${cap}$일 때 한 장 가격은 $${floor}$점으로 고정된다. 따라서 $${floor}n=${total}$이고 $n=\\frac{${total}}{${floor}}$이다. ${fixedPriceResult}`,
        "할인이 고정된 때의 전체 가격 식을 세웠으나 몫이 장수의 범위와 자연수 조건을 충족하는지 확인하지 못했다.",
        "전체 점수를 할인된 고정 가격으로 나눈 몫과 나머지를 조사해도 된다.",
        "할인이 고정되는 구간에서도 장수만큼 한 장 가격을 계속 낮췄다.",
      ),
      answer,
    ),
  };
}

export const cappedTicketDiscount = written({
  id: "reasoning-m3-lower-application-capped-ticket-discount",
  grade: "중3",
  section: "이차방정식의 활용",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m3-03-01-c5", "m1-03-06-c5"],
  title: "할인 상한 앞뒤에서 구입 장수 찾기",
  insight:
    "장수에 따라 단가가 변하는 구간과 단가가 고정된 구간을 구분해 방정식을 세운다. 각 방정식의 해가 그 가격 규칙과 자연수 조건을 만족하는지 확인한다.",
  cases: [
    [3, 8, 6],
    [4, 6, 6],
    [4, 6, 7],
    [5, 10, 10],
    [5, 10, 13],
    [4, 12, 10],
    [6, 9, 11],
    [7, 12, 15],
  ].map(([small, large, cap]) => make(small, large, cap)),
  inspect(content) {
    const [base, cap, repeatedCap, discount, total] = read(
      content,
      /^체험권의 정가는 한 장에 \$(\d+)\$점이다\. 한 번에 산 장수가 \$(\d+)\$장 이하이면 산 장수와 같은 점수를 각 체험권의 정가에서 뺀다\. \$(\d+)\$장보다 많이 사면 각 체험권에서 \$(\d+)\$점씩만 깎는다\. 전체에 쓴 점수가 \$(\d+)\$점일 때 한 번에 산 체험권의 가능한 장수를 모두 구하시오\. 두 가격 규칙이 각각 적용되는 범위를 근거로 설명하시오\.$/,
    ).map(Number);
    requireCondition(
      base > cap && cap === repeatedCap && cap === discount && base <= 25,
    );
    const roots = Array.from({ length: base - 1 }, (_, i) => i + 1).filter(
      (n) => n * (base - n) === total,
    );
    requireCondition(roots.length === 2);
    const floor = base - cap;
    const counts = Array.from({ length: total }, (_, i) => i + 1).filter(
      (n) => n * (base - Math.min(n, cap)) === total,
    );
    requireCondition(counts.length > 0);
    return proof(
      answerFor(counts),
      `$n(${base}-n)=${total}$`,
      `$(n-${roots[0]})(n-${roots[1]})=0$`,
      `$${floor}n=${total}$`,
    );
  },
});
