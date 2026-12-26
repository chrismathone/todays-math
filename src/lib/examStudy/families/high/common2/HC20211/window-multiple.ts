import { int, range, res } from "../../check";
import { differs, set, sum } from "./numbers";
function windows(u: number, w: number, d: number, k: number) {
  const starts = range(1, u),
    multiples = range(1, Math.floor((u + w) / d)).map((i) => d * i);
  const groups = multiples.map((v) =>
    starts.filter((m) => m <= v && v <= m + w),
  );
  const good = starts.filter(
    (m) => Boolean(k) !== groups.some((g) => g.includes(m)),
  );
  return { multiples, groups, good, ans: sum(good) };
}
import { spec } from "../../spec";

type Row = [u: number, w: number, d: number, k: number];
const rows: Row[] = [
  [9, 2, 4, 0],
  [18, 3, 8, 1],
  [13, 2, 5, 0],
  [21, 4, 7, 1],
];

export const windowMultiple = spec<Row>({
  key: "window-multiple",
  title: "연속한 자연수 사이의 배수와 명제의 참거짓",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  concepts: [2],
  pre: ["h2-02-09-c3", "h2-02-07-c1"],
  plan: "배수 하나를 고정하고 그 수가 범위 안에 드는 시작점을 모은 뒤 주어진 한정어에 맞추어 고른다.",
  why: "배수가 안쪽에만 있을 때도 찾아야 하고 시작점의 제한과 나머지 조건도 함께 보아야 한다.",
  prompt: [
    "어떤 원소 $x$에 대하여 $x$는 $@$의 배수이다.",
    "모든 원소 $x$에 대하여 $x$를 $@$로 나눈 나머지는 양수이다.",
  ].map(
    (q) =>
      "자연수 $m$에 대하여 $1\\le m\\le @$이고 $U$는 $m\\le x\\le m+@$인 정수 $x$의 집합이다. 다음 명제가 참이 되도록 하는 $m$의 합을 구하시오.\n$U$의 " +
      q,
  ),
  args: [],
  more: {
    domain: "시작점은 1 이상 21 이하, 연속한 정수는 3개부터 5개까지",
    when: "범위가 비지 않으며 양 끝만 확인한 값이나 한쪽 끝을 뺀 합과 다르다.",
    branch: "배수가 하나라도 있음 / 나머지가 전부 양수",
    load: "배수 세 개와 전체집합의 범위 비교",
    count: 4,
    each: () => rows,
    test(u, w, d, k) {
      const { ans } = windows(u, w, d, k);
      const xs = range(1, u);
      return differs(
        ans,
        [u, w, d],
        [
          sum(xs) - ans,
          sum(
            xs.filter((m) => Boolean(k) !== (m % d === 0 || (m + w) % d === 0)),
          ),
          sum(xs.filter((m) => Boolean(k) !== (m % d === 0))),
          windows(u, w - 1, d, k).ans,
          windows(u + 1, w, d, k).ans,
          windows(u, w, d + 1, k).ans,
        ],
      );
    },
    twin: (...values) => values.join(":"),
    same: (...values) => ["window-multiple:" + values.join(":")],
  },
  make(u, w, d, k) {
    const { ans, multiples, groups, good } = windows(u, w, d, k);
    return {
      form: k,
      branch: k ? "나머지가 양수" : "배수가 존재",
      slots: [u, w, d],
      answer: `$${ans}$`,
      steps: [
        `$x$가 될 수 있는 수는 $1$ 이상 $${u + w}$ 이하이다. 그중 $${d}$의 배수는 $${multiples.join(", ")}$이다.`,
        `배수 하나를 $b$라 하면 $m\\le b\\le m+${w}$이므로 $b-${w}\\le m\\le b$이고 $1\\le m\\le ${u}$이다.`,
        `각 배수가 들어가는 $m$의 집합은 차례로 $${groups.map(set).join(", ")}$이다.`,
        `${k ? "배수가 한 개도 없어야 하므로 이 집합들에 들지 않는" : "한 배수라도 들어가면 되므로 이 집합들을 합쳐 얻는"} 수의 집합은 $${set(good)}$이다.`,
        `따라서 구하는 합은 $${good.join("+")}=${ans}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [u, w, d] = slots.map(int);
    return res(
      sum(
        range(1, u).filter((m) =>
          form
            ? range(m, m + w).every((x) => x % d > 0)
            : range(m, m + w).some((x) => Number.isInteger(x / d)),
        ),
      ),
    );
  },
});
