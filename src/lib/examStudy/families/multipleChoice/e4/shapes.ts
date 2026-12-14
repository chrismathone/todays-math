import { intBetween } from "@/lib/elementary/rng";
import { elementaryChoice, type NumericTask } from "../elementary";

const numbers = (stem: string) =>
  [...stem.matchAll(/\$(\d+)(?:\^\{\\circ\})?\$/g)].map((m) => Number(m[1]));
const deg = (n: number) => `$${n}^{\\circ}$`;
const tiers = ["심화중", "심화상"] as const;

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
      const start = 90 - a - 7;
      const stop = 90 - a - 1;
      return {
        parameters: { a, start, last },
        stem: `삼각형의 한 각은 ${deg(a)}이고 둘째 각은 ${deg(start)} 이상 ${deg(last)} 이하의 정수 도입니다. 이 삼각형이 둔각삼각형이 되는 둘째 각 중에서 세 번째 각이 $95^{\\circ}$ 이상이 되는 경우는 몇 가지입니까?`,
        answer: stop - start + 1 - 4,
        distractors: [stop - start + 1, last - start, 2, 4],
        solution: `삼각형의 세 각의 합은 $180^{\\circ}$입니다. 세 번째 각이 $95^{\\circ}$ 이상이면 처음 두 각의 합은 $85^{\\circ}$ 이하입니다. 둘째 각은 ${deg(start)} 이상 ${deg(85 - a)} 이하입니다. 이때 세 번째 각은 반드시 둔각이므로 가능한 경우는 모두 $3$가지입니다.`,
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
const polygonFamilies = polygons.map(([code, difficulty, key]) =>
  elementaryChoice("초4", code, {
    difficulty,
    title:
      key === "poly"
        ? "나눈 다각형을 붙였을 때의 변의 수"
        : key === "regular"
          ? "정다각형 둘레에서 변의 개수나 길이 역산"
          : "대각선을 중복 없이 그어 두 도형 비교하기",
    basis:
      "이어 붙일 때 사라지는 변이나 그린 대각선에서 발생하는 중복을 확인한다.",
    make(rng): NumericTask {
      const n = intBetween(rng, 5, 17);
      const m = intBetween(rng, 4, 8);
      const l = intBetween(rng, 3, 8);
      const low = difficulty === "심화하";
      const high = difficulty === "심화상";
      if (key === "poly") {
        const count = high ? 3 : low ? 1 : 2;
        const answer = n + count * (m - 2);
        return {
          parameters: { n, m, count },
          stem: `처음 다각형에는 변이 $${n}$개 있습니다. 변이 $${m}$개인 다각형을 $${count}$개 차례로 붙입니다. 새 다각형은 붙일 때마다 바깥의 변 한 개와 변 한 개 전체를 맞대고, 이 둘 외에 겹치는 부분은 없습니다. 서로 이웃한 바깥 변은 한 직선 위에 놓이지 않습니다. 마지막 도형의 변은 몇 개입니까?`,
          answer,
          distractors: [
            n + count * m,
            n + count * (m - 1),
            answer - 1,
            n + count * (m + 1),
          ],
          solution: `붙이는 도형에는 변이 $${m}$개지만 맞댄 변은 두 도형 중 어느 쪽에서도 바깥에 남지 않습니다. 따라서 한 개를 붙일 때마다 바깥 변은 $${m}-2=${m - 2}$개 늘어납니다. $${count}$개를 붙이면 처음의 $${n}$개에서 늘어 마지막에는 $${answer}$개입니다.`,
        };
      }
      if (key === "regular") {
        const length = n * l;
        const longer = l + m;
        const ans = low ? l : high ? (n + 1) * longer - length : n + m;
        return {
          parameters: { length, n, l, m },
          stem: `정다각형의 둘레가 $${length}$ cm이고 변이 $${n}$개입니다. ${low ? "한 변의 길이는 몇 cm입니까?" : high ? `변이 하나 더 많고 한 변이 $${m}$ cm 더 긴 또 다른 정다각형을 만들었습니다. 새 둘레는 처음보다 몇 cm 더 깁니까?` : `같은 길이의 변으로 둘레가 $${length + m * l}$ cm인 다른 정다각형을 만들었습니다. 새 도형의 변은 몇 개입니까?`}`,
          answer: ans,
          distractors: low
            ? [l - 1, l + 1, length - n, n * length]
            : high
              ? [n * m, m * (n + 1), n * m + (n + 1) * l, (n + 1) * longer]
              : [n, n + m - 1, n + m + 1, length + m * l],
          solution: `정다각형은 모든 변의 길이가 같습니다. 처음 한 변은 $${length}\\div${n}=${l}$ cm입니다.${low ? "" : high ? ` 새 도형은 한 변이 $${longer}$ cm이고 변이 $${n + 1}$개입니다. 따라서 새 둘레는 $${(n + 1) * longer}$ cm이며 그 차는 $${ans}$ cm입니다.` : ` 새 도형도 한 변의 길이가 같으므로 새 둘레 $${length + m * l}$ cm를 $${l}$ cm로 나눠 변이 $${ans}$개입니다.`}`,
        };
      }
      const diag = (i: number) => (i * (i - 3)) / 2;
      const ans = high ? diag(n + m) - diag(n) : diag(n);
      return {
        parameters: { n, m },
        stem: high
          ? `볼록다각형 가에는 꼭짓점이 $${n}$개이고 나에는 꼭짓점이 가보다 $${m}$개 더 많습니다. 각 다각형에서 대각선을 모두 그을 때 나는 가보다 대각선이 몇 개 더 많습니까?`
          : `꼭짓점 $${n}$개인 볼록다각형에서 대각선을 모두 긋습니다. 양 끝이 모두 같은 선분을 하나로 세면 서로 다른 대각선은 몇 개입니까?`,
        answer: ans,
        distractors: high
          ? [diag(n + m), ans * 2, ans - m, m * (n - 3)]
          : [2 * ans, 2 * ans + n, ans - 1, ans + 1],
        solution: `한 꼭짓점에서 자기 자신과 이웃한 두 꼭짓점에는 대각선을 그을 수 없습니다. 꼭짓점이 $p$개이면 한 꼭짓점에서 $p-3$개가 나오고, 전체를 곱하면 각 대각선을 두 끝에서 두 번 셉니다. 따라서 가의 대각선은 $${n}\\times${n - 3}\\div2=${diag(n)}$개입니다.${high ? ` 나는 같은 방법으로 $${diag(n + m)}$개이므로 차는 $${ans}$개입니다.` : ""}`,
      };
    },
    solve(stem) {
      const [a, b, c] = numbers(stem);
      if (key === "poly") {
        let n = a;
        for (let i = 0; i < c; i++) n = n - 1 + (b - 1);
        return n;
      }
      if (key === "regular") {
        const side = a / b;
        return difficulty === "심화하"
          ? side
          : difficulty === "심화중"
            ? c / side
            : (b + 1) * (side + c) - a;
      }
      function count(n: number) {
        let k = 0;
        for (let i = 0; i < n; i++)
          for (let j = i + 1; j < n; j++)
            if (j - i !== 1 && j - i !== n - 1) k++;
        return k;
      }
      return difficulty === "심화상" ? count(a + b) - count(a) : count(a);
    },
  }),
);

export const E4_SHAPE_MCQ = [...sides, ...byAngle, ...polygonFamilies];
