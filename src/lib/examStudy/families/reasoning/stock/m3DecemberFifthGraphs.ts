import assert from "node:assert/strict";
import { readNumbers } from "./m3DecemberAlgebra";
import { mark, m3StockTask as m3 } from "./reviewedCase";

const m = String.raw;
const section = "이차함수 y=ax^2+bx+c의 그래프";

export const wrongReading = m3({
  code: "m3-quadratic-single-wrong-reading",
  section,
  difficulty: "심화상",
  title: "함숫값 기록에서 틀린 한 칸 찾기",
  insight:
    "잘못 적은 칸이 하나일 때 서로 겹치지 않는 두 묶음 중 하나는 온전하다는 사실을 이용해 후보를 모두 확인한다.",
  content: m`이차함수 $f(x)=ax^2+bx+c$의 함숫값을 기록했다. $x=0,1,2,3,4,5$에 대해 차례로 $3,6,15,18,27,38$이라고 적었는데, 정확히 한 칸만 틀렸다. 틀린 입력과 올바른 함숫값을 구하고, 다른 칸을 바로잡는 방법으로는 조건에 맞출 수 없는 이유를 설명하시오.`,
  expected: "$x=2$에서 틀렸고 올바른 함숫값은 $11$이다.",
  steps: [
    "입력을 $0,1,2$와 $3,4,5$로 나눈다. 잘못 적은 칸이 하나뿐이므로 두 묶음 중 하나에는 틀린 값이 없다.",
    "앞 묶음이 모두 맞는다면 $c=3$, $a+b=3$, $4a+2b=12$이다. 따라서 $a=3$, $b=0$이고 $f(x)=3x^2+3$이다.",
    "이 식에서는 $f(3)=30$, $f(4)=51$, $f(5)=78$이어서 뒤의 세 칸이 모두 다르다. 따라서 앞 묶음이 모두 맞는 경우는 불가능하다.",
    "뒤 묶음이 모두 맞으면 $f(4)-f(3)=7a+b=27-18=9$, $f(5)-f(4)=9a+b=38-27=11$이다. 두 식을 빼면 $2a=2$이므로 $a=1$, $b=2$이다. $f(3)=18$에서 $c=3$이다.",
    "따라서 $f(x)=x^2+2x+3$이고 $f(0)=3$, $f(1)=6$, $f(2)=11$이다. 틀린 칸은 입력 $2$뿐이고, 두 묶음 중 하나가 맞아야 하는 경우를 모두 확인했으므로 다른 답은 없다.",
  ],
  methods: [
    mark(
      "서로 겹치지 않는 두 묶음 중 하나가 온전함을 설명하고, 앞 묶음의 식 $3x^2+3$이 뒤에서 계산한 $30$, $51$, $78$이 세 기록과 맞지 않음을 보인다.",
      "첫 묶음에서 $3x^2+3$을 구했으나 뒤의 기록과 대조하지 않는다.",
      "앞 묶음을 쓴 이차함수와 뒤의 두 기록만 비교해도 앞 묶음을 배제할 수 있다.",
      "입력을 겹치게 묶고 한 묶음은 항상 온전하다고 한다.",
    ),
    mark(
      "뒤 묶음에서 $x^2+2x+3$을 구하고 앞 기록을 검산해 $f(2)=11$만 잘못 적혔다고 결론낸다.",
      "올바른 함수를 구했으나 다른 앞 칸도 일치하는지 밝히지 않는다.",
      "등간격 입력에서 함숫값의 차의 차가 $2a$임을 이용해 복원한다.",
      "한 칸을 고친 뒤 나머지 값이 한 이차함수 위에 있는지 확인하지 않는다.",
    ),
  ],
  calculate(text) {
    const table = readNumbers(
      text,
      /차례로 \$(\d+),(\d+),(\d+),(\d+),(\d+),(\d+)\$/u,
    );
    const candidates = [0, 3].map((start) => {
      const first = table[start];
      const d1 = table[start + 1] - first;
      const d2 = table[start + 2] - table[start + 1];
      return table
        .map((record, x) => {
          const k = x - start;
          const correct = first + k * d1 + (k * (k - 1) * (d2 - d1)) / 2;
          return { x, record, correct };
        })
        .filter(({ record, correct }) => record !== correct);
    });
    assert.deepEqual(
      candidates.map((x) => x.length),
      [3, 1],
    );
    const [{ x, correct }] = candidates[1];
    return {
      answer: "$x=" + x + "$에서 틀렸고 올바른 함숫값은 $" + correct + "$이다.",
      facts: [
        [...candidates[0].map(({ correct }) => String(correct))],
        ["f(" + x + ")=" + correct],
      ],
    };
  },
});

export const vertexLocus = m3({
  code: "m3-quadratic-vertex-trace-from-linear-coefficient",
  section,
  difficulty: "심화상",
  title: "일차항의 계수만 바꿀 때 꼭짓점이 지나는 그래프",
  insight:
    "한 함수의 꼭짓점만 계산하는 대신 꼭짓점 좌표에서 변화하는 계수를 제거하고, 거꾸로 모든 점의 실현 가능성을 보인다.",
  content: m`실수 $b$를 바꾸며 이차함수 $y=2x^2+bx+8$의 그래프를 그린다. 이렇게 생기는 꼭짓점 전체가 이루는 그래프의 식을 구하고, 그 식을 만족하는 모든 점이 실제로 어떤 $b$에서 꼭짓점이 되는 이유를 설명하시오. 꼭짓점의 높이가 $0$이 되는 $b$도 모두 구하시오.`,
  expected:
    "$y=8-2x^2$이고, 꼭짓점의 높이가 $0$이 되는 값은 $b=-8$ 또는 $b=8$이다.",
  steps: [
    m`꼭짓점의 가로 좌표를 $p$라 하면 이차함수의 식은 $y=2(x-p)^2+q$로 쓸 수 있다. 전개하면 일차항의 계수는 $-4p$이므로 $b=-4p$이다.`,
    m`상수항이 $8$이므로 $2p^2+q=8$이다. 따라서 꼭짓점 $(p,q)$는 $q=8-2p^2$를 만족한다.`,
    m`반대로 $q=8-2p^2$를 만족하는 점을 하나 고르면 $b=-4p$로 둘 수 있다. 그러면 $2x^2+bx+8=2(x-p)^2+q$이어서 이 점이 실제 꼭짓점이 된다.`,
    "따라서 꼭짓점 전체가 이루는 그래프는 $y=8-2x^2$이다. 높이가 $0$이면 $2p^2=8$이고 $p=-2$ 또는 $p=2$이다.",
    "각 가로 좌표를 $b=-4p$에 대입하면 $b=8$ 또는 $b=-8$이고, 그 외의 값은 꼭짓점 높이를 $0$으로 만들 수 없다.",
  ],
  methods: [
    mark(
      "꼭짓점 형태에서 $b=-4p$, $2p^2+q=8$을 얻고 $q=8-2p^2$를 확인한다.",
      "꼭짓점의 가로 또는 세로 좌표를 바르게 나타낸다.",
      "완전제곱으로 꼭짓점의 두 좌표를 직접 구한 뒤 $b$를 없앤다.",
      "원래 그래프와 꼭짓점들이 이루는 그래프의 이차항 계수가 같다고 본다.",
    ),
    mark(
      "거꾸로 $b=-4p$를 선택하면 실제로 그 꼭짓점이 된다고 보이고 $b=8$과 $b=-8$을 확인한다.",
      "모든 점의 실현 가능성 또는 두 $b$ 가운데 한 가지를 바르게 보인다.",
      "주어진 꼭짓점을 꼭짓점 형태에 대입해 상수항이 $8$임을 확인한다.",
      "$p^2=4$에서 양의 $p$만 남긴다.",
    ),
  ],
  calculate(text) {
    const [a, c] = readNumbers(text, /y=(\d+)x\^2\+bx\+(\d+)/u);
    const b = Math.sqrt(4 * a * c);
    assert(a > 0 && c > 0 && Number.isInteger(b));
    return {
      answer:
        "$y=" +
        c +
        "-" +
        a +
        "x^2$이고, 꼭짓점의 높이가 $0$이 되는 값은 $b=-" +
        b +
        "$ 또는 $b=" +
        b +
        "$이다.",
      facts: [["q=" + c + "-" + a + "p^2"], ["b=" + b, "b=-" + b]],
    };
  },
});
