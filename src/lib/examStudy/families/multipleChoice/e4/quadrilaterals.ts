import { intBetween } from "@/lib/elementary/rng";
import { elementaryChoice, type NumericTask } from "../elementary";

const numbers = (stem: string) =>
  [...stem.matchAll(/\$(\d+)(?:\^\{\\circ\})?\$/g)].map((m) => Number(m[1]));
const tiers = ["심화중", "심화상"] as const;

const perpendicular = elementaryChoice("초4", "2-4-1", {
  difficulty: "심화중",
  title: "수선을 이루는 가로선과 세로선의 교점 세기",
  basis:
    "직각을 이루는 두 방향에서 한 선씩 고르는 방법을 세고 끝까지 닿는지 확인한다.",
  make(rng): NumericTask {
    const a = intBetween(rng, 5, 9);
    const b = a + intBetween(rng, 2, 5);
    const d = intBetween(rng, 2, a - 2);
    const e = intBetween(rng, 3, a - 2);
    const answer = a * b - d;
    return {
      parameters: { a, b, d, e },
      stem: `모눈에 가로로 긴 선분 $${a}$개와 세로로 긴 선분 $${b}$개를 그려 모든 가로선이 모든 세로선과 만나게 했습니다. 한쪽에서부터 세로선 $${d}$개의 길이를 줄인 결과, 그 세로선들은 위에서부터 가로선 $1$개에 닿지 않습니다. 이때 가로선과 세로선이 서로 수직으로 만나는 점은 몇 개입니까?`,
      answer,
      distractors: [a * b, a * b - 1, a * b - 2 * d, (a - 1) * (b - d)],
      solution: `처음에는 가로선과 세로선이 만날 때마다 직각이 생기며, 교점은 $${a}\\times${b}=${a * b}$개입니다. 길이를 줄인 세로선 하나마다 만나지 않는 가로선이 $1$개이므로 빠진 교점은 $${d}$개입니다. 따라서 남은 교점은 $${answer}$개입니다.`,
    };
  },
  solve(stem) {
    const [a, b, d, e] = numbers(stem);
    let count = 0;
    for (let i = 0; i < a; i++)
      for (let j = 0; j < b; j++) if (!(i < e && j < d)) count++;
    return count;
  },
});

const crossingLines = elementaryChoice("초4", "2-4-1", {
  version: "2",
  difficulty: "심화상",
  title: "가로선 끝을 줄일 때 새로 사라지는 수직 교점",
  basis:
    "두 방향의 길이 제한으로 같은 교점이 사라지는 경우와 처음부터 없던 교점을 구별한다.",
  make(rng) {
    const rows = intBetween(rng, 6, 9);
    const columns = intBetween(rng, 8, 12);
    const top = intBetween(rng, 2, 4);
    const left = intBetween(rng, 2, 5);
    const cutRows = top + intBetween(rng, 1, 2);
    const cutColumns = left + intBetween(rng, 1, 2);
    const answer = cutRows * cutColumns - top * left;
    return {
      parameters: { rows, columns, top, left, cutRows, cutColumns },
      stem: `가로선 $${rows}$개와 세로선 $${columns}$개를 모두 서로 교차하도록 그렸습니다. 왼쪽부터 세로선 $${left}$개는 위의 가로선 $${top}$개에 닿지 않도록 위쪽을 먼저 짧게 했습니다. 다음에 위부터 가로선 $${cutRows}$개의 왼쪽을 짧게 하여 왼쪽 세로선 $${cutColumns}$개가 있는 자리에는 닿지 않게 했습니다. 두 번째로 짧게 할 때 수직으로 만나는 점은 몇 개 줄었습니까?`,
      answer,
      distractors: [
        cutRows * cutColumns,
        top * left + cutRows * cutColumns,
        answer + 1,
        answer - 1,
      ],
      solution: `두 번째로 짧게 해 없어질 자리는 $${cutRows}\\times${cutColumns}=${cutRows * cutColumns}$곳입니다. 그 안에 처음 짧게 해서 이미 없어진 $${top}\\times${left}=${top * left}$곳이 들어 있습니다. 이곳을 빼면 이번에 줄어든 교점은 $${answer}$개입니다.`,
    };
  },
  solve(stem) {
    const [rows, columns, left, top, cutRows, cutColumns] = numbers(stem);
    let lost = 0;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < columns; c++)
        if (r < cutRows && c < cutColumns && !(r < top && c < left)) lost++;
    return lost;
  },
});

const parallelLower = elementaryChoice("초4", "2-4-2", {
  version: "2",
  difficulty: "심화하",
  figure: "elem-1",
  figureKind: "pointGrid",
  title: "방향이 섞인 선분 중 같은 방향의 선분 찾기",
  basis: "가로선과 비스듬한 선을 구분해 연장해도 만나지 않는 선분을 센다.",
  make(rng) {
    const count = intBetween(rng, 2, 6);
    const r = intBetween(rng, 1, 3);
    const left = intBetween(rng, 1, 2);
    const lines = [
      [
        [left, 0],
        [left + 3, 0],
      ],
      ...Array.from({ length: count }, (_, i) => [
        [left, i + 2],
        [left + 2 + (i % 2), i + 2],
      ]),
      [
        [6, r],
        [9, r + 2],
      ],
      [
        [7, r + 2],
        [9, r + 4],
      ],
    ];
    return {
      parameters: { count, r, left },
      figureSpec: {
        version: "elem-1",
        kind: "pointGrid",
        cols: 10,
        rows: 8,
        lines,
        dots: [
          { c: left, r: 0, label: "A" },
          { c: left + 3, r: 0, label: "B" },
        ],
      },
      stem: "그림의 굵은 선분 중 선분 AB와 서로 평행한 선분은 몇 개입니까? 선분 AB 자체는 세지 않습니다.",
      answer: count,
      distractors: [count - 1, count + 1, count + 2, count + 3],
      solution: `선분 AB는 가로 방향입니다. AB를 뺀 다른 가로 선분은 연장해도 AB와 만나지 않습니다. 비스듬한 두 선분은 연장하면 AB와 만나므로 빼고, 가로 선분만 세면 $${count}$개입니다.`,
    };
  },
  solve(_, __, figure) {
    const lines = figure?.lines;
    const dots = figure?.dots;
    if (
      !Array.isArray(lines) ||
      !Array.isArray(dots) ||
      dots[0]?.label !== "A" ||
      dots[1]?.label !== "B"
    )
      return NaN;
    const direction = [dots[1].c - dots[0].c, dots[1].r - dots[0].r];
    return (
      lines.filter(
        ([[x, y], [u, v]]) => (u - x) * direction[1] === (v - y) * direction[0],
      ).length - 1
    );
  },
});

const parallel = elementaryChoice("초4", "2-4-2", {
  difficulty: "심화상",
  title: "한 방향의 평행선 묶음에서 서로 평행한 두 직선 세기",
  basis: "방향이 같은 서로 다른 두 직선만 서로 평행하다는 성질을 이용한다.",
  make(rng): NumericTask {
    const a = intBetween(rng, 5, 9);
    const b = intBetween(rng, 3, 6);
    const c = intBetween(rng, 4, 7);
    const pairs = (n: number) => (n * (n - 1)) / 2;
    const answer = pairs(a) + pairs(b) + pairs(c);
    return {
      parameters: { a, b, c },
      stem: `서로 다른 가로 직선 $${a}$개와 세로 직선 $${b}$개를 그렸습니다. 가로나 세로와 방향이 다른 기울어진 직선 $${c}$개도 모두 같은 방향으로 그렸습니다. 그린 직선 중 두 직선이 서로 평행한 짝은 모두 몇 개입니까?`,
      answer,
      distractors: [
        answer + a * b,
        answer - pairs(c),
        answer + a * b + b * c,
        pairs(a + b + c),
      ],
      solution: `같은 방향의 서로 다른 직선끼리만 평행합니다. 가로 방향의 짝은 $${pairs(a)}$개, 세로 방향의 짝은 $${pairs(b)}$개입니다. 기울어진 방향에서도 같은 방향끼리 고르므로 $${pairs(c)}$개입니다. 두 직선의 순서를 바꾼 것은 같은 짝으로 세어 모두 $${answer}$개입니다.`,
    };
  },
  solve(stem) {
    const groups = numbers(stem).flatMap((n, i) =>
      Array.from({ length: n }, () => i),
    );
    let count = 0;
    for (let i = 0; i < groups.length; i++)
      for (let j = i + 1; j < groups.length; j++)
        if (groups[i] === groups[j]) count++;
    return count;
  },
});

const distance = elementaryChoice("초4", "2-4-3", {
  difficulty: "심화상",
  title: "사이 간격이 같은 여러 평행선에서 수선의 길이 구하기",
  basis:
    "비스듬한 선분의 길이와 수선의 길이를 구별하고 여러 간격의 합에서 한 간격을 찾는다.",
  make(rng): NumericTask {
    const d = intBetween(rng, 4, 13);
    const n = intBetween(rng, 3, 7);
    const p = intBetween(rng, 2, n - 1);
    return {
      parameters: { d, n, p },
      stem: `평행한 직선 $${n + 1}$개를 일정한 간격으로 그었습니다. 첫째 직선에서 마지막 직선에 내린 수선은 $${n * d}$ cm이며, 두 직선을 비스듬히 잇는 한 선분은 $${n * d + 3}$ cm입니다. 첫째 직선에서 $${p + 1}$째 직선까지의 거리는 몇 cm입니까?`,
      answer: p * d,
      distractors: [n * d, (p + 1) * d + 3, (p - 1) * d, p * d + 3],
      solution: `평행선 사이의 거리는 비스듬히 이은 선분이 아니라 두 직선에 수직인 선분의 길이입니다. 처음과 마지막 사이에는 간격이 $${n}$개이므로 한 간격은 $${n * d}\\div${n}=${d}$ cm입니다. 첫째와 $${p + 1}$째 사이에는 그 간격이 $${p}$개 있으므로 거리는 $${p * d}$ cm입니다.`,
    };
  },
  solve(stem) {
    const [n, length, , p] = numbers(stem);
    return (length * (p - 1)) / (n - 1);
  },
});

const trapezoid = tiers.map((difficulty) =>
  elementaryChoice("초4", "2-4-4", {
    difficulty,
    title: "평행한 변의 조건을 유지해 사다리꼴 만들기",
    basis:
      "두 평행선 위에 두 점씩 골라 연결하면 만나지 않는 한 쌍의 변이 생김을 이용해 경우를 센다.",
    make(rng): NumericTask {
      const a = intBetween(rng, 5, 8);
      const b = intBetween(rng, 3, 5);
      const d = intBetween(rng, 2, 4);
      const high = difficulty === "심화상";
      const ans = ((high ? a - 1 : (a * (a - 1)) / 2) * b * (b - 1)) / 2;
      return {
        parameters: { a, b, d },
        stem: `서로 평행한 두 직선의 위쪽에 점 $${a}$개, 아래쪽에 점 $${b}$개를 찍었습니다. ${high ? `위쪽 점은 $${d}$ cm 간격으로 나란히 찍었고, 위쪽 두 점은 꼭 이웃하도록 고릅니다. ` : ""}각 직선에서 두 점씩 골라 네 점을 사다리꼴이 되게 둘레 순서로 잇습니다. 서로 다른 네 점의 선택은 몇 가지입니까? 한 쌍 이상의 대변이 평행하면 여기서는 사다리꼴로 셉니다.`,
        answer: ans,
        distractors: high
          ? [ans * 2, ans + b * (b - 1), ans + 1, ans - 1]
          : [
              ans * 2,
              ans + 1,
              a * b + ans,
              (a * (a - 1)) / 2 + (b * (b - 1)) / 2,
            ],
        solution: `위쪽 두 점을 이은 변과 아래쪽 두 점을 이은 변은 서로 평행합니다. 위쪽 점의 선택은 ${high ? `이웃한 두 점을 고르므로 $${a - 1}$가지` : `서로 다른 두 점을 순서 없이 고르므로 $${(a * (a - 1)) / 2}$가지`}입니다. 아래쪽 점 선택은 $${(b * (b - 1)) / 2}$가지이므로 전체는 $${ans}$가지입니다.`,
      };
    },
    solve(stem) {
      const [a, b] = numbers(stem);
      let count = 0;
      for (let i = 0; i < a; i++)
        for (let j = i + 1; j < a; j++)
          if (difficulty === "심화중" || j - i === 1)
            for (let k = 0; k < b; k++) for (let l = k + 1; l < b; l++) count++;
      return count;
    },
  }),
);

const parallelogram = tiers.map((difficulty) =>
  elementaryChoice("초4", "2-4-5", {
    difficulty,
    title: "평행사변형의 대변을 보고 둘레 조건 복원",
    basis:
      "마주 보는 변은 길이가 같으므로 둘레를 두 이웃한 변의 합으로 바꾸어 푼다.",
    make(rng): NumericTask {
      const a = intBetween(rng, 5, 13);
      const d = intBetween(rng, 3, 7);
      const b = a + d;
      const cut = intBetween(rng, 2, 5);
      const high = difficulty === "심화상";
      const ans = high ? a + cut : a;
      return {
        parameters: { a, b, cut },
        stem: `평행사변형 $\\mathrm{ABCD}$의 둘레는 $${2 * (a + b)}$ cm입니다. 긴 변은 짧은 변보다 $${d}$ cm 깁니다. ${high ? `두 짧은 변을 각각 $${cut}$ cm 늘려 또 다른 평행사변형을 만들었습니다. 처음에 짧았던 변의 새 길이는 몇 cm입니까?` : "짧은 변의 길이는 몇 cm입니까?"}`,
        answer: ans,
        distractors: high
          ? [a, a + 2 * cut, a + 2 * cut + d, a + 2 * d + 2 * cut]
          : [b, a + b, a + b + d, a - 1],
        solution: `마주 보는 두 변씩 길이가 같으므로 이웃한 두 변의 길이 합은 둘레의 절반인 $${a + b}$ cm입니다. 그 합에서 긴 변의 초과분 $${d}$ cm를 뺀 뒤 반으로 나누면 짧은 변은 $${a}$ cm입니다.${high ? ` 이 변에 $${cut}$ cm를 더하므로 구하는 길이는 $${ans}$ cm입니다.` : ""}`,
      };
    },
    solve(stem) {
      const [total, gap, extra = 0] = numbers(stem);
      for (let x = 1; x < total; x++)
        if (2 * x + 2 * (x + gap) === total) return x + extra;
      return NaN;
    },
  }),
);

const rhombus = tiers.map((difficulty) =>
  elementaryChoice("초4", "2-4-6", {
    difficulty,
    title: "마름모에 공통인 변을 제외한 둘레 재구성",
    basis:
      "마름모의 네 변 길이가 같음을 이용하고 변을 맞댄 곳은 바깥 둘레에서 두 번 빠짐을 적용한다.",
    make(rng): NumericTask {
      const a = intBetween(rng, 4, 14);
      const k = intBetween(rng, 3, 8);
      const high = difficulty === "심화상";
      const answer = high ? a : (2 * k + 2) * a;
      return {
        parameters: { a, k },
        stem: `한 변의 길이가 모두 같은 마름모 $${k}$개를 한 줄로 이어 붙입니다. 이웃한 두 마름모끼리만 변 하나 전체를 맞대며 도형의 안쪽은 겹치지 않습니다. ${high ? `이어 붙인 도형의 둘레가 $${a * (2 * k + 2)}$ cm일 때 마름모 하나의 한 변 길이는 몇 cm입니까?` : `마름모 하나의 둘레가 $${4 * a}$ cm라면 이어 붙인 도형의 둘레는 몇 cm입니까?`}`,
        answer,
        distractors: high
          ? [a - 1, a + 1, 2 * a, (k + 1) * a]
          : [4 * a * k, (3 * k + 1) * a, 2 * k * a, 2 * a * (k - 1)],
        solution: `따로 놓인 마름모에는 모두 $${4 * k}$개의 변이 있습니다. 하나를 이어 붙일 때마다 맞댄 두 변은 바깥 둘레에서 빠집니다. 이어 붙인 곳이 $${k - 1}$곳이므로 바깥에는 $${2 * k + 2}$개 길이만큼 남습니다. ${high ? `전체 둘레 $${a * (2 * k + 2)}$ cm를 그 수로 나누면 한 변은 $${a}$ cm입니다.` : `마름모의 네 변이 같으므로 한 변은 $${a}$ cm입니다. 바깥의 변 수를 곱하면 둘레는 $${answer}$ cm입니다.`}`,
      };
    },
    solve(stem) {
      const [n, length] = numbers(stem);
      let edges = 4;
      for (let i = 1; i < n; i++) edges += 3 - 1;
      return difficulty === "심화상" ? length / edges : (length / 4) * edges;
    },
  }),
);

const basicShapes = ["square", "rect", "trap", "para", "tallDiamond"] as const;
const shapeRules = [
  ["square", "네 각이 모두 직각이고 네 변의 길이가 모두 같습니다", "정사각형"],
  [
    "rect",
    "네 각이 모두 직각이고 네 변의 길이가 모두 같지는 않습니다",
    "정사각형 이외의 직사각형",
  ],
  ["trap", "서로 평행한 대변이 정확히 한 쌍 있습니다", "사다리꼴"],
  [
    "para",
    "서로 평행한 대변이 두 쌍이고, 직각이 없으며 모든 변의 길이가 같지는 않습니다",
    "직사각형과 마름모 이외의 평행사변형",
  ],
  [
    "tallDiamond",
    "네 변의 길이가 모두 같고 직각은 없습니다",
    "정사각형 이외의 마름모",
  ],
] as const;

const basicType = elementaryChoice("초4", "2-4-7", {
  version: "2",
  difficulty: "기본",
  figure: "elem-1",
  figureKind: "namedShapes",
  title: "두 가지 성질에 맞는 사각형 고르기",
  basis: "사각형의 변과 각을 보고 주어진 분류 기준을 그대로 적용한다.",
  make(rng) {
    const kinds = [...basicShapes];
    for (let i = kinds.length - 1; i > 0; i--) {
      const j = intBetween(rng, 0, i);
      [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
    }
    const [target, condition, name] =
      shapeRules[intBetween(rng, 0, shapeRules.length - 1)];
    const items = kinds.map((shape, index) => ({
      shape,
      label: String(index + 1),
    }));
    const answer = kinds.indexOf(target) + 1;
    return {
      parameters: { kinds, target },
      figureSpec: { version: "elem-1", kind: "namedShapes", items },
      stem:
        `그림의 사각형 중 다음 성질을 만족하는 사각형의 번호를 고르시오. ` +
        `「${condition}.」`,
      answer,
      distractors: [1, 2, 3, 4, 5].filter((n) => n !== answer) as [
        number,
        number,
        number,
        number,
      ],
      solution: `그림의 $${answer}$번은 ${name}(으)로, ${condition}. 따라서 $${answer}$번을 고릅니다.`,
    };
  },
  solve(stem, _, figure) {
    const items = figure?.items;
    if (
      !Array.isArray(items) ||
      items.length !== 5 ||
      new Set(items.map((item) => item?.shape)).size !== 5 ||
      items.some(
        (item, i) =>
          item?.label !== String(i + 1) || !basicShapes.includes(item.shape),
      )
    )
      return NaN;
    const target = stem.includes("정확히 한 쌍")
      ? "trap"
      : stem.includes("두 쌍이고")
        ? "para"
        : stem.includes("직각은 없습니다")
          ? "tallDiamond"
          : stem.includes("같지는")
            ? "rect"
            : "square";
    return Number(items.find((item) => item.shape === target)?.label);
  },
});

const types = (["심화상"] as const).map((difficulty) =>
  elementaryChoice("초4", "2-4-7", {
    difficulty,
    title: "직사각형과 마름모의 공통 분류에서 정사각형 수 확인",
    basis:
      "네 각이 직각이고 네 변의 길이가 같은 사각형을 두 분류에서 공통으로 센다.",
    make(rng): NumericTask {
      const a = intBetween(rng, 7, 13);
      const b = intBetween(rng, 4, 6);
      const c = intBetween(rng, 3, 6);
      const high = difficulty === "심화상";
      const only = intBetween(rng, 7, 9);
      const answer = high ? c : a + c;
      return {
        parameters: { a, b, c, only },
        stem: high
          ? `사각형 카드 $${a + b + c + only}$개 중 직사각형은 $${a + c}$개, 마름모는 $${b + c}$개입니다. 직사각형도 마름모도 아닌 카드는 $${only}$개입니다. 정사각형은 몇 개입니까? 정사각형도 직사각형이자 마름모로 셉니다.`
          : `정사각형 카드 $${c}$개와 직사각형이지만 정사각형은 아닌 카드 $${a}$개를 섞었습니다. 이 중 네 각이 모두 직각인 카드는 몇 개입니까?`,
        answer,
        distractors: high
          ? [a + c, b + c, a + b + c, c + 1]
          : [a, c, a + c - 1, a + c + 1],
        solution: high
          ? `둘 중 하나의 이름을 가진 카드는 $${a + b + c}$개입니다. 직사각형과 마름모 개수를 합한 $${a + b + 2 * c}$개에서 더 큰 $${c}$개는 두 이름으로 센 카드입니다. 두 이름에 모두 해당하면 네 각과 네 변이 모두 조건을 만족해 정사각형입니다.`
          : `정사각형도 네 각이 모두 직각입니다. 다른 직사각형도 네 각이 모두 직각이므로 두 묶음을 모두 세어 $${c}+${a}=${a + c}$개입니다.`,
      };
    },
    solve(stem) {
      const [a, b, c, d] = numbers(stem);
      for (let overlap = 0; overlap <= Math.min(b, c); overlap++)
        if (b - overlap + c - overlap + overlap + d === a) return overlap;
      return NaN;
    },
  }),
);

export const E4_QUAD_MCQ = [
  perpendicular,
  crossingLines,
  parallelLower,
  parallel,
  distance,
  ...trapezoid,
  ...parallelogram,
  ...rhombus,
  basicType,
  ...types,
];
