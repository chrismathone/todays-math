import { intBetween } from "@/lib/elementary/rng";
import { elementaryChoice, type NumericTask } from "../elementary";

const tiers = ["심화중", "심화상"] as const;
const numbers = (stem: string) =>
  [...stem.matchAll(/\$(\d+)(?:\^\{\\circ\})?\$/g)].map((match) =>
    Number(match[1]),
  );
const deg = (n: number) => `$${n}^{\\circ}$`;

const size = tiers.map((difficulty) =>
  elementaryChoice("초4", "1-2-1", {
    difficulty,
    title: "변의 길이와 관계없이 펼쳐진 각 비교하기",
    basis:
      "공통 각 조각을 양쪽에서 없애고 일정한 크기의 각 조각 수로 두 각의 크기를 비교한다.",
    make(rng): NumericTask {
      const a = intBetween(rng, 4, 8);
      const b = intBetween(rng, a + 3, a + 9);
      const c = intBetween(rng, 2, 3);
      const d = intBetween(rng, 2, b - a - 1);
      const long = difficulty === "심화상";
      const answer = b - a + (long ? d : 0);
      return {
        parameters: { a, b, c, d },
        stem: `각 조각은 길이가 달라도 펼쳐진 크기가 모두 같습니다. 가의 각을 채우는 데 조각 $${a}$개, 나의 각을 채우는 데 조각 $${b}$개가 필요합니다. 두 각 모두에 먼저 $${c}$개씩을 이어 붙입니다. ${long ? `그 뒤 가에서 조각 $${d}$개를 덜어 냅니다. ` : ""}나와 가의 크기 차는 조각 몇 개만큼입니까?`,
        answer,
        distractors: long
          ? [b - a, b - a - d, answer + c, a + b + d]
          : [b, b - a + c, a + b, b + c],
        solution: `각의 크기는 변의 길이가 아니라 벌어진 정도로 비교합니다. 두 각에 같은 수의 조각을 이어 붙여도 차는 $${b}-${a}=${b - a}$개입니다. ${long ? `가만 $${d}$개 줄어들면 차는 그만큼 커져 $${b - a}+${d}=${answer}$개입니다.` : `따라서 차는 조각 $${answer}$개만큼입니다.`}`,
      };
    },
    solve(stem) {
      const [a, b, c, d = 0] = numbers(stem);
      return b + c - (a + c - d);
    },
  }),
);

const protractor = tiers.map((difficulty) =>
  elementaryChoice("초4", "1-2-2", {
    difficulty,
    choiceUnit: "^{\\circ}",
    title: "각도기에서 시작 눈금 바로 잡기",
    basis:
      "각도기의 양쪽 방향 눈금을 구분하고 꼭짓점과 같은 방향 눈금의 차를 읽는다.",
    make(rng): NumericTask {
      const a = intBetween(rng, 11, 17);
      const b = intBetween(rng, 49, 82);
      const c = intBetween(rng, 110, 115);
      const high = difficulty === "심화상";
      const p = high ? 180 - a : a;
      const q = high ? 180 - b : b;
      const answer = high ? c - a : b - a;
      return {
        parameters: { a, b, c },
        stem: `각도기의 중심을 각의 꼭짓점에 맞추었으나 각의 한 변을 0 눈금에 맞추지 않았습니다. 같은 방향 눈금에서 한 변은 ${deg(p)}, 다른 변은 ${deg(q)}을 지납니다. ${high ? `다른 변이 반대 방향 눈금 ${deg(c)}를 지나도록 움직이되 첫째 변은 고정합니다. 새 각의 크기는 얼마입니까?` : "두 변 사이의 작은 각은 몇 도입니까?"}`,
        answer,
        distractors: high
          ? [c, 180 - c, c + a, 180 - c + a]
          : [b, b + a, 180 - b + a, 180],
        solution: high
          ? `반대 방향에서 읽은 눈금 둘을 더하면 $180^{\\circ}$입니다. 첫째 변을 반대 방향 눈금으로 바꾸면 ${deg(a)}입니다. 같은 방향 눈금에서 큰 수와 작은 수를 빼면 ${deg(c)}에서 ${deg(a)}를 뺀 ${deg(answer)}입니다.`
          : `두 변 모두 각도기의 같은 방향 눈금에서 읽었습니다. 첫째 변 앞의 ${deg(a)}만큼은 각에 들어 있지 않으므로 ${deg(b)}에서 ${deg(a)}를 빼면 ${deg(answer)}입니다.`,
      };
    },
    solve(stem) {
      const [a, b, c] = numbers(stem);
      return c === undefined ? Math.abs(a - b) : Math.abs(180 - c - a);
    },
  }),
);

const classification = tiers.map((difficulty) =>
  elementaryChoice("초4", "1-2-3", {
    difficulty,
    title: "한 조각을 이어 붙이면 예각이 둔각이 되는 경우",
    basis:
      "직각을 경계로 예각이나 둔각 조건을 각도의 범위로 바꾸어 가능한 경우를 셈한다.",
    make(rng): NumericTask {
      const hi = intBetween(rng, 74, 86);
      const lo = hi - intBetween(rng, 5, 11);
      const high = difficulty === "심화상";
      const change = 91 - lo + intBetween(rng, 2, 3);
      const extra = hi - lo - 2;
      const last = high ? hi - 2 : hi;
      const first = high ? lo : 91 - (90 - hi + extra);
      const addition = high ? change : 90 - hi + extra;
      const answer = last - first + 1;
      return {
        parameters: { hi, lo, addition, high },
        stem: `${deg(lo)} 이상 ${deg(hi)} 이하인 예각 중 각도가 정수인 것을 찾습니다. 그 각에 ${deg(addition)}를 더하면 둔각입니다. ${high ? `또 처음 각을 ${deg(92 - hi)}만큼 넓혔을 때에도 예각입니다. ` : ""}가능한 처음 각은 몇 개입니까?`,
        answer: high ? hi - lo - 2 : answer,
        distractors: high
          ? [hi - lo - 3, hi - lo - 1, hi - lo, hi - lo + 1]
          : [answer - 1, answer + 1, hi - lo, hi - lo + 1],
        solution: high
          ? `둔각은 $90^{\\circ}$보다 크므로 ${deg(addition)}를 더할 때 이 조건은 가장 작은 각 ${deg(lo)}부터 맞습니다. 두 번째 조건에서는 더한 각이 $90^{\\circ}$ 미만이어야 하므로 처음 각은 ${deg(hi - 2)}보다 작아야 합니다. ${deg(lo)}부터 ${deg(hi - 3)}까지는 $${hi - lo - 2}$개입니다.`
          : `직각보다 커야 둔각이므로 처음 각에 ${deg(addition)}를 더한 각은 적어도 $91^{\\circ}$입니다. 처음 각은 ${deg(first)}부터 ${deg(last)}까지 가능하므로 모두 $${answer}$개입니다.`,
      };
    },
    solve(stem) {
      const [l, h, x, y] = numbers(stem);
      let n = 0;
      for (let a = l; a <= h; a++)
        if (a + x > 90 && a + x < 180 && (y === undefined || a + y < 90)) n++;
      return n;
    },
  }),
);

const estimated = tiers.map((difficulty) =>
  elementaryChoice("초4", "1-2-4", {
    difficulty,
    choiceUnit: "^{\\circ}",
    title: "어림한 두 각의 합과 차의 최댓값",
    basis:
      "정확한 한 값과 가능한 각도 범위를 구별하고 합 또는 차를 크게 만드는 두 끝값을 고른다.",
    make(rng): NumericTask {
      const a = intBetween(rng, 41, 63);
      const b = intBetween(rng, 82, 105);
      const x = intBetween(rng, 3, 7);
      const y = intBetween(rng, 6, 11);
      const high = difficulty === "심화상";
      const ans = high ? b - a + x + y : a + b + x + y;
      return {
        parameters: { a, b, x, y },
        stem: `두 각의 크기는 각각 ${deg(a)}, ${deg(b)}로 어림했습니다. 실제 첫째 각은 어림한 크기보다 최대 ${deg(x)} 작거나 클 수 있고, 실제 둘째 각은 최대 ${deg(y)} 작거나 클 수 있습니다. 실제 두 각의 ${high ? "크기 차" : "크기 합"}는 최대 몇 도입니까?`,
        answer: ans,
        distractors: high
          ? [b - a, b - a + y, b - a + x + y - 1, b - a - x]
          : [a + b, a + b + x, a + b + x + y - 1, a + b + x + 2 * y],
        solution: high
          ? `차를 가장 크게 하려면 큰 쪽을 최대 ${deg(b + y)}로, 작은 쪽을 최소 ${deg(a - x)}로 잡습니다. 따라서 실제 각도 차는 최대 ${deg(ans)}입니다.`
          : `합을 가장 크게 하려면 두 각을 모두 클 수 있는 만큼 크게 잡습니다. 각각 ${deg(a + x)}, ${deg(b + y)}이므로 합은 최대 ${deg(ans)}입니다.`,
      };
    },
    solve(stem) {
      const [a, b, x, y] = numbers(stem);
      const candidates = [];
      for (let p = a - x; p <= a + x; p++)
        for (let q = b - y; q <= b + y; q++)
          candidates.push(difficulty === "심화상" ? q - p : q + p);
      return Math.max(...candidates);
    },
  }),
);

const polygons = ([code, total, shape]: readonly [string, number, string]) =>
  tiers.map((difficulty) =>
    elementaryChoice("초4", code, {
      difficulty,
      choiceUnit: "^{\\circ}",
      title: `${shape}의 각의 합에서 다르게 주어진 두 각 복원`,
      basis: `전체 내각의 합인 ${total}도에서 알려진 각을 빼고 두 각 사이의 관계를 적용한다.`,
      make(rng): NumericTask {
        const a =
          total === 180 ? intBetween(rng, 22, 39) : intBetween(rng, 62, 75);
        const b = a + intBetween(rng, 6, 13);
        const shift = intBetween(rng, 6, 19);
        const high = difficulty === "심화상";
        const c = total - a - b - (high ? b + shift : b);
        const biggest = high ? b + shift : b;
        const known = total === 180 ? c + a : c;
        return {
          parameters: { a, b, c, shift },
          stem: `볼록한 ${shape}의 각 중 알려진 각은 ${deg(known)}${total === 360 ? `, ${deg(a)}` : ""}입니다. ${high ? `나머지 두 각은 한 각이 다른 각보다 ${deg(shift)} 더 큽니다. 나머지 두 각 중 큰 각` : "나머지 두 각의 크기는 서로 같습니다. 그중 한 각"}은 몇 도입니까?`,
          answer: biggest,
          distractors: high
            ? [b, b + shift - 1, 2 * b + shift, 2 * b + 2 * shift]
            : [b - 1, b + 1, b + a, 2 * b],
          solution: `${shape}의 각을 모두 더하면 ${deg(total)}입니다. 알려진 각을 빼면 나머지 두 각의 합이 ${deg(total - c - a)}입니다. ${high ? `차이인 ${deg(shift)}만큼을 큰 각에서 빼면 두 각이 같아져서 작은 각은 ${deg(b)}입니다. 여기에 차이를 다시 더하면 큰 각은 ${deg(biggest)}입니다.` : `그 합을 반으로 나누어 각각 ${deg(biggest)}입니다.`}`,
        };
      },
      solve(stem) {
        const all = numbers(stem);
        const s = all
          .slice(0, total === 180 ? 1 : 2)
          .reduce((n, angle) => n + angle, 0);
        const gap = all[total === 180 ? 1 : 2] ?? 0;
        for (let n = 1; n < 180; n++) if (n + n - gap + s === total) return n;
        return NaN;
      },
    }),
  );

export const E4_ANGLES_MCQ = [
  ...size,
  ...protractor,
  ...classification,
  ...estimated,
  ...polygons(["1-2-5", 180, "삼각형"]),
  ...polygons(["1-2-6", 360, "사각형"]),
];
