import {
  add,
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
  pair,
  range,
  repeat,
  row,
  subtract,
} from "./shared";

export const smallRepeats = [
  family({
    key: "reserve-shortfall",
    lesson: 1,
    difficulty: "심화하",
    title: "예비 병에서 채워야 하는 양",
    insight:
      "같은 양의 두 전시용 묶음에서 각각 모자란 양만 구하고 합쳐 예비 병에 남을 양을 판단한다.",
    prerequisites: [subtract, add],
    prompt:
      "전시대 가와 나에 각각 $@t$ L씩 놓으려고 한다. 가에는 $@h$ L씩 $@$병, 나에는 $@h$ L씩 $@$병을 모두 붓는다. 두 전시대 모두 모자라는 양만 $@t$ L짜리 예비 병에서 정확히 채웠다. 예비 병에 남은 양을 구하고, 두 전시대에서 각각 얼마를 가져갔는지 설명하시오.",
    editions: [
      [18, 34, 4, 37, 4, 12],
      [24, 43, 5, 54, 4, 14],
      [30, 46, 6, 67, 4, 17],
      [26, 57, 4, 48, 5, 16],
    ],
    answer: ([target, a, n, b, k, reserve]) =>
      `${m(d(reserve * 10 - 2 * target * 10 + a * n + b * k, 2))} L`,
    explain([target, a, n, b, k, reserve]) {
      const first = a * n,
        second = b * k,
        gapA = target * 10 - first,
        gapB = target * 10 - second;
      return [
        row(
          `가에 먼저 부은 양은 ${mul(d(a, 2), n, d(first, 2))} L이다. 나에 먼저 부은 양은 ${mul(d(b, 2), k, d(second, 2))} L이다.`,
          "한 전시대에 먼저 부은 양만 바르게 구한다.",
          "한 병의 양을 그대로 전시대 전체의 양으로 본다.",
        ),
        row(
          `각각 목표에서 먼저 부은 양을 빼면 가의 부족량은 ${eq(`${d(target)}-${d(first, 2)}`, d(gapA, 2))} L이고 나의 부족량은 ${eq(`${d(target)}-${d(second, 2)}`, d(gapB, 2))} L이다.`,
          "두 곳의 부족량 중 하나를 구한다.",
          "두 전시대에서 처음 부은 양의 차를 부족량으로 쓴다.",
        ),
        row(
          `부족량을 더하면 ${eq(`${d(gapA, 2)}+${d(gapB, 2)}`, d(gapA + gapB, 2))} L이다. 예비 병에 남은 양은 ${eq(`${d(reserve)}-${d(gapA + gapB, 2)}`, d(reserve * 10 - gapA - gapB, 2))} L이다.`,
          "예비 병에서 두 부족량을 합쳐 빼야 함을 밝힌다.",
          "한 곳에 가져간 양만 예비 병에서 뺀다.",
        ),
      ];
    },
  }),
  family({
    key: "reversed-pump-record",
    lesson: 1,
    difficulty: "심화하",
    title: "두 버튼의 이름을 바꾸어 적은 표",
    insight:
      "두 설정의 공통 횟수만큼은 서로 바뀌어도 합이 같고, 남는 횟수에서만 단위량의 차가 누적됨을 이용한다.",
    prerequisites: [fixedSum, subtract],
    prompt:
      "펌프의 가 버튼을 누르면 한 번에 $@h$ L, 나 버튼을 누르면 한 번에 $@h$ L가 나온다. 작업자는 가 버튼을 $@$번, 나 버튼을 $@$번 눌렀다. 장부에는 두 버튼의 이름만 서로 바뀌어 적혔다. 장부대로 계산한 양과 실제 양 중 어느 쪽이 얼마만큼 큰지, 같은 횟수끼리 짝지어 설명하시오.",
    editions: [
      [27, 41, 9, 5],
      [56, 38, 8, 3],
      [18, 43, 9, 6],
      [65, 49, 11, 4],
    ],
    answer: ([a, b, n, k]) =>
      `${a > b ? "실제 양" : "장부의 양"}이 ${m(d(Math.abs(a * n + b * k - a * k - b * n), 2))} L 더 크다.`,
    explain([a, b, n, k]) {
      const per = Math.abs(a - b),
        extra = n - k;
      return [
        row(
          `두 기록에서 가 버튼과 나 버튼을 한 번씩 누른 것을 한 짝으로 세면 각각 ${m(k)}짝이다. 한 짝은 두 버튼에서 한 번씩 나온 양을 합하므로 두 기록에서 같다.`,
          "각 기록에 들어 있는 같은 짝을 찾는다.",
          "이름이 바뀐 두 버튼의 양을 모두 차이에 넣는다.",
        ),
        row(
          `짝을 빼면 실제 기록에는 가 버튼, 장부에는 나 버튼을 누른 것이 각각 ${eq(`${n}-${k}`, extra)}번 남는다. 남은 한 번의 양 차는 ${m(d(per, 2))} L이며 ${a > b ? "실제 양" : "장부의 양"}이 더 크다.`,
          "남는 횟수나 한 번의 차를 바르게 구한다.",
          "더 적게 누른 횟수를 차이의 횟수로 사용한다.",
        ),
        row(
          `따라서 ${a > b ? "실제 양" : "장부의 양"}이 ${mul(d(per, 2), extra, d(per * extra, 2))} L 더 크다.`,
          "한 번의 차를 남은 횟수만큼 모은다.",
          "두 버튼의 한 번 분량을 더한 값을 남은 횟수와 곱한다.",
        ),
      ];
    },
  }),
  family({
    key: "switch-count-by-replacements",
    lesson: 1,
    difficulty: "심화중",
    title: "합계로 복원하는 두 가지 붓기 횟수",
    insight:
      "모두 작은 양으로 부었다고 보아 기준 합계를 만든 다음 실제 초과량을 교체 한 번의 변화량으로 해석한다.",
    prerequisites: [subtract, divide],
    prompt:
      "냉각수는 한 번에 $@h$ L를 붓는 작은 국자나 $@h$ L를 붓는 큰 국자로만 부었다. 두 국자를 합해 $@$번 부었고 총 $@h$ L가 들어갔다. 작은 국자와 큰 국자를 각각 몇 번 썼는지, 모두 작은 국자였을 때와 비교하여 설명하시오.",
    editions: [
      [18, 27, 12, 261],
      [24, 39, 11, 324],
      [17, 34, 14, 357],
      [31, 45, 10, 394],
    ],
    answer: ([a, b, n, total]) => {
      const big = only(
        range(0, n).filter((k) => a * (n - k) + b * k === total),
      );
      return `작은 국자 ${m(n - big)}번, 큰 국자 ${m(big)}번`;
    },
    explain([a, b, n, total]) {
      const base = a * n,
        diff = b - a,
        more = total - base,
        big = more / diff;
      return [
        row(
          `모두 작은 국자로 부으면 ${mul(d(a, 2), n, d(base, 2))} L이다. 실제는 그보다 ${eq(`${d(total, 2)}-${d(base, 2)}`, d(more, 2))} L 많다.`,
          "모두 작은 국자로 부은 양을 구한다.",
          "실제 합계를 큰 국자의 양으로 바로 나눈다.",
        ),
        row(
          `작은 국자 한 번을 큰 국자 한 번으로 바꾸면 횟수는 그대로이고 ${eq(`${d(b, 2)}-${d(a, 2)}`, d(diff, 2))} L씩 늘어난다. 백분의 일 L를 단위로 세면 ${eq(`${more}\\div${diff}`, big)}번 바꾸어야 한다.`,
          "한 번 바꿀 때 늘어나는 양을 구한다.",
          "큰 국자 한 번의 전체 양을 증가량으로 사용한다.",
        ),
        row(
          `따라서 큰 국자는 ${m(big)}번, 작은 국자는 ${eq(`${n}-${big}`, n - big)}번이다. 각각 부은 양을 더하면 ${eq(`${d(a * (n - big), 2)}+${d(b * big, 2)}`, d(total, 2))} L로 기록과 같다. 한 번 바꿀 때마다 같은 양씩 늘어나므로 다른 횟수에서는 그 합이 나오지 않는다.`,
          "남은 횟수를 작은 국자의 횟수로 세거나 실제 합계를 확인한다.",
          "바꾼 횟수를 작은 국자의 횟수로 쓴다.",
        ),
      ];
    },
  }),
  family({
    key: "interrupted-spray-cycle",
    lesson: 1,
    difficulty: "심화중",
    title: "중간에서 멈춘 분사 순서",
    insight:
      "길이가 다른 세 번의 분사를 반복 묶음 하나로 잡고, 몫과 나머지로 멈춘 구간의 실제 분사량을 복원한다.",
    prerequisites: [repeat, "e3-2-2-3-c1"],
    prompt:
      "자동 분무기는 $@h$ L, $@h$ L, $@h$ L 순서로 한 번씩 분사한 다음 같은 순서를 처음부터 되풀이한다. 첫 양부터 시작해 모두 $@$번 분사하고 멈췄다. 마지막 두 번에 각각 얼마씩 분사했는지 순서대로 쓰고, 전체 분사량을 구하시오.",
    editions: [
      [18, 27, 14, 13],
      [24, 35, 19, 17],
      [31, 16, 23, 22],
      [47, 28, 37, 26],
    ],
    answer: ([a, b, c, n]) => {
      const pours = range(0, n - 1).map((i) => [a, b, c][i % 3]);
      return `${list(pours.slice(-2).map((v) => d(v, 2)))} L, 전체 ${m(
        d(
          pours.reduce((sum, v) => sum + v, 0),
          2,
        ),
      )} L`;
    },
    explain([a, b, c, n]) {
      const cycles = Math.floor(n / 3),
        rest = n % 3,
        group = a + b + c,
        extra = rest === 1 ? a : a + b;
      const last = rest === 1 ? [c, a] : [a, b];
      return [
        row(
          `세 번이 한 묶음이므로 한 묶음의 양은 ${eq(`${d(a, 2)}+${d(b, 2)}+${d(c, 2)}`, d(group, 2))} L이다. 분사 횟수는 ${eq(`3\\times${cycles}+${rest}`, n)}이므로 온전한 ${m(cycles)}묶음 뒤에 ${m(rest)}번이 더 이어진다.`,
          "반복 묶음을 찾고 한 묶음의 양이나 묶음 수를 구한다.",
          "매번 같은 양을 분사했다고 가정한다.",
        ),
        row(
          `묶음이 끝난 다음에는 처음 양부터 다시 분사한다. 마지막 두 번의 양은 순서대로 ${list(last.map((v) => d(v, 2)))} L이고, 온전한 묶음 다음에 분사한 양은 ${m(d(extra, 2))} L이다.`,
          "남은 분사에서 처음에 나오는 양을 찾는다.",
          "남은 분사를 묶음의 끝에서 거꾸로 센다.",
        ),
        row(
          `온전한 묶음의 양은 ${mul(d(group, 2), cycles, d(group * cycles, 2))} L이다. 여기에 묶음 뒤에 분사한 양을 더하면 ${eq(`${d(group * cycles, 2)}+${d(extra, 2)}`, d(group * cycles + extra, 2))} L이다.`,
          "온전한 묶음의 양을 바르게 구한다.",
          "나머지 횟수만큼 묶음 전체의 양을 더한다.",
        ),
      ];
    },
  }),
  family({
    key: "spaced-paint-pulses",
    lesson: 1,
    difficulty: "심화상",
    title: "연달아 누를 수 없는 색 분사 버튼",
    insight:
      "총량의 초과분에서 긴 분사 수를 복원하고 짧은 분사 사이와 양 끝 간격을 골라 서로 다른 순서를 센다.",
    prerequisites: [subtract, repeat, fixedSum],
    prompt:
      "색 분사기는 짧게 누르면 $@h$ L, 길게 누르면 $@h$ L를 뿌린다. 모두 $@$번 눌러 총 $@h$ L를 뿌린다. 기기를 보호하려고 긴 분사는 바로 이어서 할 수 없으며, 맨 처음이나 맨 끝의 긴 분사는 허용된다. 긴 분사는 몇 번이며 가능한 버튼 순서는 모두 몇 가지인지 설명하시오.",
    editions: [
      [21, 36, 6, 156],
      [17, 44, 7, 200],
      [26, 41, 8, 253],
      [32, 48, 9, 336],
    ],
    answer: ([a, b, n, total]) => {
      const found = new Map<number, number>();
      function visit(
        remaining: number,
        previousLong: boolean,
        amount: number,
        longs: number,
      ) {
        if (!remaining) {
          if (amount === total) found.set(longs, (found.get(longs) ?? 0) + 1);
          return;
        }
        visit(remaining - 1, false, amount + a, longs);
        if (!previousLong) visit(remaining - 1, true, amount + b, longs + 1);
      }
      visit(n, false, 0, 0);
      const [longs, count] = only([...found]);
      return `긴 분사 ${m(longs)}번, ${m(count)}가지`;
    },
    explain([a, b, n, total]) {
      const diff = b - a,
        base = n * a,
        excess = total - base,
        longs = excess / diff,
        short = n - longs,
        gaps = short + 1;
      const firsts = range(longs === 2 ? 1 : 2, gaps - (longs === 2 ? 1 : 1));
      const counts = firsts.map((p) =>
        longs === 2 ? gaps - p : (p - 1) * (gaps - p),
      );
      const totalCount = counts.reduce((sum, v) => sum + v, 0);
      return [
        row(
          `모두 짧으면 ${mul(d(a, 2), n, d(base, 2))} L이다. 길게 한 번 바꿀 때마다 ${m(d(diff, 2))} L씩 늘어난다. 백분의 일 L를 단위로 차이를 나누면 ${eq(`(${total}-${base})\\div${diff}`, longs)}이므로 긴 분사는 ${m(longs)}번뿐이다.`,
          "짧은 분사만 한 경우나 한 번을 바꿀 때의 차를 구한다.",
          "긴 분사 한 번의 양 전체를 차이의 단위로 사용한다.",
        ),
        row(
          `짧은 분사 ${m(short)}번을 놓으면 사이와 양 끝에 ${eq(`${short}+1`, gaps)}곳이 생긴다. 긴 분사끼리 이웃할 수 없으므로 긴 분사마다 서로 다른 자리를 고른다.`,
          "짧은 분사 사이에서만 자리를 찾고 양 끝을 빠뜨린다.",
          "한 자리에 긴 분사를 두 번 이어 놓는다.",
        ),
        row(
          `${longs === 2 ? "왼쪽에 있는 긴 분사" : "가운데에 있는 긴 분사"}의 자리를 왼쪽에서 ${list(firsts)}번째로 정하면 나머지 자리의 선택은 차례로 ${list(counts)}가지이다. ${longs === 2 ? "그보다 오른쪽 자리 하나를 고르면 되기 때문이다." : "그 자리 왼쪽과 오른쪽에서 하나씩 고르므로 양쪽의 자리 수를 곱한 것이다."} 각 순서는 이 기준 자리가 하나이므로 ${eq(counts.join("+"), totalCount)}가지이다.`,
          "한 기준 자리에 맞는 나머지 자리 수를 바르게 센다.",
          "같은 순서를 긴 분사를 고르는 순서에 따라 여러 번 센다.",
        ),
      ];
    },
  }),
  family({
    key: "fair-fill-with-ceiling",
    lesson: 1,
    difficulty: "심화상",
    title: "작은 통도 많이 채우는 나누어 붓기",
    insight:
      "두 통의 한도를 넘지 않는 횟수 짝을 좁히고, 두 통의 양 중 작은 값을 기준으로 비교한다.",
    prerequisites: [interval, compare, fixedSum],
    prompt:
      "빈 가 통에 한 번 부으면 $@h$ L, 빈 나 통에 한 번 부으면 $@h$ L씩 들어간다. 가는 최대 $@h$ L, 나는 최대 $@h$ L까지 담을 수 있다. 두 통에 합해 $@$번 정확히 붓는다. 물이 적게 든 쪽의 양을 가장 크게 하려면 가와 나에 각각 몇 번 붓고, 그때 적게 든 양은 얼마인지 설명하시오.",
    editions: [
      [34, 23, 119, 161, 9],
      [27, 41, 162, 156, 8],
      [46, 32, 167, 192, 7],
      [29, 47, 203, 190, 10],
    ],
    answer: ([a, b, ca, cb, n]) => {
      const fills = range(0, n)
        .map((k) => ({ k, left: a * k, right: b * (n - k) }))
        .filter((x) => x.left <= ca && x.right <= cb);
      const best = Math.max(...fills.map((x) => Math.min(x.left, x.right)));
      const { k } = only(
        fills.filter((x) => Math.min(x.left, x.right) === best),
      );
      return `가 ${m(k)}번, 나 ${m(n - k)}번, ${m(d(best, 2))} L`;
    },
    explain([a, b, ca, cb, n]) {
      const top = Math.floor(ca / a),
        bottom = n - Math.floor(cb / b),
        options = range(bottom, top);
      const scores = options.map((k) => Math.min(a * k, b * (n - k)));
      const best = Math.max(...scores),
        k = options[scores.indexOf(best)];
      return [
        row(
          `가는 ${m(top)}번이면 ${m(d(a * top, 2))} L, 한 번 더 부으면 ${m(d(a * (top + 1), 2))} L이다. 나는 ${m(n - bottom)}번이면 ${m(d(b * (n - bottom), 2))} L, 한 번 더 부으면 ${m(d(b * (n - bottom + 1), 2))} L이다. 각 통에서 앞의 횟수까지가 한도 안에 든다.`,
          "한 통의 최대 횟수를 앞뒤의 곱으로 확인한다.",
          "한도보다 큰 양을 만드는 횟수를 허용한다.",
        ),
        row(
          `전체 횟수가 ${m(n)}번이므로 가는 ${list(options)}번만 가능하다. 가와 나의 양을 순서쌍으로 쓰면 ${options.map((i) => pair(d(a * i, 2), d(b * (n - i), 2))).join(", ")} L로, 각 짝에서 적게 든 양은 차례로 ${list(scores.map((v) => d(v, 2)))} L이다.`,
          "한도를 지키는 후보 짝을 일부 바르게 구한다.",
          "가와 나의 횟수를 독립적으로 골라 전체 횟수를 바꾼다.",
        ),
        row(
          `적게 든 양 중 가장 큰 것은 ${m(d(best, 2))} L이다. 이때 가에 ${m(k)}번, 나에 ${m(n - k)}번 붓는다.`,
          "후보마다 적게 든 양끼리 비교해야 한다는 기준을 설명한다.",
          "한 통의 양만 최대가 되는 후보를 고른다.",
        ),
      ];
    },
  }),
];
