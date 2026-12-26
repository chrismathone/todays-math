import { int, range, res } from "../../check";
import { sum, set } from "../HC20210/witness";
import { spec } from "../../spec";

function read(a: number, b: number, d: number, k: number) {
  const div = (n: number) => range(1, n).filter((x) => n % x === 0),
    D = div(d),
    Q = k === 2 ? [a, 2, b] : k ? div(a) : [a, b];
  const select = (roots: number[]) =>
    range(1, d).filter((m) => roots.every((x) => D.includes(x + m)));
  const M = select(Q);
  return { D, Q, select, M, ans: sum(M) };
}
type Row = [a: number, b: number, d: number, k: number];
const rows: Row[] = [
  [2, 7, 30, 0],
  [1, 5, 72, 2],
  [3, 7, 24, 0],
  [9, 0, 120, 1],
];

export const reverseShift = spec<Row>({
  key: "reverse-shift",
  title: "역이 참이 되도록 하는 자연수의 합",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  concepts: [4],
  pre: ["h2-02-10-c3"],
  plan: "역에서 가정이 되는 값마다 조건을 참으로 만드는 자연수의 집합을 구해 공통 원소를 남긴다.",
  why: "가정이 참인 후보를 찾고 각 후보의 제한을 빠짐없이 반영한다.",
  prompt: [
    "$q:x^2-@x+@=0$",
    "$q:$ $x$는 $@$의 양의 약수이다.",
    "$q:$ $x$는 $@$, $2$, $@$ 중 하나이다.",
  ].map(
    (q) =>
      "자연수 $x$에 대한 두 조건은 다음과 같다.\n$p:$ $x+m$은 $@$의 양의 약수이다.\n" +
      q +
      "\n명제 $p\\to q$의 역이 참이 되도록 하는 자연수 $m$의 합을 구하시오.",
  ),
  args: [],
  more: {
    domain: "서로 다른 두 양의 정수근 또는 서로 다른 자연수 셋",
    when: "원래 조건은 각 후보에서 실제로 참인 경우가 있고 한 후보를 빠뜨리면 값이 달라진다.",
    branch: "서로 다른 두 근 / 자연수 셋",
    load: "약수 열여섯 개 이하",
    count: 4,
    each: () => rows,
    test(a, b, d, k) {
      const { D, Q, ans, select } = read(a, b, d, k);
      if (k === 2 && Q.every((x) => D.includes(x))) return "자연수 범위";
      return [
        a,
        b,
        d,
        a + b,
        a * b,
        ...(k === 2 ? [] : [sum(Q)]),
        0,
        ...Q.map((x) => sum(select(Q.filter((y) => x !== y)))),
        sum(select(Q.slice(0, 1))),
        sum(select(Q.slice(-1))),
        sum(
          range(1, d).filter((m) =>
            D.filter((x) => x > m).every((x) => Q.includes(x - m)),
          ),
        ),
        sum(range(1, d).filter((m) => Q.some((x) => D.includes(m + x)))),
      ].includes(ans)
        ? "반대 방향 또는 일부만 확인"
        : false;
    },
    twin: (a, b, d) => [a, b, d].join("/"),
    same: (a, b, d, k) => [
      "reverse-candidates:" + read(a, b, d, k).Q.join(",") + ":" + d,
    ],
  },
  make(a, b, d, k) {
    const { D, Q, ans, M } = read(a, b, d, k);
    return {
      form: k,
      slots: k === 2 ? [d, a, b] : k ? [d, a] : [d, a + b, a * b],
      branch: k === 2 ? "세 수의 목록" : k ? "약수 셋" : "두 양의 근",
      answer: `$${ans}$`,
      steps: [
        "역은 $q\\to p$이다. 따라서 $q$가 참인 수는 빠짐없이 $p$도 참이어야 한다.",
        k === 2
          ? `조건에서 $q$의 진리집합은 $${set(Q)}$이다.`
          : k
            ? `$${a}$의 양의 약수를 모으면 $q$의 진리집합은 $${set(Q)}$이다.`
            : `$x^2-${a + b}x+${a * b}=(x-${a})(x-${b})$이므로 $q$의 진리집합은 $${set(Q)}$이다.`,
        `$${d}$의 양의 약수의 집합은 $${set(D)}$이다. 각 약수에서 해당하는 $x$를 빼고 양수만 남긴다.`,
        ...Q.map(
          (x) =>
            `$x=${x}$일 때 가능한 $m$의 집합은 $${set(D.filter((v) => v > x).map((v) => v - x))}$이다.`,
        ),
        `이 집합들의 교집합은 $${set(M)}$이므로 구하는 합은 $${M.join("+")}=${ans}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [d, h, v] = slots.map(int);
    const flags =
      form === 2
        ? [h, 2, v]
        : range(1, form ? h : v).filter((x) =>
            form ? Number.isInteger(h / x) : x * x + v === h * x,
          );
    const hits = range(1, d).filter(
      (m) => !flags.some((x) => d % (x + m) !== 0),
    );
    return res(sum(hits));
  },
});
