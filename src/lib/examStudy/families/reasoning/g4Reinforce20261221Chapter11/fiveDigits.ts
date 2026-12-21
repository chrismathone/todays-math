import {
  div,
  eq,
  family,
  list,
  m,
  mark,
  only,
  prerequisites as p,
  range,
  times,
  verified,
} from "./shared";

const lesson = 2;
const digit = (n: number, place: number) => Math.floor(n / place) % 10;

export const fiveDigits = [
  family({
    key: "swapped-label-places",
    lesson,
    difficulty: "심화하",
    title: "두 자리를 바꿨을 때의 실제 변화량",
    insight:
      "서로 자리를 바꾼 두 숫자의 손익만 구해 나머지 자리까지 계산할 필요가 없음을 설명한다.",
    prerequisites: [p.tenThousand, p.subtract],
    prompt:
      "견본 번호 $@$에서 천의 자리와 백의 자리 숫자만 서로 바꾸어 새 번호를 만든다. 새 번호를 쓰고, 어느 자리에서 얼마가 늘거나 줄었는지 따져 원래 번호와의 차를 설명하시오.",
    editions: [[23467], [58524], [62973], [91486]],
    answer: ([next, diff]) => `새 번호 ${m(next)}, 차 ${m(diff)}`,
    model([start]) {
      const a = digit(start, 1000),
        b = digit(start, 100);
      const k = (b - a) * 1000,
        h = (a - b) * 100;
      const next = start + k + h,
        diff = Math.abs(k + h);
      return [
        [next, diff],
        mark(
          `원래 천의 자리 숫자는 ${m(a)}, 백의 자리 숫자는 ${m(b)}이다. 바꾸어 쓰면 새 번호는 ${m(next)}이다.`,
          "옮길 두 자리 숫자를 맞게 읽는다.",
          "자릿값 표에서 두 자리를 맞바꾼다.",
          "만의 자리까지 옮긴다.",
        ),
        mark(
          `천의 자리에서 값은 ${m(a * 1000)}에서 ${m(b * 1000)}으로 ${m(Math.abs(k))}만큼 ${k > 0 ? "늘었다" : "줄었다"}. 백의 자리에서는 ${m(b * 100)}에서 ${m(a * 100)}으로 ${m(Math.abs(h))}만큼 ${h > 0 ? "늘었다" : "줄었다"}.`,
          "한 자리의 값 변화를 정확히 구한다.",
          "바뀌기 전후의 두 자릿값을 표로 비교한다.",
          "자리 숫자가 달라진 만큼만 늘거나 줄었다고 본다.",
        ),
        mark(
          `한쪽은 늘고 다른 쪽은 줄었다. 나머지 자리는 그대로이므로 번호의 차는 ${eq(`${Math.abs(k)}-${Math.abs(h)}`, diff)}이고 새 번호가 원래 번호보다 ${k > 0 ? "크다" : "작다"}.`,
          "두 자리의 변화 방향이 서로 반대임을 알아낸다.",
          "새 번호와 원래 번호를 직접 빼어 두 자리 변화와 맞는지 확인한다.",
          "늘어난 양과 줄어든 양을 더한다.",
        ),
      ];
    },
    check([start]) {
      const [a, b, c, d, e] = String(start).split("");
      const next = Number(a + c + b + d + e);
      return verified(
        [next, Math.abs(next - start)],
        [next, Math.abs(Number(b) - Number(c)) * 100, Math.abs(next - start)],
      );
    },
  }),
  family({
    key: "misplaced-digit-weight",
    lesson,
    difficulty: "심화하",
    title: "같은 숫자 두 곳의 자릿값 차",
    insight:
      "한 숫자의 만의 자리 값과 차를 써서 아래 자릿값을 복원하고 그 자리가 유일함을 설명한다.",
    prerequisites: [p.tenThousand, p.subtract],
    prompt:
      "다섯 자리 수에서 숫자 $@$가 만의 자리와 그보다 낮은 자리 한 곳에 한 번씩 있다. 이 두 숫자가 나타내는 값의 차는 $@$이다. 나머지 자리는 모두 영일 때, 낮은 쪽 숫자의 자리와 다섯 자리 수를 구하고 설명하시오.",
    editions: [
      [3, 29700],
      [4, 36000],
      [5, 49950],
      [7, 69993],
    ],
    answer: ([n, low]) =>
      `낮은 쪽 숫자는 ${["일", "십", "백", "천"][String(low).length - 1]}의 자리이고, 원래 수는 ${m(n)}이다.`,
    model([d, gap]) {
      const high = d * 10000,
        low = high - gap,
        n = high + low;
      const names: Readonly<Record<number, string>> = {
        1: "일",
        10: "십",
        100: "백",
        1000: "천",
      };
      return [
        [n, low],
        mark(
          `만의 자리 숫자 ${m(d)}가 나타내는 값은 ${eq(`${d}${times}10000`, high)}이다.`,
          "만의 자리의 단위를 만으로 잡는다.",
          "같은 숫자에 만이 몇 번 들어가는지 센다.",
          "자리 숫자만 써서 큰 쪽 값을 나타낸다.",
        ),
        mark(
          `낮은 쪽의 값은 큰 쪽 값보다 ${m(gap)} 작으므로 ${eq(`${high}-${gap}`, low)}이다. 숫자 ${m(d)}가 이 값을 나타내는 곳은 ${names[low / d]}의 자리뿐이다.`,
          "큰 자릿값에서 주어진 차를 뺀다.",
          "천의 자리부터 값을 써 보고 차가 맞는 자리를 찾는다.",
          "자리 숫자 두 개를 빼어 차를 만든다.",
        ),
        mark(
          `다른 자리는 모두 영이므로 두 자리의 값을 더하면 ${eq(`${high}+${low}`, n)}이다.`,
          "두 자리 외에는 영을 써야 한다고 밝힌다.",
          "다섯 자리 칸에 알맞은 두 자리만 채운다.",
          "사이에 들어가는 영을 생략한다.",
        ),
      ];
    },
    check([d, gap]) {
      const power = only(
        [1, 10, 100, 1000].filter((power) => (10000 - power) * d === gap),
      );
      return verified(
        [(10000 + power) * d, power * d],
        [10000 * d, power * d, (10000 + power) * d],
      );
    },
  }),
  family({
    key: "prefix-suffix-receipts",
    lesson,
    difficulty: "심화중",
    title: "겹치는 두 자리 기록으로 번호 맞추기",
    insight:
      "앞 세 자리와 뒤 네 자리가 겹치는 위치를 정하고 한쪽의 자리 대체와 다른 쪽의 정확한 단서를 결합한다.",
    prerequisites: [p.tenThousand, p.exchange, p.subtract],
    prompt:
      "다섯 자리 물품 번호의 왼쪽 세 자리를 복사한 값은 $@$이었다. 오른쪽 네 자리는 정확한 값보다 백이 $@$개 더해진 $@$으로 복사됐다. 원래 번호를 구하고, 두 기록에서 같은 숫자가 되어야 하는 자리 두 곳을 확인하시오.",
    editions: [
      [327, 5, 3248],
      [541, 4, 4563],
      [708, 3, 1175],
      [693, 8, 10162],
    ],
    answer: ([whole]) => `원래 번호는 ${m(whole)}이다.`,
    model([prefix, error, recorded]) {
      const tail = recorded - 100 * error,
        overlap = prefix % 100;
      const whole = prefix * 100 + (tail % 100);
      return [
        [whole],
        mark(
          `오른쪽 네 자리에서 잘못 보탠 양은 ${eq(`${error}${times}100`, error * 100)}이다. 본래 뒤 네 자리의 값은 ${eq(`${recorded}-${error * 100}`, tail)}이다.`,
          "잘못 보탠 백의 묶음을 수로 나타낸다.",
          "백씩 여러 번 빼서 뒤 네 자리의 참값을 찾아도 된다.",
          "숫자끼리만 빼 받아내림을 반영하지 않는다.",
        ),
        mark(
          `두 기록이 겹치는 곳은 원래 번호의 천과 백의 자리이다. 왼쪽 세 자리의 끝 두 숫자와 복원한 오른쪽 기록의 천과 백의 자리에는 모두 ${list([Math.floor(overlap / 10), overlap % 10])}가 차례로 온다.`,
          "천과 백의 자리가 겹친다고 지목한다.",
          "자릿값 표에 두 기록을 각각 맞춰 보아도 된다.",
          "뒤 네 자리의 앞 두 숫자와 왼쪽 기록의 앞 두 숫자를 비교한다.",
        ),
        mark(
          `왼쪽 세 자리를 그대로 두고 오른쪽 기록의 끝 두 자리를 붙인다. 남은 두 자리의 값 ${m(tail % 100)}을 더하면 ${eq(`${prefix * 100}+${tail % 100}`, whole)}이다.`,
          "오른쪽 기록에서 겹치지 않는 두 자리를 찾는다.",
          "복원한 뒤 네 자리에 만의 자리 숫자를 앞에 붙인다.",
          "겹치는 천과 백을 두 번 적는다.",
        ),
      ];
    },
    check([prefix, error, recorded]) {
      const whole = only(
        range(prefix * 100, prefix * 100 + 99).filter(
          (n) => (n % 10000) + error * 100 === recorded,
        ),
      );
      return verified([whole], [whole % 10000, digit(whole, 100), whole]);
    },
  }),
  family({
    key: "carry-with-kept-suffix",
    lesson,
    difficulty: "심화중",
    title: "앞 두 자리가 바뀐 장부 복원",
    insight:
      "만의 자리 변화와 변하지 않은 낮은 두 자리를 함께 사용해 천의 자리에서 생긴 받아올림을 거꾸로 해석한다.",
    prerequisites: [p.tenThousand, p.carry, p.subtract],
    prompt:
      "다섯 자리 수에 백 묶음 $@$개 분량을 더하자 결과가 $@$가 되었다. 처음 수와 결과를 비교해 만의 자리와 천의 자리가 각각 어떻게 바뀌었는지 설명하고 처음 수를 구하시오. 십의 자리와 일의 자리는 바뀌지 않았다.",
    editions: [
      [19, 30427],
      [26, 51608],
      [35, 72156],
      [28, 90347],
    ],
    answer: ([n, a, b, c, d]) =>
      `처음 수 ${m(n)}, 만의 자리는 ${m(a)}에서 ${m(b)}, 천의 자리는 ${m(c)}에서 ${m(d)}으로 바뀌었다.`,
    model([baskets, result]) {
      const added = baskets * 100,
        initial = result - added;
      const a = digit(initial, 10000),
        b = digit(result, 10000);
      const c = digit(initial, 1000),
        d = digit(result, 1000);
      return [
        [initial, a, b, c, d],
        mark(
          `백 묶음 ${m(baskets)}개는 ${m(added)}이므로 결과에서 그만큼 되돌리면 ${eq(`${result}-${added}`, initial)}이다.`,
          "백 묶음 수를 백 배 하여 더해진 값으로 바꾼다.",
          "결과의 낮은 두 자리를 떼고 백 단위에서 되돌려도 된다.",
          "결과에서 백 묶음의 개수만 뺀다.",
        ),
        mark(
          `처음 만보다 낮은 부분은 ${m(initial % 10000)}이다. 더해진 양을 합하면 ${eq(`${initial % 10000}+${added}`, (initial % 10000) + added)}이므로 만 하나를 올리고 ${m(result % 10000)}이 낮은 부분에 남는다.`,
          "낮은 부분의 합이 만을 넘는지 확인한다.",
          "천의 자리에서 만의 자리로 올라간 만 하나를 세로셈으로 표시해도 된다.",
          "현재 천의 자리만 보고 만의 자리 변화가 없다고 본다.",
        ),
        mark(
          `따라서 만의 자리는 ${m(a)}에서 ${m(b)}로, 천의 자리는 ${m(c)}에서 ${m(d)}로 바뀐다. 십과 일에 더해진 양은 없으므로 끝 두 자리의 값 ${m(initial % 100)}은 같다.`,
          "만 또는 천의 자리의 변화 한 가지를 맞게 설명한다.",
          "전후 두 수의 숫자 위치를 맞추어 확인한다.",
          "끝 두 자리에도 받아올림이 있었다고 본다.",
        ),
      ];
    },
    check([baskets, result]) {
      const suffix = result % 100,
        upper = Math.floor(result / 100);
      const n =
        only(range(100, upper).filter((k) => k + baskets === upper)) * 100 +
        suffix;
      const [a, c] = String(n).slice(0, 2).split("").map(Number);
      const [b, d] = String(result).slice(0, 2).split("").map(Number);
      return verified([n, a, b, c, d], [n, result % 10000, suffix]);
    },
  }),
  family({
    key: "two-digit-swaps",
    lesson,
    difficulty: "심화상",
    title: "합계 기록과 맞바꾼 번호 함께 복원하기",
    insight:
      "같은 두 자리를 맞바꿔 얻은 차에서 두 숫자의 차를 추론하고, 합계 조건으로 가능한 두 숫자를 하나로 확정한다.",
    prerequisites: [p.tenThousand, p.inverse, p.subtract],
    prompt: String.raw`번호 $@\,\square\,\square\, @$의 두 빈칸에는 천의 자리와 백의 자리 숫자가 들어간다. 끝의 두 숫자는 그대로 둔다. 빈칸의 두 숫자를 맞바꾼 번호가 처음보다 $@$만큼 커지고, 두 빈칸에 쓴 숫자의 합은 $@$이다. 처음 번호와 맞바꾼 번호를 구하고 설명하시오.`,
    editions: [
      [4, 28, 2700, 9],
      [6, 73, 3600, 10],
      [8, 16, 4500, 11],
      [2, 49, 1800, 12],
    ],
    answer: ([before, after]) => `처음 ${m(before)}, 맞바꾼 번호 ${m(after)}`,
    model([lead, tail, increase, sum]) {
      const gap = increase / 900;
      const a = (sum - gap) / 2,
        b = a + gap;
      const before = lead * 10000 + a * 1000 + b * 100 + tail;
      const after = before + increase;
      return [
        [before, after],
        mark(
          `백의 자리 숫자가 더 커야 맞바꾼 뒤 수가 커진다. 두 숫자의 차가 하나 늘 때마다 천의 자리에서 ${m(1000)}만큼 더 얻고 백의 자리에서 ${m(100)}만큼 더 잃으므로 늘어난 값은 ${m(900)}씩 커진다.`,
          "앞선 천의 자리에 큰 숫자가 가야 증가한다고 설명한다.",
          "차가 하나인 두 숫자로 바꾸어 보기 전후의 변화량을 비교한다.",
          "천의 자리의 증가만 세고 백의 자리의 감소를 빼지 않는다.",
        ),
        mark(
          `늘어난 값이 ${m(increase)}이므로 두 숫자의 차는 ${eq(`${increase}${div}900`, gap)}이다. 합 ${m(sum)}에서 차를 뺀 ${m(sum - gap)}은 작은 숫자 두 개의 합이므로 작은 숫자는 ${m(a)}, 큰 숫자는 ${m(b)}이다.`,
          "증가량에서 두 자리 숫자의 차를 구한다.",
          "숫자 차이가 맞는 짝을 모두 적고 합이 맞는 짝을 고른다.",
          "숫자의 합을 차로 사용한다.",
        ),
        mark(
          `작은 숫자는 처음 천의 자리에 있었다. 그대로 넣으면 ${m(before)}, 두 자리를 맞바꾸면 ${m(after)}이다. 합과 차로 두 숫자가 정해졌으므로 다른 번호는 없다.`,
          "원래 번호에서 어느 자리가 더 작아야 하는지 적용한다.",
          "두 번호를 만들어 차가 주어진 값인지 확인한다.",
          "두 번호의 순서를 거꾸로 쓴다.",
        ),
      ];
    },
    check([lead, tail, increase, sum]) {
      const [a, b] = only(
        range(0, 9)
          .flatMap((a) => range(0, 9).map((b) => [a, b]))
          .filter(
            ([a, b]) =>
              a + b === sum &&
              Number(`${lead}${b}${a}${tail}`) -
                Number(`${lead}${a}${b}${tail}`) ===
                increase,
          ),
      );
      return verified(
        [Number(`${lead}${a}${b}${tail}`), Number(`${lead}${b}${a}${tail}`)],
        [900, b - a, Number(`${lead}${a}${b}${tail}`)],
      );
    },
  }),
  family({
    key: "digits-from-two-row-totals",
    lesson,
    difficulty: "심화상",
    title: "두 합계와 홀수 표지로 찾은 번호",
    insight:
      "공통으로 등장하는 십의 자리를 기준으로 각 합을 연결하고 범위와 홀수 조건을 통해 유일한 자리 배열을 찾는다.",
    prerequisites: [p.tenThousand, p.subtract],
    prompt:
      "어떤 다섯 자리 번호에서 만의 자리는 $@$, 천의 자리는 $@$이다. 백의 자리와 십의 자리 숫자의 합은 $@$이고, 십의 자리와 일의 자리 숫자의 합은 $@$이다. 일의 자리는 $@$ 이상 $@$ 이하인 홀수이고, 백의 자리 숫자는 $@$ 이하이다. 가능한 번호를 모두 구하고 빠짐없이 찾았음을 설명하시오.",
    editions: [
      [3, 2, 13, 8, 1, 5, 7],
      [4, 0, 14, 10, 2, 7, 8],
      [6, 1, 12, 9, 2, 9, 8],
      [7, 4, 10, 8, 2, 7, 7],
    ],
    answer: (values) => `가능한 번호는 ${list(values)}이다.`,
    model([lead, fourth, one, two, lo, hi, cap]) {
      const ends = range(lo, hi).filter((n) => n % 2 === 1);
      const rows = ends.map((e) => [one - (two - e), two - e, e]);
      const matches = rows
        .filter(([h, t]) => h >= 0 && h <= cap && t >= 0 && t <= 9)
        .map(
          ([h, t, e]) => lead * 10000 + fourth * 1000 + h * 100 + t * 10 + e,
        );
      const readings = rows.map(
        ([h, t, e]) =>
          `일의 자리가 ${m(e)}이면 십의 자리는 ${m(t)}, 백의 자리는 ${m(h)}이어야 한다${h > 9 || t > 9 || t < 0 ? "는 계산이 나오지만 한 자리에 쓸 수 없다" : ""}.`,
      );
      return [
        matches,
        mark(
          `범위 안의 홀수는 ${list(ends)}이다. 일의 자리를 하나 정하면 합 ${m(two)}에서 그 수를 빼 십의 자리가 하나로 정해진다.`,
          "범위 안에서 일의 자리에 올 홀수를 확인한다.",
          "십의 자리에서 시작하여 합과 차가 맞는 일의 자리를 구해도 된다.",
          "홀수를 세지 않고 범위의 두 끝만 확인한다.",
        ),
        mark(
          `다른 합 ${m(one)}에서 십의 자리 숫자를 빼면 백의 자리를 얻는다. ${readings.join(" ")}`,
          "한 후보에서 두 합을 차례로 사용한다.",
          "백과 일의 숫자 차이가 두 합의 차와 같다는 관계로 확인한다.",
          "두 합에서 각각 같은 수를 빼야 할 때 일의 자리 숫자를 양쪽 합에서 뺀다.",
        ),
        mark(
          `각 자리에 한 자리 숫자만 쓸 수 있고 백의 자리 숫자는 ${m(cap)} 이하여야 한다. 이 제한을 만족하는 배열에 처음 두 자리 ${list([lead, fourth])}를 붙이면 ${list(matches)}이다.`,
          "한 자리에 올 수 없는 숫자나 백의 자리 상한을 넘는 후보를 제외한다.",
          "끝 세 자리의 가능한 배열을 모두 대입하고 앞에 두 숫자를 붙인다.",
          "백의 자리에 십 이상의 값을 그대로 써 여섯 자리 수를 만든다.",
        ),
      ];
    },
    check([lead, fourth, one, two, lo, hi, cap]) {
      const base = lead * 10000 + fourth * 1000;
      const candidates = range(base, base + 999).filter((n) => {
        const h = digit(n, 100),
          t = digit(n, 10),
          e = digit(n, 1);
        return (
          h + t === one &&
          t + e === two &&
          h <= cap &&
          e >= lo &&
          e <= hi &&
          e % 2 === 1
        );
      });
      return verified(candidates, [
        lo % 2 === 0 ? lo + 1 : lo,
        one,
        candidates[0],
      ]);
    },
  }),
];
