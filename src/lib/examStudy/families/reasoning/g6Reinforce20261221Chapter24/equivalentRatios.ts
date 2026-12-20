import { lcm, simplify } from "@/lib/elementary/math";
import {
  credit,
  div,
  f,
  family,
  m,
  mul,
  proof,
  range,
  ratio,
  requireCondition,
  solution,
} from "./shared";

const counts = (a: number, b: number) => `가 ${m(a)}개, 나 ${m(b)}개`;

export const equivalentRatios = [
  family({
    key: "retain-stock",
    lesson: 1,
    difficulty: "심화하",
    title: "같은 개수를 덜어 내는 두 표본 중 원래 비를 지키는 표본",
    insight:
      "두 표본의 전체 개수가 같아도 원래 수에 대한 종류별 제거 비율이 같을 때만 남은 부품의 비가 유지된다.",
    prerequisites: ["e6-1-4-3-c4"],
    prompt:
      "상자에 가 부품 $@$개와 나 부품 $@$개가 있습니다. 첫 표본은 가 부품 $@$개와 나 부품 $@$개를, 둘째 표본은 가 부품 $@$개와 나 부품 $@$개를 꺼내는 안입니다. 표본 하나만 꺼낸 뒤 상자에 남은 두 부품 수의 비를 원래와 같게 하려면 어떤 표본을 골라야 하는지, 각 부품이 몇 개 남는지 풀이 과정과 답을 쓰시오.",
    editions: [
      [24, 40, 6, 10, 7, 9],
      [35, 49, 11, 13, 10, 14],
      [36, 60, 9, 15, 11, 13],
      [48, 72, 23, 27, 20, 30],
    ],
    explain([a, b, x, y, u, v]) {
      const first = x * b === y * a;
      const which = first ? "첫 표본" : "둘째 표본";
      const left = a - (first ? x : u),
        right = b - (first ? y : v);
      return solution(
        `${which}, ${counts(left, right)}`,
        credit(
          `남는 두 부품 수가 원래 수의 같은 배라야 비를 지킬 수 있다. 따라서 각 종류에서 꺼낸 양도 그 종류의 원래 개수에서 같은 비율을 차지해야 한다.`,
          "두 부품이 남는 비율이 같아야 한다고 밝혔다.",
          "남은 비율과 꺼낸 비율의 합이 각각 전체가 됨을 이용해도 된다.",
          "꺼낸 두 종류의 개수가 반드시 같아야 한다고 봄",
        ),
        credit(
          `첫 표본에서 꺼내는 비율은 가가 ${f(x, a)}, 나가 ${f(y, b)}이다. 둘째 표본에서는 가가 ${f(u, a)}, 나가 ${f(v, b)}이다. 두 종류의 꺼내는 비율이 서로 같은 것은 ${which}뿐이다.`,
          "한 표본에서 꺼내는 비율 두 개를 바르게 구했다.",
          "두 표본을 각각 꺼낸 뒤 남은 두 수를 원래 두 수와 비교하여 같은 배인지 확인해도 된다.",
          "두 표본의 전체 개수가 같으므로 결과의 비도 같다고 판단함",
        ),
        credit(
          `${which}을 꺼내면 가 부품은 ${m(left)}개, 나 부품은 ${m(right)}개가 남는다. 두 종류에 대해 표본으로 꺼낸 수를 각각 뺀 결과이다.`,
          "옳은 표본에서 한 종류의 남은 수를 바르게 구했다.",
          "남은 두 부품의 비를 간단히 하여 처음 비와 같은지 확인해도 된다.",
          "표본으로 꺼낸 개수를 남은 수라고 답함",
        ),
      );
    },
    check([a, b, x, y, u, v]) {
      const options = [
        { which: "첫 표본", left: a - x, right: b - y },
        { which: "둘째 표본", left: a - u, right: b - v },
      ];
      requireCondition(
        x + y === u + v &&
          options.every(({ left, right }) => left > 0 && right > 0),
      );
      const valid = options.filter(
        ({ left, right }) =>
          simplify(left, right).join() === simplify(a, b).join(),
      );
      requireCondition(valid.length === 1);
      const { which, left, right } = valid[0];
      return proof(
        `${which}, ${counts(left, right)}`,
        "같은 비율",
        [f(x, a), f(y, b), f(u, a), f(v, b), which],
        [which, left, right],
      );
    },
  }),
  family({
    key: "difference-report",
    lesson: 1,
    difficulty: "심화하",
    title: "같은 비에서 늘어난 간격으로 두 수 복원하기",
    insight:
      "두 항이 함께 늘면 두 항의 차도 같은 배가 되므로 차가 몇 배인지 알아내어 두 수를 함께 복원한다.",
    prerequisites: ["e6-1-4-1-c3"],
    prompt:
      "작은 전시대의 가 구역에는 표지가 $@$개, 나 구역에는 $@$개 있습니다. 큰 전시대의 두 구역에 표지를 더 많이 두되 작은 전시대와 같은 비를 유지했습니다. 큰 전시대의 나 구역 표지가 가 구역보다 $@$개 많다면 큰 전시대의 두 구역에 표지가 각각 몇 개 있는지 풀이 과정과 답을 쓰시오.",
    editions: [
      [6, 10, 26],
      [9, 15, 42],
      [8, 14, 66],
      [12, 20, 72],
    ],
    explain([a, b, d]) {
      const gap = b - a,
        k = d / gap,
        x = a * k,
        y = b * k;
      return solution(
        counts(x, y),
        credit(
          `작은 전시대의 나 구역과 가 구역의 표지 수의 차는 ${m(`${b}-${a}=${gap}`)}개이다.`,
          "두 전시대에서 같은 순서로 나 구역과 가 구역의 차를 잡았다.",
          "나 구역의 표지를 가 구역 수만큼 짝지어 남는 수를 세어도 된다.",
          "두 구역의 표지 수를 더함",
        ),
        credit(
          `두 구역의 표지 수를 같은 배로 늘리면 차도 그 배만큼 늘어난다. 따라서 큰 전시대에서는 작은 전시대의 각 표지 수를 ${m(k)}배 해야 한다.`,
          "큰 전시대의 차를 작은 전시대의 차로 나누었다.",
          "작은 전시대의 간격을 몇 번 반복하면 큰 전시대의 간격이 되는지 세어도 된다.",
          "표지 수의 차만큼 두 구역에 각각 더함",
        ),
        credit(
          `따라서 큰 전시대에서 가 구역은 ${m(x)}개, 나 구역은 ${m(y)}개이다. 두 수의 차도 ${m(d)}개이다.`,
          "두 구역 중 한 곳의 새 표지 수를 바르게 구했다.",
          "한 구역을 구한 뒤 차를 이용해 다른 구역을 구하고 처음 비를 확인해도 된다.",
          "한 구역만 늘리고 다른 구역을 그대로 둠",
        ),
      );
    },
    check([a, b, d]) {
      const hit = range(1, a * d).filter((x) => a * (x + d) === b * x);
      requireCondition(hit.length === 1 && hit[0] > a);
      const x = hit[0];
      return proof(counts(x, x + d), m(`${b}-${a}=${b - a}`), x / a, [
        x,
        x + d,
        d,
      ]);
    },
  }),
  family({
    key: "paired-packs",
    lesson: 1,
    difficulty: "심화중",
    title: "두 색 포장을 낱개 없이 맞추는 최소 주문",
    insight:
      "같은 비를 주는 묶음을 반복하며 두 색별 포장 단위가 각각 요구하는 묶음 수를 구해 처음 겹치는 값을 찾는다.",
    prerequisites: ["e5-1-2-5-c1", "e5-1-2-5-c2"],
    prompt:
      "전시용 가 조각과 나 조각 수를 $@:@$로 맞춥니다. 가 조각은 $@$개들이 봉지로만, 나 조각은 $@$개들이 봉지로만 구할 수 있습니다. 봉지를 뜯어 남기는 조각이 없도록 두 종류를 모두 주문할 때, 주문량이 가장 적은 가 조각 수와 나 조각 수를 풀이 과정과 함께 쓰시오.",
    editions: [
      [2, 3, 4, 9],
      [3, 4, 9, 8],
      [4, 5, 8, 15],
      [3, 5, 12, 15],
    ],
    explain([a, b, p, q]) {
      const x = lcm(a, p) / a;
      const y = lcm(b, q) / b,
        k = lcm(x, y);
      return solution(
        counts(a * k, b * k),
        credit(
          `비를 지키는 한 묶음에는 가 조각 ${m(a)}개와 나 조각 ${m(b)}개가 들어간다. 가 조각 수가 봉지 크기 ${m(p)}의 배수가 되려면 두 수 ${m(a)}와 ${m(p)}의 공배수가 필요하다. 처음 맞는 조각 수는 ${m(a * x)}개이므로 묶음 수는 ${m(x)}의 배수여야 한다.`,
          "가 조각 수가 두 수의 공배수임을 밝혔다.",
          "가 봉지 수를 하나씩 늘리며 가 조각 수가 한 묶음에 든 가 조각 수의 배수가 되는 때를 찾아도 된다.",
          "가 조각의 봉지 수를 묶음 수로 그대로 사용함",
        ),
        credit(
          `나 조각 수도 ${m(b)}와 ${m(q)}의 공배수여야 한다. 처음 맞는 조각 수는 ${m(b * y)}개이므로 묶음 수는 ${m(y)}의 배수여야 한다.`,
          "나 조각에 대해 봉지 단위 조건을 세웠다.",
          "나 조각 수가 처음 봉지에 딱 맞는 때와 반복 간격을 구해도 된다.",
          "나 조각에 가 조각의 포장 단위를 적용함",
        ),
        credit(
          `두 조건을 함께 만족하는 가장 작은 묶음 수는 ${m(x)}와 ${m(y)}의 최소공배수인 ${m(k)}이다. 그러므로 가 조각은 ${m(a * k)}개, 나 조각은 ${m(b * k)}개를 주문한다.`,
          "두 조건을 함께 만족하는 묶음 수 하나를 찾았다.",
          "더 작은 묶음 수가 적어도 한쪽 포장에 맞지 않는다고 보이면 된다.",
          "두 묶음 수를 더해 최소라고 함",
        ),
      );
    },
    check([a, b, p, q]) {
      requireCondition(simplify(a, b)[0] === a);
      const k = range(1, p * q).find(
        (k) => (a * k) % p === 0 && (b * k) % q === 0,
      );
      requireCondition(k !== undefined);
      const first = range(1, p).find((k) => (a * k) % p === 0)!;
      const second = range(1, q).find((k) => (b * k) % q === 0)!;
      return proof(
        counts(a * k, b * k),
        [a * first, first],
        [b * second, second],
        [k, a * k, b * k],
      );
    },
  }),
  family({
    key: "scale-log",
    lesson: 1,
    difficulty: "심화중",
    title: "서로 다른 포장 단위로 적힌 확대 기록",
    insight:
      "두 종류의 한 묶음 양이 서로 달라 묶음 수를 곧바로 비교할 수 없으며 실제 개수로 환산한 뒤 각각의 배수를 대조한다.",
    prerequisites: ["e6-1-4-2-c3", "e6-1-4-3-c4"],
    prompt:
      "견본에는 가 못 $@$개와 나 못 $@$개가 있습니다. 새 작업용 목록에는 가 못이 봉지당 $@$개씩 $@$봉지, 나 못이 통당 $@$개씩 $@$통이라고 적혔습니다. 목록대로 준비하면 가 못과 나 못 수의 비가 견본과 같은지 판단하고, 목록에 따른 두 못의 실제 개수와 판단 근거를 쓰시오.",
    editions: [
      [4, 6, 5, 4, 3, 10],
      [6, 9, 4, 8, 6, 7],
      [5, 8, 3, 10, 4, 12],
      [7, 10, 2, 14, 6, 8],
    ],
    explain([a, b, p, k, q, l]) {
      const x = p * k,
        y = q * l,
        u = f(x, a),
        v = f(y, b),
        verdict = x * b === y * a ? "같다" : "다르다";
      return solution(
        `${counts(x, y)}, 비는 견본과 ${verdict}.`,
        credit(
          `봉지와 통의 크기가 다르므로 낱개의 수부터 구한다. 가 못은 ${mul(p, k, x)}개이고 나 못은 ${mul(q, l, y)}개이다.`,
          "한 종류의 낱개 수를 바르게 환산했다.",
          "묶음마다 들어 있는 수를 반복해서 더해도 된다.",
          "봉지 수와 통 수를 곧바로 비로 비교함",
        ),
        credit(
          `견본과 견주면 가 못은 ${u}배, 나 못은 ${v}배이다. 양쪽 모두 견본의 같은 종류를 기준으로 삼아 나누었다.`,
          "같은 종류끼리 비교하여 한쪽의 배수를 바르게 구했다.",
          "견본과 목록의 비를 각각 분수로 나타내어 크기를 비교해도 된다.",
          "가 못의 새 개수를 견본의 나 못 수로 나눔",
        ),
        credit(
          `두 종류의 배수는 서로 ${verdict}. ${x * b === y * a ? "두 수에 같은 배를 곱한 것이므로" : "두 수에 같은 배를 곱한 것이 아니므로"} 목록의 비는 견본의 비와 ${verdict}.`,
          "비를 지키려면 두 배수가 같아야 한다고 설명했다.",
          "한 종류에서 구한 배수로 다른 종류의 실제 개수를 재현할 수 있는지 확인해도 된다.",
          "한 종류의 배수만 보고 비가 같다고 판단함",
        ),
      );
    },
    check([a, b, p, k, q, l]) {
      const x = p * k,
        y = q * l,
        verdict =
          simplify(a, b).join() === simplify(x, y).join() ? "같다" : "다르다";
      return proof(
        `${counts(x, y)}, 비는 견본과 ${verdict}.`,
        [mul(p, k, x), mul(q, l, y)],
        [f(x, a), f(y, b)],
        verdict,
      );
    },
  }),
  family({
    key: "two-scale-difference",
    lesson: 1,
    difficulty: "심화상",
    title: "두 진열판의 다른 색 기록으로 두 배수 복원하기",
    insight:
      "한 종류의 차와 다른 종류의 합을 같은 크기의 묶음 수로 바꾸어 두 진열판의 배수를 함께 복원한다.",
    prerequisites: ["e6-1-4-1-c3"],
    prompt:
      "작은 진열판과 큰 진열판 모두 초록 딱지 수와 보라 딱지 수의 비가 $@:@$이고, 각각 이 비의 두 수에 같은 자연수를 곱해 만듭니다. 큰 진열판의 초록 딱지는 작은 진열판보다 $@$장 많고, 두 판의 보라 딱지는 합해 $@$장입니다. 두 판에 있는 초록 딱지와 보라 딱지의 수를 각각 구하는 풀이 과정과 답을 쓰시오.",
    editions: [
      [2, 3, 8, 30],
      [3, 5, 9, 65],
      [4, 7, 20, 105],
      [5, 8, 20, 128],
    ],
    explain([a, b, d, t]) {
      const gap = d / a,
        sum = t / b,
        i = (sum - gap) / 2,
        j = i + gap;
      return solution(
        `작은 판 ${ratio(a * i, b * i)}, 큰 판 ${ratio(a * j, b * j)}의 두 수가 각각 딱지의 장수이다.`,
        credit(
          `초록 ${m(a)}장과 보라 ${m(b)}장을 한 묶음으로 본다. 초록 딱지 차가 ${m(d)}장이므로 두 판의 묶음 수 차는 ${div(d, a, gap)}이다.`,
          "한 묶음에서 초록 딱지가 몇 장인지 밝혔다.",
          "초록 딱지의 추가분을 묶음 모양으로 짝지어 묶음 수 차를 구해도 된다.",
          "보라 딱지의 한 묶음 수로 초록 딱지 차를 나눔",
        ),
        credit(
          `두 판의 보라 딱지가 합해 ${m(t)}장이므로 묶음 수의 합은 ${div(t, b, sum)}이다. 이 합에서 큰 판에만 더 있는 ${m(gap)}묶음을 빼면 작은 판과 같은 묶음 수가 두 번 남는다. 그 수를 둘로 나누면 작은 판은 ${m(i)}묶음, 큰 판은 ${m(j)}묶음이다.`,
          "두 판의 묶음 수의 합을 바르게 구했다.",
          "합과 차를 만족하는 자연수 두 개를 모두 찾아 유일한 짝을 확인해도 된다.",
          "묶음 수의 합을 바로 반으로 나눔",
        ),
        credit(
          `한 묶음의 두 색 딱지 수에 각 판의 묶음 수를 곱하면 작은 판의 딱지 수는 ${ratio(a * i, b * i)}의 두 수이고 큰 판은 ${ratio(a * j, b * j)}의 두 수이다. 앞 수는 초록, 뒤 수는 보라 딱지의 장수이다.`,
          "한 판의 두 색 딱지 수를 바르게 구했다.",
          "두 판에 대해 초록의 차와 보라의 합을 다시 계산해도 된다.",
          "구한 묶음 수를 그대로 딱지 수로 답함",
        ),
      );
    },
    check([a, b, d, t]) {
      const hits = range(1, Math.floor(t / b)).flatMap((i) =>
        range(i + 1, Math.floor(t / b))
          .filter((j) => a * (j - i) === d && b * (i + j) === t)
          .map((j) => [i, j]),
      );
      requireCondition(hits.length === 1);
      const [i, j] = hits[0],
        small = ratio(a * i, b * i),
        big = ratio(a * j, b * j);
      return proof(
        `작은 판 ${small}, 큰 판 ${big}의 두 수가 각각 딱지의 장수이다.`,
        div(d, a, j - i),
        [div(t, b, i + j), i, j],
        [small, big],
      );
    },
  }),
  family({
    key: "frame-capacity",
    lesson: 1,
    difficulty: "심화상",
    title: "판과 테두리 재료를 함께 따져 정하는 확대 크기",
    insight:
      "길이는 같은 배로 늘지만 넓이는 가로와 세로의 두 배수를 함께 곱해야 하므로 두 재료의 한도를 따로 찾아야 한다.",
    prerequisites: ["e5-1-6-1-c3", "e5-1-6-2-c2", "e6-1-4-1-c3"],
    prompt:
      "직사각형 안내판의 가로와 세로를 각각 $@$ cm와 $@$ cm의 같은 자연수 배로 정합니다. 안내판 넓이는 $@$ 제곱센티미터 이하이고 네 변에 두를 테두리 길이의 합은 $@$ cm 이하여야 합니다. 두 조건을 모두 만족하는 가장 큰 안내판의 가로와 세로를 구하는 풀이 과정과 답을 쓰시오.",
    editions: [
      [2, 3, 95, 52],
      [3, 4, 250, 55],
      [3, 5, 400, 104],
      [4, 5, 970, 102],
    ],
    explain([a, b, area, border]) {
      const width = a * b,
        length = 2 * (a + b),
        i = Math.floor(Math.sqrt(area / width)),
        j = Math.floor(border / length),
        k = Math.min(i, j);
      return solution(
        `가로 ${m(a * k)} cm, 세로 ${m(b * k)} cm`,
        credit(
          `원래 가로와 세로를 곱한 넓이는 ${m(width)} 제곱센티미터이다. 두 길이를 같은 배로 늘리므로 넓이에는 그 배수를 두 번 곱한다. ${m(i)}배일 때 넓이는 ${m(width * i * i)} 제곱센티미터이고 ${m(i + 1)}배일 때 ${m(width * (i + 1) * (i + 1))} 제곱센티미터가 되어 ${m(area)} 제곱센티미터를 넘는다.`,
          "넓이에 가로와 세로의 배수가 모두 반영됨을 밝혔다.",
          "배수마다 실제 가로와 세로의 곱을 계산하여 넓이의 한계를 찾아도 된다.",
          "넓이도 길이와 같은 배로만 늘어난다고 함",
        ),
        credit(
          `원래 둘레는 가로와 세로의 합의 두 배인 ${m(length)} cm이다. 테두리는 ${m(j)}배에서 ${m(length * j)} cm가 들고 ${m(j + 1)}배에서는 ${m(length * (j + 1))} cm가 들어 ${m(border)} cm를 넘는다.`,
          "가로와 세로 각각 두 변을 더하여 원래 둘레를 구했다.",
          "각 배수에서 직접 네 변의 길이를 더해 테두리 한도를 구해도 된다.",
          "가로와 세로를 한 번씩만 더해 둘레로 삼음",
        ),
        credit(
          `두 길이를 늘릴수록 넓이와 둘레가 모두 커지므로 두 조건을 함께 지키는 최대 배수는 ${m(k)}이다. 따라서 가로는 ${m(a * k)} cm, 세로는 ${m(b * k)} cm이다.`,
          "넓이와 둘레의 한도 중 더 엄격한 쪽을 골랐다.",
          "하나 더 큰 배수에서 적어도 한 재료가 부족함을 보여도 된다.",
          "두 한도 중 더 큰 배수를 선택함",
        ),
      );
    },
    check([a, b, area, border]) {
      const bounds = range(1, border);
      const i = bounds.filter((k) => a * k * (b * k) <= area).at(-1)!;
      const j = bounds.filter((k) => 2 * (a * k + b * k) <= border).at(-1)!;
      const k = bounds
        .filter((k) => a * k * (b * k) <= area && 2 * (a * k + b * k) <= border)
        .at(-1)!;
      requireCondition(k > 1 && i !== j && a < b);
      return proof(
        `가로 ${m(a * k)} cm, 세로 ${m(b * k)} cm`,
        [a * b, i, a * b * (i + 1) ** 2],
        [2 * (a + b), j, 2 * (a + b) * (j + 1)],
        [k, a * k, b * k],
      );
    },
  }),
];
