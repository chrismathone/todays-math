import { gcd, lcm, simplify } from "@/lib/elementary/math";
import {
  adding,
  bounds,
  compare,
  comparing,
  equalFractions,
  factorPairs,
  family,
  fractionForm,
  m,
  mark,
  minus,
  mixedForm,
  only,
  plus,
  proof,
  range,
  raw,
  rectangularArea,
  reduction,
  requireCondition,
  response,
  show,
  subtracting,
  tex,
  times,
  type Fraction,
} from "./shared";

const one: Fraction = [1, 1];
const mixed = (whole: number, top: number, den: number): Fraction => [
  whole * den + top,
  den,
];
const improp = (a: Fraction) => raw(...a);
const space = (value: Fraction) => m(show(value));
const resultOfEquation = (value: Fraction) => `=${show(value)}$`;
const product = (a: Fraction, b: Fraction) =>
  m(tex`${improp(a)}\times${improp(b)}=${show(times(a, b))}`);
const chain = (base: Fraction, a: Fraction, b: Fraction) =>
  times(times(base, a), b);
const three = (base: Fraction, a: Fraction, b: Fraction) =>
  m(
    tex`${improp(base)}\times${improp(a)}\times${improp(b)}=${show(chain(base, a, b))}`,
  );
const absolute = ([a, d]: Fraction): Fraction => [Math.abs(a), d];
const rank = (a: Fraction, b: Fraction) => {
  const delta = minus(a, b);
  return delta[0] === 0
    ? "두 장의 넓이가 같음"
    : `${delta[0] > 0 ? "가" : "나"}가 ${space(absolute(delta))}제곱미터 더 넓음`;
};
const scaled = (base: Fraction, value: Fraction) => {
  const delta = minus(value, base);
  return `마지막 길이 ${space(value)}미터, ${delta[0] === 0 ? "처음과 같음" : `처음보다 ${space(absolute(delta))}미터 ${delta[0] > 0 ? "늘어남" : "줄어듦"}`}`;
};
const deltaEquation = (a: Fraction, b: Fraction) => {
  const [hi, lo] = compare(a, b) >= 0 ? [a, b] : [b, a];
  return combine(hi, lo, "-");
};
function combine(first: Fraction, second: Fraction, operator: "+" | "-") {
  const a = simplify(...first);
  const b = simplify(...second);
  const den = lcm(a[1], b[1]);
  const result = operator === "+" ? plus(a, b) : minus(a, b);
  const common = `${raw(a[0] * (den / a[1]), den)}${operator}${raw(b[0] * (den / b[1]), den)}`;
  const initial = `${show(a)}${operator}${show(b)}`;
  return m(
    `${initial}${common === initial ? "" : `=${common}`}=${show(result)}`,
  );
}
const change = (step: number, result: Fraction) =>
  `${step === 1 ? "늘리는 장치" : "줄이는 장치"}의 설정을 바꿈, ${space(result)}미터`;
const names = ["가", "나", "다"] as const;
const endOrder = (i: number) => {
  const rest = range(0, 2).filter((n) => n !== i);
  return `${names[i]} → ${names[rest[0]]} → ${names[rest[1]]}, ${names[i]} → ${names[rest[1]]} → ${names[rest[0]]}`;
};
const orderResult = (i: number, value: Fraction) =>
  `${space(value)}킬로그램, 순서 ${endOrder(i)}`;
const pairList = (
  values: readonly (readonly [number, number])[],
  d: number,
  e: number,
) => values.map(([p, q]) => m(`(${raw(p, d)},${raw(q, e)})`)).join(", ");

export const mixedProducts = [
  family({
    key: "stretch-then-fold",
    lesson: 4,
    difficulty: "심화하",
    title: "늘렸다가 접어 넣은 장식 끈",
    insight:
      "같은 처음 길이에 두 배수를 연이어 적용하고, 두 배수의 곱과 $1$의 비교로 처음보다 늘었는지 줄었는지 설명한다.",
    prerequisites: [comparing, subtracting],
    prompt: tex`길이가 ${mixedForm}미터인 장식 끈을 처음 길이의 ${mixedForm}배로 늘렸다. 늘어난 끈의 ${fractionForm}만큼만 꺼내 장식에 쓴다. 장식에 쓴 길이를 구하시오. 이 길이가 처음 길이와 같아졌는지, 아니면 처음과 몇 미터 차이 나는지 두 배수를 함께 이용해 설명하시오.`,
    editions: [
      [2, 1, 2, 1, 1, 2, 2, 3],
      [1, 3, 4, 1, 1, 3, 3, 5],
      [2, 1, 3, 1, 2, 5, 4, 5],
      [1, 2, 5, 1, 3, 4, 2, 3],
    ],
    explain([w, p, d, v, q, e, s, t]) {
      const base = mixed(w, p, d),
        stretch = mixed(v, q, e),
        portion = [s, t] as const,
        factor = times(stretch, portion),
        value = times(base, factor),
        sign = compare(factor, one);
      return response(
        scaled(base, value),
        mark(
          `처음 끈의 길이인 ${space(base)}미터는 ${m(improp(base))}미터이다. 늘리는 배수 ${space(stretch)}는 ${m(improp(stretch))}이다. 늘린 뒤의 끈에서 다시 일부를 고르므로 처음에 두 배수를 연달아 곱해야 한다.`,
          "두 배수를 어느 기준에 곱하는지 밝혔다.",
          "늘린 뒤의 길이를 먼저 계산하고 그 일부를 구해도 된다.",
          "꺼내는 분수를 처음 끈에 곱했다.",
        ),
        mark(
          `두 배수의 곱은 ${product(stretch, portion)}이다. 따라서 처음에 비해 장식에 쓰는 길이는 ${sign > 0 ? "더 길다." : sign < 0 ? "더 짧다." : "같다."} 처음 길이에 이 배수를 곱한 ${product(base, factor)}미터를 쓴다.`,
          "두 배수의 곱을 구하거나 그 값을 $1$과 비교했다.",
          "늘린 길이와 장식에 쓴 길이를 차례로 구해 처음 길이와 비교해도 된다.",
          "늘리는 배수만 보고 최종 길이가 반드시 더 길다고 했다.",
        ),
        mark(
          `처음 길이를 ${space(base)}미터, 장식에 쓴 길이를 ${space(value)}미터로 놓고 큰 길이에서 작은 길이를 빼면 ${deltaEquation(base, value)}미터이다. 따라서 ${sign === 0 ? "장식에 쓴 길이와 처음 길이가 같다." : `장식에 쓴 끈이 처음보다 ${space(absolute(minus(base, value)))}미터 ${sign > 0 ? "더 길다." : "더 짧다."}`}`,
          "두 길이의 차를 구했다.",
          "차이에 해당하는 배수와 처음 길이를 곱해 변화량을 얻어도 된다.",
          "두 배수의 차를 그대로 길이의 차라고 했다.",
        ),
      );
    },
    check([w, p, d, v, q, e, s, t]) {
      const a = w * d + p,
        b = v * e + q;
      const value = [a * b * s, d * e * t] as const,
        base = [a, d] as const;
      return proof(
        scaled(base, value),
        [improp(base), improp([b, e])],
        [resultOfEquation(value), resultOfEquation([b * s, e * t])],
        deltaEquation(base, value),
      );
    },
  }),
  family({
    key: "wider-but-shorter-covers",
    lesson: 4,
    difficulty: "심화하",
    title: "가로로는 넓고 세로로는 짧은 덮개",
    insight:
      "한쪽이 가로만 긴 상황에서는 두 방향을 함께 곱해 비교해야 한다. 크다고 단정한 가로 비교를 실제 넓이 차로 검토한다.",
    prerequisites: [rectangularArea, comparing, subtracting],
    prompt: tex`직사각형 덮개 가의 가로는 ${mixedForm}미터, 세로는 ${mixedForm}미터이다. 덮개 나의 가로는 ${mixedForm}미터, 세로는 ${mixedForm}미터이다. 친구는 가로가 긴 나 덮개의 넓이가 더 크다고 한다. 이 말을 검토하고 두 덮개의 넓이가 다르면 어느 쪽이 몇 제곱미터 더 넓은지 구하시오.`,
    editions: [
      [1, 1, 2, 1, 3, 4, 1, 3, 4, 1, 1, 4],
      [2, 1, 4, 1, 1, 2, 2, 1, 2, 1, 2, 5],
      [1, 1, 3, 1, 1, 2, 1, 3, 5, 1, 1, 4],
      [2, 1, 5, 1, 3, 4, 2, 1, 2, 1, 1, 2],
    ],
    explain([w, p, d, h, q, e, x, r, f, y, s, g]) {
      const a = mixed(w, p, d),
        b = mixed(h, q, e),
        c = mixed(x, r, f),
        z = mixed(y, s, g),
        first = times(a, b),
        second = times(c, z);
      return response(
        rank(first, second),
        mark(
          `덮개 넓이는 가로와 세로를 곱해야 구할 수 있다. 가 덮개의 가로와 세로를 가분수로 고치면 ${m(improp(a))}미터와 ${m(improp(b))}미터이다. 따라서 가의 넓이는 ${product(a, b)}제곱미터이다.`,
          "가 덮개의 두 길이를 가분수로 바꾸었다.",
          "직사각형을 자연수 길이 부분과 분수 길이 부분으로 나누어도 된다.",
          "가로와 세로를 더해 넓이를 구했다.",
        ),
        mark(
          `나 덮개의 가로와 세로는 가분수로 ${m(improp(c))}미터와 ${m(improp(z))}미터이다. 나의 가로는 더 길지만 세로는 더 짧으므로 두 길이를 곱한다. 나의 넓이는 ${product(c, z)}제곱미터이다.`,
          "나 덮개의 두 길이를 모두 계산에 사용했다.",
          "두 덮개에서 가로와 세로의 역할을 바꾸어도 넓이는 같다.",
          "가로가 긴 덮개가 더 넓다고 결론 내렸다.",
        ),
        mark(
          `큰 넓이에서 작은 넓이를 뺀 값은 ${deltaEquation(first, second)}제곱미터이다. 계산한 결과 ${compare(first, second) === 0 ? "두 덮개의 넓이는 같다." : `${compare(first, second) > 0 ? "가" : "나"} 덮개가 ${space(absolute(minus(first, second)))}제곱미터 더 넓다.`}`,
          "두 넓이를 비교해 어느 쪽이 더 넓거나 같다고 판단했다.",
          "가분수 상태에서 통분하여 차이를 구해도 된다.",
          "두 가로의 차를 넓이 차로 답했다.",
        ),
      );
    },
    check([w, p, d, h, q, e, x, r, f, y, s, g]) {
      const a = [(w * d + p) * (h * e + q), d * e] as const,
        b = [(x * f + r) * (y * g + s), f * g] as const;
      requireCondition(
        (x * f + r) * d > (w * d + p) * f && (h * e + q) * g > (y * g + s) * e,
      );
      return proof(
        rank(a, b),
        resultOfEquation(a),
        resultOfEquation(b),
        deltaEquation(a, b),
      );
    },
  }),
  family({
    key: "single-setting-replacement",
    lesson: 4,
    difficulty: "심화중",
    title: "바뀐 끈 손질 장치의 설정",
    insight:
      "동일한 새 분수를 두 자리 중 한 자리씩 바꾸어 넣은 결과를 각각 예측하고 실측과 맞는 자리를 밝힌다.",
    prerequisites: [comparing, equalFractions],
    prompt: tex`처음 길이가 ${mixedForm}미터인 끈은 늘리는 장치를 지나면 들어간 길이의 ${mixedForm}배가 되고, 그다음 줄이는 장치를 지나면 들어간 길이의 ${fractionForm}이 된다. 어느 날 한 장치의 배수만 ${fractionForm}으로 잘못 설정되어 결과가 ${fractionForm}미터가 되었다. 어느 장치의 설정이 바뀌었는지 두 가능성을 모두 계산하여 설명하시오.`,
    editions: [
      [2, 1, 2, 1, 1, 5, 3, 4, 4, 5, 12, 5],
      [1, 3, 5, 1, 1, 4, 2, 3, 3, 4, 4, 5],
      [2, 1, 4, 1, 1, 3, 4, 5, 2, 3, 6, 5],
      [1, 1, 2, 1, 2, 5, 5, 6, 4, 7, 5, 7],
    ],
    explain([w, p, d, v, q, e, b, f, c, g, z, h]) {
      const base = mixed(w, p, d),
        grow = mixed(v, q, e),
        cut = [b, f] as const,
        wrong = [c, g] as const,
        observed = [z, h] as const;
      const first = chain(base, wrong, cut),
        second = chain(base, grow, wrong);
      return response(
        change(compare(first, observed) === 0 ? 1 : 2, observed),
        mark(
          `처음 길이는 ${m(improp(base))}미터이고 늘리는 원래 배수는 ${m(improp(grow))}이다. 늘리는 장치만 설정이 바뀌었다면 줄이는 장치의 ${m(improp(cut))}은 그대로이다. 이때 길이는 ${three(base, wrong, cut)}미터이다.`,
          "첫 번째 가능성에서 바뀐 배수만 골라 곱했다.",
          "장치마다 나온 중간 길이를 두 식으로 나누어 써도 된다.",
          "두 장치의 배수를 모두 새 분수로 바꿨다.",
        ),
        mark(
          `줄이는 장치만 바뀌었다면 처음 끈에 원래대로 ${m(improp(grow))}를 곱한 뒤 ${m(improp(wrong))}을 곱한다. 이때 길이는 ${three(base, grow, wrong)}미터이다.`,
          "두 번째 가능성에서 처음 장치의 원래 배수를 유지했다.",
          "공통으로 들어가는 바뀐 배수까지 먼저 곱해 두고 남은 원래 배수를 구별해 곱해도 된다.",
          "어느 장치를 바꿔도 곱하는 세 수가 같다고 여겼다.",
        ),
        mark(
          `실제로는 ${space(observed)}미터였다. 가능한 두 결과 ${space(first)}미터와 ${space(second)}미터 중 이와 같은 값은 ${compare(first, observed) === 0 ? "늘리는 장치" : "줄이는 장치"}를 바꿨을 때의 길이뿐이다.`,
          "실제 길이와 예상 결과를 비교해 바뀐 장치를 가렸다.",
          "두 예측값의 분모를 같게 한 뒤 실측값을 끼워 비교해도 된다.",
          "실제 결과를 장치 하나의 배수로 보았다.",
        ),
      );
    },
    check([w, p, d, v, q, e, b, f, c, g, z, h]) {
      const a = w * d + p,
        x = v * e + q;
      const outcomes = [
        [a * c * b, d * g * f],
        [a * x * c, d * e * g],
      ] as const;
      const idx = only(
        [0, 1].filter((i) => outcomes[i][0] * h === z * outcomes[i][1]),
      );
      return proof(
        change(idx + 1, [z, h]),
        resultOfEquation(outcomes[0]),
        resultOfEquation(outcomes[1]),
        space([z, h]),
      );
    },
  }),
  family({
    key: "two-streams-one-finish",
    lesson: 4,
    difficulty: "심화중",
    title: "따로 손질했다 합친 염색물의 양",
    insight:
      "먼저 갈라진 두 흐름을 따로 계산하여 합하고, 합쳐진 양에 마지막 비율을 적용한다.",
    prerequisites: [adding, subtracting],
    prompt: tex`염색물 ${mixedForm}리터를 준비했다. 전체의 ${fractionForm}은 그대로 두고, 나머지에 맑은 물을 섞어 그 나머지 양의 ${mixedForm}배로 만들었다. 그대로 둔 염색물과 물을 섞은 염색물을 한 통에 합쳤다. 이 통에 든 양의 ${fractionForm}을 작업에 쓰면 실제로 쓰는 염색물은 몇 리터인지 구하시오. 각각의 배수를 어느 양에 곱해야 하는지 설명하시오.`,
    editions: [
      [2, 1, 2, 1, 5, 1, 1, 4, 3, 5],
      [3, 1, 3, 2, 5, 1, 1, 2, 1, 2],
      [2, 1, 4, 1, 3, 1, 2, 3, 3, 4],
      [1, 3, 4, 3, 7, 1, 3, 4, 2, 3],
    ],
    explain([w, p, d, a, b, v, q, e, c, f]) {
      const base = mixed(w, p, d),
        untouched = times(base, [a, b]),
        rem = minus(base, untouched),
        grow = mixed(v, q, e),
        prepared = times(rem, grow),
        joined = plus(untouched, prepared),
        used = times(joined, [c, f]);
      return response(
        `${space(used)}리터`,
        mark(
          `그대로 두는 양은 처음 ${m(improp(base))}리터의 일부이므로 ${product(base, [a, b])}리터이다. 물을 섞을 나머지는 ${combine(base, untouched, "-")}리터이다.`,
          "물 섞지 않을 양을 처음 양의 일부로 구했다.",
          "처음 양에 전체에서 그대로 두는 몫을 뺀 분수를 곱해도 된다.",
          "처음 양 전부가 물을 섞을 분량이라고 했다.",
        ),
        mark(
          `나머지에만 물을 섞으므로 ${m(improp(grow))}를 곱할 때에는 ${space(rem)}리터가 기준이다. 물을 섞어 만든 양은 ${product(rem, grow)}리터이고, 그대로 둔 몫과 합하면 ${combine(untouched, prepared, "+")}리터이다.`,
          "물 섞은 부분에만 배수를 곱했다.",
          "물을 추가하여 늘어난 양을 구한 뒤 처음 양에만 더해도 된다.",
          "이미 그대로 둔 양에 같은 배수를 다시 곱했다.",
        ),
        mark(
          `작업에 실제로 쓰는 분수의 기준은 두 양을 합한 ${space(joined)}리터이다. 따라서 작업에 쓰는 양은 ${product(joined, [c, f])}리터이다.`,
          "합친 양에 마지막 분수를 적용했다.",
          "두 몫에서 실제로 쓸 양을 각각 계산하고 합해도 된다.",
          "한쪽에서만 작업에 쓸 양을 골랐다.",
        ),
      );
    },
    check([w, p, d, a, b, v, q, e, c, f]) {
      const n = w * d + p,
        g = v * e + q;
      const up = [n * a, d * b] as const,
        expanded = [n * (b - a) * g, d * b * e] as const;
      const joined = [n * (a * e + (b - a) * g), d * b * e] as const;
      const out = [joined[0] * c, joined[1] * f] as const;
      return proof(
        `${space(out)}리터`,
        resultOfEquation(up),
        [resultOfEquation(expanded), resultOfEquation(joined)],
        resultOfEquation(out),
      );
    },
  }),
  family({
    key: "best-order-for-fixed-loss",
    lesson: 4,
    difficulty: "심화상",
    title: "한 번 덜어 낸 뒤 남는 양이 가장 큰 순서",
    insight:
      "세 번 곱하는 순서는 기본 결과에 영향을 주지 않지만, 일정량을 덜어 내면 그 손실에 곱해지는 뒤쪽 배수가 달라진다.",
    prerequisites: ["e5-1-5-4-c1", comparing, "e3-2-1-3-c2"],
    prompt: tex`처음 혼합물은 ${mixedForm}킬로그램이다. 가, 나, 다 처리 장치를 한 번씩 아무 순서로 사용한다. 각 장치에서 나온 양은 그 장치에 들어간 양의 가는 ${fractionForm}배, 나는 ${fractionForm}배, 다는 ${fractionForm}배이다. 세 배수에서 $1$보다 큰 것은 혼합물을 늘리고 작은 것은 줄인다. 맨 처음 사용한 장치에서 나온 혼합물 중 ${fractionForm}킬로그램만 덜어 버리고, 그 뒤에는 덜어 버리지 않는다. 세 장치를 모두 거친 뒤 가능한 가장 큰 양과 그 양을 얻는 모든 처리 순서를 구하시오.`,
    editions: [
      [2, 1, 2, 3, 2, 2, 3, 4, 3, 1, 4],
      [3, 1, 3, 3, 4, 5, 3, 4, 3, 1, 3],
      [1, 3, 4, 5, 4, 3, 2, 2, 3, 1, 4],
      [2, 2, 5, 3, 2, 4, 5, 5, 3, 1, 5],
    ],
    explain([w, p, d, a, b, c, e, g, h, loss, l]) {
      const base = mixed(w, p, d),
        ratios = [
          [a, b],
          [c, e],
          [g, h],
        ] as const,
        waste = [loss, l] as const;
      const whole = ratios.reduce((value, r) => times(value, r), base);
      const otherStages = [
        [ratios[1], ratios[2]],
        [ratios[0], ratios[2]],
        [ratios[0], ratios[1]],
      ] as const;
      const losses = otherStages.map(([first, second]) =>
        chain(waste, first, second),
      );
      const results = losses.map((z) => minus(whole, z));
      const best = only(
        [0, 1, 2].filter((i) =>
          results.every((p) => compare(results[i], p) >= 0),
        ),
      );
      return response(
        orderResult(best, results[best]),
        mark(
          `덜어 버리는 양이 없으면 어느 순서에서나 처음 ${m(improp(base))}킬로그램에 세 배수를 모두 곱한다. 결과는 ${m(tex`${improp(base)}\times${ratios.map(improp).join(tex`\times`)}=${show(whole)}`)}킬로그램이다.`,
          "빠지는 양이 없을 때의 기본 결과를 구하는 식을 세웠다.",
          "어느 순서나 곱하는 수가 같다는 점을 설명해도 된다.",
          "배수를 모두 더해 최종 양을 구했다.",
        ),
        mark(
          `처음 장치 뒤에 덜어 낸 ${space(waste)}킬로그램은 뒤의 두 장치를 통과했을 몫이기도 하다. 그래서 최종 양에서 줄어드는 몫은 남은 두 배수를 곱해 구한다. ${otherStages.map(([first, second], i) => `${names[i]}를 먼저 쓰면 ${three(waste, first, second)}킬로그램이다.`).join(" ")}`,
          "빠진 양에 아직 남은 두 장치의 배수를 곱해야 함을 밝혔다.",
          "처리 순서별로 처음 장치에서 나온 양에서 덜어 낸 뒤 남은 두 곱을 직접 계산해도 된다.",
          "최종 양에서 처음 덜어 낸 양만 똑같이 뺐다.",
        ),
        mark(
          `덜어 내지 않을 때의 최종 양은 모두 같으므로 줄어드는 몫이 가장 작을 때 가장 많이 남는다. 가장 작은 몫은 ${space(losses[best])}킬로그램으로 ${names[best]}를 먼저 쓸 때이다. 따라서 ${combine(whole, losses[best], "-")}킬로그램이 남는다. 뒤의 두 장치에서는 더 덜어 내지 않으므로 두 배수의 순서를 바꾸어도 같다. 가능한 순서는 ${endOrder(best)}이다.`,
          "덜어 낸 몫을 비교하거나 가장 많은 순서 하나를 바르게 구했다.",
          "세 장치를 쓰는 여섯 순서를 모두 계산해서 가장 큰 양을 찾아도 된다.",
          "첫 장치를 정한 뒤 남은 두 장치의 순서를 하나만 인정했다.",
        ),
      );
    },
    check([w, p, d, a, b, c, e, g, h, loss, l]) {
      const rs = [
          [a, b],
          [c, e],
          [g, h],
        ] as const,
        base = w * d + p;
      const possible = range(0, 2).flatMap((i) =>
        range(0, 2)
          .filter((j) => j !== i)
          .map((j) => {
            const k = 3 - i - j,
              [ri, di] = rs[i],
              [rj, dj] = rs[j],
              [rk, dk] = rs[k];
            const x = base * ri * l - loss * d * di;
            requireCondition(x > 0);
            return { i, value: [x * rj * rk, d * di * l * dj * dk] as const };
          }),
      );
      const max = possible.filter((trial) =>
        possible.every((other) => compare(trial.value, other.value) >= 0),
      );
      requireCondition(max.length === 2 && max[0].i === max[1].i);
      const { i, value } = max[0];
      const baseline = [base * a * c * g, d * b * e * h] as const;
      return proof(
        orderResult(i, value),
        resultOfEquation(baseline),
        rs.map(([r, s]) =>
          resultOfEquation([(loss * a * c * g) / r, (l * b * e * h) / s]),
        ),
        [resultOfEquation(value), endOrder(i)],
      );
    },
  }),
  family({
    key: "integer-output-card-pairs",
    lesson: 4,
    difficulty: "심화상",
    title: "설정 카드 두 장과 자연수 눈금",
    insight:
      "대분수와 두 분모를 먼저 약분해 분자의 곱 조건을 구하고, 분자 약수 짝에 카드 범위와 두 배수의 대소 조건을 적용한다.",
    prerequisites: [factorPairs, comparing, reduction, bounds],
    prompt: tex`처음 끈의 길이는 ${mixedForm}미터이다. 가 기계와 나 기계를 차례로 지나며, 들어간 길이에 각각 카드의 분수를 곱한다. 가 기계의 카드는 분모가 $@$인 모든 진분수, 나 기계의 카드는 분모가 $@$인 모든 진분수로 만들었다. 약분되는 카드도 그대로 포함한다. 가 카드에 적힌 분수는 나 카드에 적힌 분수보다 커야 한다. 마지막 길이가 $@$미터 이상 $@$미터 이하인 자연수 미터가 되도록 카드 한 장씩을 고른다. 가능한 (가 카드, 나 카드)의 짝을 모두 쓰고 빠진 짝이 없는 까닭을 설명하시오.`,
    editions: [
      [7, 1, 2, 5, 6, 1, 3],
      [8, 2, 5, 6, 7, 1, 4],
      [10, 1, 2, 6, 7, 2, 5],
      [9, 1, 3, 7, 8, 2, 4],
    ],
    explain([w, p, d, a, b, lo, hi]) {
      const base = mixed(w, p, d),
        den = d * a * b,
        div = gcd(base[0], den),
        unit = den / div;
      const totals = range(lo, hi).map((k) => k * unit);
      const options = totals.map(
        (t) =>
          [
            t,
            range(1, a - 1)
              .filter((x) => t % x === 0 && t / x < b)
              .map((x) => [x, t / x] as const),
          ] as const,
      );
      const wins = options.flatMap(([, pairs]) =>
        pairs.filter(([x, y]) => x * b > y * a),
      );
      return response(
        pairList(wins, a, b),
        mark(
          `처음 수를 가분수 ${m(improp(base))}로 고친다. 마지막 길이는 카드의 두 분자를 곱한 수에 ${m(raw(base[0], den))}를 곱한 값이다. 분자와 분모를 ${m(div)}로 약분하면 ${m(raw(1, unit))}이므로, 마지막 자연수 길이 ${m(lo)}미터부터 ${m(hi)}미터까지에 맞는 분자끼리의 곱은 ${totals.map(m).join(", ")}뿐이다.`,
          "처음 길이를 가분수로 바꾸거나 분모들의 곱을 정했다.",
          "가능한 마지막 길이마다 분모를 곱해 두 분자의 곱을 구해도 된다.",
          "마지막 길이와 분자끼리의 곱이 같다고 두었다.",
        ),
        mark(
          `가의 분자는 ${m(1)}부터 ${m(a - 1)}까지, 나의 분자는 ${m(1)}부터 ${m(b - 1)}까지이다. 한쪽 분자를 정하면 다른 쪽 분자는 곱을 그 분자로 나눈 값이다. ${options.map(([t, pairs]) => (pairs.length ? `곱이 ${m(t)}일 때 맞는 카드 짝은 ${pairList(pairs, a, b)}이다.` : `곱이 ${m(t)}일 때는 범위에 드는 짝이 없다.`)).join(" ")}`,
          "각 분모에 맞는 분자 범위나 분자 약수 짝을 구했다.",
          "가능한 분자 짝을 작은 표에 쓰고 조건에 맞는 곱만 남겨도 된다.",
          "가와 나의 분자 범위를 서로 바꾸어 넣었다.",
        ),
        mark(
          `짝마다 분수를 비교할 때 공통 분모 ${m(a * b)}을 쓸 수 있다. ${options.flatMap(([, pairs]) => pairs.map(([x, y]) => `${pairList([[x, y]], a, b)}의 분자는 ${m(x * b)}와 ${m(y * a)}`)).join(", ")}이다. 왼쪽 분자가 오른쪽 분자보다 큰 짝만 남기면 ${pairList(wins, a, b)}이다.`,
          "카드의 분모가 다를 때 두 분수를 통분하여 비교했다.",
          "분수를 눈금에 놓고 가가 더 큰 짝만 남겨도 된다.",
          "원래 카드에 적힌 분자만 보고 어느 분수가 큰지 정했다.",
        ),
      );
    },
    check([w, p, d, a, b, lo, hi]) {
      const base = w * d + p,
        den = d * a * b,
        unit = den / gcd(base, den);
      requireCondition(base % (den / unit) === 0 && base / (den / unit) === 1);
      const candidates = range(1, a - 1).flatMap((x) =>
        range(1, b - 1)
          .filter(
            (y) =>
              (base * x * y) % den === 0 &&
              base * x * y >= lo * den &&
              base * x * y <= hi * den,
          )
          .map((y) => [x, y] as const),
      );
      const wins = candidates
        .filter(([x, y]) => x * b > y * a)
        .sort(([x, y], [i, j]) => x * y - i * j || x - i);
      requireCondition(wins.length > 0 && candidates.length > wins.length);
      return proof(
        pairList(wins, a, b),
        [
          raw(1, unit),
          range(lo, hi)
            .map((n) => m(n * unit))
            .join(", "),
        ],
        pairList([candidates[0]], a, b),
        pairList(wins, a, b),
      );
    },
  }),
];
