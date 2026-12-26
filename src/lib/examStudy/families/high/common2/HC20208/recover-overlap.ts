import { spec } from "../../spec";
import { counts, guard, ratio, recount } from "./cells";

type Row = [sum: number, left: number, right: number, twice: number];
const rows: Row[] = [
  [42, 7, 11, 1],
  [34, 8, 13, 0],
  [49, 9, 6, 1],
  [41, 15, 7, 0],
  [55, 13, 14, 1],
  [46, 9, 16, 0],
  [61, 12, 7, 1],
  [37, 6, 15, 1],
];

export const recoverOverlap = spec<Row>({
  key: "recover-overlap",
  title: "한쪽에만 속하는 원소의 수로 교집합의 크기 구하기",
  format: "단답형",
  difficulty: "기본",
  ability: "calculation",
  concepts: [1],
  pre: ["h2-02-05-c3", "h2-02-04-c2"],
  plan: "두 차집합의 원소를 뺀 뒤 교집합의 원소를 몇 번씩 세었는지 따진다.",
  why: "합집합에서는 공통 원소를 한 번씩 세지만 두 집합의 원소의 개수를 더하면 두 번씩 센다.",
  prompt: ["n(A\\cup B)", "n(A)+n(B)"].map(
    (expr) =>
      "두 유한집합 $A$, $B$에 대하여 $" +
      expr +
      "=@$, $n(A-B)=@$, $n(B-A)=@$일 때, $n(A\\cap B)$의 값을 구하시오.",
  ),
  args: [],
  more: {
    domain:
      "두 차집합의 원소는 각각 6개 이상 16개 이하, 주어진 합 또는 합집합의 크기는 34 이상 61 이하",
    when: "두 차집합의 크기가 다르고 겹침을 한 번 더 세거나 덜 세면 답이 달라진다.",
    branch: "합집합에서 남은 수 / 크기의 합에서 남은 수의 절반",
    load: "두 자리 수 세 개의 차와 이등분",
    count: 8,
    each: () => rows,
    test(s, a, b, twice) {
      const left = s - a - b;
      const answer = left / (1 + twice);
      return guard(
        answer,
        [s, a, b],
        [
          twice ? left : left / 2,
          (s - a) / (1 + twice),
          (s - b) / (1 + twice),
          a + b,
        ],
      );
    },
    twin: (s, a, b) => ratio(s, Math.min(a, b), Math.max(a, b)),
    same: (s, a, b, twice) => [
      `cells:${ratio(Math.min(a, b), Math.max(a, b), (s - a - b) / (1 + twice))}`,
    ],
  },
  make(s, a, b, twice) {
    const rest = s - a - b;
    const answer = rest / (1 + twice);
    return {
      form: twice,
      branch: twice ? "두 번 센 공통 원소" : "한 번 센 공통 원소",
      slots: [s, a, b],
      answer: `$${answer}$`,
      steps: [
        "$A-B$, $A\\cap B$, $B-A$는 서로 겹치지 않고 이들을 합하면 $A\\cup B$가 된다.",
        twice
          ? "$n(A)+n(B)$에서 $A-B$와 $B-A$의 원소는 한 번씩, $A\\cap B$의 원소는 두 번씩 센다."
          : "$A\\cup B$에서 두 차집합의 원소를 제외하면 $A\\cap B$의 원소만 남는다.",
        twice
          ? `따라서 $2n(A\\cap B)=${s}-${a}-${b}=${rest}$이므로 $n(A\\cap B)=${answer}$이다.`
          : `따라서 $n(A\\cap B)=${s}-${a}-${b}=${answer}$이다.`,
      ],
    };
  },
  check(slots, form) {
    return recount(slots, (s, a, b) =>
      counts(s).filter((x) => (form ? a + x + (b + x) : a + x + b) === s),
    );
  },
});
