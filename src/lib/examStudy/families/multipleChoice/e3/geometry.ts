import { intBetween } from "@/lib/elementary/rng";
import { elementaryChoice, type NumericTask } from "../elementary";

const tiers = ["심화중", "심화상"] as const;
const values = (s: string) =>
  [...s.matchAll(/\$(\d+)\$/g)].map((m) => Number(m[1]));
const lineBasic = elementaryChoice("초3", "1-2-1", {
  version: "2",
  difficulty: "기본",
  figure: "elem-1",
  figureKind: "segmentLine",
  title: "끝점이 정해진 선분 고르기",
  basis: "선분에 끝점이 두 개 있다는 성질을 적용한다.",
  make(rng): NumericTask {
    const n = intBetween(rng, 5, 11);
    const atStart = intBetween(rng, 0, 1) === 0;
    return {
      parameters: { n, atStart },
      figureSpec: {
        version: "elem-1",
        kind: "segmentLine",
        ...(atStart ? { startLabel: "A" } : { endLabel: "A" }),
        segments: Array.from({ length: n - 1 }, () => ({ length: 1 })),
      },
      stem: "그림의 짧은 세로 표시마다 점이 하나 있습니다. 점 A를 한 끝점으로 하고 표시된 다른 점을 또 한 끝점으로 하는 선분은 몇 개입니까?",
      answer: n - 1,
      distractors: [n - 2, n, n + 1, 2 * n - 2],
      solution: `첫 번째 점은 이미 한 끝점으로 정했습니다. 나머지 $${n - 1}$점에서 다른 끝점을 하나 고를 때마다 선분 하나가 정해지므로 모두 $${n - 1}$개입니다.`,
    };
  },
  solve(_stem, _choices, figure) {
    if (
      !figure ||
      (figure.startLabel === "A") === (figure.endLabel === "A") ||
      !Array.isArray(figure.segments)
    )
      return NaN;
    return figure.segments.length;
  },
});
const lines = tiers.map((difficulty) =>
  elementaryChoice("초3", "1-2-1", {
    difficulty,
    title: "두 점을 이용해 같은 선과 다른 선 구별하기",
    basis:
      difficulty === "심화중"
        ? "반직선의 방향과 시작점을 분리하여 중복 없이 센다."
        : "같은 직선 위에 있는 쌍과 밖의 점을 잇는 쌍을 나누어 직선을 중복 없이 센다.",
    make(rng): NumericTask {
      const n = intBetween(rng, 4, 16);
      if (difficulty === "심화중") {
        return {
          parameters: { n },
          stem: `한 직선 위에 서로 다른 점이 $${n}$개 있습니다. 표시한 점을 시작점으로 하고 다른 표시점을 지나는 반직선을 그립니다. 같은 시작점에서 같은 방향으로 나아가는 반직선을 하나로 세면 몇 개입니까?`,
          answer: 2 * n - 2,
          distractors: [n - 1, n, 2 * n, 2 * n - 1],
          solution: `맨 왼쪽과 맨 오른쪽 점은 다른 점을 향하는 방향이 각각 한 가지입니다. 사이의 $${n - 2}$점은 왼쪽과 오른쪽이 모두 가능하므로 각각 두 가지입니다. 따라서 $1+1+2\\times${n - 2}=${2 * n - 2}$개입니다.`,
        };
      }
      return {
        parameters: { n },
        stem: `한 직선 위에 서로 다른 점 $${n}$개를 찍고 그 직선 밖에는 다른 점 하나를 찍었습니다. 두 점씩 골라 그 점을 지나는 직선을 모두 그리면 서로 다른 직선은 몇 개입니까?`,
        answer: n + 1,
        distractors: [n - 1, n, n + 2, 2 * n],
        solution: `처음 직선 위에서 두 점을 고른 경우에는 어느 두 점을 골라도 모두 같은 직선입니다. 직선 밖의 점과 처음 직선 위의 점을 하나씩 이으면 처음 직선과 다른 직선이 그 점마다 하나씩 생깁니다. 따라서 $1+${n}=${n + 1}$개입니다.`,
      };
    },
    solve(stem) {
      const [n] = values(stem);
      if (difficulty === "심화상")
        return new Set([
          "same",
          ...Array.from({ length: n }, (_, i) => String(i)),
        ]).size;
      let rays = 0;
      for (let i = 0; i < n; i++)
        rays += new Set(
          Array.from({ length: n }, (_, j) => Math.sign(j - i)).filter(Boolean),
        ).size;
      return rays;
    },
  }),
);

const rightAngles = tiers.map((difficulty) =>
  elementaryChoice("초3", "1-2-2", {
    ...(difficulty === "심화상" && { version: "2" }),
    difficulty,
    title: "직각을 이루는 모서리와 부채꼴 모양의 조각 세기",
    basis:
      difficulty === "심화중"
        ? "직각이 어디에 있는지 도형을 나누기 전후로 비교한다."
        : "끝나는 선과 끝나지 않는 선이 만날 때 각각 생기는 직각을 구별하고 교점별 수를 합친다.",
    make(rng): NumericTask {
      const a = intBetween(rng, 3, 8),
        b = intBetween(rng, 3, 7);
      if (difficulty === "심화중") {
        return {
          parameters: { a, b },
          stem: `가로 $${a}$칸, 세로 $${b}$칸의 똑같은 정사각형 모눈이 있습니다. 각 칸을 대각선 한 개로 잘라 조각을 모두 떼어 냈습니다. 떼어 낸 조각의 직각은 모두 몇 개입니까?`,
          answer: 2 * a * b,
          distractors: [a * b, 4 * a * b, 4 * a * b - 1, 2 * a * b + 2],
          solution: `정사각형 한 칸을 대각선으로 자르면 직각이 하나씩 남아 있는 삼각형 두 개가 생깁니다. 모눈이 $${a}\\times${b}=${a * b}$칸이므로, 모든 조각의 직각은 $2\\times${a * b}=${2 * a * b}$개입니다.`,
        };
      }
      const short = intBetween(rng, 2, 5);
      const cross = a * b;
      const stops = a * short;
      return {
        parameters: { a, b, short },
        stem: `종이 안쪽에 가로로 긴 선분이 $${a}$개 있습니다. 위에서 아래로 내려와 모든 가로 선분을 지나치는 세로 선분을 $${b}$개 그었습니다. 가로 선분마다 위에서 내려와 그 선분에 닿자마자 끝나는 짧은 세로 선도 $${short}$개씩 그었습니다. 짧은 선은 다른 세로 선과 겹치지 않고 다른 가로 선분에는 닿지 않습니다. 가로와 세로가 만나는 점의 직각은 모두 몇 개입니까?`,
        answer: 4 * cross + 2 * stops,
        distractors: [
          4 * cross,
          4 * (cross + stops),
          4 * cross + 3 * stops,
          4 * cross + stops,
        ],
        solution: `긴 세로 선이 가로 선과 교차하는 $${cross}$곳에는 직각이 네 개씩 생깁니다. 짧은 선이 끝나는 $${stops}$곳에는 위쪽에만 직각이 두 개씩 생깁니다. 따라서 $${cross}\\times4+${stops}\\times2=${4 * cross + 2 * stops}$개입니다.`,
      };
    },
    solve(stem) {
      const [a, b, short] = values(stem);
      return Array.from({ length: a }, () =>
        difficulty === "심화중" ? 2 * b : 2 * (b + short) + 2 * b,
      ).reduce((sum, n) => sum + n, 0);
    },
  }),
);

const triangles = tiers.map((difficulty) =>
  elementaryChoice("초3", "1-2-3", {
    difficulty,
    title: "잘라 만든 조각에서 직각삼각형만 골라 세기",
    basis:
      difficulty === "심화중"
        ? "대각선으로 나눈 직사각형과 다른 삼각형의 직각 여부를 구별한다."
        : "변에 난 절단과 대각선 절단이 직각삼각형 조각에 주는 영향을 두 가지 원재료에서 비교한다.",
    make(rng): NumericTask {
      const a = intBetween(rng, 4, 8),
        c = intBetween(rng, 2, 6),
        b = c + intBetween(rng, 1, 5);
      if (difficulty === "심화중") {
        return {
          parameters: { a, b, c },
          stem: `직사각형 카드 $${a}$장과 정삼각형 카드 $${b}$장이 있습니다. 직사각형 카드를 각각 마주 보는 두 꼭짓점을 이은 선으로 자르고, 정삼각형 카드는 그대로 둡니다. 그런 다음 직각삼각형 조각 $${c}$장을 사용해 없앴습니다. 남은 직각삼각형은 몇 장입니까?`,
          answer: 2 * a - c,
          distractors: [2 * a + b, 2 * a, 2 * a + c, 2 * a - c + 1],
          solution: `직사각형을 마주 보는 꼭짓점끼리 이은 선으로 자르면 각각 직각이 하나 있는 삼각형 두 장이 됩니다. 정삼각형에는 직각이 없습니다. 만들어진 $${2 * a}$장 중 $${c}$장을 사용했으므로 $${2 * a - c}$장이 남습니다.`,
        };
      }
      return {
        parameters: { a, b, c },
        stem: `직사각형 종이 $${a}$장과 정삼각형 종이 $${b}$장이 있습니다. 직사각형은 대각선으로 한 번씩 자릅니다. 정삼각형은 꼭짓점에서 마주 보는 변에 똑바로 수직인 선을 그어 한 번씩 자릅니다. 직각삼각형을 모두 모아 봉투 하나에 $${c}$장씩 넣으면 가득 찬 봉투는 몇 개인가요?`,
        answer: Math.floor((2 * (a + b)) / c),
        distractors: [
          Math.floor((2 * (a + b)) / c) + 1,
          Math.floor((2 * (a + b)) / c) + 2,
          Math.floor((2 * (a + b)) / c) + 3,
          2 * (a + b),
        ],
        solution: `직사각형의 두 조각에는 원래 꼭짓점의 직각이 하나씩 남습니다. 정삼각형의 두 조각에도 수직으로 자른 자리에서 직각이 하나씩 생깁니다. 따라서 모두 $${2 * (a + b)}$장이며, $${c}$장씩 넣으면 가득 찬 봉투는 $${Math.floor((2 * (a + b)) / c)}$개입니다.`,
      };
    },
    solve(stem) {
      const [a, b, c] = values(stem);
      return difficulty === "심화중"
        ? 2 * a - c
        : Math.floor((2 * a + 2 * b) / c);
    },
  }),
);

const gridShapes = tiers.map((difficulty) =>
  elementaryChoice("초3", "1-2-4", {
    difficulty,
    title: "길이가 정해진 직사각형의 모눈 위치",
    basis:
      difficulty === "심화중"
        ? "옮겨 놓을 수 있는 왼쪽 위 위치를 가로와 세로로 나누어 센다."
        : "한 종류의 크기나 방향마다 들어갈 위치를 따로 세고 겹치지 않는 경우를 더한다.",
    make(rng): NumericTask {
      const w = intBetween(rng, 5, 9),
        h = intBetween(rng, 4, 8);
      const longer = 3,
        shorter = 2;
      const first = (w - longer + 1) * (h - shorter + 1);
      const second = (w - shorter + 1) * (h - longer + 1);
      const result = difficulty === "심화중" ? first : first + second;
      const head = `가로 $${w}$칸, 세로 $${h}$칸인 정사각형 모눈판 위에 도형을 그립니다. 모든 변은 모눈선을 따라갑니다.`;
      const detail =
        difficulty === "심화중"
          ? "가로 세 칸, 세로 두 칸인 직사각형을 그릴 수 있는 위치는 몇 곳입니까?"
          : "한 변은 세 칸, 다른 변은 두 칸인 직사각형을 가로가 길게도, 세로가 길게도 그립니다. 서로 다른 위치와 방향을 모두 세면 몇 가지입니까?";
      return {
        parameters: { w, h, square: false, difficulty },
        stem: head + " " + detail,
        answer: result,
        distractors: [result - 1, result + 1, result + 2, result + w],
        solution: `가로 $${longer}$칸, 세로 $${shorter}$칸인 모양의 왼쪽 위 꼭짓점은 가로로 $${w - longer + 1}$가지, 세로로 $${h - shorter + 1}$가지 자리가 있으므로 $${first}$가지입니다. ${difficulty === "심화중" ? "따라서 이것이 전체 위치의 수입니다." : `세로가 긴 방향에도 가로 시작점 $${w - shorter + 1}$가지와 세로 시작점 $${h - longer + 1}$가지가 있어 $${second}$가지입니다. 두 방향을 더하면 $${result}$가지입니다.`}`,
      };
    },
    solve(stem) {
      const [w, h] = values(stem);
      const shapes = [
        [3, 2],
        [2, 3],
      ];
      let result = 0;
      for (const [a, b] of shapes.slice(0, difficulty === "심화중" ? 1 : 2)) {
        for (let i = 0; i + a <= w; i++)
          for (let j = 0; j + b <= h; j++) result++;
      }
      return result;
    },
  }),
);

const circleCenter = (
  ["기본", "응용", "심화하", "심화중", "심화상"] as const
).map((difficulty) =>
  elementaryChoice("초3", "2-3-1", {
    ...(difficulty !== "심화하" && { version: "2" }),
    ...(difficulty === "기본" && {
      figure: "elem-1",
      figureKind: "circleParts",
    }),
    difficulty,
    title: {
      기본: "원의 지름에서 반지름 찾기",
      응용: "원의 중심을 지나는 여러 선분 더하기",
      심화하: "작은 원의 지름과 큰 원의 반지름 연결",
      심화중: "두 원의 중심이 떨어져 있을 때 지름 구간 겹침",
      심화상: "겹치는 지름 구간이 주어진 두 번째 원의 반지름 후보",
    }[difficulty],
    basis: {
      기본: "지름을 중심에서 나누면 같은 두 반지름이 된다.",
      응용: "중심에서 원 위의 점까지는 방향이 달라도 모두 같은 반지름이다.",
      심화하:
        "공유한 선분이 어느 원에서는 지름이고 다른 원에서는 반지름임을 구별한다.",
      심화중:
        "두 중심에서 좌우로 반지름만큼 가서 지름 구간을 만들고 공통 부분을 찾는다.",
      심화상:
        "두 지름의 끝점 순서에서 한 원이 다른 원을 포함하는지 따로 확인해 가능한 반지름을 찾는다.",
    }[difficulty],
    make(rng): NumericTask {
      const a = intBetween(rng, 8, 24),
        b = intBetween(rng, 7, 9),
        delta = intBetween(rng, 2, Math.min(a, b) - 1);
      if (difficulty === "기본")
        return {
          parameters: { a },
          figureSpec: {
            version: "elem-1",
            kind: "circleParts",
            diameter: `${2 * a} cm`,
          },
          stem: "그림에 원의 중심을 지나는 선분의 길이가 표시되어 있습니다. 이 원의 반지름은 몇 cm입니까?",
          answer: a,
          distractors: [2 * a, 4 * a, a - 1, a + 1],
          solution: `중심을 지나는 그 선분은 지름입니다. 지름은 반지름 두 개를 이은 길이이므로, $${2 * a}$ cm를 $2$로 나눈 $${a}$ cm가 반지름입니다.`,
        };
      if (difficulty === "응용")
        return {
          parameters: { a, b },
          stem: `지름이 $${2 * a}$ cm인 원에서 중심과 원 위의 서로 다른 점 $${b}$개를 각각 선분으로 이었습니다. 그 선분들의 길이를 모두 더하면 몇 cm입니까?`,
          answer: a * b,
          distractors: [a, 2 * a, a * (b - 1), 2 * a * b],
          solution: `중심에서 원 위의 점까지 이은 선분은 모두 반지름입니다. 지름 $${2 * a}$ cm의 절반은 $${a}$ cm이므로 반지름 $${b}$개의 길이 합은 $${a}\\times${b}=${a * b}$ cm입니다.`,
        };
      if (difficulty === "심화하")
        return {
          parameters: { a },
          stem: `작은 원의 반지름은 $${a}$ cm입니다. 작은 원의 지름 하나가 큰 원의 반지름 하나와 길이가 같습니다. 두 원의 지름의 길이 차는 몇 cm입니까?`,
          answer: 2 * a,
          distractors: [a, 3 * a, 4 * a, 6 * a],
          solution: `작은 원의 지름은 $${2 * a}$ cm이고, 이것이 큰 원의 반지름입니다. 따라서 큰 원의 지름은 $${4 * a}$ cm이며 두 지름의 차는 $${4 * a}-${2 * a}=${2 * a}$ cm입니다.`,
        };
      if (difficulty === "심화중")
        return {
          parameters: { a, b, delta },
          stem: `큰 원의 반지름은 $${a}$ cm, 작은 원의 반지름은 $${b}$ cm입니다. 두 중심은 $${a + b - delta}$ cm 떨어져 있습니다. 두 중심을 모두 지나는 직선 위에서 각 원의 지름에 동시에 들어 있는 부분은 몇 cm입니까?`,
          answer: delta,
          distractors: [delta - 1, delta + 1, b + delta, a + b],
          solution: `두 중심 사이의 선분에서 큰 원은 한쪽에서 $${a}$ cm까지, 작은 원은 반대쪽에서 $${b}$ cm까지 덮습니다. 두 길이의 합에서 두 중심 사이 거리 $${a + b - delta}$ cm를 빼면 두 번 센 부분인 $${delta}$ cm를 구합니다.`,
        };
      const d = 2 * a + 2,
        overlap = b + 1;
      const extra = intBetween(rng, 5, Math.min(11, 2 * a - overlap - 1)),
        expected = d - a + overlap;
      return {
        parameters: { a, d, overlap, extra },
        stem: `반지름이 $${a}$ cm인 원이 있고 두 번째 원의 중심은 첫 번째 중심에서 $${d}$ cm 떨어져 있습니다. 두 중심을 지나는 직선 위에서 각 원의 지름이 겹치는 부분을 적어도 $${overlap}$ cm, 많아도 $${overlap + extra}$ cm로 만들려고 합니다. 두 번째 원의 반지름이 자연수 cm일 때 가능한 반지름은 몇 가지입니까?`,
        answer: extra + 1,
        distractors: [extra, extra + 2, extra - 1, expected],
        solution: `두 중심이 $${d}$ cm 떨어져 있고 첫 원은 두 번째 중심 쪽으로 $${a}$ cm까지입니다. 사이의 빈 길이는 $${d - a}$ cm입니다. 두 번째 반지름이 $${d - a + overlap}$ cm이면 $${overlap}$ cm가 겹치고, $${d - a + overlap + extra}$ cm이면 $${overlap + extra}$ cm가 겹칩니다. 그보다 더 커서 첫 원을 통째로 덮을 때에는 $${2 * a}$ cm가 겹치므로, 이 범위의 반지름만 세면 $${extra + 1}$가지입니다.`,
      };
    },
    solve(stem, _choices, figure) {
      const [a, b, c, d] = values(stem);
      if (difficulty === "기본") {
        const match = /^(\d+) cm$/.exec(String(figure?.diameter));
        return match && !figure?.radius ? Number(match[1]) / 2 : NaN;
      }
      if (difficulty === "응용") return (a * b) / 2;
      if (difficulty === "심화하") return 4 * a - 2 * a;
      if (difficulty === "심화중")
        return Math.min(a, c + b) - Math.max(-a, c - b);
      let count = 0;
      for (let r = 1; r <= b + a + d; r++) {
        const len = Math.max(0, Math.min(a, b + r) - Math.max(-a, b - r));
        if (c <= len && len <= d) count++;
      }
      return count;
    },
  }),
);

const circleProperty = tiers.map((difficulty) =>
  elementaryChoice("초3", "2-3-2", {
    difficulty,
    title:
      difficulty === "심화중"
        ? "같은 원의 지름과 반지름을 이어 만든 길이"
        : "원의 지름과 안에 놓인 선분들의 길이 범위",
    basis:
      difficulty === "심화중"
        ? "같은 원에서 반지름이 모두 같고 지름이 그 두 배라는 성질을 함께 쓴다."
        : "원 안에서 중심을 지나는 선분의 끝점을 움직일 때 지름 조건과 두 끝의 거리를 함께 제한한다.",
    make(rng): NumericTask {
      const r = intBetween(rng, 12, 24),
        k = intBetween(rng, 3, 7);
      if (difficulty === "심화중") {
        return {
          parameters: { r, k },
          stem: `같은 원의 반지름 $${k}$개를 일렬로 이어 붙인 길이는 $${k * r}$ cm입니다. 이 원의 지름 두 개와 반지름 한 개를 이어 붙인 길이는 몇 cm입니까?`,
          answer: 5 * r,
          distractors: [3 * r, 4 * r, 6 * r, 7 * r],
          solution: `이어 붙인 길이 $${k * r}$ cm를 $${k}$로 나누면 반지름이 $${r}$ cm입니다. 지름 두 개는 반지름 네 개와 같으므로 전체는 반지름 다섯 개, 즉 $${5 * r}$ cm입니다.`,
        };
      }
      const left = intBetween(rng, 3, 7),
        gap = intBetween(rng, 3, 6),
        limit = r + left - gap;
      return {
        parameters: { r, left, limit, gap },
        stem: `반지름이 $${r}$ cm인 원의 중심을 지나는 직선에서 중심의 왼쪽 $${left}$ cm에 점 A를 찍었습니다. 중심의 오른쪽에 점 B를 찍되 중심에서 B까지의 거리는 자연수 cm이고 B는 원의 내부 또는 원 위에 있습니다. 선분 AB의 길이가 $${limit}$ cm보다 길게 되는 점 B는 몇 곳입니까?`,
        answer: gap,
        distractors: [gap - 1, gap + 1, gap + 2, r],
        solution: `B는 중심의 오른쪽으로 $1$ cm부터 반지름인 $${r}$ cm까지 찍을 수 있습니다. 선분 AB는 왼쪽 거리 $${left}$ cm와 오른쪽 거리의 합이므로 오른쪽 거리는 $${limit - left}$ cm보다 커야 합니다. 따라서 $${limit - left + 1}$ cm부터 $${r}$ cm까지 $${gap}$곳입니다.`,
      };
    },
    solve(stem) {
      const a = values(stem);
      if (difficulty === "심화중") return (5 * a[1]) / a[0];
      return Array.from({ length: a[0] }, (_, i) => i + 1).filter(
        (x) => a[1] + x > a[2],
      ).length;
    },
  }),
);

const squareBorders = tiers.map((difficulty) =>
  elementaryChoice("초3", "1-2-5", {
    version: "2",
    difficulty,
    title:
      difficulty === "심화중"
        ? "길이가 다른 막대로 정사각형 테두리 완성하기"
        : "정사각형 두 개의 공통 변을 빼고 필요한 막대 구하기",
    basis:
      difficulty === "심화중"
        ? "정사각형의 네 변이 같은 길이여야 하므로 긴 막대를 여러 개 이어 붙이는 변과 짧은 막대로 만드는 나머지 세 변을 구분한다."
        : "두 정사각형에서 공유하는 변을 한 번만 만들고 이어 붙이는 막대와 낱개 막대를 따로 센다.",
    make(rng): NumericTask {
      const short = intBetween(rng, 2, 4);
      const long = short * intBetween(rng, 2, 3);
      const longCount = intBetween(rng, 2, 4);
      const side = long * longCount;
      const pieces = side / short;
      if (difficulty === "심화중") {
        const answer = 3 * pieces;
        return {
          parameters: { short, long, longCount },
          stem: `길이가 $${long}$ cm인 막대 $${longCount}$개를 길게 이은 것이 정사각형의 한 변입니다. 나머지 세 변은 길이가 $${short}$ cm인 막대를 이어서 만듭니다. 짧은 막대는 모두 몇 개가 필요합니까?`,
          answer,
          distractors: [pieces, 2 * pieces, 4 * pieces, answer + longCount],
          solution: `정사각형의 네 변은 길이가 같습니다. 한 변은 $${long}\\times${longCount}=${side}$ cm이므로 짧은 막대 $${pieces}$개와 같습니다. 나머지 세 변의 짧은 막대는 $${pieces}\\times3=${answer}$개입니다.`,
        };
      }
      const answer = 5 * pieces + 2 * longCount;
      return {
        parameters: { short, long, side },
        stem: `한 변이 $${side}$ cm인 정사각형 두 개를 나란히 붙여 공통인 변 하나를 공유하는 테두리를 만듭니다. 맞닿은 변과 맨 왼쪽 변은 $${long}$ cm 막대로 만들고, 나머지는 $${short}$ cm 막대로 만듭니다. 공통인 변까지 포함하여 막대는 모두 몇 개 필요합니까?`,
        answer,
        distractors: [
          4 * pieces + 2 * longCount,
          6 * pieces + 2 * longCount,
          5 * pieces + longCount,
          4 * pieces + longCount,
        ],
        solution: `각 정사각형에는 변이 네 개지만 하나는 겹치므로 만들어야 할 변은 일곱 개입니다. 그중 두 변에는 $${longCount}$개씩 긴 막대를 놓고, 남은 다섯 변에는 $${pieces}$개씩 짧은 막대를 놓습니다. 막대는 $${2 * longCount}+${5 * pieces}=${answer}$개입니다.`,
      };
    },
    solve(stem) {
      const [first, second, third] = values(stem);
      if (difficulty === "심화중")
        return Array.from({ length: 3 }, () => (first * second) / third).reduce(
          (a, b) => a + b,
          0,
        );
      const edges = new Set(["a", "b", "c", "shared", "d", "e", "f"]);
      return [...edges].reduce(
        (n, edge) =>
          n + first / (edge === "a" || edge === "shared" ? second : third),
        0,
      );
    },
  }),
);

const circleDrawing = tiers.map((difficulty) =>
  elementaryChoice("초3", "2-3-3", {
    difficulty,
    title: "컴퍼스 벌림과 닿는 선을 함께 맞추기",
    basis:
      difficulty === "심화중"
        ? "두 점을 모두 지나는 원을 그릴 때 주어진 중심부터 두 점까지의 거리를 비교한다."
        : "원의 중심이 움직여도 되지만 종이와 닿는 조건을 거리의 공통 범위로 바꾸어 판단한다.",
    make(rng): NumericTask {
      const a = intBetween(rng, 4, 12),
        b = intBetween(rng, 2, 6),
        n = intBetween(rng, 7, 12);
      if (difficulty === "심화중") {
        return {
          parameters: { a, b, n },
          stem: `직선에 표시한 두 점 A, B는 $${2 * (a + b)}$ cm 떨어져 있습니다. 그 중점을 컴퍼스의 중심으로 정했습니다. 처음 벌림은 $${a}$ cm입니다. 두 점을 모두 지나는 원을 그린 뒤 같은 중심에서 벌림을 $${n}$ cm 더 늘려 큰 원을 그릴 때, 처음보다 벌림이 모두 몇 cm 늘어났습니까?`,
          answer: b + n,
          distractors: [b, n, a + b + n, b + n + 1],
          solution: `중점에서 A 또는 B까지 거리는 $${a + b}$ cm이므로 두 점을 지나는 원에서 벌림은 $${b}$ cm 늘어납니다. 이어서 $${n}$ cm 더 늘리므로 처음과 마지막의 벌림 차는 $${b + n}$ cm입니다.`,
        };
      }
      const width = 2 * a + 2 * b;
      return {
        parameters: { a, b, width },
        stem: `서로 평행한 종이의 두 모서리는 $${width}$ cm 떨어져 있습니다. 모서리 사이에 원 하나를 그리고 한쪽 모서리에만 닿게 하려 합니다. 중심은 그 모서리에서 자연수 cm만큼 떨어져 있고, 컴퍼스 벌림은 $${a}$ cm 이상입니다. 종이 밖으로 나가지 않는 벌림은 몇 가지입니까?`,
        answer: b,
        distractors: [b - 1, b + 1, b + 2, width - a],
        solution: `한쪽 모서리에 닿으려면 중심에서 그 모서리까지의 거리와 벌림이 같아야 합니다. 반대쪽 모서리에 닿지 않으려면 지름이 모서리 사이 거리 $${width}$ cm보다 짧아야 합니다. 따라서 벌림은 $${a}$ cm부터 $${a + b - 1}$ cm까지로 $${b}$가지입니다.`,
      };
    },
    solve(stem) {
      const [a, b, c] = values(stem);
      if (difficulty === "심화중") return a / 2 - b + c;
      return Array.from({ length: a }, (_, i) => i + 1).filter(
        (r) => b <= r && 2 * r < a,
      ).length;
    },
  }),
);

export const E3_GEOMETRY_MCQ = [
  lineBasic,
  ...lines,
  ...rightAngles,
  ...triangles,
  ...gridShapes,
  ...squareBorders,
  ...circleCenter,
  ...circleProperty,
  ...circleDrawing,
];
