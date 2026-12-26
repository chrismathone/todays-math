import { range, int, res } from "../../check";
import { guard, ratio } from "./cells";
import { spec } from "../../spec";

const U = range(1, 18);
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const set = (xs: number[]) => "\\{" + xs.join(", ") + "\\}";
const join = (k: number, p: boolean, q: boolean) => (k ? p || q : p && q);
function read(h: number, r: number, d: number, k: number) {
  const a = U.filter((x) => Math.abs(x - h) <= r),
    b = U.filter((x) => d % x === 0);
  const c = U.filter((x) => join(k, a.includes(x), b.includes(x)));
  return { a, b, c, ans: 171 - sum(c) };
}
type Row = [h: number, r: number, d: number, k: number];
const rows: Row[] = [
  [5, 3, 16, 0],
  [6, 4, 20, 0],
  [8, 2, 30, 0],
  [8, 2, 27, 1],
  [9, 2, 18, 1],
  [10, 2, 30, 1],
];

export const negatedLink = spec<Row>({
  key: "negated-link",
  title: "두 조건을 연결한 문장의 부정과 경계",
  format: "단답형",
  difficulty: "기본",
  ability: "reasoning",
  concepts: [4],
  pre: ["h2-02-05-c2", "h2-02-04-c1"],
  plan: "먼저 조건 두 개의 진리집합을 구해 원래 조건이 참인 부분을 정한 뒤 전체집합에서 뺀다.",
  why: "연결어에 따라 공통 부분과 합친 부분을 가리고 절댓값의 두 경계를 구별한다.",
  prompt: [
    "전체집합 $U=\\{1,2,3,\\ldots,18\\}$에서 $x$에 대한 조건 $p$가 다음과 같다.\n$p:\\ |x-@|\\le @$이고 $x$는 $@$의 양의 약수이다.\n조건 $p$의 부정의 진리집합에 속하는 모든 원소의 합을 구하시오.",
    "전체집합 $U=\\{1,2,3,\\ldots,18\\}$에서 $x$에 대한 조건 $p$가 다음과 같다.\n$p:\\ |x-@|\\le @$ 또는 $x$는 $@$의 양의 약수이다.\n조건 $p$의 부정의 진리집합에 속하는 모든 원소의 합을 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "중심 5 이상 10 이하, 반경 2 이상 4 이하, 약수를 구할 수는 16 이상 30 이하",
    when: "두 조건의 참거짓 네 조합이 있고 양쪽 경계가 모두 답에 영향을 준다.",
    branch: "두 조건이 모두 참 / 적어도 한 조건이 참",
    load: "18까지의 자연수 분류",
    count: 6,
    each: () => rows,
    test(h, r, d, k) {
      const { a, b, c, ans } = read(h, r, d, k);
      if (
        new Set(U.map((x) => 2 * Number(a.includes(x)) + Number(b.includes(x))))
          .size < 4
      )
        return "빈 갈래";
      return guard(
        ans,
        [h, r, d, 18],
        [
          sum(c),
          sum(a),
          sum(b),
          sum(U) - sum(a),
          sum(U) - sum(b),
          ...[
            [false, true],
            [true, false],
            [true, true],
          ].map(([e, f]) =>
            sum(
              U.filter(
                (x) =>
                  !join(
                    k,
                    e ? Math.abs(x - h) < r : a.includes(x),
                    f ? x % d === 0 : b.includes(x),
                  ),
              ),
            ),
          ),
          sum(U.filter((x) => join(k, !a.includes(x), !b.includes(x)))),
        ],
      );
    },
    twin: (...values) => ratio(...values.slice(0, -1)),
    same: (...values) => ["negated-link:" + ratio(...values.slice(0, -1))],
  },
  make(h, r, d, k) {
    const { a, b, c, ans } = read(h, r, d, k);
    return {
      slots: [h, r, d],
      form: k,
      branch: k ? "합친 부분" : "공통 부분",
      answer: `$${ans}$`,
      steps: [
        `$|x-${h}|\\le ${r}$에서 $${h - r}\\le x\\le ${h + r}$이므로 진리집합의 원소는 $${2 * r + 1}$개이고 그 집합은 $${set(a)}$이다.`,
        `$${d}$의 양의 약수 중 $U$에 속하는 수의 집합은 $${set(b)}$이다.`,
        `두 집합의 ${k ? "합집합" : "교집합"}이 $p$의 진리집합 $${set(c)}$이다.`,
        `두 조건을 각각 부정하고 연결어도 바꾸면 $|x-${h}|>${r}$${k ? "이고" : " 또는"} $x$는 $${d}$의 양의 약수가 아니다.`,
        `부정의 진리집합은 원래 진리집합의 여집합이므로 $${set(U.filter((x) => !c.includes(x)))}$이다.`,
        `따라서 구하는 합은 $1+2+\\cdots+18-(${c.join("+")})=171-${sum(c)}=${ans}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [h, r, d] = slots.map(int);
    const xs = range(1, 18).filter((x) => {
      const outside = x < h - r || x > h + r,
        notDiv = !Number.isInteger(d / x);
      return form ? outside && notDiv : outside || notDiv;
    });
    return res(sum(xs), [
      d,
      h - r,
      h + r,
      U.filter((x) => x >= h - r && x <= h + r).length,
    ]);
  },
});
