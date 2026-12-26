import { counts, guard, ratio, recount } from "./cells";
import { spec } from "../../spec";

type Row = [u: number, s: number, z: number, k: number];
const rows: Row[] = [
  [43, 68, 6, 0],
  [51, 84, 9, 1],
  [39, 62, 5, 0],
  [48, 78, 7, 1],
  [52, 89, 8, 0],
  [58, 93, 6, 1],
  [46, 77, 4, 0],
  [63, 104, 11, 1],
];

export const exactMembership = spec<Row>({
  key: "exact-membership",
  title: "세 집합 중 정확히 한 집합 또는 두 집합에 속하는 원소",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  concepts: [4],
  pre: ["h2-02-04-c5"],
  plan: "원소마다 센 횟수에서 한 번씩을 빼고 세 집합에 모두 속한 원소가 남긴 두 번의 몫을 계산한다.",
  why: "소속 횟수의 합에서 정확히 두 집합과 세 집합에 모두 든 원소의 몫을 구별한 뒤 나머지를 정한다.",
  prompt: ["한", "두"].map(
    (how) =>
      "세 유한집합 $A$, $B$, $C$에 대하여 $n(A\\cup B\\cup C)=@$, $n(A)+n(B)+n(C)=@$, $n(A\\cap B\\cap C)=@$이다. 세 집합 중 정확히 " +
      how +
      " 집합에 속하는 원소의 개수를 구하시오.",
  ),
  args: [],
  more: {
    domain:
      "합집합의 크기 39 이상 63 이하, 세 집합에 모두 속하는 원소는 4개부터 11개까지",
    when: "세 부류가 모두 있고 세 곳에 속하는 원소를 한 번만 빼면 답이 달라진다.",
    branch: "두 번 센 수 복원 / 한 번 센 수까지 복원",
    load: "세 자리 이하 덧셈과 뺄셈",
    count: 8,
    each: () => rows,
    test(u, s, z, k) {
      const y = s - u - 2 * z,
        x = u - y - z;
      if (Math.min(x, y, z) <= 0) return "빈 부류";
      return guard(
        k ? y : x,
        [u, s, z],
        [
          s - u,
          s - u - z,
          u - y,
          k ? y - z : x - z,
          k ? x : y,
          k ? y + z : x + z,
        ],
      );
    },
    twin: (...values) => ratio(...values.slice(0, -1)),
    same: (...values) => ["exact-membership:" + ratio(...values.slice(0, -1))],
  },
  make(u, s, z, k) {
    const y = s - u - 2 * z,
      x = u - y - z;
    return {
      form: k,
      branch: k ? "정확히 두 곳" : "정확히 한 곳",
      slots: [u, s, z],
      answer: `$${k ? y : x}$`,
      steps: [
        "$n(A)+n(B)+n(C)$에서는 각 원소를 그 원소가 속한 집합의 수만큼 센다.",
        `여기서 합집합의 원소를 한 번씩 빼면 $${s}-${u}=${s - u}$이다. 이때 정확히 두 집합에 속한 원소는 한 번씩, 세 집합 모두에 속한 원소는 두 번씩 남는다.`,
        `그러므로 정확히 두 집합에 속한 원소는 $${s - u}-2\\times ${z}=${y}$개이다.`,
        ...(k
          ? []
          : [
              `합집합에서 이들과 세 집합에 모두 속한 원소를 빼면 정확히 한 집합에 속한 원소는 $${u}-${y}-${z}=${x}$개이다.`,
            ]),
      ],
    };
  },
  check(slots, form) {
    return recount(slots, (u, s, z) =>
      counts(u).flatMap((one) =>
        counts(u - one)
          .filter((two) => one + two + z === u && one + 2 * two + 3 * z === s)
          .map((two) => (form ? two : one)),
      ),
    );
  },
});
