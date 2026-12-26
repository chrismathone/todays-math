import { counts, guard, ratio, recount } from "./cells";
import { spec } from "../../spec";

type Row = [a: number, b: number, u: number, c: number, d: number, k: number];
const rows: Row[] = [
  [21, 18, 32, 3, 5, 0],
  [17, 26, 31, 5, 3, 1],
  [23, 28, 41, 6, 4, 0],
  [25, 19, 33, 4, 6, 1],
  [29, 32, 47, 7, 4, 0],
  [27, 24, 35, 9, 5, 1],
];

export const movingCells = spec<Row>({
  key: "moving-cells",
  title: "원소를 옮긴 뒤의 합집합과 교집합",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  concepts: [1],
  pre: ["h2-02-04-c2", "h2-02-05-c3"],
  plan: "처음에 겹친 원소를 센 뒤, 바뀐 원소 중 각 부류가 합집합과 교집합 중 어느 쪽의 크기를 바꾸는지 따진다.",
  why: "두 부류가 교집합과 합집합에 미치는 영향을 구별해야 한다.",
  prompt: [
    "$B-A$의 원소 $@$개와 $A\\cup B$에 속하지 않는 $U$의 원소 $@$개를 $A$에 넣어",
    "$A\\cap B$의 원소 $@$개와 $A-B$의 원소 $@$개를 $A$에서 빼서",
  ].map(
    (change) =>
      "유한한 전체집합 $U$의 두 부분집합 $A$, $B$에 대하여 $n(A)=@$, $n(B)=@$, $n(A\\cup B)=@$이다. " +
      change +
      " 집합 $X$를 만들었다. $n(X\\cup B)-n(X\\cap B)$의 값을 구하시오.",
  ),
  args: [],
  more: {
    domain:
      "두 집합의 크기는 17부터 32까지, 바꾸는 두 부류는 각각 2개부터 9개까지",
    when: "각 부류를 선택할 수 있고 모두 반영하거나 반대로 바꾸어도 답이 다르다.",
    branch: "추가하여 공통 원소가 늘어남 / 삭제하여 공통 원소가 줄어듦",
    load: "합과 차로 처음의 교집합과 변화 계산",
    count: 6,
    each: () => rows,
    test(a, b, u, c, d, k) {
      const z = a + b - u,
        sign = k ? -1 : 1;
      if (z <= 0 || c >= (k ? z : u - a) || (k && d >= u - b)) return "옮길 수";
      const initial = u - z;
      return guard(
        initial + sign * (d - c),
        [a, b, u, c, d],
        [
          initial,
          initial - sign * c,
          initial + sign * d,
          initial + sign * (d + c),
          initial - sign * (d + c),
          initial - sign * (d - c),
          u + sign * d,
          a + b + sign * (c + d),
        ],
      );
    },
    twin: (a, b, u, c, d) => ratio(a, b, u, c, d),
    same: (a, b, u, c, d, k) => ["change:" + ratio(2 * u - a - b, c, d)],
  },
  make(a, b, u, c, d, k) {
    const z = a + b - u,
      inter = z + (k ? -c : c),
      union = u + (k ? -d : d),
      ans = union - inter;
    return {
      form: k,
      branch: k ? "공통 원소 삭제" : "공통 원소 추가",
      slots: [a, b, u, c, d],
      answer: `$${ans}$`,
      steps: [
        `$n(A)+n(B)$에서 공통 원소를 두 번씩 세므로 $n(A\\cap B)=${a}+${b}-${u}=${z}$이다.`,
        k
          ? `$A\\cap B$에서 뺀 $${c}$개는 $B$에 남으므로 합집합의 크기는 바뀌지 않고 교집합의 크기만 줄어든다.`
          : `$B-A$에서 고른 $${c}$개는 이미 $B$에 있으므로 합집합의 크기는 바뀌지 않고 교집합의 크기만 늘어난다.`,
        k
          ? `$A-B$에서 뺀 $${d}$개는 $B$에 속하지 않으므로 합집합의 크기만 줄어든다.`
          : `$A\\cup B$ 밖에서 고른 $${d}$개는 $B$에 속하지 않으므로 합집합의 크기만 늘어난다.`,
        `따라서 $n(X\\cup B)=${u}${k ? "-" : "+"}${d}=${union}$, $n(X\\cap B)=${z}${k ? "-" : "+"}${c}=${inter}$이다.`,
        `구하는 값은 $${union}-${inter}=${ans}$이다.`,
      ],
    };
  },
  check(slots, form) {
    return recount(slots, (a, b, u, c, d) =>
      counts(u)
        .filter((z) => {
          const x = a - z,
            y = b - z;
          return (
            x + y + z === u &&
            Math.min(x, y) >= 0 &&
            (form ? z >= c && x >= d : y >= c)
          );
        })
        .map(
          (z) =>
            (form ? a - z - d : a - z + d) + (form ? b - z + c : b - z - c),
        ),
    );
  },
});
