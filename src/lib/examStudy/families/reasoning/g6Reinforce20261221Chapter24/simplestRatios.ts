import { divisors, lcm, simplify } from "@/lib/elementary/math";
import {
  credit,
  f,
  family,
  frac,
  gcd,
  list,
  m,
  proof,
  range,
  ratio,
  requireCondition,
  simplest,
  solution,
} from "./shared";

const ticks = (value: number, scale: number) => Math.round(value * scale);

export const simplestRatios = [
  family({
    key: "leftover-decimals",
    lesson: 2,
    difficulty: "심화하",
    title: "쓰고 남은 두 물감의 양을 자연수의 비로 적기",
    insight:
      "사용 전 양과 사용량을 섞어 비교하지 않고 각 남은 양을 구한 뒤 같은 배로 자연수화한다.",
    prerequisites: ["e6-2-4-1-c3", "e4-2-3-5-c1"],
    prompt:
      "가 물감 $@$ L 중 $@$ L를 쓰고, 나 물감 $@$ L 중 $@$ L를 썼습니다. 남은 가 물감의 양과 남은 나 물감의 양의 비를 가장 간단한 자연수의 비로 나타내는 풀이 과정과 답을 쓰시오.",
    editions: [
      [4.8, 1.2, 6.7, 2.2],
      [3.2, 0.8, 4.6, 1.4],
      [6.5, 1.5, 4.9, 1.4],
      [5.7, 1.5, 5.8, 0.4],
    ],
    explain([a, u, b, v]) {
      const x = ticks(a, 10) - ticks(u, 10),
        y = ticks(b, 10) - ticks(v, 10),
        g = gcd(x, y),
        answer = simplest(x, y);
      return solution(
        answer,
        credit(
          `남은 가 물감은 ${m(`${a}-${u}=${x / 10}`)} L이다. 남은 나 물감은 ${m(`${b}-${v}=${y / 10}`)} L이다.`,
          "한 종류에서 남은 양을 바르게 구했다.",
          "각 물감 양을 눈금의 칸 수로 고쳐 남은 칸 수를 구해도 된다.",
          "두 종류의 사용량끼리 빼서 남은 양으로 삼음",
        ),
        credit(
          `남은 양의 비는 ${ratio(x / 10, y / 10)}이다. 두 항을 같은 ${m(10)}배로 늘려 자연수의 비 ${ratio(x, y)}로 나타낸다.`,
          "두 항에 똑같이 곱해야 비가 유지된다고 밝혔다.",
          "두 양을 모두 데시리터로 고쳐도 된다.",
          "한 항만 소수점을 옮김",
        ),
        credit(
          `두 자연수의 최대공약수는 ${m(g)}이다. 두 항을 이 수로 함께 나눈 가장 간단한 비는 ${answer}이다.`,
          "두 자연수에서 같은 공약수를 찾아 나누었다.",
          "공약수가 더 이상 없을 때까지 차례로 나누어도 된다.",
          "자연수의 비가 되었다는 이유로 더 줄일 수 있는 비를 그대로 둠",
        ),
      );
    },
    check([a, u, b, v]) {
      const left = ticks(a - u, 10),
        right = ticks(b - v, 10),
        g = divisors(left)
          .filter((k) => right % k === 0)
          .at(-1)!;
      requireCondition(left > 0 && right > 0 && g > 1);
      const answer = ratio(left / g, right / g);
      return proof(
        answer,
        [m(`${a}-${u}=${left / 10}`), m(`${b}-${v}=${right / 10}`)],
        ratio(left, right),
        [g, answer],
      );
    },
  }),
  family({
    key: "fraction-per-piece",
    lesson: 2,
    difficulty: "심화하",
    title: "각각 등분한 두 줄에서 한 조각끼리 비교하기",
    insight:
      "분수로 주어진 전체 길이를 각 조각 수로 먼저 나누고 분모의 공배수를 이용해 한 조각 길이의 비를 줄인다.",
    prerequisites: ["e6-1-1-2-c2", "e6-2-4-1-c3"],
    prompt:
      "$\\frac{@}{@}$ m인 가 줄을 똑같이 $@$조각으로, $\\frac{@}{@}$ m인 나 줄을 똑같이 $@$조각으로 자릅니다. 가 줄 한 조각의 길이와 나 줄 한 조각의 길이의 비를 가장 간단한 자연수의 비로 나타내는 풀이 과정과 답을 쓰시오.",
    editions: [
      [3, 4, 2, 5, 6, 3],
      [5, 6, 4, 7, 8, 2],
      [7, 9, 3, 3, 5, 2],
      [5, 8, 3, 7, 12, 2],
    ],
    explain([a, b, i, c, d, j]) {
      const x = b * i,
        y = d * j,
        k = lcm(x, y),
        p = (a * k) / x,
        q = (c * k) / y,
        answer = simplest(p, q);
      return solution(
        answer,
        credit(
          `한 조각의 길이는 각 줄의 전체 길이를 그 줄의 조각 수로 나누어 구한다. 가 줄은 ${f(a, x)} m, 나 줄은 ${f(c, y)} m이다.`,
          "두 줄 중 한 조각의 길이를 바르게 구했다.",
          "전체 줄을 각각 같은 크기로 등분한 그림을 그려 길이를 구해도 된다.",
          "한 조각 길이를 구하지 않고 전체 길이의 비를 씀",
        ),
        credit(
          `가 줄 한 조각은 ${m(frac(a, x))} m, 나 줄 한 조각은 ${m(frac(c, y))} m로도 쓸 수 있다. 두 분모 ${m(x)}와 ${m(y)}의 공배수인 ${m(k)}를 비의 두 항에 곱하면 ${ratio(p, q)}이다.`,
          "두 분모의 공배수를 구했다.",
          "두 길이를 같은 분모로 통분해 분자의 비를 써도 된다.",
          "분모가 다른 분수의 분자만 비교함",
        ),
        credit(
          `두 자연수의 최대공약수는 ${m(gcd(p, q))}이다. 두 항을 이 수로 함께 나누면 가장 간단한 자연수의 비는 ${answer}이다.`,
          "두 항에 함께 적용할 공약수를 확인했다.",
          "더 줄일 수 없다는 점을 두 항의 공약수로 확인해도 된다.",
          "한 항만 공약수로 나눔",
        ),
      );
    },
    check([a, b, i, c, d, j]) {
      requireCondition(i > 1 && j > 1 && a < b && c < d);
      const x = b * i,
        y = d * j,
        k = range(1, x * y).find((n) => n % x === 0 && n % y === 0)!;
      const p = (a * k) / x,
        q = (c * k) / y;
      const [top, bottom] = simplify(a * y, c * x);
      return proof(
        ratio(top, bottom),
        [f(a, x), f(c, y)],
        [k, ratio(p, q)],
        [p / top, ratio(top, bottom)],
      );
    },
  }),
  family({
    key: "back-to-full",
    lesson: 2,
    difficulty: "심화중",
    title: "서로 다르게 찬 두 물통을 가득 채웠을 때의 비",
    insight:
      "남은 물의 양과 채운 비율을 구별하고 각 물통의 전체 용량을 역산한 뒤 두 소수의 비를 줄인다.",
    prerequisites: ["e6-2-1-4-c2", "e6-2-4-1-c3"],
    prompt:
      "가 통은 전체 용량의 $\\frac{@}{@}$만큼 채웠더니 물이 $@$ L이고, 나 통은 전체 용량의 $\\frac{@}{@}$만큼 채웠더니 물이 $@$ L입니다. 가 통과 나 통을 각각 가득 채웠을 때의 용량의 비를 가장 간단한 자연수의 비로 나타내는 풀이 과정과 답을 쓰시오.",
    editions: [
      [2, 3, 1.6, 3, 5, 1.8],
      [3, 4, 2.1, 2, 5, 1.44],
      [4, 5, 3.2, 3, 7, 1.5],
      [3, 5, 2.52, 5, 8, 2.75],
    ],
    explain([a, b, p, c, d, q]) {
      const x = (ticks(p, 100) / a) * b,
        y = (ticks(q, 100) / c) * d,
        scale = x % 10 === 0 && y % 10 === 0 ? 10 : 100;
      const u = (x * scale) / 100,
        v = (y * scale) / 100,
        answer = simplest(u, v);
      return solution(
        answer,
        credit(
          `가 통의 전체를 구하려면 현재 양을 채운 비율로 나눈다. 가 통의 전체를 ${m(b)}몫으로 보면 지금 물 ${m(p)} L는 ${m(a)}몫이다. 한 몫은 ${m(ticks(p, 100) / a / 100)} L이므로 가 통의 용량은 ${m(x / 100)} L이다.`,
          "가 통에서 현재 양이 몇 몫인지 구별했다.",
          "가 통의 현재 용량을 채운 비율로 나누어도 된다.",
          "현재 물의 양에 채운 비율을 한 번 더 곱함",
        ),
        credit(
          `나 통의 전체는 ${m(d)}몫이고 지금 물 ${m(q)} L는 ${m(c)}몫이다. 한 몫은 ${m(ticks(q, 100) / c / 100)} L이므로 나 통의 용량은 ${m(y / 100)} L이다.`,
          "나 통의 한 몫을 바르게 구했다.",
          "나 통의 전체 용량에 비율을 곱하여 현재 양이 나오는지 확인해도 된다.",
          "가 통과 나 통의 한 몫의 크기가 같다고 봄",
        ),
        credit(
          `두 용량에 ${m(scale)}을 곱해 자연수의 비 ${ratio(u, v)}로 바꾸고, 두 항을 최대공약수 ${m(gcd(u, v))}로 함께 나누면 ${answer}이다.`,
          "두 용량을 같은 배로 늘려 자연수의 비로 나타냈다.",
          "전체 용량을 같은 작은 부피 단위로 고쳐서 비교해도 된다.",
          "가득 채우기 전 양의 비를 답함",
        ),
      );
    },
    check([a, b, p, c, d, q]) {
      const x = range(1, 990).find((n) => n * a === ticks(p, 100) * b)!;
      const y = range(1, 990).find((n) => n * c === ticks(q, 100) * d)!;
      requireCondition(x !== undefined && y !== undefined && a * d !== b * c);
      const scale = x % 10 === 0 && y % 10 === 0 ? 10 : 100,
        u = x / (100 / scale),
        v = y / (100 / scale);
      return proof(simplest(x, y), x / 100, y / 100, [
        ratio(u, v),
        simplest(x, y),
      ]);
    },
  }),
  family({
    key: "closest-mixture",
    lesson: 2,
    difficulty: "심화중",
    title: "목표 비율에 더 가까운 두 혼합액 비교하기",
    insight:
      "두 후보에서 간단한 자연수의 비를 구하고, 목표의 양쪽에 놓인 두 비율과 목표의 차를 각각 비교해야 한다.",
    prerequisites: ["e6-1-4-3-c4", "e6-2-4-1-c3", "e5-1-5-3-c1"],
    prompt:
      "냄새를 줄이는 실험에서 물에 대한 용액의 양의 비를 $@:@$에 가깝게 맞춥니다. 가 혼합액은 용액 $@$ L와 물 $@$ L, 나 혼합액은 용액 $@$ L와 물 $@$ L를 섞었습니다. 두 혼합액의 용액 양과 물의 양의 비를 가장 간단한 자연수의 비로 나타내고, 물의 양으로 용액의 양을 나눈 값이 목표의 비율에 더 가까운 쪽을 풀이 과정과 함께 쓰시오.",
    editions: [
      [2, 5, 0.9, 2.5, 2.1, 5],
      [3, 7, 0.6, 1.5, 1.62, 3.5],
      [3, 8, 1.44, 4, 0.8, 2],
      [4, 9, 1.05, 2.5, 0.96, 2],
    ],
    explain([a, b, p, q, u, v]) {
      const x = ticks(p, 100),
        y = ticks(q, 100),
        z = ticks(u, 100),
        w = ticks(v, 100);
      const first = simplest(x, y),
        second = simplest(z, w);
      const [firstNum, firstDen] = simplify(x, y);
      const [secondNum, secondDen] = simplify(z, w);
      const den = lcm(lcm(firstDen, secondDen), b);
      const target = (a * den) / b;
      const low = target - (firstNum * den) / firstDen;
      const high = (secondNum * den) / secondDen - target;
      const winner = low < high ? "가" : "나";
      return solution(
        `가 ${first}, 나 ${second}, 더 가까운 쪽은 ${winner} 혼합액`,
        credit(
          `용액을 앞에, 물을 뒤에 쓴다. 두 비의 각 항을 ${m(100)}배 하여 자연수로 바꾼 뒤 각각 두 항의 최대공약수로 나누면 가 혼합액은 ${first}, 나 혼합액은 ${second}이다.`,
          "한 혼합액을 가장 간단한 자연수의 비로 바꾸었다.",
          "각 양을 같은 작은 부피 단위로 고쳐서 자연수의 비를 구해도 된다.",
          "물과 용액의 순서를 바꿈",
        ),
        credit(
          `가 혼합액, 목표, 나 혼합액의 비율을 분모 ${m(den)}으로 통분하면 분자는 각각 ${m(target - low)}, ${m(target)}, ${m(target + high)}이다. 목표에서 가의 비율을 빼면 차는 ${f(low, den)}이다. 나의 비율에서 목표를 빼면 차는 ${f(high, den)}이다.`,
          "목표와 한 혼합액의 비율 차를 바르게 구했다.",
          "같은 양의 물을 쓴다고 보고 용액 양으로 두 차를 구해도 된다.",
          "혼합액 두 비율의 차만 구함",
        ),
        credit(
          `같은 분모로 놓고 보면 가의 차는 ${m(frac(low, den))}, 나의 차는 ${m(frac(high, den))}이다. 따라서 목표에 더 가까운 쪽은 ${winner} 혼합액이다.`,
          "비율의 크기 대신 목표와의 차를 비교해야 함을 밝혔다.",
          "수직선에서 목표의 양쪽에 있는 두 비율과 목표 사이의 거리를 비교해도 된다.",
          "비율이 큰 쪽을 곧바로 목표에 더 가깝다고 판단함",
        ),
      );
    },
    check([a, b, p, q, u, v]) {
      const x = ticks(p, 100),
        y = ticks(q, 100),
        z = ticks(u, 100),
        w = ticks(v, 100);
      const den = lcm(lcm(b, y), w),
        target = (a * den) / b,
        low = (x * den) / y,
        high = (z * den) / w;
      requireCondition(
        low < target && target < high && target - low !== high - target,
      );
      const winner = target - low < high - target ? "가" : "나",
        first = simplest(x, y),
        second = simplest(z, w);
      return proof(
        `가 ${first}, 나 ${second}, 더 가까운 쪽은 ${winner} 혼합액`,
        [first, second],
        [f(target - low, den), f(high - target, den)],
        `${winner} 혼합액`,
      );
    },
  }),
  family({
    key: "label-window",
    lesson: 2,
    difficulty: "심화상",
    title: "눈금 범위와 짧은 표기 조건을 함께 만족하는 비",
    insight:
      "눈금 후보 전체에서 분수의 비를 줄여 합을 검사해야 하며 합이 크게 줄어드는 양은 원래 양의 크기만으로 정할 수 없다.",
    prerequisites: ["e6-2-4-1-c6", "e5-1-2-3-c2"],
    prompt:
      "가 끈은 $\\frac{@}{@}$ m입니다. 나 끈은 $@$ m 이상 $@$ m 이하에서 $0.1$ m 눈금에 맞추어 자릅니다. 가 끈과 나 끈의 길이의 비를 가장 간단한 자연수의 비로 적었을 때 두 수의 합이 $@$ 이하이면 표에 적을 수 있습니다. 표에 적을 수 있는 나 끈의 길이와 각각의 비를 모두 구하는 풀이 과정과 답을 쓰시오.",
    editions: [
      [3, 4, 0.4, 0.9, 13],
      [2, 5, 0.3, 0.8, 6],
      [7, 10, 0.4, 0.9, 13],
      [9, 10, 0.5, 1, 10],
    ],
    explain([a, b, lo, hi, cap]) {
      const first = ticks(lo, 10),
        last = ticks(hi, 10),
        common = lcm(10, b),
        left = (a * common) / b;
      const candidates = range(first, last).map((n) => {
        const right = (n * common) / 10,
          g = gcd(left, right);
        return {
          value: n / 10,
          label: ratio(left / g, right / g),
          sum: (left + right) / g,
        };
      });
      const accepted = candidates.filter((e) => e.sum <= cap);
      const entries = accepted
        .map((e) => `${m(e.value)} m에서 ${e.label}`)
        .join(", ");
      return solution(
        entries,
        credit(
          `가능한 나 끈의 길이는 ${list(candidates.map((e) => e.value))} m이다. 두 길이에 ${m(common)}을 곱해 자연수로 바꾸면 가 끈 쪽 수는 어느 경우나 ${m(left)}이다.`,
          "범위의 양 끝을 포함해 눈금 후보를 빠짐없이 썼다.",
          "모든 길이를 분모가 같은 분수로 써도 된다.",
          "눈금 사이의 길이도 후보에 넣음",
        ),
        credit(
          `나 끈의 길이가 짧은 것부터 각 비를 공약수로 줄이면 ${candidates.map((e) => e.label).join(", ")}이다. 각 비의 두 수의 합은 같은 순서로 ${list(candidates.map((e) => e.sum))}이다.`,
          "여러 후보 중 하나에서 두 수의 합까지 구했다.",
          "각 후보에서 가 끈과 나 끈을 같은 길이 단위로 적고 두 자연수를 최대공약수로 나누어도 된다.",
          "비를 줄이기 전에 두 수의 합을 판단함",
        ),
        credit(
          `이 합이 ${m(cap)} 이하인 경우를 빠짐없이 고르면 ${entries}이다.`,
          "합의 조건에 맞는 비를 하나 이상 골랐다.",
          "최대공약수로 나눈 두 수의 합을 표에 적어 같은 결과를 보여도 된다.",
          "상한과 같은 합을 제외함",
        ),
      );
    },
    check([a, b, lo, hi, cap]) {
      const lengths = range(ticks(lo, 10), ticks(hi, 10));
      const candidates = lengths.map((n) => {
        const [u, v] = simplify(10 * a, n * b);
        return { value: n / 10, label: ratio(u, v), sum: u + v };
      });
      const accepted = candidates.filter((e) => e.sum <= cap);
      requireCondition(
        accepted.length >= 2 && accepted.length < candidates.length,
      );
      const entries = accepted.map((e) => `${m(e.value)} m에서 ${e.label}`);
      const common = lcm(10, b);
      return proof(
        entries.join(", "),
        [...lengths.map((n) => m(n / 10)), common, (a * common) / b],
        candidates.flatMap((e) => [e.label, m(e.sum)]),
        entries,
      );
    },
  }),
  family({
    key: "two-distinct-weights",
    lesson: 2,
    difficulty: "심화상",
    title: "정해진 비를 완성하는 서로 다른 두 추",
    insight:
      "양쪽 접시 중 어느 쪽을 늘려야 하는지 비로 판단하고 필요한 증가량을 복원한 뒤 가능한 두 추를 빠짐없이 비교한다.",
    prerequisites: ["e6-2-4-1-c5", "e5-1-5-3-c1"],
    prompt:
      "가 접시에는 $\\frac{@}{@}$ kg의 추, 나 접시에는 $@$ kg의 추가 있습니다. 두 접시 중 한쪽에만 무게가 서로 다른 추 두 개를 더 올려 가와 나의 추 무게의 비를 $@:@$로 맞춥니다. 더 올릴 수 있는 추는 $@$ kg, $@$ kg, $@$ kg, $@$ kg이 한 개씩 있습니다. 어느 접시에 어떤 추를 올려야 하는지 풀이 과정과 답을 쓰시오.",
    editions: [
      [3, 4, 0.4, 5, 4, 0.05, 0.09, 0.12, 0.15],
      [2, 5, 0.9, 2, 3, 0.06, 0.08, 0.12, 0.17],
      [3, 5, 0.45, 4, 5, 0.07, 0.11, 0.15, 0.19],
      [7, 10, 1, 4, 5, 0.01, 0.03, 0.05, 0.07],
    ],
    explain([n, d, b, p, q, ...weights]) {
      const a = (100 * n) / d,
        z = ticks(b, 100),
        addA = a * q < z * p,
        side = addA ? "가" : "나";
      const base = addA ? z / q : a / p;
      const target = base * (addA ? p : q);
      const need = target - (addA ? a : z);
      const [num, den] = simplify(a, z);
      const common = lcm(den, q);
      const pairs = weights.flatMap((w, i) =>
        weights.slice(i + 1).map((v) => [w, v]),
      );
      const sums = pairs.map(([w, v]) => ticks(w, 100) + ticks(v, 100));
      const [u, v] = pairs[sums.indexOf(need)];
      const answer = `${side} 접시에 ${m(u)} kg과 ${m(v)} kg`;
      return solution(
        answer,
        credit(
          `가 접시의 무게를 소수로 쓰면 ${m(a / 100)} kg이고 현재 무게의 비를 간단히 하면 ${simplest(a, z)}이다. 현재 비율과 목표 비율을 분모 ${m(common)}으로 통분하면 분자는 각각 ${m((num * common) / den)}과 ${m((p * common) / q)}이다. ${addA ? "현재 비율이 더 작다. 앞에 놓인 가 접시의 무게를 늘리면 비율이 커진다." : "현재 비율이 더 크다. 뒤에 놓인 나 접시의 무게를 늘리면 비율이 작아진다."}`,
          "두 접시의 현재 무게를 같은 단위와 방식으로 나타냈다.",
          "목표 비에서 한쪽 무게를 그대로라고 두고 양쪽 경우를 계산해도 된다.",
          "목표의 비를 무시하고 더 가벼운 접시만 선택함",
        ),
        credit(
          `${addA ? "나" : "가"} 접시의 무게는 그대로 둔다. 목표 비 ${ratio(p, q)}에서 한 몫은 그대로인 접시의 무게를 ${m(addA ? q : p)}로 나눈 ${m(base / 100)} kg이다. ${side} 접시의 목표 무게는 이 값의 ${m(addA ? p : q)}배인 ${m(target / 100)} kg이다. 현재 무게를 빼면 ${m(need / 100)} kg을 더해야 한다.`,
          "그대로인 접시의 무게를 이용해 목표 무게를 구했다.",
          "목표 비의 한 몫 무게부터 구해도 된다.",
          "목표 무게 전부를 새로 올릴 추의 무게로 생각함",
        ),
        credit(
          `서로 다른 두 추를 한 번씩 짝지어 더하면 ${list(sums.map((s) => s / 100))} kg이다. 이 가운데 ${m(need / 100)} kg이 되는 짝은 ${m(u)} kg과 ${m(v)} kg뿐이므로 ${side} 접시에 이 두 추를 올린다.`,
          "후보 중 두 추의 무게를 합해 비교했다.",
          "각 추에 필요한 짝의 무게를 빼서 그 짝이 실제로 있는지 확인해도 된다.",
          "같은 추를 두 번 사용함",
        ),
      );
    },
    check([n, d, b, p, q, ...weights]) {
      const a = (100 * n) / d,
        z = ticks(b, 100);
      const pairs = weights.flatMap((w, i) =>
        weights.slice(i + 1).map((v) => [w, v, ticks(w + v, 100)]),
      );
      const hits = pairs.flatMap(([u, v, k]) => [
        ...(q * (a + k) === p * z
          ? [{ side: "가", u, v, k, expected: (a + k) / 100 }]
          : []),
        ...(q * a === p * (z + k)
          ? [{ side: "나", u, v, k, expected: (z + k) / 100 }]
          : []),
      ]);
      requireCondition(
        hits.length === 1 && Number.isInteger(a) && new Set(weights).size === 4,
      );
      const { side, u, v, k, expected } = hits[0];
      return proof(
        `${side} 접시에 ${m(u)} kg과 ${m(v)} kg`,
        [a / 100, simplest(a, z)],
        [ratio(p, q), expected, k / 100],
        [...pairs.map((e) => m(e[2] / 100)), u, v],
      );
    },
  }),
];
