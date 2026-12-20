import {
  credit,
  d,
  div,
  exact,
  family,
  floor,
  hundred,
  list,
  m,
  only,
  proof,
  range,
  requireCondition,
  rounded,
  solution,
  ten,
  times,
  u,
} from "./shared";

const shown = (a: number, b: number) => d(rounded(a, b)).toFixed(1);
const cut = (a: number, b: number, places: number) => {
  const scale = 10 ** places;
  return d(floor(a * scale, b), scale).toFixed(places);
};
const exactReport = (ok: boolean) => (ok ? "충족" : "미충족");
const places = [
  "일의 자리",
  "소수 첫째 자리",
  "소수 둘째 자리",
  "소수 셋째 자리",
];

export const roundedQuotient = [
  family(4, {
    key: "display-pass-boundary",
    title: "화면의 합격 표시와 실제 물 흐름",
    difficulty: "심화하",
    insight:
      "몫의 반올림값과 실제 몫을 구별하고, 실제 기준은 기준 유량에 시간을 곱한 양의 경계로 판정한다.",
    prerequisites: ["e6-2-2-2-c2", "e5-2-1-1-c1"],
    prompt:
      "펌프가 $@$분 동안 물 $@$리터를 보냈습니다. 화면에는 한 분에 보낸 평균 양을 소수 첫째 자리까지 반올림해 표시합니다. 검사 기준은 실제 평균이 한 분에 $@$리터 이상인 것입니다. 화면에 표시된 값을 구하고, 화면의 값만 보고 판단할 때와 실제 기준으로 판단할 때 각각 기준을 충족하는지 풀이와 함께 쓰시오.",
    editions: [
      [2, 4.98, 2.5],
      [4.2, 13.83, 3.3],
      [4, 9.32, 2.3],
      [4.8, 16.32, 3.5],
    ],
    explain([time, water, limit]) {
      const a = hundred(water),
        b = hundred(time),
        display = shown(a, b);
      const target = d(ten(limit) * hundred(time), 1000);
      const screen = exactReport(ten(Number(display)) >= ten(limit)),
        real = exactReport(10 * a >= ten(limit) * b);
      return solution(
        `표시 ${u(display, "리터")}, 화면 ${screen}, 실제 ${real}`,
        credit(
          `한 분의 평균은 전체 양을 시간으로 나눈 값이다. 두 수를 각각 백 배 하여 ${m(`${a}\\div${b}`)}를 계산하면 몫은 소수 둘째 자리까지 ${m(cut(a, b, 2))}이다. 이 자리의 숫자를 보고 반올림하면 ${u(display, "리터")}이다.`,
          "평균을 구하는 나눗셈은 세웠으나 반올림할 자리까지 계산하지 않았다.",
          "평균이 가까운 두 소수 첫째 자리 눈금 사이의 어느 쪽에 더 가까운지 확인한다.",
          "전체 물의 양부터 반올림한 뒤 시간으로 나눈다.",
        ),
        credit(
          `화면은 한 분에 ${u(display, "리터")}로 표시된다. 기준 ${u(limit, "리터")}는 같은 값도 포함하므로, 화면의 값으로 판단한 결과는 ${screen}이다.`,
          "화면의 값과 기준을 적었으나 같을 때의 판단을 빠뜨렸다.",
          "화면 표시와 기준을 수직선에 놓고 기준 왼쪽인지, 기준에 있거나 오른쪽인지를 비교한다.",
          "이상이므로 기준과 같은 값은 충족하지 않는다고 본다.",
        ),
        credit(
          `실제 기준에 맞으려면 주어진 시간에 적어도 ${times(limit, time, target)}의 결과인 ${u(target, "리터")}를 보내야 한다. 실제 양은 ${u(water, "리터")}이므로 실제 기준으로는 ${real}이다.`,
          "기준 유량을 시간에 맞는 전체 양으로 바꾸었으나 실제 값과 비교하지 않았다.",
          "평균을 반올림하지 않고 구해 기준과 직접 비교한다.",
          "화면의 어림값만으로 실제 평균도 반드시 같은 판단이 나온다고 생각한다.",
        ),
        `화면은 물의 양을 한 분을 기준으로 비교하기 쉽게 어림해 놓은 기록이다.`,
        `실제 유량이 기준에 가까운 경우라도 합격 여부는 전체 양을 기준 전체량과 정확히 비교하여 정한다.`,
      );
    },
    check([time, water, limit]) {
      const a = hundred(water),
        b = hundred(time),
        line = ten(limit);
      const q = rounded(a, b),
        display = d(q).toFixed(1);
      const screen = exactReport(q >= line),
        actual = exactReport(10 * a >= b * line);
      return proof(
        `표시 ${u(display, "리터")}, 화면 ${screen}, 실제 ${actual}`,
        [cut(a, b, 2), display],
        [limit, screen],
        [d(b * line, 1000), water, actual],
      );
    },
  }),
  family(4, {
    key: "least-precision-tolerance",
    title: "허용 오차를 지키는 가장 짧은 길이 기록",
    difficulty: "심화하",
    insight:
      "몫을 서로 다른 자리까지 각각 직접 반올림하고, 정확한 몫과의 차를 허용 오차에 대조한다.",
    prerequisites: ["e6-1-3-3-c2", "e5-2-1-6-c2"],
    prompt:
      "길이 $@$미터인 띠를 $@$조각으로 똑같이 잘랐습니다. 한 조각의 길이를 일의 자리, 소수 첫째 자리, 소수 둘째 자리 중 어느 한 자리까지 반올림해 기록할 수 있습니다. 실제 길이와 기록한 길이의 차가 $@$미터 이하가 되도록 하면서 소수점 아래 자릿수를 가장 적게 쓰려면 어느 자리까지 반올림해 얼마라고 적어야 하는지 구하시오.",
    editions: [
      [7.46, 4, 0.04],
      [16.08, 5, 0.02],
      [19.56, 6, 0.03],
      [18.72, 8, 0.35],
    ],
    explain([all, count, tolerance]) {
      const length = exact(hundred(all) * 10, count);
      const records = [1, 10, 100].map((scale) => rounded(length, 1000, scale));
      const errors = records.map((r, i) =>
        Math.abs(r * 10 ** (3 - i) - length),
      );
      const index = errors.findIndex((e) => e <= hundred(tolerance) * 10);
      requireCondition(index >= 0);
      const values = records.map((r, i) => d(r, 10 ** i).toFixed(i));
      return solution(
        `${places[index]}, ${u(values[index], "미터")}`,
        credit(
          `한 조각의 정확한 길이는 ${div(all, count, d(length, 1000))}에서 ${u(d(length, 1000), "미터")}이다. 이 길이를 기준으로 어림값의 오차를 알아본다.`,
          "전체 길이를 조각 수로 나누었으나 정확한 몫을 끝까지 구하지 않았다.",
          "조각 수를 곱해 전체 길이가 되는 한 조각의 길이를 구한다.",
          "나눗셈 전에 전체 길이부터 어림한다.",
        ),
        credit(
          `일의 자리, 소수 첫째 자리, 소수 둘째 자리까지 각각 바로 반올림한 결과를 미터 단위로 쓰면 ${list(values)}이다. 정확한 몫과 비교한 차는 차례로 ${list(errors.map((e) => d(e, 1000)))}미터이다.`,
          "반올림한 기록을 만들었으나 정확한 길이와의 차를 구하지 않았다.",
          "정확한 길이에서 각 자리까지의 앞뒤 눈금 중 가까운 곳을 찾고 그 거리를 잰다.",
          "한 번 반올림한 값을 다시 반올림해서 다른 자리의 값을 만든다.",
        ),
        credit(
          `차가 처음으로 ${u(tolerance, "미터")} 이하가 되는 것은 ${places[index]}까지 적은 ${u(values[index], "미터")}이다. ${index === 0 ? "일의 자리까지 적으면 소수점 아래를 쓰지 않아도 된다." : "앞서 살핀 더 적은 자릿수의 기록은 모두 허용 오차를 넘는다."}`,
          "허용 오차에 맞는 기록을 구했으나 가장 자릿수가 적은 것을 고르지 않았다.",
          "일의 자리부터 검사를 시작해 처음으로 차가 허용 범위에 든 자리에서 멈춘다.",
          "허용 오차에 들기만 하면 자릿수가 가장 많은 것을 고른다.",
        ),
        `저장하는 숫자의 길이가 달라지면 따라오는 오차도 달라지므로 기준은 언제나 자르기 전 길이에서 얻은 정확한 몫이다.`,
        `어느 자리를 고르더라도 이미 어림한 값을 다시 어림하지 않고 같은 정확한 길이에서 계산한다.`,
      );
    },
    check([all, count, tolerance]) {
      const a = hundred(all),
        maxError = hundred(tolerance),
        length = exact(10 * a, count);
      const values = range(0, 2).map((i) => {
        const base = 10 ** (2 - i),
          current = floor(a, count * base);
        const index =
          2 * (a - current * count * base) < count * base
            ? current
            : current + 1;
        return {
          i,
          text: d(index, 10 ** i).toFixed(i),
          error: Math.abs(index * base * count - a),
        };
      });
      const chosen = values.find(({ error }) => error <= count * maxError);
      requireCondition(chosen !== undefined);
      return proof(
        `${places[chosen.i]}, ${u(chosen.text, "미터")}`,
        div(all, count, d(length, 1000)),
        [
          list(values.map((v) => v.text)),
          list(values.map((v) => d(exact(10 * v.error, count), 1000))),
        ],
        [tolerance, chosen.text],
      );
    },
  }),
  family(4, {
    key: "rounded-difference-audit",
    title: "어림한 길이의 차와 실제 차의 어림",
    difficulty: "심화중",
    insight:
      "두 개의 정확한 몫에서 차를 구한 후 반올림하는 과정과, 몫마다 반올림한 뒤 차를 구하는 과정에서 생기는 차를 해석한다.",
    prerequisites: ["e6-1-3-3-c2", "e5-2-1-6-c2"],
    prompt:
      "가 작업실은 띠 $@$미터를 $@$개로, 나 작업실은 띠 $@$미터를 $@$개로 똑같이 나누었습니다. 한 조각의 길이는 가 작업실 것이 더 깁니다. 실제 한 조각 길이의 차를 소수 첫째 자리까지 반올림한 값과, 두 작업실의 한 조각 길이를 각각 소수 첫째 자리까지 반올림한 뒤 뺀 값을 구하여 비교하시오.",
    editions: [
      [9.4, 4, 8.96, 4],
      [13.2, 5, 10.16, 4],
      [14.2, 5, 10.2, 4],
      [16.28, 4, 10.14, 3],
    ],
    explain([a, n, b, k]) {
      const x = exact(hundred(a), n),
        y = exact(hundred(b), k),
        gap = x - y;
      const after = shown(gap, 100),
        shownA = shown(x, 100),
        shownB = shown(y, 100);
      const before = d(ten(Number(shownA)) - ten(Number(shownB))).toFixed(1);
      const comparison =
        after === before
          ? "같음"
          : Number(after) > Number(before)
            ? "실제 차의 어림이 더 큼"
            : "어림값끼리의 차가 더 큼";
      return solution(
        `${u(after, "미터")}, ${u(before, "미터")}, ${comparison}`,
        credit(
          `가의 정확한 한 조각 길이는 ${div(a, n, d(x, 100))}에서 ${u(d(x, 100), "미터")}이고, 나는 ${div(b, k, d(y, 100))}에서 ${u(d(y, 100), "미터")}이다.`,
          "두 나눗셈을 세웠으나 정확한 한 조각의 길이를 둘 다 구하지 않았다.",
          "각 후보 길이에 조각 수를 곱하면 그 방의 전체 길이가 되는지 확인한다.",
          "조각 수가 다를 수 있는데 전체 길이만 바로 뺀다.",
        ),
        credit(
          `정확한 길이를 먼저 빼면 차는 ${u(d(gap, 100), "미터")}이다. 이 차의 소수 둘째 자리 숫자를 보고 반올림하면 ${u(after, "미터")}이다.`,
          "차를 먼저 구했으나 지정된 자리까지 반올림하지 않았다.",
          "정확한 차를 소수 첫째 자리의 두 이웃 눈금에 대어 가까운 눈금을 고른다.",
          "두 길이를 먼저 반올림해서 실제 차라고 생각한다.",
        ),
        credit(
          `각 길이를 먼저 어림하면 가는 ${u(shownA, "미터")}, 나는 ${u(shownB, "미터")}로, 차가 ${u(before, "미터")}이다. 두 과정의 결과를 비교하면 ${comparison}이다.`,
          "두 어림값을 구했으나 차를 구해 첫 결과와 비교하지 않았다.",
          "두 길이에 생긴 어림의 오차를 모아 정확한 차가 어떻게 바뀌었는지를 계산한다.",
          "먼저 어림하든 나중에 어림하든 두 결과가 언제나 같다고 생각한다.",
        ),
        `두 방식에서 어림하는 대상이 다르다. 실제 차를 구할 때에는 각 조각의 길이를 아직 반올림하지 않는다.`,
        `먼저 어림하는 쪽에서는 각 조각의 길이가 조금씩 바뀌므로 그 차도 달라질 수 있다.`,
      );
    },
    check([a, n, b, k]) {
      const A = hundred(a),
        B = hundred(b),
        gap = A * k - B * n;
      requireCondition(gap > 0);
      const exactFirst = rounded(gap, 100 * n * k),
        shownA = rounded(A, 100 * n),
        shownB = rounded(B, 100 * k);
      const reportFirst = shownA - shownB;
      const comparison =
        exactFirst === reportFirst
          ? "같음"
          : exactFirst > reportFirst
            ? "실제 차의 어림이 더 큼"
            : "어림값끼리의 차가 더 큼";
      return proof(
        `${u(d(exactFirst).toFixed(1), "미터")}, ${u(d(reportFirst).toFixed(1), "미터")}, ${comparison}`,
        [div(a, n, d(exact(A, n), 100)), div(b, k, d(exact(B, k), 100))],
        [d(exact(gap, n * k), 100), d(exactFirst).toFixed(1)],
        [d(shownA).toFixed(1), d(shownB).toFixed(1), comparison],
      );
    },
  }),
  family(4, {
    key: "omitted-reading-report",
    title: "측정값 하나를 빼고 고친 평균 기록",
    difficulty: "심화중",
    insight:
      "한 측정을 빼면 합계와 개수가 함께 바뀐다는 점을 반영하고, 실제 평균 변화가 표시 자리에서도 드러나는지 본다.",
    prerequisites: ["e6-1-3-3-c2", "e5-2-6-1-c2"],
    prompt:
      "종이의 두께를 $@$번 재었고 잰 값의 합이 $@$밀리미터였습니다. 그중 $@$밀리미터로 잰 한 번은 종이 대신 보호 덮개를 잰 값이어서 제외합니다. 제외하기 전과 후의 평균을 각각 소수 첫째 자리까지 반올림하고, 화면에 나타나는 평균이 어느 방향으로 얼마만큼 바뀌는지 쓰시오.",
    editions: [
      [4, 7.34, 1.6],
      [5, 9.05, 2.08],
      [6, 12.63, 2.21],
      [5, 13.45, 2.1],
    ],
    explain([n, total, removed]) {
      const a = hundred(total),
        rest = a - hundred(removed),
        next = n - 1;
      const b = shown(a, 100 * n),
        c = shown(rest, 100 * next),
        delta = ten(Number(c)) - ten(Number(b));
      const change =
        delta === 0
          ? "변하지 않음"
          : `${u(d(Math.abs(delta)), "밀리미터")} ${delta > 0 ? "증가" : "감소"}`;
      return solution(
        `제외 전 ${u(b, "밀리미터")}, 제외 후 ${u(c, "밀리미터")}, ${change}`,
        credit(
          `처음에는 잰 값을 모두 사용한다. ${m(`${total}\\div${n}`)}의 몫을 소수 둘째 자리까지 쓰면 ${m(cut(a, 100 * n, 2))}이다. 소수 첫째 자리까지 반올림하면 ${u(b, "밀리미터")}이다.`,
          "처음 평균을 구하는 식은 세웠으나 표시할 값을 구하지 못했다.",
          "전체를 측정 횟수만큼 같은 몫으로 가른 다음 반올림한다.",
          "잰 값의 합부터 소수 첫째 자리까지 반올림한다.",
        ),
        credit(
          `덮개를 잰 값을 제외하면 합은 ${u(`${total}-${removed}=${d(rest, 100)}`, "밀리미터")}이고 횟수는 ${u(next, "번")}이다. 새 몫의 소수 둘째 자리까지는 ${m(cut(rest, 100 * next, 2))}이므로 반올림하면 ${u(c, "밀리미터")}이다.`,
          "측정값이나 횟수 중 하나는 바르게 고쳤으나 둘을 함께 고쳐 평균을 구하지 못했다.",
          "잘못 잰 한 번을 제외한 횟수로 정확한 합을 나누고 반올림한다.",
          "합계만 고친 뒤 처음과 같은 횟수로 나눈다.",
        ),
        credit(
          `표시할 두 값을 비교하면 ${change}이다. 화면에서 보이는 변화는 두 평균을 각각 반올림한 값의 차로 판단한다.`,
          "화면 값이 늘었는지 줄었는지는 맞혔으나 변화량을 구하지 못했다.",
          "화면의 두 값을 소수 첫째 자리 눈금에 놓고 이동한 방향과 칸 수를 본다.",
          "제외한 측정값을 곧 화면 평균의 변화량으로 생각한다.",
        ),
        `한 번을 빼면 자료의 개수와 전체 합계가 모두 바뀐다.`,
        `새 평균의 계산에는 덮개의 측정값도, 그 값을 잰 횟수도 들어가지 않는다.`,
      );
    },
    check([n, total, removed]) {
      const a = hundred(total),
        b = hundred(removed),
        next = n - 1;
      const x = rounded(a, n * 100),
        y = rounded(a - b, next * 100),
        diff = y - x;
      const change =
        diff === 0
          ? "변하지 않음"
          : `${u(d(Math.abs(diff)), "밀리미터")} ${diff > 0 ? "증가" : "감소"}`;
      return proof(
        `제외 전 ${u(d(x).toFixed(1), "밀리미터")}, 제외 후 ${u(d(y).toFixed(1), "밀리미터")}, ${change}`,
        [cut(a, n * 100, 2), d(x).toFixed(1)],
        [m(`${total}-${removed}=${d(a - b, 100)}`), next, d(y).toFixed(1)],
        change,
      );
    },
  }),
  family(4, {
    key: "two-rounded-records",
    title: "보충 전후의 반올림 기록으로 되찾은 처음 양",
    difficulty: "심화상",
    insight:
      "두 어림값의 경계를 포함 여부까지 전체량에 되돌리고, 보충량 차를 바로잡아 두 눈금 조건에 남는 값을 고른다.",
    prerequisites: ["e6-1-3-1-c2", "e5-2-1-6-c3", "e5-2-1-2-c3"],
    prompt:
      "처음 통에 든 용액을 $@$병에 똑같이 나누면 한 병의 양을 소수 첫째 자리까지 반올림한 값이 $@$리터입니다. 용액을 다 통에 되돌린 뒤 $@$리터를 보태고, 이번에는 $@$병에 똑같이 나누니 같은 방식으로 반올림한 값이 $@$리터였습니다. 처음 양은 $0.1$리터의 자연수 배일 때 처음 통에 든 양을 구하고 다른 양은 불가능한 이유를 설명하시오.",
    editions: [
      [3, 0.4, 0.9, 4, 0.6],
      [4, 0.5, 1.4, 5, 0.6],
      [4, 0.4, 0.8, 3, 0.7],
      [6, 0.4, 2.1, 5, 0.8],
    ],
    explain([n, x, added, k, y]) {
      const a = hundred(x),
        b = hundred(y),
        extra = hundred(added);
      const first = [(a - 5) * n, (a + 5) * n],
        second = [(b - 5) * k - extra, (b + 5) * k - extra];
      const interval = (bounds: number[]) =>
        `${u(d(bounds[0], 100), "리터")} 이상 ${u(d(bounds[1], 100), "리터")} 미만`;
      const candidates = (bounds: number[]) =>
        range(Math.ceil(bounds[0] / 10), Math.ceil(bounds[1] / 10) - 1);
      const ab = candidates(first),
        cd = candidates(second),
        found = only(ab.filter((v) => cd.includes(v)));
      return solution(
        u(d(found), "리터"),
        credit(
          `첫 기록이 ${u(x, "리터")}가 되려면 한 병의 실제 양은 ${interval([a - 5, a + 5])}이다. 아래쪽 경계는 올림되어 기록에 들어가지만 위쪽 경계는 다음 기록으로 올라간다. 병 수를 곱하면 처음 전체량은 ${interval(first)}이다.`,
          "반올림의 두 경계를 맞혔으나 전체량의 범위로 바꾸지 못했다.",
          "처음 기록에 해당하는 한 병의 두 한계에 각각 처음 병 수를 곱해 전체량을 비교한다.",
          "반올림할 수 있는 위쪽 경계도 첫 기록에 포함한다.",
        ),
        credit(
          `둘째 기록이 ${u(y, "리터")}가 되려면 한 병의 양은 ${interval([b - 5, b + 5])}이다. 양쪽에 둘째 병 수를 곱하고 보탠 ${u(added, "리터")}를 각각 빼면 처음 전체량은 ${interval(second)}이다.`,
          "둘째 기록의 범위를 구했으나 보태기 전의 범위로 되돌리지 않았다.",
          "가능한 처음 양마다 보탠 뒤 나눈 몫의 반올림 결과를 둘째 기록과 맞추어 본다.",
          "두 기록에 같은 병 수를 곱하거나 보탠 양을 한쪽 경계에서만 뺀다.",
        ),
        credit(
          `첫 범위의 눈금에 맞는 양은 리터 단위로 ${list(ab.map((v) => d(v)))}이고, 둘째 범위에서는 ${list(cd.map((v) => d(v)))}이다. 양쪽에 모두 든 수는 ${m(d(found))} 하나뿐이므로 처음 양은 ${u(d(found), "리터")}이다.`,
          "두 범위를 겹쳐 보았으나 눈금에 맞는 양을 확정하지 못했다.",
          "겹치는 범위의 두 경계를 먼저 구해 그 사이에 드는 소수 첫째 자리 눈금을 찾는다.",
          "둘 중 한 기록만 맞는 처음 양도 답에 넣는다.",
        ),
        `두 기록은 병 하나의 양을 어림해 보여 준 것이다. 같은 처음 양을 기준으로 각 기록이 허용하는 전체량을 따로 해석한다.`,
        `확인하면 ${u(d(found), "리터")}를 처음 병 수로 나눈 값과 보충한 뒤 둘째 병 수로 나눈 값이 각각 ${u(x, "리터")}, ${u(y, "리터")}로 반올림된다.`,
      );
    },
    check([n, x, extra, k, y]) {
      const cap = (ten(x) + 1) * n;
      const a = range(1, cap).filter((v) => rounded(v, n * 10) === ten(x));
      const b = range(1, (ten(y) + 1) * k).filter(
        (v) => rounded(v + ten(extra), k * 10) === ten(y),
      );
      const v = only(a.filter((i) => b.includes(i)));
      requireCondition(a.length > 1 && b.length > 1);
      const boundary = (record: number, count: number, remove: number) => [
        d((hundred(record) - 5) * count - hundred(remove), 100),
        d((hundred(record) + 5) * count - hundred(remove), 100),
      ];
      return proof(u(d(v), "리터"), boundary(x, n, 0), boundary(y, k, extra), [
        list(a.map((i) => d(i))),
        list(b.map((i) => d(i))),
        d(v),
      ]);
    },
  }),
  family(4, {
    key: "precision-for-strict-order",
    title: "세 실제 평균의 순서를 보이는 최소 자릿수",
    difficulty: "심화상",
    insight:
      "세 몫을 같은 단위로 비교해 정확한 순서를 세우고, 자리마다 반올림한 값을 대조하여 동률이 사라지는 최소 정밀도를 확정한다.",
    prerequisites: ["e6-1-3-3-c2", "e5-2-1-6-c2", "e6-2-1-2-c1"],
    prompt:
      "세 화분 모둠의 물 주기 기록입니다. 가는 $@$번에 모두 $@$리터, 나는 $@$번에 모두 $@$리터, 다는 $@$번에 모두 $@$리터를 주었습니다. 세 모둠이 한 번에 준 평균 양을 같은 자리까지 반올림해 표에 쓰되, 세 값이 서로 다르고 실제 평균의 크기 순서가 보여야 합니다. 일의 자리부터 소수 셋째 자리까지 중 어느 자리까지 반올림해야 소수점 아래 자릿수를 가장 적게 쓸 수 있는지와 가, 나, 다에 적을 값을 구하시오.",
    editions: [
      [4, 41, 3, 31, 5, 52],
      [5, 62, 6, 75, 4, 49],
      [3, 34, 4, 50, 4, 57],
      [20, 201, 19, 191, 10, 101],
    ],
    explain([n, a, k, b, z, c]) {
      const readings = [
        [a, n],
        [b, k],
        [c, z],
      ];
      const labels = ["가", "나", "다"];
      const order = [0, 1, 2].sort(
        (i, j) =>
          readings[i][0] * readings[j][1] - readings[j][0] * readings[i][1],
      );
      const common = n * k * z,
        numerators = readings.map(
          ([total, count]) => total * exact(common, count),
        );
      const table = range(0, 3).map((i) =>
        readings.map(([total, count]) =>
          d(rounded(total, count, 10 ** i), 10 ** i).toFixed(i),
        ),
      );
      const index = table.findIndex((row) => new Set(row).size === 3),
        final = table[index];
      requireCondition(index >= 0);
      const result = final
        .map((value, i) => `${labels[i]} ${u(value, "리터")}`)
        .join(", ");
      return solution(
        `${places[index]}, ${result}`,
        credit(
          `각 평균은 전체 물의 양을 준 횟수로 나눈 몫이다. 이 몫들을 분모가 모두 ${m(common)}인 분수로 나타내면 가, 나, 다의 분자는 차례로 ${list(numerators)}이다. 작은 평균부터 ${order.map((i) => labels[i]).join(", ")} 순이다.`,
          "세 평균의 나눗셈은 세웠으나 실제 크기 순서를 정하지 못했다.",
          "나눗셈을 이어 하여 숫자가 처음 달라지는 자리에서 세 몫의 크기를 비교한다.",
          "횟수를 무시하고 총량만 비교한다.",
        ),
        credit(
          `${places[index]}까지 적기 위해 필요한 다음 자리까지 몫을 읽으면 가, 나, 다는 각각 ${list(readings.map(([total, count]) => cut(total, count, index + 1)))}이다. 정확한 몫을 각 자리까지 직접 반올림하면, ${table
            .slice(0, index + 1)
            .map((row, i) => `${places[i]}에서는 ${list(row)}`)
            .join(", ")}가 된다.`,
          "세 어림값을 구했으나 더 적은 자릿수부터 차례로 확인하지 않았다.",
          "정확한 몫이 어느 두 반올림 경계 사이에 있는지 각각 조사한다.",
          "더 많은 자리까지 먼저 반올림한 결과를 한 자리씩 다시 반올림한다.",
        ),
        credit(
          `${places[index]}까지 나타내면 세 값이 모두 다르고 실제 크기 순서와 같다. ${index === 0 ? "이미 일의 자리까지로 충분하다." : "그보다 적은 자릿수에서는 같은 값이 나온 모둠이 있다."} 따라서 ${result}를 적는다.`,
          "세 값의 크기가 달라지는 자리를 찾았으나 모둠별 표시 값을 모두 쓰지 않았다.",
          "자리마다 값이 같은 묶음이 있는지 표시해 처음으로 세 모둠이 구별될 때 멈춘다.",
          "세 값 중 두 값만 구별되는 자리에서 검사를 끝낸다.",
        ),
        `정확한 크기 순서를 먼저 정해 두면 어림한 값의 순서가 세 모둠 모두를 구별하는지 확인할 수 있다.`,
        `같은 자리에서 직접 반올림하면 작은 실제 몫이 더 큰 어림값으로 바뀌어 순서가 뒤집히지는 않는다. 따라서 여기서는 값이 같아지는 경우만 없으면 된다.`,
      );
    },
    check([n, a, k, b, z, c]) {
      const readings = [
        [a, n],
        [b, k],
        [c, z],
      ];
      const labels = ["가", "나", "다"];
      const scores = [a * k * z, b * n * z, c * n * k];
      requireCondition(new Set(scores).size === 3);
      const fits = range(0, 3).map((i) => {
        const scale = 10 ** i;
        return readings.map(([total, count]) => {
          const base = floor(total * scale, count),
            remainder = total * scale - base * count;
          return base + Number(remainder * 2 >= count);
        });
      });
      const index = fits.findIndex((f) => new Set(f).size === 3);
      requireCondition(index >= 0);
      const texts = fits[index].map((v) => d(v, 10 ** index).toFixed(index));
      return proof(
        `${places[index]}, ${texts.map((value, i) => `${labels[i]} ${u(value, "리터")}`).join(", ")}`,
        [n * k * z, list(scores)],
        [
          list(readings.map(([total, count]) => cut(total, count, index + 1))),
          list(texts),
        ],
        [places[index], texts[0], texts[2]],
      );
    },
  }),
];
