import { only, requireCondition } from "../foundations/shared";
import {
  add,
  chapterFamily,
  eq,
  equations,
  list,
  m,
  mul,
  quotient,
  range,
  step,
  sub,
  times,
  worked,
} from "./shared";

const family = chapterFamily.bind(null, 3);

export const changingCalculations = [
  family({
    key: "combine-rows",
    title: "곱셈표의 떨어진 두 값을 합치는 한 줄",
    difficulty: "심화하",
    insight:
      "두 곱의 차로 묶음 하나의 크기를 찾고, 두 줄의 묶음 수를 합쳐 한 줄의 계산식으로 고친다.",
    prerequisites: ["e3-1-3-2-c1", "e4-1-3-2-c1"],
    prompt:
      "표에서 같은 자연수에 곱하는 수만 달라진다. $@$을 곱한 줄의 값은 $@$이고 $@$을 곱한 줄의 값은 $@$이다. 이 두 줄의 값을 더한 것과 같은 값이 나오는 줄을, 처음 수에 한 번만 곱하는 식으로 쓰고 까닭을 설명하시오.",
    editions: [
      [4, 28, 9, 63],
      [5, 40, 8, 64],
      [3, 18, 9, 54],
      [6, 54, 11, 99],
    ],
    derive([a, first, b, second]) {
      const gap = b - a;
      const diff = second - first;
      const size = diff / gap;
      const total = a + b;
      requireCondition(
        gap > 0 &&
          Number.isInteger(size) &&
          size > 0 &&
          first === size * a &&
          second === size * b,
      );
      return worked(
        eq(mul(size, total), first + second),
        step(
          `묶음 수는 ${sub(b, a)}개 차이 나고 두 결과는 ${sub(second, first)}만큼 다르다. 한 묶음의 크기가 일정하므로 그 크기는 ${quotient(diff, gap)}이다.`,
          "묶음 수의 차나 결과의 차를 바르게 구했다.",
          "각 줄의 값에서 묶음 수로 나누어 두 경우의 한 묶음 크기가 같은지 확인해도 된다.",
          "곱하는 수의 차가 한 묶음의 크기라고 본다.",
          m(gap),
          m(size),
        ),
        step(
          `두 줄은 각각 같은 크기의 묶음 ${m(a)}개와 ${m(b)}개를 나타낸다. 두 양을 더하면 묶음 크기는 그대로이고 묶음 수만 ${add(a, b)}개로 합쳐진다.`,
          "묶음의 크기가 같아서 합칠 수 있다는 점을 밝혔다.",
          "두 줄의 묶음을 합해 몇 묶음인지 그림이나 표로 설명할 수 있다.",
          "묶음 수를 서로 곱한다.",
          m(total),
        ),
        step(
          `따라서 한 번의 곱셈은 ${times(size, total)}이다. 두 줄의 값을 그대로 더해도 ${add(first, second)}로 같은 값이 나온다.`,
          "곱셈식 또는 그 값 중 하나를 맞게 썼다.",
          "두 부분의 합을 먼저 계산한 뒤 같은 값을 만드는 줄을 거꾸로 확인할 수 있다.",
          "두 곱을 더해야 하는데 두 곱을 서로 곱한다.",
          times(size, total),
        ),
      );
    },
  }),
  family({
    key: "carry-fixed-remainder",
    title: "나머지가 그대로인 나눗셈 기록",
    difficulty: "심화하",
    insight:
      "묶음에 못 넣은 나머지를 그대로 둔 채 온전한 묶음만 늘 때의 나누어지는 수를 복원한다.",
    prerequisites: ["e3-2-2-3-c1", "e3-2-2-4-c3"],
    prompt:
      "나누는 수가 항상 $@$인 표에 나누어지는 수 $@$, $@$이 차례로 있다. 한 줄 내려갈 때마다 나누어지는 수를 둘의 차만큼 늘린다. 몫이 처음으로 $@$이 되는 줄의 나누어지는 수와 그때의 나머지를 설명하시오.",
    editions: [
      [5, 17, 22, 8],
      [6, 21, 27, 9],
      [7, 32, 39, 10],
      [8, 29, 37, 11],
    ],
    derive([d, a, b, target]) {
      const q = Math.floor(a / d);
      const r = a % d;
      const result = d * target + r;
      requireCondition(d > 1 && b - a === d && r > 0 && target > q + 1);
      return worked(
        `나누어지는 수 ${m(result)}, 나머지 ${m(r)}`,
        step(
          `두 줄의 나누어지는 수의 차는 ${sub(b, a)}이다. 처음 ${m(a)}는 ${eq(`${mul(d, q)}+${r}`, a)}이므로 ${m(q)}묶음과 나머지 ${m(r)}로 나뉜다.`,
          "처음 나눗셈의 몫 또는 나머지를 바르게 구했다.",
          "처음 수에서 나누는 수씩 몇 번 덜어 낼 수 있는지 확인해도 된다.",
          "나머지 대신 두 줄의 차를 쓴다.",
          m(q),
          m(r),
        ),
        step(
          `차 ${m(d)}는 온전한 묶음 한 개의 크기이다. 따라서 한 줄 내려갈 때마다 몫은 하나씩 늘고 묶고 남은 ${m(r)}는 바뀌지 않는다. 몫이 ${m(target)}이 되려면 처음보다 ${sub(target, q)}줄 내려간다.`,
          "몫이 하나씩 늘거나 나머지가 일정한 이유 중 하나를 썼다.",
          "둘째 줄과 그다음 줄의 몫과 나머지를 직접 확인할 수 있다.",
          `나누어지는 수가 ${m(d)}만큼 늘면 나머지도 그만큼 늘어난다고 본다.`,
          m(target - q),
          m(r),
        ),
        step(
          `몫이 ${m(target)}인 첫 줄에는 ${times(d, target)}이 온전하게 묶이고 나머지 ${m(r)}를 더해 ${add(d * target, r)}가 된다. 바로 위 줄의 몫은 ${sub(target, 1)}이어서 아직 목표에 이르지 못한다.`,
          "목표 몫의 온전한 묶음이 만드는 양을 구했다.",
          "처음 수에 필요한 줄 수만큼 증가량을 더해도 된다.",
          "목표 몫에 나누는 수만 곱해서 나머지를 빠뜨린다.",
          m(result),
          m(target - 1),
        ),
      );
    },
  }),
  family({
    key: "new-row-and-column",
    title: "두 수가 함께 커지는 곱셈의 증가량",
    difficulty: "심화중",
    insight:
      "가로와 세로를 함께 늘릴 때 새로 생기는 두 띠와 모서리 부분을 나누어, 곱의 증가량과 증가량 자체의 변화를 설명한다.",
    prerequisites: ["e3-2-1-4-c3", "e3-1-2-4-c1"],
    prompt:
      "좌석을 처음에 한 줄에 $@$개씩 $@$줄 놓는다. 새 배치를 만들 때마다 줄 수와 한 줄의 좌석 수를 모두 한 개씩 늘린다. 처음 배치에서 둘째 배치로 늘어나는 좌석 수와 둘째에서 셋째로 늘어나는 좌석 수를 구하고, 두 증가량이 왜 다른지 설명하시오.",
    editions: [
      [5, 8],
      [6, 10],
      [8, 11],
      [9, 13],
    ],
    derive([width, height]) {
      requireCondition(width > 1 && height > 1);
      const first = width + height + 1;
      const second = width + height + 3;
      return worked(
        `처음 증가량 ${m(first)}개, 다음 증가량 ${m(second)}개`,
        step(
          `기존 ${m(height)}줄에 한 개씩 보태고, 그 아래에 기존 폭 ${m(width)}만큼 한 줄을 더 놓는다. 늘린 행과 열이 만나는 곳에도 좌석 한 개가 더 생겨 처음 증가량은 ${eq(`${height}+${width}+1`, first)}개이다.`,
          "새 행이나 새 열 중 한 부분이 보태는 개수를 바르게 셌다.",
          "처음 두 배치의 곱을 구해 빼고 새로 생기는 좌석의 자리를 설명할 수 있다.",
          "새 행과 새 열이 만나는 좌석을 빼먹거나 두 번 센다.",
          m(first),
        ),
        step(
          `둘째 배치의 기존 줄 수는 ${add(height, 1)}이고, 기존 폭은 ${add(width, 1)}이다. 똑같이 오른쪽과 아래쪽을 보태고 만나는 곳을 한 번 더하면 둘째 증가량은 ${eq(`${height + 1}+${width + 1}+1`, second)}개이다.`,
          "둘째 배치의 너비와 높이 중 하나를 바르게 늘렸다.",
          "둘째와 셋째 배치의 좌석 수를 곱으로 계산해 차를 비교할 수 있다.",
          "처음과 같은 폭과 줄 수로 두 번째 증가량을 계산한다.",
          m(second),
          m(width + 1),
          m(height + 1),
        ),
        step(
          `오른쪽에 보태는 줄이 한 줄 더 길어지고 아래에 보태는 줄도 한 자리 더 길어진다. 두 부분이 만나는 한 자리는 그대로이다. 그래서 다음 증가량이 ${sub(second, first)}개 더 많다.`,
          "두 증가량 중 큰 쪽을 맞게 밝혔다.",
          "두 증가량의 식에서 서로 다른 두 부분을 짝지어 비교해도 된다.",
          "두 수가 하나씩만 증가하므로 곱도 한 개만 늘어난다고 본다.",
          sub(second, first),
        ),
      );
    },
  }),
  family({
    key: "reverse-operation-pairs",
    title: "두 계산이 반복된 기록을 뒤에서 복원하기",
    difficulty: "심화중",
    insight:
      "계산 종류와 순서를 짚어 결과에서 역순으로 역연산을 적용한 뒤, 복원한 첫 수부터 정방향으로 검증한다.",
    prerequisites: ["e3-1-3-2-c1", "e3-1-1-3-c1"],
    prompt:
      "어떤 자연수로 시작해 첫 줄에는 $@$을 더하고, 둘째 줄에는 바로 앞 결과에 $@$를 곱한다. 셋째 줄에는 다시 같은 수를 더하고, 넷째 줄에는 같은 수를 곱하여 결과가 $@$이 되었다. 처음 자연수와 둘째 줄 결과를 구하고, 처음으로부터의 네 계산식을 모두 쓰시오.",
    editions: [
      [4, 3, 66],
      [5, 2, 46],
      [7, 3, 93],
      [6, 4, 168],
    ],
    derive([addend, factor, last]) {
      const third = last / factor;
      const second = third - addend;
      const first = second / factor;
      const start = first - addend;
      requireCondition(
        factor > 1 && addend > 0 && Number.isInteger(first) && start > 0,
      );
      const lines = [
        add(start, addend),
        times(first, factor),
        add(second, addend),
        times(third, factor),
      ];
      return worked(
        `처음 ${m(start)}, 둘째 줄 ${m(second)}. ${lines.join(", ")}`,
        step(
          `넷째 줄은 곱셈이므로 ${quotient(last, factor)}로 셋째 줄 결과를 찾는다. 셋째 줄에서는 ${m(addend)}을 더했으므로 거꾸로 ${sub(third, addend)}를 계산하면 둘째 줄 결과이다.`,
          "마지막 계산을 나눗셈으로 되돌려 셋째 결과를 구했다.",
          "넷째와 셋째 식을 빈칸 식으로 두고 알맞은 수를 채울 수 있다.",
          "셋째 계산을 먼저 되돌리려고 마지막 결과에서 덧셈의 수를 먼저 뺀다.",
          m(third),
          m(second),
        ),
        step(
          `둘째 줄도 곱셈이라 ${quotient(second, factor)}로 첫 줄 결과를 찾는다. 첫 줄의 덧셈을 되돌려 ${sub(first, addend)}를 구하면 시작 수이다.`,
          "첫 줄의 결과까지 복원했다.",
          "시작 수에 두 계산을 두 차례 써 보고 마지막 수와 맞추어도 된다.",
          "첫 줄의 결과를 시작 수라고 본다.",
          m(first),
          m(start),
        ),
        step(
          `찾은 수에서 앞쪽 순서로 계산하면 ${lines.join(", ")}이다. 각 결과가 다음 식의 첫 수로 이어지고 마지막 결과가 기록과 같다.`,
          "복원한 처음 수부터 바른 계산식을 일부 썼다.",
          "역순 복원 옆에 정방향 화살표를 써 관계를 확인해도 된다.",
          "둘째 식 뒤에서 매번 시작 수로 돌아가 계산한다.",
          ...lines,
        ),
      );
    },
  }),
  family({
    key: "hidden-product-table",
    title: "세 곱의 합에 숨은 곱셈표",
    difficulty: "심화상",
    insight:
      "양 끝 곱의 같은 크기 증가와 감소를 상쇄해 가운데 곱을 정하고, 두 인수의 허용 조건으로 표 하나를 고른다.",
    prerequisites: ["e3-1-3-2-c1", "e3-2-1-4-c3"],
    prompt:
      "같은 자연수에 곱하는 수를 한 줄마다 $2$씩 늘려 곱셈식 세 줄을 만들었다. 세 곱을 더하면 $@$이다. 처음부터 같은 자리에 적는 자연수는 $@$ 이상 $@$ 이하이며, 첫 줄에서 그 자연수에 곱하는 수는 $@$ 이상 $@$ 이하이다. 세 줄의 곱셈식을 차례로 쓰고 가능한 표가 하나뿐인 이유를 설명하시오.",
    editions: [
      [180, 4, 12, 6, 9],
      [216, 4, 12, 7, 9],
      [288, 6, 16, 6, 9],
      [264, 4, 12, 7, 11],
    ],
    derive([sum, low, high, firstLow, firstHigh]) {
      const center = sum / 3;
      const factors = range(low, high).filter((a) => center % a === 0);
      const firstMultipliers = factors.map((a) => center / a - 2);
      const factor = only(
        factors.filter(
          (_, i) =>
            firstMultipliers[i] >= firstLow && firstMultipliers[i] <= firstHigh,
        ),
      );
      const first = center / factor - 2;
      const multipliers = [first, first + 2, first + 4];
      requireCondition(
        Number.isInteger(center) && factors.length >= 2 && first > 0,
      );
      return worked(
        equations(multipliers.map((b) => `${mul(factor, b)}=${factor * b}`)),
        step(
          `곱하는 수가 ${m(2)}씩 커져 세 곱은 이웃끼리 같은 양만큼 차이 난다. 셋째 곱에서 가운데 곱보다 큰 만큼을 덜어 첫 곱에 더하면 두 곱이 모두 가운데 곱과 같아진다. 따라서 세 곱의 합을 셋으로 똑같이 나눈 ${quotient(sum, 3)}가 가운데 곱이다.`,
          "이웃한 곱의 차가 같은 까닭을 설명했다.",
          "가운데 곱에서 첫 곱으로 가는 변화와 셋째 곱으로 가는 변화를 비교해도 된다.",
          "합을 곱하는 수의 간격으로 나눈다.",
          m(center),
        ),
        step(
          `가운데 곱 ${m(center)}을 ${m(low)}부터 ${m(high)}까지의 자연수로 나누면, 나누어떨어지는 수는 ${list(factors)}이다. 각 경우에 가운데 줄에서 곱하는 수는 ${list(factors.map((a) => center / a))}이고, 첫 줄에서는 거기서 ${m(2)}를 뺀 ${list(firstMultipliers)}이다.`,
          "가운데 곱을 만드는 가능한 수의 짝을 일부 찾았다.",
          "범위 안의 수를 차례로 몇 배 하면 가운데 곱이 되는지 확인할 수 있다.",
          "가운데 줄에서 곱하는 수를 첫 줄에 적용한다.",
          ...factors.map(m),
          m(first),
        ),
        step(
          `첫 줄에서 곱하는 수가 ${m(firstLow)} 이상 ${m(firstHigh)} 이하인 경우는 ${m(first)} 하나뿐이고, 세 줄에 공통인 수는 ${m(factor)}이다. 따라서 세 식은 ${multipliers.map((b) => times(factor, b)).join(", ")}이다. 세 곱을 합하면 ${eq(multipliers.map((b) => factor * b).join("+"), sum)}로 주어진 합과 같다.`,
          "허용 범위에 맞는 인수 짝을 고르고 세 식 일부를 바르게 썼다.",
          "가능한 첫 줄에서 출발해 세 줄의 합이 바른 표를 골라도 된다.",
          "두 인수의 범위를 바꾸어 적용한다.",
          ...multipliers.map((b) => times(factor, b)),
        ),
      );
    },
  }),
  family({
    key: "two-remainder-columns",
    title: "두 나눗셈 줄에 모두 남는 수",
    difficulty: "심화상",
    insight:
      "한 나머지를 고정한 계산식의 변화 간격으로 후보를 모두 만든 뒤, 다른 나머지와 허용 구간을 함께 검증한다.",
    prerequisites: ["e3-2-2-3-c3", "e3-2-2-4-c3"],
    prompt:
      "나눗셈 카드마다 한 자연수를 $@$로 나눈 식과 같은 자연수를 $@$로 나눈 식을 나란히 적는다. 첫 나머지는 $@$, 둘째 나머지는 $@$이어야 한다. 두 나머지가 모두 맞는 카드에 적을 수 있는 $@$ 이상 $@$ 이하의 자연수를 모두 구하고, 첫 나머지가 맞는 카드들 사이의 변화 규칙을 이용해 설명하시오.",
    editions: [
      [5, 7, 2, 4, 12, 72],
      [4, 7, 1, 5, 15, 75],
      [6, 5, 3, 1, 13, 81],
      [7, 8, 4, 3, 20, 98],
    ],
    derive([d, e, r, s, low, high]) {
      requireCondition(
        d > 0 && e > 0 && r < d && s < e && low >= r && high >= low,
      );
      const candidates = range(low, high).filter((n) => n % d === r);
      const matches = candidates.filter((n) => n % e === s);
      requireCondition(
        matches.length >= 1 && candidates.length > matches.length,
      );
      return worked(
        list(matches),
        step(
          `나누는 수가 ${m(d)}이고 나머지가 ${m(r)}인 수는 ${m(d)}짜리 묶음 몇 개에 ${m(r)}을 더한 수이다. 몫이 한 번 커질 때마다 온전한 묶음 하나가 늘어 수가 ${m(d)}씩 커지고 나머지는 그대로이다.`,
          "첫째 식의 변하지 않는 나머지 또는 일정한 증가량을 찾았다.",
          "가장 작은 해당 수에서 나누는 수를 차례로 더해 확인해도 된다.",
          "나머지만큼 수를 늘려야 나머지가 고정된다고 본다.",
          m(d),
          m(r),
        ),
        step(
          `범위 안에서 처음 맞는 수는 ${m(candidates[0])}이고, 그 뒤에 ${m(d)}씩 더하면 ${list(candidates)}이다. 바로 앞 수 ${m(candidates[0] - d)}는 ${m(low)}보다 작고, 이 목록 바로 뒤의 ${m(candidates.at(-1)! + d)}는 ${m(high)}보다 크다.`,
          "범위 안의 첫 후보와 다음 후보 하나를 맞게 썼다.",
          "범위 안에서 가능한 몫을 찾아 수를 복원해도 된다.",
          "범위 밖에서 같은 나머지를 가진 수를 포함한다.",
          m(candidates[0]),
          m(candidates.at(-1)!),
        ),
        step(
          `이 수들을 ${m(e)}로 나눈 나머지는 차례로 ${list(candidates.map((n) => n % e))}이다. 그중 나머지가 ${m(s)}인 자리의 수만 고르면 ${list(matches)}이다. 첫 나머지에 맞는 수를 모두 검사했으므로 다른 수는 없다.`,
          "두 나머지를 모두 만족하는 수를 일부 찾았다.",
          "둘째 식에서도 온전한 묶음을 늘려 후보를 쓰고 두 목록의 공통 수를 찾아도 된다.",
          "두 번째 나눗셈의 몫과 나머지를 바꾸어 확인한다.",
          ...matches.map(m),
        ),
      );
    },
  }),
];
