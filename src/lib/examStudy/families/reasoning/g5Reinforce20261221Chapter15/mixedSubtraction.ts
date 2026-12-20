import { addFrac, subFrac } from "@/lib/elementary/math";
import {
  addTrace,
  diffTrace,
  f,
  family,
  grid,
  labels,
  m,
  mark,
  numbers,
  range,
  requireCondition,
  result,
  tex,
  ticks,
  uniqueBest,
} from "./shared";

const compensation = family({
  key: "round-up-then-return",
  lesson: 4,
  title: "정수만큼 덜어 내고 다시 돌려놓기",
  difficulty: "심화하",
  insight:
    "뺄 양을 다음 자연수까지 올려 먼저 빼고, 너무 많이 뺀 양을 되돌려 뺄셈을 보상한다.",
  prerequisites: ["e4-2-1-2-c2", "e4-2-1-4-c1", "e5-1-4-3-c1"],
  prompt: tex`작업대에 $@\frac{@}{@}$ kg의 찰흙이 있습니다. 여기에서 $@\frac{@}{@}$ kg을 덜어 냅니다. 먼저 뺄 양을 바로 다음 자연수 킬로그램으로 올려 그만큼 덜고, 더 덜어 낸 찰흙을 다시 돌려놓아 정확한 양만큼 덜려고 합니다. 돌아오는 찰흙의 양과 마지막에 작업대에 남은 양을 구하시오.`,
  editions: [
    [5, 1, 6, 2, 3, 4],
    [7, 2, 9, 3, 5, 6],
    [6, 1, 8, 2, 4, 5],
    [8, 3, 10, 5, 5, 7],
  ],
  explain([x, a, b, y, c, d]) {
    const u = grid([b, d]),
      top = u.at(a, b, x),
      cut = u.at(c, d, y);
    const whole = (y + 1) * u.d,
      tooMuch = whole - cut,
      provisional = top - whole;
    requireCondition(provisional > 0 && u.at(a, b) < u.at(c, d));
    return result(
      `돌려놓는 양 ${u.value(tooMuch)} kg, 남은 양 ${u.value(top - cut)} kg`,
      mark(
        `뺄 양의 자연수 부분은 ${m(y)}이므로 올린 양은 ${m(y + 1)} kg이다. 더 덜어 내는 양은 ${m(1)} kg에서 뺄 양의 분수 부분을 뺀 ${diffTrace(u.d, u.at(c, d), u.d)} kg이다.`,
        "올려 잡은 킬로그램 수를 구했다.",
        "올린 양에서 원래 뺄 대분수 전체를 빼도 된다.",
        "뺄 양의 분수 부분을 그대로 돌아오는 양으로 봄",
      ),
      mark(
        `먼저 ${m(y + 1)} kg을 덜면 ${diffTrace(top, whole, u.d)} kg이 작업대에 남는다. 정수만큼 덜었으므로 이때 분수 부분은 처음과 같다.`,
        "먼저 정수만큼 뺄 때의 뺄셈식을 세웠다.",
        "자연수 부분에서만 빼고 분수 부분을 옆에 적어도 된다.",
        "이때 뺄 양의 분수 부분도 함께 뺌",
      ),
      mark(
        `너무 많이 덜어 낸 ${u.value(tooMuch)} kg을 남은 찰흙에 더 돌려놓는다. 마지막에 남은 양은 ${addTrace([provisional, tooMuch], u.d)} kg이다.`,
        "돌아오는 양을 더해야 함을 설명했다.",
        "구한 나머지와 원래 덜 양의 합을 처음 양과 비교해도 된다.",
        "돌려놓을 양을 한 번 더 뺌",
      ),
    );
  },
  solve([x, a, b, y, c, d]) {
    return `돌려놓는 양 ${f(d - c, d)} kg, 남은 양 ${f(...subFrac(x * b + a, b, y * d + c, d))} kg`;
  },
});

const usable = family({
  key: "separate-trim-from-total-loss",
  lesson: 4,
  title: "남은 판에서 찾아낸 쓸 수 있는 절단 길이",
  difficulty: "심화하",
  insight:
    "처음과 마지막의 차로 전체 줄어든 양을 복원하고, 그중 잘림 손실을 별도로 제외한다.",
  prerequisites: ["e4-2-1-4-c2", "e5-1-4-3-c1"],
  prompt: tex`목공실에서 처음 길이가 $@\frac{@}{@}$ m인 판을 한 번 잘랐습니다. 자르고 나서 본래 판에 $@\frac{@}{@}$ m가 남았습니다. 본래 판에서 사라진 부분에는 쓸 수 있는 조각 한 개와 버리는 부분이 들어 있으며, 버린 부분의 길이 합은 $@\frac{@}{@}$ m입니다. 쓸 수 있는 조각의 길이를 구하시오.`,
  editions: [
    [9, 1, 6, 4, 3, 8, 1, 1, 3],
    [10, 2, 7, 5, 4, 9, 1, 1, 6],
    [11, 3, 10, 6, 2, 5, 1, 3, 8],
    [12, 1, 9, 5, 5, 12, 2, 4, 5],
  ],
  explain([x, a, b, y, c, d, z, e, h]) {
    const u = grid([b, d, h]),
      start = u.at(a, b, x),
      left = u.at(c, d, y),
      waste = u.at(e, h, z);
    const cut = start - left;
    requireCondition(cut > waste && u.at(a, b) < u.at(c, d));
    return result(
      `${u.value(cut - waste)} m`,
      mark(
        "처음 판에서 지금 남은 판을 빼면 본래 판에서 사라진 길이가 나온다. 사라진 길이에는 쓸 조각과 버린 부분이 모두 들어 있다.",
        "처음 길이와 남은 길이의 차를 이용한다고 설명했다.",
        "처음 판을 남은 판, 쓸 조각, 버린 부분의 세 부분으로 나누어 생각해도 된다.",
        "사라진 길이 전체를 쓸 수 있다고 봄",
      ),
      mark(
        `한 미터를 ${m(u.d)}등분하면 처음 판은 ${m(start)}조각이고 남은 판은 ${m(left)}조각이다. 사라진 길이는 ${diffTrace(start, left, u.d)} m이다.`,
        "처음과 남은 길이를 가분수로 통분했다.",
        "자연수 한 단위를 받아내려 대분수 상태로 빼도 된다.",
        "작은 분수 부분에서 큰 분수 부분을 거꾸로 뺌",
      ),
      mark(
        `그중 버린 길이까지 빼면 쓸 조각만 남는다. 따라서 쓸 수 있는 조각의 길이는 ${diffTrace(cut, waste, u.d)} m이다.`,
        "전체 줄어든 길이에서 버린 길이를 제외했다.",
        "처음 길이에서 남은 길이와 버린 길이의 합을 한 번에 빼도 된다.",
        "버린 길이를 다시 더함",
      ),
    );
  },
  solve([x, a, b, y, c, d, z, e, h]) {
    return `${f(...subFrac(x * b + a, b, ...addFrac(y * d + c, d, z * h + e, h)))} m`;
  },
});

const borrowRange = family({
  key: "borrow-and-minimum-remainder",
  lesson: 4,
  title: "받아내림 기록과 보관량에 맞는 눈금",
  difficulty: "심화중",
  insight:
    "받아내림이 있었다는 기록과 실제 보관량의 하한에서 서로 다른 분자 범위를 얻어 교집합을 구한다.",
  prerequisites: ["e4-2-1-4-c2", "e5-1-4-1-c1", "e5-1-4-4-c2"],
  prompt: tex`저장통에 $@\frac{@}{@}$ L가 들어 있었습니다. 덜어 낸 양은 자연수 부분이 $@$이고 분모가 $@$인 대분수이며 분자는 자연수입니다. 기록에는 같은 분모로 맞춘 뒤 자연수에서 $1$을 받아내렸다고 적혀 있습니다. 남은 양은 $@\frac{@}{@}$ L 이상이었습니다. 덜어 낸 양의 분자로 가능한 값을 모두 구하시오.`,
  editions: [
    [7, 1, 3, 2, 12, 4, 3, 4],
    [9, 2, 5, 3, 15, 5, 2, 3],
    [8, 1, 4, 3, 16, 4, 5, 8],
    [11, 3, 8, 4, 16, 6, 3, 4],
  ],
  explain([x, a, b, y, d, z, e, h]) {
    const u = grid([b, d, h]);
    const stock = u.at(a, b, x),
      min = u.at(e, h, z),
      step = u.d / d;
    const initially = u.at(a, b),
      available = stock - y * u.d - min;
    const first = Math.floor(initially / step) + 1,
      last = Math.min(d - 1, Math.floor(available / step));
    const allowed = range(first, last);
    requireCondition(first > 1 && last < d - 1 && allowed.length >= 2);
    return result(
      numbers(allowed),
      mark(
        `한 리터를 ${m(u.d)}등분하면 처음 양의 분수 부분은 ${m(initially)}조각이고, 덜어 낸 양의 분자가 하나 커질 때마다 ${m(step)}조각이 더 빠진다. 받아내림이 있었다면 뺄 분수 부분이 처음 분수 부분보다 커야 한다. 그러므로 분자는 ${m(first)} 이상이다.`,
        "받아내림이 분수 부분을 바로 뺄 수 없을 때 일어남을 설명했다.",
        "처음 분수 부분을 덜어 낸 양의 분모로 바꾸어 비교해도 된다.",
        "분자가 기준과 같은 경우에도 받아내림이 필요하다고 봄",
      ),
      mark(
        `처음 양은 ${m(stock)}조각, 덜어 낸 양의 자연수 부분은 ${m(y * u.d)}조각, 보관할 양은 적어도 ${m(min)}조각이다. 덜어 낸 양의 분수 부분에 쓸 수 있는 조각은 최대 ${ticks([stock, y * u.d, min], "-")}개이다. 따라서 분자는 ${m(last)} 이하여야 한다.`,
        "남겨야 할 양을 처음 양에서 빼는 식을 세웠다.",
        "받아내린 뒤 남는 분수 부분을 보관 기준의 분수 부분과 비교해도 된다.",
        "남길 보관량을 덜 수 있는 양으로 봄",
      ),
      mark(
        `가능한 분자는 두 범위에 모두 들어가는 ${numbers(allowed)}이다. 가장 작은 분자에서도 뺄 분수 부분이 처음보다 크고, 가장 큰 분자에서도 ${u.value(min)} L 이상이 남는다. 분자가 그보다 크면 남는 양이 줄어 해당 조건을 벗어난다.`,
        "두 범위의 공통 값을 일부 맞게 찾았다.",
        "모든 자연수 분자별로 받아내림 여부와 나머지를 표로 확인해도 된다.",
        "두 조건 중 하나를 만족하는 값까지 답함",
      ),
    );
  },
  solve([x, a, b, y, d, z, e, h]) {
    return numbers(
      range(1, d - 1).filter((p) => {
        const [n, q] = subFrac(x * b + a, b, y * d + p, d);
        return p * b > a * d && n * h >= (z * h + e) * q;
      }),
    );
  },
});

const nested = family({
  key: "two-ends-covered",
  lesson: 4,
  title: "양끝을 덮은 막의 틈과 겹침",
  difficulty: "심화중",
  insight:
    "전체에서 한쪽이 덮은 양을 빼 반대쪽의 한계 길이를 얻고, 실제 덮는 길이와 비교해 남는 틈과 겹침을 구별한다.",
  prerequisites: ["e4-2-1-4-c2", "e5-1-4-4-c2", "e5-1-5-2-c1"],
  prompt: tex`길이가 $@\frac{@}{@}$ m인 작업대 위를 얇은 막 두 장으로 덮습니다. 왼쪽 끝부터는 $@\frac{@}{@}$ m, 오른쪽 끝부터는 $@\frac{@}{@}$ m를 같은 직선을 따라 덮습니다. 가운데에 덮이지 않은 틈이 생기는지 두 막이 겹치는지 판단하고, 그 부분의 길이를 구하시오.`,
  editions: [
    [8, 1, 6, 4, 3, 4, 3, 1, 3],
    [9, 1, 8, 5, 2, 3, 3, 3, 5],
    [7, 2, 9, 3, 5, 6, 3, 1, 4],
    [10, 1, 5, 6, 5, 8, 3, 3, 4],
  ],
  explain([x, a, b, y, c, d, z, e, h]) {
    const u = grid([b, d, h]),
      total = u.at(a, b, x),
      fromLeft = u.at(c, d, y),
      fromRight = u.at(e, h, z);
    const home = total - fromLeft;
    requireCondition(
      home > 0 &&
        fromRight < total &&
        fromRight !== home &&
        u.at(a, b) < u.at(c, d),
    );
    const direction = home > fromRight ? "틈" : "겹침";
    const gap = Math.abs(home - fromRight);
    return result(
      `${direction} ${u.value(gap)} m`,
      mark(
        `왼쪽 막을 덮은 뒤 오른쪽에 덮이지 않고 남은 길이는 전체에서 왼쪽 막의 길이를 뺀 ${diffTrace(total, fromLeft, u.d)} m이다.`,
        "전체 길이에서 왼쪽 막의 길이를 빼는 식을 세웠다.",
        "오른쪽 막을 먼저 덮고 같은 방법으로 구해도 된다.",
        "막 두 장의 길이부터 서로 뺌",
      ),
      mark(
        `오른쪽 막의 길이 ${u.value(fromRight)} m를 남은 길이 ${u.value(home)} m와 비교한다. 한 미터를 ${m(u.d)}등분하면 각각 ${m(fromRight)}조각과 ${m(home)}조각이다. 따라서 오른쪽 막은 남은 길이보다 ${home > fromRight ? "짧아 틈이 생긴다" : "길어 두 막이 겹친다"}.`,
        "오른쪽 막의 길이를 남은 거리와 비교했다.",
        "두 막을 더한 길이가 작업대보다 긴지 짧은지 비교해도 된다.",
        "오른쪽 막과 전체 길이만 비교함",
      ),
      mark(
        `${home > fromRight ? "남겨진 부분 중 오른쪽 막이 닿지 않는 길이" : "남아 있던 부분보다 오른쪽 막이 더 뻗은 길이"}는 ${diffTrace(Math.max(home, fromRight), Math.min(home, fromRight), u.d)} m이다.`,
        "큰 양에서 작은 양을 빼야 함을 밝혔다.",
        "전체 길이와 두 막의 합 사이의 차를 구해도 된다.",
        "한쪽 막의 길이를 그대로 답함",
      ),
    );
  },
  solve([x, a, b, y, c, d, z, e, h]) {
    const [n, q] = subFrac(
      x * b + a,
      b,
      ...addFrac(y * d + c, d, z * h + e, h),
    );
    return `${n > 0 ? "틈" : "겹침"} ${f(Math.abs(n), q)} m`;
  },
});

const stock = family({
  key: "least-usable-offcut",
  lesson: 4,
  title: "두 번째 작업에 쓸 수 있는 가장 짧은 자투리",
  difficulty: "심화상",
  insight:
    "긴 판과 주문 길이의 모든 짝에서 나머지를 계산하고, 없거나 너무 짧거나 정해진 상한 이상인 경우를 제외하여 최소를 구한다.",
  prerequisites: ["e4-2-1-4-c2", "e5-1-3-1-c2", "e5-1-4-4-c2"],
  prompt: tex`원목 가, 나, 다의 길이는 차례로 $@\frac{@}{@}$ m, $@\frac{@}{@}$ m, $@\frac{@}{@}$ m입니다. 주문품은 길이 $@\frac{@}{@}$ m인 큰 선반 또는 $@\frac{@}{@}$ m인 작은 선반 중 하나만 만들면 됩니다. 한 원목에서 선반을 만들 길이를 한 번 잘라 내며, 나머지는 $@\frac{@}{@}$ m 이상이고 $@\frac{@}{@}$ m보다 짧아야 다른 작업에 쓸 수 있습니다. 가능한 나머지 중 가장 짧은 것이 나오도록 고를 원목과 선반 종류, 그때 남는 길이를 구하시오.`,
  editions: [
    [7, 1, 6, 6, 3, 4, 5, 2, 3, 5, 1, 4, 4, 1, 3, 1, 1, 3, 2, 1, 2],
    [8, 3, 8, 7, 1, 6, 6, 2, 5, 6, 3, 4, 5, 2, 3, 1, 1, 6, 2, 1, 3],
    [8, 1, 4, 7, 5, 6, 6, 5, 8, 6, 3, 4, 5, 4, 5, 1, 1, 4, 2, 1, 6],
    [9, 1, 5, 8, 1, 4, 7, 1, 3, 7, 3, 8, 6, 1, 5, 1, 1, 2, 2, 1, 3],
  ],
  explain([a, b, c, d, e, h, i, j, k, p, q, r, s, t, v, w, x, y, z, g, n]) {
    const u = grid([c, h, k, r, v, y, n]);
    const rolls = [u.at(b, c, a), u.at(e, h, d), u.at(j, k, i)];
    const cuts = [u.at(q, r, p), u.at(t, v, s)];
    const low = u.at(x, y, w),
      high = u.at(g, n, z);
    const candidates = rolls.flatMap((roll, id) =>
      cuts.map((cut, kind) => ({ id, kind, left: roll - cut })),
    );
    const valid = candidates.filter(({ left }) => left >= low && left < high);
    requireCondition(
      valid.length >= 2 &&
        candidates.some(({ left }) => left < low) &&
        candidates.some(({ left }) => left >= high),
    );
    const best = uniqueBest(valid, ({ left }) => -left);
    const names = ["큰", "작은"];
    return result(
      `${labels[best.id]} 원목, ${names[best.kind]} 선반, ${u.value(best.left)} m`,
      mark(
        `한 미터를 ${m(u.d)}등분한다. 큰 선반 길이를 빼면 ${rolls.map((roll, i) => (roll < cuts[0] ? `${labels[i]} 원목은 길이가 부족하다` : `${labels[i]} 원목에서 ${diffTrace(roll, cuts[0], u.d)} m가 남는다`)).join(". ")}.`,
        "큰 선반에서 원목 한 경우의 나머지 또는 길이 부족을 맞게 구했다.",
        "두 길이를 대분수로 통분하여 자연수에서 받아내려도 된다.",
        "선반 길이에서 원목을 뺌",
      ),
      mark(
        `작은 선반 길이를 빼면 ${rolls.map((roll, i) => (roll < cuts[1] ? `${labels[i]} 원목은 길이가 부족하다` : `${labels[i]} 원목에서 ${diffTrace(roll, cuts[1], u.d)} m가 남는다`)).join(". ")}. 나머지가 ${u.value(low)} m보다 짧거나 ${u.value(high)} m 이상이면 제외한다.`,
        "작은 선반에서 나머지를 구하고 한 경계를 맞게 처리했다.",
        "원목에 양쪽 경계의 나머지를 더한 뒤 선반 길이가 허용되는 범위에 드는지 볼 수 있다.",
        "상한과 같은 길이를 포함함",
      ),
      mark(
        `조건을 통과한 나머지는 ${valid.map(({ id, kind, left }) => `${labels[id]} 원목과 ${names[kind]} 선반에서 ${u.value(left)} m`).join(", ")}이다. 그중 가장 짧은 것은 ${u.value(best.left)} m이므로 ${labels[best.id]} 원목으로 ${names[best.kind]} 선반을 만든다.`,
        "조건을 통과한 경우를 두 가지 이상 찾았다.",
        "나머지를 작은 순서로 늘어놓고 하한 이상인 첫 값이 상한보다 작은지 확인해도 된다.",
        "길이 제한을 지키지 않는 가장 짧은 나머지를 고름",
      ),
    );
  },
  solve([a, b, c, d, e, h, i, j, k, p, q, r, s, t, v, w, x, y, z, g, n]) {
    const rolls = [
      [a * c + b, c],
      [d * h + e, h],
      [i * k + j, k],
    ];
    const orders = [
      [p * r + q, r],
      [s * v + t, v],
    ];
    const options = rolls.flatMap(([a, b], i) =>
      orders.flatMap(([c, d], j) => {
        const [top, den] = subFrac(a, b, c, d);
        return top * y >= (w * y + x) * den && top * n < (z * n + g) * den
          ? [{ i, j, top, den }]
          : [];
      }),
    );
    const best = options.find(({ top, den }) =>
      options.every((r) => top * r.den <= r.top * den),
    );
    requireCondition(best !== undefined);
    return `${labels[best.i]} 원목, ${best.j === 0 ? "큰" : "작은"} 선반, ${f(best.top, best.den)} m`;
  },
});

const alternating = family({
  key: "alternating-cuts-with-reserve",
  lesson: 4,
  title: "보관분을 남기며 짧고 긴 띠를 번갈아 자르기",
  difficulty: "심화상",
  insight:
    "길이가 다른 조각은 짝으로 세고 하나 더 자르는 경우를 처음 조각에 따라 나눈다. 절단 손실과 보관분을 함께 고려해 최대 개수를 증명한다.",
  prerequisites: ["e4-1-6-2-c1", "e4-2-1-4-c2", "e5-1-5-2-c1"],
  prompt: tex`한 롤의 길이는 $@\frac{@}{@}$ m입니다. 짧은 띠는 $@\frac{@}{@}$ m, 긴 띠는 $@\frac{@}{@}$ m이며 한 롤에서 두 종류를 번갈아 잘라 냅니다. 어느 종류부터 잘라도 되지만 조각마다 길이 $\frac{@}{@}$ m가 절단 손실로 추가로 사라집니다. 마지막에 롤에 $@\frac{@}{@}$ m 이상을 남겨야 합니다. 가장 많이 자를 수 있는 조각 수를 구하고, 그때 가능한 첫 조각의 종류와 각각의 남은 길이를 쓰시오.`,
  editions: [
    [15, 1, 8, 2, 1, 3, 3, 1, 4, 1, 6, 1, 1, 2],
    [18, 3, 5, 2, 1, 4, 3, 1, 3, 1, 8, 1, 2, 3],
    [15, 1, 3, 1, 3, 4, 3, 1, 6, 1, 12, 2, 1, 8],
    [20, 1, 8, 2, 3, 8, 3, 1, 2, 1, 4, 1, 3, 4],
  ],
  explain([a, b, c, d, e, h, i, j, k, p, q, r, s, t]) {
    const u = grid([c, h, k, q, t]);
    const start = u.at(b, c, a),
      reserve = u.at(s, t, r),
      loss = u.at(p, q);
    const short = u.at(e, h, d) + loss,
      long = u.at(j, k, i) + loss,
      pair = short + long;
    const available = start - reserve,
      sets = Math.floor(available / pair);
    const afterPairs = available - sets * pair;
    requireCondition(short < long && sets >= 2);
    const count = 2 * sets + Number(afterPairs >= short);
    const options =
      afterPairs >= short && afterPairs < long
        ? ([["짧은", sets * pair + short]] as const)
        : ([
            ["짧은", sets * pair + Number(count % 2) * short],
            ["긴", sets * pair + Number(count % 2) * long],
          ] as const);
    const answer = `최대 ${m(count)}개 · ${options.map(([name, spent]) => `${name} 띠부터 ${u.value(start - spent)} m 남음`).join(", ")}`;
    return result(
      answer,
      mark(
        `보관분을 먼저 제외하면 절단에 쓸 수 있는 길이는 ${diffTrace(start, reserve, u.d)} m이다. 한 미터를 ${m(u.d)}등분해 세면 절단 손실까지 포함하여 짧은 띠를 자를 때 ${m(short)}조각, 긴 띠를 자를 때 ${m(long)}조각을 쓴다.`,
        "보관분을 제외하거나 절단 손실을 더한 실제 사용량 중 한 가지를 맞게 구했다.",
        "모든 절단 길이의 합에 절단 횟수만큼 손실을 더해도 된다.",
        "보관분까지 잘라 쓰거나 손실을 한 번만 셈",
      ),
      mark(
        `번갈아 자르면 연속한 두 조각은 짧은 띠와 긴 띠가 하나씩이므로 ${ticks([short, long], "+")}조각을 쓴다. 사용 가능한 ${m(available)}조각에서 ${m(sets)}쌍을 만들고 ${m(afterPairs)}조각이 남는다. 한 쌍을 더 만들 수 없어 최대 ${m(2 * sets + 1)}개까지만 살피면 된다.`,
        "두 번에 쓰이는 길이를 짝으로 세었다.",
        "짧은 띠와 긴 띠의 누적 사용량을 번갈아 표로 적어도 된다.",
        "가격이나 길이가 작은 종류만 계속 잘라도 된다고 봄",
      ),
      mark(
        `남은 절단 가능량 ${m(afterPairs)}조각과 한 번 자를 때의 ${m(short)}조각 및 ${m(long)}조각을 비교한다. ${afterPairs < short ? "두 종류 모두 한 번을 더 자를 수 없다." : afterPairs < long ? "짧은 띠는 한 번 더 자를 수 있고, 긴 띠는 더 자를 수 없다. 홀수 개를 자르면 첫 종류와 마지막 종류가 같으므로 짧은 띠부터 잘라야 한다." : "어느 종류든 한 번 더 자를 수 있어 첫 조각 두 가지가 모두 가능하다."} 최대 ${m(count)}개를 자르면 ${options.map(([name, spent]) => `${name} 띠부터 시작하는 경우 롤 전체에서 사용량을 빼 ${diffTrace(start, spent, u.d)} m가 남는다`).join(", ")}.`,
        "최대 조각 수나 가능한 첫 조각을 맞게 구했다.",
        "두 시작 순서에서 차례대로 자를 때의 롤 나머지를 구할 수 있다.",
        "보관분을 빼고 남았던 양을 롤에 실제로 남는 양으로 답함",
      ),
    );
  },
  solve([a, b, c, d, e, h, i, j, k, p, q, r, s, t]) {
    const limit = subFrac(a * c + b, c, r * t + s, t);
    const sizes = [addFrac(d * h + e, h, p, q), addFrac(i * k + j, k, p, q)];
    const maxPossible = Math.floor(
      (limit[0] * sizes[0][1]) / (limit[1] * sizes[0][0]),
    );
    const plans = sizes.map((_, start) => {
      let count = 0,
        used: [number, number] = [0, 1];
      for (const index of range(0, maxPossible - 1)) {
        const next = addFrac(...used, ...sizes[(start + index) % 2]);
        if (next[0] * limit[1] > limit[0] * next[1]) break;
        used = next;
        count++;
      }
      return { count, used, name: start === 0 ? "짧은" : "긴" };
    });
    const max = Math.max(...plans.map(({ count }) => count));
    return `최대 ${m(max)}개 · ${plans
      .filter(({ count }) => count === max)
      .map(
        ({ used, name }) =>
          `${name} 띠부터 ${f(...subFrac(a * c + b, c, ...used))} m 남음`,
      )
      .join(", ")}`;
  },
});

export const mixedSubtraction = [
  compensation,
  usable,
  borrowRange,
  nested,
  stock,
  alternating,
];
