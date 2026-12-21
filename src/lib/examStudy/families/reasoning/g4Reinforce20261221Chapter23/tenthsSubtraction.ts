import {
  family,
  list,
  math,
  only,
  prerequisites as p,
  step,
  tenth as d,
} from "./shared";

const n = (v: number) => math(d(v));
const ns = (v: readonly number[]) => list(v.map(d));
const sub = (a: number, b: number) => math(d(a) + "-" + d(b) + "=" + d(a - b));

export const tenthsSubtraction = [
  family(5, {
    key: "whole-stop-shortfall",
    level: "하",
    title: "다음 전시에 쓸 길이가 모자라는 때",
    insight:
      "처음 양에서 사용량을 정수 경계 앞뒤로 나누어 빼고 남은 양과 필요한 양을 비교한다.",
    prerequisites: [p.addTenth, p.wholeBorrow],
    prompt:
      "전시용 끈의 처음 길이는 $@1$이고 사용한 길이는 $@1$이다. 자연수 부분만큼을 먼저 제거한 뒤, 남은 사용량도 제거하였다. 제거를 끝낸 뒤 길이 $@1$의 다른 전시에 쓰려면 얼마가 모자라는지 구하고, 두 번의 제거에서 남는 길이를 각각 설명하시오.",
    editions: [
      [53, 27, 31],
      [64, 38, 34],
      [92, 45, 53],
      [71, 36, 42],
    ],
    explain([start, remove, need]) {
      const large = remove - (remove % 10);
      const left = start - large;
      const final = left - (remove % 10);
      return {
        answer: n(need - final),
        steps: [
          step(
            sub(start, large),
            "사용한 길이에서 자연수 부분은 " +
              n(large) +
              "이다. 먼저 이 길이를 제거하면 " +
              sub(start, large) +
              "이다.",
            "사용 길이의 자연수 부분을 뽑는다.",
            "처음의 자연수 부분에서 자연수만 뺀 뒤 소수 부분을 그대로 둔다.",
            "사용한 길이 전부를 첫 제거량으로 쓴다.",
          ),
          step(
            sub(left, remove % 10),
            "이어서 " +
              n(remove % 10) +
              "을 빼야 한다. 남은 $0.1$ 묶음이 모자라므로 자연수 부분의 $1$을 $0.1$ 열 개로 풀어 빼면 " +
              sub(left, remove % 10) +
              "이 남는다.",
            "두 번째에 제거하는 양을 바르게 구한다.",
            "남은 양을 모두 $0.1$ 단위로 나타내 뺀다.",
            "필요한 $0.1$이 모자라면 빼는 수의 자연수 부분을 푼다.",
          ),
          step(
            sub(need, final),
            "새 전시에 필요한 길이에서 남은 길이를 빼면 부족한 길이는 " +
              sub(need, final) +
              "이다.",
            "필요한 길이와 남은 길이를 비교한다.",
            "남은 길이에 $0.1$씩 더해 필요한 길이에 이를 때까지 몇 칸인지 센다.",
            "처음 길이와 새 전시의 길이를 비교한다.",
          ),
        ],
      };
    },
    solve([start, remove, need]) {
      return n(need + remove - start);
    },
  }),
  family(5, {
    key: "parallel-drains",
    level: "하",
    title: "두 수조에서 같은 양을 빼고도 남는 차",
    insight:
      "같은 양을 제거한 두 결과를 계산하고 공통 부분이 함께 사라져 차가 유지됨을 설명한다.",
    prerequisites: [p.addTenth, p.compare, p.wholeBorrow],
    prompt:
      "가 수조에는 $@1$, 나 수조에는 $@1$의 물이 있다. 두 수조에서 각각 $@1$씩 빼냈다. 두 수조에 남은 양을 가, 나 순서로 쓰고, 가에 더 많은 양이 처음과 나중에 각각 얼마인지 설명하시오.",
    editions: [
      [52, 44, 17],
      [61, 47, 28],
      [83, 58, 39],
      [74, 64, 15],
    ],
    explain([a, b, taken]) {
      return {
        answer:
          ns([a - taken, b - taken]) +
          ", 가의 초과량은 처음과 나중 모두 " +
          n(a - b),
        steps: [
          step(
            sub(a, taken),
            "가에서 뺄 때 소수 첫째 자리의 $0.1$ 개수가 모자란다. 자연수 부분의 $1$을 $0.1$ 열 개로 바꾸어 " +
              sub(a, taken) +
              "을 얻는다.",
            "가에서 빼야 할 양이나 받아내림 단위를 맞게 쓴다.",
            "가의 물을 $0.1$ 개수로 바꾸어 뺀다.",
            "가의 소수 부분 숫자가 더 작다는 이유로 두 뺄셈의 순서를 바꾼다.",
          ),
          step(
            sub(b, taken),
            "나에서도 같은 양을 빼므로 " +
              sub(b, taken) +
              "이 남는다. 처음에는 " +
              sub(a, b) +
              "만큼 가에 더 많았다.",
            "나의 남은 양이나 처음의 차 중 하나를 바르게 쓴다.",
            "나의 물을 $0.1$ 단위로 읽어 빼고, 두 처음 양의 사이를 센다.",
            "나에서는 가에서 남은 양을 다시 뺀다.",
          ),
          step(
            sub(a - taken, b - taken),
            "두 수조에서 처음부터 함께 있던 양 중 같은 만큼씩 덜어 냈으므로 가에만 더 있던 부분은 그대로 남는다. 실제 남은 양의 차도 " +
              sub(a - taken, b - taken) +
              "이다.",
            "두 수조의 차가 그대로라는 점을 확인한다.",
            "두 수조의 길이를 막대 두 개로 그려 같은 부분을 똑같이 지운다.",
            "각 수조에서 같은 양을 빼면 차에서도 그 양을 빼야 한다고 본다.",
          ),
        ],
      };
    },
    solve([a, b, taken]) {
      return (
        ns([a - taken, b - taken]) +
        ", 가의 초과량은 처음과 나중 모두 " +
        n(a - taken - (b - taken))
      );
    },
  }),
  family(5, {
    key: "borrow-and-reserve",
    level: "중",
    title: "받아내림을 쓰면서도 예비량이 남는 선택",
    insight:
      "받아내림이 생기는 후보와 남는 양이 기준 이상인 후보를 따로 구한 뒤 교차한다.",
    prerequisites: [p.place, p.compare, p.addTenth],
    prompt:
      "처음 양이 $@1$인 통에서 $@1$, $@1$, $@1$, $@1$ 중 한 양을 빼낸다. 자리를 맞춰 계산할 때 자연수 부분에서 소수 첫째 자리로 받아내림이 생겨야 하고, 남은 양은 $@1$ 이상이어야 한다. 빼낼 양을 모두 찾아 남는 양과 함께 쓰고, 빠진 선택이 없는 까닭을 설명하시오.",
    editions: [
      [64, 13, 17, 24, 28, 43],
      [72, 11, 14, 25, 21, 52],
      [85, 24, 29, 36, 35, 54],
      [56, 15, 18, 27, 25, 34],
    ],
    explain([start, a, b, c, e, reserve]) {
      const rows = [a, b, c, e];
      const borrow = rows.filter((x) => x % 10 > start % 10);
      const pass = borrow.filter((x) => start - x >= reserve);
      const answer = pass
        .map((x) => n(x) + "을 빼면 " + n(start - x))
        .join(", ");
      return {
        answer,
        steps: [
          step(
            ns(borrow),
            "처음 수의 소수 첫째 자리 숫자는 " +
              math(start % 10) +
              "이다. 이 자리에서 이보다 많은 $0.1$을 빼는 경우에만 자연수 부분에서 받아내린다. 따라서 일단 남는 후보는 " +
              ns(borrow) +
              "이다.",
            "소수 첫째 자리의 두 숫자를 비교한다.",
            "각 후보를 세로로 쓰고 소수 첫째 자리에서 바로 뺄 수 있는 줄을 지운다.",
            "전체 양이 크면 받아내림이 없다고 본다.",
          ),
          step(
            n(reserve),
            borrow
              .map(
                (x) =>
                  sub(start, x) +
                  "이므로 " +
                  n(reserve) +
                  " 이상이라는 조건에 " +
                  (start - x >= reserve ? "맞는다." : "맞지 않는다."),
              )
              .join(" "),
            "받아내림이 있는 후보 하나에서 남은 양을 맞게 계산한다.",
            "예비량을 제외하고 덜어 낼 수 있는 최대량을 먼저 구해 후보를 비교한다.",
            "빼낸 양을 예비량과 직접 비교한다.",
          ),
          step(
            n(pass[0]),
            "예비량 조건을 통과한 경우는 " +
              answer +
              "이다. 나머지는 첫째 자리에서 받아내리지 않거나 예비량이 남지 않으므로 제외한다.",
            "조건을 모두 만족하는 양을 찾는다.",
            "두 조건에 각각 표시한 뒤 두 표시가 모두 있는 줄만 남긴다.",
            "받아내림이 있으면 예비량이 모자라도 넣는다.",
          ),
        ],
      };
    },
    solve([start, ...conditions]) {
      const reserve = conditions.pop()!;
      return conditions
        .filter(
          (x) =>
            (start - x) % 10 > (start % 10) - (x % 10) && start - x >= reserve,
        )
        .map((x) => n(x) + "을 빼면 " + n(start - x))
        .join(", ");
    },
  }),
  family(5, {
    key: "unlabelled-two-bottles",
    level: "중",
    title: "표가 뒤섞인 두 병의 공통 사용량",
    insight:
      "두 대응을 만들어 각각 처음과 나중의 차를 구한 뒤 같은 양을 사용했다는 조건으로 기록을 복원한다.",
    prerequisites: [p.compare, p.addTenth, p.wholeBorrow],
    prompt:
      "가 병에는 처음 $@1$, 나 병에는 처음 $@1$이 들어 있었다. 두 병에서 같은 양을 덜어 냈다. 측정표에는 남은 양 $@1$, $@1$만 적혀 있고 이름이 지워졌다. 가, 나 순서로 남은 양과 각 병에서 덜어 낸 양을 구하고, 두 표를 바꾸어 붙일 수 없는 이유를 설명하시오.",
    editions: [
      [53, 61, 44, 36],
      [72, 64, 47, 55],
      [81, 59, 32, 54],
      [65, 78, 59, 46],
    ],
    explain([a, b, u, v]) {
      const options = [
        [u, v],
        [v, u],
      ];
      const [x, y] = only(options.filter(([x, y]) => a - x === b - y));
      return {
        answer: ns([x, y]) + ", 덜어 낸 양 " + n(a - x),
        steps: [
          step(
            n(u),
            "측정표 두 장과 병 두 개가 있으므로 가의 표를 " +
              n(u) +
              "로 정하면 나는 " +
              n(v) +
              "이다. 가가 " +
              n(v) +
              "인 경우에는 나가 " +
              n(u) +
              "이어야 한다.",
            "한 배정에서 다른 병의 표가 강제로 정해지는 까닭을 밝힌다.",
            "가 병에서 시작하여 가능한 표 두 장을 번갈아 붙인다.",
            "같은 표를 가와 나 모두에 붙인다.",
          ),
          step(
            sub(a, x),
            options
              .map(
                ([x, y]) =>
                  "남은 양이 가 " +
                  n(x) +
                  ", 나 " +
                  n(y) +
                  "라면 각각 덜어 낸 양은 " +
                  sub(a, x) +
                  ", " +
                  sub(b, y) +
                  "이다.",
              )
              .join(" "),
            "한 배정의 두 차를 모두 바르게 구한다.",
            "남은 양에서 같은 양만큼을 세어 올렸을 때 처음 양 두 개에 동시 도달하는지 확인한다.",
            "한 병의 처음 양에서 다른 병의 처음 양을 뺀다.",
          ),
          step(
            ns([x, y]),
            "두 차가 서로 같은 배정은 가, 나가 각각 " +
              ns([x, y]) +
              "인 경우뿐이다. 이때 공통으로 덜어 낸 양은 " +
              n(a - x) +
              "이다.",
            "사용량이 같은 배정을 남긴다.",
            "두 병의 처음 크기 순서는 같은 양을 빼도 유지됨을 이용해 배정하고 사용량을 확인한다.",
            "처음과 끝의 대소가 반대인 배정도 가능하다고 본다.",
          ),
        ],
      };
    },
    solve([a, b, u, v]) {
      const high = Math.max(u, v),
        low = Math.min(u, v);
      const x = a > b ? high : low;
      return ns([x, u + v - x]) + ", 덜어 낸 양 " + n(a - x);
    },
  }),
  family(5, {
    key: "sealed-pail-audit",
    level: "상",
    title: "이름이 사라진 세 통의 출고 검사",
    insight:
      "같은 사용량과 다른 한 통의 조건을 이용해 얼굴 없는 세 기록을 가능한 짝별로 좁힌다.",
    prerequisites: [p.addTenth, p.compare, p.pattern],
    prompt:
      "가, 나, 다 통에 들어 있던 양은 각각 $@1$, $@1$, $@1$이다. 작업자는 가와 나에서 서로 같은 양을 덜어 냈다. 다에서는 그 양보다 정확히 $@1$을 더 덜어 냈다. 이름이 지워진 세 잔량 표의 값은 $@1$, $@1$, $@1$이다. 가, 나, 다의 잔량과 가에서 덜어 낸 양을 구하시오.",
    editions: [
      [52, 61, 78, 6, 44, 35, 55],
      [81, 64, 77, 3, 42, 59, 52],
      [73, 81, 99, 4, 56, 70, 48],
      [94, 73, 85, 8, 54, 58, 75],
    ],
    explain([a, b, c, extra, u, v, w]) {
      const rows = [u, v, w].map((z) => {
        const remaining = [u, v, w]
          .filter((x) => x !== z)
          .sort((x, y) => (a > b ? y - x : x - y));
        return { z, x: remaining[0], y: remaining[1] };
      });
      const [r] = rows.filter(
        ({ x, y, z }) => a - x === b - y && c - z === a - x + extra,
      );
      const answer = ns([r.x, r.y, r.z]) + ", 가에서 " + n(a - r.x);
      return {
        answer,
        steps: [
          step(
            ns([u, v, w]),
            "다의 잔량은 표의 " +
              ns([u, v, w]) +
              " 중 하나이다. 다의 것을 고정하면 나머지 두 표는 가와 나에 붙는다. 가와 나는 같은 양을 덜었으므로 처음에 더 많았던 통에 더 큰 잔량을 붙여야 한다.",
            "가와 나의 처음 양과 잔량 순서가 같음을 밝힌다.",
            "가능한 표 배열을 적고 가와 나의 대소가 뒤집힌 줄을 먼저 지운다.",
            "같은 양을 덜면 가와 나 잔량이 같아진다고 본다.",
          ),
          step(
            sub(a, r.x),
            rows
              .map(
                ({ x, y, z }) =>
                  "잔량을 " +
                  ns([x, y, z]) +
                  "로 붙이면 세 사용량은 " +
                  sub(a, x) +
                  ", " +
                  sub(b, y) +
                  ", " +
                  sub(c, z) +
                  "이다.",
              )
              .join(" "),
            "배정 하나의 세 사용량을 계산한다.",
            "다의 사용량에서 추가량을 빼고 나머지 두 통에 적용했을 때 두 표가 정확히 남는지 본다.",
            "서로 다른 통의 처음 양과 끝 양을 연결해서 뺀다.",
          ),
          step(
            answer,
            "가와 나의 사용량이 같고 다의 사용량이 그보다 " +
              n(extra) +
              " 큰 배정은 하나뿐이다. 따라서 " +
              answer +
              "을 덜어 냈다.",
            "두 사용량 조건이 무엇인지 바르게 적용한다.",
            "가와 나의 같은 차 조건을 먼저 적용한 뒤 다의 추가량을 검사한다.",
            "세 통이 모두 같은 양을 썼는지만 검사한다.",
          ),
        ],
      };
    },
    solve([a, b, c, extra, ...v]) {
      const [x, y, z] = only(
        v.flatMap((x) =>
          v.flatMap((y) =>
            v
              .filter(
                (z) =>
                  new Set([x, y, z]).size === 3 &&
                  a - x === b - y &&
                  c - z === a - x + extra,
              )
              .map((z) => [x, y, z]),
          ),
        ),
      );
      return ns([x, y, z]) + ", 가에서 " + n(a - x);
    },
  }),
  family(5, {
    key: "two-checkpoint-cut-order",
    level: "상",
    title: "두 확인 시점에 맞춘 절단 순서",
    insight:
      "두 번째 잔량으로 앞의 두 절단 후보를 결정하고 첫 번째 잔량 조건으로 그 순서를 확정한다.",
    prerequisites: [p.addTenth, p.compare, p.pattern],
    prompt:
      "처음 길이 $@1$인 줄에서 $@1$, $@1$, $@1$의 세 조각을 각각 한 번씩 잘라 낸다. 첫 조각을 자른 직후 길이가 $@1$ 이상이어야 하고, 둘째 조각까지 자른 직후 길이는 정확히 $@1$이어야 한다. 세 조각을 자르는 순서를 구하고 다른 순서는 왜 안 되는지 설명하시오.",
    editions: [
      [85, 23, 38, 16, 60, 24],
      [93, 27, 41, 18, 63, 25],
      [101, 31, 44, 26, 66, 26],
      [94, 42, 29, 16, 61, 23],
    ],
    explain([start, a, b, c, first, second]) {
      const pairs = [
        [a, b],
        [a, c],
        [b, c],
      ];
      const pair = only(pairs.filter(([x, y]) => start - x - y === second));
      const x = only(pair.filter((v) => start - v >= first));
      const y = pair.find((v) => v !== x)!;
      const z = [a, b, c].find((v) => v !== x && v !== y)!;
      const answer = ns([x, y, z]);
      return {
        answer,
        steps: [
          step(
            sub(start, second),
            "두 번 자른 뒤 " +
              n(second) +
              "이 남으려면 앞의 두 조각을 합한 길이는 " +
              sub(start, second) +
              "이어야 한다. 따라서 첫 두 조각의 순서를 생각하기 전에 길이의 짝부터 고를 수 있다.",
            "처음과 둘째 시점의 차를 구한다.",
            "둘째 잔량에 두 조각을 도로 이어 처음 길이가 되는지 확인한다.",
            "둘째 잔량을 둘째 조각의 길이로 읽는다.",
          ),
          step(
            ns(pair),
            pairs
              .map(
                ([x, y]) =>
                  "두 조각이 " +
                  ns([x, y]) +
                  "이면 그 합은 " +
                  n(x + y) +
                  "이다.",
              )
              .join(" ") +
              " 끝 길이에 맞는 짝은 " +
              ns(pair) +
              "뿐이다.",
            "둘째 시점에 맞는 짝을 구한다.",
            "세 짝마다 처음 길이에서 두 조각을 차례로 빼서 둘째 잔량을 비교한다.",
            "한 조각을 두 번 쓰는 짝도 후보에 넣는다.",
          ),
          step(
            answer,
            n(x) +
              "부터 자르면 " +
              sub(start, x) +
              "으로 첫 기준을 지키지만 " +
              n(y) +
              "부터 자르면 " +
              sub(start, y) +
              "이어서 " +
              n(first) +
              "보다 작다. 그러므로 세 조각의 순서는 " +
              answer +
              "이다.",
            "첫 조각을 각각 잘라 본 두 잔량을 계산한다.",
            "첫 기준에 맞는 조각을 먼저 남긴 뒤 둘째 기준과 교차 확인한다.",
            "둘째 잔량이 맞는 두 순서를 모두 허용한다.",
          ),
        ],
      };
    },
    solve([start, ...input]) {
      const [first, second] = input.slice(3);
      const pieces = input.slice(0, 3);
      return ns(
        only(
          pieces.flatMap((x, i) =>
            pieces.flatMap((y, j) =>
              i !== j && start - x >= first && start - x - y === second
                ? [[x, y, pieces[3 - i - j]]]
                : [],
            ),
          ),
        ),
      );
    },
  }),
];
