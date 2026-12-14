import assert from "node:assert/strict";
import type {
  ReasoningCase,
  ReasoningFamily,
} from "@/lib/examStudy/families/reasoning/types";
import type { CueGroups, TaskShape } from "./shape";

type Spec = {
  code: string;
  grade: ReasoningFamily["grade"];
  section: string;
  title: string;
  anchors: string[];
  cues: CueGroups;
  shape: TaskShape;
  distinction: string;
  insight: string;
  content: string;
  steps: string[];
  methods: ReasoningCase["methods"];
  expected: string;
  calculate: (visible: string) => {
    answer: string;
    facts: readonly [readonly string[], readonly string[]];
  };
};

export function task(spec: Spec) {
  const author: ReasoningFamily = {
    id: "reasoning-stock-" + spec.code,
    grade: spec.grade,
    section: spec.section,
    title: spec.title,
    difficulty: "심화하",
    insight: spec.insight,
    cases: [
      {
        // These drafts are reviewed one at a time. Their identity derives from the givens.
        parameters: { statement: spec.content },
        branch: spec.title,
        content: spec.content,
        answer: spec.expected,
        steps: spec.steps,
        methods: spec.methods,
      },
    ],
    solve: (visible) => spec.calculate(visible).answer,
    methodEvidence: (visible) => spec.calculate(visible).facts,
  };
  return {
    author,
    anchors: spec.anchors,
    cues: spec.cues,
    shape: spec.shape,
    distinction: spec.distinction,
  };
}

export const mark = (
  full: string,
  partial: string,
  alternative: string,
  error: string,
) => ({ full, partial, alternative, error });

const equationChoice = task({
  code: "m2-system-checksum",
  grade: "중2",
  section: "연립방정식의 풀이의 응용",
  title: "두 오답을 대입해 잘못 옮긴 계수 찾기",
  anchors: ["m2-03-04-c1", "m2-03-04-c5"],
  cues: [
    [/연립방정식/, /계수/],
    [/두 사람/, /잘못/],
    [/서로 다른 계수/, /어느 계수/],
  ],
  shape: {
    givens:
      "완전한 원래 식 두 개, 다른 위치의 계수를 바꿔 얻은 해 두 쌍, 음이 아닌 정수 조건",
    unknown: "각 사람이 바꿔 적은 계수의 위치와 값, 원래 해",
    reasoning:
      "기록한 해를 대입해 가능한 변경을 찾고 정수 조건과 서로 다른 위치 조건으로 거른다.",
  },
  distinction:
    "02의 두 사람 오기 문형은 두 식에서 원래 계수와 가능한 원래 연립방정식을 역으로 찾는다. 이 문형은 원래 두 식을 주고 두 사람 모두 같은 식을 바꿨다는 조건에서 각 오기의 위치와 값을 판별한다.",
  insight: "두 기록의 해를 대입해 각 계수를 고칠 때 필요한 값을 비교한다.",
  content:
    "연립방정식 $x+y=9$, $2x+4y=24$를 베낀 두 사람은 둘째 식의 왼쪽에서 서로 다른 계수 하나씩을 잘못 적었다. 두 사람 모두 첫째 식과 둘째 식의 오른쪽 수는 바르게 적었고, 바뀐 연립방정식은 각각 정확히 풀었다. 첫째 사람의 해는 $(4,5)$이고 둘째 사람의 해는 $(3,6)$이다. 바뀐 계수는 음이 아닌 정수이다. 어느 계수를 어떤 값으로 잘못 적었는지 각각 밝히고 원래 연립방정식의 해를 구하시오.",
  expected:
    "첫째 사람은 $x$의 계수에 $1$을, 둘째 사람은 $y$의 계수에 $3$을 적었다. 원래 해는 $(6,3)$이다.",
  steps: [
    "첫째 사람의 해 $(4,5)$를 둘째 식에 대입한다. $y$의 계수를 그대로 두면 $x$의 계수는 $(24-4\\times5)\\div4=1$이다.",
    "$x$의 계수를 그대로 두면 $y$의 계수는 $(24-2\\times4)\\div5=\\frac{16}{5}$이므로 정수 조건에 맞지 않는다. 따라서 첫째 사람은 $x$의 계수를 바꿨다.",
    "둘째 사람의 해 $(3,6)$으로는 $x$의 계수를 $0$으로 바꾸거나 $y$의 계수를 $(24-2\\times3)\\div6=3$으로 바꿀 수 있다. 두 사람은 서로 다른 계수를 바꿨으므로 둘째 사람은 $y$의 계수를 $3$으로 적었다.",
    "원래 둘째 식에서 첫째 식의 두 배를 빼면 $2y=6$이다. 따라서 $y=3$이고 $x=9-3=6$이므로 해는 $(6,3)$이다.",
    "두 값은 $6+3=9$, $2\\times6+4\\times3=24$를 모두 만족한다.",
  ],
  methods: [
    mark(
      "첫째 기록에서 $x$의 계수는 $1$이고 $y$를 바꾸면 $\\frac{16}{5}$가 되어 정수 조건에 맞지 않음을 보인다.",
      "첫째 기록에서 바꿀 수 있는 계수 하나를 계산한다.",
      "$24$에서 $2\\times4$를 뺀 값이 $5$의 배수가 아님을 보여 $y$의 계수 변경을 배제한다.",
      "정수 조건 없이 두 변경을 모두 허용한다.",
    ),
    mark(
      "둘째 기록에서는 서로 다른 계수 조건으로 $y$의 계수 $3$을 고르고 원래 해 $(6,3)$이 두 식을 만족함을 보인다.",
      "바뀐 계수 또는 원래 해를 하나만 정확히 구한다.",
      "서로 다른 계수 조건으로 둘째 기록의 $y$ 계수만 계산하고 원래 해는 대입법으로 구한다.",
      "둘째 사람도 $x$의 계수를 바꿨다고 판단한다.",
    ),
  ],
  calculate(visible) {
    const m =
      /\$x\+y=(\d+)\$, \$(\d+)x\+(\d+)y=(\d+)\$.*\$\((\d+),(\d+)\)\$.*\$\((\d+),(\d+)\)\$/u.exec(
        visible,
      );
    assert(
      m &&
        visible.includes("서로 다른 계수") &&
        visible.includes("음이 아닌 정수"),
    );
    const [sum, a, b, rhs, x1, y1, x2, y2] = m.slice(1).map(Number);
    const options = (x: number, y: number) =>
      [
        [(rhs - b * y) / x, "x"],
        [(rhs - a * x) / y, "y"],
      ] as const;
    const pairs = options(x1, y1)
      .flatMap(([p, pt]) =>
        options(x2, y2).map(([q, qt]) => ({ p, pt, q, qt })),
      )
      .filter(
        ({ p, pt, q, qt }) =>
          pt !== qt &&
          [p, q].every((n) => Number.isInteger(n) && n >= 0) &&
          p !== (pt === "x" ? a : b) &&
          q !== (qt === "x" ? a : b),
      );
    assert.equal(pairs.length, 1);
    assert(x1 + y1 === sum && x2 + y2 === sum);
    const { p, pt, q, qt } = pairs[0];
    const y = (rhs - a * sum) / (b - a),
      x = sum - y;
    const numerator = rhs - a * x1;
    const divisor = Array.from({ length: y1 }, (_, i) => i + 1)
      .filter((i) => numerator % i === 0 && y1 % i === 0)
      .at(-1)!;
    const rejected = `\\frac{${numerator / divisor}}{${y1 / divisor}}`;
    return {
      answer: `첫째 사람은 $${pt}$의 계수에 $${p}$을, 둘째 사람은 $${qt}$의 계수에 $${q}$을 적었다. 원래 해는 $(${x},${y})$이다.`,
      facts: [
        [String(p), rejected],
        [String(q), [x, y].join(",")],
      ],
    };
  },
});

const linearTrace = task({
  code: "m2-system-trace",
  grade: "중2",
  section: "연립방정식의 풀이의 응용",
  title: "두 계산 기록 중 원래 해를 보존하는 기록 찾기",
  anchors: ["m2-03-04-c1", "m2-03-04-c4"],
  cues: [
    [/연립방정식/, /기록|적혀|남은 식/],
    [/보존|원래 해/, /지워진 식|없어진 식/],
    [/어느 (?:기록|방법)|기록만/, /두 배|세 배|몇 배/],
  ],
  shape: {
    givens:
      "첫 식, 두 식을 결합해서 남긴 식, 첫 식의 배수만 남기는 두 번째 방법",
    unknown: "원래 해를 복구할 수 있는 방법, 지워진 식, 원래 해",
    reasoning:
      "결합을 되돌릴 수 있는지 판단하고, 같은 식의 배수를 남기면 정보가 사라짐을 보인다.",
  },
  distinction:
    "02의 이 차시 문형은 해를 먼저 주거나 매개변수·오기 조건으로 원래 계수를 복원한다. 이 문형은 원래 식을 되살릴 수 있는 연산과 독립인 식을 잃는 연산을 비교한다.",
  insight:
    "같은 식의 배수만 남긴 경우와 두 식을 거꾸로 복원할 수 있는 경우를 구별한다.",
  content:
    "연립방정식의 첫 식은 $x+2y=11$이다. 둘째 식은 지워졌고, 첫 식의 $3$배에 둘째 식을 더한 결과 $5x+7y=43$이 적혀 있다. 민수는 남은 두 식을 함께 풀자고 한다. 지수는 첫 식과 첫 식의 두 배인 $2x+4y=22$만 사용해 풀자고 한다. 두 방법 중 어느 방법으로 원래 해를 찾을 수 있는지 판단하고, 지워진 식과 원래 해를 구하시오.",
  expected:
    "민수의 방법으로 복원할 수 있다. 지워진 식은 $2x+y=10$, 원래 해는 $(3,4)$이다.",
  steps: [
    "민수가 이용한 식 $5x+7y=43$에서 첫 식의 세 배 $3x+6y=33$을 빼면 지워진 식 $2x+y=10$을 얻는다. 지워진 식에 첫 식의 세 배를 더하면 남은 식을 다시 얻으므로 두 연립방정식의 해는 같다.",
    "지수가 골라 쓴 두 식은 서로 배수 관계이다. 첫 식을 만족하는 모든 순서쌍이 두 식을 함께 만족하므로 원래의 해로 하나를 고를 수 없다.",
    "복원한 식의 두 배에서 첫 식을 빼면 $3x=9$이다. 따라서 $x=3$이다.",
    "$x=3$을 첫 식에 대입하면 $3+2y=11$이므로 $y=4$이다. 원래 해는 $(3,4)$이다.",
    "이 순서쌍은 첫 식에서 $3+8=11$, 복원한 식에서 $6+4=10$을 만족한다.",
  ],
  methods: [
    mark(
      "민수의 기록에서 지워진 식 $2x+y=10$을 복원하고, 지수의 두 식은 배수 관계임을 설명한다.",
      "한 방법만 정확한 근거로 판단한다.",
      "두 방법에서 두 식을 함께 만족하는 순서쌍을 비교한다.",
      "배수 관계인 두 식에서 해가 하나만 정해진다고 판단한다.",
    ),
    mark(
      "원래 해 $(3,4)$를 구하고 두 식으로 확인한다.",
      "순서쌍은 맞지만 검산이 빠져 있다.",
      "복원한 식을 $y$에 대해 정리한 뒤 첫 식에 대입한다.",
      "새 기록의 계수를 원래 둘째 식의 계수로 그대로 사용한다.",
    ),
  ],
  calculate(visible) {
    const m =
      /\$x\+(\d+)y=(\d+)\$.*\$(\d+)\$배에 둘째 식을 더한 결과 \$(\d+)x\+(\d+)y=(\d+)\$/u.exec(
        visible,
      );
    const duplicate = /첫 식의 두 배인 \$(\d+)x\+(\d+)y=(\d+)\$/u.exec(visible);
    assert(m && duplicate && visible.includes("만 사용해 풀자고"));
    const [b, c, k, d, e, f] = m.slice(1).map(Number);
    assert.deepEqual(duplicate.slice(1).map(Number), [2, 2 * b, 2 * c]);
    const [a2, b2, c2] = [d - k, e - k * b, f - k * c];
    const y = (f - d * c) / (e - d * b);
    const x = c - b * y;
    assert(b2 === 1);
    return {
      answer:
        "민수의 방법으로 복원할 수 있다. 지워진 식은 $" +
        a2 +
        "x+y=" +
        c2 +
        "$, 원래 해는 $(" +
        x +
        "," +
        y +
        ")$이다.",
      facts: [[a2 + "x+y=" + c2, "배수 관계"], [[x, y].join(",")]],
    };
  },
});

const scaleConflict = task({
  code: "m1-proportion-offset-readout",
  grade: "중1",
  section: "정비례 관계 y=ax의 그래프",
  title: "같은 눈금 오차가 섞인 두 정비례 기록",
  anchors: ["m1-04-04-c2", "m1-04-04-c3", "m1-04-04-c4"],
  cues: [[/정비례/, /기록/], [/오차|잘못 읽|눈금이 밀린/], [/두 기록/, /원점/]],
  shape: {
    givens: "정비례하는 실제 두 값에 같은 수를 더한 센서 기록 두 개",
    unknown: "실제 정비례식, 공통 오차, 기록 직선과 실제 그래프가 같은지 여부",
    reasoning:
      "차에서 공통 오차가 상쇄됨을 이용하고 두 직선의 원점 통과 여부를 비교한다.",
  },
  distinction:
    "02의 오기 문형은 한 좌표만 틀려서 정확한 두 점을 고른다. 여기서는 두 기록이 모두 같은 만큼 이동했으므로 어느 기록도 그대로 정비례식에 대입할 수 없고 두 값의 차와 원점을 이용한다.",
  insight:
    "같은 크기의 기록 오차는 차를 구할 때 없어지므로 실제 정비례식과 오차를 복원할 수 있다.",
  content:
    "실제 값 $y$는 $x$에 정비례한다. 눈금이 밀린 센서는 실제 값에 항상 일정한 수를 더해 기록한다. $x=2$일 때 기록은 $11$이고, $x=5$일 때 기록은 $20$이다. 실제 정비례식과 센서가 더한 수를 구하시오. 두 기록을 이은 직선이 실제 그래프와 같은지 원점에서의 값으로 설명하시오.",
  expected:
    "실제 식은 $y=3x$, 더한 수는 $5$이다. 기록을 이은 직선은 원점을 지나지 않는다.",
  steps: [
    "두 기록에는 같은 수가 더해져 있다. 따라서 두 기록의 차 $20-11=9$는 실제 값의 차와 같다.",
    "입력값 차가 $5-2=3$이므로 입력값이 한 단위 늘 때 실제 값은 $9\\div3=3$만큼 늘어난다.",
    "실제 값은 $x$에 정비례하므로 $y=3x$이다. $x=2$의 실제 값 $6$에 $5$를 더하면 기록 $11$이 된다.",
    "$x=5$일 때도 실제 값 $15$에 $5$를 더하면 기록 $20$이 된다.",
    "실제 그래프는 원점을 지난다. 기록을 이은 직선에서 왼쪽으로 두 칸 가면 세로 값은 $6$만큼 줄어든다. 따라서 $x=0$일 때의 값은 $11-6=5$이고 두 직선은 다르다.",
  ],
  methods: [
    mark(
      "같은 수를 더한 두 기록의 차 $9$로 정비례 상수 $3$을 구한다.",
      "기록의 차와 입력값의 차를 모두 구한다.",
      "실제 값을 각각 정비례 상수의 두 배와 다섯 배로 놓아 차를 구한다.",
      "기록을 실제 값으로 보고 기록을 입력값으로 곧바로 나눈다.",
    ),
    mark(
      "더한 수 $5$를 확인하고 원점에서 두 그래프가 다름을 설명한다.",
      "더한 수가 맞거나 원점에서의 차를 정확히 서술한다.",
      "실제 그래프의 점을 모두 위로 $5$만큼 옮기면 두 기록을 함께 지난다고 설명한다.",
      "두 기록을 이은 직선도 원점을 지난다고 판단한다.",
    ),
  ],
  calculate(visible) {
    const m =
      /\$x=(\d+)\$일 때 기록은 \$(\d+)\$이고, \$x=(\d+)\$일 때 기록은 \$(\d+)\$/u.exec(
        visible,
      );
    assert(m && visible.includes("항상 일정한 수를 더해"));
    const [x1, y1, x2, y2] = m.slice(1).map(Number);
    const models = Array.from({ length: y2 }, (_, a) => ({
      a,
      bias: y1 - a * x1,
    })).filter(({ a, bias }) => a * x2 + bias === y2);
    assert.equal(models.length, 1);
    const { a, bias } = models[0];
    return {
      answer:
        "실제 식은 $y=" +
        a +
        "x$, 더한 수는 $" +
        bias +
        "$이다. 기록을 이은 직선은 원점을 지나지 않는다.",
      facts: [
        [String(y2 - y1), String(a)],
        [String(bias), "원점"],
      ],
    };
  },
});

const groupedBounds = task({
  code: "m1-frequency-split",
  grade: "중1",
  section: "도수분포표",
  title: "두 묶음의 경계가 달라 달라지는 도수 범위",
  anchors: ["m1-08-03-c1", "m1-08-03-c3", "m1-08-03-c6"],
  cues: [
    [/두 도수분포표|두 표|둘째 표/, /이상/, /미만/],
    [/최솟값|가장 적|최소/, /최댓값|가장 많|최대/],
    [/두 표|첫 표|첫째 표/, /구간의 도수|인원수|학생 수/],
  ],
  shape: {
    givens: "경계가 다른 두 집계, 한쪽에는 계급 전체 도수만 주어짐",
    unknown:
      "두 계급에 걸친 새 구간의 인원수 양 끝과 값이 하나로 정해지지 않는 이유",
    reasoning:
      "두 집계의 차로 정확히 알 수 있는 부분을 구하고, 남은 계급을 극단으로 배치한다.",
  },
  distinction:
    "02의 두 도수분포표 문형은 일부 구간의 인원수를 추가로 주어 도수를 하나로 확정한다. 여기서는 주어진 정보로 확정할 수 있는 부분과 배치에 따라 달라지는 부분을 나누고 양 끝을 실현한다.",
  insight:
    "계급 경계를 포개어 부가적인 합 조건을 얻고 그 조건 안에서 가장 작은 도수와 가장 큰 도수를 구성한다.",
  content:
    "같은 학생들의 운동 시간을 두 도수분포표로 정리했다. 모두 $0$분 이상 $30$분 미만이다. 첫 표에서 $0$분 이상 $10$분 미만은 $5$명, $10$분 이상 $20$분 미만은 $8$명, $20$분 이상 $30$분 미만은 $7$명이다. 둘째 표에서는 $0$분 이상 $15$분 미만이 $9$명이라는 기록만 볼 수 있다. 주어진 도수로 $15$분 이상 $25$분 미만인 인원수의 최솟값과 최댓값을 구하고, 그 수가 하나로 정해지지 않는 까닭을 설명하시오.",
  expected:
    "최솟값은 $4$명이고 최댓값은 $11$명이다. $20$분 이상 $25$분 미만의 도수가 정해져 있지 않다.",
  steps: [
    "$0$분 이상 $15$분 미만인 $9$명에서 $0$분 이상 $10$분 미만인 $5$명을 빼면 $10$분 이상 $15$분 미만은 $4$명이다.",
    "$10$분 이상 $20$분 미만은 $8$명이므로 $15$분 이상 $20$분 미만은 $8-4=4$명이다.",
    "$20$분 이상 $25$분 미만에 속한 학생은 $20$분 이상 $30$분 미만인 $7$명 중 일부이다. 따라서 이 도수는 $0$명부터 $7$명까지 가능하다.",
    "$20$분 이상 $30$분 미만인 학생이 모두 $25$분 이상이면 최솟값은 $4$명이다. 반대로 이 학생이 모두 $25$분 미만이면 최댓값은 $4+7=11$명이다.",
    "두 배치 모두 발문에 나온 도수를 바꾸지 않는다. 따라서 원하는 도수는 하나로 정해지지 않는다.",
  ],
  methods: [
    mark(
      "처음 두 계급의 도수와 둘째 표의 도수를 비교해 $15$분 이상 $20$분 미만이 $4$명임을 구한다.",
      "$10$분 이상 $15$분 미만의 인원수만 구한다.",
      "경계를 모두 가른 뒤 인원수 합을 표에 정리한다.",
      "$15$분인 학생을 $15$분 미만에 포함한다.",
    ),
    mark(
      "남은 $7$명의 극단 배치를 설명해 $4$명과 $11$명을 구한다.",
      "범위의 한 끝과 그 배치만 정확하다.",
      "남은 계급에서 $25$분 미만인 학생을 문자로 놓고 양 끝을 대입한다.",
      "해당 계급의 절반인 학생이 $25$분 미만이라고 가정한다.",
    ),
  ],
  calculate(visible) {
    const counts = [...visible.matchAll(/(?:은|이) \$(\d+)\$명/gu)].map((m) =>
      Number(m[1]),
    );
    assert.equal(counts.length, 4);
    assert(visible.includes("$15$분 이상 $25$분 미만인 인원수"));
    const [first, second, third, subtotal] = counts;
    const possible = [];
    for (let left = 0; left <= second; left++)
      for (let end = 0; end <= third; end++)
        if (first + left === subtotal) possible.push(second - left + end);
    const min = Math.min(...possible),
      max = Math.max(...possible);
    return {
      answer:
        "최솟값은 $" +
        min +
        "$명이고 최댓값은 $" +
        max +
        "$명이다. $20$분 이상 $25$분 미만의 도수가 정해져 있지 않다.",
      facts: [
        [String(second - subtotal + first), "15", "20"],
        [String(third), String(min), String(max)],
      ],
    };
  },
});

const pairedExtrema = task({
  code: "m3-parabola-swapped-intervals",
  grade: "중3",
  section: "이차함수의 최댓값과 최솟값",
  title: "길이가 다른 두 구간의 최댓값이 같아지는 대칭축",
  anchors: ["m3-04-03-c1", "m3-04-03-c3", "m3-04-03-c6"],
  cues: [
    [/이차함수/, /두 구간|각 구간/],
    [/최댓값.*같/, /최솟값/],
    [/대칭축/, /서로 떨어|각 구간/],
  ],
  shape: {
    givens:
      "대칭축을 사이에 둔 서로 떨어진 두 구간, 아래로 열린 이차함수, 두 최댓값의 일치",
    unknown: "대칭축, 공통 최댓값, 각 구간 최솟값의 일치 여부",
    reasoning:
      "최댓값을 주는 안쪽 끝점 두 개의 대칭으로 축을 찾고 바깥쪽 끝점을 따로 확인한다.",
  },
  distinction:
    "02의 제한 범위 문형은 구간 하나를 움직여 극값의 차를 맞추거나 정수배 입력의 최솟값을 비교한다. 여기서는 고정된 두 연속 구간의 최댓값이 같다는 조건으로 대칭축을 복원한다.",
  insight:
    "아래로 열린 그래프의 대칭축이 두 구간 사이에 있을 때 각 최댓값이 어느 끝점에서 정해지는지 찾는다.",
  content:
    "이차함수 $y=12-(x-a)^2$의 대칭축 $x=a$가 서로 떨어진 두 구간 $1\\le x\\le3$과 $6\\le x\\le9$ 사이에 있다. 즉 $3<a<6$이다. 각 구간에서의 최댓값이 서로 같을 때 $a$와 그 최댓값을 구하시오. 각 구간의 최솟값도 구하여 서로 같은지 설명하시오.",
  expected:
    "$a=\\frac{9}{2}$이고 공통 최댓값은 $\\frac{39}{4}$이다. 왼쪽 구간의 최솟값은 $-\\frac{1}{4}$, 오른쪽 구간의 최솟값은 $-\\frac{33}{4}$로 서로 다르다.",
  steps: [
    "아래로 열린 그래프에서는 대칭축에 가까울수록 함숫값이 크다. 왼쪽 구간의 최댓값은 $x=3$에서, 오른쪽 구간의 최댓값은 $x=6$에서 얻는다.",
    "두 최댓값이 같으므로 두 끝점에서 축까지의 거리가 같다. $a-3=6-a$이므로 $a=\\frac{9}{2}$이다.",
    "가까운 두 끝점은 축에서 각각 $\\frac{3}{2}$만큼 떨어져 있다. 따라서 두 최댓값은 $12-\\frac{9}{4}=\\frac{39}{4}$이다.",
    "왼쪽 구간에서 축과 가장 먼 끝은 $x=1$, 오른쪽 구간에서 축과 가장 먼 끝은 $x=9$이다. 두 끝점은 축에서 각각 $\\frac{7}{2}$와 $\\frac{9}{2}$만큼 떨어져 있다.",
    "왼쪽 구간의 최솟값은 $12-\\frac{49}{4}=-\\frac{1}{4}$이고 오른쪽 구간의 최솟값은 $12-\\frac{81}{4}=-\\frac{33}{4}$이므로 두 최솟값은 서로 다르다.",
  ],
  methods: [
    mark(
      "최댓값을 주는 끝점 $3$과 $6$을 찾아 대칭축 $a=\\frac{9}{2}$를 구한다.",
      "최댓값을 주는 두 끝점을 바르게 고른다.",
      "양 끝점의 함숫값을 같다고 놓아 정리한다.",
      "두 구간의 최댓값을 모두 꼭짓점의 값으로 본다.",
    ),
    mark(
      "공통 최댓값 $\\frac{39}{4}$와 두 최솟값 $-\\frac{1}{4}$, $-\\frac{33}{4}$를 모두 확인한다.",
      "공통 최댓값 또는 한 구간의 최솟값을 구한다.",
      "각 구간의 왼쪽·오른쪽 끝의 함숫값을 각각 계산하여 비교한다.",
      "두 최댓값이 같으므로 최솟값도 같다고 판단한다.",
    ),
  ],
  calculate(visible) {
    const m =
      /\$y=(\d+)-\(x-a\)\^2\$.*\$(\d+)\\le x\\le(\d+)\$과 \$(\d+)\\le x\\le(\d+)\$/u.exec(
        visible,
      );
    assert(m && visible.includes("최댓값이 서로 같을"));
    const [height, l, ll, r, rr] = m.slice(1).map(Number);
    const a2 = ll + r;
    const value4 = (x: number) => 4 * height - (2 * x - a2) ** 2;
    const left = [value4(l), value4(ll)];
    const right = [value4(r), value4(rr)];
    const max = Math.max(...left);
    const leftMin = Math.min(...left);
    const rightMin = Math.min(...right);
    assert.equal(max, Math.max(...right));
    assert.notEqual(leftMin, rightMin);
    const frac = (n: number, d: number) =>
      (n < 0 ? "-" : "") + "\\frac{" + Math.abs(n) + "}{" + d + "}";
    return {
      answer: `$a=${frac(a2, 2)}$이고 공통 최댓값은 $${frac(max, 4)}$이다. 왼쪽 구간의 최솟값은 $${frac(leftMin, 4)}$, 오른쪽 구간의 최솟값은 $${frac(rightMin, 4)}$로 서로 다르다.`,
      facts: [
        [String(ll), String(r), frac(a2, 2)],
        [frac(max, 4), frac(leftMin, 4), frac(rightMin, 4)],
      ],
    };
  },
});

const relativeOrder = task({
  code: "m3-scatter-label-switch",
  grade: "중3",
  section: "산점도와 상관관계",
  title: "좌표 짝을 바꾼 기록에서 보존되는 것 판단",
  anchors: ["m3-07-02-c1", "m3-07-02-c3", "m3-07-02-c4"],
  cues: [
    [/산점도/, /서로 바꾸|잘못 옮|옮겨 적/],
    [/상관관계|양의 상관|음의 상관/],
    [/같은 수|같은 점수|평균/, /짝|순서|묶음/],
  ],
  shape: {
    givens: "관측값은 유지한 채 짝만 바뀐 두 점수 묶음과 묶음 안 순서",
    unknown: "원래 순서쌍, 복원 전후 산점도의 상관 방향과 수학 점수 평균 변화",
    reasoning:
      "짝을 되돌린 뒤 두 묶음의 점 배열과 각 수학 점수의 합을 각각 비교한다.",
  },
  distinction:
    "02의 점수 변형 문형은 모든 세로 좌표를 같은 양만큼 옮겨 상관 방향을 보존한다. 여기서는 세로 값 자체를 보존하고 가로 값과의 짝을 바꿔 방향이 달라지지만 평균은 그대로다.",
  insight:
    "한 변수에 기록된 값은 그대로여도 두 변수의 짝이 바뀌면 산점도의 추세가 달라진다는 사실을 확인한다.",
  content:
    "네 학생의 국어 점수와 수학 점수를 각각 $x,y$라 하자. 표에 기록된 순서쌍은 $(40,48)$, $(50,55)$, $(60,63)$, $(70,72)$이다. 실제로는 국어 점수가 가장 낮은 두 학생에게 가장 높은 두 수학 점수를, 국어 점수가 가장 높은 두 학생에게 가장 낮은 두 수학 점수를 옮겨 적었다. 각 묶음 안에서 수학 점수가 큰 학생과 작은 학생이 바뀌지 않았다고 한다. 실제 순서쌍을 복원하고, 실제 산점도의 상관관계와 잘못 적은 산점도의 관계를 비교하시오. 수학 점수의 평균도 달라지는지 설명하시오.",
  expected:
    "실제 순서쌍은 $(40,63)$, $(50,72)$, $(60,48)$, $(70,55)$이다. 기록은 양의 상관관계이고 실제는 음의 상관관계가 나타난다. 평균은 같다.",
  steps: [
    "국어 점수가 작은 두 학생의 수학 점수 묶음과 국어 점수가 큰 두 학생의 수학 점수 묶음을 서로 돌려놓는다.",
    "각 묶음에서 작은 수학 점수가 먼저이므로 실제 순서쌍은 $(40,63)$, $(50,72)$, $(60,48)$, $(70,55)$이다.",
    "잘못 적은 산점도에서는 오른쪽으로 갈수록 계속 위로 올라가므로 양의 상관관계가 나타난다.",
    "실제 산점도에서는 왼쪽 두 점의 수학 점수가 모두 오른쪽 두 점보다 높다. 묶음 안에는 올라가는 부분이 있으나 전체 점의 배열은 오른쪽으로 갈수록 내려가는 경향이므로 음의 상관관계가 나타난다.",
    "수학 점수로 쓰인 네 값 자체는 같고 그 짝만 바뀌었다. 합과 학생 수가 같으므로 평균은 같다.",
  ],
  methods: [
    mark(
      "두 묶음을 교환하되 묶음 안 순서를 유지하여 $(40,63)$ 등 네 순서쌍을 맞게 복원한다.",
      "두 묶음을 정확히 바꿨으나 내부 순서를 일부 뒤바꾼다.",
      "표의 상단 두 행과 하단 두 행에서 수학 점수 칸만 서로 맞바꾼다.",
      "국어 점수도 수학 점수와 함께 옮긴다.",
    ),
    mark(
      "기록의 양의 상관과 실제의 음의 상관을 점 배열로 설명하고 수학 점수 평균이 같음을 밝힌다.",
      "상관관계 변화와 평균 중 한 가지를 근거와 함께 설명한다.",
      "국어 점수의 아래쪽 두 점과 위쪽 두 점을 묶어 각 범위를 비교한다.",
      "수학 점수 값의 집합이 같으면 상관관계도 같다고 판단한다.",
    ),
  ],
  calculate(visible) {
    const pairs = [...visible.matchAll(/\$\((\d+),(\d+)\)\$/gu)].map((m) =>
      m.slice(1).map(Number),
    );
    assert.equal(pairs.length, 4);
    assert(
      visible.includes("각 묶음 안에서") &&
        visible.includes("큰 학생과 작은 학생이 바뀌지 않았"),
    );
    const actual = pairs.map(([x], i) => [x, pairs[(i + 2) % 4][1]]);
    const trend = (values: number[][]) =>
      values
        .flatMap(([x, y], i) =>
          values.slice(i + 1).map(([u, v]) => (u - x) * (v - y)),
        )
        .reduce((a, b) => a + b, 0);
    assert(trend(pairs) > 0 && trend(actual) < 0);
    return {
      answer:
        "실제 순서쌍은 " +
        actual.map((p) => "$(" + p.join(",") + ")$").join(", ") +
        "이다. 기록은 양의 상관관계이고 실제는 음의 상관관계가 나타난다. 평균은 같다.",
      facts: [[actual[0].join(",")], ["양의 상관", "음의 상관", "평균"]],
    };
  },
});

export const thinLessonTasks = [
  equationChoice,
  linearTrace,
  scaleConflict,
  groupedBounds,
  pairedExtrema,
  relativeOrder,
] as const;
