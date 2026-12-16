import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const radicands = [2, 3, 5, 6, 7, 10] as const;

function radical(coefficient: number, d: number) {
  return String.raw`${coefficient === 1 ? "" : coefficient}\sqrt{${d}}`;
}

function mixed(integer: number, coefficient: number, d: number) {
  const term = radical(Math.abs(coefficient), d);
  if (integer === 0) return `${coefficient < 0 ? "-" : ""}${term}`;
  return `${integer}${coefficient > 0 ? "+" : "-"}${term}`;
}

function toProduct(a: number, b: number, d: number) {
  const integer = a * b + d;
  const coefficient = a + b;
  return {
    a,
    b,
    integer,
    coefficient,
    value: integer + coefficient * Math.sqrt(d),
  };
}

const factorStarts = [2, 3, 4, 5, 6, 7, 8, 9, 10];
const midpointCases = radicands.flatMap((d) => {
  const products = factorStarts
    .flatMap((a, i) => factorStarts.slice(i + 1).map((b) => toProduct(a, b, d)))
    .sort((a, b) => a.value - b.value);
  return products.flatMap((middle, i) =>
    products.slice(0, i).flatMap((lower) =>
      products.slice(i + 1).flatMap((upper) => {
        const leftConflict =
          (middle.integer - lower.integer) *
            (middle.coefficient - lower.coefficient) <
          0;
        const rightConflict =
          (upper.integer - middle.integer) *
            (upper.coefficient - middle.coefficient) <
          0;
        if (!leftConflict || !rightConflict) return [];
        const left = Math.floor((lower.value + middle.value) / 2);
        const right = Math.floor((middle.value + upper.value) / 2);
        return right - left >= 3 && right - left <= 9
          ? [{ d, lower, middle, upper, left, right }]
          : [];
      }),
    ),
  );
});

type Product = ReturnType<typeof toProduct>;

function showProduct({ a, b }: Product, d: number) {
  return String.raw`(\sqrt{${d}}+${a})(\sqrt{${d}}+${b})`;
}

function explainOrder(
  biggerLabel: string,
  bigger: Product,
  smallerLabel: string,
  smaller: Product,
  d: number,
) {
  const integer = bigger.integer - smaller.integer;
  const coefficient = bigger.coefficient - smaller.coefficient;
  const rootTerm = radical(Math.abs(coefficient), d);
  const first = coefficient > 0 ? rootTerm : String(integer);
  const second = coefficient > 0 ? String(-integer) : rootTerm;
  const firstSquare = coefficient > 0 ? coefficient ** 2 * d : integer ** 2;
  const secondSquare = coefficient > 0 ? integer ** 2 : coefficient ** 2 * d;
  return `$${biggerLabel}-${smallerLabel}=${mixed(integer, coefficient, d)}$이다. 두 양수 $${first}$, $${second}$의 제곱은 각각 $${firstSquare}$, $${secondSquare}$이므로 $${first}>${second}$이다. 따라서 $${smallerLabel}<${biggerLabel}$이다.`;
}

function explainMidpoint(
  other: Product,
  label: string,
  middle: Product,
  floor: number,
  d: number,
) {
  const integer = middle.integer + other.integer;
  const coefficient = middle.coefficient + other.coefficient;
  const low = 2 * floor - integer;
  const high = low + 2;
  const term = radical(coefficient, d);
  return String.raw`$P$와 $${label}$의 중간값은 $\dfrac{${mixed(integer, coefficient, d)}}{2}$이다. $${low}^2=${low ** 2}<${coefficient ** 2 * d}=(${term})^2<${high ** 2}=${high}^2$이고 비교하는 세 수가 모두 양수이므로 $${low}<${term}<${high}$이다. 각 항에 $${integer}$만큼 더하고 $2$로 나누면 중간값은 $${floor}$보다 크고 $${floor + 1}$보다 작다.`;
}

function factorPairs(product: number) {
  const pairs: [number, number][] = [];
  for (let m = 1; m <= product; m++)
    if (product % m === 0) pairs.push([m, product / m]);
  return pairs;
}

const inverseCases = radicands.flatMap((d) =>
  [2, 3, 4, 5, 6, 7, 8, 9].flatMap((m) =>
    [1, 2, 3, 4].flatMap((n) => {
      const sum = m + n;
      const squareConstant = m * m + d * n * n;
      const sameRadical = factorPairs(m * n).find(([a, b]) => a + b !== sum);
      if (!sameRadical) return [];
      const sameConstant: [number, number][] = [];
      for (let b = 1; d * b * b < squareConstant; b++) {
        const a = Math.sqrt(squareConstant - d * b * b);
        if (
          Number.isInteger(a) &&
          a + b !== sum &&
          a + b !== sameRadical[0] + sameRadical[1]
        )
          sameConstant.push([a, b]);
      }
      if (!sameConstant.length) return [];
      return [{ d, m, n, sameRadical, sameConstant: sameConstant[0]! }];
    }),
  ),
);

export const M3_ADVANCED_PRODUCT_MCQ = [
  nativeNumericChoice({
    key: "compare-distances-to-expanded-radical-products",
    title: "세 근호 곱에서 어느 쪽에 더 가까운 자연수인지 판단하기",
    grade: "중3",
    section: "다항식의 곱셈",
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "곱을 전개해 유리수 부분과 근호 부분이 반대 방향으로 변하는 두 대소 관계를 정한 뒤, 거리 비교를 두 중간값으로 바꿔 자연수 범위를 확인한다.",
    make(rng) {
      const { d, lower, middle, upper, left, right } = pick(rng, midpointCases);
      const flip = intBetween(rng, 0, 1) === 1;
      const [q, r] = flip ? [upper, lower] : [lower, upper];
      const [lowerLabel, upperLabel] = flip ? ["R", "Q"] : ["Q", "R"];
      const limit = right + 4;
      const answer = right - left;
      return {
        parameters: {
          d,
          p: [middle.a, middle.b],
          q: [q.a, q.b],
          r: [r.a, r.b],
          limit,
        },
        stem: String.raw`$P=${showProduct(middle, d)}$, $Q=${showProduct(q, d)}$, $R=${showProduct(r, d)}$이다. 두 수 $u,v$ 사이의 거리는 $|u-v|$이다. $1$ 이상 $${limit}$ 이하인 자연수 $n$ 중에서 $n$에서 $P$까지의 거리가 $Q$까지의 거리와 $R$까지의 거리보다 각각 짧은 $n$은 몇 개인가?`,
        answer,
        distractors: [answer - 1, answer + 1, limit - left, right],
        solution: String.raw`곱을 전개하면 $P=${mixed(middle.integer, middle.coefficient, d)}$, $Q=${mixed(q.integer, q.coefficient, d)}$, $R=${mixed(r.integer, r.coefficient, d)}$이다. ${explainOrder("P", middle, lowerLabel, lower, d)} ${explainOrder(upperLabel, upper, "P", middle, d)}

수직선에서 두 수의 중간값에 있으면 두 수까지의 거리가 같다. 그보다 큰 쪽에서는 큰 수에, 작은 쪽에서는 작은 수에 더 가깝다. 따라서 두 거리 조건을 모두 만족하려면 $n$이 $P$와 $${lowerLabel}$의 중간값보다 크고 $P$와 $${upperLabel}$의 중간값보다 작아야 한다.

${explainMidpoint(lower, lowerLabel, middle, left, d)} ${explainMidpoint(upper, upperLabel, middle, right, d)} 그러므로 주어진 범위에서 가능한 자연수는 $${left + 1}$부터 $${right}$까지이고 $${right}-${left}=${answer}$개이다.`,
      };
    },
    solve(stem) {
      const [limit] = readNumbers(stem, /\$1\$ 이상 \$(\d+)\$ 이하/);
      const values = [
        ...stem.matchAll(
          /[PQR]=\(\\sqrt\{(\d+)\}\+(\d+)\)\(\\sqrt\{(\d+)\}\+(\d+)\)/g,
        ),
      ].map(
        ([, d, a, e, b]) =>
          (Math.sqrt(Number(d)) + Number(a)) *
          (Math.sqrt(Number(e)) + Number(b)),
      );
      if (values.length !== 3) return NaN;
      const [p, q, r] = values;
      let count = 0;
      for (let n = 1; n <= limit; n++)
        if (
          Math.abs(n - p) < Math.abs(n - q) &&
          Math.abs(n - p) < Math.abs(n - r)
        )
          count++;
      return count;
    },
  }),
  nativeNumericChoice({
    key: "recover-signed-radical-from-offset-product",
    title: "간격이 정해진 두 인수의 곱으로 근호식 복원하기",
    grade: "중3",
    section: "다항식의 곱셈",
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "두 인수를 가운데 식을 기준으로 합과 차로 나타낸 뒤, 남은 근호식의 제곱과 제곱근의 부호를 역으로 확인한다.",
    make(rng) {
      const { d, m, n, sameRadical, sameConstant } = pick(rng, inverseCases);
      const squareConstant = m * m + d * n * n;
      const h = pick(
        rng,
        [3, 4, 5, 6, 7].filter((value) => value * value !== squareConstant),
      );
      const u = intBetween(rng, 1, h - 1);
      const plus = h + u;
      const minus = h - u;
      const constant = squareConstant - h * h;
      const coefficient = 2 * m * n;
      const sign = pick(rng, [-1, 1]);
      const comparison = sign > 0 ? ">" : "<";
      const answer = sign * (m + n) - u;
      const missingConditions = [
        -sign * (m + n) - u,
        sign * (sameRadical[0] + sameRadical[1]) - u,
        sign * (sameConstant[0] + sameConstant[1]) - u,
      ] as const;
      const shiftError = [
        sign * (m + n),
        answer - 1,
        answer + 1,
        answer - 2,
      ].find((value) => !missingConditions.includes(value))!;
      const pairs = factorPairs(m * n);
      return {
        parameters: { d, plus, minus, constant, coefficient, sign },
        stem: String.raw`실수 $x$에 대하여 $(x+${plus})(x-${minus})=${mixed(constant, coefficient, d)}$이고 $x${comparison}${-u}$이다. 유리수 $a,b$에 대하여 $x=a+b\sqrt{${d}}$로 나타낼 때, $a+b$의 값은?`,
        answer,
        distractors: [...missingConditions, shiftError],
        solution: String.raw`두 인수를 $(x+${u})+${h}$와 $(x+${u})-${h}$로 보면 곱은 $(x+${u})^2-${h * h}$이다. 따라서 $(x+${u})^2=${mixed(squareConstant, coefficient, d)}$이다.

오른쪽을 $(p+q\sqrt{${d}})^2=p^2+${d}q^2+2pq\sqrt{${d}}$ 꼴로 나타내기 위해 $pq=${m * n}$인 자연수의 짝을 살핀다. 가능한 $(p,q)$는 ${pairs.map(([a, b]) => `$(${a}, ${b})$`).join(", ")}이고, $p^2+${d}q^2$는 차례로 $${pairs.map(([a, b]) => a * a + d * b * b).join(", ")}$이다. 이 중 값이 $${squareConstant}$인 짝은 $(${m}, ${n})$이므로 오른쪽은 $(${mixed(m, n, d)})^2$이다.

제곱근 $${mixed(m, n, d)}$의 부호는 양수이다. 주어진 부등식 $x${comparison}${-u}$에서 $x+${u}$의 부호는 ${sign > 0 ? "양수" : "음수"}이므로 $x+${u}=${mixed(sign * m, sign * n, d)}$이고 $x=${mixed(sign * m - u, sign * n, d)}$이다. $\sqrt{${d}}$가 무리수이므로 유리수 $a,b$의 짝은 한 가지이고, $a+b=${sign * m - u}${sign > 0 ? "+" : "-"}${n}=${answer}$이다.`,
      };
    },
    solve(stem) {
      const match =
        /\$\(x\+(\d+)\)\(x-(\d+)\)=(-?\d+)\+(\d+)\\sqrt\{(\d+)\}\$이고 \$x([<>])(-?\d+)\$/.exec(
          stem,
        );
      if (!match) return NaN;
      const [
        ,
        plusText,
        minusText,
        constantText,
        coefficientText,
        dText,
        sign,
        barrierText,
      ] = match;
      const [plus, minus, constant, coefficient, d, barrier] = [
        plusText,
        minusText,
        constantText,
        coefficientText,
        dText,
        barrierText,
      ].map(Number);
      const center = (plus - minus) / 2;
      const squareConstant = constant + ((plus + minus) / 2) ** 2;
      const bound = Math.floor(Math.sqrt(squareConstant));
      const matches: number[] = [];
      for (
        let a = Math.ceil(-center - bound);
        a <= Math.floor(bound - center);
        a++
      ) {
        for (let b = -bound; b <= bound; b++) {
          if (
            (a + plus) * (a - minus) + d * b * b !== constant ||
            b * (a + plus + (a - minus)) !== coefficient
          )
            continue;
          const value = a + b * Math.sqrt(d);
          if (sign === ">" ? value > barrier : value < barrier)
            matches.push(a + b);
        }
      }
      return matches.length === 1 ? matches[0] : NaN;
    },
  }),
];
