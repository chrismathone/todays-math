import { need, int, range, res } from "../../check";
import { spec } from "../../spec";
const proofs = [
  {
    q: "$n^2-@n+@$이 $@$의 배수이면 $n$은 홀수이다.",
    slots: [8, 15, 6],
    branch: "짝수 대입",
    contra: "$n$이 짝수이면 $n^2-8n+15$는 $6$의 배수가 아니다.",
    s1: "$n^2-8n+15=(n-3)(n-5)$이다.",
    s2: "두 수 $3$, $5$가 홀수이므로 $n$이 짝수이면 $n-3$과 $n-5$는 모두 홀수이다.",
    s3: "두 홀수의 곱은 홀수이므로 짝수인 $6$의 배수가 될 수 없다.",
    ans: "주어진 식의 값이 $6$의 배수이면 $n$은 홀수이다.",
  },
  {
    q: "$n^2-@n+@$이 $@$의 배수이면 $n$을 $3$으로 나눈 나머지는 $2$이다.",
    slots: [7, 10, 12],
    branch: "두 인수의 공통 나머지",
    contra:
      "$n$을 $3$으로 나눈 나머지가 $0$ 또는 $1$이면 $n^2-7n+10$은 $12$의 배수가 아니다.",
    s1: "$n^2-7n+10=(n-2)(n-5)$이다.",
    s2: "$n$을 $3$으로 나눈 나머지가 $0$이면 두 인수의 나머지는 모두 $1$이고, $1$이면 모두 $2$이다.",
    s3: "$1^2=1$, $2^2=4$이므로 곱을 $3$으로 나눈 나머지는 늘 $1$이다. 따라서 $12$의 배수가 아니다.",
    ans: "주어진 식의 값이 $12$의 배수이면 $n$을 $3$으로 나눈 나머지는 $2$이다.",
  },
  {
    q: "$n(n+@)$이 $@$의 배수이면 $n$은 $4$의 배수이다.",
    slots: [4, 8],
    branch: "네 경우의 짝홀 분류",
    contra: "$n$이 $4$의 배수가 아니면 $n(n+4)$는 $8$의 배수가 아니다.",
    s1: "$n$이 홀수이면 $n+4$도 홀수이므로 곱은 홀수이다.",
    s2: "$n$이 짝수이고 $4$의 배수가 아니면 정수 $t$에 대하여 $n=4t+2$이다. 이때 $n(n+4)=4(2t+1)(2t+3)$이다.",
    s3: "두 괄호 안의 수가 모두 홀수이므로 이 곱은 $4$의 홀수 배이다. 어느 경우에도 $8$의 배수가 아니다.",
    ans: "주어진 곱이 $8$의 배수이면 $n$은 $4$의 배수이다.",
  },
  {
    q: "$n^2+@m^2$이 $@$의 배수이면 $n$과 $m$은 모두 $5$의 배수이다.",
    slots: [2, 5],
    branch: "두 제곱의 나머지",
    contra:
      "$n$과 $m$ 중 적어도 하나가 $5$의 배수가 아니면 $n^2+2m^2$은 $5$의 배수가 아니다.",
    s1: "정수를 $5$로 나눈 나머지 $0,1,2,3,4$를 각각 제곱하면 $0,1,4,9,16$이다.",
    s2: "따라서 $n^2$의 나머지는 $0,1,4$ 중 하나이고 $2m^2$의 나머지는 $0,2,3$ 중 하나이다. 둘 중 적어도 하나는 $0$이 아니다.",
    s3: "$n^2$의 나머지가 $1$이면 $2m^2$의 나머지가 $4$, $n^2$의 나머지가 $4$이면 $1$이어야 합이 $5$가 되지만 둘 다 불가능하다. $n^2$의 나머지가 $0$이면 $2m^2$의 나머지도 $0$이어야 하므로 가정에 어긋난다.",
    ans: "주어진 합이 $5$의 배수이면 두 수 모두 $5$의 배수이다.",
  },
];
type Row = [id: number];
const rows: Row[] = [[0], [1], [2], [3]];
export const contraDivisor = spec<Row>({
  key: "contra-divisor",
  title: "대우로 배수의 조건 증명하기",
  format: "서술형",
  difficulty: "응용",
  ability: "reasoning",
  concepts: [1],
  pre: ["h2-02-12-c3"],
  plan: "결론이 거짓인 경우를 빠짐없이 나누어 명제의 가정이 거짓임을 보인다.",
  why: "예 몇 개로 대신할 수 없는 일반적인 근거와 정확한 부정이 필요하다.",
  prompt: proofs.map(
    (r, i) =>
      `${i === 3 ? "두 자연수 $n$, $m$" : "자연수 $n$"}에 대한 다음 명제가 참임을 증명하시오.\n“${r.q}”`,
  ),
  args: [],
  more: {
    domain: "자연수 한 개 또는 두 개의 다항식",
    when: "나머지의 모든 경우에서 대우가 참이다.",
    branch: proofs.map((r) => r.branch).join(" / "),
    load: "나머지 다섯 이하",
    count: 4,
    each: () => rows,
    test(id) {
      return proofs[id].slots.length < 2 ? "계수 누락" : false;
    },
    audit(id) {
      const { ans, contra, slots } = proofs[id];
      // 앞 두 식은 역이 거짓이다. 뒤 두 식에서는 결론을 부정한 조건에서 원식을 대입한다.
      const [a, b, c] = slots;
      const n = [1, 8, 2, 5][id];
      const value = [
        n * n - a * n + b,
        n * n - a * n + b,
        n * (n + a),
        n * n + a * 4,
      ][id];
      if (value % (c ?? b) === 0) return "나머지 판단이 되지 않는 예";
      return ans === contra || !contra.includes("아니") ? "부정 누락" : false;
    },
    twin: (id) => String(id),
    same: (id) => ["contra:" + proofs[id].branch],
  },
  make(id) {
    const { slots, branch, contra, s1, s2, s3, ans } = proofs[id];
    return {
      slots,
      branch,
      form: id,
      answer: ans,
      answerError:
        "주어진 명제를 근거로 되풀이하거나 몇 가지 예만 든 답은 $0$점이다. 결론만 쓴 답도 $0$점이다. 앞에서 감점한 계산 오류는 다시 감점하지 않는다.",
      steps: [
        "원래 명제와 대우는 참과 거짓이 같다.",
        [
          `대우는 ‘${contra}’이다.`,
          "대우의 가정만 옳게 썼다.",
          "옳은 귀류법이나 직접 증명도 만점이다.",
          "역을 대우로 적었다.",
          [],
          {
            points: 2,
            evidence: "대우의 가정과 결론 또는 동등한 증명의 출발점",
          },
        ],
        s1,
        [
          s2,
          "일부 경우만 식으로 옮겼다.",
          "다른 식으로 모든 경우를 분류해도 된다.",
          "나머지 한 가지가 전체를 대표한다고 보았다.",
          undefined,
          { points: 2, evidence: "결론이 거짓인 모든 경우의 계산" },
        ],
        [
          s3,
          "",
          "나머지를 표로 정리해도 된다.",
          "인수 하나만 보고 곱의 나머지를 정했다.",
          undefined,
          { points: 1, evidence: "가정의 배수 조건이 성립하지 않는 근거" },
        ],
        `따라서 대우가 참이므로 ${ans}`,
      ],
    };
  },
  check(slots, form) {
    const [a, b, c] = slots.map(int),
      d = c ?? b;
    const all = range(1, d);
    const coef = proofs[form].contra
      .replaceAll("^2", "")
      .match(/\d+/g)!
      .map(Number);
    if (form >= 2) need(coef.at(-2) === a);
    else need(coef.at(-3) === a && coef.at(-2) === b);
    for (const x of all)
      for (const y of form === 3 ? all : [1]) {
        const f =
          form === 3
            ? x * x + a * y * y
            : form === 2
              ? x * (x + a)
              : x * x - a * x + b;
        const ok = [
          x % 2 === 1,
          x % 3 === 2,
          x % 4 === 0,
          x % 5 === 0 && y % 5 === 0,
        ];
        need(f % d !== 0 || ok[form]);
      }
    return res(proofs[form].ans, [d], [[3, 3, 4, 2][form]], [d]);
  },
});
