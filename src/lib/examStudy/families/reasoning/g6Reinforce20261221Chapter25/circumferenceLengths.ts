import { only } from "../foundations/shared";
import {
  circ,
  cm,
  family,
  m,
  mark,
  proof,
  range,
  response,
  round,
} from "./shared";

const mm = (value: number | string) => m(`${value}\\,\\mathrm{mm}`);
const cmResult = (value: number) => `=${value}\\,\\mathrm{cm}$`;
const diameter = (length: number) => round((length * 100) / 314);
const pi = `원주율은 ${m(3.14)}로 계산한다.`;
const foldedAnswer = (d: number) => `지름 ${cm(d)}`;
const budgetAnswer = (n: number, left: number) =>
  `표시 ${m(n)}개, 남은 길이 ${cm(left)}`;
const meetingAnswer = (length: number, x: number, y: number) =>
  `${cm(length)} 지점, 가 ${m(x)}바퀴, 나 ${m(y)}바퀴`;
const swapAnswer = (n: number, rest: number) =>
  `바꾼 바퀴로 ${m(n)}바퀴, 처음 바퀴로 간 길이 ${cm(rest)}`;
const orderAnswer = (a: number, b: number) =>
  `가 지름 ${cm(a)}, 나 지름 ${cm(b)}`;
const pairAnswer = (n: number, d: number) =>
  `${m(n)}묶음, 큰 고리의 지름 ${cm(d)}`;

export const circumferenceLengths = [
  family({
    key: "flattened-loop",
    lesson: 2,
    difficulty: "심화하",
    title: "납작하게 접힌 고리가 맞는 원통 찾기",
    insight:
      "고리의 한쪽 길이를 두 배로 복원하고 단위를 맞춘 뒤 원주에서 지름을 구한다.",
    prerequisites: ["e6-2-5-1-c1", "e3-1-5-1-c2"],
    prompt: `늘어나지 않는 가는 고리가 있다. 고리를 납작하게 눌러 같은 길이의 두 부분이 처음부터 끝까지 곧게 포개지게 했더니 한쪽 끝에서 다른 끝까지의 길이는 ${mm("@")}였다. 이 고리를 둥글게 폈을 때, 꼭 맞게 끼울 원통 겉면의 원 모양 단면은 지름이 몇 센티미터인지 구하시오. ${pi}`,
    editions: [[78.5], [109.9], [141.3], [188.4]],
    explain([flat]) {
      const length = round(flat * 2),
        c = round(length / 10),
        d = diameter(c);
      return response(
        foldedAnswer(d),
        "고리의 길이는 모양을 바꾸어도 그대로이다.",
        mark(
          `납작한 고리에서 길이가 같은 두 부분이 서로 포개졌다. 둥글게 펴면 두 부분이 이어진 한 바퀴가 되므로 그 길이는 ${mm(`${flat}\\times2=${length}`)}이다.`,
          "납작한 고리에서 같은 길이가 두 번 나타난다고 했다.",
          "두 끝 사이를 각 방향에서 한 번씩 잰 길이를 더해도 된다.",
          "포개진 한쪽 길이만 원주로 보았다.",
        ),
        mark(
          `${mm(10)}는 ${cm(1)}이므로 고리의 원주는 ${cm(`${length}\\div10=${c}`)}이다.`,
          "밀리미터에서 센티미터로 바꿀 때 나누는 수를 바르게 썼다.",
          "납작하게 잰 길이부터 센티미터로 바꾸어도 된다.",
          "밀리미터를 센티미터로 바꿀 때 열 배를 했다.",
        ),
        mark(
          `원주는 지름에 원주율을 곱한 길이므로 단면의 지름은 ${cm(`${c}\\div3.14=${d}`)}이다.`,
          "원주에서 지름을 구하는 나눗셈을 세웠다.",
          "먼저 지름을 밀리미터로 구하고 나중에 센티미터로 바꾸어도 된다.",
          "원주에 원주율을 곱했다.",
        ),
      );
    },
    check([flat]) {
      const d = only(
        range(1, 40).filter((n) => n * 314 === Math.round(flat * 20)),
      );
      return proof(
        foldedAnswer(d),
        `=${round(flat * 2)}\\,\\mathrm{mm}$`,
        cmResult(circ(d)),
        cmResult(d),
      );
    },
  }),
  family({
    key: "last-half-turn-mark",
    lesson: 2,
    difficulty: "심화하",
    title: "레일 끝을 넘지 않는 바퀴 표시",
    insight:
      "반 바퀴 간격을 구한 뒤 온전히 이어지는 표시 수와 마지막에 남는 길이를 구분한다.",
    prerequisites: ["e6-2-5-1-c1", "e6-2-2-5-c2"],
    prompt: `지름이 ${cm("@")}인 바퀴를 길이 ${cm("@")}인 곧은 레일의 시작점에서 미끄러짐 없이 굴린다. 바퀴가 정확히 반 바퀴 돌 때마다 그 자리의 레일에 표시한다. 시작점에는 표시하지 않고, 레일 끝에 정확히 도착하면 끝에도 표시할 수 있다. 표시는 모두 몇 개인지와 마지막 표시에서 레일 끝까지의 길이를 구하시오. ${pi}`,
    editions: [
      [8, 68],
      [12, 145],
      [14, 175.84],
      [18, 272],
    ],
    explain([d, length]) {
      const full = circ(d),
        step = full / 2;
      const n = Math.floor(Math.round(length * 100) / Math.round(step * 100)),
        end = round(step * n),
        next = round(end + step);
      const left = round(length - end);
      return response(
        budgetAnswer(n, left),
        mark(
          `한 바퀴 가는 길이는 원주 ${cm(`${d}\\times3.14=${full}`)}이다. 표시 사이의 간격은 이 길이의 절반인 ${cm(`${full}\\div2=${step}`)}이다.`,
          "지름과 원주율을 곱해 한 바퀴 길이를 구했다.",
          "지름의 절반에 원주율을 곱해도 된다.",
          "지름의 절반을 그대로 표시 간격으로 썼다.",
        ),
        mark(
          `${m(n)}번째 표시는 ${cm(`${step}\\times${n}=${end}`)} 지점에 놓이고 그 다음은 ${cm(next)} 지점이어서 레일 밖이다. 따라서 표시는 ${m(n)}개이다.`,
          "표시 수나 마지막 표시 위치를 바르게 구했다.",
          "레일 길이를 반 바퀴 거리로 나눈 몫에서 온전한 개수만 세어도 된다.",
          "레일 밖의 표시까지 셌다.",
        ),
        mark(
          `마지막 표시에서 끝까지는 레일 길이에서 그 표시까지 온 길이를 빼서 ${cm(`${length}-${end}=${left}`)}이다.`,
          "레일 길이에서 마지막 표시의 위치를 뺐다.",
          "나눗셈에서 온전한 간격을 뺀 나머지로 설명해도 된다.",
          "다음 표시에서 레일 끝까지를 계산했다.",
        ),
      );
    },
    check([d, length]) {
      const stride = 157 * d,
        hundredths = Math.round(length * 100),
        n = Math.floor(hundredths / stride);
      const left = (hundredths - n * stride) / 100;
      return proof(
        budgetAnswer(n, left),
        cmResult(stride / 100),
        [m(n), cm(((n + 1) * stride) / 100), "레일 밖"],
        cmResult(left),
      );
    },
  }),
  family({
    key: "shared-mark-after-gate",
    lesson: 2,
    difficulty: "심화중",
    title: "기준점을 지난 뒤 두 바퀴의 표시가 처음 겹치는 곳",
    insight:
      "같은 원주율을 공통 단위로 보고 지름의 공배수로 겹치는 모든 위치를 좁힌다.",
    prerequisites: ["e6-2-5-1-c5", "e5-1-2-5-c3"],
    prompt: `가 바퀴의 반지름은 ${cm("@")}이고 나 바퀴의 원주는 ${cm("@")}이다. 두 바퀴를 같은 출발점에서 차례로 미끄러짐 없이 굴리고, 각각 온전히 한 바퀴를 돌 때마다 레일에 표시한다. 출발점에서 ${cm("@")} 떨어진 기준점을 지난 뒤, 두 바퀴의 표시가 처음 함께 나타나는 위치와 그때 각각 돌아간 바퀴 수를 구하시오. ${pi}`,
    editions: [
      [4, 37.68, 90],
      [5, 47.1, 200],
      [6, 56.52, 140],
      [7, 62.8, 500],
    ],
    explain([r, c, gate]) {
      const a = 2 * r,
        b = diameter(c);
      const lcm = range(a, a * b).find((n) => n % a === 0 && n % b === 0)!;
      const step = circ(lcm),
        n = Math.floor(gate / step) + 1;
      const length = round(n * step),
        x = (n * lcm) / a,
        y = (n * lcm) / b;
      return response(
        meetingAnswer(length, x, y),
        mark(
          `가의 지름은 ${cm(`${r}\\times2=${a}`)}이고, 나는 원주를 원주율로 나누어 ${cm(`${c}\\div3.14=${b}`)}이다.`,
          "두 지름 중 하나를 구했다.",
          "두 바퀴의 원주를 모두 구한 뒤 공통 배수를 조사해도 된다.",
          "가의 반지름을 나의 원주와 직접 비교했다.",
        ),
        mark(
          `각 바퀴의 원주는 지름에 같은 수 ${m(3.14)}를 곱한 값이다. 따라서 공통 표시는 ${m(a)}와 ${m(b)}의 공배수에 ${m(3.14)}를 곱한 곳에 있다. 최소공배수는 ${m(lcm)}이므로 공통 표시 간격은 ${cm(`${lcm}\\times3.14=${step}`)}이다.`,
          "두 지름의 최소공배수를 구했다.",
          "지름의 배수를 각각 나열하여 같은 수가 처음 나오는 곳을 찾아도 된다.",
          "최대공약수만큼 갈 때마다 겹친다고 했다.",
        ),
        mark(
          `그 간격의 배수 중 ${cm(gate)}보다 처음으로 큰 길이는 ${cm(`${step}\\times${n}=${length}`)}이다. 이곳까지의 지름 몫은 ${m(n * lcm)}이므로 가는 ${m(`${n * lcm}\\div${a}=${x}`)}바퀴, 나는 ${m(`${n * lcm}\\div${b}=${y}`)}바퀴 돌았다.`,
          "기준점을 지난 다음의 공통 표시 위치를 구했다.",
          "해당 길이를 각 바퀴의 원주로 나누어도 된다.",
          "기준점보다 앞에 놓인 공통 표시를 골랐다.",
        ),
      );
    },
    check([r, c, gate]) {
      const a = 2 * r,
        b = Math.round((c * 100) / 314);
      const step = range(1, b)
        .map((n) => n * a * 314)
        .find((p) => p % (b * 314) === 0)!;
      const first = step * (Math.floor((gate * 100) / step) + 1);
      return proof(
        meetingAnswer(first / 100, first / (a * 314), first / (b * 314)),
        [cmResult(a), cmResult(b)],
        [step / 314, cmResult(step / 100)],
        [cmResult(first / 100), "바퀴"],
      );
    },
  }),
  family({
    key: "wheel-swap-log",
    lesson: 2,
    difficulty: "심화중",
    title: "바퀴 교체를 놓친 거리 기록 복원",
    insight:
      "잘못 잰 거리와 실제 거리의 차는 바퀴를 바꾼 뒤의 회전에서만 쌓인다.",
    prerequisites: ["e6-2-5-1-c1", "e6-1-4-1-c1"],
    prompt: `거리 측정 수레에 처음에는 지름이 ${cm("@")}인 바퀴, 중간부터는 지름이 ${cm("@")}인 바퀴를 달았다. 두 바퀴는 모두 미끄러지지 않았고 바퀴 교체 전후에는 온전한 바퀴 수만큼 달렸다. 기록기는 바퀴를 바꾼 뒤에도 처음 바퀴의 한 바퀴 길이로 계산하여 전체 거리를 ${cm("@")}로 나타냈다. 실제 전체 거리는 ${cm("@")}였다. 바꾼 바퀴가 돌았던 바퀴 수와 처음 바퀴로 간 거리를 구하시오. ${pi}`,
    editions: [
      [10, 12, 471, 521.24],
      [14, 10, 791.28, 703.36],
      [16, 19, 1004.8, 1108.42],
      [20, 15, 1381.6, 1193.2],
    ],
    explain([a, b, recorded, actual]) {
      const u = circ(a),
        v = circ(b),
        delta = round(Math.abs(u - v));
      const gap = round(Math.abs(actual - recorded)),
        n = round(gap / delta);
      const length = round(v * n),
        rest = round(actual - length);
      return response(
        swapAnswer(n, rest),
        mark(
          `두 바퀴의 한 바퀴 길이는 각각 ${cm(u)}와 ${cm(v)}이다. 큰 값에서 작은 값을 빼면 바퀴를 바꾼 뒤 한 바퀴마다 ${cm(delta)}만큼 기록이 실제와 어긋난다.`,
          "두 바퀴의 원주를 구했다.",
          "지름의 차에 원주율을 곱해 한 바퀴의 차를 구해도 된다.",
          "굵기가 달라져도 바퀴마다 같은 길이를 간다고 보았다.",
        ),
        mark(
          `교체 전에는 기록과 실제가 같았으므로 전체 거리의 차 ${cm(gap)}는 모두 교체 뒤에 생겼다. 따라서 바꾼 바퀴는 ${m(`${gap}\\div${delta}=${n}`)}바퀴 돌았다.`,
          "실제 거리와 기록 거리의 차를 구했다.",
          "바뀐 원주와 처음 원주의 차를 바퀴 수만큼 더해 확인해도 된다.",
          "거리 차를 바꾼 바퀴의 원주로 나누었다.",
        ),
        mark(
          `바꾼 바퀴로 실제 달린 거리는 ${cm(`${v}\\times${n}=${length}`)}이다. 실제 전체에서 이 거리를 빼면 처음 바퀴로 간 거리는 ${cm(`${actual}-${length}=${rest}`)}이다.`,
          "바꾼 바퀴로 실제 달린 거리를 구했다.",
          "전체 바퀴 수에서 교체 이후 바퀴 수를 빼고 처음 바퀴의 원주를 곱해도 된다.",
          "실제 전체 거리에서 기록기가 잘못 계산한 교체 뒤 거리를 뺐다.",
        ),
      );
    },
    check([a, b, recorded, actual]) {
      const count = Math.round((recorded * 100) / (314 * a));
      const n = only(
        range(1, count - 1).filter(
          (n) => 314 * (a * (count - n) + b * n) === Math.round(actual * 100),
        ),
      );
      const rest = circ(a * (count - n));
      return proof(
        swapAnswer(n, rest),
        [cm(circ(a)), cm(circ(b))],
        [cm(round(Math.abs(actual - recorded))), `=${n}$`],
        cmResult(rest),
      );
    },
  }),
  family({
    key: "matched-orders",
    lesson: 2,
    difficulty: "심화상",
    title: "두 주문에서 철사 고리의 지름 복원",
    insight:
      "두 주문의 한 종류 개수를 같게 만들어 원주 합의 차에서 다른 종류의 길이를 분리한다.",
    prerequisites: ["e6-2-5-1-c1", "e6-1-4-1-c1"],
    prompt: `가 고리와 나 고리는 각 종류 안에서는 모두 같은 크기이고, 두 종류의 크기는 서로 다르다. 첫 주문은 가 ${m(2)}개와 나 ${m(3)}개로 철사 ${cm("@")}를 썼고, 다음 주문은 가 ${m(4)}개와 나 ${m(2)}개로 철사 ${cm("@")}를 썼다. 철사는 고리의 한 바퀴 길이만큼만 사용했다. 두 종류의 지름을 각각 구하시오. ${pi}`,
    editions: [
      [188.4, 200.96],
      [235.5, 257.48],
      [216.66, 295.16],
      [282.6, 314],
    ],
    explain([x, y]) {
      const twice = round(2 * x),
        gap = round(twice - y);
      const v = round(gap / 4),
        useB = round(3 * v),
        u = round((x - useB) / 2);
      return response(
        orderAnswer(diameter(u), diameter(v)),
        mark(
          `첫 주문을 두 번 하면 가 ${m(4)}개와 나 ${m(6)}개이고 필요한 길이는 ${cm(`${x}\\times2=${twice}`)}이다. 이 주문과 둘째 주문은 가 고리 수가 같다.`,
          "첫 주문을 두 배 하여 가 고리 수를 맞췄다.",
          "둘째 주문을 반으로 나누어 가 개수를 맞춰도 된다.",
          "철사 길이만 두 배 하고 고리 수는 그대로 두었다.",
        ),
        mark(
          `두 길이를 빼면 나 고리 ${m(`6-2=4`)}개에 필요한 철사만 남는다. 그 길이는 ${cm(gap)}이고, 나 한 개의 원주는 ${cm(`${gap}\\div4=${v}`)}이다.`,
          "철사 차이가 나 고리 몇 개분인지 구했다.",
          "첫 주문과 둘째 주문의 절반을 비교해 나 두 개의 원주를 얻어도 된다.",
          "두 주문에 든 나 고리의 수를 더했다.",
        ),
        mark(
          `첫 주문에서 나 ${m(3)}개의 원주 ${cm(useB)}를 빼고 나머지를 두 개로 나누면 가 한 개의 원주는 ${cm(`(${x}-${useB})\\div2=${u}`)}이다. 두 원주를 각각 원주율로 나누면 가의 지름은 ${cm(diameter(u))}, 나의 지름은 ${cm(diameter(v))}이다.`,
          "가의 원주를 구했거나 나의 지름을 구했다.",
          "둘째 주문에 나의 원주를 넣어 가의 원주를 구해도 된다.",
          "고리의 원주를 곧 지름으로 적었다.",
        ),
      );
    },
    check([x, y]) {
      const p = diameter(x),
        q = diameter(y);
      const b = (2 * p - q) / 4,
        a = (q - 2 * b) / 4;
      return proof(
        orderAnswer(a, b),
        [cmResult(round(2 * x)), "가 고리 수가 같다"],
        [cm(circ(4 * b)), cmResult(circ(b))],
        [cm(a), cm(b), cmResult(circ(a))],
      );
    },
  }),
  family({
    key: "factor-bundles",
    lesson: 2,
    difficulty: "심화상",
    title: "두 고리 한 묶음의 개수와 큰 지름 복원",
    insight:
      "철사 길이를 지름 합으로 환산하고, 약수의 짝 중 지름 범위를 만족하는 짝을 찾는다.",
    prerequisites: ["e6-2-5-1-c5", "e5-1-2-2-c2"],
    prompt: `원 모양 고리를 만들면서 지름 ${cm("@")}인 작은 고리 하나와 큰 고리 하나로 한 묶음을 만든다. 큰 고리의 지름은 센티미터 단위로 자연수이고 ${cm("@")} 이상 ${cm("@")} 이하이다. 같은 묶음만 여러 개 만들고 이음새 손실이나 남은 철사 없이 철사 ${cm("@")}를 모두 썼다. 큰 고리의 지름과 만든 묶음 수를 구하고, 다른 답이 없는 까닭을 설명하시오. ${pi}`,
    editions: [
      [6, 8, 14, 226.08],
      [7, 8, 17, 314],
      [8, 11, 18, 395.64],
      [9, 13, 21, 549.5],
    ],
    explain([s, lo, hi, length]) {
      const total = diameter(length),
        min = s + lo,
        max = s + hi;
      const first = Math.ceil(total / max),
        last = Math.floor(total / min);
      const counts = range(first, last);
      const n = only(counts.filter((count) => total % count === 0));
      const pair = total / n,
        d = pair - s;
      return response(
        pairAnswer(n, d),
        mark(
          `고리마다 원주는 지름에 같은 원주율을 곱한 길이이다. 따라서 철사 전체에 해당하는 지름의 합은 ${cm(`${length}\\div3.14=${total}`)}이다. 한 묶음의 지름 합은 ${cm(min)} 이상 ${cm(max)} 이하이다.`,
          "전체 지름 합이나 한 묶음의 범위를 구했다.",
          "전체를 큰 원 하나로 본 지름에서 시작해도 된다.",
          "철사 전체가 큰 고리 하나의 원주라고 보았다.",
        ),
        mark(
          `묶음이 ${m(first - 1)}개 이하이면 한 묶음이 가장 커도 지름 합이 ${cm(total)}에 못 미치고, ${m(last + 1)}개 이상이면 가장 작아도 넘는다. 가능한 묶음 수는 ${m(first)} 이상 ${m(last)} 이하이고, 지름 합 ${m(total)}을 나누어떨어지게 하는 수는 ${m(n)}뿐이다.`,
          "묶음 수의 한쪽 한계나 나누어떨어져야 함을 설명했다.",
          "전체 지름 합의 약수를 찾아 한 묶음에 맞는 약수를 골라도 된다.",
          "센티미터 단위로 자연수가 아닌 지름을 허용했다.",
        ),
        mark(
          `한 묶음의 지름 합은 ${cm(`${total}\\div${n}=${pair}`)}이다. 작은 고리의 지름을 빼면 큰 고리의 지름은 ${cm(`${pair}-${s}=${d}`)}이고 주어진 범위 안에 든다.`,
          "한 묶음의 지름 합을 구했다.",
          "한 묶음의 철사 길이를 먼저 구해도 된다.",
          "한 묶음의 지름 합을 큰 고리의 지름으로 썼다.",
        ),
      );
    },
    check([s, lo, hi, length]) {
      const total = diameter(length);
      const d = only(range(lo, hi).filter((d) => total % (s + d) === 0));
      const n = total / (s + d);
      return proof(
        pairAnswer(n, d),
        [cmResult(total), cm(s + lo), cm(s + hi)],
        [m(n), "나누어떨어지게"],
        [cmResult(s + d), cmResult(d)],
      );
    },
  }),
];
