import { requireCondition } from "../foundations/shared";
import {
  divides,
  divisors,
  exact,
  family,
  inverse,
  list,
  m,
  multiples,
  pair,
  quotient,
  range,
  remainder,
  times,
} from "./shared";

export const divisorsAndMultiples = [
  family({
    key: "work-log-slice",
    lesson: 1,
    difficulty: "심화하",
    title: "잘라 낸 작업 기록의 점검 표시",
    insight:
      "양 끝을 포함하는 번호 구간에서 두 누적 배수 개수의 차로 표시 수를 센다.",
    prerequisites: [inverse, remainder],
    prompt:
      "작업 번호는 하나부터 차례로 붙이고, $@$의 배수인 번호마다 점검 표시를 했다. $@$번부터 $@$번까지의 줄을 양 끝을 포함하여 잘라 냈다. 잘라 낸 기록에 표시가 몇 개 있는지, 남겨 둔 앞부분과 비교하여 설명하시오.",
    editions: [
      [4, 12, 43],
      [5, 16, 65],
      [6, 24, 89],
      [7, 29, 114],
    ],
    explain([d, start, end]) {
      const before = quotient(start - 1, d),
        through = quotient(end, d);
      return [
        m(through - before),
        [
          `앞부분의 마지막 번호는 ${m(start - 1)}이다. ${times(d, before)}까지의 배수만 앞부분에 있고 그다음 배수 ${m(d * (before + 1))}부터는 그 번호를 넘으므로 앞부분의 표시 수는 ${m(before)}개이다.`,
          "앞부분의 마지막 번호를 구했다.",
          "첫 구간 직전의 마지막 배수를 찾아도 된다.",
          "잘라 낸 첫 번호를 앞부분에 넣었다.",
        ],
        [
          `${m(end)}번까지의 마지막 배수는 ${times(d, through)}에서 ${m(d * through)}이다. 그다음 배수 ${m(d * (through + 1))}는 번호를 넘으므로 이때까지의 표시 수는 ${m(through)}개이다.`,
          "마지막 배수를 구했다.",
          "끝 번호까지 배수를 차례로 적어 세어도 된다.",
          "마지막 번호와 같은 배수를 빼 버렸다.",
        ],
        [
          `전체 표시 수에서 앞부분의 표시 수를 빼면 ${m(`${through}-${before}=${through - before}`)}이므로 잘라 낸 기록에는 표시가 ${m(through - before)}개 있다.`,
          "두 표시 수를 빼야 함을 밝혔다.",
          "잘라 낸 부분의 배수만 차례로 나열해 세어도 된다.",
          "두 누적 표시 수를 더했다.",
        ],
      ];
    },
    check([d, start, end]) {
      const count = (lo: number, hi: number) =>
        range(lo, hi).filter((n) => divides(d, n)).length;
      const n = count(start, end);
      return [m(n), [[count(1, start - 1)], [count(1, end)], [n]]];
    },
  }),
  family({
    key: "sorting-trays",
    lesson: 1,
    difficulty: "심화하",
    title: "가득 채운 뒤 남는 부품",
    insight:
      "두 규격에서 만들 수 있는 가장 큰 배수와 각각의 나머지를 비교한다.",
    prerequisites: [remainder, inverse],
    prompt:
      "부품 $@$개를 분류한다. 가 작업대의 쟁반은 한 장에 $@$개, 나 작업대의 쟁반은 한 장에 $@$개가 들어간다. 한 작업대만 골라 가득 찬 쟁반을 최대한 많이 만들고 나머지는 따로 둔다. 따로 둘 부품이 더 적은 작업대와 그때 따로 둘 부품의 개수를 설명하시오.",
    editions: [
      [38, 5, 9],
      [53, 7, 10],
      [47, 9, 11],
      [65, 7, 8],
    ],
    explain([n, a, b]) {
      const p = quotient(n, a) * a,
        q = quotient(n, b) * b;
      const left = n - p,
        right = n - q,
        win = left < right ? "가" : "나";
      return [
        `${win} 작업대, ${m(Math.min(left, right))}개`,
        [
          `가 작업대에서 ${times(a, p / a)}개까지 쟁반을 채울 수 있고, 다음 배수 ${m(p + a)}는 ${m(n)}을 넘는다. 따라서 남는 부품은 ${m(`${n}-${p}=${left}`)}개이다.`,
          "가 작업대에서 쓸 수 있는 부품 수를 구했다.",
          "가 규격으로 나눈 나머지를 써도 된다.",
          "가득 차지 않은 쟁반도 셌다.",
        ],
        [
          `나 작업대에서 ${times(b, q / b)}개까지 쟁반을 채울 수 있고, 다음 배수 ${m(q + b)}는 ${m(n)}을 넘는다. 따라서 남는 부품은 ${m(`${n}-${q}=${right}`)}개이다.`,
          "나 작업대에서 쓸 수 있는 부품 수를 구했다.",
          "나 규격으로 나눈 나머지를 써도 된다.",
          "쟁반의 수를 남은 부품 수로 읽었다.",
        ],
        [
          `${m(left)}개와 ${m(right)}개를 비교하면 ${win} 작업대에서 따로 둘 부품이 더 적다. 이 작업대에서는 ${m(Math.min(left, right))}개를 따로 둔다.`,
          "두 나머지를 비교했다.",
          "전체가 같으므로 쓴 부품 수가 더 많은 쪽을 골라도 된다.",
          "쟁반에 들어가는 부품 수만 비교했다.",
        ],
      ];
    },
    check([n, a, b]) {
      const left = n - multiples(a, n).at(-1)!,
        right = n - multiples(b, n).at(-1)!;
      requireCondition(left !== right);
      return [
        `${left < right ? "가" : "나"} 작업대, ${m(Math.min(left, right))}개`,
        [[`=${left}`], [`=${right}`], [left, right]],
      ];
    },
  }),
  family({
    key: "three-imprints",
    lesson: 1,
    difficulty: "심화중",
    title: "연달아 남은 세 장의 인쇄 기록",
    insight:
      "세 수의 합에서 중앙 배수를 복원하고, 배수의 차례를 이용해 잃어버린 기준 수를 되찾는다.",
    prerequisites: [inverse],
    prompt:
      "어떤 자연수의 배수를 가장 작은 것부터 한 장에 하나씩 적었다. 이 중 서로 연달아 놓인 세 장만 남았고, 가운데 장은 처음부터 세어 $@$번째였다. 남은 세 장의 수를 더하니 $@$였다. 처음 적기 시작한 자연수와, 남은 세 장의 수를 작은 것부터 구하시오.",
    editions: [
      [4, 60],
      [5, 90],
      [6, 126],
      [7, 168],
    ],
    explain([k, total]) {
      const center = total / 3,
        base = center / k,
        ends = [center - base, center, center + base];
      return [
        `${m(base)} / ${list(ends)}`,
        [
          `연달아 나오는 배수의 간격은 일정하다. 왼쪽 수에 그 간격을 더하고 오른쪽 수에서 그만큼 빼면 가운데 수가 세 개가 되므로, 가운데 수는 ${m(`${total}\\div3=${center}`)}이다.`,
          "양 끝과 가운데 사이의 간격이 같다고 설명했다.",
          "세 장이 모두 같은 수로 바뀌도록 양 끝 사이에서 옮기는 양을 설명해도 된다.",
          "세 수의 합을 가운데 수로 사용했다.",
        ],
        [
          `가운데 수 ${m(center)}은 처음 찾는 수의 ${m(k)}배이다. 따라서 처음 수는 ${m(`${center}\\div${k}=${base}`)}이다.`,
          "가운데 장의 위치와 몇 배인지 연결했다.",
          "가운데 수를 만드는 곱셈식에서 빈 곱하는 수를 찾아도 된다.",
          "가운데 장 앞에 있는 장의 수로 나누었다.",
        ],
        [
          `가운데 수에서 ${m(base)}을 빼면 ${m(ends[0])}, 더하면 ${m(ends[2])}이므로 남은 세 수는 ${list(ends)}이다.`,
          "양 끝 중 하나를 정확히 복원했다.",
          "앞 장과 뒤 장의 차례를 넣어 각각 곱해도 된다.",
          "양 끝의 간격을 각각 두 칸으로 잡았다.",
        ],
      ];
    },
    check([k, total]) {
      const base = range(1, total).find(
        (n) => n * (k - 1) + n * k + n * (k + 1) === total,
      )!;
      const ends = [(k - 1) * base, k * base, (k + 1) * base];
      return [
        `${m(base)} / ${list(ends)}`,
        [[`\\div3=${ends[1]}`], [`\\div${k}=${base}`], [ends[0], ends[2]]],
      ];
    },
  }),
  family({
    key: "mould-display",
    lesson: 1,
    difficulty: "심화중",
    title: "찍어 낼 수 있는 줄 크기가 네 가지인 판",
    insight:
      "눈금에 맞는 전체 수부터 만든 뒤 가능한 줄 크기 수를 나눗셈으로 각각 검토한다.",
    prerequisites: [exact, inverse],
    prompt:
      "표식판에는 $@$의 배수인 개수만큼 점을 찍는다. 점은 $@$개 이상 $@$개 이하로 찍는다. 한 줄에 같은 수씩 점을 남김없이 배치할 때, 한 줄에 점을 한 개만 놓거나 모든 점을 한 줄에 놓는 방법을 빼고 줄 하나의 점 개수를 정하는 방법이 정확히 네 가지인 표식판을 고른다. 가능한 전체 점 수를 모두 구하시오.",
    editions: [
      [4, 12, 25],
      [5, 16, 46],
      [6, 15, 37],
      [7, 20, 50],
    ],
    explain([q, start, end]) {
      const candidates = multiples(q, end).filter((n) => n >= start);
      const inner = (n: number) => divisors(n).slice(1, -1);
      const result = candidates.filter((n) => inner(n).length === 4);
      const table = candidates
        .map((n) => `${m(n)}개일 때 ${list(inner(n))}`)
        .join(", ");
      return [
        list(result),
        [
          `점 수는 정해진 구간 안의 ${m(q)}의 배수이므로 후보는 ${list(candidates)}이다.`,
          "구간에서 점 수 후보를 일부 찾았다.",
          "구간의 아래쪽 끝에 처음 도달하는 배수부터 적어도 된다.",
          "구간 밖 배수를 그대로 넣었다.",
        ],
        [
          `한 줄의 점 수는 전체 점 수를 남김없이 나누는 약수이다. 한 개와 전체 개수 자체를 뺀 약수 목록은 ${table}이다.`,
          "어느 한 후보에서 제외할 두 수를 제대로 뺐다.",
          "한 줄 수와 줄 수의 곱이 전체가 되는 짝을 모두 찾아도 된다.",
          "한 개를 놓는 줄이나 한 줄짜리 배치를 셌다.",
        ],
        [
          `이 목록에서 약수가 네 개씩 남는 전체 점 수는 ${list(result)}뿐이다. 다른 후보에는 제외한 두 약수를 빼면 네 개가 남지 않는다.`,
          "방법 수를 세어 조건에 맞는 후보 하나를 찾았다.",
          "전체 약수가 처음부터 여섯 개인 후보를 골라도 된다.",
          "약수의 개수와 전체 점 수를 바꾸어 답했다.",
        ],
      ];
    },
    check([q, start, end]) {
      const candidates = range(start, end).filter((n) => divides(q, n));
      const rows = candidates.map((n) =>
        range(2, quotient(n, 2)).filter((d) => divides(d, n)),
      );
      const result = candidates.filter((_, i) => rows[i].length === 4);
      return [list(result), [candidates, rows.map(list), result]];
    },
  }),
  family({
    key: "convert-crates",
    lesson: 1,
    difficulty: "심화상",
    title: "어느 운송 상자를 몇 개 바꾸었는가",
    insight:
      "모두 작은 상자라는 기준을 세우고, 개수가 그대로일 때 추가되는 양을 두 규격 차이의 배수로 해석한다.",
    prerequisites: [inverse],
    prompt:
      "작은 상자에는 부품이 $@$개, 큰 상자에는 $@$개씩 가득 들어간다. 처음에는 모든 상자가 작았다. 그중 일부를 큰 상자로 하나씩 바꾸어 가득 채웠더니 전체 상자는 여전히 $@$개이고, 부품은 모두 $@$개이다. 작은 상자와 큰 상자가 각각 몇 개인지 같은 총수를 만드는 다른 방법이 없는 이유와 함께 설명하시오.",
    editions: [
      [4, 7, 9, 51],
      [5, 9, 10, 62],
      [6, 11, 11, 101],
      [7, 10, 12, 105],
    ],
    explain([a, b, boxes, total]) {
      const min = a * boxes,
        gap = b - a,
        extra = total - min,
        big = extra / gap,
        small = boxes - big;
      return [
        `작은 상자 ${m(small)}개, 큰 상자 ${m(big)}개`,
        [
          `전부 작은 상자일 때는 ${times(a, boxes)}에서 부품이 ${m(min)}개이다. 따라서 큰 상자로 바꾸어서 더 들어간 부품은 ${m(`${total}-${min}=${extra}`)}개이다.`,
          "모두 작은 상자로 놓았을 때의 총수를 구했다.",
          "상자마다 작은 상자 한 개분이 들어 있다고 보아도 된다.",
          "큰 상자에 든 부품을 전부 추가된 양으로 보았다.",
        ],
        [
          `상자 하나를 바꿀 때 ${m(`${b}-${a}=${gap}`)}개씩 늘어나므로 늘어난 수는 ${m(gap)}의 배수이다. ${m(extra)}개만큼 늘리려면 ${m(`${extra}\\div${gap}=${big}`)}에서 큰 상자가 ${m(big)}개여야 한다.`,
          "상자 한 개를 바꿀 때 늘어나는 양을 구했다.",
          "한 개씩 바꿀 때의 총수를 표에 써도 된다.",
          "늘어난 부품 수를 큰 상자의 규격으로 나누었다.",
        ],
        [
          `작은 상자는 ${m(`${boxes}-${big}=${small}`)}개이고 두 종류의 부품 수를 더하면 ${m(`${a * small}+${b * big}=${total}`)}개가 된다. 바꿀 때마다 같은 양만큼 늘어나므로 다른 개수로는 이 총수가 나오지 않는다.`,
          "작은 상자 수 또는 부품 총수를 확인했다.",
          "바꾸는 개수가 하나 더 많거나 적을 때 총수가 달라짐을 보여도 된다.",
          "바꾼 뒤 상자 개수까지 늘린 것으로 셌다.",
        ],
      ];
    },
    check([a, b, boxes, total]) {
      const big = range(1, boxes - 1).find(
        (k) => a * (boxes - k) + b * k === total,
      )!;
      return [
        `작은 상자 ${m(boxes - big)}개, 큰 상자 ${m(big)}개`,
        [[a * boxes], [big], [`=${total}`, "다른 개수"]],
      ];
    },
  }),
  family({
    key: "split-shipments",
    lesson: 1,
    difficulty: "심화상",
    title: "두 포장실에 나누어 보낸 총수",
    insight:
      "서로 다른 배수로 나누어지는 두 몫을 합의 보수로 연결하고, 한쪽이 앞서는 양의 조건을 끝까지 적용한다.",
    prerequisites: [exact, inverse],
    prompt:
      "주문품 $@$개를 가와 나 포장실에 나누어 보내 모두 포장한다. 가는 $@$개씩, 나는 $@$개씩 남김없이 포장한다. 두 포장실 모두 한 묶음 이상을 만들고, 가에 보낸 양은 나에 보낸 양보다 $@$개 이상 많다. 가능한 (가에 보낸 양, 나에 보낸 양)을 모두 구하시오.",
    editions: [
      [61, 4, 5, 9],
      [68, 5, 4, 12],
      [77, 6, 5, 7],
      [91, 5, 7, 13],
    ],
    explain([total, a, b, gap]) {
      const upper = quotient(total - gap, 2);
      const bs = multiples(b, upper),
        as = bs.map((n) => total - n);
      const ok = bs.filter((n) => divides(a, total - n));
      return [
        ok.map((n) => pair(total - n, n)).join(", "),
        [
          `나 수량을 두 번 더한 값에 최소 차이 ${m(gap)}을 더해도 전체 ${m(total)}을 넘을 수 없다. 따라서 나 수량은 ${m(`${total}-${gap}=${total - gap}`)}의 절반을 넘지 못하여 최대 ${m(upper)}개이다.`,
          "최소 차이를 먼저 떼어야 함을 설명했다.",
          "가에 더 보낼 최소 개수를 떼고 양쪽 수량을 비교해도 된다.",
          "두 포장실의 양이 같아도 된다고 하였다.",
        ],
        [
          `나의 묶음 크기가 ${m(b)}이므로 나 수량 후보는 ${list(bs)}이다. 전체에서 각각을 빼면 같은 순서로 가 수량 ${list(as)}을 얻는다.`,
          "나에서 가능한 배수들을 찾았다.",
          "가의 배수에서 나 수량을 구하고 최소 차이를 비교해도 된다.",
          "두 포장실에 같은 배수 규칙을 적용했다.",
        ],
        [
          `가 수량이 ${m(a)}의 배수인지 살피면 ${list(ok.map((n) => total - n))}만 남는다. 나와 다시 짝지으면 ${ok.map((n) => pair(total - n, n)).join(", ")}이다.`,
          "가 수량에도 배수 조건을 적용했다.",
          "후보 옆에 두 포장실의 포장 묶음 수를 모두 계산해도 된다.",
          "나의 배수 조건만 맞는 짝도 답으로 적었다.",
        ],
      ];
    },
    check([total, a, b, gap]) {
      const candidates = range(1, total - 1).filter(
        (n) => divides(b, n) && total - n - n >= gap,
      );
      const ok = candidates.filter((n) => divides(a, total - n));
      return [
        ok.map((n) => pair(total - n, n)).join(", "),
        [
          [quotient(total - gap, 2)],
          [list(candidates)],
          ok.map((n) => pair(total - n, n)),
        ],
      ];
    },
  }),
];
