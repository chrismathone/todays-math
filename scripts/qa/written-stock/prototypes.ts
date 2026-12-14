import assert from "node:assert/strict";
import type {
  ReasoningFamily,
  MethodMark,
} from "@/lib/examStudy/families/reasoning/types";

const mark = (
  full: string,
  partial: string,
  alternative: string,
  error: string,
): MethodMark => ({ full, partial, alternative, error });

const lcmAnswer =
  "가능한 순서쌍은 $(5,30)$, $(20,15)$, $(30,5)$이다. 추가 조건에서는 $(20,15)$만 가능하다.";
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
const lcm = (a: number, b: number) => (a * b) / gcd(a, b);

const sharedMultiples: ReasoningFamily = {
  id: "reasoning-stock-m1-linked-multiples",
  grade: "중1",
  section: "공배수와 최소공배수",
  title: "두 최소공배수와 합으로 수의 쌍 복원",
  difficulty: "심화하",
  insight:
    "최소공배수 조건을 각각 풀어 얻은 후보를 합과 추가 조건으로 연결한다.",
  cases: [
    {
      parameters: {
        first: 12,
        second: 18,
        firstLcm: 60,
        secondLcm: 90,
        total: 35,
      },
      branch: "두 목록을 합으로 짝지음",
      content:
        "자연수 $A,B$에서 $12$와 $A$의 최소공배수는 $60$이고, $18$과 $B$의 최소공배수는 $90$이다. $A+B=35$를 만족하는 순서쌍 $(A,B)$를 모두 구하시오. $A$가 $B$보다 크고 $3$의 배수가 아니라는 조건을 더하면 어느 순서쌍이 남는지도 설명하시오.",
      answer: lcmAnswer,
      steps: [
        "$12=2^2\\times3$과 $60=2^2\\times3\\times5$를 비교하면 $A$는 $60$의 약수이고 소인수 $5$를 반드시 가져야 한다.",
        "$18=2\\times3^2$와 $90=2\\times3^2\\times5$를 비교하면 $B$는 $90$의 약수이고 역시 소인수 $5$를 반드시 가져야 한다.",
        "$A$와 $B$는 양수이고 합이 $35$이므로 각각 $35$보다 작다. 따라서 $A$는 $5,10,15,20,30$ 중 하나이고 $B$는 $5,10,15,30$ 중 하나이다.",
        "각 $A$에 대하여 $35-A$가 $B$의 후보에 들어 있는지 확인하면 $(5,30)$, $(20,15)$, $(30,5)$가 가능하다.",
        "$A>B$인 순서쌍 중 $A$가 $3$의 배수가 아닌 것은 $(20,15)$뿐이다. $12$와 $20$의 최소공배수는 $60$, $18$과 $15$의 최소공배수는 $90$이다.",
      ],
      methods: [
        mark(
          "최소공배수의 소인수 지수를 비교하여 두 수가 각각 지정된 최소공배수의 약수이면서 $5$의 배수임을 설명한다.",
          "두 수 중 하나에 대해 약수와 $5$의 배수 조건을 모두 찾는다.",
          "각 최소공배수의 약수에 대해 공배수를 직접 확인한다.",
          "두 수가 각각 $12$ 또는 $18$의 약수라고 판단한다.",
        ),
        mark(
          "합이 $35$가 되는 순서쌍 세 개를 찾고 $A>B$와 $3$의 배수 조건을 적용하여 $(20,15)$를 남긴다.",
          "순서쌍 세 개를 찾거나 추가 조건 중 하나만 적용한다.",
          "$B$부터 순서대로 대입해 남은 $A$를 확인한다.",
          "순서쌍 $(5,30)$과 $(30,5)$를 하나로 센다.",
        ),
      ],
    },
  ],
  solve(content) {
    const data =
      /\$(\d+)\$와 \$A\$의 최소공배수는 \$(\d+)\$이고, \$(\d+)\$과 \$B\$의 최소공배수는 \$(\d+)\$이다\. \$A\+B=(\d+)\$/u.exec(
        content,
      );
    assert(
      data && content.includes("$A$가 $B$보다 크고 $3$의 배수가 아니라는"),
    );
    const [first, firstLcm, second, secondLcm, total] = data
      .slice(1)
      .map(Number);
    const pairs = [];
    for (let a = 1; a < total; a++) {
      const b = total - a;
      if (lcm(first, a) === firstLcm && lcm(second, b) === secondLcm)
        pairs.push([a, b]);
    }
    const notation = (pair: number[]) => `$(${pair.join(",")})$`;
    return `가능한 순서쌍은 ${pairs.map(notation).join(", ")}이다. 추가 조건에서는 ${pairs
      .filter(([a, b]) => a > b && a % 3 !== 0)
      .map(notation)
      .join(", ")}만 가능하다.`;
  },
  methodEvidence(content) {
    assert.equal(sharedMultiples.solve(content), lcmAnswer);
    return [
      ["약수", "5"],
      ["35", "20,15"],
    ];
  },
};

const repeatingDigits: ReasoningFamily = {
  id: "reasoning-stock-m2-restore-cycle",
  grade: "중2",
  section: "순환소수",
  title: "서로 떨어진 자리 기록을 이용해 순환마디 복원",
  difficulty: "심화하",
  insight:
    "두 주기 가설을 같은 위치의 값으로 대조하고 살아남은 가설로 먼 자리까지 복원한다.",
  cases: [
    {
      parameters: {
        prefix: 7,
        positions: [3, 5, 10],
        digits: [1, 2, 4],
        target: 50,
      },
      branch: "길이 두 가설 중 하나를 배제",
      content:
        "어떤 소수는 소수점 아래 제$1$자리에 $7$을 한 번 쓰고 제$2$자리부터 숫자 $1,2,4$만 사용한 순환마디를 되풀이한다. 가장 짧은 순환마디의 길이는 $2$ 또는 $3$이다. 소수점 아래 제$3$, 제$5$, 제$10$자리의 숫자는 차례로 $1,2,4$이다. 순환마디를 왼쪽부터 쓰고 제$50$자리 숫자를 구하시오. 다른 길이의 순환마디가 불가능한 이유도 설명하시오.",
      answer: "순환마디는 $214$이고 제$50$자리 숫자는 $2$이다.",
      steps: [
        "순환은 제$2$자리부터 시작하므로 마디 안의 위치를 찾을 때 제$2$자리를 기준으로 삼는다.",
        "길이가 $2$라면 두 칸 떨어진 제$3$자리와 제$5$자리의 숫자가 같아야 한다. 기록한 숫자는 $1$과 $2$이므로 길이 $2$는 불가능하다.",
        "길이가 $3$이면 제$5$자리는 마디의 첫 자리, 제$3$자리는 둘째 자리, 제$10$자리는 셋째 자리에 해당한다.",
        "따라서 마디는 $214$이다. 세 숫자가 서로 다르므로 더 짧은 마디로 줄일 수 없다.",
        "제$50$자리와 마디가 처음 시작하는 제$2$자리의 차는 $48$이고 $48$은 $3$의 배수이다. 따라서 제$50$자리 숫자는 $2$이다.",
      ],
      methods: [
        mark(
          "제$3$자리와 제$5$자리의 간격이 $2$이므로 길이 $2$에서는 같은 값이어야 하지만 주어진 값이 다름을 설명한다.",
          "길이 $2$로 배치한 표에서 두 자리를 같은 칸으로 분류한다.",
          "두 자리씩 실제로 써서 모순을 확인한다.",
          "비순환 부분인 제$1$자리부터 마디를 적용한다.",
        ),
        mark(
          "제$5$, 제$3$, 제$10$자리를 마디의 첫째, 둘째, 셋째 자리로 복원하고 제$50$자리가 첫째 자리임을 설명한다.",
          "마디를 맞게 구하거나 제$50$자리의 마디 위치를 맞게 정한다.",
          "자리 번호를 $3$씩 늘려 각 자리를 같은 열에 표시한다.",
          "제$50$자리에 $50$을 그대로 $3$으로 나눈 나머지를 사용한다.",
        ),
      ],
    },
  ],
  solve(content) {
    const data =
      /제\$(\d+)\$, 제\$(\d+)\$, 제\$(\d+)\$자리의 숫자는 차례로 \$(\d),(\d),(\d)\$이다\. 순환마디를 왼쪽부터 쓰고 제\$(\d+)\$/u.exec(
        content,
      );
    assert(
      data &&
        content.includes("제$2$자리부터 숫자 $1,2,4$만") &&
        content.includes("길이는 $2$ 또는 $3$"),
    );
    const [a, b, c, x, y, z, target] = data.slice(1).map(Number);
    const matches = [];
    for (const width of [2, 3]) {
      for (let code = 0; code < 3 ** width; code++) {
        const digits = Array.from(
          { length: width },
          (_, i) => [1, 2, 4][Math.floor(code / 3 ** i) % 3],
        );
        const at = (position: number) => digits[(position - 2) % width];
        if (at(a) === x && at(b) === y && at(c) === z)
          matches.push({ digits, digit: at(target) });
      }
    }
    assert.equal(matches.length, 1);
    return `순환마디는 $${matches[0].digits.join("")}$이고 제$${target}$자리 숫자는 $${matches[0].digit}$이다.`;
  },
  methodEvidence(content) {
    assert.equal(
      repeatingDigits.solve(content),
      "순환마디는 $214$이고 제$50$자리 숫자는 $2$이다.",
    );
    return [
      ["3", "5", "2"],
      ["50", "마디"],
    ];
  },
};

const identicalBoxes: ReasoningFamily = {
  id: "reasoning-stock-m3-box-counterexamples",
  grade: "중3",
  section: "상자그림",
  title: "같은 상자그림에서 달라지는 구간 도수",
  difficulty: "심화하",
  insight:
    "같은 사분위수의 조건을 만족하는 자료를 구성하여 상자그림이 알려 주지 않는 구간 도수를 비교한다.",
  cases: [
    {
      parameters: { min: 1, max: 20, q1: 5, q3: 15, middle: [8, 12], limit: 7 },
      branch: "다른 두 구간 도수를 구성",
      content:
        "서로 다른 자연수 $8$개를 작은 순서로 놓았을 때 첫째는 $1$, 넷째는 $8$, 다섯째는 $12$, 여덟째는 $20$이다. 제$1$사분위수는 $5$, 제$3$사분위수는 $15$이다. $7$ 미만인 자료 개수의 최솟값과 최댓값을 구하고, 각각을 만족하는 자료를 하나씩 제시하시오. 상자그림만 보고 두 자료의 그 개수가 같은지 알 수 있는지도 설명하시오.",
      answer:
        "최솟값은 $2$개, 최댓값은 $3$개이다. 두 자료의 상자그림은 같아도 개수는 다를 수 있다.",
      steps: [
        "둘째 수와 셋째 수의 평균이 제$1$사분위수 $5$이므로 두 수의 합은 $10$이다.",
        "두 수는 $1$보다 크고 $8$보다 작으며 서로 다르다. 작은 순서대로 가능한 두 수는 $3,7$ 또는 $4,6$이다.",
        "$3,7$을 쓰면 $7$ 미만인 수는 $1,3$으로 $2$개이다. $4,6$을 쓰면 $1,4,6$으로 $3$개이다.",
        "위쪽 절반의 가운데 두 값으로 $14,16$을 쓰면 평균이 $15$이고 $12<14<16<20$이므로 나머지 조건을 만족한다.",
        "두 자료는 $1,3,7,8,12,14,16,20$과 $1,4,6,8,12,14,16,20$이다. 둘 다 최솟값, 사분위수, 최댓값이 같으므로 상자그림만으로는 $7$ 미만인 자료 개수를 알 수 없다.",
      ],
      methods: [
        mark(
          "제$1$사분위수로 둘째와 셋째 값의 합이 $10$임을 밝혀 가능한 순서쌍 $(3,7)$, $(4,6)$을 모두 찾는다.",
          "둘째와 셋째 값의 합이 $10$임을 설명한다.",
          "$1$과 $8$ 사이의 서로 다른 값들을 작은 순서대로 대입한다.",
          "셋째 값으로 넷째 값인 $8$을 다시 사용한다.",
        ),
        mark(
          "$7$ 미만 자료가 각각 $2$개와 $3$개임을 설명하고 같은 다섯 대표값을 갖는 예 두 개를 제시한다.",
          "두 개수를 맞히거나 조건에 맞는 예를 적어도 하나 제시한다.",
          "위쪽 절반의 가운데 두 값을 다른 유효한 수로 선택해 두 자료를 완성한다.",
          "$7$을 $7$ 미만에 포함하거나 최댓값이 같다는 이유만으로 상자그림이 같다고 설명한다.",
        ),
      ],
    },
  ],
  solve(content) {
    const data =
      /첫째는 \$(\d+)\$, 넷째는 \$(\d+)\$, 다섯째는 \$(\d+)\$, 여덟째는 \$(\d+)\$이다\. 제\$1\$사분위수는 \$(\d+)\$, 제\$3\$사분위수는 \$(\d+)\$이다\. \$(\d+)\$ 미만/u.exec(
        content,
      );
    assert(data && content.includes("서로 다른 자연수 $8$개"));
    const [low, fourth, fifth, high, q1, q3, cut] = data.slice(1).map(Number);
    const counts = new Set<number>();
    for (let a = low + 1; a < fourth; a++)
      for (let b = a + 1; b < fourth; b++)
        for (let c = fifth + 1; c < high; c++)
          for (let d = c + 1; d < high; d++)
            if (a + b === 2 * q1 && c + d === 2 * q3)
              counts.add(
                [low, a, b, fourth, fifth, c, d, high].filter((n) => n < cut)
                  .length,
              );
    assert(counts.size > 1);
    return `최솟값은 $${Math.min(...counts)}$개, 최댓값은 $${Math.max(...counts)}$개이다. 두 자료의 상자그림은 같아도 개수는 다를 수 있다.`;
  },
  methodEvidence(content) {
    assert.equal(
      identicalBoxes.solve(content),
      "최솟값은 $2$개, 최댓값은 $3$개이다. 두 자료의 상자그림은 같아도 개수는 다를 수 있다.",
    );
    return [
      ["3,7", "4,6"],
      ["미만", "2", "3"],
    ];
  },
};

export const prototypes = [
  {
    author: sharedMultiples,
    anchors: ["m1-01-04-c2", "m1-01-04-c5"],
    cues: [
      [/최소공배수/, /최소공배수.*최소공배수/],
      [/순서쌍/, /합|A\+B/],
      [/추가 조건|조건을 더|배수가 아니/],
    ],
  },
  {
    author: repeatingDigits,
    anchors: ["m2-01-02-c2", "m2-01-02-c5"],
    cues: [
      [/순환마디/, /길이/],
      [/자리/, /숫자/],
      [/다른 길이|두 가지 길이|길이가 .*또는/],
    ],
  },
  {
    author: identicalBoxes,
    anchors: ["m3-07-03-c2", "m3-07-03-c9"],
    cues: [
      [/상자그림/, /사분위수/],
      [/미만/, /최솟값/, /최댓값/],
      [/자료를 .*제시|두 자료|구성/],
    ],
  },
] as const;
