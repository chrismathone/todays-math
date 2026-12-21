import {
  family,
  label,
  labels,
  list,
  math,
  only,
  prerequisites as p,
  range,
  step,
  thousandth as d,
} from "./shared";

const scored = (v: number) => math(d(v));
const names = (v: readonly number[]) => labels(v);
const candidates = (v: readonly number[]) => list(v.map(d));
const letter = (i: number) => label(i);

export const comparisons = [
  family(2, {
    key: "entry-window",
    level: "하",
    title: "양 끝의 규칙이 다른 입장 점수",
    insight:
      "서로 다른 자릿수의 두 경계를 맞춰 한쪽의 동점만 허용하며 후보를 추린다.",
    prerequisites: [p.place, p.compareTenths],
    prompt:
      "전시 점수는 $@1$ 이상이고 $@2$ 미만이어야 한다. 제출된 점수는 $@3$, $@3$, $@3$, $@3$이다. 접수할 수 있는 점수를 작은 것부터 쓰고 양쪽 경계의 점수를 어떻게 처리했는지 설명하시오.",
    editions: [
      [3, 35, 299, 300, 349, 350],
      [7, 74, 740, 699, 700, 719],
      [12, 131, 1309, 1200, 1310, 1199],
      [20, 206, 2060, 2051, 1999, 2000],
    ],
    explain([a, b, ...values]) {
      const lo = 100 * a,
        hi = 10 * b;
      const afterLow = values.filter((v) => v >= lo);
      const possible = afterLow.filter((v) => v < hi).sort((x, y) => x - y);
      const answer = candidates(possible);
      return {
        answer,
        steps: [
          step(
            scored(lo),
            "소수 끝의 $0$은 수를 바꾸지 않는다. 셋째 자리까지 맞춘 두 경계는 " +
              scored(lo) +
              "와 " +
              scored(hi) +
              "이다.",
            "한쪽 경계만 셋째 자리까지 맞춘다.",
            "양쪽 경계와 접수 점수를 자리별로 나란히 놓는다.",
            "끝에 $0$이 더 많으면 더 큰 점수로 본다.",
          ),
          step(
            candidates(afterLow),
            "아래쪽 경계에서는 같은 점수를 받아 준다. " +
              scored(lo) +
              "보다 작은 점수를 빼면 " +
              candidates(afterLow) +
              "가 남는다.",
            "아래 경계의 동점 처리만 바르게 설명한다.",
            "경계의 앞에서 처음 다른 자리를 찾아 통과 여부를 판단한다.",
            "아래 경계와 같은 점수를 버린다.",
          ),
          step(
            answer,
            "위쪽 경계와 같은 점수는 받아 주지 않는다. 남은 후보에서 " +
              scored(hi) +
              "보다 작은 점수만 골라 작은 것부터 쓰면 " +
              answer +
              "이다.",
            "위쪽 경계의 동점 처리만 바르게 설명한다.",
            "두 경계 사이에 후보를 놓고 같은 값의 포함 여부를 표시한다.",
            "위쪽 경계와 같은 점수까지 넣는다.",
          ),
        ],
      };
    },
    solve([a, b, ...values]) {
      return candidates(
        [...values]
          .sort((x, y) => x - y)
          .filter((v) => v / 1000 >= a / 10 && v / 1000 < b / 100),
      );
    },
  }),
  family(2, {
    key: "single-wheel",
    level: "하",
    title: "백분의 일 자리 바퀴의 첫 통과",
    insight:
      "가려진 자리에서 처음으로 경계를 넘는 숫자를 고르되 그 자리가 같으면 뒤의 자리까지 읽는다.",
    prerequisites: [p.hundredth, p.thousandth],
    prompt:
      "번호판에 적힌 수는 $0.@\\square@$이며, 네모의 숫자는 $0$부터 $9$까지 고를 수 있다. 이 수가 $@3$보다 커지게 하는 가장 작은 네모의 숫자를 찾고 완성한 소수도 쓰시오. 바로 앞 숫자는 왜 안 되는지 설명하시오.",
    editions: [
      [3, 8, 345],
      [5, 2, 564],
      [7, 9, 710],
      [2, 0, 267],
    ],
    explain([first, last, cap]) {
      const capDigit = Math.floor(cap / 10) % 10;
      const equalMiddle = 100 * first + 10 * capDigit + last;
      const pick = capDigit + Number(equalMiddle <= cap);
      const result = 100 * first + 10 * pick + last;
      return {
        answer: math(pick) + ", " + scored(result),
        steps: [
          step(
            math(capDigit),
            "두 수의 자연수 부분과 소수 첫째 자리가 같다. 기준의 둘째 자리 숫자는 " +
              math(capDigit) +
              "이므로 이보다 작은 숫자를 쓰면 셋째 자리가 아무리 커도 기준보다 작다.",
            "비교할 첫 번째 자리를 찾는다.",
            "소수점 아래 자리를 맞춘 뒤 같은 앞부분을 가린다.",
            "셋째 자리부터 비교한다.",
          ),
          step(
            scored(equalMiddle),
            "네모에 기준과 같은 숫자를 쓰면 " +
              scored(equalMiddle) +
              "이다. 셋째 자리까지 비교하면 이 수는 " +
              scored(cap) +
              "보다 " +
              (equalMiddle > cap ? "크다." : "작거나 같다."),
            "둘째 자리가 같을 때 셋째 자리까지 비교한다.",
            "두 수를 소수 셋째 자리까지 맞추고 맨 끝의 숫자를 비교한다.",
            "둘째 자리까지 같으면 두 수가 같다고 본다.",
          ),
          step(
            scored(result),
            "따라서 통과하는 가장 작은 숫자는 " +
              math(pick) +
              "이고 완성한 수는 " +
              scored(result) +
              "이다. 바로 앞 숫자로 쓴 " +
              scored(result - 10) +
              "은 기준보다 크지 않다.",
            "통과하는 수를 찾으나 바로 앞 수를 확인하지 않는다.",
            "영부터 숫자를 올리며 처음으로 비교 조건이 성립하는 곳을 표시한다.",
            "기준과 같은 수를 통과시킨다.",
          ),
        ],
      };
    },
    solve([a, b, cap]) {
      const digit = range(0, 9).find((x) => 100 * a + 10 * x + b > cap)!;
      return math(digit) + ", " + scored(100 * a + 10 * digit + b);
    },
  }),
  family(2, {
    key: "masked-opponent",
    level: "중",
    title: "가려진 기록에 항상 이기는 점수",
    insight:
      "가려진 마지막 숫자의 두 끝값을 복원해 가능한 승리와 확실한 승리를 구별한다.",
    prerequisites: [p.thousandth, p.place],
    prompt:
      "결승 기준 점수는 $@2\\square$이고 네모는 소수 셋째 자리의 한 숫자이다. 네모에는 $@$부터 $@$까지 중 하나를 쓸 수 있다. 참가자 가, 나, 다의 점수는 $@3$, $@3$, $@3$이다. 점수가 기준보다 커야 이긴다. 기준 숫자가 무엇이든 이기는 참가자와, 기준 숫자에 따라 이길 때도 있고 지거나 비길 때도 있는 참가자를 각각 쓰시오.",
    editions: [
      [43, 2, 7, 438, 435, 431],
      [72, 1, 5, 721, 726, 723],
      [108, 4, 9, 1087, 1083, 1091],
      [65, 1, 4, 650, 654, 659],
    ],
    explain([base, a, b, ...scores]) {
      const min = base * 10 + a,
        max = base * 10 + b;
      const certain = scores.flatMap((v, i) => (v > max ? [i] : []));
      const possible = scores.flatMap((v, i) =>
        v > min && v <= max ? [i] : [],
      );
      const answer =
        names(certain) +
        "는 항상 이기고, " +
        names(possible) +
        "는 때에 따라 이긴다";
      return {
        answer,
        steps: [
          step(
            scored(min),
            "네모는 $0.001$ 자리이므로 가능한 가장 작은 기준은 " +
              scored(min) +
              "이고 가장 큰 기준은 " +
              scored(max) +
              "이다.",
            "가능한 기준의 두 끝 중 하나를 바르게 쓴다.",
            "허용되는 숫자를 하나씩 넣어 기준 점수를 작은 것부터 쓴다.",
            "가려진 숫자를 소수 둘째 자리에 놓는다.",
          ),
          step(
            names(certain),
            scores
              .map(
                (v, i) =>
                  letter(i) +
                  "의 " +
                  scored(v) +
                  "은 가장 큰 기준 " +
                  scored(max) +
                  "보다 " +
                  (v > max ? "크다." : "크지 않다."),
              )
              .join(" ") +
              " 따라서 늘 이기는 참가자는 " +
              names(certain) +
              "이다.",
            "가장 큰 기준을 검사해야 늘 이기는지 알 수 있음을 밝힌다.",
            "기준이 큰 경우부터 참가자 점수와 비교한다.",
            "가장 작은 기준보다 크면 늘 이긴다고 본다.",
          ),
          step(
            names(possible),
            "가장 큰 기준을 넘지 못한 참가자 중 가장 작은 기준 " +
              scored(min) +
              "보다 큰 점수는 " +
              candidates(possible.map((i) => scores[i])) +
              "이다. 이 점수의 참가자 " +
              names(possible) +
              "는 작은 기준에는 이기고 큰 기준에는 지거나 비긴다. 가장 작은 기준과 같거나 그보다 작으면 어느 경우에도 이길 수 없다.",
            "최소 기준과 비교하여 이길 수 있는 후보를 찾는다.",
            "가장 큰 기준과 가장 작은 기준으로 얻은 두 승자 명단을 비교한다.",
            "기준과 같은 점수를 이긴 것으로 센다.",
          ),
        ],
      };
    },
    solve([base, a, b, ...scores]) {
      const wins = scores.map(
        (v) => range(a, b).filter((digit) => v > 10 * base + digit).length,
      );
      return (
        names(wins.flatMap((w, i) => (w === b - a + 1 ? [i] : []))) +
        "는 항상 이기고, " +
        names(wins.flatMap((w, i) => (w > 0 && w < b - a + 1 ? [i] : []))) +
        "는 때에 따라 이긴다"
      );
    },
  }),
  family(2, {
    key: "quota-with-ties",
    level: "중",
    title: "동점자를 갈라놓지 않는 초대 기준",
    insight:
      "끝의 영을 맞춰 동점 묶음을 식별하고 인원 목표를 넘는 첫 묶음까지 포함해 기준을 선택한다.",
    prerequisites: [p.place, p.countCompare],
    prompt:
      "발표 점수는 $@2$, $@3$, $@3$, $@2$, $@1$이다. 기준 점수는 발표 점수 중 하나여야 하고, 기준 이상인 참가자가 모두 초대된다. 적어도 $@$명을 초대하되 초대 인원은 가장 적게 하려 한다. 기준 점수와 초대 인원을 구하고, 높은 점수부터 세었을 때 동점이 어떤 영향을 주는지 설명하시오.",
    editions: [
      [45, 440, 435, 44, 4, 2],
      [86, 870, 880, 87, 8, 2],
      [31, 319, 310, 34, 3, 3],
      [52, 520, 521, 53, 5, 3],
    ],
    explain([a, b, c, e, f, quota]) {
      const sorted = [10 * a, b, c, 10 * e, 100 * f].sort((x, y) => y - x);
      const cutoff = sorted[quota - 1];
      const actual = sorted.filter((v) => v >= cutoff).length;
      return {
        answer: scored(cutoff) + ", " + math(actual) + "명",
        steps: [
          step(
            candidates(sorted),
            "끝의 $0$을 붙여 셋째 자리까지 맞추고 자연수 부분부터 비교한다. 높은 점수부터 모두 쓰면 " +
              candidates(sorted) +
              "이다.",
            "자릿수가 다른 점수들을 같은 자리까지 맞춘다.",
            "천분의 일짜리 단위의 개수로 바꾸어 큰 것부터 놓는다.",
            "소수 자릿수의 개수가 많은 사람을 먼저 둔다.",
          ),
          step(
            scored(cutoff),
            "높은 점수부터 " +
              math(quota) +
              "번째 사람의 점수는 " +
              scored(cutoff) +
              "이다. 이 점수보다 더 높은 기준으로 정하면 이 사람을 빼고 세게 되어 인원이 모자란다.",
            "정해진 인원에 해당하는 순위를 바르게 찾는다.",
            "높은 점수 쪽에서 기준을 하나씩 낮추면서 초대 인원을 센다.",
            "사람이 아니라 서로 다른 점수의 개수로 순위를 센다.",
          ),
          step(
            math(actual),
            scored(cutoff) +
              "와 같은 점수를 가진 사람을 모두 포함해야 한다. 이 기준 이상에는 " +
              math(actual) +
              "명이 있으며, 더 낮은 기준은 초대 인원을 더 줄일 수 없다.",
            "동점자를 전부 넣어야 하는 이유를 설명한다.",
            "동점 묶음 전체를 초대에 넣고 실제 인원을 다시 센다.",
            "목표 인원에서 멈추고 같은 점수의 사람을 뺀다.",
          ),
        ],
      };
    },
    solve([a, b, c, e, f, quota]) {
      const all = [10 * a, b, c, 10 * e, 100 * f];
      const ranks = all.map((cutoff) => ({
        cutoff,
        count: all.filter((v) => v >= cutoff).length,
      }));
      const pick = ranks
        .filter((r) => r.count >= quota)
        .sort((x, y) => x.count - y.count)[0];
      return scored(pick.cutoff) + ", " + math(pick.count) + "명";
    },
  }),
  family(2, {
    key: "three-display-matching",
    level: "상",
    title: "세 방의 겹치는 점수 구간",
    insight:
      "셋째 자리까지 범위를 비교하고 한 번만 쓸 수 있는 배정 조건으로 후보를 연쇄 제거한다.",
    prerequisites: [p.place, p.pattern],
    prompt:
      "발표 점수 $@3$, $@3$, $@3$을 가, 나, 다 방에 하나씩 배정한다. 가 방은 $@2$ 이상 $@2$ 미만, 나 방은 $@2$ 초과 $@2$ 이하, 다 방은 $@3$ 이상인 점수만 받는다. 가, 나, 다 방에 배정되는 점수를 순서대로 쓰고 다른 배정이 불가능한 까닭을 설명하시오.",
    editions: [
      [454, 461, 469, 45, 47, 46, 47, 465],
      [723, 732, 739, 72, 74, 73, 74, 735],
      [1062, 1074, 1081, 106, 109, 107, 109, 1080],
      [332, 349, 350, 33, 35, 34, 35, 350],
    ],
    explain([a, b, c, loA, hiA, loB, hiB, loC]) {
      const values = [a, b, c];
      const A = values.filter((x) => 10 * loA <= x && x < 10 * hiA);
      const B = values.filter((x) => 10 * loB < x && x <= 10 * hiB);
      const C = values.filter((x) => loC <= x);
      const last = only(C),
        middle = only(B.filter((x) => x !== last));
      const first = only(A.filter((x) => x !== last && x !== middle));
      return {
        answer: candidates([first, middle, last]),
        steps: [
          step(
            candidates(A),
            "두 자리 경계의 끝에 $0$을 붙여 셋째 자리까지 맞춘다. 아래 끝의 포함 여부와 위 끝의 포함 여부를 따로 살피면 가 방의 후보는 " +
              candidates(A) +
              "이다.",
            "가 방의 두 끝에서 같은 값의 허용 여부를 구별한다.",
            "각 점수를 두 경계 사이에 놓고 같은 값을 따로 표시한다.",
            "미만이라고 적힌 위 경계의 점수를 받는다.",
          ),
          step(
            scored(last),
            "나 방은 " +
              candidates(B) +
              "가 가능하다. 다 방의 기준을 만족하는 것은 " +
              scored(last) +
              " 하나뿐이므로 이 점수를 다 방에 먼저 배정한다.",
            "나 또는 다 방 중 한 곳의 후보를 모두 찾는다.",
            "세 방에 맞는 점수를 모두 적고 후보가 하나인 방부터 표시한다.",
            "다 방이 허용한 점수를 나 방에도 쓴다.",
          ),
          step(
            scored(first),
            "다 방에 쓴 점수를 빼면 나 방에는 " +
              scored(middle) +
              "만 남는다. 두 방에서 이미 사용한 점수를 가 방의 후보에서 지우면 " +
              scored(first) +
              "만 남으므로 배정은 하나로 정해진다.",
            "이미 쓴 점수를 지워 남은 두 방 중 한 곳을 정한다.",
            "가능한 배정 순서를 써 두고 같은 점수가 두 번 나오는 줄을 지운다.",
            "각 방에서 점수를 따로 골라 같은 점수를 중복 사용한다.",
          ),
        ],
      };
    },
    solve([a, b, c, loA, hiA, loB, hiB, loC]) {
      const v = [a, b, c];
      return candidates(
        only(
          v.flatMap((x) =>
            v.flatMap((y) =>
              v
                .filter(
                  (z) =>
                    new Set([x, y, z]).size === 3 &&
                    loA <= x / 10 &&
                    x / 10 < hiA &&
                    loB < y / 10 &&
                    y / 10 <= hiB &&
                    loC <= z,
                )
                .map((z) => [x, y, z]),
            ),
          ),
        ),
      );
    },
  }),
  family(2, {
    key: "double-gate-count",
    level: "상",
    title: "두 반의 통과 인원으로 복원한 기준",
    insight:
      "같은 기준에서 엄격 비교와 동점 포함이 다르게 작용하므로 두 조건이 남긴 후보의 교집합을 찾는다.",
    prerequisites: [p.place, p.pattern],
    prompt:
      "가 반의 점수는 $@1$, $@2$, $@3$이고 나 반의 점수는 $@2$, $@3$, $@3$이다. 두 반의 공통 기준은 $@2$, $@2$, $@3$, $@3$ 중 하나이다. 가 반에서는 기준보다 높은 사람만 통과하여 $@$명이 통과했다. 나 반에서는 기준과 같거나 높은 사람이 통과하여 $@$명이 통과했다. 기준 점수를 구하고 한 반의 기록만으로 부족한 까닭을 설명하시오.",
    editions: [
      [3, 34, 362, 32, 340, 351, 33, 34, 345, 351, 1, 2],
      [6, 65, 672, 63, 644, 651, 63, 64, 645, 651, 2, 1],
      [8, 86, 879, 83, 868, 899, 83, 85, 864, 872, 1, 2],
      [11, 114, 1172, 112, 1140, 1151, 113, 114, 1145, 1151, 1, 2],
    ],
    explain([a, b, c, e, f, g, u, v, w, x, ca, cb]) {
      const A = [a * 100, b * 10, c],
        B = [e * 10, f, g];
      const checks = [u * 10, v * 10, w, x].map((s) => ({
        s,
        a: A.filter((j) => j > s).length,
        b: B.filter((j) => j >= s).length,
      }));
      const left = checks.filter((r) => r.a === ca),
        right = checks.filter((r) => r.b === cb);
      const answer = scored(only(left.filter((r) => right.includes(r))).s);
      return {
        answer,
        steps: [
          step(
            candidates(left.map((r) => r.s)),
            "가 반은 끝의 $0$을 맞추고 기준과 같은 점수를 빼고 센다. " +
              checks
                .map((r) => scored(r.s) + "일 때 " + math(r.a) + "명")
                .join(", ") +
              "이다. 가 반 기록에 맞는 기준은 " +
              candidates(left.map((r) => r.s)) +
              "이다.",
            "가 반의 동점 규칙으로 일부 후보의 인원을 맞게 센다.",
            "가 반 점수를 높은 것부터 놓고 기준과 같거나 낮은 사람을 제외한다.",
            "가 반에서도 기준과 같은 점수를 통과시킨다.",
          ),
          step(
            candidates(right.map((r) => r.s)),
            "나 반은 기준과 같은 점수도 포함한다. " +
              checks
                .map((r) => scored(r.s) + "일 때 " + math(r.b) + "명")
                .join(", ") +
              "이다. 나 반 기록에 맞는 기준은 " +
              candidates(right.map((r) => r.s)) +
              "이다.",
            "나 반의 동점 규칙으로 일부 후보의 인원을 맞게 센다.",
            "나 반 점수와 기준을 같은 소수 자리까지 맞춘 뒤 기준 이상인 사람을 표시한다.",
            "나 반에서도 같은 점수가 통과할 수 없다고 본다.",
          ),
          step(
            answer,
            "가 반의 기록만 맞는 기준과 나 반의 기록만 맞는 기준이 따로 있다. 두 후보 목록에 함께 남은 기준은 " +
              answer +
              " 하나이다.",
            "두 반의 기록을 함께 적용한다.",
            "한 기준에 대하여 두 반의 통과 인원을 짝지어 목표 인원과 확인한다.",
            "한 반에만 맞는 기준을 답에 넣는다.",
          ),
        ],
      };
    },
    solve([a, b, c, e, f, g, u, v, w, x, ca, cb]) {
      return scored(
        only(
          [10 * u, 10 * v, w, x].filter(
            (s) =>
              [a / 10, b / 100, c / 1000].filter((p) => p > s / 1000).length ===
                ca &&
              [e / 100, f / 1000, g / 1000].filter((p) => p >= s / 1000)
                .length === cb,
          ),
        ),
      );
    },
  }),
];
