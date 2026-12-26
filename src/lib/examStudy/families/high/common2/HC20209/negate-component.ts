import { int, range, res } from "../../check";
import { guard, ratio } from "./cells";
import { spec } from "../../spec";

const U = range(1, 16);
const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
const set = (xs: number[]) => "\\{" + xs.join(", ") + "\\}";
function work(d: number, m: number, k: number) {
  const P = U.filter((x) => (k ? x % d === 0 : d % x === 0));
  const both = (x: number) => P.includes(x) && x <= m,
    either = (x: number) => P.includes(x) || x <= m;
  const A = U.filter(k ? either : both),
    B = U.filter((x) => (k ? P.includes(x) || x > m : P.includes(x) && x > m));
  const a = sum(A),
    b = sum(B),
    gap = b - a;
  const negAll = U.filter((x) => !A.includes(x)),
    other = sum(U.filter(k ? both : either));
  return { P, A, B, a, b, gap, negAll, other, omit: b - B.at(-1)! };
}
function audit(d: number, m: number, k: number) {
  const { P, a, b, gap, negAll, other, omit } = work(d, m, k);
  return guard(
    gap,
    [m, d, 16],
    [
      b - other,
      sum(negAll) - a,
      -gap,
      omit - a,
      0,
      sum(
        U.filter((x) =>
          k ? !P.includes(x) || x <= m : !P.includes(x) && x <= m,
        ),
      ) - a,
      sum(
        U.filter((x) =>
          k ? P.includes(x) || x >= m : P.includes(x) && x >= m,
        ),
      ) - a,
    ],
  );
}
type Row = [d: number, m: number, k: number];
const rows: Row[] = [
  [20, 4, 0],
  [3, 7, 1],
  [30, 5, 0],
  [5, 8, 1],
];

export const negateComponent = spec<Row>({
  key: "negate-component",
  title: "한 조건만 부정했을 때 바뀌는 진리집합",
  format: "서술형",
  difficulty: "심화하",
  ability: "reasoning",
  concepts: [5],
  pre: ["h2-02-04-c1", "h2-02-05-c2"],
  plan: "한 조건만 부정하면 다른 조건은 그대로 두고 해당하는 진리집합만 여집합으로 바꾼다.",
  why: "바꾸기 전과 후의 두 집합을 구별한 뒤 각 원소의 합이 얼마나 변하는지 비교한다.",
  prompt: ["양의 약수", "배수"].map(
    (word, k) =>
      "전체집합 $U=\\{1,2,3,\\ldots,16\\}$에서 $x$에 대한 두 조건을 다음과 같이 정한다.\n$p:$ $x$는 $@$의 " +
      word +
      "이다.\n$q:x\\le @$\n두 조건을 ‘" +
      (k ? "또는’이라는" : "이고’라는") +
      " 말로 연결한 조건의 진리집합을 $A$라 하자. 이때 $q$만 그 부정으로 바꾸어 얻은 조건의 진리집합을 $B$라 하자. 두 집합의 원소의 합을 각각 $a$, $b$라 할 때, $b-a$의 값을 구하시오. 바꾼 조건의 뜻을 말로 쓰고 두 진리집합을 구하는 과정을 보이시오.",
  ),
  args: [],
  more: {
    domain: "전체집합은 1부터 16까지, 약수 또는 배수 조건과 부등식",
    when: "한쪽만 부정한 값은 전체를 부정하거나 반대로 읽은 값과 다르다.",
    branch: "두 조건의 교집합 / 두 조건의 합집합",
    load: "원소 열여섯 개의 분류",
    count: 4,
    each: () => rows,
    test(d, m, k) {
      return audit(d, m, k);
    },
    audit,
    twin: (...values) => ratio(...values.slice(0, -1)),
    same: (...values) => ["negate-component:" + ratio(...values.slice(0, -1))],
  },
  make(d, m, k) {
    const { P, A, B, a, b, gap, negAll, other, omit } = work(d, m, k);
    return {
      form: k,
      slots: [d, m],
      branch: k ? "합집합" : "교집합",
      answer: `$${gap}$`,
      answerError: `차의 순서를 바꾸어 $${-gap}$을 썼다.`,
      steps: [
        `$U$에서 $${d}$의 ${k ? "배수" : "양의 약수"}를 모으면 $${set(P)}$이다.`,
        [
          `$x\\le ${m}$인 부분과 ${k ? "합치면" : "겹치는 부분을 고르면"} $A=${set(A)}$이고 $a=${a}$이다.`,
          "두 조건의 진리집합은 찾았으나 원래 조건의 진리집합이나 합에 오류가 있다.",
          "각 원소를 두 조건에 직접 넣어도 된다.",
          `연결어를 바꾸어 $a=${other}$로 구했다.`,
          [],
          { points: 2, evidence: "처음 조건의 진리집합과 원소의 합" },
        ],
        [
          k
            ? `$${d}$의 배수이거나 $${m}$보다 큰 수를 고른다. 따라서 $B=${set(B)}$이고 $n(B)=${B.length}$이다.`
            : `$${d}$의 양의 약수 중 $${m}$보다 큰 수를 고른다. 따라서 $B=${set(B)}$이고 $n(B)=${B.length}$이다.`,
          "바꾼 조건을 말로 옳게 썼으나 해당하는 원소를 잘못 골랐다.",
          "대입표에서 둘째 조건의 참거짓만 뒤집어 설명해도 된다.",
          `조건 전체를 부정하여 $B=${set(negAll)}$라고 보았다.`,
          [],
          { points: 2, evidence: "둘째 조건만 뒤집은 뜻과 새 진리집합" },
        ],
        [
          `$b=${B.join("+")}=${b}$이므로 $b-a=${b}-${a}=${gap}$이다.`,
          "",
          "두 집합에서 공통인 수를 지우고 나머지로 차를 구해도 된다.",
          `가장 큰 원소를 합에서 빠뜨려 $b=${omit}$로 구했다.`,
          undefined,
          { points: 1, evidence: "두 합의 차를 구하는 과정" },
        ],
        `구하는 값은 $${gap}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [d, m] = slots.map(int);
    let a = 0,
      b = 0;
    for (let i = 1; i <= 16; i++) {
      const first = form ? Number.isInteger(i / d) : Number.isInteger(d / i);
      if (form ? first || i <= m : first && i <= m) a += i;
      if (form ? first || i >= m + 1 : first && i >= m + 1) b += i;
    }
    return res(
      b - a,
      [a],
      [
        range(1, 16).filter((x) =>
          form ? x % d === 0 || x > m : d % x === 0 && x > m,
        ).length,
      ],
      [b],
    );
  },
});
