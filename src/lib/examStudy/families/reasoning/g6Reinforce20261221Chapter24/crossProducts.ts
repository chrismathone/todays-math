import { divisors } from "@/lib/elementary/math";
import {
  credit,
  div,
  family,
  list,
  m,
  mul,
  pair,
  proof,
  proportion,
  range,
  requireCondition,
  simplest,
  solution,
  tex,
} from "./shared";

export const crossProducts = [
  family({
    key: "whole-counterpart",
    lesson: 4,
    difficulty: "심화하",
    title: "나머지 없이 짝을 이룰 수 있는 주문 고르기",
    insight:
      "양 끝과 가운데의 곱이 같으려면 빈자리를 자연수로 채울 수 있어야 하므로 나눗셈의 나머지가 선택을 결정한다.",
    prerequisites: ["e6-2-4-3-c1"],
    prompt:
      "가 부품과 나 부품의 수를 $@:@$로 맞춰 주문합니다. 가 부품을 $@$개 주문하는 안과 $@$개 주문하는 안 중 하나를 골라야 합니다. 나 부품을 낱개로만 주문할 수 있을 때 어느 안이 가능한지 판단하고 나 부품의 수를 구하시오. 풀이에 각 안의 비례식에서 양 끝과 가운데의 곱을 이용하시오.",
    editions: [
      [3, 8, 12, 14],
      [4, 9, 18, 20],
      [5, 7, 25, 26],
      [6, 11, 33, 42],
    ],
    explain([a, b, x, y]) {
      const p = b * x,
        q = b * y,
        good = p % a === 0 ? x : y,
        bad = p % a === 0 ? y : x,
        n = (b * good) / a;
      return solution(
        `가 부품 ${m(good)}개인 안, 나 부품 ${m(n)}개`,
        credit(
          `가 부품을 ${m(x)}개로 하면 양 끝의 곱은 ${m(tex`${a}\times\square`)}이고 가운데의 곱은 ${mul(b, x, p)}이다. 가 부품을 ${m(y)}개로 하면 양 끝의 곱은 같은 형태이고 가운데의 곱은 ${mul(b, y, q)}이다.`,
          "한 안에서 양 끝과 가운데의 곱을 바르게 세웠다.",
          "두 안의 비례식을 각각 쓴 뒤 양 끝과 가운데의 수를 짝지어도 된다.",
          "같은 비 안에 있는 두 수를 서로 곱함",
        ),
        credit(
          `각 가운데 곱을 ${m(a)}로 나눈다. 가 부품 ${m(bad)}개인 안에서는 ${m(b * bad)}을 ${m(a)}로 나누면 나머지가 ${m((b * bad) % a)}이므로 나 부품 수가 자연수가 될 수 없다.`,
          "맞지 않는 안에서 나머지가 생김을 확인했다.",
          "해당 가운데 곱이 양 끝에 있는 한 수의 배수가 아님을 밝혀도 된다.",
          "나머지를 버리고 그 몫을 주문함",
        ),
        credit(
          `가 부품이 ${m(good)}개이면 ${div(b * good, a, n)}이므로 나 부품은 ${m(n)}개이다. 두 곱이 모두 ${m(b * good)}로 같아 이 안은 가능하다.`,
          "가능한 안에서 나 부품 수를 바르게 구했다.",
          "구한 나 부품 수를 넣어 두 곱이 같아짐을 확인해도 된다.",
          "가운데 곱을 그대로 나 부품 수로 답함",
        ),
      );
    },
    check([a, b, x, y]) {
      const choices = [x, y].map((k) => ({
        k,
        n: range(1, b * k).find((n) => a * n === b * k),
      }));
      const valid = choices.filter((e) => e.n !== undefined);
      requireCondition(valid.length === 1);
      const { k, n } = valid[0],
        bad = choices.find((e) => e.n === undefined)!.k;
      return proof(
        `가 부품 ${m(k)}개인 안, 나 부품 ${m(n!)}개`,
        [mul(b, x, b * x), mul(b, y, b * y)],
        [bad, b * bad, (b * bad) % a],
        [div(b * k, a, n!), b * k],
      );
    },
  }),
  family({
    key: "repeated-middle-card",
    lesson: 4,
    difficulty: "심화하",
    title: "가운데 두 자리에 놓일 같은 숫자 카드",
    insight:
      "가운데 두 자리가 같은 수이므로 두 양 끝의 곱과 두 후보를 각각 두 번 곱한 값을 비교한다.",
    prerequisites: ["e6-2-4-3-c1"],
    prompt:
      "비례식 $@:\\square=\\square:@$에서 두 빈칸에는 같은 자연수가 들어갑니다. 후보 $@$와 $@$ 중 어느 수를 넣어야 하는지 두 곱을 비교하는 풀이 과정과 답을 쓰시오.",
    editions: [
      [4, 9, 6, 7],
      [4, 16, 6, 8],
      [9, 16, 12, 13],
      [9, 25, 14, 15],
    ],
    explain([a, b, x, y]) {
      const product = a * b,
        u = x * x,
        v = y * y,
        n = u === product ? x : y;
      return solution(
        `${m(n)}, ${proportion(a, n, n, b)}`,
        credit(
          `이 비례식에서 양 끝의 수는 ${m(a)}와 ${m(b)}이므로 그 곱은 ${mul(a, b, product)}이다. 가운데 두 자리는 같은 수이다.`,
          "양 끝 두 수를 바르게 골랐다.",
          "비례식에서 첫째와 넷째 자리를 표시한 뒤 곱해도 된다.",
          "양 끝 수 중 하나를 가운데의 빈칸과 곱함",
        ),
        credit(
          `가운데 두 자리에 ${m(x)}를 넣으면 가운데의 곱은 ${mul(x, x, u)}이다. ${m(y)}를 넣으면 ${mul(y, y, v)}이다.`,
          "한 후보를 두 빈칸에 넣었을 때의 곱을 바르게 구했다.",
          "후보마다 가운데 두 수를 채운 뒤 두 곱을 나란히 적어 비교해도 된다.",
          "후보 두 수를 하나씩 넣어 서로 곱함",
        ),
        credit(
          `양 끝의 곱 ${m(product)}과 같은 가운데의 곱을 만드는 수는 ${m(n)}뿐이다. 따라서 ${proportion(a, n, n, b)}가 성립한다.`,
          "맞는 후보를 골랐다.",
          "맞는 후보 하나를 넣어 등호를 확인하고 다른 후보의 곱은 다르다고 설명해도 된다.",
          "후보가 두 수 사이에 있다는 사실만으로 답을 정함",
        ),
      );
    },
    check([a, b, x, y]) {
      const hit = [x, y].filter((n) => simplest(a, n) === simplest(n, b));
      requireCondition(hit.length === 1);
      const n = hit[0],
        same = proportion(a, n, n, b);
      return proof(
        `${m(n)}, ${same}`,
        mul(a, b, a * b),
        [mul(x, x, x * x), mul(y, y, y * y)],
        [a * b, n, same],
      );
    },
  }),
  family({
    key: "joint-correction-plans",
    lesson: 4,
    difficulty: "심화중",
    title: "두 수가 함께 바뀌는 조정안 검토하기",
    insight:
      "조정안마다 두 항이 모두 달라지므로 원래 기록에서 각 안의 새 수를 따로 계산하고 양 끝과 가운데의 곱을 대조한다.",
    prerequisites: ["e6-2-4-3-c1", "e6-1-4-2-c3"],
    prompt:
      "회로 꾸미기용 가 연결쇠와 나 연결쇠의 목표 개수의 비는 $@:@$입니다. 현재 가 연결쇠 $@$개와 나 연결쇠 $@$개가 있습니다. 첫 안은 가에 $@$개, 나에 $@$개를 더하고, 둘째 안은 가에 $@$개, 나에 $@$개를 더합니다. 한 안만 골라 전체 비를 목표에 맞출 때 어느 안을 골라야 하는지 두 안의 양 끝과 가운데의 곱을 비교하여 설명하시오.",
    editions: [
      [3, 5, 8, 12, 1, 3, 2, 4],
      [4, 7, 10, 18, 1, 2, 2, 3],
      [5, 8, 12, 20, 3, 4, 2, 3],
      [5, 9, 14, 24, 2, 4, 1, 3],
    ],
    explain([a, b, x, y, p, q, r, s]) {
      const u = x + p,
        v = y + q,
        w = x + r,
        z = y + s,
        first = a * v === b * u,
        which = first ? "첫 안" : "둘째 안";
      const same = first ? proportion(a, b, u, v) : proportion(a, b, w, z);
      return solution(
        `${which}, ${same}`,
        credit(
          `두 안은 각각 현재 개수에서 출발한다. 첫 안에서는 가와 나가 각각 ${m(u)}개와 ${m(v)}개가 되고, 둘째 안에서는 각각 ${m(w)}개와 ${m(z)}개가 된다.`,
          "한 안에서 조정 후 두 수를 바르게 구했다.",
          "두 안을 별도의 줄에 적고 각 줄에서 현재 개수에 더해도 된다.",
          "첫 안을 적용한 수에 둘째 안의 양을 또 더함",
        ),
        credit(
          `목표 비를 식의 왼쪽에 두면 첫 안에서 양 끝의 곱은 ${mul(a, v, a * v)}, 가운데의 곱은 ${mul(b, u, b * u)}이다. 둘째 안에서는 각각 ${mul(a, z, a * z)}과 ${mul(b, w, b * w)}이다.`,
          "한 안의 두 곱을 바르게 계산했다.",
          "비의 순서를 유지한 채 양 끝과 가운데를 표시하여 곱해도 된다.",
          "추가량 두 수만 목표 비에 연결해 곱함",
        ),
        credit(
          `두 곱이 같아지는 안은 ${which}뿐이므로 ${same}가 성립한다.`,
          "두 곱의 같은지를 기준으로 바른 안을 골랐다.",
          "두 곱이 다른 안에서는 양쪽 비율이 다르다는 점을 설명해도 된다.",
          "양 끝의 곱이 더 큰 안이 목표에 맞다고 함",
        ),
      );
    },
    check([a, b, x, y, p, q, r, s]) {
      const u = x + p,
        v = y + q,
        w = x + r,
        z = y + s,
        first = simplest(a, b) === simplest(u, v),
        second = simplest(a, b) === simplest(w, z);
      requireCondition(first !== second && simplest(x, y) !== simplest(a, b));
      const which = first ? "첫 안" : "둘째 안",
        same = first ? proportion(a, b, u, v) : proportion(a, b, w, z);
      return proof(
        `${which}, ${same}`,
        [u, v, w, z],
        [
          mul(a, v, a * v),
          mul(b, u, b * u),
          mul(a, z, a * z),
          mul(b, w, b * w),
        ],
        [which, same],
      );
    },
  }),
  family({
    key: "fractional-calibration",
    lesson: 4,
    difficulty: "심화중",
    title: "분수 기록을 옮겨 담을 양으로 환산하는 검정",
    insight:
      "기준 배합의 분수 단위를 작업 단위로 환산한 뒤 비례식의 곱으로 목표 무게를 구하고 현재 무게와의 차를 판단한다.",
    prerequisites: ["e6-2-4-2-c3", "e6-2-4-3-c1"],
    prompt:
      "기준 배합에서 가 가루는 $\\frac{@}{@}$ kg, 나 가루는 $\\frac{@}{@}$ kg입니다. 새 배합의 가 가루는 $@$ g으로 고정하고 나 가루 $@$ g만 조절합니다. $1$ kg은 $1000$ g입니다. 두 배합의 가와 나의 무게 비가 같아지려면 나 가루를 몇 g 더하거나 덜어야 하는지 양 끝과 가운데의 곱을 이용하여 설명하시오.",
    editions: [
      [2, 5, 3, 5, 240, 325],
      [3, 4, 1, 2, 450, 350],
      [3, 8, 5, 8, 180, 280],
      [5, 8, 3, 4, 350, 448],
    ],
    explain([a, b, c, d, x, y]) {
      const p = (1000 * a) / b,
        q = (1000 * c) / d,
        want = (q * x) / p,
        change = Math.abs(want - y);
      const verb = want > y ? "더한다" : "덜어 낸다";
      return solution(
        `나 가루를 ${m(change)} g ${verb}.`,
        credit(
          `기준 배합의 가 가루는 ${m(p)} g, 나 가루는 ${m(q)} g이다. 모두 그램 단위로 적으면 비례식은 ${m(tex`${p}:${q}=${x}:\square`)}이다.`,
          "기준 가루 중 한 가지의 무게를 그램으로 바꾸었다.",
          "두 기준 무게를 같은 작은 단위로 고친 뒤 간단한 자연수의 비로 줄여도 된다.",
          "킬로그램과 그램을 서로 다른 단위인 채로 비의 두 항에 적음",
        ),
        credit(
          `양 끝의 곱은 ${m(tex`${p}\times\square`)}이고 가운데의 곱은 ${mul(q, x, q * x)}이다. 두 곱이 같아야 하므로 ${div(q * x, p, want)}로 나 가루의 목표 무게는 ${m(want)} g이다.`,
          "두 곱의 자리와 짝을 바르게 정했다.",
          "기준 배합의 비를 먼저 줄인 후 양 끝과 가운데의 곱으로 목표 무게를 구해도 된다.",
          "가운데의 곱을 그대로 목표 무게로 삼음",
        ),
        credit(
          `나 가루의 현재 무게는 ${m(y)} g이다. 두 무게의 차가 ${m(change)} g이고 목표가 현재보다 ${want > y ? "무거우므로" : "가벼우므로"} 나 가루를 ${m(change)} g ${verb}.`,
          "더하거나 덜어야 할 방향은 바르게 정했다.",
          "조절한 뒤 무게를 목표 무게에 맞추고 비례식을 확인해도 된다.",
          "현재에서 바꿀 양 대신 목표 무게를 그대로 답함",
        ),
      );
    },
    check([a, b, c, d, x, y]) {
      const p = (1000 * a) / b,
        q = (1000 * c) / d;
      const want = range(1, 3000).find((w) => a * d * w === b * c * x)!;
      requireCondition(
        Number.isInteger(p) &&
          Number.isInteger(q) &&
          want !== undefined &&
          want !== y,
      );
      const change = Math.abs(want - y),
        verb = want > y ? "더한다" : "덜어 낸다";
      return proof(
        `나 가루를 ${m(change)} g ${verb}.`,
        [p, q, m(tex`${p}:${q}=${x}:\square`)],
        [mul(q, x, q * x), div(q * x, p, want)],
        [y, change, verb],
      );
    },
  }),
  family({
    key: "product-gap-per-round",
    lesson: 4,
    difficulty: "심화상",
    title: "곱의 차가 사라지는 조립 횟수",
    insight:
      "매 회차에 양쪽 수를 함께 바꾸어 두 곱이 서로 다른 만큼씩 늘어난다. 처음 차와 한 회의 차 변화를 비교해야 답을 한 번에 정할 수 있다.",
    prerequisites: ["e6-2-4-3-c1", "e6-1-4-1-c2"],
    prompt:
      "목표로 하는 가 단추와 나 단추 개수의 비는 $@:@$이고 처음 두 단추 수는 각각 $@$개와 $@$개입니다. 작업을 한 번 할 때마다 가 단추를 $@$개, 나 단추를 $@$개씩 함께 더합니다. 처음으로 목표 비가 되는 작업 횟수와 그때의 두 단추 수를 구하시오. 비례식의 두 곱의 차가 작업할 때마다 어떻게 바뀌는지 풀이에 쓰시오.",
    editions: [
      [3, 5, 8, 11, 1, 2],
      [4, 7, 9, 22, 3, 4],
      [5, 8, 14, 17, 2, 5],
      [5, 9, 10, 24, 2, 3],
    ],
    explain([a, b, x, y, p, q]) {
      const outer = a * y,
        inner = b * x,
        d = Math.abs(outer - inner),
        u = a * q,
        v = b * p,
        step = Math.abs(u - v),
        k = d / step;
      const same = proportion(a, b, x + p * k, y + q * k);
      return solution(
        `${m(k)}번, 가 ${m(x + p * k)}개, 나 ${m(y + q * k)}개`,
        credit(
          `목표 비를 왼쪽에 놓으면 처음 양 끝의 곱은 ${mul(a, y, outer)}, 가운데의 곱은 ${mul(b, x, inner)}이다. 따라서 처음에는 ${outer > inner ? "양 끝" : "가운데"}의 곱이 ${m(d)}만큼 더 크다.`,
          "처음의 양 끝과 가운데 두 곱을 구했다.",
          "두 곱에서 공통 부분을 덜어 내 처음 차를 구해도 된다.",
          "가와 나 단추 개수의 차를 곱의 차로 사용함",
        ),
        credit(
          `한 번 작업할 때마다 양 끝의 곱은 ${mul(a, q, u)}, 가운데의 곱은 ${mul(b, p, v)}만큼 늘어난다. 처음에 작았던 곱이 매번 ${m(step)}만큼 더 많이 늘어나므로 차가 그만큼 줄어든다.`,
          "한 번 작업했을 때 두 곱 중 하나의 증가량을 구했다.",
          "처음과 한 번 작업한 뒤의 두 곱을 각각 대조해 변화량이 일정함을 설명해도 된다.",
          "단추가 늘어난 개수의 차를 곱의 변화량으로 사용함",
        ),
        credit(
          `차가 ${m(d)}에서 한 번에 ${m(step)}만큼 줄므로 ${div(d, step, k)}번에서 처음 두 곱이 같아진다. 그때 가 단추는 ${m(x + p * k)}개, 나 단추는 ${m(y + q * k)}개이며 ${same}이다.`,
          "처음 곱의 차를 한 번의 차 변화로 나누었다.",
          "횟수별 두 곱을 비교하여 처음 같아지는 곳과 그 전에 같지 않은 이유를 밝혀도 된다.",
          "작업 횟수에 해당하는 추가 개수만 답함",
        ),
      );
    },
    check([a, b, x, y, p, q]) {
      const hits = range(1, Math.abs(a * y - b * x)).filter(
        (k) => simplest(x + p * k, y + q * k) === simplest(a, b),
      );
      requireCondition(hits.length === 1 && hits[0] > 1);
      const k = hits[0],
        u = x + p * k,
        v = y + q * k;
      const gap = Math.abs(a * y - b * x),
        step = Math.abs(gap - Math.abs(a * (y + q) - b * (x + p)));
      return proof(
        `${m(k)}번, 가 ${m(u)}개, 나 ${m(v)}개`,
        [mul(a, y, a * y), mul(b, x, b * x), gap],
        [mul(a, q, a * q), mul(b, p, b * p), step],
        [div(gap, step, k), u, v, proportion(a, b, u, v)],
      );
    },
  }),
  family({
    key: "screen-factor-pairs",
    lesson: 4,
    difficulty: "심화상",
    title: "곱을 고정하고 합과 묶음 조건으로 카드 고르기",
    insight:
      "두 빈칸의 곱으로 자연수 약수 짝을 빠짐없이 만든 뒤 순서, 합의 범위, 봉지 단위를 동시에 적용해야 한다.",
    prerequisites: ["e6-2-4-3-c1", "e5-1-2-2-c1"],
    prompt:
      "작업표에 가 낱개 수와 나 낱개 수를 차례로 $\\square$, $\\triangle$로 표시했습니다. $@:\\square=\\triangle:@$가 비례식이고 나의 낱개 수가 가보다 많습니다. 두 수의 합은 $@$ 이상 $@$ 이하이며 가 쪽 낱개는 $@$개들이 봉지에 남김없이 담깁니다. 두 낱개 수를 구하는 풀이 과정과 답을 쓰시오.",
    editions: [
      [8, 9, 16, 22, 3],
      [8, 12, 20, 29, 3],
      [10, 12, 22, 29, 4],
      [12, 12, 25, 27, 3],
    ],
    explain([a, b, lo, hi, bag]) {
      const product = a * b;
      const pairs = divisors(product)
        .map((n) => [n, product / n])
        .filter(([x, y]) => x < y);
      const within = pairs.filter(([x, y]) => lo <= x + y && x + y <= hi);
      const [x, y] = within.find(([x]) => x % bag === 0)!;
      return solution(
        `가 ${m(x)}개, 나 ${m(y)}개`,
        credit(
          `양 끝의 곱 ${mul(a, b, product)}와 가운데 두 수의 곱이 같아야 한다. 나가 가보다 많으므로, 가와 나의 순서로 가능한 약수 짝은 ${pairs.map(([x, y]) => pair(x, y)).join(", ")}이다.`,
          "가운데 두 수의 곱을 구하여 약수 짝을 찾기 시작했다.",
          "곱이 같은 두 자연수를 가의 수가 더 작다는 조건에 맞추어 찾아도 된다.",
          "양 끝의 두 수를 더한 값을 가운데 두 수의 곱으로 놓음",
        ),
        credit(
          `짝마다 두 수를 더하면 같은 순서로 ${list(pairs.map(([x, y]) => x + y))}이다. 그중 합이 ${m(lo)} 이상 ${m(hi)} 이하인 짝은 ${within.map(([x, y]) => pair(x, y)).join(", ")}이다.`,
          "합의 범위를 만족하는 짝 하나를 골랐다.",
          "합이 범위 밖인 짝을 먼저 가로줄로 지워도 된다.",
          "범위와 같은 합을 제외함",
        ),
        credit(
          `남은 짝 중에서 가 쪽 수가 ${m(bag)}의 배수인 것은 ${pair(x, y)}뿐이다. 따라서 가는 ${m(x)}개, 나는 ${m(y)}개이며 ${proportion(a, x, y, b)}가 성립한다.`,
          "가가 봉지 크기의 배수여야 함을 설명했다.",
          "봉지 단위부터 적용한 다음 각 짝의 합을 대조해도 된다.",
          "나 쪽 수가 봉지 크기의 배수인 짝을 고름",
        ),
      );
    },
    check([a, b, lo, hi, bag]) {
      const pairs = range(1, a * b).flatMap((x) =>
        (a * b) % x === 0 && x < (a * b) / x ? [[x, (a * b) / x]] : [],
      );
      const within = pairs.filter(([x, y]) => lo <= x + y && x + y <= hi);
      const fits = within.filter(([x]) => x % bag === 0);
      requireCondition(
        fits.length === 1 &&
          within.length > 1 &&
          pairs.filter(([x]) => x % bag === 0).length > 1,
      );
      const [x, y] = fits[0];
      return proof(
        `가 ${m(x)}개, 나 ${m(y)}개`,
        [mul(a, b, a * b), ...pairs.map(([u, v]) => pair(u, v))],
        [
          ...pairs.map(([u, v]) => m(u + v)),
          ...within.map(([u, v]) => pair(u, v)),
        ],
        [bag, pair(x, y), proportion(a, x, y, b)],
      );
    },
  }),
];
