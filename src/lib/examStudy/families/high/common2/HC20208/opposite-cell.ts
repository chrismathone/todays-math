import { counts, guard, ratio, recount } from "./cells";
import { spec } from "../../spec";

type Row = [a: number, b: number, x: number, u: number, one: number];
const rows: Row[] = [
  [17, 12, 6, 0, 0],
  [9, 14, 12, 0, 0],
  [25, 18, 8, 0, 0],
  [13, 19, 11, 39, 1],
  [16, 21, 10, 32, 1],
  [18, 11, 9, 35, 1],
];

export const oppositeCell = spec<Row>({
  key: "opposite-cell",
  title: "여집합의 크기와 두 차집합의 크기 차",
  format: "단답형",
  difficulty: "기본",
  ability: "reasoning",
  concepts: [2],
  pre: ["h2-02-04-c2", "h2-02-05-c3"],
  plan: "두 집합의 원소의 개수 차에서 두 집합에 공통인 원소의 몫이 사라짐을 이용한다.",
  why: "두 여집합의 크기로 비교할 때와 한쪽만 여집합으로 주어질 때 필요한 정보가 다르다.",
  prompt: [
    "유한한 전체집합 $U$의 두 부분집합 $A$, $B$에 대하여 $n(A^C)=@$, $n(B^C)=@$,$n(A-B)=@$일 때, $n(B-A)$의 값을 구하시오.",
    "원소가 $@$개인 전체집합 $U$의 두 부분집합 $A$, $B$에 대하여 $n(A)=@$, $n(B^C)=@$,$n(A-B)=@$일 때, $n(B-A)$의 값을 구하시오.",
  ],
  args: [],
  more: {
    domain: "두 집합 또는 여집합의 크기는 9부터 25까지, 한쪽은 6부터 12까지",
    when: "크기의 차가 0이 아니고 여집합을 바꾸어 읽어도 답이 달라진다.",
    branch: "두 여집합의 차 / 한쪽의 여집합으로 복원",
    load: "두 자리 수의 덧셈과 뺄셈",
    count: 6,
    each: () => rows,
    test(a, b, x, u, one) {
      const delta = one ? u - b - a : a - b;
      const y = x + delta;
      if (one ? x >= a || x >= b || a - x <= 0 || y >= u - b : x >= b)
        return "빈 칸";
      return guard(y, [a, b, x, u], [x - delta, x + b - a, x, x + b, x - b]);
    },
    twin: (a, b, x, u) => ratio(a, b, x, u),
    same: (a, b, x, u, one) => ["diff:" + ratio(x, one ? u - b - a : a - b)],
  },
  make(a, b, x, u, one) {
    const y = x + (one ? u - b - a : a - b);
    return {
      form: one,
      slots: one ? [u, a, b, x] : [a, b, x],
      branch: one ? "한 여집합 복원" : "두 여집합의 차",
      answer: `$${y}$`,
      steps: [
        "$n(B)$와 $n(A)$에는 $n(A\\cap B)$가 똑같이 들어 있으므로 $n(B)-n(A)=n(B-A)-n(A-B)$이다.",
        one
          ? `$n(B)=${u}-${b}=${u - b}$이므로 $n(B)-n(A)=${u - b}-${a}=${u - b - a}$이다.`
          : `$n(B)-n(A)=\\{n(U)-${b}\\}-\\{n(U)-${a}\\}=${a}-${b}=${a - b}$이다.`,
        `따라서 $n(B-A)=${x}${y > x ? "+" : ""}${y - x}=${y}$이다.`,
      ],
    };
  },
  check(slots, form) {
    return recount(slots, (...v) => {
      const [u, a, b, x] = form ? v : [v[0] + v[1], ...v];
      return counts(u).filter((y) =>
        counts(u).some((z) => {
          const outside = b - x;
          return (
            outside >= 0 &&
            x + y + z + outside === u &&
            (form ? x + z : y + outside) === a
          );
        }),
      );
    });
  },
});
