import { mark, read, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";

function factorPairs(product: number, allowEqual: boolean) {
  return range(1, Math.floor(Math.sqrt(product)))
    .filter(
      (factor) =>
        product % factor === 0 && (allowEqual || factor ** 2 !== product),
    )
    .map((factor) => [factor, product / factor] as const);
}

function pairList(pairs: readonly (readonly [number, number])[]) {
  return `$${pairs.map(([small, large]) => `(${small},${large})`).join(", ")}$`;
}

function mathList(values: readonly number[]) {
  return `$${values.join(", ")}$`;
}

function answerFor(values: readonly number[]) {
  return `가능한 $k$는 ${mathList(values)}이다.`;
}

function make(productA: number, productB: number, gap: number) {
  const positive = factorPairs(productA, false);
  const opposite = factorPairs(productB, true)
    .map(([small, large]) => [-small, large] as const)
    .filter(([negative, large]) => -negative < large);
  const fromA = positive
    .map(([small, large]) => small + large - gap)
    .filter((k) => k > 0)
    .sort((a, b) => a - b);
  const fromB = opposite
    .map(([negative, large]) => negative + large)
    .sort((a, b) => a - b);
  const valid = fromA.filter((k) => fromB.includes(k));
  const answer = answerFor(valid);
  return {
    parameters: { productA, productB, gap },
    branch:
      valid.length === 1
        ? "합과 차가 한 곳에서 일치"
        : "합과 차가 여러 곳에서 일치",
    content: `양의 정수 $k$에 대하여 두 이차방정식 $x^2-(k+${gap})x+${productA}=0$과 $x^2-kx-${productB}=0$이 각각 서로 다른 두 정수 해를 갖는다. 근의 공식을 쓰지 않고 가능한 $k$를 모두 구하고 그 이유를 설명하시오.`,
    ...response(
      answer,
      "두 방정식에서 가능한 정수 해의 쌍을 각각 찾고, 두 식에 공통으로 가능한 계수를 구한다.",
      mark(
        `정수 해가 $r$인 식 $x^2-Sx+P=0$에 $r$을 넣으면 $P=r(S-r)$이다. 따라서 좌변은 $(x-r)\\{x-(S-r)\\}$로 인수분해되고, 두 해의 합은 $S$, 곱은 $P$이다. 첫째 식은 곱과 합이 모두 양수이므로 두 해가 모두 양수이다. 작은 해부터 쓴 두 해의 쌍은 ${pairList(positive)}이다. 작은 해는 $\\sqrt{${productA}}$보다 작은 약수여야 하므로 이 목록이 전부이다. 각 쌍의 합에서 $${gap}$만큼 빼고 양수만 남기면 $k$의 후보는 ${mathList(fromA)}이다.`,
        "첫째 식에서 맞는 정수 해의 쌍을 일부 찾았으나 전체 후보를 구하지 못했다.",
        "상수항의 약수를 작은 수부터 검사하며 서로 같은 두 해와 양의 정수가 아닌 번호를 지워도 된다.",
        "곱이 양수라는 조건만 보고 두 음의 정수도 포함하거나 중근을 두 해로 셌다.",
      ),
      mark(
        `둘째 식의 두 해는 곱이 음수이므로 $-u$, $v$로 놓을 수 있다. 이때 $u,v$는 양의 정수이고 $uv=${productB}$이다. 합 $v-u=k$는 양수이므로 $v>u$이다. 따라서 $u$를 $\\sqrt{${productB}}$보다 작은 양의 약수에 한정하면 두 해의 쌍은 ${pairList(opposite)}이고 $k$의 후보는 ${mathList(fromB)}이다.`,
        "부호가 다른 두 해를 잡았으나 양의 합 조건을 적용하거나 약수쌍을 모두 세지 못했다.",
        "둘째 식의 양의 해를 큰 약수로 잡아 짝이 되는 음의 해를 구하고 각각의 합을 계산해도 된다.",
        "두 해의 절댓값을 더해 $k$로 놓거나 절댓값이 같은 쌍을 포함했다.",
      ),
      mark(
        `두 후보 목록에 모두 나타나는 수는 ${mathList(valid)}이다. 이 값들에는 각 식의 합과 곱에 맞는 서로 다른 두 정수가 있으므로 두 일차인수의 곱으로 원래 좌변을 만들 수 있다. 어느 한 목록에만 있는 수로는 두 식을 동시에 그렇게 인수분해할 수 없다.`,
        "앞에서 구한 두 목록을 비교했으나 공통 후보 일부를 놓쳤거나 충분성을 설명하지 않았다.",
        "한 식에서 얻은 각 $k$를 다른 식에 넣고 서로 다른 두 정수로 인수분해되는지 확인해도 된다.",
        "한 식만 정수 해를 가져도 허용된다고 보았다.",
      ),
      answer,
    ),
  };
}

export const matchedFactorPairs = written({
  id: "reasoning-m3-high-quadratic-matched-factor-pairs",
  grade: "중3",
  section: "이차방정식의 풀이",
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["e5-1-2-1-c1", "m3-02-02-c7"],
  title: "양의 약수쌍의 합과 차에서 공통 계수 찾기",
  insight:
    "서로 다른 두 방정식에서 정수 해를 갖는 조건을 각각 양의 약수쌍의 합과 차로 바꾼다. 번호가 양수인 경우를 모아 두 목록의 교집합을 구한다.",
  cases: [
    make(24, 24, 9),
    make(36, 36, 15),
    make(48, 36, 10),
    make(60, 48, 11),
    make(60, 60, 12),
    make(72, 60, 10),
    make(80, 32, 20),
    make(90, 45, 21),
  ],
  inspect(content) {
    const [gap, productA, productB] = read(
      content,
      /^양의 정수 \$k\$에 대하여 두 이차방정식 \$x\^2-\(k\+(\d+)\)x\+(\d+)=0\$과 \$x\^2-kx-(\d+)=0\$이 각각 서로 다른 두 정수 해를 갖는다\. 근의 공식을 쓰지 않고 가능한 \$k\$를 모두 구하고 그 이유를 설명하시오\.$/,
    ).map(Number);
    requireCondition([gap, productA, productB].every((n) => n > 0 && n <= 150));
    const fromA: number[] = [];
    const fromB: number[] = [];
    // Every nonzero integer root divides the constant. The first sum is
    // at most productA + 1, and the second positive difference is < productB.
    for (const k of range(1, Math.max(productA + 1, productB))) {
      if (
        range(1, productA).filter((x) => x * x - (k + gap) * x + productA === 0)
          .length === 2
      )
        fromA.push(k);
      if (
        range(-productB, productB).filter((x) => x * x - k * x - productB === 0)
          .length === 2
      )
        fromB.push(k);
    }
    const valid = fromA.filter((k) => fromB.includes(k));
    requireCondition(valid.length > 0);
    return proof(
      answerFor(valid),
      mathList(fromA),
      mathList(fromB),
      mathList(valid),
    );
  },
});
