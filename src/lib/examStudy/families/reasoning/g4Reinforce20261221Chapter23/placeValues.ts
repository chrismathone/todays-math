import {
  family,
  list,
  math,
  only,
  prerequisites as p,
  range,
  step,
  thousandth as d,
} from "./shared";

const n = (v: number) => math(d(v));
const digits = (v: number) => [...String(v).padStart(3, "0")].map(Number);
const code = (a: number, b: number, c: number) => 100 * a + 10 * b + c;

export const placeValues = [
  family(1, {
    key: "single-place-revision",
    level: "하",
    title: "한 자리 입력을 고쳐 바뀐 양",
    insight:
      "두 수에서 다른 자리만 찾아 그 자리의 단위를 읽고, 숫자 차이를 실제로 변한 양으로 해석한다.",
    prerequisites: [p.readTenths, p.compareTenths],
    prompt:
      "계기에는 처음에 $@3$이 표시되었다. 한 자리의 숫자만 고친 뒤에는 $@3$이 표시되었다. 바뀐 자리의 이름을 쓰고, 그 자리의 단위가 몇 개 늘거나 줄었는지와 실제로 바뀐 양을 설명하시오.",
    editions: [
      [1343, 1373],
      [727, 427],
      [565, 569],
      [1909, 1900],
    ],
    explain([before, after]) {
      const old = digits(before % 1000);
      const next = digits(after % 1000);
      const index = only([0, 1, 2].filter((i) => old[i] !== next[i]));
      const place = ["소수 첫째 자리", "소수 둘째 자리", "소수 셋째 자리"][
        index
      ];
      const unit = [100, 10, 1][index];
      const count = Math.abs(next[index] - old[index]);
      const move = next[index] > old[index] ? "늘었다" : "줄었다";
      const answer =
        place +
        ", " +
        n(unit) +
        "짜리 " +
        math(count) +
        "개만큼인 " +
        n(unit * count) +
        "만큼 " +
        move;
      return {
        answer,
        steps: [
          step(
            place,
            "두 수의 소수점을 나란히 맞추어 같은 자리의 숫자를 비교한다. 자연수 부분과 다른 두 소수 자리는 그대로이고 " +
              place +
              "의 숫자만 " +
              math(old[index]) +
              "에서 " +
              math(next[index]) +
              "로 바뀌었다.",
            "두 수에서 고쳐 쓴 숫자를 찾는다.",
            "자릿값 표에 두 수를 놓고 달라진 칸 하나를 표시한다.",
            "숫자가 나타나는 자리를 보지 않고 같은 모양의 숫자끼리 비교한다.",
          ),
          step(
            n(unit),
            place +
              "의 숫자는 " +
              n(unit) +
              "짜리 단위의 개수를 뜻한다. 따라서 고친 자리에서는 그 단위가 " +
              math(count) +
              "개만큼 " +
              move +
              ".",
            "고친 자리의 단위 또는 달라진 개수를 정확히 쓴다.",
            "고친 자리의 이전 개수와 이후 개수를 칸에 표시해 남거나 더 필요한 칸을 센다.",
            "바뀐 개수를 길이나 양 자체라고 보고 단위를 붙이지 않는다.",
          ),
          step(
            n(unit * count),
            "다른 자리의 값은 변하지 않았다. 달라진 " +
              math(count) +
              "개를 " +
              n(unit) +
              "짜리 단위로 모으면 실제 표시값은 " +
              n(unit * count) +
              "만큼 " +
              move +
              ".",
            "실제로 변한 양을 맞게 쓰나 늘고 줄어든 방향을 생략한다.",
            "그 자리의 값만 고치기 전과 후로 따로 읽어 두 값 사이의 차를 구한다.",
            "다른 자릿값도 함께 달라졌다고 보고 양을 더한다.",
          ),
        ],
      };
    },
    solve([before, after]) {
      const change = Math.abs(after - before);
      const sizeByPlace = [
        { name: "소수 첫째 자리", unit: 100 },
        { name: "소수 둘째 자리", unit: 10 },
        { name: "소수 셋째 자리", unit: 1 },
      ];
      const { name, unit } = only(
        sizeByPlace.filter(
          ({ unit }) =>
            change % unit === 0 && change / unit >= 1 && change / unit <= 9,
        ),
      );
      return (
        name +
        ", " +
        n(unit) +
        "짜리 " +
        math(change / unit) +
        "개만큼인 " +
        n(change) +
        "만큼 " +
        (after > before ? "늘었다" : "줄었다")
      );
    },
  }),
  family(1, {
    key: "clipped-display",
    level: "하",
    title: "두 자리 표시창이 감춘 끝자리",
    insight:
      "두 자리 화면에 보인 값과 빠진 자릿값을 구별해 원래 세 자리 수를 복원한다.",
    prerequisites: [p.readTenths],
    prompt:
      "측정기의 작은 창에는 소수 둘째 자리까지만, 큰 창에는 소수 셋째 자리까지 표시된다. 소수 둘째 자리 뒤의 숫자를 작은 창에서 생략할 뿐 앞의 숫자를 고치지 않는다. 작은 창에는 $@2$가 보였고 큰 창의 맨 끝 숫자가 나타내는 값은 $@3$이었다. 큰 창에 표시된 수와 작은 창에 보이지 않은 자리의 이름을 쓰고, 그 자리를 찾은 까닭을 설명하시오.",
    editions: [
      [140, 8],
      [205, 3],
      [63, 7],
      [302, 9],
    ],
    explain([v, hidden]) {
      const restored = 10 * v + hidden;
      return {
        answer: n(restored) + ", 소수 셋째 자리",
        steps: [
          step(
            "$0.01$",
            "작은 창의 마지막 숫자는 소수 둘째 자리이므로 $0.01$의 개수를 나타낸다. 그 오른쪽에 생략된 자리가 소수 셋째 자리이다.",
            "작은 창의 끝자리가 둘째 자리임을 밝힌다.",
            "소수점 오른쪽에서부터 자리 이름을 차례대로 붙인다.",
            "창의 맨 끝이라고 해서 언제나 셋째 자리로 읽는다.",
          ),
          step(
            n(hidden),
            "보이지 않은 값은 " +
              n(hidden) +
              "로, $0.001$이 " +
              math(hidden) +
              "개인 양이다. 따라서 셋째 자리의 숫자는 " +
              math(hidden) +
              "이다.",
            "숨은 자리의 단위가 $0.001$임을 밝힌다.",
            "소수 셋째 자리에 해당하는 칸을 그려 필요한 만큼 채운다.",
            "보이지 않는 값을 소수 둘째 자리의 숫자로 쓴다.",
          ),
          step(
            n(restored),
            "앞의 숫자들은 옮기지 않고 작은 창의 오른쪽 끝에 셋째 자리 숫자를 이어 쓴다. 큰 창의 수는 " +
              n(restored) +
              "이다.",
            "앞의 자리를 유지하나 끝자리 숫자를 쓰지 못한다.",
            "작은 창의 수와 빠진 자릿값을 각 자리 칸에 나란히 기록한다.",
            "작은 창에 쓰인 끝의 $0$을 먼저 지워 자리가 달라진다.",
          ),
        ],
      };
    },
    solve([v, hidden]) {
      return math((v / 100).toFixed(2) + hidden) + ", 소수 셋째 자리";
    },
  }),
  family(1, {
    key: "digit-sum-lock",
    level: "중",
    title: "자릿값과 숫자의 합이 남은 보관함",
    insight:
      "첫째 자리의 자릿값을 숫자로 환원하고 남은 두 숫자의 양을 같게 만들어 복원한다.",
    prerequisites: [p.readTenths, p.fixedSum],
    prompt:
      "보관함 번호는 자연수 부분이 $0$인 소수 세 자리 수이다. 첫째 자리 숫자가 나타내는 값은 $@1$이고, 소수점 오른쪽의 세 숫자를 자릿값이 아닌 숫자 그대로 더하면 $@$이다. 소수 둘째 자리 숫자는 셋째 자리 숫자보다 $@$ 크다. 번호를 구하고 하나로 정해지는 까닭을 설명하시오.",
    editions: [
      [4, 14, 4],
      [7, 17, 2],
      [3, 16, 3],
      [5, 14, 5],
    ],
    explain([a, sum, gap]) {
      const rest = sum - a;
      const c = (rest - gap) / 2;
      const b = c + gap;
      return {
        answer: n(code(a, b, c)),
        steps: [
          step(
            math(rest),
            "첫째 자리는 $0.1$의 개수를 나타내므로 그 숫자는 " +
              math(a) +
              "이다. 따라서 둘째 자리와 셋째 자리 숫자의 합은 " +
              math(rest) +
              "이다.",
            "첫째 자리의 숫자를 자릿값에서 바르게 읽는다.",
            "세 자리 칸을 만든 뒤 알려진 숫자를 먼저 채운다.",
            "세 숫자의 합에서 첫째 자리의 자릿값 자체를 뺀다.",
          ),
          step(
            math(rest - gap),
            "둘째 자리 숫자에서 더 큰 부분 " +
              math(gap) +
              "을 덜어 내면 두 숫자의 크기가 같아진다. 그렇게 남는 합은 " +
              math(rest - gap) +
              "이다.",
            "두 숫자를 같은 크기로 만드는 데 차가 쓰임을 설명한다.",
            "두 막대 중 더 긴 막대에서 차만큼을 가려 길이를 같게 한다.",
            "두 숫자의 차를 두 숫자에 각각 더한다.",
          ),
          step(
            n(code(a, b, c)),
            "같은 두 몫으로 나누면 셋째 자리 숫자는 " +
              math(c) +
              "이고, 덜어 낸 부분을 되돌리면 둘째 자리 숫자는 " +
              math(b) +
              "이다. 두 숫자가 모두 정해지므로 번호는 " +
              n(code(a, b, c)) +
              " 하나뿐이다.",
            "같게 만든 두 숫자 중 하나를 바르게 구한다.",
            "셋째 자리 숫자를 영부터 써 가며 둘째 자리 숫자를 정해 합을 검사한다.",
            "차를 되돌리지 않고 두 자리에 같은 숫자를 쓴다.",
          ),
        ],
      };
    },
    solve([a, sum, gap]) {
      const b = only(
        range(0, 9).filter((x) => x >= gap && a + x + x - gap === sum),
      );
      return n(code(a, b, b - gap));
    },
  }),
  family(1, {
    key: "two-erasures",
    level: "중",
    title: "서로 다른 자리만 남은 확인표",
    insight:
      "첫째 자리와 셋째 자리의 독립 기록으로 서로 다른 후보를 탈락시키고 둘째 자리 값을 읽는다.",
    prerequisites: [p.readTenths, p.pattern],
    prompt:
      "원본 표에는 가 $@3$, 나 $@3$, 다 $@3$, 라 $@3$ 중 하나가 인쇄되어 있었다. 복사본에는 원래 소수 첫째 자리의 값이 $@1$이었다는 기록과 소수 셋째 자리 숫자가 $@$이었다는 기록이 남았다. 원본의 수와 그 수에서 둘째 자리 숫자가 나타내는 값을 구하고, 두 기록을 모두 사용해야 하는 까닭을 쓰시오.",
    editions: [
      [324, 342, 514, 512, 3, 4],
      [192, 291, 296, 116, 2, 6],
      [863, 816, 723, 326, 8, 3],
      [670, 678, 458, 460, 4, 8],
    ],
    explain([a, b, c, e, first, last]) {
      const values = [a, b, c, e];
      const starts = values.filter((v) => Math.floor(v / 100) === first);
      const ends = values.filter((v) => v % 10 === last);
      const result = only(starts.filter((v) => ends.includes(v)));
      const middle = Math.floor(result / 10) % 10;
      return {
        answer: n(result) + ", " + n(10 * middle),
        steps: [
          step(
            list(starts.map(d)),
            "소수 첫째 자리 값이 " +
              math("0." + first) +
              "이면 소수점 바로 오른쪽 숫자는 " +
              math(first) +
              "이다. 이 조건만 맞는 후보는 " +
              list(starts.map(d)) +
              "이다.",
            "첫째 자리의 숫자를 값으로부터 맞게 읽는다.",
            "각 후보에서 첫째 자리의 값만 떼어 비교한다.",
            "처음 기록을 셋째 자리가 나타내는 값으로 본다.",
          ),
          step(
            list(ends.map(d)),
            "소수 셋째 자리 숫자가 " +
              math(last) +
              "인 후보는 " +
              list(ends.map(d)) +
              "이다. 이 기록만 적용해도 후보가 둘 남는다.",
            "셋째 자리가 맞는 후보를 하나 찾는다.",
            "소수점 아래 세 칸에서 오른쪽 끝에 밑줄을 그어 비교한다.",
            "후보 안에 같은 숫자가 있기만 하면 모두 고른다.",
          ),
          step(
            n(10 * middle),
            "두 목록에 함께 있는 수는 " +
              n(result) +
              " 하나이다. 그 수의 둘째 자리 숫자는 " +
              math(middle) +
              "이고, 그 자리는 $0.01$의 개수를 뜻하므로 값은 " +
              n(10 * middle) +
              "이다.",
            "두 기록에 모두 맞는 원본은 고르나 둘째 자리 값을 적지 않는다.",
            "후보 하나씩 두 조건을 검사하고 둘 다 충족하는 수에서 둘째 자리를 읽는다.",
            "둘째 자리 숫자 자체를 둘째 자리의 값으로 쓴다.",
          ),
        ],
      };
    },
    solve([a, b, c, e, first, last]) {
      const v = only(
        [a, b, c, e].filter(
          (candidate) =>
            d(candidate)[2] === String(first) &&
            d(candidate)[4] === String(last),
        ),
      );
      return n(v) + ", " + n(v - 100 * first - last);
    },
  }),
  family(1, {
    key: "exactly-two-claims",
    level: "상",
    title: "두 말만 맞는 세 자리 표시",
    insight:
      "둘째 자리 값을 먼저 고정한 뒤 조건별 참의 개수를 세어 후보쌍을 빠짐없이 검사한다.",
    prerequisites: [p.readTenths, p.pattern],
    prompt:
      "표시창의 자연수 부분은 $0$이고 소수 둘째 자리 숫자는 $@$이다. 소수 첫째 자리 숫자는 $@$ 또는 $@$이고, 셋째 자리 숫자는 $@$ 또는 $@$이다. 세 검사 기록은 ‘첫째 자리의 값은 $@1$이다’, ‘셋째 자리의 값은 $@3$이다’, ‘첫째 자리 숫자와 셋째 자리 숫자의 합은 $@$이다’이다. 세 기록 중 꼭 두 개가 맞는 표시창의 수를 모두 구하시오.",
    editions: [
      [2, 1, 3, 4, 7, 1, 4, 8],
      [6, 2, 4, 3, 8, 2, 3, 7],
      [0, 5, 9, 1, 4, 9, 4, 9],
      [8, 2, 7, 0, 3, 7, 3, 7],
    ],
    explain([middle, a, b, c, e, first, last, sum]) {
      const rows = [a, b].flatMap((x) =>
        [c, e].map((y) => {
          const tests = [x === first, y === last, x + y === sum];
          return {
            v: code(x, middle, y),
            count: tests.filter(Boolean).length,
            tests,
          };
        }),
      );
      const answer = list(rows.filter((r) => r.count === 2).map((r) => d(r.v)));
      return {
        answer,
        steps: [
          step(
            list(rows.map((r) => d(r.v))),
            "가운데의 " +
              math(middle) +
              "은 $0.01$의 개수로 고정한다. 첫째 자리의 두 가지마다 셋째 자리의 두 가지를 모두 놓으면 후보는 " +
              list(rows.map((r) => d(r.v))) +
              "이다.",
            "가운데 숫자를 고정하고 후보를 일부 적는다.",
            "첫째 자리별로 한 줄씩 두고 셋째 자리 선택을 오른쪽에 쓴다.",
            "둘째 자리 숫자도 선택할 수 있다고 본다.",
          ),
          step(
            math(sum),
            "첫째 자리 값이 " +
              math("0." + first) +
              "인 경우는 그 숫자가 " +
              math(first) +
              "일 때이고, 셋째 자리 값이 " +
              n(last) +
              "인 경우는 그 숫자가 " +
              math(last) +
              "일 때이다. 두 자리 숫자의 합을 구한 뒤 " +
              math(sum) +
              "과 같은지도 따로 확인한다.",
            "값의 기록 하나를 해당 자리의 숫자로 바꾸어 확인한다.",
            "각 후보 옆에 첫째 값, 셋째 값, 숫자 합을 직접 적는다.",
            "숫자의 합 대신 두 자릿값의 합을 검사한다.",
          ),
          step(
            answer,
            rows
              .map(
                (r) =>
                  n(r.v) +
                  "의 세 기록은 순서대로 " +
                  r.tests.map((yes) => (yes ? "참" : "거짓")).join(", ") +
                  "이어서 참이 " +
                  math(r.count) +
                  "개이다.",
              )
              .join(" ") +
              " 참이 두 개인 수는 " +
              answer +
              "이다.",
            "한 후보에 대해 세 기록의 참과 거짓을 모두 판단한다.",
            "세 기록 중 하나만 틀리는 경우를 틀리는 기록별로 나누어 확인한다.",
            "맞는 기록이 한 개뿐인 수까지 답에 넣는다.",
          ),
        ],
      };
    },
    solve([middle, a, b, c, e, first, last, sum]) {
      return list(
        range(0, 999)
          .filter((v) => {
            const [x, m, y] = digits(v);
            return (
              m === middle &&
              (x === a || x === b) &&
              (y === c || y === e) &&
              Number(v - (v % 100) === 100 * first) +
                Number(v % 10 === last) +
                Number(x + y === sum) ===
                2
            );
          })
          .map(d),
      );
    },
  }),
  family(1, {
    key: "paired-registers",
    level: "상",
    title: "두 계기에 나누어 놓은 세 쌍의 숫자",
    insight:
      "첫째 자리 배분에서 다른 계기의 자리를 연결하고, 숫자의 합으로 둘째 자리까지 거르는 연쇄 추론이다.",
    prerequisites: [p.readTenths, p.pattern],
    prompt:
      "가와 나 계기는 각각 자연수 부분이 $0$인 소수 세 자리 수를 표시한다. 두 계기에 쓰인 첫째 자리 숫자는 $@$와 $@$, 둘째 자리 숫자는 $@$와 $@$, 셋째 자리 숫자는 $@$와 $@$이다. 각 자리에서 두 숫자는 계기 하나에 하나씩 쓰였다. 가의 소수점 오른쪽 세 숫자의 합은 $@$이다. 가의 소수 셋째 자리 숫자는 나의 소수 첫째 자리 숫자의 두 배이다. 두 계기의 표시값을 가, 나 순서로 구하시오.",
    editions: [
      [1, 4, 2, 6, 2, 8, 11],
      [2, 3, 1, 5, 4, 6, 9],
      [3, 4, 0, 3, 6, 8, 13],
      [1, 3, 4, 7, 2, 6, 12],
    ],
    explain([a, b, c, e, f, g, sum]) {
      const data = [
        [a, b],
        [b, a],
      ].map(([first, other]) => {
        const last = 2 * other;
        return { first, other, last, middle: sum - first - last };
      });
      const endings: readonly number[] = [f, g];
      const middleDigits: readonly number[] = [c, e];
      const r = only(
        data.filter(
          (x) => endings.includes(x.last) && middleDigits.includes(x.middle),
        ),
      );
      const answer = list([
        d(code(r.first, r.middle, r.last)),
        d(code(r.other, c + e - r.middle, f + g - r.last)),
      ]);
      return {
        answer,
        steps: [
          step(
            math(2 * b),
            "가의 첫째 자리 숫자가 " +
              math(a) +
              "이면 나의 첫째 자리는 " +
              math(b) +
              "이다. 그러면 가의 셋째 자리는 그 두 배인 " +
              math(2 * b) +
              "이다. 가의 첫째 자리에 " +
              math(b) +
              "를 쓰면 나의 첫째 자리는 " +
              math(a) +
              "이고, 가의 셋째 자리에는 " +
              math(2 * a) +
              "를 써야 한다.",
            "한 가지 첫째 자리 선택에서 연결되는 두 자리를 맞게 읽는다.",
            "두 계기의 자리를 나란히 두고 가의 첫째 자리부터 채운 뒤, 나의 첫째 자리 숫자를 두 배 하여 가의 셋째 자리를 채운다.",
            "가의 첫째 자리 숫자 자체를 두 배 하여 같은 계기의 셋째 자리에 쓴다.",
          ),
          step(
            math(r.middle),
            data
              .map(({ first, last, middle }) => {
                if (!endings.includes(last))
                  return (
                    "가의 첫째 자리가 " +
                    math(first) +
                    "이면 셋째 자리에 필요한 " +
                    math(last) +
                    "가 주어진 두 숫자에 없다."
                  );
                return (
                  "가의 첫째 자리가 " +
                  math(first) +
                  "이면 첫째와 셋째 자리 숫자의 합은 " +
                  math(first + last) +
                  "이다. 세 숫자의 합 " +
                  math(sum) +
                  "을 맞추려면 둘째 자리에는 " +
                  math(middle) +
                  "가 필요하다. " +
                  (middleDigits.includes(middle)
                    ? "이 숫자는 주어진 둘째 자리 후보에 있다."
                    : "이 숫자는 주어진 둘째 자리 후보에 없다.")
                );
              })
              .join(" "),
            "한 가지 경우에서 필요한 둘째 자리 숫자를 맞게 구한다.",
            "가의 셋째 자리를 기준으로 나의 첫째 자리를 채운 뒤 가의 숫자 합을 검사한다.",
            "둘째 자리에서 허용되지 않은 숫자를 쓴다.",
          ),
          step(
            answer,
            "가의 자리가 정해졌으므로 나에는 각 자리에서 쓰지 않은 숫자를 넣는다. 따라서 표시값은 가, 나 순서로 " +
              answer +
              "이다.",
            "가의 표시값은 정하나 나의 자리를 전부 복원하지 못한다.",
            "두 계기를 같은 자리별로 대조해 각 쌍을 한 번씩 썼는지 확인한다.",
            "가에 쓴 숫자를 같은 자리의 나에도 다시 쓴다.",
          ),
        ],
      };
    },
    solve([a, b, c, e, f, g, sum]) {
      const [v, w] = only(
        [a, b].flatMap((x) =>
          [c, e].flatMap((y) =>
            [f, g]
              .filter((z) => x + y + z === sum && z === 2 * (a + b - x))
              .map((z) => [
                code(x, y, z),
                code(a + b - x, c + e - y, f + g - z),
              ]),
          ),
        ),
      );
      return list([d(v), d(w)]);
    },
  }),
];
