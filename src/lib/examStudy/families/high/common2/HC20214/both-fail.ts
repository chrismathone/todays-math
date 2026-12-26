import { need, int, res } from "../../check";
import { spec } from "../../spec";
const proofs = [
  {
    q: "두 정수 $x$, $y$에 대하여 $x^2+y^2$을 $@$로 나눈 나머지가 $@$이면 두 수는 모두 홀수이다.",
    slots: [4, 2],
    branch: "제곱의 나머지",
    assume:
      "제곱의 합을 $4$로 나눈 나머지가 $2$이지만 적어도 한 수가 짝수라고 가정한다.",
    mid: "정수 $t$에 대하여 $(2t)^2=4t^2$, $(2t+1)^2=4t(t+1)+1$이다.",
    reason:
      "짝수의 제곱은 $4$의 배수이고 홀수의 제곱은 나머지가 $1$이다. 두 수가 모두 짝수이면 합의 나머지는 $0$이고 하나만 짝수이면 $1$이다.",
    end: "두 경우 모두 나머지가 $2$라는 가정에 모순된다.",
    ans: "두 정수는 모두 홀수이다.",
    wrong: "두 수가 모두 짝수인 경우만 부정으로 썼다.",
  },
  {
    q: "세 정수 $a$, $b$, $c$에 대하여 $a+b+c$와 $ab+bc+ca$를 각각 $@$로 나눈 나머지가 모두 $1$이면 세 정수는 모두 홀수이다.",
    slots: [2],
    branch: "홀수의 개수",
    assume:
      "두 식이 모두 홀수인데 세 정수 중 적어도 하나가 짝수라고 가정한다. 홀수는 많아야 $2$개이다.",
    mid: "합이 홀수이므로 홀수의 개수도 홀수이다. 따라서 홀수는 정확히 하나이다.",
    reason:
      "두 수를 어떻게 골라도 짝수가 적어도 하나 들어 있으므로 세 곱은 모두 $2$의 배수이다.",
    end: "$ab+bc+ca$가 $2$의 배수이므로 두 번째 가정과 모순이다.",
    ans: "세 정수는 모두 홀수이다.",
    wrong: "모두 홀수라는 명제를 부정할 때 모두 짝수라고 썼다.",
  },
  {
    q: "두 실수 $x$, $y$에 대하여 $x+y>@$이고 $xy<@$이면 $x<1$ 또는 $y<1$이다.",
    slots: [6, 5],
    branch: "두 식의 차",
    assume: "$x+y>6$이고 $xy<5$인데 $x\\ge 1$이고 $y\\ge 1$이라고 가정한다.",
    mid: "$x-1$과 $y-1$은 모두 음이 아니므로 $(x-1)(y-1)\\ge 0$이다.",
    reason: "전개하면 $xy\\ge x+y-1$이고 $x+y>6$이므로 $xy>6-1=5$이다.",
    end: "이는 $xy<5$와 모순이다.",
    ans: "두 실수 중 적어도 하나는 $1$보다 작다.",
    wrong: "둘 중 하나만 $1$ 이상이라고 두었다.",
  },
  {
    q: "세 실수 $x$, $y$, $z$에 대하여 $x+y+z=0$이고 $xyz=@$이면 세 수 중 정확히 두 수가 음수이다.",
    slots: [12],
    branch: "세 수의 부호",
    assume:
      "세 수의 합이 $0$이고 곱이 $12$인데 음수가 정확히 두 개는 아니라고 가정한다.",
    mid: "곱이 양수이므로 어느 수도 $0$이 아니다. 음수가 한 개 또는 세 개이면 곱이 음수가 된다.",
    reason: "곱이 $12$이고 음수가 두 개도 아니므로 세 수는 모두 양수여야 한다.",
    end: "세 양수의 합은 양수이므로 합이 $0$이라는 가정과 모순이다.",
    ans: "세 수 중 음수는 정확히 두 개이다.",
    wrong: "음수가 한 개인 경우만 가정했다.",
  },
];
type Row = [id: number];
const rows: Row[] = [[0], [1], [2], [3]];
export const bothFail = spec<Row>({
  key: "both-fail",
  title: "귀류법으로 두 조건이 함께 성립할 수 없음을 보이기",
  difficulty: "응용",
  format: "서술형",
  ability: "reasoning",
  concepts: [2],
  pre: ["h2-02-12-c3", "h2-02-11-c1"],
  plan: "가정과 결론의 부정에서 출발해 서로 모순되는 사실을 찾는다.",
  why: "두 부등식에서는 또는의 부정을 쓴다. 실수 세 개에서는 음수의 개수가 정확히 둘임을 부정한다. 두 제곱에서는 모두 홀수의 부정으로 짝수의 수를 나누고 세 정수에서는 합의 홀짝으로 홀수의 개수를 좁힌다.",
  prompt: proofs.map((p) => p.q + "\n이 명제가 참임을 증명하시오."),
  args: [],
  more: {
    domain: "정수 또는 실수 둘이나 셋",
    when: "결론을 부정한 모든 경우가 가정에 어긋난다.",
    branch: proofs.map((x) => x.branch).join(" / "),
    load: "부호 또는 나머지의 두세 경우",
    count: 4,
    each: () => rows,
    test(id) {
      return proofs[id].slots.length ? false : "수치 조건";
    },
    audit(id) {
      const { ans, assume, wrong } = proofs[id];
      const missedCase = [
        [1, 2],
        [1, 2, 2],
        [1, 0],
        [-1, -1, -1],
      ][id];
      const [x, y, z] = missedCase;
      const fails = [
        (x * x + y * y) % 4 !== 2,
        (x * y + y * z + z * x) % 2 !== 1,
        y < 1,
        x * y * z < 0,
      ][id];
      return !fails || ans === assume || wrong === ans
        ? "부정 또는 순환 논증"
        : false;
    },
    twin: (id) => String(id),
    same: (id) => ["deny:" + proofs[id].branch],
  },
  make(id) {
    const { slots, branch, assume, mid, reason, end, ans, wrong } = proofs[id];
    return {
      form: id,
      branch,
      slots,
      answer: ans,
      answerError:
        "순환 논증이나 예만 든 답은 $0$점이다. 결론만 적어도 $0$점이다. 앞에서 감점한 계산 오류는 다시 감점하지 않는다.",
      steps: [
        "가정이 참이고 결론이 거짓이라고 놓았을 때 모순이 생기는지 살핀다.",
        [
          assume,
          "결론을 부정하거나 증명에 필요한 조건을 새롭게 정리했으나 일부 조건이 빠졌다.",
          "직접 증명·대우·귀류법·경우 나누기 모두 출발 조건 설정에 두 점, 일반적인 근거에 두 점, 그 근거로 결론을 이끌거나 모순을 확인하면 한 점이다.",
          wrong,
          [],
          {
            points: 2,
            evidence:
              "가정은 유지하고 결론을 정확히 부정하거나 동등하게 설정함",
          },
        ],
        mid,
        [
          reason,
          [
            "두 경우 중 하나의 나머지만 확인했다.",
            "홀수가 하나임을 보였다.",
            "$(x-1)(y-1)\\ge 0$까지만 보였다.",
            "음수가 없거나 두 수가 음수임을 밝혔다.",
          ][id],
          "직접 증명·대우·귀류법·경우 나누기 모두 출발 조건 설정에 두 점, 일반적인 근거에 두 점, 그 근거로 결론을 이끌거나 모순을 확인하면 한 점이다.",
          "한 가지 예만 들어 모든 경우를 판단했다.",
          undefined,
          { points: 2, evidence: "부정한 조건에서 생기는 모든 경우의 계산" },
        ],
        [
          end,
          "",
          "직접 증명·대우·귀류법·경우 나누기 모두 출발 조건 설정에 두 점, 일반적인 근거에 두 점, 그 근거로 결론을 이끌거나 모순을 확인하면 한 점이다.",
          "가정과 모순인 부분을 밝히지 않았다.",
          undefined,
          { points: 1, evidence: "계산으로 결론을 얻거나 가정과의 모순 확인" },
        ],
        ans,
      ],
    };
  },
  check(slots, form) {
    const [s, t] = slots.map(int);
    if (form === 0) {
      const pairs = Array.from({ length: s }, (_, i) => i).flatMap((x) =>
        Array.from({ length: s }, (_, y) => [x, y]),
      );
      const good = pairs.filter(([x, y]) => (x * x + y * y) % s === t);
      need(
        good.length > 0 && good.every(([x, y]) => x % 2 === 1 && y % 2 === 1),
      );
      return res(proofs[form].ans, [s, t], [s], [t]);
    }
    if (form === 1) {
      for (let x = 0; x < 2 * s; x++)
        for (let y = 0; y < 2 * s; y++)
          for (let z = 0; z < 2 * s; z++) {
            if ((x + y + z) % s === 1 && (x * y + y * z + z * x) % s === 1)
              need([x, y, z].every((n) => n % 2 === 1));
          }
      return res(proofs[form].ans, [s], [s], [s]);
    }
    if (form === 2) {
      need(s - 1 === t);
      return res(proofs[form].ans, [s, t], [s, t], [t]);
    }
    need(s > 0);
    return res(proofs[form].ans, [s], [s], [0]);
  },
});
