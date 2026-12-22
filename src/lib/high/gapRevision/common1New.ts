/**
 * 공통수학1 경우의 수 — 잠근 근본 결함 행을 대신하는 **새 유형** 둘 (2026-12-23).
 *
 * 대신하는 것: 교과서 문항과 같은 색칠 · 주사위 홀짝 문항(H1-024 v1 · v8, H1-027 v1 · v4 · v5).
 * 조건도 풀이의 뼈대도 다르다 — 앞의 것은 «쓰는 색의 수»와 «홀짝의 짝»으로 나누었고,
 * 여기서는 가운데 자리로 나누거나(H1-901) 점마다 바로 앞의 점까지의 수를 더한다(H1-902).
 * 순열과 조합을 배우기 전의 차시라 합의 법칙과 곱의 법칙만 쓴다.
 *
 * 🔴 아직 등록부에 없다. 문제은행에 나가려면 고등 공통 담당이 등록해야 한다.
 */
import { createRng } from "../../elementary/rng";
import type { Rng } from "../../elementary/types";
import type { GapBody } from "../gap/shared";
import { finishHighProblem, keySalt } from "../generate";
import { nCr } from "../h1Perm";
import { eul, eun } from "../josa";
import { attempt, pickOne, randInt } from "../pick";
import {
  fourMistakes,
  HIGH_GAP_REVISION_BOOK,
  type RevisedProblem,
  UnusableVariant,
} from "./common1";

export type Made = Omit<GapBody, "distractors"> & {
  branch: string;
  mistakes: readonly (readonly [number, string])[];
};
export type Replacement = readonly [
  title: string,
  make: (rng: Rng, variant: number) => Made,
];
const SECTION = "경우의 수";
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
const list = (xs: readonly number[]) => xs.map((x) => `$${x}$`).join(", ");

// ── H1-901 이웃한 두 자리에 조건이 있는 세 자리 자연수 ──
type Rule = {
  branch: string;
  text: (k: number) => string;
  ok: (a: number, b: number, k: number) => boolean;
  /** 경계의 값을 빼고 센 실수 */
  strict: (a: number, b: number, k: number) => boolean;
  limits: (n: number) => readonly number[];
};
const RULES: readonly Rule[] = [
  {
    branch: "차가 일정한 수 이상",
    text: (k) => `차가 모두 $${k}$ 이상`,
    ok: (a, b, k) => Math.abs(a - b) >= k,
    strict: (a, b, k) => Math.abs(a - b) > k,
    limits: () => [2],
  },
  {
    branch: "합이 일정한 수 이하",
    text: (k) => `합이 모두 $${k}$ 이하`,
    ok: (a, b, k) => a + b <= k,
    strict: (a, b, k) => a + b < k,
    limits: (n) => [n + 1, n + 2],
  },
  {
    branch: "차가 일정한 수 이하",
    text: (k) => `차가 모두 $${k}$ 이하`,
    ok: (a, b, k) => Math.abs(a - b) <= k,
    strict: (a, b, k) => Math.abs(a - b) < k,
    limits: () => [1, 2],
  },
  {
    branch: "곱이 일정한 수 이하",
    text: (k) => `곱이 모두 $${k}$ 이하`,
    ok: (a, b, k) => a * b <= k,
    strict: (a, b, k) => a * b < k,
    limits: (n) => [2 * n, 2 * n + 2],
  },
];
function neighbourDigits(rng: Rng, variant: number): Made {
  const rule = RULES[variant % RULES.length]!;
  const n = randInt(rng, 5, 6);
  const k = pickOne(rng, rule.limits(n));
  const digits = Array.from({ length: n }, (_, i) => i + 1);
  const near = digits.map((m) => digits.filter((d) => rule.ok(d, m, k)));
  const c = near.map((x) => x.length);
  const answer = sum(c.map((v) => v * v));
  const tight = digits.map(
    (m) => digits.filter((d) => rule.strict(d, m, k)).length,
  );
  return {
    branch: rule.branch,
    content: `숫자 ${list(digits)} 중에서 중복을 허락하여 세 개를 택해 만든 세 자리의 자연수 중에서 이웃한 두 자리의 숫자의 ${rule.text(k)}인 것의 개수를 구하시오.`,
    answer: `$${answer}$`,
    solution: [
      "십의 자리의 숫자는 백의 자리의 숫자와도, 일의 자리의 숫자와도 이웃하므로 십의 자리의 숫자를 기준으로 경우를 나눈다. 십의 자리의 숫자를 정하면 백의 자리와 일의 자리의 숫자는 서로 관계없이 정할 수 있으므로 곱의 법칙을 쓴다.",
      ...digits.map(
        (m, i) =>
          `십의 자리의 숫자가 $${m}$이면 이웃할 수 있는 숫자는 ${list(near[i]!)}${c[i] === 1 ? "뿐이므로" : `의 $${c[i]}$개이므로`} $${c[i]}\\times ${c[i]}=${c[i]! ** 2}$`,
      ),
      `이 경우들은 동시에 일어나지 않으므로 합의 법칙에 의하여 구하는 자연수의 개수는 $${c.map((v) => v * v).join("+")}=${answer}$`,
    ].join("\n"),
    difficulty: "응용",
    facts: { n, k, rule: variant % RULES.length },
    mistakes: [
      [
        sum(c.map((v) => v * (v - 1))),
        "백의 자리와 일의 자리의 숫자도 서로 달라야 한다고 보았다",
      ],
      [sum(c.map((v) => 2 * v)), "곱의 법칙을 쓸 자리에서 더했다"],
      [sum(tight.map((v) => v * v)), "경계가 되는 값을 빼고 세었다"],
      [sum(c), "이웃한 두 자리 중 한 쪽의 조건만 세었다"],
      [n * c[0]! ** 2, "십의 자리의 숫자가 달라도 경우의 수가 같다고 보았다"],
    ],
  };
}

// ── H1-902 세 가지 이동으로 점에 이르는 방법의 수 ──
type Step = readonly [dx: number, dy: number];
const DIAGONAL: readonly Step[] = [
  [1, 0],
  [0, 1],
  [1, 1],
];
const JUMP: readonly Step[] = [
  [1, 0],
  [2, 0],
  [0, 1],
];
const pt = (x: number, y: number) => `$(${x},~${y})$`;
type Ways = {
  at: (x: number, y: number) => number;
  parts: (x: number, y: number) => number[];
};
/** 원점에서 각 점까지의 방법의 수 — 막힌 점은 0. */
function ways(steps: readonly Step[], w: number, h: number, shut?: Step): Ways {
  const t = Array.from({ length: h + 1 }, () => Array<number>(w + 1).fill(0));
  const parts = (x: number, y: number) =>
    steps
      .filter(([dx, dy]) => x >= dx && y >= dy)
      .map(([dx, dy]) => t[y - dy]![x - dx]!)
      .filter((v) => v > 0);
  for (let y = 0; y <= h; y += 1)
    for (let x = 0; x <= w; x += 1)
      t[y]![x] =
        x + y === 0
          ? 1
          : shut && shut[0] === x && shut[1] === y
            ? 0
            : sum(parts(x, y));
  return { at: (x, y) => t[y]![x]!, parts };
}
/** y좌표마다 한 줄 — 더한 세 수를 모두 보인다. */
function rowLines(f: Ways, w: number, h: number, shut?: Step): string[] {
  return Array.from({ length: h }, (_, i) => i + 1).map((y) => {
    const cells = Array.from({ length: w }, (_, i) => i + 1).map((x) =>
      shut && shut[0] === x && shut[1] === y
        ? "없음(지나지 않는 점)"
        : `$${f.parts(x, y).join("+")}=${f.at(x, y)}$`,
    );
    return `$y$좌표가 $${y}$인 점까지는 $x$좌표가 $1$인 점부터 차례로 ${cells.join(", ")}`;
  });
}
const DIAGONAL_TEXT =
  "(가) 오른쪽으로 $1$만큼 이동한다.\n(나) 위쪽으로 $1$만큼 이동한다.\n(다) 오른쪽으로 $1$만큼, 위쪽으로 $1$만큼 한꺼번에 이동한다.";
const JUMP_TEXT =
  "(가) 오른쪽으로 $1$만큼 이동한다.\n(나) 오른쪽으로 $2$만큼 이동한다.\n(다) 위쪽으로 $1$만큼 이동한다.";
const ADD_RULE = (names: string) =>
  `한 점에 이르기 바로 전에 있을 수 있는 점은 ${names}이고, 이 경우들은 동시에 일어나지 않는다. 따라서 합의 법칙에 의하여 한 점까지 이동하는 방법의 수는 바로 전의 점까지 이동하는 방법의 수를 모두 더한 것이다.`;
const EDGE =
  "$x$좌표가 $0$인 점과 $y$좌표가 $0$인 점까지는 한 방향으로만 이동하므로 방법의 수가 모두 $1$이다.";

function gridMoves(rng: Rng, variant: number): Made {
  const branch = variant % 4;
  const w = randInt(rng, 3, 4);
  const h = randInt(rng, 2, 3);
  const steps = branch === 3 ? JUMP : DIAGONAL;
  const [a, b] = [randInt(rng, 1, w - 1), randInt(rng, 1, h - 1)];
  const open = ways(steps, w, h);
  const all = open.at(w, h);
  const plain = (x: number, y: number) => nCr(x + y, x);
  const stem = (tail: string) =>
    `좌표평면 위의 점 $P$는 한 번 움직일 때마다 다음 세 가지 중 하나를 택하여 이동한다.\n${branch === 3 ? JUMP_TEXT : DIAGONAL_TEXT}\n점 $P$가 원점에서 출발하여 ${tail}`;
  const facts = { w, h, a, b, branch };
  const difficulty = "심화하" as const;
  if (branch === 0 || branch === 3) {
    const last = (skip: number) =>
      sum(
        steps
          .filter((_, i) => i !== skip)
          .map(([dx, dy]) =>
            w >= dx && h >= dy ? open.at(w - dx, h - dy) : 0,
          ),
      );
    const row0 = Array.from({ length: w }, (_, i) => i + 1).map(
      (x) =>
        `$${x === 1 ? "1" : `${open.parts(x, 0).join("+")}=${open.at(x, 0)}`}$`,
    );
    return {
      branch: branch === 0 ? "대각선 이동" : "두 칸 이동",
      content: stem(`점 ${pt(w, h)}까지 이동하는 방법의 수를 구하시오.`),
      answer: `$${all}$`,
      solution: [
        ADD_RULE(
          branch === 0
            ? "왼쪽의 점, 아래쪽의 점, 왼쪽 아래의 점"
            : "왼쪽으로 $1$만큼 떨어진 점, 왼쪽으로 $2$만큼 떨어진 점, 아래쪽의 점",
        ),
        branch === 0
          ? EDGE
          : `$x$좌표가 $0$인 점까지는 위쪽으로만 이동하므로 방법의 수가 모두 $1$이고, $y$좌표가 $0$인 점까지는 $x$좌표가 $1$인 점부터 차례로 ${row0.join(", ")}`,
        ...rowLines(open, w, h),
        `따라서 점 ${pt(w, h)}까지 이동하는 방법의 수는 $${all}$이다.`,
      ].join("\n"),
      difficulty,
      facts,
      mistakes: [
        [
          plain(w, h),
          branch === 0
            ? "(다)의 이동을 쓰는 경우를 빠뜨렸다"
            : "(나)의 이동을 쓰는 경우를 빠뜨렸다",
        ],
        [
          last(branch === 0 ? 2 : 1),
          `마지막에 ${branch === 0 ? "(다)" : "(나)"}로 이동하는 경우를 빠뜨렸다`,
        ],
        [last(0), "마지막에 (가)로 이동하는 경우를 빠뜨렸다"],
        [
          last(branch === 0 ? 1 : 2),
          `마지막에 ${branch === 0 ? "(나)" : "(다)"}로 이동하는 경우를 빠뜨렸다`,
        ],
      ],
    };
  }
  const rest = ways(steps, w, h);
  const through = open.at(a, b) * rest.at(w - a, h - b);
  if (branch === 1) {
    const shut: Step = [a, b];
    const f = ways(steps, w, h, shut);
    const answer = f.at(w, h);
    return {
      branch: "지나지 않는 점",
      content: stem(
        `점 ${pt(a, b)}${eul(`(${a},~${b})`)} 지나지 않고 점 ${pt(w, h)}까지 이동하는 방법의 수를 구하시오.`,
      ),
      answer: `$${answer}$`,
      solution: [
        ADD_RULE("왼쪽의 점, 아래쪽의 점, 왼쪽 아래의 점"),
        `${EDGE} 점 ${pt(a, b)}${eun(`(${a},~${b})`)} 지나지 않으므로 이 점에서 오는 경우는 더하지 않는다.`,
        ...rowLines(f, w, h, shut),
        `따라서 구하는 방법의 수는 $${answer}$이다.`,
      ].join("\n"),
      difficulty,
      facts,
      mistakes: [
        [all, "지나지 않아야 하는 점의 조건을 쓰지 않았다"],
        [through, "그 점을 지나는 방법의 수를 답했다"],
        [
          all - open.at(a, b),
          "그 점까지의 방법의 수만 빼고 그 뒤의 이동을 곱하지 않았다",
        ],
        [
          plain(w, h) - plain(a, b) * plain(w - a, h - b),
          "(다)의 이동을 쓰는 경우를 빠뜨렸다",
        ],
        [
          all - open.at(a, b) - rest.at(w - a, h - b),
          "그 점의 앞과 뒤의 방법의 수를 곱하지 않고 따로 뺐다",
        ],
      ],
    };
  }
  const [r, u] = [w - a, h - b];
  const [tw, th] = [Math.max(a, r), Math.max(b, u)];
  const table = ways(steps, tw, th);
  return {
    branch: "반드시 지나는 점",
    content: stem(
      `점 ${pt(a, b)}${eul(`(${a},~${b})`)} 지나 점 ${pt(w, h)}까지 이동하는 방법의 수를 구하시오.`,
    ),
    answer: `$${through}$`,
    solution: [
      ADD_RULE("왼쪽의 점, 아래쪽의 점, 왼쪽 아래의 점"),
      EDGE,
      ...rowLines(table, tw, th),
      `점 ${pt(a, b)}까지 이동하는 방법의 수는 $${open.at(a, b)}$이다. 점 ${pt(a, b)}에서 점 ${pt(w, h)}까지는 오른쪽으로 $${r}$만큼, 위쪽으로 $${u}$만큼 이동해야 하므로 그 방법의 수는 원점에서 점 ${pt(r, u)}까지 이동하는 방법의 수와 같은 $${rest.at(r, u)}$이다.`,
      `두 이동은 잇달아 일어나므로 곱의 법칙에 의하여 구하는 방법의 수는 $${open.at(a, b)}\\times ${rest.at(r, u)}=${through}$`,
    ].join("\n"),
    difficulty,
    facts,
    mistakes: [
      [open.at(a, b) + rest.at(r, u), "잇달아 일어나는 두 이동의 수를 더했다"],
      [all, "반드시 지나는 점의 조건을 쓰지 않았다"],
      [plain(a, b) * plain(r, u), "(다)의 이동을 쓰는 경우를 빠뜨렸다"],
      [all - through, "그 점을 지나지 않는 방법의 수를 답했다"],
      [open.at(a, b) ** 2, "뒤의 이동도 앞의 이동과 방법의 수가 같다고 보았다"],
    ],
  };
}

/** 유형 번호 → [유형 이름, 만드는 함수]. 변형 번호가 갈래를 정한다 — 넷이 한 바퀴다. */
export const REPLACEMENT: Record<string, Replacement> = {
  "H1-901": ["이웃한 두 자리에 조건이 있는 자연수의 개수", neighbourDigits],
  "H1-902": ["세 가지 이동으로 점에 이르는 방법의 수", gridMoves],
};

export function generateHighGapReplacement(
  id: string,
  seed: number,
  variant = 0,
): RevisedProblem {
  const entry = REPLACEMENT[id];
  if (!entry) throw new Error(`대체 유형이 아닙니다: ${id}`);
  return buildReplacement(id, SECTION, entry, seed, variant);
}

export function buildReplacement(
  id: string,
  section: string,
  [title, make]: Replacement,
  seed: number,
  variant: number,
): RevisedProblem {
  const key = `${HIGH_GAP_REVISION_BOOK}|${section}|${id}`;
  const rng = createRng(seed + keySalt(key) + variant * 0x9e37);
  const { made, four } = attempt(() => {
    const m = make(rng, variant);
    try {
      return { made: m, four: fourMistakes(m.answer, m.mistakes, id) };
    } catch (e) {
      if (e instanceof UnusableVariant) return null;
      throw e;
    }
  });
  const p = finishHighProblem(
    {
      grade: "공통수학1",
      unitSection: section,
      rpmBook: HIGH_GAP_REVISION_BOOK,
      rpmMinor: section,
      rpmType: id,
      rpmTitle: title,
      content: made.content,
      answer: made.answer,
      solution: made.solution,
      difficulty: made.difficulty,
      facts: made.facts,
      distractors: four.map((m) => m.value),
    },
    `고등 보강 대체 ${id}`,
  );
  return {
    ...p,
    distractors: p.distractors!,
    mistakes: four,
    firstKey: key,
    branch: made.branch,
  };
}
