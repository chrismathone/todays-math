import { divFrac, mulFrac, subFrac } from "@/lib/elementary/math";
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

const family = forLesson(4);
const earlier = "e6-2-1-2-c2";
const multiply = (a: number, b: number, c: number, d: number) =>
  m(
    tex`${u(a, b).slice(1, -1)}\times${u(c, d).slice(1, -1)}=${f(a * c, b * d).slice(1, -1)}`,
  );

export const reciprocalProducts = [
  family({
    key: "stale-reading-scale",
    title: "한 눈금 크기를 바꾼 뒤 다시 쓰는 환산표",
    difficulty: "심화하",
    insight:
      "같은 양을 재더라도 눈금 기준이 바뀌면 뒤집어 곱할 수가 달라지며 이전 기록과의 차이를 새로 구해야 한다.",
    prerequisites: [earlier, "e5-1-5-3-c1"],
    prompt: tex`용기에는 ${u("@", "@")}리터가 있다. 처음 눈금 한 칸은 ${u("@", "@")}리터였고, 고친 눈금 한 칸은 ${u("@", "@")}리터이다. 한 칸의 일부도 분수로 센다. 각각의 칸 수를 분수 곱셈으로 구하고 새 표시 칸 수가 처음보다 얼마나 늘었거나 줄었는지 구하시오.`,
    editions: [
      [5, 8, 2, 5, 3, 7],
      [4, 9, 3, 8, 2, 7],
      [7, 10, 5, 9, 4, 7],
      [5, 12, 3, 7, 2, 5],
    ],
    explain([a, b, c, d, e, g]) {
      const first = f(a * d, b * c),
        after = f(a * g, b * e),
        delta = f(a * Math.abs(c * g - d * e), b * c * e);
      const sign = c * g > d * e ? "늘었다" : "줄었다";
      return response(
        `처음 ${first}칸, 나중 ${after}칸, ${delta}칸 ${sign}`,
        mark(
          `처음에는 용기의 양을 한 칸 ${u(c, d)}리터로 나눈다. ${u(c, d)}에 ${u(d, c)}를 곱하면 $1$이 되므로 용기의 양에 ${u(d, c)}를 곱한다. ${multiply(a, b, d, c)}칸이다.`,
          "뒤집는 분수가 처음 한 칸의 양임을 확인했다.",
          "처음 두 분수를 통분한 뒤 결과를 곱셈식으로도 확인할 수 있다.",
          "용기 전체 양을 뒤집었다.",
        ),
        mark(
          `새 눈금은 ${u(e, g)}리터가 한 칸이므로 새로 곱할 수는 ${u(g, e)}이다. 따라서 ${multiply(a, b, g, e)}칸이다.`,
          "새 눈금의 크기만 뒤집었다.",
          "각 나눗셈을 공통 단위 조각으로 세고 역수를 확인해도 된다.",
          "처음 눈금의 역수를 다시 곱했다.",
        ),
        mark(
          `두 칸 수를 분모가 ${m(b * c * e)}인 분수로 고치면 처음은 ${u(a * d * e, b * c * e)}, 나중은 ${u(a * g * c, b * c * e)}이다. 차이는 ${delta}칸이고, 새 눈금 칸 수가 그만큼 ${sign}.`,
          "두 칸 수를 비교해 늘었는지 줄었는지 설명했다.",
          "더 작은 공통분모로 통분해도 된다.",
          "두 눈금의 리터 수 차를 칸 수 차로 썼다.",
        ),
      );
    },
    check([a, b, c, d, e, g]) {
      need(c * g !== d * e);
      const [p, q] = divFrac(a, b, c, d),
        [r, s] = divFrac(a, b, e, g);
      const [n, k] = subFrac(r, s, p, q);
      return proof(
        `처음 ${f(p, q)}칸, 나중 ${f(r, s)}칸, ${f(Math.abs(n), k)}칸 ${n > 0 ? "늘었다" : "줄었다"}`,
        [u(d, c), equals(p, q)],
        [u(g, e), equals(r, s)],
        f(Math.abs(n), k),
      );
    },
  }),
  family({
    key: "grade-two-claims",
    title: "한 회에 모자란 분량과 완성 정도를 따로 기록하기",
    difficulty: "심화하",
    insight:
      "한 회분을 기준으로 한 실제 양의 몫과 부족한 양의 몫을 구별하고 두 몫의 합으로 확인한다.",
    prerequisites: [earlier, "e5-1-5-3-c1"],
    prompt: tex`소형 분무기 한 회분은 ${u("@", "@")}리터이다. 분무기에 ${u("@", "@")}리터가 있다. 작업 기록에 ‘현재 한 회분의 얼마’와 ‘한 회를 채우기 위해 한 회분의 얼마가 더 필요한가’를 각각 적으시오. 나눗셈을 곱셈으로 고쳐 두 답의 합도 확인하시오.`,
    editions: [
      [3, 5, 2, 7],
      [5, 8, 3, 7],
      [4, 7, 3, 8],
      [7, 9, 2, 5],
    ],
    explain([c, d, a, b]) {
      const [p, q] = subFrac(c, d, a, b);
      const have = f(a * d, b * c),
        lack = f(p * d, q * c);
      return response(
        `현재 ${have}, 더 필요한 부분 ${lack}`,
        mark(
          `두 양을 분모 ${m(b * d)}으로 통분한 뒤 한 회분에서 들어 있는 양을 빼면 부족한 양은 ${u(c * b, b * d)}에서 ${u(a * d, b * d)}를 뺀 ${f(p, q)}리터이다.`,
          "부족한 양을 리터 단위로 구했다.",
          "기준 한 회분과 현재 양을 같은 단위 조각으로 세고 차를 구해도 된다.",
          "현재 분무기 안에 든 양을 부족한 양으로 썼다.",
        ),
        mark(
          `한 회분이 ${u(c, d)}리터이므로 이 분수를 뒤집은 ${u(d, c)}를 곱한다. 현재 양의 몫은 ${multiply(a, b, d, c)}이고, 부족한 양의 몫은 ${multiply(p, q, d, c)}이다.`,
          "두 양 중 한쪽을 한 회분 단위로 올바르게 바꿨다.",
          "통분한 조각 수의 나눗셈으로 몫을 계산하고 뒤집어 곱한 결과와 비교해도 된다.",
          "리터로 구한 차를 한 회분의 분수로 그대로 썼다.",
        ),
        mark(
          tex`두 부분을 분모가 같은 분수로 쓰면 ${m(tex`${u(a * d, b * c).slice(1, -1)}+${u(b * c - a * d, b * c).slice(1, -1)}=1`)}이다. 따라서 현재 부분과 부족한 부분을 합하면 한 회분이 된다.`,
          "두 부분의 합이 한 회분이 되어야 함을 설명했다.",
          "두 분수에 각각 한 회분의 리터 수를 곱한 후 더해도 된다.",
          "리터 수와 한 회분의 몫을 섞어 더했다.",
        ),
      );
    },
    check([c, d, a, b]) {
      const [n, k] = divFrac(a, b, c, d);
      need(n < k);
      return proof(
        `현재 ${f(n, k)}, 더 필요한 부분 ${f(k - n, k)}`,
        f(c * b - a * d, b * d),
        [u(d, c), equals(n, k), equals(k - n, k)],
        "=1",
      );
    },
  }),
  family({
    key: "acceptance-adjusted-output",
    title: "사용 가능한 것만 세는 두 검사기의 작업량",
    difficulty: "심화중",
    insight:
      "총 작업량에 나누는 분수의 역수를 곱하고 그중 검사에 통과하는 부분만 남겨 역전 여부를 판단한다.",
    prerequisites: [earlier, "e5-2-2-3-c2", "e5-1-4-4-c2"],
    prompt: tex`같은 날 가와 나에는 각각 ${u("@", "@")}킬로그램의 원료가 주어졌다. 한 단위 작업에는 가가 ${u("@", "@")}킬로그램, 나는 ${u("@", "@")}킬로그램을 쓴다. 두 곳 모두 원료를 전부 작업에 써서 한 단위 미만의 작업량도 분수로 센다. 검사 후 사용할 수 있는 작업량은 각자 전체 작업량의 가 ${u("@", "@")}, 나 ${u("@", "@")}이다. 두 곳의 전체 작업량을 각각 구하고, 사용할 수 있는 작업량은 어느 쪽이 얼마만큼 더 많은지 구하시오.`,
    editions: [
      [5, 6, 2, 7, 1, 3, 3, 5, 5, 6],
      [7, 8, 1, 4, 2, 5, 2, 3, 3, 4],
      [8, 9, 3, 8, 2, 7, 4, 5, 3, 5],
      [5, 7, 2, 9, 1, 4, 4, 7, 3, 4],
    ],
    explain([a, b, c, d, e, g, h, j, k, l]) {
      const p = a * d,
        q = b * c,
        r = a * g,
        s = b * e;
      const x = f(p * h, q * j),
        y = f(r * k, s * l);
      const [n, t] = subFrac(p * h, q * j, r * k, s * l);
      const large = n > 0 ? "가" : "나";
      return response(
        `전체 작업량 가 ${f(p, q)}, 나 ${f(r, s)}. 검사 후 ${large}가 ${f(Math.abs(n), t)}만큼 많다`,
        mark(
          `원료의 양을 한 단위 작업의 양으로 나눈다. 나누는 분수만 뒤집으면 가의 전체 작업량은 ${multiply(a, b, d, c)}, 나의 전체 작업량은 ${multiply(a, b, g, e)}이다.`,
          "한 검사기의 전체 작업량을 분수 곱셈으로 구했다.",
          "공통 단위로 나누어 몫을 확인해도 된다.",
          "전체 원료량을 뒤집었다.",
        ),
        mark(
          `검사는 각 검사기의 전체 작업량 가운데 일부를 남긴다. 따라서 가는 ${multiply(p, q, h, j)}, 나는 ${multiply(r, s, k, l)}만큼 쓸 수 있다.`,
          "통과 분수는 해당 검사기의 작업량에 적용했다.",
          "쓸 수 없는 부분을 계산해 전체 작업량에서 빼도 된다.",
          "검사 통과 분수를 원료의 양이나 상대 검사기의 작업량에 곱했다.",
        ),
        mark(
          `검사 후 양 ${x}, ${y}를 같은 분모로 고쳐 비교하면 ${large}가 더 많다. 큰 값에서 작은 값을 빼면 차이는 ${f(Math.abs(n), t)}이다.`,
          "검사 후 두 양의 대소를 판단했다.",
          "공통 단위 작업량으로 바꿔 차를 세어도 된다.",
          "검사 전 양만 비교했다.",
        ),
      );
    },
    check([a, b, c, d, e, g, h, j, k, l]) {
      const [p, q] = divFrac(a, b, c, d),
        [r, s] = divFrac(a, b, e, g);
      const [x, y] = mulFrac(p, q, h, j),
        [z, w] = mulFrac(r, s, k, l);
      const [n, t] = subFrac(x, y, z, w);
      need(n !== 0 && c * g !== d * e && h < j && k < l);
      return proof(
        `전체 작업량 가 ${f(p, q)}, 나 ${f(r, s)}. 검사 후 ${n > 0 ? "가" : "나"}가 ${f(Math.abs(n), t)}만큼 많다`,
        [equals(p, q), equals(r, s)],
        [equals(x, y), equals(z, w)],
        f(Math.abs(n), t),
      );
    },
  }),
  family({
    key: "two-reported-units",
    title: "서로 다른 단위로 기록한 두 교대의 남은 일",
    difficulty: "심화중",
    insight:
      "분수 몫으로 기록된 작업을 실제 길이로 되돌려 합하고, 다시 목표 단위의 역수로 미완료량을 읽는다.",
    prerequisites: [earlier, "e5-2-2-3-c2", "e5-1-5-3-c1"],
    prompt: tex`틈새 ${u("@", "@")}미터를 막아야 한다. 오전에는 ${u(1, "@")}미터를 한 칸으로 하여 ${u("@", "@")}칸을 막았다고 기록했다. 오후에는 ${u(1, "@")}미터를 한 칸으로 하여 ${u("@", "@")}칸을 더 막았다. 남은 틈새는 ${u("@", "@")}미터를 한 칸으로 하는 새 눈금의 몇 칸 몫인가? 마지막 나눗셈은 분수 곱셈으로 나타내시오.`,
    editions: [
      [7, 8, 5, 2, 3, 4, 3, 4, 2, 7],
      [9, 10, 6, 4, 5, 5, 2, 3, 3, 8],
      [5, 6, 7, 3, 4, 4, 4, 5, 2, 9],
      [11, 12, 8, 5, 6, 6, 3, 5, 4, 11],
    ],
    explain([a, b, c, d, e, g, h, j, k, l]) {
      const x = c * e,
        y = g * j;
      const [p, q] = subFrac(a, b, d, x),
        [r, s] = subFrac(p, q, h, y);
      const answer = f(r * l, s * k);
      return response(
        `${answer}칸 몫`,
        mark(
          `두 기록은 한 칸의 길이가 달라 칸 수를 바로 더할 수 없다. 오전에 막은 길이는 ${multiply(1, c, d, e)}미터, 오후에 막은 길이는 ${multiply(1, g, h, j)}미터이다.`,
          "한 교대의 기록을 실제 미터로 바꿨다.",
          "각각 한 칸의 단위분수만큼을 다시 나누어 세어도 된다.",
          "두 기록의 칸 수만 더했다.",
        ),
        mark(
          `전체 길이 ${u(a, b)}미터에서 오전에 막은 ${f(d, x)}미터를 빼면 ${f(p, q)}미터이다. 여기서 오후에 더 막은 ${f(h, y)}미터를 빼면 ${f(r, s)}미터가 남는다.`,
          "전체에서 두 실제 길이를 빼는 식을 세웠다.",
          "두 교대가 막은 길이를 먼저 합해도 된다.",
          "오전 또는 오후에 막은 길이만 뺐다.",
        ),
        mark(
          `남은 길이를 새 한 칸 ${u(k, l)}미터로 나눈다. 나누는 수만 뒤집은 ${u(l, k)}를 곱하므로 ${multiply(r, s, l, k)}칸을 얻는다.`,
          "새 칸의 단위 길이를 역수로 바꿨다.",
          "남은 길이와 새 눈금을 통분해도 된다.",
          "오전 또는 오후의 눈금으로 남은 길이를 나누었다.",
        ),
      );
    },
    check([a, b, c, d, e, g, h, j, k, l]) {
      const x = c * e,
        y = g * j;
      const t = b * x * y;
      const n = a * x * y - d * b * y - h * b * x;
      need(n > 0 && c !== g);
      return proof(
        `${f(n * l, t * k)}칸 몫`,
        [equals(d, x), equals(h, y)],
        f(n, t),
        [u(l, k), equals(n * l, t * k)],
      );
    },
  }),
  family({
    key: "quotient-card-product",
    title: "서로 다른 두 보관함에서 고르는 나눗셈 카드",
    difficulty: "심화상",
    insight:
      "목표 몫에 이르는 곱셈을 역으로 사용하며, 개별 후보가 몫의 양쪽 역할을 바꾸지 않게 짝을 걸러 낸다.",
    prerequisites: [earlier, "e5-1-4-2-c2", "e5-2-2-3-c2"],
    prompt: tex`앞 보관함에는 ${u("@", "@")}, ${u("@", "@")}, ${u("@", "@")} 카드가 있고 뒤 보관함에는 ${u("@", "@")}, ${u("@", "@")}, ${u("@", "@")} 카드가 있다. 앞 보관함의 수를 뒤 보관함의 수로 나눈 몫이 ${u("@", "@")}이 되도록 두 카드를 한 장씩 골라 나눗셈과 그에 해당하는 곱셈을 쓰시오. 다른 짝은 되지 않는 이유도 설명하시오.`,
    editions: [
      [1, 2, 2, 3, 3, 5, 4, 9, 3, 8, 5, 9, 3, 2],
      [2, 5, 3, 7, 4, 9, 2, 7, 3, 5, 1, 3, 4, 3],
      [5, 8, 4, 7, 3, 5, 1, 2, 5, 12, 2, 9, 36, 25],
      [3, 8, 2, 7, 4, 9, 5, 9, 3, 7, 1, 4, 7, 8],
    ],
    explain([a, b, c, d, e, g, h, j, k, l, n, v, p, q]) {
      const front = [
          [a, b],
          [c, d],
          [e, g],
        ] as const,
        back = [
          [h, j],
          [k, l],
          [n, v],
        ] as const;
      const needs = back.map(([x, y]) => f(x * p, y * q));
      const { left, right } = only(
        back.flatMap((r, i) =>
          front
            .filter(([x, y]) => f(x, y) === needs[i])
            .map((l) => ({ left: l, right: r })),
        ),
      );
      const [x, y] = left,
        [z, w] = right;
      const expression = m(
        tex`${u(x, y).slice(1, -1)}\div${u(z, w).slice(1, -1)}=${f(p, q).slice(1, -1)}`,
      );
      return response(
        `${expression}, ${multiply(x, y, w, z)}`,
        mark(
          `뒤 보관함에서 한 장을 고르면 그 수로 나눠 ${f(p, q)}가 되어야 한다. 따라서 필요한 앞 카드의 수는 뒤 카드의 수에 ${f(p, q)}를 곱한 값이다.`,
          "몫과 나누는 수의 곱으로 앞 카드를 구하는 방법을 설명했다.",
          "각 앞 카드에서 목표 몫을 만들 나누는 수를 역으로 구해도 된다.",
          "목표 몫에 앞 카드의 수를 곱했다.",
        ),
        mark(
          `뒤의 세 카드를 차례로 넣으면 필요한 앞 카드의 수는 ${needs.join(", ")}이다. 앞 보관함과 크기를 비교하면 ${f(x, y)}만 있어서 뒤의 ${f(z, w)}와 짝이 된다.`,
          "뒤의 후보 중 두 장 이상에 필요한 앞 카드의 수를 구했다.",
          "아홉 짝을 실제로 나누고 통과하는 값을 보아도 된다.",
          "수의 크기가 같은지 약분하거나 통분하지 않고 겉모양만 비교했다.",
        ),
        mark(
          `선택한 식은 ${expression}이다. 나누는 카드 ${u(z, w)}만 뒤집어 ${multiply(x, y, w, z)}를 얻으므로 목표 몫과 같다.`,
          "나눗셈과 분수 곱셈 중 하나를 옳게 썼다.",
          "뒤집은 수와 원래 나누는 수의 곱이 일임도 확인할 수 있다.",
          "앞 카드와 뒤 카드를 모두 뒤집었다.",
        ),
      );
    },
    check([a, b, c, d, e, g, h, j, k, l, n, v, p, q]) {
      const front = [
          [a, b],
          [c, d],
          [e, g],
        ] as const,
        back = [
          [h, j],
          [k, l],
          [n, v],
        ] as const;
      const { x, y, z, w } = only(
        front.flatMap(([x, y]) =>
          back
            .filter(([z, w]) => x * w * q === y * z * p)
            .map(([z, w]) => ({ x, y, z, w })),
        ),
      );
      const expression = m(
        tex`${u(x, y).slice(1, -1)}\div${u(z, w).slice(1, -1)}=${f(p, q).slice(1, -1)}`,
      );
      return proof(
        `${expression}, ${multiply(x, y, w, z)}`,
        f(p, q),
        back.map(([r, s]) => f(r * p, s * q)),
        [expression, multiply(x, y, w, z)],
      );
    },
  }),
  family({
    key: "largest-proper-card-result",
    title: "숫자 카드 다섯 장으로 만드는 일 바로 아래의 몫",
    difficulty: "심화상",
    insight:
      "버릴 카드마다 두 진분수를 나누어 얻는 몫을 곱셈으로 줄여 비교하고 가장 큰 몫을 결정한다.",
    prerequisites: [earlier, "e3-2-4-4-c1", "e5-1-4-4-c2"],
    prompt: tex`숫자 카드 ${m("@")}, ${m("@")}, ${m("@")}, ${m("@")}, ${m("@")} 중 네 장을 골라 서로 다른 두 진분수를 만들고 한 분수를 다른 분수로 나눈다. 카드는 각각 한 번만 쓰고, 몫은 $1$보다 작아야 한다. 가장 큰 몫과 그 몫이 되는 나눗셈 한 가지를 쓰고, 더 큰 답이 없음을 설명하시오.`,
    editions: [
      [2, 3, 4, 6, 7],
      [2, 3, 5, 7, 9],
      [3, 4, 5, 8, 9],
      [2, 5, 6, 8, 9],
    ],
    explain(cards) {
      const rows = cards.map((discard) => {
        const [a, b, c, d] = cards.filter((n) => n !== discard);
        const products = [
          [a * d, b * c],
          [a * c, b * d],
        ]
          .filter(([x, y]) => x !== y)
          .map(([x, y]) => [Math.min(x, y), Math.max(x, y)] as const);
        const [[n, k]] = products.toSorted(([x, y], [z, w]) => z * y - x * w);
        return { discard, a, b, c, d, products, n, k };
      });
      const [{ a, b, c, d, n, k }] = rows.toSorted(
        (x, y) => y.n * x.k - x.n * y.k,
      );
      const [p, q, r, s] =
        a * d === n && b * c === k
          ? [a, b, c, d]
          : b * c === n && a * d === k
            ? [c, d, a, b]
            : [a, d, b, c];
      const valid = r < s;
      need(valid);
      return response(
        `최대 몫 ${f(n, k)}, 예 ${u(p, q)} 나누기 ${u(r, s)}`,
        mark(
          `남은 네 장으로 진분수 두 개를 만드는 짝은 세 가지뿐이다. 작은 두 수끼리와 큰 두 수끼리 짝짓거나, 첫째와 셋째 및 둘째와 넷째를 짝짓거나, 첫째와 넷째 및 둘째와 셋째를 짝짓는다. 몫이 $1$보다 작으려면 작은 분수를 앞에 놓는다.`,
          "네 장으로 만드는 진분수 짝을 두 가지 이상 나타냈다.",
          "가장 작은 카드를 어떤 카드와 짝지을지부터 정해도 된다.",
          "몫이 일보다 큰 순서도 후보에 포함했다.",
        ),
        mark(
          `나누는 분수만 뒤집어 곱하면 앞의 두 짝에서는 같은 두 곱을 나눈다. 셋째 짝에서는 가장 작은 수와 셋째 수의 곱을 둘째 수와 넷째 수의 곱으로 나눈 것이어서, 앞의 짝과 두 몫만 비교하면 된다. 두 곱이 같아 몫이 일이면 그 짝은 제외한다. ${rows.map(({ discard, products, n, k }) => `${m(discard)}을 빼면 서로 다른 몫 후보는 ${products.map(([x, y]) => f(x, y)).join(", ")}이며, 그중 최대는 ${f(n, k)}이다.`).join(" ")}`,
          "한 가지 뺄 카드에서 가능한 몫을 비교했다.",
          "카드를 하나씩 빼고 세 가지 짝을 전부 직접 계산해도 된다.",
          "나누어지는 분수의 분자와 분모를 바꾸었다.",
        ),
        mark(
          `다섯 최대 후보 중 ${f(n, k)}를 나머지와 하나씩 통분해 비교한다. ${rows
            .filter((row) => row.n * k !== n * row.k)
            .map(
              (row) =>
                `${u(n * row.k, k * row.k)}가 ${u(row.n * k, k * row.k)}보다 크다.`,
            )
            .join(
              " ",
            )} 따라서 ${f(n, k)}가 가장 크다. 예를 들어 작은 분수 ${u(p, q)}를 ${u(r, s)}로 나누면 ${multiply(p, q, s, r)}이므로 실제로 최대 몫이 된다.`,
          "최대 몫과 그것을 만드는 나눗셈 중 하나가 맞다.",
          "후보 분수끼리 작은 공통분모로 차례로 비교해도 된다.",
          "일과 같은 몫을 최대 몫으로 골랐다.",
        ),
      );
    },
    check(cards) {
      const results = cards.map((omit) => {
        const seen: { p: number; q: number; r: number; s: number }[] = [];
        for (const p of cards)
          for (const q of cards)
            for (const r of cards)
              for (const s of cards) {
                if (
                  new Set([omit, p, q, r, s]).size === 5 &&
                  p < q &&
                  r < s &&
                  p * s < q * r
                )
                  seen.push({ p, q, r, s });
              }
        return seen.toSorted(
          (a, b) => b.p * b.s * a.q * a.r - a.p * a.s * b.q * b.r,
        );
      });
      const best = results
        .map((r) => r[0])
        .toSorted((a, b) => b.p * b.s * a.q * a.r - a.p * a.s * b.q * b.r)[0];
      const [n, k] = [best.p * best.s, best.q * best.r];
      const discards = cards.filter(
        (_, i) =>
          results[i][0].p * results[i][0].s * k ===
          n * results[i][0].q * results[i][0].r,
      );
      const discard = only(discards);
      const [a, b, c, d] = cards.filter((x) => x !== discard);
      const [p, q, r, s] =
        a * d * k === n * b * c && a * d < b * c
          ? [a, b, c, d]
          : b * c * k === n * a * d && b * c < a * d
            ? [c, d, a, b]
            : [a, d, b, c];
      return proof(
        `최대 몫 ${f(n, k)}, 예 ${u(p, q)} 나누기 ${u(r, s)}`,
        "세 가지",
        [...results.map(([x]) => f(x.p * x.s, x.q * x.r))],
        [f(n, k), multiply(p, q, s, r)],
      );
    },
  }),
];
