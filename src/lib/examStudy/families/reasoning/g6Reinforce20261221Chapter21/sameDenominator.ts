import {
  equals,
  f,
  forLesson,
  fraction as u,
  mark,
  math as m,
  only,
  proof,
  range,
  requireCondition as need,
  response,
  tex,
} from "./shared";

const family = forLesson(1);

export const sameDenominator = [
  family({
    key: "unequal-goals",
    title: "길이가 다른 두 자수의 완성 정도",
    difficulty: "심화하",
    insight:
      "이미 수놓은 길이가 서로 다를 때 각 목표에 대한 몫을 구해 완성 정도를 비교한다.",
    prerequisites: ["e6-1-1-1-c2", "e5-1-4-4-c2"],
    prompt: tex`가는 목표 ${u("@", "@")}미터 가운데 ${u("@", "@")}미터를 수놓았다. 나는 목표 ${u("@", "@")}미터 가운데 ${u("@", "@")}미터를 수놓았다. 두 사람의 완성 정도를 각각 자기 목표 길이의 분수로 나타내고, 누가 얼마나 더 많이 완성했는지 그 분수의 차로 구하시오.`,
    editions: [
      [8, 12, 5, 12, 5, 12, 4, 12],
      [7, 11, 6, 11, 5, 11, 3, 11],
      [10, 13, 7, 13, 6, 13, 5, 13],
      [9, 14, 8, 14, 7, 14, 5, 14],
    ],
    explain([a, d, b, , c, , e]) {
      const winner = b * c > e * a ? "가" : "나";
      const gap = f(Math.abs(b * c - e * a), a * c);
      return response(
        `가 ${f(b, a)}, 나 ${f(e, c)}, ${winner}가 ${gap}만큼 더 완성`,
        mark(
          tex`가의 목표와 수놓은 길이는 모두 ${u(1, d)}미터의 개수로 나타나 있다. 수놓은 길이를 목표 길이로 나누면 ${m(tex`${b}\div${a}`)}이므로 완성 정도는 ${f(b, a)}이다.`,
          "가의 목표를 기준으로 나눗셈을 세웠다.",
          "가의 목표에 들어 있는 단위 조각 중 수놓은 조각을 세어도 된다.",
          "가의 수놓은 길이를 그대로 완성 정도로 썼다.",
        ),
        mark(
          tex`나도 자기 목표 길이로 나누어 ${m(tex`${e}\div${c}`)}을 계산한다. 따라서 나의 완성 정도는 ${f(e, c)}이다.`,
          "나의 목표를 기준으로 나눗셈을 세웠다.",
          "나의 목표를 이루는 조각 중 수놓은 부분을 분수로 나타내어도 된다.",
          "가의 목표 길이로 나의 길이까지 나누었다.",
        ),
        mark(
          `두 완성 정도를 분모 ${m(a * c)}으로 통분하면 각각 ${u(b * c, a * c)}, ${u(e * a, a * c)}이다. 더 큰 쪽에서 작은 쪽을 빼면 ${winner}가 ${gap}만큼 더 완성했다.`,
          "두 완성 정도를 통분해 대소만 판단했다.",
          "두 몫을 더 작은 공통분모로 통분해도 된다.",
          "수놓은 길이끼리만 빼서 완성 정도를 비교했다.",
        ),
      );
    },
    check([a, d, b, d2, c, d3, e, d4]) {
      need(
        d === d2 &&
          d === d3 &&
          d === d4 &&
          b < a &&
          e < c &&
          a < d &&
          c < d &&
          b * c !== e * a,
      );
      const gap = f(Math.abs(b * c - e * a), a * c);
      return proof(
        `가 ${f(b, a)}, 나 ${f(e, c)}, ${b * c > e * a ? "가" : "나"}가 ${gap}만큼 더 완성`,
        f(b, a),
        f(e, c),
        [u(b * c, a * c), u(e * a, a * c), gap],
      );
    },
  }),
  family({
    key: "blend-label",
    title: "세 통을 합친 견본에서 두 통이 차지하는 몫",
    difficulty: "심화하",
    insight:
      "라벨의 기준 전체를 먼저 만들고, 함께 표시할 두 출처의 양을 전체로 나눈다.",
    prerequisites: ["e4-2-1-1-c2", "e6-1-1-1-c2"],
    prompt: tex`가, 나, 다 세 통에 각각 ${u("@", "@")}, ${u("@", "@")}, ${u("@", "@")}리터의 염료가 있다. 세 통을 한 병에 모두 섞고 라벨에 ‘가와 나 출처의 염료가 이 병 전체의 얼마’라고 적으려 한다. 라벨에 쓸 분수를 구하시오.`,
    editions: [
      [2, 13, 3, 13, 4, 13],
      [3, 15, 5, 15, 3, 15],
      [1, 12, 5, 12, 5, 12],
      [4, 17, 6, 17, 3, 17],
    ],
    explain([a, d, b, , c]) {
      const subtotal = a + b;
      const total = subtotal + c;
      const answer = f(subtotal, total);
      return response(
        answer,
        mark(
          `가와 나 출처는 두 통의 합이다. 분모가 같으므로 분자끼리 더해 ${u(subtotal, d)}리터이다.`,
          "합해야 할 두 통을 골랐다.",
          "두 통의 단위 조각을 이어 세어도 된다.",
          "가 또는 나 한 통만 사용했다.",
        ),
        mark(
          `라벨에서 이 병 전체는 다의 염료도 포함한다. ${u(subtotal, d)}리터에 다의 양을 더하면 전체는 ${u(total, d)}리터이다.`,
          "기준 전체가 세 통의 합임을 설명했다.",
          "처음부터 같은 분모인 세 분수의 분자를 모두 더해도 된다.",
          "라벨에 표시할 양을 기준 전체로도 썼다.",
        ),
        mark(
          tex`표시할 양을 기준 전체로 나눈다. 같은 ${u(1, d)}리터 단위끼리 비교하므로 ${m(tex`${subtotal}\div${total}=${answer.slice(1, -1)}`)}이다.`,
          "분자끼리 나누는 식을 세웠다.",
          "전체 조각 중 두 통에서 온 조각을 분수로 써도 된다.",
          "전체 양을 두 통의 양으로 나누었다.",
        ),
      );
    },
    check([a, d, b, e, c, g]) {
      need(d === e && d === g && Math.max(a, b, c) < d);
      const counts = [
        ...Array(a).fill("가"),
        ...Array(b).fill("나"),
        ...Array(c).fill("다"),
      ];
      const included = counts.filter((name) => name !== "다").length;
      return proof(
        f(included, counts.length),
        u(included, d),
        u(counts.length, d),
        equals(included, counts.length),
      );
    },
  }),
  family({
    key: "offset-progress",
    title: "출발 표시가 영점과 다른 작업 구간",
    difficulty: "심화중",
    insight:
      "시작부터 중간 표시까지의 이동분과 작업 구간 전체를 분리하여 남은 몫까지 해석한다.",
    prerequisites: ["e4-2-1-2-c2", "e6-1-1-1-c2"],
    prompt: tex`바닥 줄자의 ${u("@", "@")}미터 표시에서 출발해 ${u("@", "@")}미터 표시까지 오른쪽으로 테이프를 붙이는 작업이다. 지금은 ${u("@", "@")}미터 표시까지 붙였다. 전체 작업 구간 중 붙인 부분과 아직 붙이지 않은 부분을 각각 기약분수로 구하고, 두 분수의 합으로 확인하시오.`,
    editions: [
      [2, 13, 10, 13, 5, 13],
      [1, 12, 10, 12, 7, 12],
      [3, 14, 13, 14, 7, 14],
      [4, 15, 13, 15, 12, 15],
    ],
    explain([a, d, b, , c]) {
      const length = b - a;
      const done = c - a;
      const left = b - c;
      return response(
        `붙인 부분 ${f(done, length)}, 남은 부분 ${f(left, length)}`,
        mark(
          `줄자의 표시에서 출발 표시를 빼야 작업한 길이가 된다. 전체 구간은 ${u(length, d)}미터이고 실제로 붙인 길이는 ${u(done, d)}미터이다.`,
          "출발 표시를 빼 전체 작업 구간을 구했다.",
          "세 표시 사이의 칸 수를 직접 세어도 된다.",
          "영점부터 끝 표시까지를 전체 구간으로 삼았다.",
        ),
        mark(
          tex`붙인 길이를 전체 작업 구간으로 나눈다. 두 길이는 같은 분모이므로 ${m(tex`${done}\div${length}=${f(done, length).slice(1, -1)}`)}이다.`,
          "붙인 길이를 올바른 전체로 나누었다.",
          "전체 칸 중 붙인 칸을 분수로 나타내어도 된다.",
          "중간 표시 자체를 전체 구간으로 나누었다.",
        ),
        mark(
          tex`남은 길이는 중간 표시부터 끝 표시까지인 ${u(left, d)}미터이므로 남은 부분은 ${f(left, length)}이다. 두 부분의 합은 ${m(tex`${u(done, length).slice(1, -1)}+${u(left, length).slice(1, -1)}=1`)}이다.`,
          "남은 부분을 구했으나 두 부분의 합을 확인하지 않았다.",
          "붙인 부분을 일에서 빼고 두 분수를 더해도 된다.",
          "붙인 길이의 보수와 붙인 부분의 보수를 혼동했다.",
        ),
      );
    },
    check([a, d, b, e, c, g]) {
      need(a < c && c < b && b < d && d === e && d === g);
      const cells = range(a + 1, b);
      const done = cells.filter((x) => x <= c).length;
      const left = cells.length - done;
      return proof(
        `붙인 부분 ${f(done, cells.length)}, 남은 부분 ${f(left, cells.length)}`,
        [u(cells.length, d), u(done, d)],
        equals(done, cells.length),
        [u(left, d), f(left, cells.length), "=1"],
      );
    },
  }),
  family({
    key: "same-increase",
    title: "재고와 한 작품의 필요량을 함께 늘린 기록",
    difficulty: "심화중",
    insight:
      "나눌 양과 나누는 양에 같은 양을 더하면 몫이 일에 가까워지는 두 방향을 비교한다.",
    prerequisites: ["e4-2-1-1-c2", "e5-1-4-4-c2"],
    prompt: tex`종이 공방의 재고는 ${u("@", "@")}제곱미터이고 작품 한 개에 ${u("@", "@")}제곱미터가 든다. 재고와 작품 한 개에 드는 양을 각각 ${u("@", "@")}제곱미터씩 늘렸다. 작품의 일부도 분수로 셀 때 처음과 바꾼 뒤에 각각 몇 개 몫인지 구하시오. 양쪽에 같은 양을 더했는데도 두 몫이 다른 까닭을 $1$개 몫과의 차로 설명하시오.`,
    editions: [
      [7, 12, 4, 12, 2, 12],
      [3, 13, 7, 13, 2, 13],
      [9, 17, 5, 17, 3, 17],
      [4, 15, 9, 15, 2, 15],
    ],
    explain([a, d, b, , h]) {
      const changed = f(a + h, b + h);
      const initial = f(a, b);
      const gap = Math.abs(a - b);
      return response(
        `처음 ${initial}개 몫, 나중 ${changed}개 몫`,
        mark(
          tex`두 양 모두 ${u(1, d)}제곱미터 조각 수로 읽을 수 있다. 처음에는 조각 ${m(a)}개를 한 작품의 조각 ${m(b)}개로 나누므로 ${initial}개 몫이다.`,
          "처음 두 양을 같은 단위로 바꾸었다.",
          "한 작품의 양을 기준 전체로 놓아도 된다.",
          "한 작품의 필요량을 재고로 나누었다.",
        ),
        mark(
          `늘린 뒤에는 재고 ${u(a + h, d)}, 한 작품에 필요한 양 ${u(b + h, d)}제곱미터이다. 분자끼리 나누어 ${changed}개 몫이 된다.`,
          "늘린 뒤 두 양을 구했다.",
          "각 양에 같은 개수의 단위 조각을 보태도 된다.",
          "재고 한쪽만 늘렸다.",
        ),
        mark(
          `한 작품 분량을 기준으로 재고는 두 경우 모두 ${m(gap)}조각 더 ${a > b ? "많다" : "적다"}. 하지만 한 작품에 필요한 조각이 ${m(b)}개에서 ${m(b + h)}개로 늘어 차가 처음 ${f(gap, b)}에서 ${f(gap, b + h)}로 작아진다. 그래서 새 몫은 $1$에 더 가깝다.`,
          "재고와 한 작품 분량의 차가 같음을 알아냈다.",
          "두 몫에서 각각 일까지의 거리를 구해도 된다.",
          "양쪽에 같은 양을 더하면 몫도 같다고 했다.",
        ),
      );
    },
    check([a, d, b, e, h, g]) {
      need(d === e && d === g && a !== b && a + h < d && b + h < d);
      const delta = a - b;
      return proof(
        `처음 ${f(b + delta, b)}개 몫, 나중 ${f(b + h + delta, b + h)}개 몫`,
        f(b + delta, b),
        [u(a + h, d), u(b + h, d), f(a + h, b + h)],
        [f(Math.abs(delta), b), f(Math.abs(delta), b + h)],
      );
    },
  }),
  family({
    key: "two-remainder-signals",
    title: "두 공구함의 나머지 기록으로 찾는 원래 철사",
    difficulty: "심화상",
    insight:
      "한 가지 분할에서 가능한 시작 길이를 먼저 만들고 다른 분할의 나머지와 공통으로 맞는지 검증한다.",
    prerequisites: ["e5-1-2-1-c2", "e5-2-1-3-c3"],
    prompt: tex`철사 길이는 ${u(1, "@")}미터의 자연수 배이고 ${u("@", "@")}미터 이상 ${u("@", "@")}미터 이하이다. 가 공구로 ${u("@", "@")}미터씩 최대한 자르면 ${u("@", "@")}미터가 남고, 같은 철사를 처음부터 나 공구로 ${u("@", "@")}미터씩 최대한 자르면 ${u("@", "@")}미터가 남는다. 처음 철사의 길이와 각 공구의 온전한 토막 수를 구하고 가능한 길이가 하나뿐인 까닭을 설명하시오.`,
    editions: [
      [47, 8, 47, 26, 47, 4, 47, 1, 47, 5, 47, 2, 47],
      [53, 12, 53, 35, 53, 5, 53, 3, 53, 6, 53, 4, 53],
      [59, 9, 59, 36, 59, 5, 59, 2, 59, 7, 59, 3, 59],
      [61, 13, 61, 40, 61, 6, 61, 2, 61, 7, 61, 3, 61],
    ],
    explain([d, lo, , hi, , a, , r, , b, , s]) {
      const candidates = range(
        Math.ceil((lo - r) / a),
        Math.floor((hi - r) / a),
      ).map((k) => k * a + r);
      const x = only(candidates.filter((n) => n % b === s));
      const answer = `처음 ${f(x, d)}미터, 가 ${m((x - r) / a)}토막, 나 ${m((x - s) / b)}토막`;
      return response(
        answer,
        mark(
          `철사 길이를 ${u(1, d)}미터 조각의 개수로 본다. 가능한 조각 수는 ${m(lo)}부터 ${m(hi)}까지이다. 가 공구로 나누면 한 토막에 ${m(a)}조각씩 들고 ${m(r)}조각이 남으므로 처음 조각 수는 ${m(a)}의 배수에 ${m(r)}를 더한 수이다.`,
          "두 길이를 같은 단위의 조각으로 고쳤다.",
          "가 공구로 만든 토막 수를 하나씩 늘려도 된다.",
          "가 공구의 나머지를 토막 수로 해석했다.",
        ),
        mark(
          `범위에 들어가는 수는 ${m(candidates.join(", "))}이다. 이 수를 각각 ${m(b)}로 나눈 나머지는 차례로 ${m(candidates.map((n) => n % b).join(", "))}이다. 나 공구의 나머지 ${m(s)}와 맞는 것은 ${m(x)} 하나이다.`,
          "가 공구에 맞는 후보를 범위 내에서 모두 구했다.",
          "두 공구의 가능한 길이 목록을 각각 쓰고 겹치는 것을 찾아도 된다.",
          "두 공구 중 하나의 조건만 확인했다.",
        ),
        mark(
          tex`조각 ${m(x)}개의 길이는 ${f(x, d)}미터이다. ${m(tex`${x}=${a}\times${(x - r) / a}+${r}`)}과 ${m(tex`${x}=${b}\times${(x - s) / b}+${s}`)}이므로 가와 나는 각각 ${m((x - r) / a)}토막, ${m((x - s) / b)}토막을 만든다.`,
          "철사의 길이와 한 공구의 토막 수를 구했다.",
          "나머지를 뺀 길이를 각 한 토막의 길이로 나누어도 된다.",
          "온전한 토막 수에 남은 길이까지 한 토막으로 넣었다.",
        ),
      );
    },
    check([d, lo, e, hi, g, a, h, r, i, b, j, s, k]) {
      need(
        [e, g, h, i, j, k].every((v) => v === d) &&
          0 < lo &&
          lo < hi &&
          hi < d &&
          r < a &&
          s < b,
      );
      const aOk = range(lo, hi).filter((n) => n % a === r);
      const bOk = range(lo, hi).filter((n) => n % b === s);
      need(aOk.length > 1 && bOk.length > 1);
      const x = only(aOk.filter((n) => bOk.includes(n)));
      return proof(
        `처음 ${f(x, d)}미터, 가 ${m(Math.floor(x / a))}토막, 나 ${m(Math.floor(x / b))}토막`,
        [u(1, d), lo, hi],
        [m(aOk.join(", ")), x],
        [f(x, d), m(Math.floor(x / a)), m(Math.floor(x / b))],
      );
    },
  }),
  family({
    key: "trimmed-comparison",
    title: "합한 길이와 잘라 낸 뒤의 비교로 찾는 두 끈",
    difficulty: "심화상",
    insight:
      "잘라 낸 뒤의 합을 알고, 분수 몫이 요구하는 크기가 같은 부분으로 다시 나누어 원래 두 길이를 복원한다.",
    prerequisites: ["e4-2-1-2-c2", "e6-1-1-1-c2", "e5-1-4-2-c2"],
    prompt: tex`가 끈과 나 끈의 길이는 각각 ${u(1, "@")}미터의 자연수 배이고 길이의 합은 ${u("@", "@")}미터이다. 가에서 ${u("@", "@")}미터, 나에서 ${u("@", "@")}미터를 잘라 냈다. 남은 가의 길이를 남은 나의 길이로 나누면 ${u("@", "@")}이다. 두 끈의 처음 길이를 구하고 자른 뒤의 몫으로 확인하시오.`,
    editions: [
      [23, 17, 23, 2, 23, 3, 23, 2, 4],
      [29, 21, 29, 3, 29, 2, 29, 6, 10],
      [31, 25, 31, 1, 31, 3, 31, 8, 6],
      [37, 32, 37, 2, 37, 3, 37, 12, 6],
    ],
    explain([d, total, , a, , b, , p, q]) {
      const ratio = reducedPair(p, q);
      const remain = total - a - b;
      const unit = remain / (ratio[0] + ratio[1]);
      const x = unit * ratio[0] + a,
        y = unit * ratio[1] + b;
      return response(
        `가 ${f(x, d)}미터, 나 ${f(y, d)}미터`,
        mark(
          `전부를 ${u(1, d)}미터 조각 수로 센다. 잘라 낸 뒤 조각 수의 합은 ${m(total + "-" + a + "-" + b + "=" + remain)}이다.`,
          "두 곳에서 잘라 낸 양을 모두 확인했다.",
          "잘라 낸 길이의 합을 먼저 구해도 된다.",
          "두 끈에서 한쪽의 잘라 낸 양만 뺐다.",
        ),
        mark(
          tex`나눗셈의 몫 ${u(p, q)}을 약분하면 ${u(...ratio)}이다. 같은 크기의 부분으로 나누어 보면 남은 가는 ${m(ratio[0])}부분, 나는 ${m(ratio[1])}부분을 차지한다. 한 부분은 ${m(tex`${remain}\div(${ratio[0]}+${ratio[1]})=${unit}`)}조각이다. 합이 정해져 있으므로 한 부분의 크기도 하나로 정해진다.`,
          "몫의 분자와 분모를 각각 가와 나의 부분 수로 나타냈다.",
          "남은 조각 수의 합에 맞는 크기가 같은 분수를 찾아도 된다.",
          "남은 양의 합을 몫의 분모로만 나누었다.",
        ),
        mark(
          tex`남은 조각 수는 가가 ${m(x - a)}개, 나가 ${m(y - b)}개이다. 잘라 낸 조각을 각각 더하면 처음은 가 ${f(x, d)}미터, 나 ${f(y, d)}미터이다. 다시 자른 뒤 분자끼리 나누면 ${m(tex`${x - a}\div${y - b}=${u(...ratio).slice(1, -1)}`)}으로 주어진 몫과 같다.`,
          "두 끈 중 하나의 처음 길이를 구했다.",
          "처음 길이의 합과 잘라 낸 뒤 길이의 몫을 따로 확인해도 된다.",
          "잘라 낸 뒤 길이를 처음 길이로 보고 답을 썼다.",
        ),
      );
    },
    check([d, total, e, a, g, b, h, p, q]) {
      need([e, g, h].every((v) => v === d) && total < d);
      const x = only(
        range(a + 1, total - b - 1).filter(
          (n) => (n - a) * q === (total - n - b) * p,
        ),
      );
      const y = total - x;
      return proof(
        `가 ${f(x, d)}미터, 나 ${f(y, d)}미터`,
        m(total + "-" + a + "-" + b + "=" + (total - a - b)),
        u(...reducedPair(p, q)),
        [f(x, d), f(y, d)],
      );
    },
  }),
];

function reducedPair(p: number, q: number): [number, number] {
  const k = range(1, Math.min(p, q))
    .filter((n) => p % n === 0 && q % n === 0)
    .at(-1)!;
  return [p / k, q / k];
}
