import { counts, guard, ratio, recount } from "./cells";
import { spec } from "../../spec";

type Row = [a: number, b: number, c: number, d: number, k: number];
const rows: Row[] = [
  [13, 16, 11, 6, 0],
  [15, 11, 14, 22, 1],
  [18, 21, 13, 5, 0],
  [12, 19, 17, 24, 1],
  [14, 23, 16, 7, 0],
  [22, 13, 19, 27, 1],
];

export const crossBoundary = spec<Row>({
  key: "cross-boundary",
  title: "한 집합의 안과 밖에서 두 집합의 공통 원소 세기",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  concepts: [4],
  pre: ["h2-02-06-c2", "h2-02-05-c3"],
  plan: "세 집합의 공통 부분을 매개로 한 집합 안의 합집합과 그 밖의 교집합을 연결한다.",
  why: "집합을 안팎으로 나누고 안에서 두 번 센 원소의 개수를 복원한다.",
  prompt: ["n((B\\cap C)-A)", "n(A\\cap (B\\cup C))"].map(
    (expr, i, all) =>
      "세 유한집합 $A$, $B$, $C$에 대하여 $n(A\\cap B)=@$, $n(A\\cap C)=@$, $n(B\\cap C)=@$, $" +
      expr +
      "=@$일 때, $" +
      all[1 - i] +
      "$의 값을 구하시오.",
  ),
  args: [],
  more: {
    domain: "두 집합의 교집합의 크기는 11 이상 23 이하",
    when: "공통 부분과 세 곳의 두 집합에만 속한 부분이 모두 비어 있지 않다.",
    branch: "밖에서 안으로 / 안에서 밖으로",
    load: "두 차례의 차와 합",
    count: 6,
    each: () => rows,
    test(a, b, c, d, k) {
      const z = k ? a + b - d : c - d;
      if (z <= 0 || z >= Math.min(a, b, c)) return "공통 부분";
      return guard(
        k ? c - z : a + b - z,
        [a, b, c, d],
        k
          ? [c, c - 2 * z, c - d, c + z]
          : [a + b, a + b - 2 * z, a + b - d, a + b - c, a + b + z],
      );
    },
    twin: (a, b, c, d) => ratio(Math.min(a, b), Math.max(a, b), c, d),
    same: (a, b, c, d, k) => [
      "inside:" +
        ratio(Math.min(a, b), Math.max(a, b), k ? a + b - d : c - d, c),
    ],
  },
  make(a, b, c, d, k) {
    const z = k ? a + b - d : c - d,
      ans = k ? c - z : a + b - z;
    const split = `$B\\cap C$의 원소는 $A$에 속하는 것과 속하지 않는 것으로 나뉜다.`;
    const repeat =
      "$A\\cap B$와 $A\\cap C$의 합집합은 $A\\cap (B\\cup C)$이고 교집합은 $A\\cap B\\cap C$이다.";
    return {
      form: k,
      slots: [a, b, c, d],
      branch: k ? "밖의 교집합" : "안의 합집합",
      answer: `$${ans}$`,
      steps: k
        ? [
            repeat,
            `세 집합에 모두 속하는 원소는 두 번씩 세었으므로 $n(A\\cap B\\cap C)=${a}+${b}-${d}=${z}$이다.`,
            split,
            `따라서 $n((B\\cap C)-A)=${c}-${z}=${ans}$이다.`,
          ]
        : [
            split,
            `$n(A\\cap B\\cap C)=${c}-${d}=${z}$이다.`,
            repeat,
            `두 번씩 센 공통 원소를 한 번씩 빼면 $n(A\\cap (B\\cup C))=${a}+${b}-${z}=${ans}$이다.`,
          ],
    };
  },
  check(slots, form) {
    return recount(slots, (a, b, c, d) =>
      counts(Math.min(a, b, c)).flatMap((z) => {
        const pieces = [a - z, b - z, c - z, z];
        const inside = pieces[0] + pieces[1] + pieces[3],
          outside = pieces[2];
        return (form ? inside : outside) === d ? [form ? outside : inside] : [];
      }),
    );
  },
});
