import { int, range, res } from "../../check";
import { positive, ask, minus, set, words, screen } from "./witness";
import { spec } from "../../spec";

const question = (pairs: string[][]) =>
  pairs.flatMap(([p, q]) =>
    words.map(
      (ask) =>
        "자연수 $x$의 범위는 $1\\le x\\le @$이다. 다음 두 조건에 대하여 명제 $p\\to q$의 " +
        (ask.endsWith("합") ? ask + "을" : ask + "를") +
        " 구하시오.\n$p:$ " +
        p +
        "\n$q:$ " +
        q,
    ),
  );
function lists(u: number, a: number, b: number, k: number) {
  const chosen = (v: number) =>
    positive(u).filter((x) => (k ? x % v === 0 : v % x === 0));
  return { P: chosen(a), Q: chosen(b) };
}
type Row = [u: number, a: number, b: number, k: number, f: number];
const rows: Row[] = [
  [11, 12, 5, 0, 0],
  [14, 3, 2, 1, 0],
  [19, 20, 9, 0, 0],
  [15, 4, 3, 1, 2],
];

export const factorWitness = spec<Row>({
  key: "factor-witness",
  title: "약수와 배수 조건의 반례",
  format: "단답형",
  difficulty: "기본",
  ability: "reasoning",
  concepts: [3],
  pre: ["h2-02-07-c1", "m1-01-02-c5"],
  plan: "가정의 약수 또는 배수에서 결론도 참인 수를 지운다.",
  why: "반례에서 가정과 결론의 참거짓이 어떻게 다른지 알아야 한다.",
  prompt: question(
    ["양의 약수", "배수"].map((w) => [
      "$x$는 $@$의 " + w + "이다.",
      "$x$는 $@$의 " + w + "이다.",
    ]),
  ),
  args: [],
  more: {
    domain:
      "자연수 범위의 끝은 11부터 19까지, 약수와 배수가 되는 기준은 2부터 20까지",
    when: "방향을 거꾸로 읽거나 가정과 결론을 동시에 참으로 두면 값이 다르다.",
    branch: "양의 약수 / 배수",
    load: "자연수 스무 개 이하",
    count: 4,
    each: () => rows,
    test(u, a, b, k, f) {
      const { P, Q } = lists(u, a, b, k);
      return screen(
        P,
        Q,
        f,
        [u, a, b],
        [
          ask(
            positive(u).filter((x) => (k ? x % b !== 0 : b % x !== 0)),
            f,
          ),
          ask(
            positive(u).filter((x) =>
              k ? x % a !== 0 && x % b !== 0 : a % x !== 0 && b % x !== 0,
            ),
            f,
          ),
        ],
      );
    },
    twin: (u, a, b) => [u, a, b].join(":"),
    same: (u, a, b, k) => {
      const { P, Q } = lists(u, a, b, k);
      return ["witness:" + P.join(",") + "/" + Q.join(",")];
    },
  },
  make(u, a, b, k, f) {
    const { P, Q } = lists(u, a, b, k),
      bad = minus(P, Q),
      ans = ask(bad, f);
    return {
      form: 3 * k + f,
      slots: [u, a, b],
      branch: k ? "배수" : "양의 약수",
      answer: `$${ans}$`,
      steps: [
        `$${u}$ 이하의 자연수에서 $${a}$의 ${k ? "배수" : "양의 약수"}는 $${set(P)}$에 속하는 수이고 $${b}$의 ${k ? "배수" : "양의 약수"}의 집합은 $${set(Q)}$이다.`,
        `반례는 가정 $p$가 참이고 결론 $q$가 거짓인 경우이므로 해당하는 수의 집합은 $${set(bad)}$이다.`,
        f
          ? `따라서 반례 중 가장 큰 수는 $${ans}$이다.`
          : `따라서 구하는 합은 $${bad.join("+")}=${ans}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [u, a, b] = slots.map(int);
    const xs = range(1, u).filter((x) =>
      form >= 3
        ? Number.isInteger(x / a) && !Number.isInteger(x / b)
        : Number.isInteger(a / x) && !Number.isInteger(b / x),
    );
    return res(form % 3 === 2 ? xs.at(-1)! : xs.reduce((s, x) => x + s, 0));
  },
});
