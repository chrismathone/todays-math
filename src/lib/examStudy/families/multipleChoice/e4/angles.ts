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
    version: "2",
    difficulty,
    figure: "elem-1",
    figureKind: "protractor",
    choiceUnit: "^{\\circ}",
    title:
      difficulty === "심화중"
        ? "각도기의 다른 눈금으로 잰 착오 찾기"
        : "각도기에 잰 각을 맞대 새 각을 만들기",
    basis:
      difficulty === "심화중"
        ? "시작하는 변에서 0을 읽는 눈금을 골라 반대 눈금과 비교한다."
        : "각도기 눈금에서 읽은 각을 직각과 비교하고, 주어진 각과 맞대어 전체 크기를 구한다.",
    make(rng): NumericTask {
      const angle = 5 * intBetween(rng, 6, 15);
      const addition = 10 * intBetween(rng, 1, 4) + 5;
      const high = difficulty === "심화상";
      const answer = high ? 180 - angle - addition : 180 - 2 * angle;
      const base = intBetween(rng, 0, 1) === 0 ? "left" : "right";
      return {
        parameters: { angle, addition, base },
        figureSpec: {
          version: "elem-1",
          kind: "protractor",
          deg: angle,
          base,
          scales: "double",
          width: 340,
        },
        stem: high
          ? `그림에 표시된 각과 ${deg(addition)}인 각을 서로 겹치지 않게 이어 붙였습니다. 각의 바깥쪽 두 변이 한 직선을 이루려면, 이어 붙인 각을 몇 도 더 크게 해야 합니까?`
          : "그림에 표시된 각을 잴 때, 한 학생은 기준 변에서 0으로 시작하지 않는 눈금을 읽었습니다. 학생이 읽은 값은 바른 값보다 몇 도 더 큽니까?",
        answer,
        distractors: high
          ? [90 - angle, 180 - angle, angle + addition + 2, answer + 1]
          : [answer - 5, answer + 5, 90 - angle, 180 - angle],
        solution: high
          ? `기준 변에서 0부터 시작하는 눈금을 따라 읽으면 그림의 각은 ${deg(angle)}입니다. 이어 붙인 각은 ${deg(angle + addition)}이므로 한 직선이 만드는 ${deg(180)}까지는 ${deg(answer)}를 더 넓혀야 합니다.`
          : `기준 변에서 0으로 시작하는 눈금을 따라 읽으면 ${deg(angle)}입니다. 반대 눈금에는 ${deg(180 - angle)}라고 표시되므로 잘못 읽은 값이 ${deg(answer)} 더 큽니다.`,
      };
    },
    solve(stem, choices, figure) {
      const angle = Number(figure?.deg);
      if (
        !(angle >= 30 && angle <= 75 && angle % 5 === 0) ||
        !["left", "right"].includes(String(figure?.base))
      )
        return NaN;
      const [added] = numbers(stem);
      const reading = 180 - angle;
      return (
        choices.find((candidate) =>
          added === undefined
            ? candidate + angle === reading
            : angle + candidate + added === 180,
        ) ?? NaN
      );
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

const quadrilateralAngles = tiers.map((difficulty) =>
  elementaryChoice("초4", "1-2-6", {
    version: "2",
    difficulty,
    choiceUnit: "^{\\circ}",
    title:
      difficulty === "심화중"
        ? "각을 바꾸어도 사각형의 각도 합 유지"
        : "대각선으로 나눈 두 삼각형의 각으로 사각형의 각 복원",
    basis:
      difficulty === "심화중"
        ? "전체가 360도로 일정할 때 다른 각이 변한 만큼을 되돌린다."
        : "사각형에서 반대쪽에 있는 두 각과 대각선으로 나뉜 같은 꼭짓점의 각을 연결한다.",
    make(rng): NumericTask {
      const a = intBetween(rng, 62, 75);
      const b = intBetween(rng, 79, 92);
      const c = intBetween(rng, 96, 111);
      const d = 360 - a - b - c;
      const more = intBetween(rng, 5, 11);
      const less = intBetween(rng, 2, 4);
      if (difficulty === "심화중") {
        const answer = d - more + less;
        return {
          parameters: { a, b, c, more, less },
          stem: `볼록사각형의 각을 순서대로 재었더니 처음 세 각은 ${deg(a)}, ${deg(b)}, ${deg(c)}였습니다. 새 사각형에서는 같은 순서의 첫째 각이 ${deg(more)} 커지고, 둘째 각이 ${deg(less)} 작아지며, 셋째 각은 같습니다. 새 사각형의 넷째 각은 몇 도입니까?`,
          answer,
          distractors: [d, d - more, d + more + less, d + less],
          solution: `사각형의 네 각의 합은 언제나 ${deg(360)}입니다. 원래 넷째 각은 ${deg(d)}이고, 새 사각형의 처음 세 각의 합은 ${deg(more - less)} 커졌습니다. 그만큼 넷째 각이 작아지므로 ${deg(answer)}입니다.`,
        };
      }
      const portion = intBetween(rng, 41, 53);
      const answer = 360 - a - b - c - portion;
      return {
        parameters: { a, b, c, portion },
        stem: `볼록사각형 $\\mathrm{ABCD}$에서 $\\angle\\mathrm{A}$, $\\angle\\mathrm{B}$, $\\angle\\mathrm{C}$의 크기는 차례대로 ${deg(a)}, ${deg(b)}, ${deg(c)}입니다. 대각선 $\\overline{\\mathrm{BD}}$를 그으니 $\\angle\\mathrm{ADB}$가 ${deg(portion)}입니다. $\\angle\\mathrm{BDC}$는 몇 도입니까?`,
        answer,
        distractors: [d, d + portion, answer - 1, answer + 1],
        solution: `사각형의 내각의 합이 ${deg(360)}이므로 나머지 $\\angle\\mathrm{D}$는 ${deg(d)}입니다. 대각선이 그 꼭짓점의 각을 두 부분으로 갈랐으므로, 전체에서 $\\angle\\mathrm{ADB}$의 ${deg(portion)}를 빼면 $\\angle\\mathrm{BDC}$는 ${deg(answer)}입니다.`,
      };
    },
    solve(stem) {
      const [a, b, c, d, e = 0] = numbers(stem);
      const current =
        difficulty === "심화중" ? [a + d, b - e, c] : [a, b, c, d];
      let remains = 360;
      for (const angle of current) remains -= angle;
      return remains;
    },
  }),
);

export const E4_ANGLES_MCQ = [
  ...size,
  ...protractor,
  ...classification,
  ...estimated,
  ...polygons(["1-2-5", 180, "삼각형"]),
  ...quadrilateralAngles,
];
