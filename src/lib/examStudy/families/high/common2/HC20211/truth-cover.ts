import { eq, int, range, res } from "../../check";
import { differs, sum, set } from "./numbers";
import { spec } from "../../spec";

function build(
  a: number,
  b: number,
  c: number,
  d: number,
  u: number,
  k: number,
) {
  const U = [a, b, c],
    values = range(1, u);
  const prime = (v: number) =>
    v > 1 && range(2, Math.floor(Math.sqrt(v))).every((q) => v % q !== 0);
  const cols = U.map((x) =>
    values.filter((m) => (k ? d % (x + m) === 0 : prime(x * m + 1))),
  );
  const good = values.filter((m) =>
    k ? cols.some((xs) => xs.includes(m)) : cols.every((xs) => xs.includes(m)),
  );
  const score = (xs: number[]) => xs.length;
  return { U, values, cols, good, answer: score(good), score };
}
type Row = [a: number, b: number, c: number, d: number, u: number, k: number];
const rows: Row[] = [
  [1, 6, 10, 1, 10, 0],
  [1, 2, 3, 12, 9, 1],
  [4, 10, 12, 1, 13, 0],
  [2, 4, 5, 24, 10, 3],
];

export const truthCover = spec<Row>({
  key: "truth-cover",
  title: "진리집합이 전체집합이거나 비지 않게 하는 자연수",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  concepts: [4],
  pre: ["h2-02-09-c4"],
  plan: "전체집합의 원소마다 조건을 참으로 만드는 수를 모은 뒤 전체와 일치해야 하는지 한 원소면 되는지 구별한다.",
  why: "주어진 원소마다 가능한 상수를 찾고, 이들 집합의 교집합과 합집합 중 필요한 것을 정한다.",
  prompt: [
    "전체집합 $U=\\{@,@,@\\}$에서 $x$에 대한 조건 ‘$mx+1$은 소수이다.’의 진리집합을 $P$라 한다.\n$1\\le m\\le @$인 자연수 $m$ 중 $P=U$를 만족시키는 수의 개수를 구하시오.",
    "전체집합 $U=\\{@,@,@\\}$에서 $x$에 대한 조건 ‘$x+m$은 $@$의 양의 약수이다.’의 진리집합을 $P$라 한다.\n$1\\le m\\le @$인 자연수 $m$ 중 $P\\ne\\varnothing$을 만족시키는 수의 개수를 구하시오.",
  ],
  args: [],
  more: {
    domain: "전체 원소 셋과 자연수 후보 9부터 13개까지",
    when: "세 조건이 각각 필요하며 목표를 맞바꾸거나 중복을 허용하면 답이 달라진다.",
    branch: "진리집합 전체 / 진리집합이 비지 않음",
    load: "가장 큰 검사 대상은 169",
    // 네 값 중 3이 두 번이어서 답별 한도를 둘로 두되 검토한 네 조건만 공급한다.
    count: 6,
    each: () => rows,
    test(a, b, c, d, u, k) {
      const { answer, cols, values, U, score, good } = build(a, b, c, d, u, k);
      const wrong = values.filter((m) =>
        k
          ? cols.every((xs) => xs.includes(m))
          : cols.some((xs) => xs.includes(m)),
      );
      const missed = U.map((_, i) =>
        score(
          values.filter((m) =>
            cols
              .filter((_, j) => i !== j)
              .map((s) => s.includes(m))
              [k ? "some" : "every"](Boolean),
          ),
        ),
      );
      return differs(
        answer,
        [...U, d, u],
        [
          sum(good),
          good.length - 1,
          score(wrong),
          ...missed,
          ...cols.map(score),
          k
            ? score(cols.flat())
            : sum(
                values.filter(
                  (m) => cols.filter((s) => s.includes(m)).length >= 2,
                ),
              ),
        ],
      );
    },
    twin: (...v) => v.join(":"),
    same: (...v) => ["truth-cover:" + v.join(":")],
  },
  make(a, b, c, d, u, k) {
    const { answer, cols, good, U } = build(a, b, c, d, u, k);
    return {
      branch: k ? "비어 있지 않음" : "전체와 일치",
      form: k ? 1 : 0,
      slots: k ? [a, b, c, d, u] : [a, b, c, u],
      answer: `$${answer}$`,
      steps: [
        k
          ? "$P\\ne\\varnothing$이려면 어떤 원소가 조건을 만족해야 한다."
          : "$P=U$이려면 세 원소가 모두 조건을 만족해야 한다.",
        k
          ? `$${d}$의 양의 약수에서 $x$를 빼서 $1$ 이상 $${u}$ 이하인 $m$을 남긴다.`
          : `$m$을 $1$부터 $${u}$까지 넣어 $mx+1$이 소수인 경우를 확인한다. $1$이 아닌 합성수에는 제곱근 이하인 소인수가 있으므로 이 범위의 소수로 나누어 보면 된다.`,
        ...U.map(
          (x, i) =>
            `$x=${x}$일 때 ${k ? `$x+m$이 $${d}$의 양의 약수가` : `$mx+1$이 소수가`} 되는 $m$의 집합은 $${set(cols[i])}$이다.`,
        ),
        `따라서 세 집합의 ${k ? "합집합" : "교집합"}은 $${set(good)}$이다. 상한 $m=${u}$도 들어 있으므로 구하는 개수는 $${answer}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [a, b, c, d, u] = slots.map(int);
    const good = range(1, form ? u : d).filter((m) => {
      const hits = [a, b, c].filter((x) => {
        if (form) return Number.isInteger(d / (x + m));
        const y = m * x + 1;
        return range(1, y).filter((v) => y % v === 0).length === 2;
      });
      return form ? hits.length > 0 : hits.length === 3;
    });
    return res(good.length, [
      eq("x", a),
      eq("x", b),
      eq("x", c),
      eq("m", form ? u : d),
    ]);
  },
});
