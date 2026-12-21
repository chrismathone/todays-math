import { intBetween } from "@/lib/elementary/rng";
import { elementaryChoice, type NumericTask } from "../elementary";

const numbers = (stem: string) =>
  [...stem.matchAll(/\$(\d+)(?:\^\{\\circ\})?\$/g)].map((m) => Number(m[1]));
const deg = (n: number) => `$${n}^{\\circ}$`;

const trianglesBySide = [
  ["2-2-1", "심화상", "class"],
  ["2-2-2", "심화상", "equal"],
  ["2-2-3", "심화중", "equi"],
  ["2-2-3", "심화상", "equi"],
] as const;
const sides = trianglesBySide.map(([code, difficulty, key]) =>
  elementaryChoice("초4", code, {
    difficulty,
    title:
      key === "class"
        ? "둘레를 만족하는 이등변삼각형과 정삼각형 구별"
        : key === "equal"
          ? "이등변삼각형의 두 밑각으로 각 좁히기"
          : "정삼각형을 이어 붙인 도형에서 같은 변의 길이 구하기",
    basis:
      "이등변과 정삼각형에서 같아야 하는 변이나 각을 찾아, 둘레나 각도 조건을 적용한다.",
    make(rng): NumericTask {
      const a = intBetween(rng, 6, 17);
      const k = intBetween(rng, 3, 7);
      const gain = intBetween(rng, 2, 5);
      if (key === "class") {
        const t = 3 * a;
        return {
          parameters: { a },
          stem: `둘레가 $${t}$ cm인 정삼각형의 변 한 개와 이등변삼각형의 서로 같은 두 변의 길이가 같습니다. 이등변삼각형의 둘레는 정삼각형보다 $${gain}$ cm 더 깁니다. 이등변삼각형의 나머지 한 변은 몇 cm입니까?`,
          answer: a + gain,
          distractors: [a, a + 2 * gain, 3 * a, 3 * a + gain],
          solution: `정삼각형의 한 변은 $${t}\\div3=${a}$ cm입니다. 이등변삼각형에서 같은 두 변도 각각 $${a}$ cm이고 둘레는 $${t + gain}$ cm입니다. 두 변의 합 $${2 * a}$ cm를 빼면 나머지 변은 $${a + gain}$ cm입니다.`,
        };
      }
      if (key === "equal") {
        const angle = 35 + 2 * a;
        const gap = 180 - 2 * angle;
        const diff = Math.abs(gap - angle);
        return {
          parameters: { a, gain },
          stem: `이등변삼각형 $\\mathrm{ABC}$에서 $\\overline{\\mathrm{AB}}=\\overline{\\mathrm{AC}}$입니다. $\\angle\\mathrm{B}$는 ${deg(angle)}입니다. $\\angle\\mathrm{A}$와 $\\angle\\mathrm{C}$의 크기 차는 몇 도입니까?`,
          answer: diff,
          distractors: [gap, angle, gap + angle, 2 * angle],
          solution: `같은 두 변의 맞은편 각인 $\\angle\\mathrm{B}$와 $\\angle\\mathrm{C}$의 크기는 모두 ${deg(angle)}입니다. 내각의 합은 $180^{\\circ}$이므로 $\\angle\\mathrm{A}$는 ${deg(gap)}입니다. 두 각의 크기 차는 ${deg(diff)}입니다.`,
        };
      }
      const high = difficulty === "심화상";
      const b = a + gain;
      const outside = high ? 3 * a + 3 * b - 2 * a : (k + 2) * a;
      return {
        parameters: { a, b, k },
        stem: high
          ? `작은 정삼각형의 한 변 전체를 큰 정삼각형의 한 변 위에 포개 이어 붙입니다. 두 정삼각형의 내부는 서로 겹치지 않습니다. 작은 정삼각형의 한 변이 $${a}$ cm이고 이어 붙인 도형의 둘레가 $${outside}$ cm이면 큰 정삼각형의 한 변 길이는 몇 cm입니까?`
          : `크기가 모두 같은 정삼각형 $${k}$개를 한 줄로 붙입니다. 이웃한 정삼각형은 변 하나 전체를 공유하며 그 밖에는 서로 공유하는 변이 없습니다. 전체 도형의 바깥 둘레가 $${outside}$ cm라면 정삼각형 한 변의 길이는 몇 cm입니까?`,
        answer: high ? b : a,
        distractors: high
          ? [a, b + 1, outside - a, outside - 2 * a]
          : [outside, a + 1, a * k, a * (k + 1)],
        solution: high
          ? `작은 삼각형의 둘레와 큰 삼각형의 둘레를 그대로 더하면 속에 들어간 $${a}$ cm를 양쪽에서 두 번 셉니다. 둘레 $${outside}$ cm에서 작은 정삼각형이 바깥 둘레에 보탠 순길이 $${3 * a - 2 * a}=$ $${a}$ cm를 빼면 큰 정삼각형의 둘레 $${3 * b}$ cm가 됩니다. 세 변이 같으므로 한 변은 $${b}$ cm입니다.`
          : `따로 놓으면 변은 $3\\times${k}$개입니다. 이어 붙인 곳이 $${k - 1}$곳이고 한 곳에서 두 변씩 바깥에서 빠지므로 남는 변은 $${3 * k}-2\\times${k - 1}=${k + 2}$개입니다. 모두 길이가 같으므로 한 변은 $${outside}\\div${k + 2}=${a}$ cm입니다.`,
      };
    },
    solve(stem) {
      const [a, b] = numbers(stem);
      if (key === "class") return a + b - (2 * a) / 3;
      if (key === "equal") return Math.abs(180 - 3 * a);
      if (difficulty === "심화상") {
        for (let n = a + 1; n <= b; n++)
          if (a + n + n + (n - a) + a === b) return n;
        return NaN;
      }
      let exposed = 3;
      for (let i = 1; i < a; i++) exposed = exposed - 1 + 2;
      return b / exposed;
    },
  }),
);

const angleTriangles = [
  ["2-2-4", "심화하"],
  ["2-2-4", "심화중"],
  ["2-2-4", "심화상"],
  ["2-2-5", "심화중"],
  ["2-2-5", "심화상"],
] as const;
const byAngle = angleTriangles.map(([code, difficulty]) =>
  elementaryChoice("초4", code, {
    ...(code === "2-2-4" && difficulty === "심화상" && { version: "2" }),
    difficulty,
    title:
      code === "2-2-5"
        ? "이등변삼각형이 예각 또는 둔각이 되는 경우 구하기"
        : "각의 분류를 만족하는 나머지 각이나 각의 범위 구하기",
    basis:
      "삼각형 각도의 합을 이용해 주어지지 않은 각을 찾고 직각 경계와 두 분류 기준을 적용한다.",
    make(rng): NumericTask {
      const a = intBetween(rng, difficulty === "심화중" ? 36 : 28, 43);
      const b = intBetween(rng, 56, 64);
      const high = difficulty === "심화상";
      if (code === "2-2-5") {
        const lower = a;
        const upper = b;
        const count = high ? 45 - lower : upper - 45;
        return {
          parameters: { lower, upper },
          stem: `이등변삼각형 $\\mathrm{ABC}$에서 $\\overline{\\mathrm{AB}}=\\overline{\\mathrm{AC}}$이고 밑각 $\\angle\\mathrm{B}$는 ${deg(lower)} 이상 ${deg(upper)} 이하의 정수 도입니다. ${high ? "둔각" : "예각"}삼각형도 되도록 할 때 $\\angle\\mathrm{B}$의 크기는 몇 가지입니까?`,
          answer: count,
          distractors: [count - 1, count + 1, upper - lower, upper - lower + 1],
          solution: `$\\angle\\mathrm{B}$와 $\\angle\\mathrm{C}$는 크기가 같고 주어진 범위에서 둘 다 예각입니다. 따라서 꼭지각 $\\angle\\mathrm{A}$만 살핍니다. ${high ? `꼭지각이 $90^{\\circ}$를 넘으려면 두 밑각의 합이 $90^{\\circ}$보다 작아야 하므로 한 밑각은 $45^{\\circ}$ 미만입니다. 밑각은 ${deg(lower)}부터 $44^{\\circ}$까지` : `꼭지각이 $90^{\\circ}$보다 작으려면 두 밑각의 합이 $90^{\\circ}$를 넘어야 하므로 한 밑각은 $45^{\\circ}$보다 큽니다. 밑각은 $46^{\\circ}$부터 ${deg(upper)}까지`} 모두 $${count}$가지입니다.`,
        };
      }
      if (!high) {
        const right = difficulty === "심화하";
        const bound = 90 - a;
        return {
          parameters: { a, b },
          stem: right
            ? `한 각이 ${deg(a)}인 직각삼각형에서, 주어진 각보다 크고 직각보다 작은 각의 크기는 몇 도입니까?`
            : `삼각형의 한 각은 ${deg(a)}입니다. 다른 한 각의 크기는 ${deg(b)} 이하의 정수 도입니다. 이 삼각형이 예각삼각형이 되게 하는 다른 한 각의 크기는 몇 가지입니까?`,
          answer: right ? bound : b - bound,
          distractors: right
            ? [a, bound - 1, bound + 1, 180 - a]
            : [b - bound - 1, b - bound + 1, b, b + a],
          solution: right
            ? `직각인 $90^{\\circ}$를 뺀 나머지 두 각의 합은 $90^{\\circ}$입니다. 그중 하나가 ${deg(a)}이므로 다른 하나는 ${deg(bound)}입니다.`
            : `나머지 각도 직각보다 작으려면 ${deg(a)}와 다른 한 각의 합이 $90^{\\circ}$보다 커야 합니다. 따라서 다른 한 각은 ${deg(bound + 1)}부터 ${deg(b)}까지이며 가능한 크기는 $${b - bound}$가지입니다.`,
        };
      }
      const last = 90 - a + 9;
      const start = 90 - a - intBetween(rng, 8, 15);
      const limit = intBetween(rng, 93, 97);
      const stop = 90 - a - 1;
      const maximum = 180 - a - limit;
      const answer = maximum - start + 1;
      return {
        parameters: { a, start, last, limit },
        stem: `삼각형의 한 각은 ${deg(a)}이고 둘째 각은 ${deg(start)} 이상 ${deg(last)} 이하의 정수 도입니다. 이 삼각형이 둔각삼각형이 되는 둘째 각 중에서 세 번째 각이 ${deg(limit)} 이상이 되는 경우는 몇 가지입니까?`,
        answer,
        distractors: [stop - start + 1, last - start, answer - 1, answer + 1],
        solution: `삼각형의 세 각의 합은 $180^{\\circ}$입니다. 세 번째 각이 ${deg(limit)} 이상이면 처음 두 각의 합은 ${deg(180 - limit)} 이하입니다. 둘째 각은 ${deg(start)} 이상 ${deg(maximum)} 이하입니다. 이때 세 번째 각은 반드시 둔각이므로 가능한 경우는 모두 $${answer}$가지입니다.`,
      };
    },
    solve(stem) {
      const [a, b, c, cap] = numbers(stem);
      if (code === "2-2-5") {
        let count = 0;
        for (let x = a; x <= b; x++)
          if ((180 - 2 * x - 90) * (difficulty === "심화상" ? 1 : -1) > 0)
            count++;
        return count;
      }
      if (difficulty === "심화하") return 180 - 90 - a;
      let count = 0;
      for (let x = c === undefined ? 1 : b; x <= (c ?? b); x++) {
        const y = 180 - a - x;
        if (
          c === undefined
            ? Math.max(a, x, y) < 90
            : Math.max(a, x, y) > 90 && y >= cap
        )
          count++;
      }
      return count;
    },
  }),
);

const polygons = [
  ["2-6-1", "심화하", "poly"],
  ["2-6-1", "심화중", "poly"],
  ["2-6-1", "심화상", "poly"],
  ["2-6-2", "심화하", "regular"],
  ["2-6-2", "심화중", "regular"],
  ["2-6-2", "심화상", "regular"],
  ["2-6-3", "심화중", "diagonal"],
  ["2-6-3", "심화상", "diagonal"],
] as const;
const polygonNames = [
  "pentagon",
  "hexagon",
  "heptagon",
  "octagon",
  "nonagon",
] as const;

function polygonFigure(sides: number) {
  return {
    version: "elem-1",
    kind: "markedShape",
    shape: polygonNames[sides - 5],
  };
}

function readPolygon(figure: NumericTask["figureSpec"] | null) {
  const i = polygonNames.findIndex((name) => name === figure?.shape);
  if (i < 0) throw Error("그림에서 다각형을 읽을 수 없습니다.");
  return i + 5;
}

const polygonFamilies = polygons.map(([code, difficulty, key]) =>
  elementaryChoice("초4", code, {
    version: "2",
    difficulty,
    figure: "elem-1",
    figureKind: "markedShape",
    title:
      key === "poly"
        ? "다각형의 경계를 바꾸면 변의 수가 어떻게 달라지는지 찾기"
        : key === "regular"
          ? "정다각형 둘레에서 변의 개수나 길이 역산"
          : "대각선을 중복 없이 그어 두 도형 비교하기",
    basis:
      key === "diagonal"
        ? "꼭짓점을 이을 때 이웃한 꼭짓점과 이미 센 대각선을 제외한다."
        : "그림에서 변을 읽고 이어 붙이기나 변 길이 조건을 적용한다.",
    make(rng): NumericTask {
      const n = intBetween(rng, 5, 9);
      const m = intBetween(rng, 4, 8);
      const l = intBetween(rng, 3, 8);
      const low = difficulty === "심화하";
      const high = difficulty === "심화상";
      const figureSpec = polygonFigure(n);
      if (key === "poly") {
        if (low) {
          const answer = n + m - 2;
          return {
            parameters: { n, m },
            figureSpec,
            stem: `그림의 다각형에 변이 $${m}$개인 다른 다각형을 붙입니다. 두 도형의 변 한 개씩이 완전히 겹치고 안쪽은 서로 겹치지 않습니다. 맞댄 곳 양 끝에서는 바로 이웃한 변이 한 직선 위에 놓이지 않습니다. 붙인 도형의 바깥 변은 몇 개입니까?`,
            answer,
            distractors: [answer - 1, answer + 1, answer + 2, answer + 3],
            solution: `그림의 다각형은 변이 $${n}$개입니다. 붙이는 다각형의 변 $${m}$개를 더한 뒤 맞댄 두 변을 빼면 바깥 변은 $${n}+${m}-2=${answer}$개입니다.`,
          };
        }
        if (!high) {
          const cuts = intBetween(rng, 2, 4);
          const answer = n + cuts;
          return {
            parameters: { n, cuts },
            figureSpec,
            stem: `그림의 다각형에서 꼭짓점 $${cuts}$개를 각각 작게 잘라 냅니다. 잘라 내는 꼭짓점 하나마다 양옆 변의 일부만 짧아지고 잘린 자리에 새로운 변이 하나 생깁니다. 잘라 낸 곳끼리는 만나지 않습니다. 남은 도형의 변은 몇 개입니까?`,
            answer,
            distractors: [n, n - cuts, answer + 1, answer + cuts],
            solution: `그림에는 변이 $${n}$개 있습니다. 잘라내도 원래 변은 짧아질 뿐 남아 있고 잘린 곳마다 변 한 개가 생깁니다. 따라서 $${cuts}$개를 더해 $${answer}$개입니다.`,
          };
        }
        const target = n + m - 2;
        return {
          parameters: { n, m },
          figureSpec,
          stem: `그림의 도형과 다른 다각형을 변 하나 전체만 맞대어 붙였습니다. 붙인 모양의 바깥에는 변이 $${target}$개 있습니다. 내부는 서로 겹치지 않고 이웃한 바깥 변은 한 직선 위에 놓이지 않습니다. 붙인 다각형의 변은 몇 개입니까?`,
          answer: m,
          distractors: [m - 2, m - 1, m + 1, m + 2],
          solution: `그림에 있는 다각형의 변은 $${n}$개입니다. 맞댄 변을 두 도형에서 하나씩 빼어 $${target}$개였으므로, 맞댄 두 변까지 세면 $${target + 2}$개입니다. 여기에서 그림 도형의 $${n}$개를 빼면 붙인 도형의 변은 $${m}$개입니다.`,
        };
      }
      if (key === "regular") {
        const length = n * l;
        const longer = l + m;
        const ans = low ? l : high ? (n + 1) * longer - length : n + m;
        return {
          parameters: { length, n, l, m },
          figureSpec,
          stem: `그림의 정다각형의 둘레는 $${length}$ cm입니다. ${low ? "한 변의 길이는 몇 cm입니까?" : high ? `변이 하나 더 많고 한 변이 $${m}$ cm 더 긴 또 다른 정다각형을 만들었습니다. 새 둘레는 처음보다 몇 cm 더 깁니까?` : `같은 길이의 변으로 둘레가 $${length + m * l}$ cm인 다른 정다각형을 만들었습니다. 새 도형의 변은 몇 개입니까?`}`,
          answer: ans,
          distractors: low
            ? [l - 1, l + 1, length - n, n * length]
            : high
              ? [n * m, m * (n + 1), n * m + (n + 1) * l, (n + 1) * longer]
              : [n, n + m - 1, n + m + 1, length + m * l],
          solution: `그림의 다각형은 길이가 같은 변이 $${n}$개입니다. 한 변은 $${length}\\div${n}=${l}$ cm입니다.${low ? "" : high ? ` 새 도형은 한 변이 $${longer}$ cm이고 변이 $${n + 1}$개입니다. 따라서 새 둘레는 $${(n + 1) * longer}$ cm이며 그 차는 $${ans}$ cm입니다.` : ` 새 도형도 한 변의 길이가 같으므로 새 둘레 $${length + m * l}$ cm를 $${l}$ cm로 나누어 변이 $${ans}$개입니다.`}`,
        };
      }
      const diag = (i: number) => (i * (i - 3)) / 2;
      const alreadyDrawn = intBetween(rng, 1, 4);
      const ans = high ? diag(n + m) - diag(n) : diag(n) - alreadyDrawn;
      return {
        parameters: high ? { n, m } : { n, alreadyDrawn },
        figureSpec,
        stem: high
          ? `그림의 다각형보다 꼭짓점이 $${m}$개 많은 볼록다각형을 만들었습니다. 각각 대각선을 모두 그을 때, 새 다각형에는 대각선이 몇 개 더 많습니까?`
          : `그림의 다각형에 서로 다른 대각선을 $${alreadyDrawn}$개 그었습니다. 이 다각형에서 가능한 대각선을 모두 그리려면 앞으로 몇 개를 더 그어야 합니까? 이미 그은 선은 다시 세지 않습니다.`,
        answer: ans,
        distractors: high
          ? [diag(n + m), ans * 2, ans - m, m * (n - 3)]
          : [diag(n), diag(n) + 1, ans - 1, ans + 7],
        solution: `그림의 꼭짓점은 $${n}$개입니다. 한 꼭짓점에서 자기 자신과 이웃한 두 꼭짓점에는 대각선을 그을 수 없습니다. 두 끝에서 센 것을 한 번만 세면 $${n}\\times${n - 3}\\div2=${diag(n)}$개입니다.${high ? ` 새 다각형도 같은 방법으로 세면 $${diag(n + m)}$개이므로 차는 $${ans}$개입니다.` : ` 여기에서 이미 그은 $${alreadyDrawn}$개를 빼면 $${ans}$개를 더 그어야 합니다.`}`,
      };
    },
    solve(stem, choices, figure) {
      const n = readPolygon(figure);
      const [a, b] = numbers(stem);
      if (key === "poly") {
        if (difficulty === "심화하") return n - 1 + (a - 1);
        if (difficulty === "심화중") return n + a;
        return choices.find((m) => n - 1 + (m - 1) === a) ?? NaN;
      }
      if (key === "regular") {
        const side = a / n;
        return difficulty === "심화하"
          ? side
          : difficulty === "심화중"
            ? b / side
            : (n + 1) * (side + b) - a;
      }
      function count(vertices: number) {
        let k = 0;
        for (let i = 0; i < vertices; i++)
          for (let j = i + 1; j < vertices; j++)
            if (j - i !== 1 && j - i !== vertices - 1) k++;
        return k;
      }
      return difficulty === "심화상" ? count(n + a) - count(n) : count(n) - a;
    },
  }),
);

export const E4_SHAPE_MCQ = [...sides, ...byAngle, ...polygonFamilies];
