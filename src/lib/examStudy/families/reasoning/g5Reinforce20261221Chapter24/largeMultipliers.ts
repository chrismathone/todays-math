import {
  add,
  areaRule,
  compare,
  decimal as d,
  divide,
  eq,
  family,
  fixedSum,
  interval,
  list,
  m,
  mul,
  only,
  openEnd,
  range,
  row,
  subtract,
  wholeAddition,
  wholeDifference,
} from "./shared";

export const largeMultipliers = [
  family({
    key: "repair-only-returned-stock",
    lesson: 4,
    difficulty: "심화하",
    title: "반납 목록에만 늘어난 보관 공간",
    insight:
      "큰 소수 배가 적용되는 부분과 그대로인 부분을 구분하고 원래 전체와의 차를 계산한다.",
    prerequisites: [fixedSum, wholeDifference],
    prompt:
      "물품 $@$개를 보관하던 곳에서 $@$개를 다른 창고로 보내고 나머지는 그대로 둔다. 다른 창고에서는 보낸 물품 수의 $@t$배에 해당하는 칸을 확보하고, 원래 창고에서는 남은 물품 수만큼만 칸을 확보한다. 전보다 두 창고에 전체 보관 칸이 몇 칸 늘어나는지 설명하시오.",
    editions: [
      [85, 30, 14],
      [120, 50, 16],
      [101, 40, 19],
      [140, 70, 13],
    ],
    answer: ([, moved, r]) => `${m((moved * (r - 10)) / 10)}칸`,
    explain([total, moved, r]) {
      const left = total - moved,
        bigger = (moved * r) / 10;
      return [
        row(
          `원래 창고에는 ${eq(`${total}-${moved}`, left)}개가 남는다. 이 창고는 물품 수와 같은 ${m(left)}칸만 확보한다.`,
          "원래 창고에 남은 물품 수를 계산한다.",
          "두 창고에 모두 같은 소수 배를 적용한다.",
        ),
        row(
          `다른 창고는 보낸 양 ${m(moved)}개를 기준으로 ${m(d(r))}배를 적용한다. 열 몫 가운데 ${m(r)}몫을 확보하므로 ${eq(`(${moved}\\div10)\\times${r}`, bigger)}칸이다.`,
          "어느 양에 큰 소수 배를 적용하는지 설명한다.",
          "전체 물품 수에 큰 소수 배를 적용한다.",
        ),
        row(
          `확보한 칸의 합은 ${eq(`${left}+${bigger}`, left + bigger)}칸이다. 원래는 ${m(total)}칸이므로 ${eq(`${left + bigger}-${total}`, bigger - moved)}칸 늘어난다. 기존과 달라진 곳은 다른 창고의 확보량뿐이다.`,
          "두 창고의 칸 수 또는 다른 창고만의 증가량을 구한다.",
          "다른 창고의 확보량 전체를 늘어난 칸 수로 쓴다.",
        ),
      ];
    },
  }),
  family({
    key: "equal-baseline-ticket-reserve",
    lesson: 4,
    difficulty: "심화하",
    title: "기본 표는 같고 추가 표 준비가 다른 두 안",
    insight:
      "두 안에 공통인 기본 수를 없애고, 소수 부분의 증가량과 정해진 예비 수를 비교한다.",
    prerequisites: [wholeDifference, compare],
    prompt:
      "기본 좌석은 $@$석이다. 가 안은 기본 좌석의 $@t$배만큼 표를 준비한다. 나 안은 기본 좌석의 $@t$배만큼 준비한 뒤 분실에 대비한 표 $@$장을 더 준비한다. 두 안 모두 표 한 장을 좌석 한 석에 대응시켜 계산한다. 어느 안이 몇 장 더 준비하는지, 두 안에서 같은 기본분을 제외한 뒤 설명하시오.",
    editions: [
      [60, 17, 14, 13],
      [80, 18, 15, 32],
      [110, 16, 12, 38],
      [90, 19, 13, 69],
    ],
    answer: ([n, a, b, k]) => {
      const diff = (n * a) / 10 - ((n * b) / 10 + k);
      return `${diff > 0 ? "가" : "나"} 안이 ${m(Math.abs(diff))}장 더 준비한다.`;
    },
    explain([n, a, b, k]) {
      const p = (n * (a - 10)) / 10,
        q = (n * (b - 10)) / 10,
        delta = p - q - k;
      return [
        row(
          `두 배수는 모두 한 배를 포함한다. 따라서 기본분 ${m(n)}장은 공통이며, 가의 추가 배수는 ${m(d(a - 10))}배, 나의 추가 배수는 ${m(d(b - 10))}배이다.`,
          "같은 기본분을 양쪽에서 제외할 수 있음을 밝힌다.",
          "기본분을 가나 나 중 한쪽에서만 제외한다.",
        ),
        row(
          `가의 추가분은 ${mul(n, d(a - 10), p)}장이다. 나의 추가분은 배수로 생긴 ${mul(n, d(b - 10), q)}장에 예비 ${m(k)}장을 더해 ${eq(`${q}+${k}`, q + k)}장이다.`,
          "어느 한 안의 추가 장수를 구한다.",
          "나의 예비 표에도 소수 배를 적용한다.",
        ),
        row(
          `같은 기본분을 빼고 비교하였으므로 전체에서도 ${delta > 0 ? "가" : "나"} 안이 ${eq(`${Math.max(p, q + k)}-${Math.min(p, q + k)}`, Math.abs(delta))}장 더 준비한다.`,
          "두 추가분의 크기를 비교하여 큰 쪽을 고른다.",
          "배수가 더 큰 안이 반드시 더 많이 준비한다고 결론 낸다.",
        ),
      ];
    },
  }),
  family({
    key: "restore-two-lengths-after-enlargement",
    lesson: 4,
    difficulty: "심화중",
    title: "같은 배로 먼저 늘려 되찾는 원래 두 길이",
    insight:
      "두 부분을 낮은 배수로 모두 늘린 가상 합을 만든 뒤 추가된 차가 생기는 한 부분만 역으로 찾는다.",
    prerequisites: [fixedSum, divide, subtract],
    prompt:
      "가와 나 두 구간의 처음 길이는 각각 자연수 m이고 합은 $@$ m이다. 가는 처음의 $@t$배, 나는 처음의 $@t$배로 늘렸더니 새 길이의 합이 $@t$ m였다. 처음 가와 나의 길이를 구하고, 두 구간을 모두 작은 배수로 늘렸다면 어떻게 되는지를 이용해 설명하시오.",
    editions: [
      [27, 18, 12, 390],
      [32, 21, 14, 560],
      [25, 17, 11, 353],
      [34, 26, 19, 751],
    ],
    answer: ([n, r, s, total]) => {
      const a = only(
        range(1, n - 1).filter((a) => a * r + (n - a) * s === total),
      );
      return `가 ${m(a)} m, 나 ${m(n - a)} m`;
    },
    explain([n, r, s, total]) {
      const base = n * s,
        extra = total - base,
        diff = r - s,
        a = extra / diff;
      return [
        row(
          `두 구간을 모두 ${m(d(s))}배로 늘리면 합친 길이도 같은 배가 되어 ${mul(n, d(s), d(base))} m이다. 실제 합은 그보다 ${eq(`${d(total)}-${d(base)}`, d(extra))} m 길다.`,
          "두 구간에 작은 배수를 적용한 가상 합을 구한다.",
          "작은 배수를 한 구간에만 적용한 값을 비교 기준으로 삼는다.",
        ),
        row(
          `가에서 적용한 배수는 두 구간에 공통으로 쓴 작은 배수보다 ${m(d(diff))}만큼 크다. 가의 처음 길이 한 m마다 십분의 일 m가 ${m(diff)}개 늘었으므로, 가의 처음 길이는 ${eq(`${extra}\\div${diff}`, a)} m이다.`,
          "두 배수의 차를 찾거나 가에만 추가분이 있음을 밝힌다.",
          "추가 길이를 더 큰 배수 자체로 나눈다.",
        ),
        row(
          `나의 처음 길이는 ${eq(`${n}-${a}`, n - a)} m이다. 각각 늘리면 ${mul(a, d(r), d(a * r))} m와 ${mul(n - a, d(s), d((n - a) * s))} m이고 합이 ${m(d(total))} m로 주어진 합과 같다.`,
          "처음의 합으로 나를 구하거나 새 합을 확인한다.",
          "늘린 뒤의 합에서 가의 처음 길이를 뺀다.",
        ),
      ];
    },
  }),
  family({
    key: "panel-width-remainder",
    lesson: 4,
    difficulty: "심화중",
    title: "가로만 확대할 때 자투리 넓이",
    insight:
      "같은 배로 확대하는 폭의 합과 배수를 적용하지 않는 폭을 구별하고 남은 폭을 공통 높이로 넓이에 연결한다.",
    prerequisites: [areaRule, subtract, add],
    prompt:
      "높이가 모두 $@$ m인 직사각형 천 세 장의 처음 가로는 $@$ m, $@$ m, $@$ m이다. 앞의 두 장은 가로만 똑같이 $@t$배로 키우고 셋째는 그대로 둔다. 높이가 같고 가로가 $@$ m인 큰 천에서 세 장을 가로로 나란히 잘라 낼 때 남는 천의 넓이를 구하시오. 자를 때 없어지는 부분은 없다.",
    editions: [
      [3, 8, 6, 7, 13, 27],
      [4, 9, 4, 6, 16, 31],
      [5, 7, 8, 9, 14, 33],
      [6, 5, 9, 8, 18, 39],
    ],
    answer: ([h, a, b, c, r, total]) =>
      `${m(d(total * 10 * h - a * r * h - b * r * h - c * 10 * h))} 제곱미터`,
    explain([h, a, b, c, r, total]) {
      const width = (a + b) * r,
        used = width + c * 10,
        spare = total * 10 - used;
      return [
        row(
          `같은 배로 가로를 늘리는 두 장의 처음 가로 합은 ${eq(`${a}+${b}`, a + b)} m이다. 각각에 같은 배수를 쓰므로 두 장의 새 가로 합은 ${mul(a + b, d(r), d(width))} m이다.`,
          "앞의 두 장에만 배수를 적용한다.",
          "길이를 키우지 않는 셋째 천에까지 배수를 적용한다.",
        ),
        row(
          `셋째 천의 가로 ${m(c)} m를 더하면 필요한 가로는 ${eq(`${d(width)}+${c}`, d(used))} m이다. 전부 같은 높이로 나란히 자르므로 남는 가로는 ${eq(`${total}-${d(used)}`, d(spare))} m이다.`,
          "실제로 자를 세 장의 가로 합을 구한다.",
          "큰 천의 가로에서 확대된 두 장만 뺀다.",
        ),
        row(
          `남은 천 역시 높이 ${m(h)} m인 직사각형이다. 넓이는 ${mul(h, d(spare), d(h * spare))} 제곱미터이다.`,
          "남은 가로와 공통 높이를 곱한다는 것을 설명한다.",
          "남는 가로 길이를 넓이로 바로 쓴다.",
        ),
      ];
    },
  }),
  family({
    key: "choose-sorts-under-two-growth-rules",
    lesson: 4,
    difficulty: "심화상",
    title: "늘리는 두 장소를 고르는 최저 비용",
    insight:
      "확대율마다 달라지는 두 장소의 추가분을 계산하고 목표 범위를 통과한 배치에서 비용을 비교한다.",
    prerequisites: [interval, openEnd, wholeAddition],
    prompt:
      "가·나·다 세 곳의 원래 물품 수가 각각 $@$개, $@$개, $@$개이다. 서로 다른 두 곳을 골라 한 곳은 원래의 $@t$배, 다른 곳은 원래의 $@t$배로 채우며 나머지는 그대로 둔다. 추가 물품 수는 $@$개 이상 $@$개 미만이어야 한다. 가·나·다에 물품 하나를 더 놓는 비용은 각각 $@$점, $@$점, $@$점이다. 비용이 가장 작을 때 두 배수를 적용할 곳과 비용을 구하시오.",
    editions: [
      [30, 50, 70, 14, 18, 58, 81, 7, 4, 6],
      [40, 60, 80, 13, 16, 46, 65, 5, 8, 7],
      [50, 70, 90, 12, 15, 48, 61, 8, 4, 6],
      [20, 40, 90, 15, 19, 49, 97, 6, 5, 8],
    ],
    answer: ([a, b, c, r, s, low, high, p, q, v]) => {
      const labels = ["가", "나", "다"],
        sizes = [a, b, c],
        costs = [p, q, v];
      const valid = sizes.flatMap((x, i) =>
        sizes.flatMap((y, j) => {
          const u = (x * r) / 10 - x,
            w = (y * s) / 10 - y;
          return i !== j && u + w >= low && u + w < high
            ? [{ i, j, cost: u * costs[i] + w * costs[j] }]
            : [];
        }),
      );
      const { i, j, cost } = only(
        valid.filter((x) => valid.every((y) => x.cost <= y.cost)),
      );
      return `${m(d(r))}배는 ${labels[i]}, ${m(d(s))}배는 ${labels[j]}, ${m(cost)}점`;
    },
    explain([a, b, c, r, s, low, high, p, q, v]) {
      const labels = ["가", "나", "다"],
        sizes = [a, b, c],
        costs = [p, q, v];
      const smaller = sizes.map((n) => (n * (r - 10)) / 10),
        larger = sizes.map((n) => (n * (s - 10)) / 10);
      const cases = smaller.flatMap((x, i) =>
        larger.flatMap((y, j) =>
          i === j
            ? []
            : [{ i, j, count: x + y, cost: x * costs[i] + y * costs[j] }],
        ),
      );
      const valid = cases.filter((x) => x.count >= low && x.count < high);
      const best = valid.reduce((x, y) => (x.cost < y.cost ? x : y));
      return [
        row(
          `한 배에 해당하는 기존 물품은 추가분에서 뺀다. 가·나·다에서 작은 배수를 쓰면 각각 ${list(smaller)}개, 큰 배수를 쓰면 각각 ${list(larger)}개 늘어난다. 각 원래 수에 배수의 소수 부분을 곱해 얻은 수이다.`,
          "한 배수에 대한 세 곳의 증가량을 바르게 구한다.",
          "늘린 뒤의 전체를 추가 요구량으로 사용한다.",
        ),
        row(
          `작은 배수와 큰 배수를 쓰는 곳을 순서대로 쓰면 ${cases.map((x) => `${labels[x.i]}·${labels[x.j]}`).join(", ")}이다. 증가량의 합은 차례로 ${list(cases.map((x) => x.count))}개이다. 범위에 드는 배치는 ${valid.map((x) => `${labels[x.i]}·${labels[x.j]}`).join(", ")}이다.`,
          "서로 다른 두 곳에 배수를 주는 후보를 일부 구하고 범위를 적용한다.",
          "두 배수를 같은 곳에 쓰거나 범위의 윗끝을 포함한다.",
        ),
        row(
          `범위에 든 배치의 비용은 ${valid.map((x) => eq(`${smaller[x.i]}\\times${costs[x.i]}+${larger[x.j]}\\times${costs[x.j]}`, x.cost)).join(", ")}점이다. 가장 작은 ${m(best.cost)}점은 작은 배수를 ${labels[best.i]}, 큰 배수를 ${labels[best.j]}에 쓸 때이다.`,
          "통과한 배치 한 가지 이상에서 장소별 비용을 계산한다.",
          "추가 장수가 가장 적은 배치를 비용 계산 없이 고른다.",
        ),
      ];
    },
  }),
  family({
    key: "restore-natural-base-with-seat-blocks",
    lesson: 4,
    difficulty: "심화상",
    title: "두 확대 행사에 공통으로 맞는 원래 좌석 수",
    insight:
      "각 행사에서 나온 좌석 수를 블록 배수로 복원하고 작은 행사 범위와 큰 행사 배치 조건을 차례로 적용한다.",
    prerequisites: [interval, openEnd, "e5-1-2-1-c2"],
    prompt:
      "원래 좌석 수의 $@t$배로 열면 작은 행사에 $@$석 이상 $@$석 미만을 놓고 $@$석씩 남김없이 나눈다. 원래 좌석 수의 $@t$배로 열면 큰 행사에 $@$석씩 남김없이 나눈다. 좌석 수는 모두 자연수이고 어림하지 않는다. 가능한 원래 좌석 수를 모두 구하시오.",
    editions: [
      [12, 37, 120, 9, 15, 18],
      [14, 55, 144, 14, 16, 24],
      [15, 50, 150, 12, 18, 18],
      [16, 64, 153, 8, 19, 38],
    ],
    answer: ([r, low, high, block, s, large]) =>
      `${list(range(1, high).filter((n) => n * r >= low * 10 && n * r < high * 10 && (n * r) % (block * 10) === 0 && (n * s) % (large * 10) === 0))}석`,
    explain([r, low, high, block, s, large]) {
      const small = range(
        Math.ceil(low / block),
        Math.ceil(high / block) - 1,
      ).map((i) => i * block);
      const originals = small
        .filter((v) => (v * 10) % r === 0)
        .map((v) => (v * 10) / r);
      const grown = originals.map((n) => n * s);
      const valid = originals.filter((_, i) => grown[i] % (large * 10) === 0);
      return [
        row(
          `작은 행사는 ${m(block)}석씩 남김없이 나누었으므로 그 수의 배수여야 한다. ${m(low)}석 이상이고 ${m(high)}석 미만인 배수는 ${list(small)}석이다.`,
          "작은 행사의 범위 안에서 블록 크기의 배수를 찾는다.",
          "작은 행사 좌석 수 자체의 범위를 원래 수에 적용한다.",
        ),
        row(
          `작은 행사 수에 열을 곱한 뒤 ${m(r)}로 나누면 원래 좌석 수이다. 나누어떨어지는 결과만 남기면 ${list(originals)}석이다.`,
          "작은 행사 수에서 원래 좌석 수를 되돌리는 식을 세운다.",
          "나누어떨어지지 않는 값을 반올림하여 원래 좌석에 넣는다.",
        ),
        row(
          `이 원래 수에 큰 행사의 배수 ${m(d(s))}를 곱하면 차례로 ${list(grown.map((v) => d(v)))}석이다. 이 중 큰 행사에서 ${m(large)}석씩 나누어떨어지는 값에 대응하는 원래 수는 ${list(valid)}석이다.`,
          "큰 행사의 한 가지 후보를 실제 계산해 나누어떨어지는지 살핀다.",
          "작은 행사에서 가능한 후보를 모두 답으로 쓴다.",
        ),
      ];
    },
  }),
];
