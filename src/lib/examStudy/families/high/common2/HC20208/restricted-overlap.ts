import { counts, guard, ratio, recount } from "./cells";
import { spec } from "../../spec";

type Row = [a: number, b: number, c: number, d: number, e: number, k: number];
const rows: Row[] = [
  [13, 25, 24, 6, 11, 0],
  [18, 37, 9, 0, 0, 1],
  [17, 31, 29, 8, 14, 2],
  [16, 39, 5, 0, 0, 3],
  [12, 27, 22, 7, 10, 0],
  [21, 42, 12, 0, 0, 1],
];

export const restrictedOverlap = spec<Row>({
  key: "restricted-overlap",
  title: "포함관계 또는 서로소인 조건으로 세 집합의 합집합 구하기",
  format: "단답형",
  difficulty: "심화하",
  ability: "reasoning",
  concepts: [4],
  pre: ["h2-02-04-c3", "h2-02-04-c4"],
  plan: "포함이나 서로소 조건을 읽어 세 집합에서 사라지는 부분을 정한 뒤 두 집합씩 묶어 센다.",
  why: "집합 사이의 관계를 읽고, 이미 포함된 부분이나 겹칠 수 없는 부분을 가린 다음 합집합을 복원한다.",
  prompt: [
    "$A$가 $B$의 부분집합이고",
    "$A$와 $C$가 서로소이고",
    "$A\\cup B=B$이고",
    "$A\\cap C=\\varnothing$이고",
  ].map(
    (condition, i) =>
      "세 유한집합 $A$, $B$, $C$에 대하여 " +
      condition +
      " $n(A)=@$, " +
      (i % 2
        ? "$n(B\\cup C)=@$, $n(A\\cap B)=@$"
        : "$n(B)=@$, $n(A\\cup C)=@$, $n(A\\cap C)=@$, $n(B\\cap C)=@$") +
      "일 때, $n(A\\cup B\\cup C)$의 값을 구하시오.",
  ),
  args: [],
  more: {
    domain: "주어진 원소의 개수는 5 이상 42 이하",
    when: "포함이면 세 집합의 공통 부분이 있고 서로소이면 첫 집합과 둘째 집합만의 공통 부분이 있다.",
    branch: "한 집합이 다른 집합에 포함 / 두 집합이 서로소",
    load: "부분집합 판별과 합집합 복원",
    count: 6,
    each: () => rows,
    test(a, b, c, d, e, k) {
      if (k % 2)
        return a > c && b > c
          ? guard(a + b - c, [a, b, c], [a + b, a + b - 2 * c, b, a + b + c])
          : "영역";
      const size = c - a + d;
      if (!(0 < d && d < a && d < e && e < size && a + e - d < b))
        return "포함";
      return guard(
        b + size - e,
        [a, b, c, d, e],
        [
          b + c - e,
          b + size,
          b + size - 2 * e,
          b + size - e - d,
          b + size - e + a,
          b + size - d,
        ],
      );
    },
    twin: (a, b, c, d, e) => ratio(a, b, c, d, e),
    same: (a, b, c, d, e, k) => [
      "restricted:" +
        (k % 2
          ? ratio(Math.min(a, b), Math.max(a, b), c)
          : ratio(a, b, c, d, e)),
    ],
  },
  make(a, b, c, d, e, k) {
    const size = c - a + d,
      ans = k % 2 ? a + b - c : b + size - e;
    return {
      form: k,
      branch: k % 2 ? "두 집합이 서로소" : "한 집합이 다른 집합에 포함",
      slots: k % 2 ? [a, b, c] : [a, b, c, d, e],
      answer: `$${ans}$`,
      steps:
        k % 2
          ? [
              k === 3
                ? "$A\\cap C=\\varnothing$이므로 $A$와 $C$는 서로소이다."
                : "$A$와 $C$에 공통인 원소는 없다.",
              `따라서 $A$에서 $B\\cup C$에도 속하는 원소는 $A\\cap B$의 원소 $${c}$개뿐이다.`,
              `$B\\cup C$에 $A$의 원소 중 나머지만 더하면 $n(A\\cup B\\cup C)=${b}+(${a}-${c})=${ans}$이다.`,
            ]
          : [
              k === 2
                ? "$A\\cup B=B$이므로 $A$의 모든 원소가 $B$에 속한다."
                : "$A$가 $B$의 부분집합이므로 $A$의 모든 원소가 $B$에 속한다.",
              "따라서 $A\\cup B\\cup C=B\\cup C$이다.",
              `$n(A\\cup C)=n(A)+n(C)-n(A\\cap C)$에서 $n(C)=${c}-${a}+${d}=${size}$이다.`,
              `그러므로 $n(B\\cup C)=${b}+${size}-${e}=${ans}$이다.`,
            ],
    };
  },
  check(slots, form) {
    return recount(slots, (a, b, c, d, e) => {
      if (form % 2)
        return counts(a)
          .filter((x) => a - x === c && c <= b)
          .map((x) => x + b);
      return counts(b + c).filter((union) => {
        const justC = union - b,
          justB = union - c;
        return (
          justC >= 0 &&
          justB >= 0 &&
          a >= d &&
          e >= d &&
          b === justB + a + e - d
        );
      });
    });
  },
});
