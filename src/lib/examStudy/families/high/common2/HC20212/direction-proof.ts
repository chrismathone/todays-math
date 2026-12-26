import { need, res, int, range } from "../../check";
import { minus, set, sum } from "../HC20210/witness";
import { differs } from "../HC20211/numbers";
import { spec } from "../../spec";

function diagram(a: number, b: number, k: number) {
  const div = (n: number) => range(1, n).filter((x) => n % x === 0);
  if (k === 2) {
    const W = minus(range(a - 2, b + 1), [a, b]);
    return { P: [a, b], Q: [a - 2, b + 1], W, total: sum(W) };
  }
  const P = k === 1 ? [a, b] : div(a),
    Q =
      k === 3
        ? div(b).filter((x) => x % 3 === 0)
        : k
          ? range(a - 1, b + 1)
          : div(b);
  const W = k === 1 ? minus(Q, P) : minus(P, Q);
  return { P, Q, W, total: sum(W) };
}
type Row = [a: number, b: number, k: number];
const rows: Row[] = [
  [24, 6, 0],
  [4, 8, 1],
  [30, 15, 3],
  [4, 9, 2],
];

export const directionProof = spec<Row>({
  key: "direction-proof",
  title: "역과 대우의 참거짓을 근거와 반례로 밝히기",
  format: "서술형",
  difficulty: "심화하",
  ability: "reasoning",
  concepts: [4],
  pre: ["h2-02-10-c3"],
  plan: "두 조건을 맞바꾼 명제와 부정한 뒤 맞바꾼 명제를 쓰고, 거짓인 쪽의 반례를 분류한다.",
  why: "참인 한 방향은 후보 전부를 확인하고 다른 한 방향에서는 틀리는 값 전체를 빠짐없이 찾아야 한다.",
  prompt: [
    "자연수 $x$에 대한 두 조건은 다음과 같다.\n$p:$ $x$는 $@$의 양의 약수이다.\n$q:$ $x$는 $@$의 양의 약수이다.\n명제 $p\\to q$의 역과 대우를 각각 쓰고 참과 거짓을 근거와 함께 밝히시오. 거짓인 명제의 반례가 되는 수를 모두 찾아 그 합을 구하시오.",
    "정수 $x$에 대한 두 조건은 다음과 같다.\n$p:x^2-@x+@=0$\n$q:@\\le x\\le @$\n명제 $p\\to q$의 역과 대우를 각각 쓰고 참과 거짓을 근거와 함께 밝히시오. 거짓인 명제의 반례가 되는 수를 모두 찾아 그 합을 구하시오.",
    "정수 $x$에 대한 두 조건은 다음과 같다.\n$p:x^2-@x+@\\ne 0$\n$q:x<@$ 또는 $x>@$",
    "자연수 $x$에 대한 두 조건은 다음과 같다.\n$p:$ $x$는 $@$의 양의 약수이다.\n$q:$ $x$는 $@$의 양의 약수이고 $3$의 배수이다.",
  ].map((s, i, all) =>
    i < 2 ? s : s + all[0].slice(all[0].indexOf("\n명제")),
  ),
  args: [],
  more: {
    domain: "포함되는 두 약수 집합 또는 두 정수근을 안에 둔 정수 범위",
    when: "한쪽에만 반례가 있고 방향을 잘못 적용하면 거짓인 쪽과 반례 판정이 어긋난다.",
    branch: "두 약수 집합 / 정수 구간 / 구간 밖과 부정 / 약수와 배수의 교집합",
    load: "양의 약수 여덟 이하 또는 정수 열 개 이하",
    count: 4,
    each: () => rows,
    test(a, b, k) {
      const { P, Q, W, total } = diagram(a, b, k);
      if (
        k === 2
          ? W.length !== b - a + 2
          : k === 1
            ? W.length !== b - a + 1
            : !P.every((x) => a % x === 0) || a % b !== 0
      )
        return "포함";
      return differs(
        total,
        k === 3
          ? [a, b]
          : k === 2
            ? [a + b, a * b, a - 2, b + 1]
            : k
              ? [a + b, a * b, a - 1, b + 1]
              : [a, b],
        [
          sum(P),
          sum(Q),
          W.length,
          0,
          total - W[0],
          total - W.at(-1)!,
          sum(W.slice(1, -1)),
        ],
      );
    },
    audit(a, b, k) {
      const { P, Q, W, total } = diagram(a, b, k);
      return [sum(P), sum(Q), total - W.at(-1)!, W.length].includes(total)
        ? "잘못된 합"
        : false;
    },
    twin: (...v) => v.join(":"),
    same: (a, b, k) => [
      k === 2
        ? "outside:" + [a, b].join(":")
        : k === 1
          ? "roots-gap:" + (b - a)
          : "positive-divisors:" + a + ":" + b,
    ],
  },
  make(a, b, k) {
    const { P, Q, W, total } = diagram(a, b, k);
    const eq = `x^2-${a + b}x+${a * b}`;
    return {
      form: k,
      slots:
        k === 3
          ? [a, b]
          : k === 2
            ? [a + b, a * b, a - 2, b + 1]
            : k
              ? [a + b, a * b, a - 1, b + 1]
              : [a, b],
      branch: [
        "두 약수 집합",
        "정수 구간",
        "구간 밖과 부정",
        "약수와 배수의 교집합",
      ][k],
      answer: `$${total}$`,
      answerError: `합 대신 반례의 수 $${W.length}$를 썼다. 앞에서 감점한 수치 오류는 다시 감점하지 않는다. 답만 적으면 정답일 때 한 점이다.`,
      steps: [
        "역은 $q\\to p$이고 대우는 $q$의 부정에서 $p$의 부정을 결론으로 하는 명제이다.",
        [
          k === 2
            ? `역은 ‘$x<${a - 2}$ 또는 $x>${b + 1}$이면 $${eq}\\ne 0$이다.’이다. 대우는 ‘$${a - 2}\\le x\\le ${b + 1}$이면 $${eq}=0$이다.’이다.`
            : k === 3
              ? `역은 ‘$x$가 $${b}$의 양의 약수이고 $3$의 배수이면 $${a}$의 양의 약수이다.’이다. 대우는 ‘$x$가 $${b}$의 양의 약수가 아니거나 $3$의 배수가 아니면 $${a}$의 양의 약수가 아니다.’이다.`
              : k
                ? `역은 ‘$${a - 1}\\le x\\le ${b + 1}$이면 $${eq}=0$이다.’이다. 대우는 ‘$x<${a - 1}$ 또는 $x>${b + 1}$이면 $${eq}\\ne 0$이다.’이다.`
                : `역은 ‘$${b}$의 약수이면 $${a}$의 약수이다.’이다. 대우는 ‘$${b}$의 약수가 아니면 $${a}$의 약수가 아니다.’이다. 여기서 약수는 양의 약수이다.`,
          "두 문장 중 하나만 옳게 썼다.",
          "부정 기호를 써도 두 문장의 뜻이 같으면 된다.",
          "명제의 가정과 결론을 바꾸지 않고 각각 부정하여 대우로 적었다.",
          [],
          { points: 2, evidence: "역과 대우의 두 문장" },
        ],
        k === 2
          ? `$${eq}=(x-${a})(x-${b})$이므로 $p$가 거짓인 정수는 $${a}$와 $${b}$이다.`
          : k === 3
            ? `$${a}$의 양의 약수의 집합은 $${set(P)}$이다. $${b}$의 양의 약수 중 $3$의 배수만 모으면 $${set(Q)}$이다.`
            : k
              ? `$${eq}=(x-${a})(x-${b})$이므로 $p$가 참인 수의 집합은 $${set(P)}$이다.`
              : `$${a}$의 양의 약수의 집합은 $${set(P)}$이고 $${b}$의 양의 약수는 $${set(Q)}$의 원소이다.`,
        [
          k === 2
            ? `두 근은 모두 $${a - 2}$ 이상 $${b + 1}$ 이하이다. 따라서 이 범위 밖에서는 $p$가 참이므로 역은 참이다. $x=${W[0]}$에서는 $q$만 거짓이므로 대우는 거짓이다.`
            : k === 1
              ? `두 근 모두 $${a - 1}$ 이상 $${b + 1}$ 이하이므로 그 밖에서는 식이 영이 되지 않는다. 대우는 참이다. 역은 $x=${W[0]}$에서 거짓이다.`
              : `$q$가 참인 수는 모두 $${a}$의 양의 약수이므로 역은 참이다. $x=${W[0]}$에서 대우의 가정은 참이고 결론은 거짓이므로 대우는 거짓이다.`,
          "한 명제의 참거짓만 근거와 함께 밝혔다.",
          "대우와 원래 명제의 참거짓이 같음을 써서 원래 명제와 역을 판정해도 된다.",
          "원래 명제와 역의 참거짓이 늘 같다고 보았다.",
          undefined,
          { points: 2, evidence: "참인 쪽의 전체 근거와 거짓인 쪽의 반례" },
        ],
        [
          `${k === 2 ? "$q$가 거짓인 정수에서 두 근을 빼면" : k === 1 ? "주어진 범위의 정수에서 두 근을 빼면" : "$p$의 진리집합에서 $q$도 참인 수를 빼면"} 반례의 집합은 $${set(W)}$이다. 구하는 합은 $${W.join("+")}=${total}$이다.`,
          "",
          "참거짓 표에서 반례를 모두 골라 더해도 된다.",
          `마지막 반례를 누락해 합을 $${total - W.at(-1)!}$로 구했다.`,
          undefined,
          { points: 1, evidence: "반례 전체의 합을 세운 식" },
        ],
      ],
    };
  },
  check(slots, form) {
    const [s, t, l, h] = slots.map(int);
    const all = range(1, form === 1 || form === 2 ? 80 : Math.max(s, t));
    const A = all.filter((x) =>
        form === 2
          ? x * x + t !== s * x
          : form === 1
            ? x * x + t === s * x
            : Number.isInteger(s / x),
      ),
      B = all.filter((x) =>
        form === 3
          ? t % x === 0 && x % 3 === 0
          : form === 2
            ? x < l || x > h
            : form === 1
              ? l <= x && x <= h
              : Number.isInteger(t / x),
      );
    const rev = B.filter((x) => !A.includes(x)),
      cont = A.filter((x) => !B.includes(x));
    need(Boolean(rev.length) !== Boolean(cont.length));
    const xs = rev.concat(cont);
    return res(sum(xs), [form === 3 ? t : form ? l : t], [xs[0]], [sum(xs)]);
  },
});
