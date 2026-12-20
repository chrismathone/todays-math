import {
  wholeAddition,
  balance,
  multiples,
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
  range,
  row,
  wholeDifference,
  whole,
} from "./shared";

export const smallMultipliers = [
  family({
    key: "exclude-training-stock",
    lesson: 3,
    difficulty: "심화하",
    title: "연습용을 빼고 뽑는 점검 카드",
    insight:
      "표시된 전체가 아니라 점검 대상만을 기준으로 삼고, 잘못 잡은 기준에서 얼마가 더 뽑히는지 설명한다.",
    prerequisites: [wholeDifference, divide],
    prompt:
      "카드 $@$장 중 $@$장은 연습용이라 점검 대상에서 뺀다. 점검 대상 카드의 $@t$배만큼을 뽑아 검토해야 하는데, 담당자는 잘못하여 연습용을 포함한 전체의 같은 소수 배만큼을 뽑았다. 바른 장수와 담당자가 더 뽑은 장수를 구하시오.",
    editions: [
      [90, 20, 3],
      [120, 30, 4],
      [160, 50, 7],
      [150, 40, 6],
    ],
    answer: ([n, x, r]) =>
      `바른 장수 ${m(((n - x) * r) / 10)}장, 더 뽑은 장수 ${m((x * r) / 10)}장`,
    explain([n, x, r]) {
      return [
        row(
          `연습용을 제외한 대상은 ${eq(`${n}-${x}`, n - x)}장이다. 소수 ${m(d(r))}배는 기준을 열 몫으로 나눈 것 중 ${m(r)}몫이다.`,
          "올바른 점검 대상의 장수를 구한다.",
          "연습용까지 점검 대상의 기준으로 삼는다.",
        ),
        row(
          `바르게 뽑을 장수는 ${eq(`(${n - x}\\div10)\\times${r}`, ((n - x) * r) / 10)}장이다. 잘못된 계산은 ${eq(`(${n}\\div10)\\times${r}`, (n * r) / 10)}장이다.`,
          "두 기준 중 하나에서 뽑은 장수를 바르게 구한다.",
          "배수에 해당하는 몫 수를 그대로 장수에 더한다.",
        ),
        row(
          `잘못된 계산에서 바른 장수를 빼면 ${eq(`${(n * r) / 10}-${((n - x) * r) / 10}`, (x * r) / 10)}장 더 뽑았다. 연습용 ${m(x)}장에도 같은 배수를 적용한 양이 차이다.`,
          "잘못된 기준이 더 커 뽑는 장수도 늘어남을 설명한다.",
          "연습용 장수 전체가 차이라고 한다.",
        ),
      ];
    },
  }),
  family({
    key: "transfer-to-new-box",
    lesson: 3,
    difficulty: "심화하",
    title: "옮긴 뒤 양쪽 상자의 수",
    insight:
      "주는 쪽의 원래 장수만 기준으로 옮긴 장수를 계산하고, 같은 장수가 한쪽에서 줄고 다른 쪽에서 늘어나는 효과를 반영한다.",
    prerequisites: [fixedSum, wholeDifference],
    prompt:
      "가 상자에 카드 $@$장, 나 상자에 $@$장이 있다. 가에 들어 있던 카드의 $@t$배만큼을 가에서 나로 옮겼다. 옮긴 뒤 어느 상자에 카드가 더 많으며 몇 장 더 많은지, 옮기기 전후의 두 장수를 구해 설명하시오.",
    editions: [
      [80, 30, 2],
      [70, 40, 4],
      [90, 40, 3],
      [110, 20, 4],
    ],
    answer: ([a, b, r]) => {
      const delta = a - b - (a * r) / 5;
      return `${delta > 0 ? "가" : "나"} 상자에 ${m(Math.abs(delta))}장 더 많다.`;
    },
    explain([a, b, r]) {
      const move = (a * r) / 10,
        first = a - move,
        second = b + move;
      return [
        row(
          `옮길 장수의 기준은 원래 가의 ${m(a)}장이다. 열 몫 가운데 ${m(r)}몫이므로 ${eq(`(${a}\\div10)\\times${r}`, move)}장을 옮긴다.`,
          "기준 장수 또는 열 몫 중 가져갈 몫 수를 바르게 찾는다.",
          "두 상자의 합을 기준으로 옮길 양을 구한다.",
        ),
        row(
          `가는 옮긴 양만큼 줄어서 ${eq(`${a}-${move}`, first)}장, 나는 그 양만큼 늘어서 ${eq(`${b}+${move}`, second)}장이다. 두 상자의 장수 합은 이동 전후에 같다.`,
          "옮긴 뒤 한 상자의 장수를 바르게 구한다.",
          "가에서 빼기만 하고 나에 더하지 않는다.",
        ),
        row(
          `두 수를 비교하면 ${first > second ? "가" : "나"} 상자에 ${eq(`${Math.max(first, second)}-${Math.min(first, second)}`, Math.abs(first - second))}장 더 많다.`,
          "옮긴 뒤의 수끼리 비교한다.",
          "옮기기 전의 차에서 옮긴 장수를 한 번만 뺀다.",
        ),
      ];
    },
  }),
  family({
    key: "restore-eligible-card-pile",
    lesson: 3,
    difficulty: "심화중",
    title: "두 작업자가 뽑은 차이에서 처음 장수 복원",
    insight:
      "같은 기준을 쓴 두 배수의 차이를 열 몫 단위로 읽어 한 몫과 전체를 차례로 복원한다.",
    prerequisites: [divide, wholeDifference],
    prompt:
      "같은 카드 묶음에서 가는 처음 장수의 $@t$배를, 나는 같은 처음 장수의 $@t$배를 따로 세어 기록했다. 각각 처음 장수를 기준으로 한 독립된 계산이며, 나의 기록이 가보다 $@$장 많다. 처음 장수와 두 사람이 각각 기록한 장수를 구하시오.",
    editions: [
      [2, 6, 28],
      [3, 8, 45],
      [4, 7, 36],
      [1, 9, 104],
    ],
    answer: ([a, b, gap]) => {
      const n = only(
        range(10, gap * 10).filter(
          (n) =>
            n * (b - a) === 10 * gap &&
            (n * a) % 10 === 0 &&
            (n * b) % 10 === 0,
        ),
      );
      return `처음 ${m(n)}장, 가 ${m((n * a) / 10)}장, 나 ${m((n * b) / 10)}장`;
    },
    explain([a, b, gap]) {
      const parts = b - a,
        one = gap / parts;
      return [
        row(
          `가와 나는 같은 전체를 열 등분해 가는 ${m(a)}몫, 나는 ${m(b)}몫을 세었다. 장수의 차 ${m(gap)}장은 ${eq(`${b}-${a}`, parts)}몫이다.`,
          "두 사람이 사용한 몫 수의 차를 구한다.",
          "장수의 차를 전체 또는 어느 한 사람의 기록으로 본다.",
        ),
        row(
          `한 몫은 ${eq(`${gap}\\div${parts}`, one)}장이고 처음 장수는 이런 몫이 열 개이므로 ${mul(one, 10)}장이다.`,
          "한 몫의 장수를 바르게 구한다.",
          "한 몫을 복원하고도 이를 처음 전체 장수로 쓴다.",
        ),
        row(
          `가의 기록은 ${mul(one, a)}장이고 나의 기록은 ${mul(one, b)}장이다. 차는 ${eq(`${one * b}-${one * a}`, gap)}장이며, 한 몫이 한 가지로 정해져 다른 처음 장수가 나올 수 없다.`,
          "복원한 전체에서 한 사람의 기록을 계산하거나 차를 검산한다.",
          "서로 다른 전체에서 두 사람의 기록을 구한다.",
        ),
      ];
    },
  }),
  family({
    key: "two-ways-of-taking-batches",
    lesson: 3,
    difficulty: "심화중",
    title: "가려 뽑은 묶음과 한꺼번에 뽑은 묶음",
    insight:
      "기준을 하나로 묶으면 낮은 배수가 큰 묶음에도 적용되는 양의 손익을 비교한다.",
    prerequisites: [wholeAddition, wholeDifference, balance],
    prompt:
      "가 상자에는 신청서 $@$장, 나 상자에는 $@$장이 있다. 가 방식은 가에서 $@t$배, 나에서 $@t$배를 뽑는다. 나 방식은 두 상자를 합쳐 전체의 $@t$배를 뽑는다. 두 방식 중 어느 쪽에서 몇 장 더 뽑는지 구하고, 두 상자에서 생기는 차이를 따로 설명하시오.",
    editions: [
      [60, 30, 7, 2, 5],
      [40, 80, 6, 2, 4],
      [90, 40, 8, 1, 5],
      [30, 70, 9, 4, 6],
    ],
    answer: ([a, b, r, s, t]) => {
      const diff = (a * r + b * s - (a + b) * t) / 10;
      return `${diff > 0 ? "가" : "나"} 방식에서 ${m(Math.abs(diff))}장 더 뽑는다.`;
    },
    explain([a, b, r, s, t]) {
      const plus = (a * (r - t)) / 10,
        minus = (b * (t - s)) / 10,
        delta = plus - minus;
      return [
        row(
          `나 방식에서 전체에 ${m(d(t))}배를 적용하는 것은 두 상자에 각각 같은 배수를 적용해 합친 것과 같다. 두 상자 몫은 ${mul(a, d(t), (a * t) / 10)}장과 ${mul(b, d(t), (b * t) / 10)}장이다.`,
          "나 방식에 해당하는 어느 한 상자의 몫을 찾는다.",
          "나 방식의 배수를 두 상자 중 한 곳에만 적용한다.",
        ),
        row(
          `가 방식의 가 상자에서는 ${mul(a, d(r - t), plus)}장 더 뽑지만 나 상자에서는 ${mul(b, d(t - s), minus)}장 덜 뽑는다. 이는 각 상자의 장수에 두 방식의 배수 차를 곱한 값이다.`,
          "한 상자에서 배수 차에 해당하는 장수를 구한다.",
          "배수의 차만 비교하고 각 상자의 장수를 반영하지 않는다.",
        ),
        row(
          `늘어난 부분과 줄어든 부분을 서로 없애면 ${delta > 0 ? "가" : "나"} 방식에서 ${eq(`${Math.max(plus, minus)}-${Math.min(plus, minus)}`, Math.abs(delta))}장 더 뽑는다.`,
          "두 상자의 차가 반대 방향이므로 그 크기를 뺀다.",
          "늘어난 장수와 줄어든 장수를 더해 최종 차로 쓴다.",
        ),
      ];
    },
  }),
  family({
    key: "whole-stacks-sample-window",
    lesson: 3,
    difficulty: "심화상",
    title: "두 표본을 모두 온전한 묶음으로 보내기",
    insight:
      "각 표본에 필요한 원본 배수를 묶음 단위에서 먼저 찾고 두 조건과 시작 장수 범위를 교차시킨다.",
    prerequisites: [multiples, interval, whole],
    prompt:
      "한 종류의 카드가 $@$장 이상 $@$장 이하 있다. 같은 원본 장수의 $@t$배를 따로 세어 첫 기관에, $@t$배를 또 따로 세어 둘째 기관에 보낸다. 첫 기관 것은 $@$장씩, 둘째 기관 것은 $@$장씩 남김없이 묶으며 두 몫을 어림하지 않는다. 가능한 원본 장수를 모두 구하시오.",
    editions: [
      [41, 125, 3, 4, 6, 5],
      [30, 210, 4, 3, 5, 6],
      [35, 125, 6, 5, 9, 4],
      [25, 250, 5, 2, 4, 3],
    ],
    answer: ([low, high, r, s, a, b]) =>
      `${list(range(low, high).filter((n) => (n * r) % (10 * a) === 0 && (n * s) % (10 * b) === 0))}장`,
    explain([low, high, r, s, a, b]) {
      const stepA = range(1, 10 * a).find((n) => (n * r) % (10 * a) === 0)!;
      const stepB = range(1, 10 * b).find((n) => (n * s) % (10 * b) === 0)!;
      const first = range(Math.ceil(low / stepA), Math.floor(high / stepA)).map(
        (i) => i * stepA,
      );
      const second = range(
        Math.ceil(low / stepB),
        Math.floor(high / stepB),
      ).map((i) => i * stepB);
      const both = first.filter((n) => second.includes(n));
      return [
        row(
          `첫 몫에서 한 묶음은 ${m(a)}장이다. 원본을 열 몫으로 읽으면 원본 장수에 ${m(r)}을 곱한 수가 ${m(10 * a)}의 배수여야 한다. 이 곱 조건을 처음 만족하는 원본은 ${m(stepA)}장이고, 그 배수는 첫 묶음 조건을 만족한다. 그 배수에 남는 수를 더하면 그 나머지도 조건을 만족해야 하는데, 가장 작은 양보다 작은 남는 수에는 그런 경우가 없다. 범위에 드는 것은 ${list(first)}장이다.`,
          "첫 몫을 원본 장수와 묶음 크기의 조건으로 바꾼다.",
          "원본 장수만 첫 묶음의 크기로 나누어떨어지는지 확인한다.",
        ),
        row(
          `둘째 몫도 ${m(s)}을 곱한 수가 ${m(10 * b)}의 배수여야 한다. 원본의 가장 작은 단위는 ${m(stepB)}장이고, 주어진 범위에 있는 그 배수는 ${list(second)}장이다.`,
          "둘째 몫에서도 곱한 수가 나누어떨어져야 함을 밝힌다.",
          "둘째 몫을 첫 몫을 보내고 남은 장수에서 구한다.",
        ),
        row(
          `두 목록에 함께 있는 원본은 ${list(both)}장이다. 나머지는 한 곳 이상에서 낱장이 남거나 정확한 장수가 되지 않으므로 보낼 수 없다.`,
          "두 목록에 함께 있는 장수를 한 가지 이상 찾는다.",
          "두 조건 중 하나만 만족한 원본도 답에 넣는다.",
        ),
      ];
    },
  }),
  family({
    key: "limited-switching-in-three-crates",
    lesson: 3,
    difficulty: "심화상",
    title: "상자별 점검 방식을 바꾸는 두 방법",
    insight:
      "모두 낮은 배수일 때를 기준으로 추가 장수를 계산하고, 각 상자의 교체량과 교체 개수 제한을 동시에 적용한다.",
    prerequisites: [wholeAddition, interval, wholeDifference],
    prompt:
      "가·나·다 상자에 각각 $@$, $@$, $@$장이 있다. 각 상자의 점검량은 그 상자 장수의 $@t$배 또는 $@t$배이다. 높은 배수는 적어도 한 상자, 많아야 두 상자에만 쓴다. 세 상자에서 점검하는 수가 합해 $@$장이 되게 하는 상자 선택을 모두 구하시오.",
    editions: [
      [30, 50, 80, 2, 4, 48],
      [40, 70, 110, 3, 5, 80],
      [20, 60, 80, 1, 4, 46],
      [50, 90, 140, 2, 5, 125],
    ],
    answer: ([a, b, c, r, s, target]) => {
      const labels = ["가", "나", "다"];
      return range(1, 6)
        .filter(
          (mask) =>
            [a, b, c].reduce(
              (sum, v, i) => sum + v * (mask & (1 << i) ? s : r),
              0,
            ) ===
            target * 10,
        )
        .map((mask) => labels.filter((_, i) => mask & (1 << i)).join("와 "))
        .join(" 또는 ");
    },
    explain([a, b, c, r, s, target]) {
      const base = ((a + b + c) * r) / 10,
        lift = [a, b, c].map((v) => (v * (s - r)) / 10),
        wanted = target - base;
      const choices = [
        ["가", lift[0]],
        ["나", lift[1]],
        ["다", lift[2]],
        ["가와 나", lift[0] + lift[1]],
        ["가와 다", lift[0] + lift[2]],
        ["나와 다", lift[1] + lift[2]],
      ] as const;
      return [
        row(
          `모두 낮은 배수로 점검하면 세 상자의 점검량은 ${list([a, b, c].map((v) => (v * r) / 10))}장이다. 합은 ${m(base)}장이므로 목표까지 ${eq(`${target}-${base}`, wanted)}장이 더 필요하다.`,
          "각 상자의 낮은 점검량 또는 그 합을 구한다.",
          "총 장수에 높은 배수를 곱해 기준으로 삼는다.",
        ),
        row(
          `높은 배수로 바꿀 때 각 상자의 장수에 배수의 차 ${m(d(s - r))}를 곱한다. 가·나·다에서 늘어나는 장수는 각각 ${list(lift)}장이다. 두 상자를 고르면 가와 나, 가와 다, 나와 다 순서로 ${list([lift[0] + lift[1], lift[0] + lift[2], lift[1] + lift[2]])}장이 늘어난다.`,
          "높은 배수를 쓰는 상자 하나에서 변화량을 구한다.",
          "두 상자를 골랐을 때 늘어난 양을 차로 계산한다.",
        ),
        row(
          `한 상자와 두 상자 선택의 증가량 목록에서 ${m(wanted)}장인 선택은 ${choices
            .filter(([, count]) => count === wanted)
            .map(([label]) => label)
            .join(
              " 또는 ",
            )}이다. 세 상자를 모두 바꾸는 방법은 조건에서 제외되므로 이 밖에 더 확인할 경우는 없다.`,
          "조건에 맞는 선택 중 하나를 구한다.",
          "늘어난 장수가 다른 경우도 허용한다.",
        ),
      ];
    },
  }),
];
