import { intBetween } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

export const M2_LOWER_MCQ = [
  nativeNumericChoice({
    key: "period-order-from-two-positions",
    title: "멀리 떨어진 두 자리에서 순환마디 되찾기",
    grade: "중2",
    section: "순환소수",
    difficulty: "심화하",
    basis:
      "반복되지 않는 첫 자리를 빼고 서로 다른 두 자릿수의 위치로 순환마디를 복원한다.",
    make(rng) {
      const a = intBetween(rng, 1, 3);
      const b = intBetween(rng, 4, 6);
      const c = intBetween(rng, 7, 9);
      const digits = [a, b, c];
      const orders = [
        [a, b, c],
        [a, c, b],
        [b, a, c],
        [b, c, a],
        [c, a, b],
        [c, b, a],
      ];
      const order = orders.splice(intBetween(rng, 0, orders.length - 1), 1)[0];
      orders.splice(intBetween(rng, 0, orders.length - 1), 1);
      const firstOffset = intBetween(rng, 0, 2);
      const laterOffset = (firstOffset + intBetween(rng, 1, 2)) % 3;
      const first = 3 * intBetween(rng, 4, 18) + 2 + firstOffset;
      const later = 3 * intBetween(rng, 19, 34) + 2 + laterOffset;
      const pos = (index: number) => ["첫째", "둘째", "셋째"][index];
      return {
        parameters: { digits, order, first, later },
        stem: `어떤 순환소수는 소수점 아래 첫째 자리 $0$ 뒤부터 길이가 $3$인 순환마디가 바로 반복된다. 순환마디는 $${a}$, $${b}$, $${c}$를 한 번씩 써서 만든다. 소수점 아래 $${first}$번째 숫자가 $${order[firstOffset]}$이고 $${later}$번째 숫자가 $${order[laterOffset]}$일 때, 순환마디의 숫자를 순서대로 쓴 세 자리 수는?`,
        answer: Number(order.join("")),
        distractors: [
          Number(orders[0].join("")),
          Number(orders[1].join("")),
          Number(orders[2].join("")),
          Number(orders[3].join("")),
        ],
        solution: `소수점 아래 둘째 자리부터 순환하므로, 소수점 아래 $n$번째 자리는 반복 부분에서 $n-1$번째이다. 이를 $3$으로 나눈 나머지가 $1$, $2$, $0$이면 순환마디의 첫째, 둘째, 셋째 숫자에 해당한다. $${first - 1}$을 $3$으로 나눈 나머지는 $${(first - 1) % 3}$이므로 순환마디의 ${pos(firstOffset)} 숫자는 $${order[firstOffset]}$이다. $${later - 1}$을 $3$으로 나눈 나머지는 $${(later - 1) % 3}$이므로 ${pos(laterOffset)} 숫자는 $${order[laterOffset]}$이다. 나머지 한 자리에는 아직 쓰지 않은 숫자를 넣어 $${order.join("")}$을 얻는다.`,
      };
    },
    solve(stem) {
      const [a, b, c, p, d, q, e] = readNumbers(
        stem,
        /첫째 자리 \$0\$ 뒤부터 길이가 \$3\$인 순환마디.*\$([1-9])\$, \$([1-9])\$, \$([1-9])\$를 한 번씩.*\$(\d+)\$번째 숫자가 \$([1-9])\$이고 \$(\d+)\$번째 숫자가 \$([1-9])\$/,
      );
      const digits = [a, b, c];
      const found: number[] = [];
      for (const x of digits)
        for (const y of digits)
          for (const z of digits) {
            if (new Set([x, y, z]).size !== 3) continue;
            const expansion = "0" + [x, y, z].join("").repeat(q);
            if (
              Number(expansion[p - 1]) === d &&
              Number(expansion[q - 1]) === e
            )
              found.push(100 * x + 10 * y + z);
          }
      return found.length === 1 ? found[0] : NaN;
    },
  }),
  nativeNumericChoice({
    key: "polynomial-difference-chain",
    title: "두 다항식의 차를 이어 새 식의 계수 구하기",
    grade: "중2",
    section: "다항식의 덧셈과 뺄셈",
    difficulty: "심화하",
    basis:
      "차로 주어진 두 다항식을 조합해 공통 중간 항을 없애고 음의 계수를 처리한다.",
    make(rng) {
      const b = intBetween(rng, 2, 5);
      const a = intBetween(rng, 3 * b + 1, 3 * b + 12);
      const p = intBetween(rng, 2, 7);
      const q = intBetween(rng, 2, 8);
      const r = intBetween(rng, 1, 4);
      const s = intBetween(rng, 1, 5);
      return {
        parameters: { a, b, p, q, r, s },
        stem: `$P-Q=${p}x^2+${a}x-${r}$이고 $Q-R=-${q}x^2-${b}x+${s}$일 때, 다항식 $2P-Q-R$에서 $x$의 계수는?`,
        answer: 2 * a - b,
        distractors: [a - b, a + b, 2 * a + b, 2 * a - 2 * b],
        solution: `구하려는 식을 $2(P-Q)+(Q-R)$로 묶으면 $P$, $Q$, $R$을 각각 구할 필요가 없다. 첫째 괄호의 $x$의 계수는 $${a}$이므로 두 배를 하면 $${2 * a}$이고, 둘째 괄호의 $x$의 계수는 $-${b}$이다. $x^2$항과 상수항은 $x$항의 계수에 영향을 주지 않으므로 구하려는 계수는 $${2 * a}-${b}=${2 * a - b}$이다.`,
      };
    },
    solve(stem) {
      const [p, a, r, q, b, s] = readNumbers(
        stem,
        /P-Q=(\d+)x\^2\+(\d+)x-(\d+)\$이고 \$Q-R=-(\d+)x\^2-(\d+)x\+(\d+).*2P-Q-R/,
      );
      // P can be taken as zero: the requested combination is unchanged by
      // adding the same polynomial to P, Q and R. Evaluate at ±1 to cancel
      // the even-degree and constant terms.
      const at = (x: number) => {
        const Q = -(p * x * x + a * x - r);
        const R = Q - (-q * x * x - b * x + s);
        return -Q - R;
      };
      return (at(1) - at(-1)) / 2;
    },
  }),
];
