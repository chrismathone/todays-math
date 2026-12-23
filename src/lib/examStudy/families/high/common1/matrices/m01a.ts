/**
 * HC10401 행렬 — 기본 · 응용.
 *
 * 행렬의 뜻, 성분, 성분을 식으로 정하기, 두 행렬이 서로 같을 조건, 표와 길을 행렬로 나타내기만 쓴다.
 * 행렬의 연산(덧셈, 실수배, 곱셈)은 쓰지 않는다.
 */
import {
  coef,
  E,
  eq,
  int,
  minus,
  need,
  put,
  type Q,
  range,
  rat,
  res,
  solve,
  total,
  type Sum,
} from "../../check";
import { plot } from "../../plot";
import { spec, type HighSpec } from "../../spec";
import { ratio } from "../equations/kit";
import { equalities, readM, readRoads, readTable, showM, ints } from "./check";
import {
  at,
  boxed,
  comboT,
  frT,
  linT,
  mat,
  plugT,
  row,
  sgn,
  solve2,
  sumT,
  table,
  wrap,
  wrongMats,
  wrongs,
  type M,
} from "./kit";
import {
  ABS,
  DISCRIMINANT,
  FACTOR,
  LINEAR,
  SUBSTITUTE,
  SYSTEM,
  VALUE,
} from "./names";

type Term = readonly [c: number, i: number, j: number];
/** 문자 i, j에 수를 넣은 식. `2j` → `2\times 3`, `ij` → `1\times 3` */
export function putIJ(text: string, i: number, j: number) {
  let out = "";
  for (const ch of text) {
    if (ch !== "i" && ch !== "j") {
      out += ch;
      continue;
    }
    if (/\d$/.test(out)) out += "\\times ";
    out += ch === "i" ? i : j;
  }
  return out;
}
/** 검산 쪽: 성분의 식에 수를 넣어 읽는다. */
const entry = (text: string, i: number, j: number): Sum =>
  E(text.replace(/i/g, `(${i})`).replace(/j/g, `(${j})`));
const grid = (m: number, n: number, f: (i: number, j: number) => number) =>
  Array.from({ length: m }, (_, i) =>
    Array.from({ length: n }, (_, j) => f(i + 1, j + 1) + 0),
  );
/** 왼쪽 줄의 점과 오른쪽 줄의 점의 자리. 왼쪽 점이 둘이면 가운데에 놓는다. */
const leftAt = (count: number, i: number): readonly [number, number] =>
  count === 2 ? [0, 3 - 2 * i] : [0, 4 - 2 * i];
const rightAt = (count: number, j: number): readonly [number, number] =>
  count === 2 ? [4, 3 - 2 * j] : [4, 4 - 2 * j];
/**
 * 왼쪽 줄의 점과 오른쪽 줄의 점을 잇는 길의 그림. m[i][j]가 1이면 왼쪽 i번째 점과 오른쪽 j번째 점을 잇는다.
 */
export function roadFigure(
  m: M,
  left: readonly string[],
  right: readonly string[],
) {
  const L = left.map((_, i) => leftAt(left.length, i));
  const R = right.map((_, j) => rightAt(right.length, j));
  return plot({
    axes: false,
    dots: [
      ...left.map((name, i) => ({ at: L[i], name })),
      ...right.map((name, j) => ({ at: R[j], name })),
    ],
    lines: left.flatMap((_, i) =>
      right.flatMap((_s, j) => (m[i][j] ? [[L[i], R[j]] as const] : [])),
    ),
  });
}
const rm = (s: string) => `\\mathrm{${s}}`;
/**
 * 길 그림 문항에서 묻는 정류장. keep은 마을 P, Q와의 길(0 또는 1)로 그 정류장인지를 가르고,
 * slip은 실제로 흔히 잘못 세는 정류장이다.
 */
type RoadAsk = "both" | "one" | "none" | "first" | "any";
const ROAD_ASK: Record<
  RoadAsk,
  {
    text: string;
    branch: string;
    cols: string;
    other: string;
    keep: (p: number, q: number) => boolean;
    slip: (p: number, q: number) => boolean;
    slipText: string;
  }
> = {
  both: {
    text: "두 마을과 모두 길로 이어진",
    branch: "두 마을과 모두 이어진 정류장",
    cols: "같은 열의 두 성분이 모두 $1$인 열",
    other: "같은 열의 두 성분의 곱이 $1$인 열을 세어도 된다.",
    keep: (p, q) => p === 1 && q === 1,
    slip: (p, q) => p + q > 0,
    slipText: "두 마을 가운데 적어도 한 마을과 이어진 정류장을 세어",
  },
  one: {
    text: "두 마을 가운데 한 마을하고만 길로 이어진",
    branch: "한 마을하고만 이어진 정류장",
    cols: "같은 열의 두 성분 가운데 하나만 $1$인 열",
    other: "같은 열의 두 성분의 합이 $1$인 열을 세어도 된다.",
    keep: (p, q) => p + q === 1,
    slip: (p, q) => p + q > 0,
    slipText: "두 마을 가운데 적어도 한 마을과 이어진 정류장을 세어",
  },
  none: {
    text: "어느 마을과도 길로 이어지지 않은",
    branch: "어느 마을과도 이어지지 않은 정류장",
    cols: "같은 열의 두 성분이 모두 $0$인 열",
    other: "같은 열의 두 성분의 합이 $0$인 열을 세어도 된다.",
    keep: (p, q) => p + q === 0,
    slip: (p, q) => p * q === 0,
    slipText: "같은 열의 두 성분 가운데 하나라도 $0$인 열을 세어",
  },
  first: {
    text: "마을 P와는 길로 이어지고 마을 Q와는 길로 이어지지 않은",
    branch: "한쪽 마을과만 이어진 정류장",
    cols: "제$1$행의 성분은 $1$이고 제$2$행의 성분은 $0$인 열",
    other:
      "같은 열에서 제$1$행의 성분에서 제$2$행의 성분을 뺀 값이 $1$인 열을 세어도 된다.",
    keep: (p, q) => p === 1 && q === 0,
    slip: (p) => p === 1,
    slipText: "마을 Q와의 길을 따지지 않고 마을 P와 이어진 정류장을 모두 세어",
  },
  any: {
    text: "두 마을 가운데 적어도 한 마을과 길로 이어진",
    branch: "적어도 한 마을과 이어진 정류장",
    cols: "같은 열의 두 성분 가운데 적어도 하나가 $1$인 열",
    other:
      "정류장의 개수 $3$에서 두 성분이 모두 $0$인 열의 개수를 빼어도 된다.",
    keep: (p, q) => p + q > 0,
    slip: (p, q) => p === 1 && q === 1,
    slipText: "두 마을과 모두 이어진 정류장만 세어",
  },
};

export const m01a: readonly HighSpec[] = [
  /* ── 기본 ── */
  spec({
    key: "entries-by-position",
    format: "객관식",
    difficulty: "기본",
    title: "자리로 읽는 행렬의 성분",
    ability: "calculation",
    plan: "제i행과 제j열이 만나는 자리의 수를 a_ij로 읽어 주어진 식에 넣는다.",
    why: "성분의 자리를 바르게 읽어 수를 넣고 한 번 계산하면 된다.",
    concepts: [1],
    pre: [VALUE, "m1-03-01-c7"],
    idle: {
      slots: [0],
      why: "식에 쓰이지 않는 성분은 바꾸어도 답이 그대로이다.",
    },
    prompt: `행렬 $A=@$의 $(i, j)$ 성분을 $a_{ij}$라 할 때, $@$의 값은?`,
    args: [
      [
        [
          [-6, 5, 7],
          [1, -2, -4],
        ],
        [
          [3, 2, 2],
          [-1, 2, 1],
          [1, 2, 3],
        ],
        0,
      ],
      [
        [
          [-2, 2, 4],
          [4, 1, 6],
        ],
        [
          [1, 1, 3],
          [-1, 2, 3],
          [-2, 1, 2],
        ],
        1,
      ],
      [
        [
          [-5, 2, 6],
          [6, -6, -6],
        ],
        [
          [2, 1, 2],
          [3, 1, 3],
          [1, 1, 1],
        ],
        2,
      ],
      [
        [
          [5, 6, -2],
          [5, 4, 7],
        ],
        [
          [-2, 2, 2],
          [3, 2, 3],
          [-2, 2, 1],
        ],
        3,
      ],
      [
        [
          [-4, -4, 7],
          [2, 7, -3],
        ],
        [
          [1, 2, 3],
          [-2, 1, 1],
          [1, 2, 2],
        ],
        4,
      ],
    ] as [A: number[][], terms: Term[], under: number][],
    make(A: number[][], terms: Term[], under: number) {
      const read = (i: number, j: number) => A[i - 1][j - 1];
      const value = (f: (i: number, j: number) => number, ts = terms) =>
        ts.reduce((s, [c, i, j]) => s + c * f(i, j), 0);
      const v = value(read);
      const expr = comboT(terms.map(([c, i, j]) => [c, at("a", i, j)]));
      // 행과 열의 번호를 바꾸어 읽을 수 있는 성분은 바꾼 자리가 행렬 안에 있는 것뿐이다.
      const swappable = terms.filter(
        ([, i, j]) => i !== j && j <= A.length && i <= A[0].length,
      );
      const swapT = swappable
        .map(
          ([, i, j]) =>
            `$${at("a", i, j)}$를 제$${j}$행 제$${i}$열의 성분 $${read(j, i)}$`,
        )
        .join(", ");
      return {
        branch: terms.some(([c, i, j]) => c < 0 && read(i, j) < 0)
          ? "음수인 성분을 뺌"
          : "음수인 성분을 빼지 않음",
        slots: [mat(A), expr],
        answer: `$${v}$`,
        steps: [
          `행렬 $A$의 $(i, j)$ 성분은 제$i$행과 제$j$열이 만나는 자리에 있는 수이다.`,
          `${terms.map(([, i, j]) => `$${at("a", i, j)}=${read(i, j)}$`).join(", ")}이다.`,
          `따라서 $${expr}=${plugT(terms.map(([c, i, j]) => [c, read(i, j)]))}$이다.`,
        ],
        wrong: wrongs(
          v,
          [
            [
              value((i, j) =>
                swappable.some(([, a, b]) => a === i && b === j)
                  ? read(j, i)
                  : read(i, j),
              ),
              `행과 열의 번호를 바꾸어 ${swapT}로 읽었다.`,
            ],
            [
              value((i, j) => read(3 - i, j)),
              "제$1$행과 제$2$행을 바꾸어 읽었다.",
            ],
            [
              value(
                read,
                terms.map(([c, i, j]) => [Math.sign(c), i, j]),
              ),
              "계수를 곱하지 않고 성분만 더하거나 뺐다.",
            ],
            [
              value((i, j) => Math.abs(read(i, j))),
              "음수인 성분의 부호를 빠뜨렸다.",
            ],
            [
              value(
                read,
                terms.map(([c, i, j]) => [Math.abs(c), i, j]),
              ),
              "빼야 할 성분을 더했다.",
            ],
          ],
          under,
        ),
      };
    },
    check([m, expr]) {
      const A = ints(readM(m));
      const names = [...expr.matchAll(/a_\{(\d)(\d)\}/g)].map(
        ([name, i, j]) => {
          need(
            Number(i) <= A.length && Number(j) <= A[0].length,
            "없는 성분입니다.",
          );
          return [name, A[Number(i) - 1][Number(j) - 1]] as const;
        },
      );
      const value = int(
        E(
          expr.replace(
            /a_\{(\d)(\d)\}/g,
            (_, i, j) => `(${A[Number(i) - 1][Number(j) - 1]})`,
          ),
        ),
      );
      return res(value, [...names.map(([k, v]) => eq(k, v)), value]);
    },
  }),
  spec({
    key: "matrix-from-formula",
    format: "객관식",
    difficulty: "기본",
    title: "식으로 정한 성분과 행렬",
    ability: "understanding",
    plan: "행의 번호와 열의 번호를 성분의 식에 차례로 넣어 행렬을 채운다.",
    why: "행과 열의 개수를 확인하고 식에 번호를 넣으면 된다.",
    concepts: [1, 2],
    pre: [VALUE, SUBSTITUTE],
    prompt: `$@\\times @$ 행렬 $A$의 $(i, j)$ 성분 $a_{ij}$가 $a_{ij}=@$일 때, 행렬 $A$는?`,
    args: [
      [2, 3, "i+2j-2", (i: number, j: number) => i + 2 * j - 2],
      [3, 2, "2i-j", (i: number, j: number) => 2 * i - j],
      [2, 3, "ij-i", (i: number, j: number) => i * j - i],
      [3, 2, "i^2-2j", (i: number, j: number) => i * i - 2 * j],
      [2, 3, "3i-j^2", (i: number, j: number) => 3 * i - j * j],
    ] as [
      m: number,
      n: number,
      text: string,
      f: (i: number, j: number) => number,
    ][],
    make(
      m: number,
      n: number,
      text: string,
      f: (i: number, j: number) => number,
    ) {
      const A = grid(m, n, f);
      const line = (i: number) =>
        `제$${i}$행은 ${Array.from(
          { length: n },
          (_, j) =>
            `$${at("a", i, j + 1)}=${putIJ(text, i, j + 1)}=${A[i - 1][j]}$`,
        ).join(", ")}이다.`;
      return {
        branch: m < n ? "열이 행보다 많음" : "행이 열보다 많음",
        slots: [m, n, text],
        answer: `$${mat(A)}$`,
        steps: [
          `$A$는 행이 $${m}$개, 열이 $${n}$개인 행렬이고 $a_{ij}$는 제$i$행 제$j$열의 성분이다.`,
          ...Array.from({ length: m }, (_, i) => line(i + 1)),
          `따라서 $A=${mat(A)}$이다.`,
        ],
        wrong: wrongMats(A, [
          [
            grid(m, n, (i, j) => f(j, i)),
            "식의 $i$와 $j$에 넣을 번호를 서로 바꾸었다.",
          ],
          [
            grid(m, n, (i, j) => f(i - 1, j - 1)),
            "행과 열의 번호를 $0$부터 세었다.",
          ],
          [
            grid(n, m, f),
            "행의 개수와 열의 개수를 바꾸어 행렬의 크기를 잘못 정했다.",
          ],
          [
            grid(n, m, (i, j) => f(j, i)),
            "$a_{ij}$를 제$i$열 제$j$행의 성분으로 적었다.",
          ],
        ]),
      };
    },
    check([m, n, text]) {
      const [r, c] = [int(m), int(n)];
      need(
        r > 0 && c > 0 && r <= 3 && c <= 3,
        "행렬의 크기가 알맞지 않습니다.",
      );
      const A = Array.from({ length: r }, (_, i) =>
        Array.from({ length: c }, (_, j) => int(entry(text, i + 1, j + 1))),
      );
      return res(showM(A), [eq("a_{11}", A[0][0])]);
    },
  }),
  spec({
    key: "piecewise-entries-sum",
    format: "단답형",
    difficulty: "기본",
    title: "번호의 크기에 따라 다르게 정한 성분의 합",
    ability: "calculation",
    plan: "행의 번호와 열의 번호의 크기를 견주어 성분마다 알맞은 식을 골라 넣는다.",
    why: "성분마다 세 식 가운데 하나를 골라 계산하면 된다.",
    concepts: [2],
    pre: [VALUE, "m1-02-01-c4"],
    prompt: `$@\\times @$ 행렬 $A$의 $(i, j)$ 성분 $a_{ij}$가 $a_{ij}=\\begin{cases} @ & (i<j) \\\\ @ & (i=j) \\\\ @ & (i>j) \\end{cases}$일 때, 행렬 $A$의 모든 성분의 합을 구하시오.`,
    args: [
      [
        2,
        3,
        ["i+j", "2i", "i-j"],
        [(i, j) => i + j, (i) => 2 * i, (i, j) => i - j],
      ],
      [
        3,
        2,
        ["ij", "i+3", "j-2i"],
        [(i, j) => i * j, (i) => i + 3, (i, j) => j - 2 * i],
      ],
      [
        2,
        3,
        ["2j-i", "-i", "ij+2"],
        [(i, j) => 2 * j - i, (i) => -i, (i, j) => i * j + 2],
      ],
      [
        3,
        2,
        ["3j", "i^2", "i+2j"],
        [(i, j) => 3 * j, (i) => i * i, (i, j) => i + 2 * j],
      ],
      [2, 3, ["j^2", "4", "-2j"], [(i, j) => j * j, () => 4, (i, j) => -2 * j]],
    ] as [
      m: number,
      n: number,
      texts: string[],
      fs: ((i: number, j: number) => number)[],
    ][],
    make(
      m: number,
      n: number,
      texts: string[],
      fs: ((i: number, j: number) => number)[],
    ) {
      const pick = (i: number, j: number) => (i < j ? 0 : i === j ? 1 : 2);
      const A = grid(m, n, (i, j) => fs[pick(i, j)](i, j));
      const s = A.flat().reduce((a, b) => a + b, 0);
      const kinds = ["$i<j$인", "$i=j$인", "$i>j$인"];
      const list = (k: number) => {
        const cells: string[] = [];
        for (let i = 1; i <= m; i++)
          for (let j = 1; j <= n; j++)
            if (pick(i, j) === k) {
              const filled = putIJ(texts[k], i, j);
              const v = `${A[i - 1][j - 1]}`;
              // 식에 문자가 없어 넣은 식이 값 그대로이면 한 번만 쓴다.
              cells.push(
                `$${at("a", i, j)}=${filled === v ? "" : `${filled}=`}${v}$`,
              );
            }
        return `${kinds[k]} 성분은 ${cells.join(", ")}이다.`;
      };
      return {
        branch: m < n ? "열이 행보다 많음" : "행이 열보다 많음",
        slots: [m, n, ...texts],
        answer: `$${s}$`,
        steps: [
          `$a_{ij}$는 제$i$행 제$j$열의 성분이므로 행의 번호와 열의 번호를 견주어 식을 고른다.`,
          list(0),
          list(1),
          list(2),
          `따라서 $A=${mat(A)}$이고, 모든 성분의 합은 $${sumT(A.flat())}=${s}$이다.`,
        ],
      };
    },
    check([m, n, lt, same, gt]) {
      const [r, c] = [int(m), int(n)];
      need(
        r > 0 && c > 0 && r <= 3 && c <= 3,
        "행렬의 크기가 알맞지 않습니다.",
      );
      const A = Array.from({ length: r }, (_, i) =>
        Array.from({ length: c }, (_, j) =>
          int(entry(i < j ? lt : i === j ? same : gt, i + 1, j + 1)),
        ),
      );
      const s = A.flat().reduce((a, b) => a + b, 0);
      return res(s, [
        eq("a_{11}", A[0][0]),
        eq(at("a", r, c), A[r - 1][c - 1]),
        s,
      ]);
    },
  }),
  spec({
    key: "table-with-swapped-roles",
    format: "단답형",
    difficulty: "기본",
    title: "표의 행과 열을 바꾸어 정한 행렬의 한 줄",
    ability: "understanding",
    plan: "성분의 뜻에서 행렬의 행이 과일, 열이 가게임을 읽고 표의 수를 옮긴다.",
    why: "성분의 뜻을 읽어 표의 어느 수가 행렬의 어느 자리로 가는지 정하면 된다.",
    concepts: [1, 4],
    pre: [VALUE, "m1-08-01-c7"],
    idle: {
      slots: [0, 1, 2, 3, 4, 5],
      why: "물은 행이나 열에 들지 않는 표의 칸은 답에 쓰이지 않는다.",
    },
    prompt: (["행", "열"] as const).map(
      (line) =>
        `다음 표는 두 가게 갑, 을에서 하루 동안 팔린 과일의 개수를 나타낸 것이다.\n\n$\\begin{array}{c|ccc}\\text{가게}&\\text{사과}&\\text{배}&\\text{귤}\\\\ \\hline \\text{갑}&@&@&@\\\\ \\text{을}&@&@&@\\end{array}$\n\n행렬 $A$의 $(i, j)$ 성분 $a_{ij}$를 $j$번째 가게에서 $i$번째 과일이 팔린 개수로 정할 때, 행렬 $A$의 제$@$${line}의 성분의 합을 구하시오. (단, 가게와 과일은 표에 적힌 차례로 센다.)`,
    ),
    args: [
      [[12, 7, 15], [10, 16, 4], 0, 2],
      [[8, 16, 11], [13, 5, 10], 1, 1],
      [[21, 9, 6], [17, 12, 18], 0, 3],
      [[5, 13, 19], [11, 10, 4], 1, 2],
      [[14, 10, 7], [6, 20, 15], 0, 1],
    ] as [first: number[], second: number[], form: number, k: number][],
    make(first: number[], second: number[], form: number, k: number) {
      const fruits = ["사과", "배", "귤"];
      const stores = ["갑", "을"];
      const A = fruits.map((_, i) => [first[i], second[i]]);
      const cells = form ? A.map((r) => r[k - 1]) : A[k - 1];
      const s = cells.reduce((a, b) => a + b, 0);
      const names = form
        ? A.map((_, i) => at("a", i + 1, k))
        : [at("a", k, 1), at("a", k, 2)];
      return {
        branch: form ? "열의 합" : "행의 합",
        form,
        slots: [...first, ...second, k],
        answer: `$${s}$`,
        steps: [
          `$a_{ij}$는 $j$번째 가게에서 $i$번째 과일이 팔린 개수이므로 행렬 $A$의 행은 과일, 열은 가게를 나타낸다.`,
          `표의 수를 옮기면 $A=${mat(A)}$이다.`,
          form
            ? `제$${k}$열은 가게 ${stores[k - 1]}에서 팔린 세 과일의 개수이다.`
            : `제$${k}$행은 두 가게에서 팔린 ${fruits[k - 1]}의 개수이다.`,
          `따라서 구하는 합은 $${names.join("+")}=${sumT(cells)}=${s}$이다.`,
        ],
      };
    },
    check(slots, form) {
      const v = slots.map((t) => int(E(t)));
      const [first, second, k] = [v.slice(0, 3), v.slice(3, 6), v[6]];
      const A = [0, 1, 2].map((i) => [first[i], second[i]]);
      need(k >= 1 && k <= (form ? 2 : 3), "없는 줄입니다.");
      const cells = form ? A.map((r) => r[k - 1]) : A[k - 1];
      const s = cells.reduce((a, b) => a + b, 0);
      return res(s, [s]);
    },
  }),
  spec({
    key: "equal-with-three-letters",
    format: "서술형",
    difficulty: "기본",
    title: "서로 같은 두 행렬의 세 미지수",
    ability: "calculation",
    plan: "같은 자리의 성분끼리 같다고 놓아 세 등식을 세우고, 두 문자의 연립방정식을 먼저 푼다.",
    why: "같은 자리의 성분을 맞추고 연립일차방정식을 한 번 풀면 된다.",
    concepts: [3],
    pre: [SYSTEM, LINEAR],
    prompt: `두 행렬 $A=@$, $B=@$에 대하여 $A=B$일 때, 상수 $a$, $b$, $c$의 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [2, -1, 3, 2, 3, 2, -4],
      [-1, 3, 4, 3, 1, -3, 5],
      [4, 2, -2, 2, 3, -2, 3],
      [1, -2, 5, 4, 2, 2, 6],
      [3, 1, -1, 2, 5, -4, 2],
    ] as [
      a: number,
      b: number,
      c: number,
      p: number,
      r: number,
      t: number,
      s: number,
    ][],
    make(
      a: number,
      b: number,
      c: number,
      p: number,
      r: number,
      t: number,
      s: number,
    ) {
      const q = t * b - c;
      const [v1, v2] = [a + p * b, r * a - b];
      const A = [
        [`a+${p}b`, `c${q > 0 ? `+${q}` : q}`],
        [`${r}a-b`, s],
      ];
      const B = [
        [v1, `${t}b`],
        [v2, s],
      ];
      need(q !== 0, "상수항이 없습니다.");
      const pair = (x: number, y: number) => `a=${x}, b=${y}`;
      const [eq1, eq2, eq3] = [
        `a+${p}b=${v1}`,
        `${r}a-b=${v2}`,
        `${A[0][1]}=${t}b`,
      ];
      // 흔한 오류: b를 옮길 때 부호를 그대로 두어 b=v2-ra로 놓은 것
      const aWrong = (v1 - p * v2) / (1 - p * r);
      const wrongPair = `a=${ratio(v1 - p * v2, 1 - p * r)}, b=${ratio(v2 - r * v1, 1 - p * r)}`;
      need(Number.isFinite(aWrong));
      return {
        branch: c > 0 ? "c가 양수" : "c가 음수",
        slots: [mat(A), mat(B)],
        answer: `$a=${a}$, $b=${b}$, $c=${c}$`,
        steps: [
          `두 행렬의 크기가 같으므로, 서로 같으려면 같은 자리에 있는 성분끼리 모두 같아야 한다.`,
          row(
            `같은 자리의 성분을 맞추면 $${eq1}$, $${eq3}$, $${eq2}$이다.`,
            `같은 자리의 성분끼리 같다는 등식을 세웠으나 세 등식 가운데 하나를 빠뜨렸다.`,
            [
              `제$1$행의 성분부터 차례로 맞추어 세 등식을 세워도 된다.`,
              `${eq1}; ${eq3}; ${eq2}`,
            ],
            [
              `$(1, 2)$ 성분과 $(2, 1)$ 성분을 서로 맞추어 $${A[0][1]}=${v2}$로 놓았다.`,
              `${eq1}; ${A[0][1]}=${v2}; ${eq2}`,
            ],
            `${eq1}; ${eq3}; ${eq2}`,
          ),
          row(
            `$${eq1}$, $${eq2}$를 연립하여 풀면 $a=${a}$, $b=${b}$이다.`,
            `$a$, $b$ 가운데 하나만 바르게 구했다.`,
            [
              `$${eq2}$를 $b$에 대하여 풀어 $${eq1}$에 대입해도 된다.`,
              pair(a, b),
            ],
            [
              `$${eq2}$를 $b$에 대하여 풀 때 부호를 바꾸지 않아 $b=${v2}-${r}a$로 놓았다.`,
              wrongPair,
            ],
            pair(a, b),
          ),
          row(
            `$${eq3}$에 $b=${b}$를 넣으면 $c=${t}\\times ${b < 0 ? `(${b})` : b}${q > 0 ? `-${q}` : `+${-q}`}=${c}$이다.`,
            `$c$를 $b$에 대한 식으로 나타냈으나 $b$의 값을 넣지 않았다.`,
            [
              `$(1, 2)$ 성분의 등식을 먼저 $c=${t}b${q > 0 ? `-${q}` : `+${-q}`}$로 정리한 뒤 $b$의 값을 넣어도 된다.`,
              `${c}`,
            ],
            [
              `$${eq3}$에서 상수항을 옮길 때 부호를 바꾸지 않았다.`,
              `${t * b + q}`,
            ],
            `${c}`,
          ),
          `구한 값을 넣으면 $A=B=${mat(B.map((r, i) => r.map((v, j) => (i === 0 && j === 1 ? t * b : v))))}$이 되어 같은 자리의 성분이 모두 같다.`,
          `따라서 $a=${a}$, $b=${b}$, $c=${c}$이다.`,
        ],
      };
    },
    check([x, y]) {
      const list = equalities(readM(x), readM(y)).filter((s) => s.size);
      const [a, b, c] = ints2(solve(list, ["a", "b", "c"]));
      return {
        answer: `$a=${a}$, $b=${b}$, $c=${c}$`,
        facts: [
          [eq(cell(x, 0, 0), readM(y)[0][0])],
          [eq("a", a), eq("b", b)],
          [eq("c", c)],
        ],
      };
    },
  }),
  spec({
    key: "roads-figure-matrix",
    format: "서술형",
    difficulty: "기본",
    title: "길을 나타낸 그림과 행렬",
    ability: "understanding",
    plan: "마을과 정류장의 쌍마다 길이 있는지 그림에서 읽어 성분을 정하고, 두 행의 같은 열을 견준다.",
    why: "그림에서 성분을 읽어 행렬을 쓰고 두 행을 견주면 된다.",
    concepts: [1, 4],
    pre: [VALUE, "m1-03-13-c5"],
    figure: { only: "마을과 정류장을 잇는 길" },
    prompt: `다음 그림은 두 마을 $\\mathrm{P}$, $\\mathrm{Q}$와 세 정류장 $\\mathrm{A}$, $\\mathrm{B}$, $\\mathrm{C}$ 사이에 놓인 길을 선으로 나타낸 것이다. $i$번째 마을과 $j$번째 정류장을 잇는 길이 있으면 $1$, 없으면 $0$을 $(i, j)$ 성분으로 하는 행렬 $M$을 구하고, @ 정류장의 개수를 구하시오. 그 과정을 서술하시오. (단, 마을과 정류장은 위에 적은 차례로 센다.)`,
    args: [
      [
        [
          [1, 1, 0],
          [0, 1, 1],
        ],
        "both",
      ],
      [
        [
          [1, 0, 1],
          [0, 1, 1],
        ],
        "one",
      ],
      [
        [
          [1, 0, 0],
          [0, 0, 1],
        ],
        "none",
      ],
      [
        [
          [1, 1, 1],
          [0, 1, 0],
        ],
        "first",
      ],
      [
        [
          [1, 0, 1],
          [1, 1, 0],
        ],
        "any",
      ],
    ] as [M: number[][], kind: RoadAsk][],
    make(M: number[][], kind: RoadAsk) {
      const towns = ["P", "Q"];
      const names = ["A", "B", "C"];
      const ask = ROAD_ASK[kind];
      const cols = [0, 1, 2].filter((j) => ask.keep(M[0][j], M[1][j]));
      const slip = [0, 1, 2].filter((j) => ask.slip(M[0][j], M[1][j])).length;
      const k = cols.length;
      need(slip !== k, "흔한 오류로도 같은 개수가 나옵니다.");
      const T = [0, 1, 2].map((j) => [M[0][j], M[1][j]]);
      const cells = M.flatMap((r, i) =>
        r.map((v, j) => `$${at("m", i + 1, j + 1)}=${v}$`),
      ).join(", ");
      return {
        branch: ask.branch,
        slots: [ask.text],
        answer: `$M=${mat(M)}$, $${k}$`,
        figure: roadFigure(M, towns, names),
        steps: [
          `$M$의 $(i, j)$ 성분을 $m_{ij}$로 나타낸다. $M$의 행은 마을, 열은 정류장을 나타내므로 $M$은 행이 $2$개, 열이 $3$개인 행렬이다.`,
          row(
            `그림에서 길을 읽으면 ${cells}이므로 $M=${mat(M)}$이다.`,
            `그림에서 성분을 읽었으나 성분 가운데 하나를 잘못 적었다.`,
            [`정류장마다 이어진 마을을 찾아 열부터 채워도 된다.`, mat(M)],
            [
              `$i$번째 정류장과 $j$번째 마을을 $(i, j)$ 성분으로 읽어 행이 $3$개, 열이 $2$개인 행렬로 적었다.`,
              mat(T),
            ],
            mat(M),
          ),
          `${ask.text} 정류장은 ${ask.cols}이 나타낸다.`,
          row(
            k
              ? `그런 열은 ${cols.map((j) => `제$${j + 1}$열`).join(", ")}이므로 구하는 정류장은 ${cols.map((j) => `$${rm(names[j])}$`).join(", ")}이고 그 개수는 $${k}$이다.`
              : `그런 열이 없으므로 구하는 정류장의 개수는 $${k}$이다.`,
            `같은 열의 두 성분을 견주었으나 개수를 잘못 셌다.`,
            [ask.other, k],
            [`${ask.slipText} $${slip}$으로 답했다.`, slip],
            k,
          ),
          `따라서 $M=${mat(M)}$이고, ${ask.text} 정류장의 개수는 $${k}$이다.`,
        ],
      };
    },
    check([text], _f, _c, _g, figure) {
      const r = readRoads(figure);
      const towns = ["P", "Q"];
      const stops = ["A", "B", "C"];
      need(
        r.names.length === 5 &&
          [...towns, ...stops].every((n) => r.names.includes(n)),
        "마을과 정류장의 이름이 다릅니다.",
      );
      const M = towns.map((t) => stops.map((p) => r.roads(t, p)));
      need(
        !r.roads(towns[0], towns[1]) &&
          ["AB", "AC", "BC"].every((p) => !r.roads(p[0], p[1])),
        "마을끼리나 정류장끼리 잇는 길이 있습니다.",
      );
      need(
        M.flat().every((v) => v <= 1),
        "같은 두 곳을 잇는 길이 둘 이상입니다.",
      );
      // 묻는 정류장의 뜻은 발문의 글에서 읽는다.
      const kind = (Object.keys(ROAD_ASK) as RoadAsk[]).find(
        (key) => ROAD_ASK[key].text === text,
      );
      need(!!kind, "묻는 정류장을 읽을 수 없습니다.");
      const k = [0, 1, 2].filter((j) =>
        ROAD_ASK[kind!].keep(M[0][j], M[1][j]),
      ).length;
      return {
        ...res(
          `$M=${showM(M).slice(1, -1)}$, $${k}$`,
          [eq("m_{11}", M[0][0])],
          [k],
        ),
        drawn: { dots: r.dots, lines: r.lines },
      };
    },
  }),

  /* ── 응용 ── */
  spec({
    key: "equal-quadratic-pick",
    format: "객관식",
    difficulty: "응용",
    title: "이차방정식이 나오는 두 행렬의 같을 조건",
    ability: "problem_solving",
    plan: "한 성분에서 나온 이차방정식의 두 근을 다른 성분의 조건에 넣어 맞는 것만 고른다.",
    why: "이차방정식의 두 근 가운데 나머지 성분의 조건을 모두 만족시키는 것을 골라야 한다.",
    concepts: [3],
    pre: [FACTOR, LINEAR],
    prompt: `두 행렬 $A=\\begin{pmatrix}x^2&x+y\\\\@&y^2\\end{pmatrix}$, $B=\\begin{pmatrix}@&@\\\\@&@\\end{pmatrix}$에 대하여 $A=B$일 때, 두 실수 $x$, $y$에 대하여 $xy$의 값은?`,
    args: [
      [1, 6, 2, 1, 5, 1],
      [-2, 8, 1, 25, -3, 0],
      [3, 4, 6, 4, 2, 4],
      [3, 10, 1, 9, 7, 3],
      [2, 15, 3, 4, -6, 2],
    ] as [
      p: number,
      q: number,
      r: number,
      s: number,
      t: number,
      under: number,
    ][],
    make(p: number, q: number, r: number, s: number, t: number, under: number) {
      // x^2=px+q, x+y=r, y^2=s
      const roots = range(-20, 20).filter((x) => x * x === p * x + q);
      need(roots.length === 2, "근이 둘이 아닙니다.");
      const fit = roots.filter((x) => (r - x) ** 2 === s);
      need(fit.length === 1, "조건을 만족시키는 근이 하나가 아닙니다.");
      const x = fit[0];
      const y = r - x;
      const [o] = roots.filter((v) => v !== x);
      const v = x * y;
      return {
        branch: x > o ? "큰 근이 맞음" : "작은 근이 맞음",
        slots: [t, linT([p, 0, q]), r, t, s],
        answer: `$${v}$`,
        steps: [
          `두 행렬이 같으려면 같은 자리의 성분끼리 같아야 하므로 $x^2=${linT([p, 0, q])}$, $x+y=${r}$, $y^2=${s}$이다.`,
          `$x^2${sgn(-p)}x${sgn(-q)}=0$에서 $(x${sgn(-roots[0])})(x${sgn(-roots[1])})=0$이므로 $x=${roots[0]}$ 또는 $x=${roots[1]}$이다.`,
          `$x=${o}$이면 $y=${r - o}$이고 $y^2=${(r - o) ** 2}$이 되어 $y^2=${s}$를 만족시키지 않는다.`,
          `$x=${x}$이면 $y=${y}$이고 $y^2=${s}$를 만족시킨다.`,
          `따라서 $x=${x}$, $y=${y}$이므로 $xy=${v}$이다.`,
        ],
        wrong: wrongs(
          v,
          [
            [o * (r - o), `$y^2=${s}$인지 확인하지 않고 $x=${o}$를 택했다.`],
            [-v, `$x+y=${r}$에서 $y=x${sgn(-r)}$로 옮겨 $y=${-y}$로 구했다.`],
            [
              x * o,
              `이차방정식 $x^2=${linT([p, 0, q])}$의 두 근의 곱을 $xy$로 착각했다.`,
            ],
            [o * y, `$x=${o}$와 $x=${x}$일 때의 $y=${y}$를 짝지었다.`],
            [
              (r + y) * -y,
              `$y^2=${s}$를 만족시키는 다른 값 $y=${-y}$로 $x=${r + y}$를 구하고 $x^2$의 조건을 확인하지 않았다.`,
            ],
          ],
          under,
        ),
      };
    },
    check([t1, q, r, t2, s]) {
      need(t1 === t2, "같은 자리의 성분이 다릅니다.");
      const list = [E(`x^2-(${q})`), E(`x+y-(${r})`), E(`y^2-(${s})`)];
      const found: [number, number][] = [];
      for (let x = -30; x <= 30; x++)
        for (let y = -30; y <= 30; y++)
          if (list.every((f) => int(put(put(f, "x", x), "y", y)) === 0))
            found.push([x, y]);
      need(found.length === 1, "해가 하나가 아닙니다.");
      const [x, y] = found[0];
      return res(x * y, [eq("x", x), eq("y", y)]);
    },
  }),
  spec({
    key: "club-table-statements",
    format: "객관식",
    difficulty: "응용",
    title: "표를 나타낸 행렬의 성분이 뜻하는 것",
    ability: "reasoning",
    plan: "성분의 뜻에서 행렬의 행과 열이 표의 무엇인지 정하고, 설명마다 그 뜻대로 표의 수와 견준다.",
    why: "행렬의 행과 열이 표와 뒤바뀌어 있어 성분의 뜻을 먼저 읽어야 설명을 판단할 수 있다.",
    concepts: [1, 4],
    pre: [VALUE, "m1-08-01-c7"],
    idle: {
      slots: [1, 6],
      why: "ㄱ이 가리키는 성분이나 ㄷ의 개수를 바꾸어도, 실제와 맞지 않으면 그 설명은 그대로 옳지 않다.",
    },
    prompt: `다음 표는 두 반 갑, 을에서 세 동아리에 가입한 학생 수를 나타낸 것이다. (단, 학생은 동아리 한 곳에만 가입한다.)\n\n$@$\n\n행렬 $A$의 $(i, j)$ 성분 $a_{ij}$를 $j$번째 반에서 $i$번째 동아리에 가입한 학생 수로 정할 때, <보기>에서 옳은 것만을 있는 대로 고른 것은? (단, 반과 동아리는 표에 적힌 차례로 센다.)\n\n<보기>\nㄱ. $a_{@}$의 값은 @반에서 @ 동아리에 가입한 학생 수이다.\nㄴ. @반에서 동아리에 가입한 학생 수는 $@$이다.\nㄷ. $a_{i1}>a_{i2}$를 만족시키는 $i$의 개수는 $@$이다.`,
    args: [
      [
        [8, 5, 7],
        [6, 9, 4],
        [1, 2, "을", "축구"],
        [
          "을",
          [
            [1, 1],
            [2, 1],
            [3, 1],
          ],
        ],
        1,
        1,
      ],
      [
        [4, 11, 6],
        [7, 5, 8],
        [1, 2, "갑", "미술"],
        [
          "갑",
          [
            [1, 1],
            [2, 1],
            [3, 1],
          ],
        ],
        2,
        2,
      ],
      [
        [9, 3, 6],
        [5, 7, 2],
        [2, 1, "갑", "미술"],
        [
          "갑",
          [
            [1, 1],
            [1, 2],
          ],
        ],
        2,
        3,
      ],
      [
        [5, 8, 2],
        [12, 6, 3],
        [2, 1, "을", "축구"],
        [
          "을",
          [
            [1, 2],
            [2, 2],
            [3, 2],
          ],
        ],
        1,
        4,
      ],
      [
        [7, 10, 4],
        [3, 6, 11],
        [1, 2, "을", "축구"],
        [
          "갑",
          [
            [1, 1],
            [2, 1],
            [3, 1],
          ],
        ],
        2,
        5,
      ],
    ] as [
      first: number[],
      second: number[],
      read: [i: number, j: number, cls: string, club: string],
      sum: [cls: string, terms: [number, number][]],
      k: number,
      place: number,
    ][],
    make(
      first: number[],
      second: number[],
      [i, j, cls, club]: [number, number, string, string],
      [whose, terms]: [string, [number, number][]],
      k: number,
      place: number,
    ) {
      const classes = ["갑", "을"];
      const clubs = ["축구", "미술", "독서"];
      const A = [0, 1, 2].map((c) => [first[c], second[c]]);
      const name = at("a", i, j);
      const okRead = classes[j - 1] === cls && clubs[i - 1] === club;
      // 행과 열을 표의 행과 열로 읽으면 a_ij는 표의 제i행(반) 제j열(동아리)의 수이다.
      need(
        i <= 2 && i !== j,
        "표의 자리로 읽을 수 없거나 바꾸어 읽어도 같은 자리입니다.",
      );
      const misRead = classes[i - 1] === cls && clubs[j - 1] === club;
      need(misRead !== okRead, "표의 자리로 읽어도 ㄱ의 판단이 같습니다.");
      const expr = terms.map(([p, q]) => at("a", p, q)).join("+");
      const exprV = terms.reduce((s, [p, q]) => s + A[p - 1][q - 1], 0);
      const whoseRow = whose === "갑" ? first : second;
      const real = whoseRow.reduce((a, b) => a + b, 0);
      const okSum = exprV === real;
      const count = A.filter((r) => r[0] > r[1]).length;
      const okCount = count === k;
      // ㄷ을 잘못 판단하게 하는 실제 실수: 부등호를 거꾸로 세거나, 행렬의 두 행을 견준 것
      const reversed = A.filter((r) => r[0] < r[1]).length;
      const byRows = [0, 1].filter((c) => A[0][c] > A[1][c]).length;
      const slip = (
        [
          [
            reversed,
            `부등호를 거꾸로 하여 $a_{i1}<a_{i2}$인 $i$를 세어 $${reversed}$로 구하고`,
          ],
          [
            byRows,
            `두 행을 견주어 $a_{1j}>a_{2j}$인 $j$를 세어 $${byRows}$로 구하고`,
          ],
        ] as const
      ).find(([v]) => (okCount ? v !== k : v === k));
      if (!slip) throw Error("ㄷ을 잘못 판단하게 하는 실수가 없습니다.");
      const claims: [string, boolean, string, string][] = [
        [
          "",
          okRead,
          `$${name}$의 값은 $${j}$번째 반 ${classes[j - 1]}에서 $${i}$번째 동아리 ${clubs[i - 1]}에 가입한 학생 수이다.`,
          `ㄱ에서 $${name}$를 표의 제$${i}$행 제$${j}$열의 수, 곧 ${classes[i - 1]}반에서 ${clubs[j - 1]} 동아리에 가입한 학생 수로 읽어 ${okRead ? "옳지 않다고" : "옳다고"} 판단했다.`,
        ],
        [
          "",
          okSum,
          `${whose}반에서 동아리에 가입한 학생 수는 표의 ${whose}반의 줄의 합 $${sumT(whoseRow)}=${real}$이고, $${expr}=${sumT(terms.map(([p, q]) => A[p - 1][q - 1]))}=${exprV}$이다.`,
          okSum
            ? `ㄴ에서 ${whose}반은 행렬 $A$의 열인데 행으로 생각하여 옳지 않다고 판단했다.`
            : `ㄴ에서 식에 든 성분이 어느 반의 것인지 따지지 않고 옳다고 판단했다.`,
        ],
        [
          "",
          okCount,
          `$${A.map((r, c) => `${at("a", c + 1, 1)}=${r[0]}`).join(", ")}$이고 $${A.map((r, c) => `${at("a", c + 1, 2)}=${r[1]}`).join(", ")}$이므로 $a_{i1}>a_{i2}$인 $i$의 개수는 $${count}$이다.`,
          `ㄷ에서 ${slip[1]} ${okCount ? "옳지 않다고" : "옳다고"} 판단했다.`,
        ],
      ];
      const { answer, wrong } = boxed(claims, place);
      return {
        branch: okRead
          ? "성분을 바르게 읽은 설명"
          : "성분을 뒤바꾸어 읽은 설명",
        slots: [
          table("반", clubs, [
            ["갑", first],
            ["을", second],
          ]),
          `${i}${j}`,
          cls,
          club,
          whose,
          expr,
          k,
        ],
        answer,
        steps: [
          `$a_{ij}$는 $j$번째 반에서 $i$번째 동아리에 가입한 학생 수이므로 행렬 $A$의 행은 동아리, 열은 반을 나타내고 $A=${mat(A)}$이다.`,
          ...claims.map(
            (c, n) =>
              `${"ㄱㄴㄷ"[n]}. ${c[2]} 그러므로 ${"ㄱㄴㄷ"[n]}은 ${c[1] ? "옳다" : "옳지 않다"}.`,
          ),
          `옳은 것은 ${answer}이다.`,
        ],
        wrong,
      };
    },
    check([tab, idx, cls, club, whose, expr, k]) {
      const T = readTable(tab);
      need(
        T.rows.length === 2 && T.columns.length === 3,
        "표의 크기가 다릅니다.",
      );
      const classes = T.rows.map((r) => r.name);
      const A = [0, 1, 2].map((c) => T.rows.map((r) => int(r.cells[c])));
      const [i, j] = [Number(idx[0]), Number(idx[1])];
      need(
        idx.length === 2 && i >= 1 && i <= 3 && j >= 1 && j <= 2,
        "없는 성분입니다.",
      );
      const okRead = classes[j - 1] === cls && T.columns[i - 1] === club;
      const w = classes.indexOf(whose);
      need(w >= 0, "없는 반입니다.");
      const real = A.reduce((s, r) => s + r[w], 0);
      const terms = [...expr.matchAll(/a_\{(\d)(\d)\}/g)].map(([, p, q]) => {
        need(Number(p) <= 3 && Number(q) <= 2, "없는 성분입니다.");
        return A[Number(p) - 1][Number(q) - 1];
      });
      const exprV = terms.reduce((s, v) => s + v, 0);
      const okSum = exprV === real;
      const okCount = A.filter((r) => r[0] > r[1]).length === int(E(k));
      return res(
        ["ㄱ", "ㄴ", "ㄷ"]
          .filter((_c, n) => [okRead, okSum, okCount][n])
          .join(", "),
        A.flatMap((r, p) => r.map((v, q) => eq(`a_{${p + 1}${q + 1}}`, v))),
        [eq(expr, exprV)],
      );
    },
  }),
  spec({
    key: "formula-with-unknowns",
    format: "단답형",
    difficulty: "응용",
    title: "상수가 든 식으로 정한 성분",
    ability: "problem_solving",
    plan: "주어진 성분과 모든 성분의 합을 두 상수의 일차식으로 나타내어 연립하여 푼다.",
    why: "모든 성분의 합을 두 상수로 나타내려면 행의 번호와 열의 번호가 몇 번씩 더해지는지 세어야 한다.",
    concepts: [2],
    pre: [SYSTEM, VALUE],
    prompt: `$@\\times @$ 행렬 $A$의 $(i, j)$ 성분 $a_{ij}$가 $a_{ij}=mi+nj$이다. $a_{@}=@$이고 행렬 $A$의 모든 성분의 합이 $@$일 때, $a_{@}$의 값을 구하시오. (단, $m$, $n$은 상수이다.)`,
    args: [
      [2, 3, -1, 3, [1, 2], [2, 3]],
      [3, 2, 2, -3, [2, 2], [3, 1]],
      [2, 3, 4, -1, [1, 3], [2, 2]],
      [3, 2, -2, 5, [1, 2], [3, 1]],
      [2, 3, 5, -3, [2, 1], [1, 3]],
    ] as [
      m: number,
      n: number,
      p: number,
      q: number,
      given: [number, number],
      ask: [number, number],
    ][],
    make(
      m: number,
      n: number,
      p: number,
      q: number,
      [s, t]: [number, number],
      [k, l]: [number, number],
    ) {
      const f = (i: number, j: number) => p * i + q * j;
      const rowsSum = (m * (m + 1)) / 2;
      const colsSum = (n * (n + 1)) / 2;
      const [P, Q] = [n * rowsSum, m * colsSum];
      const S = P * p + Q * q;
      const u = f(s, t);
      const v = f(k, l);
      const lin = (i: number, j: number) => linT([i, j, 0], "m", "n");
      return {
        branch: m < n ? "열이 행보다 많음" : "행이 열보다 많음",
        slots: [m, n, `${s}${t}`, u, S, `${k}${l}`],
        answer: `$${v}$`,
        steps: [
          `$a_{${s}${t}}=${lin(s, t)}$이므로 $${lin(s, t)}=${u}$이다.`,
          `행렬 $A$는 행이 $${m}$개, 열이 $${n}$개이다. 모든 성분에서 $m$에 곱해지는 행의 번호는 $${Array.from({ length: m }, (_, i) => i + 1).join("+")}=${rowsSum}$이 열의 개수만큼 $${n}$번 더해지므로 $m$의 계수는 $${P}$이다.`,
          `같은 방법으로 $n$에 곱해지는 열의 번호는 $${Array.from({ length: n }, (_, j) => j + 1).join("+")}=${colsSum}$이 행의 개수만큼 $${m}$번 더해지므로 $n$의 계수는 $${Q}$이고, 모든 성분의 합은 $${P}m+${Q}n=${S}$이다.`,
          `$${lin(s, t)}=${u}$와 $${P}m+${Q}n=${S}$를 연립하여 풀면 $m=${p}$, $n=${q}$이다.`,
          `따라서 $a_{${k}${l}}=${lin(k, l)}=${plugT([
            [k, p],
            [l, q],
          ])}$이다.`,
        ],
      };
    },
    check([m, n, given, u, S, ask]) {
      const [r, c] = [int(E(m)), int(E(n))];
      need(
        r >= 1 && c >= 1 && r <= 3 && c <= 3,
        "행렬의 크기가 알맞지 않습니다.",
      );
      const idx = (t: string) => {
        const [i, j] = [Number(t[0]), Number(t[1])];
        need(
          t.length === 2 && i >= 1 && i <= r && j >= 1 && j <= c,
          "없는 성분입니다.",
        );
        return [i, j] as const;
      };
      const [s, t] = idx(given);
      const [k, l] = idx(ask);
      const cells: Sum[] = [];
      for (let i = 1; i <= r; i++)
        for (let j = 1; j <= c; j++) cells.push(E(`${i}m+${j}n`));
      const [p, q] = ints2(
        solve(
          [minus(E(`${s}m+${t}n`), E(u)), minus(total(...cells), E(S))],
          ["m", "n"],
        ),
      );
      const v = k * p + l * q;
      return res(v, [eq("m", p), eq("n", q)]);
    },
  }),
  spec({
    key: "absolute-entries-extremes",
    format: "단답형",
    difficulty: "응용",
    title: "절댓값으로 정한 성분의 가장 큰 값과 가장 작은 값",
    ability: "calculation",
    plan: "주어진 성분의 절댓값에서 상수의 두 후보를 구해 부호의 조건으로 하나를 고르고, 번호를 넣은 식의 절댓값을 모두 구해 견준다.",
    why: "절댓값이 주어진 성분에서 상수가 둘로 갈려 조건으로 골라야 하고, 성분마다 절댓값 안의 부호가 달라 모두 구해 견주어야 한다.",
    concepts: [2],
    pre: [ABS, VALUE],
    prompt: `$@\\times @$ 행렬 $A$의 $(i, j)$ 성분 $a_{ij}$가 $a_{ij}=|@+k|$이다. $a_{11}=@$이고 $@$일 때, 행렬 $A$의 성분 가운데 가장 큰 값과 가장 작은 값의 합을 구하시오. (단, $k$는 상수이다.)`,
    args: [
      [2, 3, [3, -2], 1],
      [3, 2, [1, -3], -2],
      [2, 3, [3, -4], -1],
      [3, 2, [3, -5], 9],
      [2, 3, [4, -3], -6],
    ] as [m: number, n: number, f: [number, number], k: number][],
    make(m: number, n: number, [a, b]: [number, number], k: number) {
      const text = linT([a, b, 0], "i", "j");
      const value = (kk: number) =>
        grid(m, n, (i, j) => Math.abs(a * i + b * j + kk));
      const A = value(k);
      const v = A[0][0];
      const c0 = a + b;
      const [k1, k2] = [v - c0, -v - c0];
      const other = k1 === k ? k2 : k1;
      need(
        v > 0 && Math.sign(other) !== Math.sign(k),
        "부호의 조건으로 상수가 하나로 정해지지 않습니다.",
      );
      const cond = k > 0 ? "k>0" : "k<0";
      const extremes = (B: number[][]) => {
        const all = B.flat();
        return [Math.max(...all), Math.min(...all)] as const;
      };
      const [hi, lo] = extremes(A);
      need(
        extremes(value(other)).reduce((s, x) => s + x, 0) !== hi + lo,
        "다른 상수로도 같은 답이 나옵니다.",
      );
      const withK = linT([a, b, k], "i", "j");
      const line = (i: number) =>
        `제$${i}$행은 ${Array.from(
          { length: n },
          (_, j) =>
            `$${at("a", i, j + 1)}=|${putIJ(withK, i, j + 1)}|=${A[i - 1][j]}$`,
        ).join(", ")}이다.`;
      return {
        branch: lo ? "가장 작은 값이 양수" : "가장 작은 값이 0",
        slots: [m, n, text, v, cond],
        answer: `$${hi + lo}$`,
        steps: [
          `$a_{11}=|k${sgn(c0)}|=${v}$이므로 $k${sgn(c0)}=${v}$ 또는 $k${sgn(c0)}=${-v}$이고, $k=${k1}$ 또는 $k=${k2}$이다.`,
          `$${cond}$이므로 $k=${k}$이고, $a_{ij}=|${withK}|$이다.`,
          ...Array.from({ length: m }, (_, i) => line(i + 1)),
          `따라서 $A=${mat(A)}$이고, 가장 큰 값은 $${hi}$, 가장 작은 값은 $${lo}$이다.`,
          lo === 0
            ? `가장 작은 값이 $0$이므로 구하는 합은 가장 큰 값 $${hi}$와 같다.`
            : `구하는 합은 $${hi}+${lo}=${hi + lo}$이다.`,
        ],
      };
    },
    check([m, n, text, v, cond]) {
      const [r, c] = [int(E(m)), int(E(n))];
      need(
        r >= 1 && c >= 1 && r <= 3 && c <= 3,
        "행렬의 크기가 알맞지 않습니다.",
      );
      const c0 = int(entry(text, 1, 1));
      const a11 = int(E(v));
      const sign = cond === "k>0" ? 1 : cond === "k<0" ? -1 : 0;
      need(sign !== 0 && a11 >= 0, "조건을 읽을 수 없습니다.");
      const ks = [a11 - c0, -a11 - c0].filter((x) => Math.sign(x) === sign);
      need(ks.length === 1, "상수가 하나로 정해지지 않습니다.");
      const k = ks[0];
      const all: number[] = [];
      for (let i = 1; i <= r; i++)
        for (let j = 1; j <= c; j++)
          all.push(Math.abs(int(entry(text, i, j)) + k));
      const [hi, lo] = [Math.max(...all), Math.min(...all)];
      return res(hi + lo, [eq("k", k)]);
    },
  }),
  spec({
    key: "equal-power-sums",
    format: "서술형",
    difficulty: "응용",
    title: "합과 제곱의 합이 주어진 두 행렬의 같을 조건",
    ability: "reasoning",
    plan: "같은 자리의 성분에서 두 수의 합과 제곱의 합을 읽고, 곱을 구해 세제곱의 합을 계산한다.",
    why: "두 수를 직접 구하지 않고 합과 곱으로 식을 바꾸어야 한다.",
    concepts: [3],
    pre: ["h1-01-04-c1", "h1-01-04-c2", DISCRIMINANT],
    prompt: `두 실수 $x$, $y$에 대하여 두 행렬 $A=\\begin{pmatrix}x+y&x^2+y^2\\\\@&x^3+y^3\\end{pmatrix}$, $B=\\begin{pmatrix}@&@\\\\@&k\\end{pmatrix}$가 $A=B$를 만족시킬 때, 상수 $k$의 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [4, 10, 2],
      [3, 17, -1],
      [-2, 10, 3],
      [5, 13, -4],
      [-1, 13, 6],
    ] as [s: number, q: number, c: number][],
    make(s: number, q: number, c: number) {
      const p = (s * s - q) / 2;
      need(Number.isInteger(p) && 2 * q - s * s >= 0, "실수 x, y가 없습니다.");
      const k = s ** 3 - 3 * p * s;
      const D = s * s - 4 * p;
      return {
        branch: p > 0 ? "두 수의 곱이 양수" : "두 수의 곱이 음수",
        slots: [c, s, q, c],
        answer: `$${k}$`,
        steps: [
          `두 행렬이 같으려면 같은 자리의 성분끼리 같아야 하고, $(2, 1)$ 성분은 서로 같다.`,
          row(
            `$(1, 1)$ 성분과 $(1, 2)$ 성분에서 $x+y=${s}$, $x^2+y^2=${q}$이고, $(2, 2)$ 성분에서 $k=x^3+y^3$이다.`,
            `같은 자리의 성분끼리 같다는 식을 세웠으나 그 가운데 하나를 빠뜨렸다.`,
            [`$(1, 2)$ 성분부터 맞추어도 같은 식을 얻는다.`, `${s};${q}`],
            [
              `$(1, 2)$ 성분과 $(2, 1)$ 성분을 맞추어 $x^2+y^2=${c}$로 놓았다.`,
              `${s};${c}`,
            ],
            `${s};${q}`,
          ),
          row(
            `$x^2+y^2=(x+y)^2-2xy$이므로 $${q}=${wrap(s)}^2-2xy$에서 $xy=${p}$이다.`,
            `곱셈 공식의 변형을 썼으나 $xy$의 값을 잘못 구했다.`,
            [
              `$(x+y)^2=x^2+y^2+2xy$에 값을 넣어 $${s * s}=${q}+2xy$로 구해도 된다.`,
              p,
            ],
            [
              `$x^2+y^2=(x+y)^2-xy$로 써서 $xy=${s * s - q}$로 구했다.`,
              s * s - q,
            ],
            p,
          ),
          `이때 $x$, $y$는 이차방정식 $t^2${sgn(-s)}t${sgn(p)}=0$의 두 근이고, 판별식이 $${wrap(-s)}^2-4\\times ${wrap(p)}=${D}${D > 0 ? ">0" : ""}$이므로 두 근은 실수이다. 따라서 조건을 만족시키는 실수 $x$, $y$가 있다.`,
          row(
            `$k=x^3+y^3=(x+y)^3-3xy(x+y)=${wrap(s)}^3-3\\times ${wrap(p)}\\times ${wrap(s)}=${k}$이다.`,
            `세제곱의 합을 합과 곱으로 나타냈으나 계산을 잘못했다.`,
            [
              `$x^3+y^3=(x+y)(x^2-xy+y^2)$에 값을 넣어 $${wrap(s)}\\times ${wrap(q - p)}=${k}$로 구해도 된다.`,
              s * (q - p),
            ],
            [
              `$x^3+y^3=(x+y)^3-xy(x+y)$로 써서 $${s ** 3 - p * s}$로 구했다.`,
              s ** 3 - p * s,
            ],
            k,
          ),
          `따라서 $k=${k}$이다.`,
        ],
      };
    },
    check([c1, s, q, c2]) {
      need(int(E(c1)) === int(E(c2)), "같은 자리의 성분이 다릅니다.");
      const [S, Q] = [int(E(s)), int(E(q))];
      const p = (S * S - Q) / 2;
      need(S * S - 4 * p >= 0, "실수 x, y가 없습니다.");
      const k = S ** 3 - 3 * p * S;
      need(Number.isInteger(k), "정수가 아닙니다.");
      return res(
        k,
        [eq("x+y", S), eq("x^2+y^2", Q)],
        [eq("xy", p)],
        [eq("k", k)],
      );
    },
  }),
  spec({
    key: "sales-table-unknowns",
    format: "서술형",
    difficulty: "응용",
    title: "미지수가 든 표를 나타낸 행렬의 줄의 합",
    ability: "problem_solving",
    plan: "성분의 뜻대로 행렬의 행과 열이 표의 무엇인지 정해 줄의 합을 식으로 쓰고, 연립하여 푼 뒤 구하는 성분을 읽는다.",
    why: "행렬의 행과 열이 표와 뒤바뀌어 있어 줄의 합이 표의 어느 칸들의 합인지 먼저 정해야 한다.",
    concepts: [1, 4],
    pre: [SYSTEM, SUBSTITUTE],
    prompt: `다음 표는 두 매장 갑, 을에서 이틀 동안 팔린 우산의 개수를 나타낸 것이다. (단, $x$, $y$는 자연수이다.)\n\n$@$\n\n행렬 $A$의 $(i, j)$ 성분 $a_{ij}$를 $i$번째 날에 $j$번째 매장에서 팔린 우산의 개수로 정하자. 행렬 $A$의 제$@$행의 성분의 합이 $@$이고 제$@$열의 성분의 합이 $@$일 때, $a_{@}$의 값을 구하고, 그 과정을 서술하시오. (단, 매장은 갑, 을의 차례로 센다.)`,
    args: [
      [
        [
          [1, 0, 3],
          [0, 2, 0],
          [1, -1, 0],
          [0, 1, 4],
        ],
        8,
        5,
        1,
        2,
        [2, 1],
      ],
      [
        [
          [2, 0, 0],
          [1, 1, 0],
          [0, 1, 1],
          [3, -1, -2],
        ],
        4,
        6,
        2,
        1,
        [1, 2],
      ],
      [
        [
          [1, 1, 0],
          [0, 3, 0],
          [2, 0, -1],
          [1, 0, 2],
        ],
        6,
        3,
        1,
        1,
        [1, 2],
      ],
      [
        [
          [0, 1, 5],
          [1, 0, -2],
          [0, 2, 0],
          [1, 1, 0],
        ],
        9,
        4,
        2,
        2,
        [1, 2],
      ],
      [
        [
          [3, 0, 0],
          [0, 1, -1],
          [1, 2, 0],
          [0, 1, 0],
        ],
        2,
        7,
        2,
        2,
        [2, 1],
      ],
    ] as [
      cells: [number, number, number][],
      x: number,
      y: number,
      r: number,
      c: number,
      ask: [number, number],
    ][],
    make(
      cells: [number, number, number][],
      x: number,
      y: number,
      r: number,
      c: number,
      [k, l]: [number, number],
    ) {
      // 표의 칸: 갑 첫날, 갑 둘째 날, 을 첫날, 을 둘째 날. A는 표를 뒤바꾼 것이다.
      const T = [
        [cells[0], cells[1]],
        [cells[2], cells[3]],
      ];
      const valueOf = (f: number[], X = x, Y = y) => f[0] * X + f[1] * Y + f[2];
      need(
        cells.every((f) => valueOf(f) > 0),
        "자연수가 아닌 칸이 있습니다.",
      );
      const A = [0, 1].map((i) => [0, 1].map((j) => T[j][i]));
      const add = (fs: number[][]) =>
        fs.reduce((s, f) => s.map((v, t) => v + f[t]), [0, 0, 0]);
      const rowF = add(A[r - 1]);
      const colF = add(A.map((rw) => rw[c - 1]));
      const [S1, S2] = [valueOf(rowF), valueOf(colF)];
      const want = valueOf(A[k - 1][l - 1]);
      // 흔한 오류: 표를 그대로 행렬로 읽은 것
      const flipped = valueOf(T[k - 1][l - 1]);
      // 흔한 오류: 상수항을 옮길 때 부호를 바꾸지 않은 것
      const [bx, by] = solve2(
        [rowF[0], rowF[1], S1 + rowF[2]],
        [colF[0], colF[1], S2 + colF[2]],
      );
      /** 칸의 식을 잇는다. 뒤의 식이 음수로 시작할 때만 괄호로 묶는다. */
      const cellsT = (fs: number[][]) =>
        fs
          .map((f, t) => {
            const s = linT(f);
            return t === 0 ? s : s.startsWith("-") ? `+(${s})` : `+${s}`;
          })
          .join("");
      const eq1 = `${linT(rowF)}=${S1}`;
      const eq2 = `${linT(colF)}=${S2}`;
      const days = ["첫날", "둘째 날"];
      const stores = ["갑", "을"];
      return {
        branch: k > l ? "아래 칸의 성분" : "오른쪽 칸의 성분",
        slots: [
          table(
            "매장",
            days,
            stores.map((name, i) => [name, T[i].map((f) => linT(f))] as const),
          ),
          r,
          S1,
          c,
          S2,
          `${k}${l}`,
        ],
        answer: `$${want}$`,
        steps: [
          `$a_{ij}$는 $i$번째 날에 $j$번째 매장에서 팔린 개수이므로 행렬 $A$의 행은 날, 열은 매장을 나타낸다. 따라서 $A=\\begin{pmatrix}${A.map((rw) => rw.map((f) => linT(f)).join("&")).join("\\\\")}\\end{pmatrix}$이다.`,
          row(
            `제$${r}$행은 ${days[r - 1]}에 두 매장에서 팔린 개수이므로 $${cellsT(A[r - 1])}=${S1}$에서 $${eq1}$이고, 제$${c}$열은 ${stores[c - 1]} 매장에서 이틀 동안 팔린 개수이므로 $${cellsT(A.map((rw) => rw[c - 1]))}=${S2}$에서 $${eq2}$이다.`,
            `줄의 합을 식으로 세웠으나 행과 열 가운데 하나를 표의 행과 열로 읽었다.`,
            [
              `표에서 ${days[r - 1]}의 열과 ${stores[c - 1]} 매장의 행을 더해도 같은 식이 된다.`,
              `${eq1};${eq2}`,
            ],
            [
              `표를 그대로 행렬로 옮겨 표의 제$${r}$행과 제$${c}$열을 더했다.`,
              `${linT(add(T[r - 1]))}=${S1};${linT(add(T.map((rw) => rw[c - 1])))}=${S2}`,
            ],
            `${eq1};${eq2}`,
          ),
          row(
            `두 식을 연립하여 풀면 $x=${x}$, $y=${y}$이다. 이때 ${A.flatMap((rw, p) => rw.map((f, q) => `$${at("a", p + 1, q + 1)}=${valueOf(f)}$`)).join(", ")}이다. $x$, $y$가 자연수이고 네 성분이 모두 음이 아닌 정수이므로 조건에 맞는다.`,
            `연립방정식을 풀었으나 $x$, $y$ 가운데 하나를 잘못 구했다.`,
            [
              `한 식을 한 문자에 대하여 풀어 다른 식에 대입해도 된다.`,
              `${x};${y}`,
            ],
            [
              `상수항을 옮길 때 부호를 바꾸지 않아 $x=${frT(bx)}$, $y=${frT(by)}$로 구했다.`,
              `${frT(bx)};${frT(by)}`,
            ],
            `${x};${y}`,
          ),
          row(
            `$a_{${k}${l}}$은 ${days[k - 1]}에 ${stores[l - 1]} 매장에서 팔린 개수이므로 $a_{${k}${l}}=${linT(A[k - 1][l - 1])}=${want}$이다.`,
            `성분의 식을 찾았으나 $x$, $y$의 값을 넣지 않았다.`,
            [
              `표에서 ${stores[l - 1]} 매장의 ${days[k - 1]} 칸을 읽어도 된다.`,
              want,
            ],
            [
              `$a_{${k}${l}}$을 표의 제$${k}$행 제$${l}$열의 칸으로 읽어 $${flipped}$로 답했다.`,
              flipped,
            ],
            want,
          ),
          `따라서 $a_{${k}${l}}=${want}$이다.`,
        ],
      };
    },
    check([tab, r, S1, c, S2, ask]) {
      const T = readTable(tab);
      need(
        T.rows.length === 2 && T.columns.length === 2,
        "표의 크기가 다릅니다.",
      );
      const A = [0, 1].map((i) => [0, 1].map((j) => T.rows[j].cells[i]));
      const [R, C] = [int(E(r)), int(E(c))];
      need(R >= 1 && R <= 2 && C >= 1 && C <= 2, "없는 줄입니다.");
      const [x, y] = ints2(
        solve(
          [
            minus(total(...A[R - 1]), E(S1)),
            minus(total(...A.map((rw) => rw[C - 1])), E(S2)),
          ],
          ["x", "y"],
        ),
      );
      need(x > 0 && y > 0, "자연수가 아닙니다.");
      const at2 = (s: Sum) => int(put(put(s, "x", x), "y", y));
      need(
        A.flat().every((s) => at2(s) > 0),
        "자연수가 아닌 칸이 있습니다.",
      );
      const [k, l] = [Number(ask[0]), Number(ask[1])];
      need(
        ask.length === 2 && k >= 1 && k <= 2 && l >= 1 && l <= 2,
        "없는 성분입니다.",
      );
      const want = at2(A[k - 1][l - 1]);
      return res(
        want,
        [eq(linT2(total(...A[R - 1])), int(E(S1)))],
        [
          eq("x", x),
          eq("y", y),
          ...A.flatMap((rw, p) =>
            rw.map((s, q) => eq(`a_{${p + 1}${q + 1}}`, at2(s))),
          ),
        ],
        [eq(at("a", k, l), want)],
      );
    },
  }),
] as const;

/** 정수인 해 */
const ints2 = (list: readonly Q[]) => list.map((v) => int(rat(v)));
/** 검산 쪽에서 일차식을 저작과 같은 꼴로 쓴다. */
function linT2(s: Sum) {
  const c = (l: string) => int(coef(s, l, 1));
  const zero = int(put(put(s, "x", 0), "y", 0));
  return linCheck([c("x"), c("y"), zero]);
}
function linCheck([a, b, c]: number[]) {
  const sg = (v: number) => (v > 0 ? `+${v}` : `${v}`);
  const parts = [
    a ? `${a === 1 ? "" : a === -1 ? "-" : a}x` : "",
    b ? `${b === 1 ? "+" : b === -1 ? "-" : sg(b)}y` : "",
    c ? sg(c) : "",
  ].join("");
  return parts.replace(/^\+/, "") || "0";
}

/** 행렬의 글에서 한 칸의 글 */
function cell(text: string, i: number, j: number) {
  return text
    .replace(/^\\begin\{pmatrix\}|\\end\{pmatrix\}$/g, "")
    .split("\\\\")
    [i].split("&")[j];
}
