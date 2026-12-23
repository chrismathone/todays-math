/**
 * HC10402 행렬의 덧셈, 뺄셈과 실수배 — 심화하 · 심화중.
 *
 * 행렬의 덧셈, 뺄셈, 실수배와 행렬의 등식에 앞 학년의 연립방정식, 이차방정식, 이차함수의 최대와 최소,
 * 절댓값을 더한다. 행렬의 곱셈은 쓰지 않는다.
 */
import {
  coef,
  degree,
  E,
  eq,
  int,
  n,
  need,
  plus,
  put,
  rat,
  res,
  solve,
  type Sum,
  times,
  trySolve,
} from "../../check";
import { spec, type HighSpec } from "../../spec";
import { entryEqs, entrywise, ints, readM, readTable } from "./check";
import {
  boxed,
  comboT,
  frT,
  linT,
  mat,
  row,
  sgn,
  table,
  wrap,
  wrongs,
  type M,
} from "./kit";
import { combine, exact, linOf, num } from "./m02a";
import {
  ABS_EQUATION,
  BY_FORMULA,
  EQUAL,
  FACTOR,
  INEQUALITY,
  LINEAR,
  MANY,
  MATRIX,
  PRODUCT_RULE,
  QMAX,
  RANGE_EXTREME,
  SYSTEM,
  TABLE,
} from "./names";

const pt = (i: number, j: number) => `(${i}, ${j})`;
const place = (i: number, j: number) => `$${pt(i, j)}$`;
const sum = (vs: readonly number[]) => vs.reduce((s, v) => s + v, 0);
/** 높은 차수부터의 정수 계수로 쓴 한 문자의 다항식. `k^2-2k-3` */
export function polyT(cs: readonly number[], L = "k") {
  const d = cs.length - 1;
  const parts = cs
    .map((c, i) => [c, d - i] as const)
    .filter(([c]) => c !== 0)
    .map(([c, e], k) => {
      const body = e === 0 ? "" : e === 1 ? L : `${L}^${e}`;
      const coefT =
        e === 0 ? `${Math.abs(c)}` : Math.abs(c) === 1 ? "" : `${Math.abs(c)}`;
      return `${c < 0 ? "-" : k ? "+" : ""}${coefT}${body}`;
    });
  return parts.join("") || "0";
}
/** x, y의 이차 이하 정수 계수 식. `x^2+xy-3y+2` */
function polyXY(s: Sum) {
  const monos = [
    [2, 0, "x^2"],
    [1, 1, "xy"],
    [0, 2, "y^2"],
    [1, 0, "x"],
    [0, 1, "y"],
    [0, 0, ""],
  ] as const;
  const cs = monos.map(([a, b]) => num(coef(coef(s, "x", a), "y", b)));
  need(
    degree(s, "x") <= 2 && degree(s, "y") <= 2 && cs.every(Number.isInteger),
    "x, y의 이차 이하 정수 계수 식이 아닙니다.",
  );
  const parts = monos
    .map(([, , m], k) => [cs[k], m] as const)
    .filter(([c]) => c !== 0)
    .map(([c, m], k) => {
      const body =
        m === ""
          ? `${Math.abs(c)}`
          : `${Math.abs(c) === 1 ? "" : Math.abs(c)}${m}`;
      return `${c < 0 ? "-" : k ? "+" : ""}${body}`;
    });
  return parts.join("") || "0";
}
/** 한 문자의 식의 계수. 높은 차수부터 */
const coeffs = (s: Sum, L: string, d = degree(s, L)) =>
  Array.from({ length: d + 1 }, (_, i) => num(coef(s, L, d - i)));
/** 두 정수 근을 가진 이차식의 인수분해 `(k-3)(k+1)` */
const factorT = (r1: number, r2: number, L = "k") =>
  [r1, r2].map((r) => (r === 0 ? L : `(${L}${sgn(-r)})`)).join("");
/** `i\le j`, `i\ne j` 꼴의 자리 조건을 판정하는 함수 */
function cutOf(cut: string) {
  const ops: Record<string, (i: number, j: number) => boolean> = {
    "=": (i, j) => i === j,
    "\\ne": (i, j) => i !== j,
    "<": (i, j) => i < j,
    ">": (i, j) => i > j,
    "\\le": (i, j) => i <= j,
    "\\ge": (i, j) => i >= j,
  };
  const m = /^i ?(=|<|>|\\ne|\\le|\\ge) ?j$/.exec(cut.trim());
  need(!!m, `자리 조건을 읽을 수 없습니다. ${cut}`);
  return ops[m![1]];
}
/** `b>0`, `a<b` 꼴의 조건을 a, b의 값으로 판정하는 함수 */
function condOf(cond: string) {
  const m = /^([ab])([<>])([ab0])$/.exec(cond);
  need(!!m && m[1] !== m[3], `조건을 읽을 수 없습니다. ${cond}`);
  const [, l, op, r] = m!;
  return (a: number, b: number) => {
    const val: Record<string, number> = { a, b, "0": 0 };
    return op === ">" ? val[l] > val[r] : val[l] < val[r];
  };
}

export const m02b: readonly HighSpec[] = [
  /* ── 심화하 ── */
  spec({
    key: "consistency-scalar",
    format: "객관식",
    difficulty: "심화하",
    title: "두 행렬의 실수배의 합으로 나타낼 수 있는 행렬",
    ability: "problem_solving",
    plan: "문자가 없는 두 성분의 등식으로 x, y를 먼저 구하고, 이차식이 있는 성분에서 a의 두 값을 구한 뒤 a마다 b를 구해 조건에 맞는 한 쌍을 고른다.",
    why: "x, y를 정할 등식을 골라 풀어야 하고, 이차방정식의 두 근마다 b를 구한 뒤 조건으로 한 쌍을 버려야 한다.",
    concepts: [2, 4],
    pre: [SYSTEM, EQUAL, FACTOR],
    prompt: `세 행렬 $A=@$, $B=@$, $C=@$에 대하여 $xA+yB=C$를 만족시키는 실수 $x$, $y$가 존재한다. 두 상수 $a$, $b$에 대하여 $@$일 때, $@$의 값은?`,
    args: [
      [
        [
          [1, 2],
          [3, -1],
        ],
        [
          [2, -1],
          [1, 1],
        ],
        [
          ["a^2-4a", "-2a+b"],
          [5, 1],
        ],
        1,
        2,
        "a>b",
        "a-b",
        1,
      ],
      [
        [
          [2, 1],
          [-1, 3],
        ],
        [
          [1, -2],
          [2, 1],
        ],
        [
          ["-3a+b", "a^2-3a"],
          [-4, 5],
        ],
        2,
        -1,
        "b>0",
        "2a+b",
        4,
      ],
      [
        [
          [1, -1],
          [2, 1],
        ],
        [
          [3, 1],
          [-1, 2],
        ],
        [
          [-5, -3],
          ["a^2+3a", "-3a+b"],
        ],
        1,
        -2,
        "b<0",
        "a+b",
        0,
      ],
      [
        [
          [3, 1],
          [1, -2],
        ],
        [
          [1, 2],
          [-3, 1],
        ],
        [
          ["a^2+6a", 4],
          ["-2a+b", -3],
        ],
        2,
        1,
        "b>0",
        "2a+b",
        3,
      ],
      [
        [
          [-1, 2],
          [1, 1],
        ],
        [
          [2, 1],
          [3, -1],
        ],
        [
          ["-3a+b", "a^2-6a"],
          [6, 2],
        ],
        3,
        1,
        "a>b",
        "2a+b",
        2,
      ],
    ] as [
      A: M,
      B: M,
      C: (string | number)[][],
      x: number,
      y: number,
      cond: string,
      ask: string,
      under: number,
    ][],
    make(
      A: M,
      B: M,
      C: (string | number)[][],
      x: number,
      y: number,
      cond: string,
      ask: string,
      under: number,
    ) {
      const R = combine([
        [x, A],
        [y, B],
      ]);
      const lin = (i: number, j: number) =>
        linT([A[i][j], B[i][j], 0], "x", "y");
      const cells = C.flatMap((r, i) => r.map((t, j) => ({ i, j, t: `${t}` })));
      const plain = cells.filter((c) => !/[ab]/.test(c.t));
      need(
        plain.length === 2 && plain.every((c) => Number(c.t) === R[c.i][c.j]),
        "문자가 없는 성분이 맞지 않습니다.",
      );
      const [quad] = cells.filter((c) => c.t.includes("^2"));
      const [line] = cells.filter((c) => c.t.includes("b"));
      const c = R[quad.i][quad.j];
      const d = R[line.i][line.j];
      const p = num(coef(E(quad.t), "a", 1));
      const k = num(coef(E(line.t), "a", 1));
      need(
        quad.t === polyT([1, p, 0], "a") &&
          line.t === linT([k, 1, 0], "a", "b") &&
          k !== 1,
        "문자가 있는 성분의 꼴이 다릅니다.",
      );
      const holds = condOf(cond);
      /** 이차방정식 a^2+qa=c의 두 정수 근. 없으면 빈 목록 */
      const rootsOf = (q: number) => {
        const D = q * q + 4 * c;
        const s = Math.round(Math.sqrt(Math.max(D, 0)));
        return D > 0 && s * s === D ? [(-q - s) / 2, (-q + s) / 2] : [];
      };
      /** a의 두 값마다 b를 구해 조건에 맞는 쌍이 하나뿐이면 그 쌍 */
      const pick = (as: readonly number[], bOf: (a: number) => number) => {
        const ok = as
          .map((a) => [a, bOf(a)] as const)
          .filter(([a, b]) => holds(a, b));
        return ok.length === 1 ? ok[0] : undefined;
      };
      const askOf = (pr?: readonly [number, number]) =>
        pr ? num(put(put(E(ask), "a", pr[0]), "b", pr[1])) : NaN;
      const roots = rootsOf(p);
      need(
        roots.length === 2 &&
          roots.every((r) => Number.isInteger(r) && r !== 0),
        "a의 값이 0이 아닌 서로 다른 두 정수가 아닙니다.",
      );
      const bOf = (a: number) => d - k * a;
      const good = pick(roots, bOf);
      need(good !== undefined, "조건에 맞는 쌍이 하나가 아닙니다.");
      const bad = roots
        .map((a) => [a, bOf(a)] as const)
        .find(([a]) => a !== good![0])!;
      const v = askOf(good);
      need(askOf(bad) !== v, "조건을 확인하지 않아도 답이 같습니다.");
      const [e1, e2] = plain.map((q) => `${lin(q.i, q.j)}=${q.t}`);
      const flipped = rootsOf(-p);
      const slipB = (a: number) => d + k * a;
      const noK = (a: number) => d - a;
      const halves = [c, c - p];
      return {
        branch: holds(roots[0], bOf(roots[0]))
          ? "작은 근을 고름"
          : "큰 근을 고름",
        slots: [mat(A), mat(B), mat(C), cond, ask],
        answer: `$${v}$`,
        steps: [
          `$xA+yB=${mat(A.map((r, i) => r.map((_, j) => lin(i, j))))}$이다.`,
          `이 행렬이 $C$와 같으므로 문자가 없는 두 성분에서 $${e1}$, $${e2}$이고, 두 식을 연립하여 풀면 $x=${x}$, $y=${y}$이다.`,
          `이때 $xA+yB=${mat(R)}$이므로 $C$의 문자가 있는 두 성분과 비교하면 $${quad.t}=${c}$, $${line.t}=${d}$이다.`,
          `$${quad.t}${sgn(-c)}=${factorT(roots[0], roots[1], "a")}=0$에서 $a=${roots[0]}$ 또는 $a=${roots[1]}$이다.`,
          `$b=${linT([-k, 0, d], "a")}$이므로 $a=${roots[0]}$일 때 $b=${bOf(roots[0])}$, $a=${roots[1]}$일 때 $b=${bOf(roots[1])}$이다.`,
          `$a=${bad[0]}$, $b=${bad[1]}$이면 조건 $${cond}$에 맞지 않으므로 버리고, $a=${good![0]}$, $b=${good![1]}$이다.`,
          `따라서 $${ask}=${v}$이다.`,
        ],
        wrong: wrongs(
          v,
          [
            [
              askOf(bad),
              `조건 $${cond}$에 맞는지 확인하지 않고 $a=${bad[0]}$, $b=${bad[1]}$에서 값을 구했다.`,
            ],
            ...(flipped.length
              ? ([
                  [
                    askOf(pick(flipped, bOf)),
                    `$${quad.t}=${c}$에서 인수분해의 부호를 잘못하여 구한 $a$의 값이 $${flipped[0]}$, $${flipped[1]}$이다.`,
                  ],
                ] as const)
              : []),
            [
              askOf(pick(roots, slipB)),
              `$${line.t}=${d}$에서 $b$를 구할 때 $${linT([k, 0, 0], "a")}$를 옮기면서 부호를 바꾸지 않아 얻은 식이 $b=${linT([k, 0, d], "a")}$이다.`,
            ],
            [
              askOf(pick(roots, noK)),
              `$${line.t}=${d}$에서 $a$의 계수를 빠뜨려 얻은 식이 $b=${linT([-1, 0, d], "a")}$이다.`,
            ],
            [
              askOf(pick(halves, bOf)),
              `$a(a${sgn(p)})=${c}$에서 $a=${c}$이거나 $a${sgn(p)}=${c}$라고 보아 구한 $a$의 값이 $${halves[0]}$, $${halves[1]}$이다.`,
            ],
          ],
          under,
        ),
      };
    },
    check([a, b, cm, cond, ask]) {
      const eqs = entryEqs("xA+yB=C", {
        A: readM(a),
        B: readM(b),
        C: readM(cm),
      }).flat();
      const free = eqs.filter((s) => !degree(s, "a") && !degree(s, "b"));
      const [x, y] = solve(free, ["x", "y"]).map(rat);
      const rest = eqs
        .filter((s) => degree(s, "a") || degree(s, "b"))
        .map((s) => put(put(s, "x", x), "y", y));
      const [quad] = rest.filter((s) => degree(s, "a") === 2);
      const [line] = rest.filter((s) => degree(s, "b") === 1);
      need(
        rest.length === 2 && !!quad && !!line,
        "성분의 꼴을 읽을 수 없습니다.",
      );
      const [q2, q1, q0] = [2, 1, 0].map((e) => num(coef(quad, "a", e)));
      const D = q1 * q1 - 4 * q2 * q0;
      const s = Math.round(Math.sqrt(Math.max(D, 0)));
      need(D > 0 && s * s === D, "a의 값이 두 유리수가 아닙니다.");
      const holds = condOf(cond);
      const pairs = [(-q1 - s) / (2 * q2), (-q1 + s) / (2 * q2)].map((r) => {
        const [bv] = solve([put(line, "a", r)], ["b"]);
        return [r, num(rat(bv))] as const;
      });
      const ok = pairs.filter(([r, bv]) => holds(r, bv));
      need(ok.length === 1, "조건에 맞는 쌍이 하나가 아닙니다.");
      const [ra, rb] = ok[0];
      const v = int(put(put(E(ask), "a", ra), "b", rb));
      return res(v, [eq("x", x), eq("y", y), eq("a", ra), eq("b", rb)]);
    },
  }),
  spec({
    key: "quadratic-scalar-common",
    format: "객관식",
    difficulty: "심화하",
    title: "두 성분의 이차방정식을 함께 만족시키는 실수",
    ability: "problem_solving",
    plan: "같은 자리의 성분을 비교해 이차방정식 두 개를 세우고, 각각 풀어 두 방정식에 공통인 근을 고른다.",
    why: "성분마다 근이 둘씩 나오므로 두 이차방정식을 함께 만족시키는 근을 골라야 하고, 나머지 성분의 등식도 확인해야 한다.",
    concepts: [1, 2, 4],
    pre: [FACTOR, EQUAL],
    prompt: `세 행렬 $A=@$, $B=@$, $C=@$에 대하여 $@=kC$를 만족시키는 실수 $k$의 값은?`,
    args: [
      [
        [
          ["k^2", 5],
          [-2, "k^2-2"],
        ],
        [
          [3, 5],
          [-2, 4],
        ],
        [
          [2, 0],
          [0, 1],
        ],
        -1,
        3,
        0,
      ],
      [
        [
          [-6, "k^2+2k-6"],
          ["k^2+4k+3", 2],
        ],
        [
          [3, -2],
          [1, -1],
        ],
        [
          [0, -1],
          [-2, 0],
        ],
        2,
        -5,
        1,
      ],
      [
        [
          ["k^2-2k+2", "k^2+1"],
          [6, -4],
        ],
        [
          [-1, 2],
          [3, -2],
        ],
        [
          [3, -2],
          [0, 0],
        ],
        -2,
        1,
        2,
      ],
      [
        [
          [3, -6],
          ["k^2-2k-4", "k^2-10k+32"],
        ],
        [
          [1, -2],
          [2, -1],
        ],
        [
          [0, 0],
          [1, 2],
        ],
        -3,
        5,
        3,
      ],
      [
        [
          ["k^2+k+3", 3],
          ["k^2+4k+9", -6],
        ],
        [
          [-2, -1],
          [1, 2],
        ],
        [
          [-1, 0],
          [-3, 0],
        ],
        3,
        -3,
        4,
      ],
    ] as [
      A: (string | number)[][],
      B: M,
      C: M,
      p: number,
      k: number,
      under: number,
    ][],
    make(
      A: (string | number)[][],
      B: M,
      C: M,
      p: number,
      k: number,
      under: number,
    ) {
      const expr = comboT([
        [1, "A"],
        [p, "B"],
      ]);
      const left = A.map((r, i) =>
        r.map((t, j) => plus(E(`${t}`), n(p * B[i][j]))),
      );
      const eqs = left.flatMap((r, i) =>
        r.map((s, j) => ({
          i,
          j,
          s: plus(s, times(E("k"), n(C[i][j])), -1),
          text: `${polyT(coeffs(s, "k"))}=${polyT([C[i][j], 0])}`,
        })),
      );
      need(
        eqs.every(({ s }) => num(put(s, "k", k)) === 0),
        "k가 등식을 만족시키지 않습니다.",
      );
      const quads = eqs.filter(({ s }) => degree(s, "k") === 2);
      const flat = eqs.filter(({ s }) => degree(s, "k") < 1);
      need(
        quads.length === 2 && flat.length === 2,
        "이차인 성분 둘과 상수인 성분 둘이어야 합니다.",
      );
      need(
        flat.every(({ i, j }) => C[i][j] === 0),
        "상수인 성분은 양변이 0이어야 합니다.",
      );
      const roots = quads.map(({ s }) => {
        const [qa, qb, qc] = coeffs(s, "k", 2);
        need(qa === 1, "이차항의 계수는 1로 둡니다.");
        const other = -qb - k;
        need(other !== k && other * k === qc, "두 정수 근이 아닙니다.");
        return { qb, qc, other };
      });
      const [o1, o2] = roots.map((r) => r.other);
      need(o1 !== o2, "두 이차방정식의 근이 모두 같습니다.");
      const solveT = (q: (typeof quads)[number], r: (typeof roots)[number]) =>
        `${place(q.i + 1, q.j + 1)} 성분의 등식에서 $${polyT([1, r.qb, r.qc])}=0$, $${factorT(k, r.other)}=0$이므로 $k=${Math.min(k, r.other)}$ 또는 $k=${Math.max(k, r.other)}$이다.`;
      const zeroAt = flat
        .map(({ i, j }) => `${place(i + 1, j + 1)}`)
        .join(", ");
      return {
        branch:
          o1 < k
            ? "첫 이차방정식의 큰 근이 공통인 근"
            : "첫 이차방정식의 작은 근이 공통인 근",
        slots: [mat(A), mat(B), mat(C), expr],
        answer: `$${k}$`,
        steps: [
          `$${expr}=${mat(left.map((r) => r.map((s) => polyT(coeffs(s, "k")))))}$이고, $kC=${mat(C.map((r) => r.map((c) => polyT([c, 0]))))}$이다.`,
          `${zeroAt} 성분은 양변이 모두 $0$이므로 $k$의 값에 관계없이 같다. 나머지 두 성분을 비교하면 $${quads.map((e) => e.text).join("$, $")}$이다.`,
          solveT(quads[0], roots[0]),
          solveT(quads[1], roots[1]),
          `두 이차방정식을 함께 만족시키는 근은 $k=${k}$뿐이고, 이때 네 성분이 모두 같다.`,
          `따라서 $k=${k}$이다.`,
        ],
        wrong: wrongs(
          k,
          [
            [
              o1,
              `${place(quads[0].i + 1, quads[0].j + 1)} 성분의 이차방정식만 풀고, 다른 성분을 확인하지 않은 채 $${o1}$을 골랐다.`,
            ],
            [
              o2,
              `${place(quads[1].i + 1, quads[1].j + 1)} 성분의 이차방정식만 풀고, 다른 성분을 확인하지 않은 채 $${o2}$를 골랐다.`,
            ],
            [
              -k,
              `두 이차식을 인수분해할 때 모두 부호를 반대로 하여 근을 $${-k}$, $${-o1}$과 $${-k}$, $${-o2}$로 구하고 공통인 근 $${-k}$를 골랐다.`,
            ],
            [
              k + o1,
              `${place(quads[0].i + 1, quads[0].j + 1)} 성분의 이차방정식의 두 근 가운데 하나를 고르지 않고 두 근의 합을 답했다.`,
            ],
          ],
          under,
        ),
      };
    },
    check([a, b, c, expr]) {
      const eqs = entryEqs(`${expr}=kC`, {
        A: readM(a),
        B: readM(b),
        C: readM(c),
      }).flat();
      const quad = eqs.find((s) => degree(s, "k") === 2);
      need(!!quad, "이차인 성분이 없습니다.");
      // 이차방정식의 근 가운데 모든 등식을 만족시키는 것
      const [qa, qb] = [2, 1].map((d) => num(coef(quad!, "k", d)));
      const qc = num(put(quad!, "k", 0));
      const D = qb * qb - 4 * qa * qc;
      need(D >= 0, "실근이 없습니다.");
      const found = [
        ...new Set([
          (-qb - Math.sqrt(D)) / (2 * qa),
          (-qb + Math.sqrt(D)) / (2 * qa),
        ]),
      ].filter((r) =>
        eqs.every((s) => Math.abs(num(put(s, "k", exact(r)))) < 1e-9),
      );
      need(found.length === 1, "모든 등식을 만족시키는 k가 하나가 아닙니다.");
      const k = exact(found[0]);
      return res(k, [eq("k", k)]);
    },
  }),
  spec({
    key: "club-two-terms",
    format: "단답형",
    difficulty: "심화하",
    title: "두 학기의 인원을 나타낸 두 행렬",
    ability: "problem_solving",
    plan: "2학기 두 학년의 인원이 같다는 조건으로 빈 칸의 수를 구하고, 두 표의 합의 행렬에서 가장 큰 성분의 자리를 찾아 그 자리의 두 행렬의 차를 구한다.",
    why: "조건으로 모르는 칸을 먼저 정해야 합의 행렬의 가장 큰 자리가 정해지고, 그 자리는 두 표나 차의 행렬의 가장 큰 자리와 달라 합을 직접 구해야 한다.",
    concepts: [3],
    pre: [TABLE, MATRIX, LINEAR],
    idle: {
      slots: [0, 1],
      why: "빈 칸의 수와 두 학기 인원의 합이 가장 큰 자리가 바뀌지 않는 한, 다른 칸의 수는 답에 쓰이지 않는다.",
    },
    prompt: `다음 두 표는 어느 학교의 두 학년이 세 동아리에 가입한 학생 수를 $1$학기와 $2$학기에 조사한 것이고, $2$학기에 세 동아리에 가입한 $1$학년 학생 수의 합과 $2$학년 학생 수의 합은 같다.\n\n$1$학기 $@$\n\n$2$학기 $@$\n\n$1$학기와 $2$학기의 표를 각각 행렬 $A$, $B$로 나타낼 때, 행렬 $A+B$의 성분 가운데 가장 큰 것은 두 학기 동안의 가입 학생 수가 가장 많은 학년과 동아리를 나타낸다. 이 학년과 동아리에서 $2$학기에 가입한 학생 수는 $1$학기보다 몇 명 늘었는지 구하시오.`,
    args: [
      [
        ["독서", "과학", "미술"],
        [
          [6, 12, 6],
          [6, 14, 15],
        ],
        [
          [6, "x", 14],
          [24, 10, 7],
        ],
      ],
      [
        ["방송", "축구", "합창"],
        [
          [5, 12, 8],
          [13, 9, 10],
        ],
        [
          [16, 23, 15],
          [7, 23, "x"],
        ],
      ],
      [
        ["사진", "토론", "요리"],
        [
          [14, 12, 13],
          [11, 9, 20],
        ],
        [
          [9, 19, "x"],
          [16, 22, 10],
        ],
      ],
      [
        ["영화", "수학", "바둑"],
        [
          [12, 20, 5],
          [8, 15, 7],
        ],
        [
          ["x", 14, 20],
          [11, 21, 24],
        ],
      ],
      [
        ["농구", "연극", "코딩"],
        [
          [8, 23, 10],
          [9, 14, 16],
        ],
        [
          [13, 9, 23],
          [11, "x", 12],
        ],
      ],
    ] as [clubs: string[], A: M, B: (number | string)[][]][],
    make(clubs: string[], A: M, Bx: (number | string)[][]) {
      const grades = ["1학년", "2학년"];
      const k0 = Bx.flat().indexOf("x");
      need(k0 >= 0, "빈 칸이 없습니다.");
      const i0 = Math.floor(k0 / 3);
      const known = (r: number) =>
        Bx[r].reduce<number>((s, c) => s + (c === "x" ? 0 : Number(c)), 0);
      const x = known(1 - i0) - known(i0);
      need(x > 0, "빈 칸의 수가 양수가 아닙니다.");
      const B = Bx.map((r) => r.map((c) => (c === "x" ? x : Number(c))));
      const S = combine([
        [1, A],
        [1, B],
      ]);
      const D = combine([
        [1, B],
        [-1, A],
      ]);
      const top = Math.max(...S.flat());
      need(
        S.flat().filter((v) => v === top).length === 1,
        "가장 큰 성분이 하나가 아닙니다.",
      );
      const k = S.flat().indexOf(top);
      const [i, j] = [Math.floor(k / 3), k % 3];
      // 가장 큰 자리가 빈 칸이 아니면, 빈 칸의 합이 바로 다음이어야 x 를 구해야 자리가 정해진다.
      const second = Math.max(...S.flat().filter((_, l) => l !== k));
      need(
        k === k0 || (S.flat()[k0] === second && top - second <= 3),
        "빈 칸의 수가 가장 큰 자리를 정하지 않습니다.",
      );
      // 합을 구하지 않고 한 표나 차의 행렬의 가장 큰 자리를 읽어도 같은 자리가 나오면 막는다.
      for (const Mx of [A, B, D])
        need(
          Mx.flat()[k] < Math.max(...Mx.flat()),
          "합의 가장 큰 자리가 다른 행렬의 가장 큰 자리와 같습니다.",
        );
      const v = D[i][j];
      need(v > 0, "늘어난 수가 양수가 아닙니다.");
      const tab = (Mx: readonly (readonly (number | string)[])[]) =>
        table(
          "학년",
          clubs,
          Mx.map((r, g) => [grades[g], r] as const),
        );
      const sumT = (r: number) => Bx[r].join("+");
      return {
        branch: i === 0 ? "1학년의 동아리" : "2학년의 동아리",
        slots: [tab(A), tab(Bx)],
        answer: `$${v}$`,
        steps: [
          `$2$학기에 가입한 $1$학년 학생 수의 합과 $2$학년 학생 수의 합이 같으므로 $${sumT(0)}=${sumT(1)}$에서 $x=${x}$이다.`,
          `두 표를 행이 학년, 열이 동아리인 행렬로 나타내면 $A=${mat(A)}$, $B=${mat(B)}$이다.`,
          k === k0
            ? `$A+B=${mat(S)}$이고, 가장 큰 성분은 ${place(i + 1, j + 1)} 성분 $${top}$이다.`
            : `$A+B=${mat(S)}$이고, 빈 칸의 자리인 ${place(i0 + 1, (k0 % 3) + 1)} 성분 $${second}$보다 ${place(i + 1, j + 1)} 성분 $${top}$이 커서 가장 큰 성분은 $${top}$이다.`,
          `이 성분은 $${i + 1}$학년의 ${clubs[j]} 동아리에 두 학기 동안 가입한 학생 수이다.`,
          `$B-A=${mat(D)}$의 ${place(i + 1, j + 1)} 성분은 $${B[i][j]}-${A[i][j]}=${v}$이다.`,
          `따라서 구하는 수는 $${v}$이다.`,
        ],
      };
    },
    check([a, b]) {
      const [TA, TB] = [readTable(a), readTable(b)];
      need(
        TA.columns.join() === TB.columns.join() &&
          TA.rows.map((r) => r.name).join() ===
            TB.rows.map((r) => r.name).join(),
        "두 표의 꼴이 다릅니다.",
      );
      need(TB.rows.length === 2, "학년이 둘이 아닙니다.");
      const rowSum = (r: { cells: Sum[] }) =>
        r.cells.reduce((s, c) => plus(s, c), n(0));
      const [x] = solve(
        [plus(rowSum(TB.rows[0]), rowSum(TB.rows[1]), -1)],
        ["x"],
      ).map(rat);
      const [A, B] = [TA, TB].map((T) =>
        T.rows.map((r) => r.cells.map((c) => int(put(c, "x", x)))),
      );
      const S = A.flatMap((r, i) => r.map((v, j) => v + B[i][j]));
      const top = Math.max(...S);
      need(
        S.filter((v) => v === top).length === 1,
        "가장 큰 성분이 하나가 아닙니다.",
      );
      const k = S.indexOf(top);
      const c = A[0].length;
      const v = B[Math.floor(k / c)][k % c] - A[Math.floor(k / c)][k % c];
      return res(v, [eq("x", x), eq("", top)]);
    },
  }),
  spec({
    key: "many-solutions-k",
    format: "단답형",
    difficulty: "심화하",
    title: "실수배의 합으로 나타내는 방법이 무수히 많을 조건",
    ability: "reasoning",
    plan: "성분을 비교한 네 일차방정식이 모두 같은 방정식이 되어야 하므로, 문자가 없는 등식과 문자가 있는 등식이 같은 방정식이 되는 조건을 찾는다.",
    why: "해가 무수히 많다는 조건을 네 등식이 같은 방정식이 되어야 한다는 것으로 바꾸어 읽어야 한다.",
    concepts: [2, 4],
    pre: [MANY, EQUAL],
    prompt: `세 행렬 $A=@$, $B=@$, $C=@$에 대하여 $xA+yB=C$를 만족시키는 실수 $x$, $y$의 순서쌍 $(x, y)$가 무수히 많도록 하는 상수 $k$의 값을 구하시오.`,
    args: [
      [
        [
          [1, -2],
          [3, 1],
        ],
        [
          [-2, 4],
          [-6, "k"],
        ],
        [
          [3, -6],
          [9, 3],
        ],
      ],
      [
        [
          [2, 1],
          [-1, 3],
        ],
        [
          [4, 2],
          [-2, 6],
        ],
        [
          [-2, -1],
          [1, "k"],
        ],
      ],
      [
        [
          [1, 3],
          [-2, 2],
        ],
        [
          ["k", 12],
          [-8, 8],
        ],
        [
          [2, 6],
          [-4, 4],
        ],
      ],
      [
        [
          [-1, 2],
          [1, 4],
        ],
        [
          [3, -6],
          [-3, -12],
        ],
        [
          ["k", -4],
          [-2, -8],
        ],
      ],
      [
        [
          [3, -1],
          [2, 1],
        ],
        [
          [9, -3],
          ["k", 3],
        ],
        [
          [-9, 3],
          [-6, -3],
        ],
      ],
    ] as [A: M, B: (string | number)[][], C: (string | number)[][]][],
    make(A: M, B: (string | number)[][], C: (string | number)[][]) {
      // B=cA, C=dA가 되는 k
      const at = (Mx: (string | number)[][]) =>
        Mx.flat().findIndex((t) => typeof t === "string");
      const inB = at(B) >= 0;
      const ref = (inB ? B : C)
        .flat()
        .findIndex((t, i) => typeof t === "number" && A.flat()[i] !== 0);
      const scale = ((inB ? B : C).flat()[ref] as number) / A.flat()[ref];
      const pos = inB ? at(B) : at(C);
      const k = scale * A.flat()[pos];
      const other = inB ? C : B;
      const s2 = (other.flat()[0] as number) / A.flat()[0];
      need(
        other.flat().every((t, i) => (t as number) === s2 * A.flat()[i]) &&
          (inB ? B : C)
            .flat()
            .every(
              (t, i) => i === pos || (t as number) === scale * A.flat()[i],
            ),
        "실수배가 아닙니다.",
      );
      const [bS, cS] = inB ? [scale, s2] : [s2, scale];
      const lhs = linT([1, bS, 0], "x", "y");
      const lineT = `${lhs}=${cS}`;
      const [pi, pj] = [Math.floor(pos / 2) + 1, (pos % 2) + 1];
      const a0 = A.flat()[pos];
      need(a0 !== 0, "문자가 있는 자리의 A의 성분이 0입니다.");
      const cell = place(pi, pj);
      return {
        branch: inB ? "B에 문자가 있음" : "C에 문자가 있음",
        slots: [mat(A), mat(B), mat(C)],
        answer: `$${k}$`,
        steps: [
          inB
            ? `$C=${cS}A$이고, $B$의 성분 가운데 $k$가 아닌 세 성분은 $A$의 같은 자리의 성분의 $${bS}$배이다.`
            : `$B=${bS}A$이고, $C$의 성분 가운데 $k$가 아닌 세 성분은 $A$의 같은 자리의 성분의 $${cS}$배이다.`,
          `따라서 $k$가 없는 세 성분의 등식은 모두 $${lineT}$와 같은 방정식이다.`,
          inB
            ? `${cell} 성분의 등식은 $${linT([a0, 1, 0], "x", "ky")}=${cS * a0}$이다. $k\\neq ${k}$이면 여기에 $x=${linT([-bS, 0, cS], "y", "z")}$를 넣어 $(k${sgn(-k)})y=0$, 곧 $y=0$이므로 순서쌍은 $(${cS}, 0)$ 하나뿐이다.`
            : `${cell} 성분의 등식은 $${a0}(${lhs})=k$이고, $${lineT}$이므로 이 등식은 $k=${a0}\\times ${wrap(cS)}=${k}$일 때만 성립한다. $k\\neq ${k}$이면 해가 없다.`,
          inB
            ? `$k=${k}$이면 $B=${bS}A$이므로 $xA+yB=C$는 $(${lhs})A=${cS}A$, 곧 $${lineT}$와 같고, 이를 만족시키는 순서쌍 $(x, y)$는 무수히 많다.`
            : `$k=${k}$이면 $C=${cS}A$이므로 $xA+yB=C$는 $(${lhs})A=${cS}A$, 곧 $${lineT}$와 같고, 이를 만족시키는 순서쌍 $(x, y)$는 무수히 많다.`,
          `따라서 $k=${k}$이다.`,
        ],
      };
    },
    check([a, b, c]) {
      const A = readM(a);
      const [B, C] = [readM(b), readM(c)];
      const eqs = entryEqs("xA+yB=C", { A, B, C }).flat();
      // k가 없는 등식 하나가 나타내는 직선 위의 두 점에서 k가 든 등식이 성립하게 하는 k
      const base = eqs.find(
        (s) => !degree(s, "k") && (degree(s, "x") || degree(s, "y")),
      )!;
      const [ax, by] = ["x", "y"].map((L) => num(coef(base, L, 1)));
      const c0 = num(put(put(base, "x", 0), "y", 0));
      const pts =
        by !== 0
          ? [
              [0, -c0 / by],
              [1, -(c0 + ax) / by],
            ]
          : [
              [-c0 / ax, 0],
              [-c0 / ax, 1],
            ];
      const cand = eqs
        .filter((s) => degree(s, "k"))
        .flatMap((s) =>
          pts.map(([x, y]) => put(put(s, "x", exact(x)), "y", exact(y))),
        )
        .filter((s) => degree(s, "k"));
      need(cand.length > 0, "k가 든 등식이 없습니다.");
      const k = rat(solve([cand[0]], ["k"])[0]);
      const out = trySolve(
        eqs.map((s) => put(s, "k", k)),
        ["x", "y"],
      );
      need(out === "many", "해가 무수히 많지 않습니다.");
      return res(int(k));
    },
  }),
  spec({
    key: "formula-params",
    format: "서술형",
    difficulty: "심화하",
    title: "성분의 식에 든 두 상수",
    ability: "problem_solving",
    plan: "성분의 자리마다 i, j의 크기를 비교해 알맞은 식을 골라 성분을 상수로 나타내고, 주어진 행렬과 비교한 두 등식으로 상수를 구한 뒤 나머지 등식을 확인한다.",
    why: "자리마다 두 식 가운데 하나를 골라 행렬로 펼쳐야 하고, 네 등식 가운데 둘로 상수를 구한 뒤 나머지로 확인해야 한다.",
    concepts: [1, 2, 4],
    pre: [SYSTEM, BY_FORMULA],
    prompt: `$2\\times 2$ 행렬 $A$, $B$의 $(i, j)$ 성분을 각각 $a_{ij}$, $b_{ij}$라 하자. $a_{ij}=\\begin{cases} @ & (@) \\\\ @ & (@) \\end{cases}$, $b_{ij}=@$이고 $@=@$일 때, 상수 $s$, $t$의 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      ["si+tj", "i\\le j", "s-t", "i>j", "i-j", "A-2B", 2, -1],
      ["si-tj", "i=j", "s+tj", "i\\ne j", "2i+j", "2A+B", 3, 1],
      ["sij+t", "i\\ge j", "s-ti", "i<j", "i+2j", "2A-B", -1, 4],
      ["si^2+tj", "i\\le j", "2s", "i>j", "j-i", "A+3B", 1, -2],
      ["s(i+j)", "i=j", "ti+s", "i\\ne j", "ij", "3A-B", 2, -3],
    ] as [
      f: string,
      cut: string,
      f2: string,
      cut2: string,
      g: string,
      expr: string,
      p: number,
      q: number,
    ][],
    make(
      f1: string,
      cut: string,
      f2: string,
      cut2: string,
      g: string,
      expr: string,
      p: number,
      q: number,
    ) {
      const e = E(expr);
      const [u, w] = ["A", "B"].map((L) => num(coef(e, L, 1)));
      const first = cutOf(cut);
      need(
        [1, 2].every((i) =>
          [1, 2].every((j) => first(i, j) !== cutOf(cut2)(i, j)),
        ),
        "두 경우가 나뉘지 않습니다.",
      );
      need(
        [1, 2].some((i) => [1, 2].some((j) => !first(i, j))),
        "둘째 식을 쓰는 자리가 없습니다.",
      );
      const f = (i: number, j: number) => (first(i, j) ? f1 : f2);
      const sym = (i: number, j: number) =>
        plus(
          times(
            E(f(i, j).replace(/i/g, `(${i})`).replace(/j/g, `(${j})`)),
            n(u),
          ),
          n(w * num(E(g.replace(/i/g, `(${i})`).replace(/j/g, `(${j})`)))),
        );
      const S = [1, 2].map((i) => [1, 2].map((j) => sym(i, j)));
      const at = (s: Sum, pp: number, qq: number) =>
        num(put(put(s, "s", pp), "t", qq));
      const C = S.map((r) => r.map((s) => at(s, p, q)));
      const eqT = (s: Sum, c: number) => `${linOf(s, ["s", "t"])}=${c}`;
      const eqs = S.flatMap((r, i) => r.map((s, j) => eqT(s, C[i][j])));
      // 연립할 두 등식: 서로 다른 두 식이 되는 첫 쌍
      const flat = S.flat();
      const cf = (s: Sum) => [num(coef(s, "s", 1)), num(coef(s, "t", 1))];
      let pair: [number, number] = [0, 1];
      search: for (let a = 0; a < 4; a++)
        for (let b = a + 1; b < 4; b++) {
          const [[a1, a2], [b1, b2]] = [cf(flat[a]), cf(flat[b])];
          if (a1 * b2 - a2 * b1 !== 0) {
            pair = [a, b];
            break search;
          }
        }
      const [k1, k2] = pair;
      const rest = [0, 1, 2, 3].filter((k) => k !== k1 && k !== k2);
      // 흔한 오류: 실수배의 수가 1이 아닌 행렬의 성분에 그 수를 곱하지 않은 것
      const slipOn = Math.abs(w) !== 1 ? "B" : "A";
      const m = slipOn === "B" ? w : u;
      need(Math.abs(m) !== 1, "곱하는 수를 빠뜨릴 행렬이 없습니다.");
      const forgot = [1, 2].flatMap((i) =>
        [1, 2].map((j) =>
          times(
            E(
              (slipOn === "B" ? g : f(i, j))
                .replace(/i/g, `(${i})`)
                .replace(/j/g, `(${j})`),
            ),
            n(m - Math.sign(m)),
          ),
        ),
      );
      const slipEqs = flat.map((s, k) =>
        eqT(plus(s, forgot[k], -1), C.flat()[k]),
      );
      need(slipEqs.join() !== eqs.join(), "흔한 오류가 같은 등식을 냅니다.");
      const [x1, y1] = [cf(flat[k1]), cf(flat[k2])];
      const c1 = C.flat()[k1] - num(put(put(flat[k1], "s", 0), "t", 0));
      // 흔한 오류: 둘째 식의 상수항을 옮길 때 부호를 바꾸지 않음
      const c2s = C.flat()[k2] + num(put(put(flat[k2], "s", 0), "t", 0));
      const det = x1[0] * y1[1] - x1[1] * y1[0];
      const slipP = (c1 * y1[1] - x1[1] * c2s) / det;
      const slipQ = (x1[0] * c2s - c1 * y1[0]) / det;
      const pairT = (a: number, b: number) => `s=${frT(a)}, t=${frT(b)}`;
      need(slipP !== p || slipQ !== q, "흔한 오류로도 같은 값이 나옵니다.");
      return {
        branch: /ij|\^/.test(f1)
          ? "성분의 식에 차수가 2인 항"
          : "성분의 식이 일차식",
        slots: [f1, cut, f2, cut2, g, expr, mat(C)],
        answer: `$s=${p}$, $t=${q}$`,
        steps: [
          `$a_{ij}$는 ${[1, 2]
            .flatMap((i) => [1, 2].map((j) => [i, j] as const))
            .filter(([i, j]) => first(i, j))
            .map(([i, j]) => place(i, j))
            .join(
              ", ",
            )} 성분에서 $${f1}$, 나머지 자리에서 $${f2}$이므로, 자리마다 알맞은 식과 $b_{ij}$에 $i$, $j$의 값을 넣어 $${expr}$의 성분을 $s$, $t$로 나타낸다.`,
          row(
            `$${expr}=${mat(S.map((r) => r.map((s) => linOf(s, ["s", "t"]))))}$이므로 같은 자리의 성분을 비교하면 $${eqs.join("$, $")}$이다.`,
            `$${expr}$를 $s$, $t$로 나타냈으나 같은 자리의 성분을 비교한 등식을 세우지 못했다.`,
            [
              `$A$, $B$를 각각 먼저 구한 뒤 $${expr}$를 계산해도 같은 등식을 얻는다.`,
              eqs.join("; "),
            ],
            [
              `$${comboT([[m, slipOn]])}$를 구할 때 $${slipOn}$의 성분에 $${Math.abs(m)}$를 곱하지 않았다.`,
              slipEqs.join("; "),
            ],
            eqs.join("; "),
          ),
          row(
            `$${eqs[k1]}$, $${eqs[k2]}$를 연립하여 풀면 $s=${p}$, $t=${q}$이다.`,
            `두 등식을 연립하였으나 $s$, $t$ 가운데 하나만 바르게 구했다.`,
            [
              `정리해도 서로 다른 두 등식이 되는 다른 한 쌍을 골라 연립해도 $s=${p}$, $t=${q}$를 얻는다.`,
              pairT(p, q),
            ],
            [
              `$${eqs[k2]}$에서 상수항을 옮길 때 부호를 바꾸지 않았다.`,
              pairT(slipP, slipQ),
            ],
            pairT(p, q),
          ),
          `$s=${p}$, $t=${q}$를 넣으면 나머지 등식 $${rest.map((k) => eqs[k]).join("$, $")}$도 성립한다.`,
          `따라서 $s=${p}$, $t=${q}$이다.`,
        ],
      };
    },
    check([f1, cut, f2, cut2, g, expr, c]) {
      const C = readM(c);
      const e = E(expr);
      const [u, w] = ["A", "B"].map((L) => num(coef(e, L, 1)));
      const [one, two] = [cutOf(cut), cutOf(cut2)];
      const ent = (t: string, i: number, j: number) =>
        E(t.replace(/i/g, `(${i})`).replace(/j/g, `(${j})`));
      const S = [1, 2].map((i) =>
        [1, 2].map((j) => {
          need(one(i, j) !== two(i, j), "두 경우가 나뉘지 않습니다.");
          const f = one(i, j) ? f1 : f2;
          return plus(times(ent(f, i, j), n(u)), times(ent(g, i, j), n(w)));
        }),
      );
      const eqs = S.flatMap((r, i) => r.map((s, j) => plus(s, C[i][j], -1)));
      const [p, q] = solve(eqs, ["s", "t"]).map(rat);
      return res(
        `$s=${int(p)}$, $t=${int(q)}$`,
        S.flat().map((s) => eq("", s)),
        [eq("s", p), eq("t", q)],
      );
    },
  }),
  spec({
    key: "weighted-scores",
    format: "서술형",
    difficulty: "심화하",
    title: "반영 비율로 합한 성적의 행렬",
    ability: "problem_solving",
    plan: "최종 성적의 행렬을 kA+(1-k)B로 놓고, 한 학생의 두 과목의 차의 절댓값 조건에서 k의 두 값을 구한 뒤, 다른 과목의 두 학생 비교로 한 값을 버리고 묻는 성분을 계산한다.",
    why: "차의 절댓값 조건을 두 경우로 나누어 k의 두 값을 얻고, 다른 성분의 대소 조건에 두 값을 모두 넣어 버릴 값을 골라야 묻는 성분이 정해진다.",
    concepts: [1, 3],
    pre: [TABLE, LINEAR, ABS_EQUATION],
    idle: {
      slots: [0, 1],
      why: "조건과 묻는 성분에 쓰이지 않는 칸의 점수는 답에 쓰이지 않는다.",
    },
    prompt: `다음 두 표는 두 학생 갑, 을의 세 과목의 중간고사 점수와 기말고사 점수를 나타낸 것이다.\n\n중간고사 $@$\n\n기말고사 $@$\n\n두 표를 각각 행렬 $A$, $B$로 나타내고, 최종 성적을 나타내는 행렬을 $kA+(1-k)B$로 정하였다. 학생 갑의 @ 최종 성적과 @ 최종 성적의 차가 $@$점이고, 학생 을의 @ 최종 성적이 학생 갑의 @ 최종 성적보다 @. 학생 @의 @ 최종 성적을 구하고, 그 과정을 서술하시오. (단, $k$는 실수이다.)`,
    args: [
      [
        ["국어", "수학", "영어"],
        [
          [80, 70, 90],
          [60, 85, 75],
        ],
        [
          [90, 80, 70],
          [85, 70, 95],
        ],
        [0, 2],
        [2, 5],
        2,
        [1, 0],
      ],
      [
        ["과학", "사회", "음악"],
        [
          [72, 88, 64],
          [96, 80, 70],
        ],
        [
          [84, 76, 92],
          [60, 90, 85],
        ],
        [0, 2],
        [3, 4],
        1,
        [1, 0],
      ],
      [
        ["국어", "과학", "체육"],
        [
          [65, 90, 80],
          [75, 60, 95],
        ],
        [
          [85, 70, 70],
          [95, 80, 75],
        ],
        [0, 1],
        [1, 5],
        1,
        [1, 0],
      ],
      [
        ["수학", "영어", "미술"],
        [
          [90, 60, 78],
          [70, 84, 66],
        ],
        [
          [60, 90, 93],
          [94, 72, 86],
        ],
        [0, 1],
        [3, 5],
        1,
        [0, 2],
      ],
      [
        ["영어", "사회", "기술"],
        [
          [64, 92, 75],
          [88, 70, 60],
        ],
        [
          [80, 72, 95],
          [68, 90, 85],
        ],
        [1, 2],
        [3, 4],
        1,
        [1, 0],
      ],
    ] as [
      subjects: string[],
      A: M,
      B: M,
      xy: [number, number],
      k: [number, number],
      z: number,
      t: [number, number],
    ][],
    make(
      subjects: string[],
      A: M,
      B: M,
      [X, Y]: [number, number],
      [kn, kd]: [number, number],
      Z: number,
      [ti, tj]: [number, number],
    ) {
      const names = ["갑", "을"];
      const F = (i: number, j: number, k: number) =>
        B[i][j] + k * (A[i][j] - B[i][j]);
      const k1 = kn / kd;
      // 갑의 두 과목의 차: c + mk
      const c = B[0][X] - B[0][Y];
      const m = A[0][X] - B[0][X] - (A[0][Y] - B[0][Y]);
      need(m !== 0, "차가 k에 따라 바뀌지 않습니다.");
      const d = c + m * k1;
      need(Number.isInteger(d) && d > 0, "차가 양의 정수가 아닙니다.");
      const k2 = (-d - c) / m;
      need(k2 > 0 && k2 < 1 && k2 !== k1, "k의 둘째 값이 알맞지 않습니다.");
      // 열 Z 에서 을과 갑의 차: e + hk
      const e = B[1][Z] - B[0][Z];
      const h = A[1][Z] - B[1][Z] - (A[0][Z] - B[0][Z]);
      const G = (k: number) => e + h * k;
      need(
        G(k1) !== 0 && G(k2) !== 0 && G(k1) > 0 !== G(k2) > 0,
        "대소 조건이 k를 가르지 않습니다.",
      );
      const higher = G(k1) > 0;
      const v = F(ti, tj, k1);
      need(Number.isInteger(v), "점수가 정수가 아닙니다.");
      need(A[ti][tj] !== B[ti][tj], "묻는 성분이 k에 따라 바뀌지 않습니다.");
      need(
        tj !== Z && !(ti === 0 && (tj === X || tj === Y)),
        "조건과 묻는 성분이 겹칩니다.",
      );
      const k = frT(k1);
      const kk = frT(k2);
      // 흔한 오류: k를 바르게 구한 뒤 k와 1-k를 바꾸어 곱한 것
      const swapped = F(ti, tj, 1 - k1);
      const tab = (Mx: M) =>
        table(
          "학생",
          subjects,
          Mx.map((r, i) => [names[i], r] as const),
        );
      const lin = (cc: number, mm: number) => linT([mm, 0, cc], "k", "s");
      const [sx, sy, sz] = [subjects[X], subjects[Y], subjects[Z]];
      // 흔한 오류: c 를 옮길 때 부호를 바꾸지 않은 것
      const slipK = [(d + c) / m, (-d + c) / m];
      need(
        slipK.every((s) => s !== k1 && s !== k2),
        "흔한 오류로도 같은 k가 나옵니다.",
      );
      return {
        branch: k1 < k2 ? "작은 k를 남김" : "큰 k를 남김",
        slots: [
          tab(A),
          tab(B),
          sx,
          sy,
          d,
          sz,
          sz,
          higher ? "높다" : "낮다",
          names[ti],
          subjects[tj],
        ],
        answer: `$${v}$`,
        steps: [
          `두 표를 행이 학생, 열이 과목인 행렬로 나타내면 $A=${mat(A)}$, $B=${mat(B)}$이고, 최종 성적의 $(i, j)$ 성분은 $ka_{ij}+(1-k)b_{ij}=b_{ij}+k(a_{ij}-b_{ij})$이다.`,
          row(
            `학생 갑의 ${sx} 최종 성적은 $${lin(B[0][X], A[0][X] - B[0][X])}$, ${sy} 최종 성적은 $${lin(B[0][Y], A[0][Y] - B[0][Y])}$이므로 두 성적의 차는 $|${lin(c, m)}|=${d}$이다. $${lin(c, m)}=${d}$ 또는 $${lin(c, m)}=${-d}$이므로 $k=${k}$ 또는 $k=${kk}$이다.`,
            `두 성적의 차를 $k$의 식으로 나타냈으나 차가 $${d}$인 한 경우만 풀었다.`,
            [
              `${sx} 성적이 큰 경우와 ${sy} 성적이 큰 경우로 나누어 큰 쪽에서 작은 쪽을 빼서 풀어도 $k=${k}$ 또는 $k=${kk}$이다.`,
              `k=${k}; k=${kk}`,
            ],
            [
              `$${c}$를 우변으로 옮길 때 부호를 바꾸지 않아 $k=${frT(slipK[0])}$ 또는 $k=${frT(slipK[1])}$로 구했다.`,
              `k=${frT(slipK[0])}; k=${frT(slipK[1])}`,
            ],
            `k=${k}; k=${kk}`,
          ),
          row(
            `학생 을의 ${sz} 최종 성적에서 학생 갑의 ${sz} 최종 성적을 뺀 값은 $${lin(e, h)}$이다. $k=${k}$이면 이 값이 $${frT(G(k1))}$, $k=${kk}$이면 $${frT(G(k2))}$이므로, 을의 ${sz} 성적이 갑보다 ${higher ? "높은" : "낮은"} 것은 $k=${k}$이고 $k=${kk}$는 버린다.`,
            `학생 을의 ${sz} 최종 성적에서 학생 갑의 ${sz} 최종 성적을 뺀 값을 $${lin(e, h)}$로 나타냈으나 두 $k$의 값에서 그 부호를 확인하지 못했다.`,
            [
              `두 $k$의 값마다 두 학생의 ${sz} 최종 성적을 직접 구해 견주어도 남는 것은 $k=${k}$이다.`,
              `k=${k}`,
            ],
            [`대소를 거꾸로 보아 $k=${kk}$를 남겼다.`, `k=${kk}`],
            `k=${k}`,
          ),
          row(
            `학생 ${names[ti]}의 ${subjects[tj]} 최종 성적은 $${k}\\times ${A[ti][tj]}+${frT(1 - k1)}\\times ${B[ti][tj]}=${v}$이다.`,
            `학생 ${names[ti]}의 ${subjects[tj]} 최종 성적을 $k$를 넣은 식으로 세웠으나 값을 끝까지 계산하지 못했다.`,
            [
              `$${B[ti][tj]}+k(${A[ti][tj]}-${B[ti][tj]})$로 계산해도 $${v}$이다.`,
              v,
            ],
            [
              `$k$를 바르게 구한 뒤 학생 ${names[ti]}의 ${subjects[tj]} 최종 성적을 계산할 때만 $k$와 $1-k$를 바꾸어 곱했다.`,
              swapped,
            ],
            v,
          ),
          `따라서 구하는 최종 성적은 $${v}$점이다.`,
        ],
      };
    },
    check([a, b, sx, sy, d, sz, sz2, word, who2, subject2]) {
      const [TA, TB] = [readTable(a), readTable(b)];
      need(sz === sz2, "견주는 과목이 다릅니다.");
      const F = (name: string, sub: string) => {
        const i = TA.rows.findIndex((r) => r.name === name);
        const j = TA.columns.indexOf(sub);
        need(i >= 0 && j >= 0, "표에 없는 학생이나 과목입니다.");
        const [ta, tb] = [TA.rows[i].cells[j], TB.rows[i].cells[j]];
        return plus(times(E("k"), ta), times(E("1-k"), tb));
      };
      const L = plus(F("갑", sx), F("갑", sy), -1);
      const ks = [1, -1].map(
        (s) => solve([plus(L, times(E(d), n(s)), -1)], ["k"])[0],
      );
      const G = plus(F("을", sz), F("갑", sz), -1);
      const up = word.startsWith("높");
      const keep = ks.filter((k) => {
        const g = num(put(G, "k", rat(k)));
        return up ? g > 0 : g < 0;
      });
      need(keep.length === 1, "조건에 맞는 k가 하나가 아닙니다.");
      const k = rat(keep[0]);
      const v = int(put(F(who2, subject2), "k", k));
      return res(
        v,
        ks.map((x) => eq("k", x)),
        [eq("k", keep[0])],
        [eq("", v)],
      );
    },
  }),
  /* ── 심화중 ── */
  spec({
    key: "abs-equal-entries",
    format: "객관식",
    difficulty: "심화중",
    title: "절댓값이 같은 두 성분과 크기 조건",
    ability: "problem_solving",
    plan: "두 성분의 절댓값이 같다는 조건을 두 성분이 같은 경우와 합이 0인 경우로 나누어 t를 구하고, 다른 두 성분의 크기 조건으로 걸러 더한다.",
    why: "절댓값의 조건을 두 경우로 나누어야 하고, 구한 값마다 크기 조건을 확인해 버릴 값을 골라야 한다.",
    concepts: [1, 3],
    pre: [ABS_EQUATION, INEQUALITY],
    idle: {
      slots: [0, 1],
      why: "크기 조건은 부등식이므로 $(1, 2)$, $(2, 1)$ 성분을 조금 바꾸어도 남길 값과 버릴 값이 그대로일 수 있다.",
    },
    prompt: `두 행렬 $A=@$, $B=@$에 대하여 행렬 $A+tB$의 $(1, 1)$ 성분과 $(2, 2)$ 성분의 절댓값이 같고, $(1, 2)$ 성분이 $(2, 1)$ 성분보다 크도록 하는 모든 실수 $t$의 값의 합은?`,
    args: [
      [
        [
          [1, -3],
          [-4, -9],
        ],
        [
          [3, -2],
          [1, 1],
        ],
        0,
      ],
      [
        [
          [2, -2],
          [-6, -9],
        ],
        [
          [-4, 4],
          [-3, -3],
        ],
        3,
      ],
      [
        [
          [2, 7],
          [-5, -5],
        ],
        [
          [1, -3],
          [1, 2],
        ],
        2,
      ],
      [
        [
          [9, -1],
          [4, -6],
        ],
        [
          [-1, -4],
          [3, 2],
        ],
        0,
      ],
      [
        [
          [-6, 8],
          [5, 3],
        ],
        [
          [-1, 2],
          [-4, -2],
        ],
        4,
      ],
    ] as [A: M, B: M, under: number][],
    make(A: M, B: M, under: number) {
      const [[a11, a12], [a21, a22]] = A;
      const [[b11, b12], [b21, b22]] = B;
      need(
        b11 !== b22 && b11 !== -b22,
        "두 경우 가운데 하나가 정해지지 않습니다.",
      );
      const t1 = (a22 - a11) / (b11 - b22);
      const t2 = -(a11 + a22) / (b11 + b22);
      need(
        Number.isInteger(t1) && Number.isInteger(t2) && t1 !== t2,
        "두 값이 서로 다른 정수가 아닙니다.",
      );
      const gap = (t: number) => a12 + b12 * t - (a21 + b21 * t);
      const ok = (t: number) => gap(t) > 0;
      const S = (ts: readonly number[]) =>
        ts.filter(ok).reduce((s, t) => s + t, 0);
      const v = S([t1, t2]);
      need([t1, t2].some(ok), "조건에 맞는 값이 없습니다.");
      // 크기 조건을 빼도 답이 같으면 조건이 쓰이지 않는다. 한 값은 꼭 버리게 한다.
      need(ok(t1) !== ok(t2), "크기 조건이 버리는 값이 없습니다.");
      need(
        gap(t1) !== 0 && gap(t2) !== 0,
        "크기 조건의 경계에 걸린 값이 있습니다.",
      );
      const p = linT([b11, 0, a11], "t", "s");
      const q = linT([b22, 0, a22], "t", "s");
      const g = linT([b12 - b21, 0, a12 - a21], "t", "s");
      const judge = (t: number) =>
        `$t=${t}$이면 이 값이 $${gap(t)}$${ok(t) ? "이므로 조건에 맞고" : "이므로 버리고"}`;
      // 이항의 부호를 잘못한 값 w 도 크기 조건에 넣어 본다. 남는 값이 없으면 그 설명은 값을 낼 수 없으므로 쓰지 않는다.
      const slip = (
        w: number,
        keep: number,
        eqT: string,
      ): [number, string][] => {
        const surv = [keep, w].filter(ok);
        if (!ok(w) || w === keep) return [];
        return [
          [
            S(surv),
            `${eqT}를 풀 때 이항에서 부호를 잘못하여 $t=${w}$로 구했고, 이 값이 크기 조건에 맞아 ${
              surv.length === 2
                ? `$${keep}+${wrap(w)}=${S(surv)}$로 계산했다.`
                : `남는 값을 $t=${w}$ 하나로 보았다.`
            }`,
          ],
        ];
      };
      const slips = [
        ...slip(-t1, t2, `$${p}=${q}$`),
        ...slip(-t2, t1, `$${p}=-(${q})$`),
      ];
      need(slips.length > 0, "부호를 잘못한 값이 크기 조건에 남지 않습니다.");
      // 두 식을 모두 이항에서 부호를 잘못하고 크기 조건으로 거른 값
      const both = [-t1, -t2].filter(ok);
      const bothSlip: [number, string][] = both.length
        ? [
            [
              S(both),
              `두 등식을 모두 풀 때 이항에서 부호를 잘못하여 $t=${-t1}$, $t=${-t2}$로 구했고, 크기 조건에 맞는 ${both.map((t) => `$t=${t}$`).join(", ")}${both.length === 2 ? `의 합 $${S(both)}$` : ""}를 답했다.`,
            ],
          ]
        : [];
      return {
        branch: ok(t1)
          ? "두 성분의 합이 0인 경우의 값을 버림"
          : "두 성분이 같은 경우의 값을 버림",
        slots: [mat(A), mat(B)],
        answer: `$${v}$`,
        steps: [
          `$A+tB$의 $(1, 1)$ 성분은 $${p}$, $(2, 2)$ 성분은 $${q}$이다.`,
          `절댓값이 같으므로 $${p}=${q}$ 또는 $${p}=-(${q})$이고, 각각 풀면 $t=${t1}$ 또는 $t=${t2}$이다.`,
          `$(1, 2)$ 성분에서 $(2, 1)$ 성분을 뺀 값은 $${g}$이고, 이 값이 양수여야 한다.`,
          `${judge(t1)}, ${judge(t2)
            .replace(/맞고$/, "맞는다.")
            .replace(/버리고$/, "버린다.")}`,
          `따라서 구하는 합은 $${v}$이다.`,
        ],
        wrong: wrongs(
          v,
          [
            [
              t1 + t2,
              "$(1, 2)$ 성분이 $(2, 1)$ 성분보다 큰지 확인하지 않고 두 값을 모두 더했다.",
            ],
            [
              t1,
              ok(t1)
                ? "절댓값이 같은 경우를 두 성분이 같은 경우만 생각했다."
                : "두 성분이 같은 경우만 생각하고, 크기 조건을 확인하지 않았다.",
            ],
            [
              t2,
              ok(t2)
                ? "절댓값이 같은 경우를 두 성분의 합이 $0$인 경우만 생각했다."
                : "두 성분의 합이 $0$인 경우만 생각하고, 크기 조건을 확인하지 않았다.",
            ],
            ...slips,
            ...bothSlip,
            [
              t1 - t2,
              `$${p}=-(${q})$를 풀 때 이항에서 부호를 잘못하여 $t=${-t2}$로 구하고, 크기 조건도 확인하지 않았다.`,
            ],
            [
              t2 - t1,
              `$${p}=${q}$를 풀 때 이항에서 부호를 잘못하여 $t=${-t1}$로 구하고, 크기 조건도 확인하지 않았다.`,
            ],
          ],
          under,
        ),
      };
    },
    check([a, b]) {
      const [A, B] = [readM(a), readM(b)].map(ints);
      const lin = (i: number, j: number) => [A[i][j], B[i][j]] as const;
      const [p, q, r, s] = [lin(0, 0), lin(1, 1), lin(0, 1), lin(1, 0)];
      // |p| = |q| 는 p - q = 0 또는 p + q = 0 이다.
      const roots = [
        [p[0] - q[0], p[1] - q[1]],
        [p[0] + q[0], p[1] + q[1]],
      ]
        .filter(([, d]) => d !== 0)
        .map(([c, d]) => -c / d);
      const ts = [...new Set(roots)].filter(
        (t) => r[0] + r[1] * t > s[0] + s[1] * t,
      );
      need(ts.length > 0, "조건에 맞는 t가 없습니다.");
      const v = ts.reduce((x, t) => x + t, 0);
      return res(exact(v), [eq("", exact(v))]);
    },
  }),
  spec({
    key: "pair-system-statements",
    format: "객관식",
    difficulty: "심화중",
    title: "합과 차가 주어진 두 행렬에 대한 세 진술",
    ability: "reasoning",
    plan: "두 등식을 더해 X를 k로 나타낸 뒤, 성분의 합, X=Y가 될 조건, 성분이 모두 양수가 될 조건을 각각 따진다.",
    why: "먼저 X를 k의 식으로 구해야 하고, ㄴ은 X-Y가 영행렬이 되는 같은 k가 있는지, ㄷ은 네 부등식을 함께 만족시키는 정수를 세어야 한다.",
    concepts: [3, 4],
    pre: [SYSTEM, INEQUALITY],
    idle: {
      slots: [0, 2, 3, 4],
      why: "옳지 않은 진술에 적힌 값은 다른 틀린 값으로 바꾸어도 옳지 않고, ㄷ의 부등식 가운데 경계를 정하지 않는 것은 X+Y의 성분을 조금 바꾸어도 개수가 그대로이다.",
    },
    prompt: `두 행렬 $X$, $Y$가 $X+Y=@$, $X-Y=@$를 만족시킬 때, <보기>에서 옳은 것만을 있는 대로 고른 것은? (단, $k$는 실수이다.)\n\n<보기>\nㄱ. $k=@$일 때, 행렬 $X$의 모든 성분의 합은 $@$이다.\nㄴ. $X=Y$가 되도록 하는 실수 $k$가 존재한다.\nㄷ. 행렬 $X$의 모든 성분이 양수가 되도록 하는 정수 $k$의 개수는 $@$이다.`,
    args: [
      // P = X+Y, Q0, Q1 (X-Y = Q0 + kQ1), k0, 진술의 참 거짓, 정답의 자리
      [
        [
          [3, 5],
          [-2, 3],
        ],
        [
          [-1, 1],
          [-2, 0],
        ],
        [
          [1, -1],
          [2, 1],
        ],
        3,
        [true, false, false],
        1,
      ],
      [
        [
          [-4, 1],
          [7, 1],
        ],
        [
          [4, 2],
          [-2, 2],
        ],
        [
          [2, 1],
          [-1, 1],
        ],
        1,
        [false, true, false],
        2,
      ],
      [
        [
          [1, 8],
          [3, 15],
        ],
        [
          [3, -6],
          [-2, -9],
        ],
        [
          [-1, 2],
          [1, 3],
        ],
        1,
        [true, false, true],
        3,
      ],
      [
        [
          [4, 8],
          [6, 2],
        ],
        [
          [-1, 2],
          [-3, -1],
        ],
        [
          [1, -2],
          [3, 1],
        ],
        1,
        [false, true, true],
        4,
      ],
      [
        [
          [0, 4],
          [1, 7],
        ],
        [
          [2, -1],
          [1, -2],
        ],
        [
          [2, -1],
          [1, -2],
        ],
        2,
        [true, true, true],
        5,
      ],
    ] as [
      P: M,
      Q0: M,
      Q1: M,
      k0: number,
      truth: [boolean, boolean, boolean],
      place: number,
    ][],
    make(
      P: M,
      Q0: M,
      Q1: M,
      k0: number,
      [t1, t2, t3]: [boolean, boolean, boolean],
      slot: number,
    ) {
      const Q = Q0.map((r, i) =>
        r.map((c, j) => linT([Q1[i][j], 0, c], "k", "s")),
      );
      const U = combine([
        [1, P],
        [1, Q0],
      ]);
      // X = (U + kQ1)/2
      const X = U.map((r, i) =>
        r.map((u, j) =>
          Q1[i][j] % 2 === 0 && u % 2 === 0
            ? linT([Q1[i][j] / 2, 0, u / 2], "k", "s")
            : `\\frac{${linT([Q1[i][j], 0, u], "k", "s")}}{2}`,
        ),
      );
      // ㄱ
      const Xk = U.map((r, i) => r.map((u, j) => (u + Q1[i][j] * k0) / 2));
      const s1 = sum(Xk.flat());
      const slip1 = 2 * s1;
      need(Number.isInteger(s1), "ㄱ의 합이 정수가 아닙니다.");
      // ㄴ: Q0 + kQ1 = O
      const roots = Q0.flatMap((r, i) =>
        r.map((c, j) => (Q1[i][j] === 0 ? NaN : -c / Q1[i][j])),
      );
      const real = roots.every((x) => x === roots[0]);
      need(real === t2, "ㄴ의 참 거짓이 맞지 않습니다.");
      const k11 = roots[0];
      const bad = roots.findIndex((x) => x !== k11);
      const slipK = -k11;
      // ㄷ: U + kQ1 > 0
      let lo = -Infinity;
      let hi = Infinity;
      U.flat().forEach((u, idx) => {
        const v = Q1.flat()[idx];
        need(v !== 0, "k가 없는 성분이 있습니다.");
        if (v > 0) lo = Math.max(lo, -u / v);
        else hi = Math.min(hi, -u / v);
      });
      need(
        Number.isFinite(lo) && Number.isFinite(hi) && lo < hi,
        "범위가 없습니다.",
      );
      const count = (closed: boolean) => {
        let c = 0;
        for (let k = Math.floor(lo) - 1; k <= Math.ceil(hi) + 1; k++)
          if (closed ? k >= lo && k <= hi : k > lo && k < hi) c++;
        return c;
      };
      const n3 = count(false);
      const slip3 = count(true);
      need(slip3 !== n3, "경계가 정수가 아닙니다.");
      const ineqs = U.flatMap((r, i) =>
        r.map((u, j) => `$${linT([Q1[i][j], 0, u], "k", "s")}>0$`),
      );
      const claims: [string, boolean, string, string][] = [
        [
          "",
          t1,
          `$k=${k0}$이면 $X=${mat(Xk.map((r) => r.map(frT)))}$이므로 모든 성분의 합은 $${frT(s1)}$이다.`,
          `ㄱ에서 $X+Y$와 $X-Y$를 더한 뒤 $2$로 나누지 않아 합을 $${frT(slip1)}$로 구하고 ${t1 ? "옳지 않다고" : "옳다고"} 판단했다.`,
        ],
        [
          "",
          t2,
          t2
            ? `$X=Y$는 $X-Y=O$와 같고, $X-Y$의 네 성분이 모두 $k=${k11}$일 때 $0$이므로 그런 $k$가 존재한다.`
            : `$X=Y$는 $X-Y=O$와 같은데, $(1, 1)$ 성분에서 $k=${frT(k11)}$이어야 하지만 이때 ${place(Math.floor(bad / 2) + 1, (bad % 2) + 1)} 성분이 $0$이 아니다.`,
          t2
            ? `ㄴ에서 $${Q[0][0]}=0$을 풀 때 부호를 잘못하여 $k=${frT(slipK)}$로 구하고, 이때 성분이 $0$이 아니어서 옳지 않다고 판단했다.`
            : `ㄴ에서 $(1, 1)$ 성분만 비교하여 $k=${frT(k11)}$를 얻고 나머지 성분을 확인하지 않아 옳다고 판단했다.`,
        ],
        [
          "",
          t3,
          `$X$의 성분이 모두 양수이려면 ${ineqs.join(", ")}이어야 하므로 $${frT(lo)}<k<${frT(hi)}$이고, 이를 만족시키는 정수 $k$는 $${n3}$개이다.`,
          `ㄷ에서 부등식에 등호를 넣어 경계의 정수까지 세어 $${slip3}$개로 구하고 ${t3 ? "옳지 않다고" : "옳다고"} 판단했다.`,
        ],
      ];
      const { answer, wrong } = boxed(claims, slot);
      return {
        branch: t2 ? "X=Y가 되는 k가 있음" : "X=Y가 되는 k가 없음",
        slots: [mat(P), mat(Q), k0, frT(t1 ? s1 : slip1), t3 ? n3 : slip3],
        answer,
        steps: [
          `두 등식을 더하면 $2X=${mat(U.map((r, i) => r.map((u, j) => linT([Q1[i][j], 0, u], "k", "s"))))}$이므로 $X=${mat(X)}$이다.`,
          ...claims.map(
            (c, i) =>
              `${"ㄱㄴㄷ"[i]}. ${c[2]} 그러므로 ${"ㄱㄴㄷ"[i]}은 ${c[1] ? "옳다" : "옳지 않다"}.`,
          ),
          `옳은 것은 ${answer}이다.`,
        ],
        wrong,
      };
    },
    check([p, q, k0, s, nT]) {
      const P = readM(p);
      const Q = readM(q);
      const X = P.map((r, i) =>
        r.map((c, j) => times(plus(c, Q[i][j]), n(1, 2))),
      );
      const at = (k: number) => X.flat().map((x) => num(put(x, "k", exact(k))));
      const g = Math.abs(sum(at(num(E(`${k0}`)))) - num(E(`${s}`))) < 1e-9;
      const sol = trySolve(Q.flat(), ["k"]);
      const nn = sol !== "none";
      let c = 0;
      for (let k = -60; k <= 60; k++) if (at(k).every((x) => x > 0)) c++;
      const d = c === int(E(`${nT}`));
      return res(
        ["ㄱ", "ㄴ", "ㄷ"].filter((_t, i) => [g, nn, d][i]).join(", "),
        [eq("", exact(c))],
      );
    },
  }),
  spec({
    key: "largest-entry-minimum",
    format: "단답형",
    difficulty: "심화중",
    title: "실수배의 합의 가장 큰 성분이 가장 작아질 때",
    ability: "problem_solving",
    plan: "성분마다 t의 일차식으로 나타내고, t가 커질 때 커지는 성분과 작아지는 성분 가운데 가장 큰 것을 찾아 두 값이 만나는 곳 또는 범위의 끝에서 최솟값을 찾는다.",
    why: "가장 큰 성분이 t에 따라 바뀌므로 어느 성분이 가장 큰지 범위를 나누어 판단하고, 그 최솟값이 어디에서 생기는지 따져야 한다.",
    concepts: [1, 3],
    pre: [LINEAR, RANGE_EXTREME],
    idle: {
      slots: [0, 1],
      why: "가장 큰 값을 이루지 않는 두 성분은 조금 바꾸어도 가장 큰 값보다 작게 남으므로 답에 쓰이지 않는다.",
    },
    prompt: `두 행렬 $A=@$, $B=@$와 $0\\leq t\\leq 1$인 실수 $t$에 대하여 행렬 $(1-t)A+tB$의 성분 가운데 가장 큰 값을 $f(t)$라 하자. $f(t)$의 최솟값을 구하시오.`,
    args: [
      [
        [
          [1, 7],
          [2, 3],
        ],
        [
          [7, 4],
          [-1, 4],
        ],
      ],
      [
        [
          [-2, 4],
          [6, 1],
        ],
        [
          [8, -4],
          [0, 2],
        ],
      ],
      [
        [
          [1, 0],
          [-3, 4],
        ],
        [
          [3, 5],
          [1, 2],
        ],
      ],
      [
        [
          [7, 5],
          [9, 2],
        ],
        [
          [-3, 8],
          [6, 4],
        ],
      ],
      [
        [
          [-2, 2],
          [-2, 7],
        ],
        [
          [-3, 9],
          [-4, 4],
        ],
      ],
    ] as [A: M, B: M][],
    make(A: M, B: M) {
      const L = A.flatMap((r, i) =>
        r.map((a, j) => ({ i, j, a, d: B[i][j] - a })),
      );
      const ev = (l: (typeof L)[number], t: number) => l.a + l.d * t;
      const f = (t: number) => Math.max(...L.map((l) => ev(l, t)));
      const cand = [0, 1];
      for (const l1 of L)
        for (const l2 of L)
          if (l1.d !== l2.d) {
            const t = (l2.a - l1.a) / (l1.d - l2.d);
            if (t > 0 && t < 1) cand.push(t);
          }
      const best = Math.min(...cand.map(f));
      const at = [...new Set(cand.filter((t) => Math.abs(f(t) - best) < 1e-9))];
      need(at.length === 1, "가장 작은 값이 한 곳에서만 생기지 않습니다.");
      const t0 = at[0];
      const top = L.filter((l) => Math.abs(ev(l, t0) - best) < 1e-9);
      const lT = (l: (typeof L)[number]) => linT([l.d, 0, l.a], "t", "s");
      const cell = (l: (typeof L)[number]) => place(l.i + 1, l.j + 1);
      const P = A.map((r, i) => r.map((_, j) => lT(L[i * 2 + j])));
      const others = L.filter((l) => !top.includes(l));
      // 범위의 끝에서 최소이면 끝값만 대어 보아도 답이 나온다. 두 성분이 범위 안에서 만나게 한다.
      need(t0 > 0 && t0 < 1, "범위의 끝에서 최소입니다.");
      const g = top.find((l) => l.d > 0);
      const h = top.find((l) => l.d < 0);
      need(top.length === 2 && !!g && !!h, "만나는 두 성분이 맞지 않습니다.");
      const steps = [
        `$(1-t)A+tB=${mat(P)}$이다.`,
        `$t$가 커질수록 커지는 ${cell(g!)} 성분 $${lT(g!)}$와 작아지는 ${cell(h!)} 성분 $${lT(h!)}$는 $${lT(g!)}=${lT(h!)}$에서 $t=${frT(t0)}$일 때 만나고, 그 값은 $${frT(best)}$이다.`,
        `$t=${frT(t0)}$일 때 나머지 성분은 ${others.map((l) => `$${frT(ev(l, t0))}$`).join(", ")}이고, 모두 $${frT(best)}$보다 작으므로 $f\\left(${frT(t0)}\\right)=${frT(best)}$이다.`,
        `$0\\leq t\\leq ${frT(t0)}$이면 ${cell(h!)} 성분이 $${frT(best)}$ 이상이고, $${frT(t0)}\\leq t\\leq 1$이면 ${cell(g!)} 성분이 $${frT(best)}$ 이상이므로 $f(t)\\geq ${frT(best)}$이다.`,
        `따라서 $f(t)$의 최솟값은 $${frT(best)}$이다.`,
      ];
      return {
        branch: Number.isInteger(best)
          ? "만나는 곳의 값이 정수"
          : "만나는 곳의 값이 분수",
        slots: [mat(A), mat(B)],
        answer: `$${frT(best)}$`,
        steps,
      };
    },
    check([a, b]) {
      const [A, B] = [readM(a), readM(b)].map(ints);
      const lines = A.flatMap((r, i) => r.map((v, j) => [v, B[i][j] - v]));
      const f = (t: number) => Math.max(...lines.map(([p, q]) => p + q * t));
      // 가장 큰 값은 아래로 볼록한 꺾은선이므로 꺾이는 곳과 끝에서 가장 작다.
      const ts = [0, 1];
      for (const [p1, q1] of lines)
        for (const [p2, q2] of lines)
          if (q1 !== q2) ts.push((p2 - p1) / (q1 - q2));
      const best = Math.min(...ts.filter((t) => t >= 0 && t <= 1).map(f));
      return res(exact(best), [eq("", exact(best))]);
    },
  }),
  spec({
    key: "natural-split-count",
    format: "단답형",
    difficulty: "심화중",
    title: "합이 주어진 두 행렬을 자연수 성분으로 나누는 방법",
    ability: "problem_solving",
    plan: "성분마다 X의 성분을 x라 하고 Y의 성분을 a-x로 나타내어 두 조건에서 x의 범위를 구한 뒤, 네 성분의 개수를 곱한다.",
    why: "두 조건을 성분마다의 부등식으로 바꾸어 x의 범위를 정하고, 네 성분이 서로 영향을 주지 않으므로 곱의 법칙으로 세어야 한다.",
    concepts: [3, 4],
    pre: [PRODUCT_RULE, INEQUALITY],
    idle: {
      slots: [0],
      why: "성분마다 고를 수 있는 x의 개수는 경계를 넘을 때만 바뀌므로, A의 성분을 1만큼 바꾸어도 개수가 같은 자리가 있다.",
    },
    prompt: `행렬 $A=@$에 대하여 두 행렬 $X$, $Y$가 다음 조건을 만족시킬 때, 행렬 $X$의 개수를 구하시오.\n\n(가) $X+Y=A$\n(나) $X$, $Y$의 성분은 모두 자연수이다.\n(다) 행렬 $@$의 성분은 모두 양수이다.`,
    args: [
      [
        [
          [6, 5],
          [8, 7],
        ],
        1,
      ],
      [
        [
          [9, 6],
          [7, 10],
        ],
        2,
      ],
      [
        [
          [5, 8],
          [6, 9],
        ],
        1,
      ],
      [
        [
          [10, 7],
          [9, 8],
        ],
        3,
        2,
      ],
      [
        [
          [8, 6],
          [12, 9],
        ],
        3,
      ],
    ] as [A: M, c: number, p?: number][],
    make(A: M, c: number, p = 1) {
      const expr = `${p === 1 ? "" : p}X-${c === 1 ? "" : c}Y`;
      const cells = A.flatMap((r, i) =>
        r.map((a, j) => {
          const lo = Math.floor((c * a) / (c + p)) + 1;
          const hi = a - 1;
          return { i, j, a, lo, hi, n: hi - lo + 1 };
        }),
      );
      need(
        cells.every((x) => x.n >= 1),
        "어느 성분도 고를 수 없는 자리가 있습니다.",
      );
      need(
        cells.some((x) => (c * x.a) % (c + p) === 0) &&
          cells.some((x) => (c * x.a) % (c + p) !== 0),
        "경계가 정수인 성분과 아닌 성분이 함께 있어야 합니다.",
      );
      const v = cells.reduce((s, x) => s * x.n, 1);
      const bound = (a: number) => frT((c * a) / (c + p));
      return {
        branch:
          c === 1 && p === 1
            ? "두 행렬의 차의 조건"
            : p === 1
              ? "실수배한 행렬과의 차의 조건"
              : "두 행렬을 모두 실수배한 차의 조건",
        slots: [mat(A), expr],
        answer: `$${v}$`,
        steps: [
          `$X$, $Y$의 $(i, j)$ 성분을 각각 $x_{ij}$, $y_{ij}$라 하고 $A$의 $(i, j)$ 성분을 $a_{ij}$라 하면 (가)에서 $y_{ij}=a_{ij}-x_{ij}$이다.`,
          `(나)에서 $x_{ij}\\geq 1$, $a_{ij}-x_{ij}\\geq 1$이므로 $1\\leq x_{ij}\\leq a_{ij}-1$이다.`,
          `(다)에서 $${p === 1 ? "" : p}x_{ij}-${c === 1 ? "" : c}(a_{ij}-x_{ij})>0$, 곧 $x_{ij}>\\frac{${c === 1 ? "" : c}a_{ij}}{${c + p}}$이다.`,
          `따라서 ${cells
            .map(
              (x) =>
                `$x_{${x.i + 1}${x.j + 1}}$는 $${bound(x.a)}<x_{${x.i + 1}${x.j + 1}}\\leq ${x.hi}$인 자연수 $${x.n}$개`,
            )
            .join(", ")}이다.`,
          `네 성분은 서로 영향을 주지 않고 따로 정해지므로 곱의 법칙에 따라 행렬 $X$의 개수는 $${cells.map((x) => x.n).join("\\times ")}=${v}$이다.`,
        ],
      };
    },
    check([a, expr]) {
      const A = ints(readM(a));
      const c = num(coef(E(expr), "Y", 1)) * -1;
      const p = num(coef(E(expr), "X", 1));
      // 성분마다 x를 하나씩 대어 본다.
      const ways = A.flat().map((s) => {
        let k = 0;
        for (let x = 1; x < s; x++) if (p * x - c * (s - x) > 0) k++;
        return k;
      });
      const v = ways.reduce((p, k) => p * k, 1);
      return res(v, [eq("", v)]);
    },
  }),
  spec({
    key: "quadratic-entries-system",
    format: "서술형",
    difficulty: "심화중",
    title: "이차식이 든 성분과 일차식이 든 성분의 연립",
    ability: "problem_solving",
    plan: "같은 자리의 성분을 비교해 x만의 이차방정식으로 x의 후보 둘을 구하고, 일차식의 등식으로 짝이 되는 y를 구한 뒤 나머지 성분의 등식으로 한 쌍을 버린다.",
    why: "이차방정식의 두 근마다 y를 따로 구해야 하고, 남은 성분의 등식으로 맞지 않는 쌍을 골라 버려야 한다.",
    concepts: [1, 2, 3],
    pre: [FACTOR, SYSTEM],
    prompt: `두 행렬 $A=@$, $B=@$에 대하여 $@=@$를 만족시키는 실수 $x$, $y$의 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [
        [
          ["x^2+x", "x-y"],
          ["xy", 4],
        ],
        [
          [1, 2],
          [-1, 1],
        ],
        2,
        [2, -1],
      ],
      [
        [
          ["y^2+y", "x^2-2x"],
          [3, "2x+y"],
        ],
        [
          [2, -1],
          [1, -3],
        ],
        -1,
        [-1, 4],
      ],
      [
        [
          ["3x-y", "xy"],
          ["x^2+4x", -2],
        ],
        [
          [1, 0],
          [2, -1],
        ],
        -3,
        [-1, 2],
      ],
      [
        [
          ["x^2-3x", "3x+y"],
          ["xy", "y^2-2y"],
        ],
        [
          [3, -1],
          [2, 1],
        ],
        1,
        [1, 6],
      ],
      [
        [
          [2, "x^2-x"],
          ["2x+y", "xy+x"],
        ],
        [
          [-1, 2],
          [3, 1],
        ],
        2,
        [3, 1],
      ],
    ] as [A: (string | number)[][], B: M, p: number, sol: [number, number]][],
    make(
      A: (string | number)[][],
      B: M,
      p: number,
      [x0, y0]: [number, number],
    ) {
      const expr = comboT([
        [1, "A"],
        [p, "B"],
      ]);
      const L = A.map((r, i) =>
        r.map((t, j) => plus(E(`${t}`), n(p * B[i][j]))),
      );
      const at = (s: Sum, x: number, y: number) =>
        num(put(put(s, "x", exact(x)), "y", exact(y)));
      const C = L.map((r) => r.map((s) => at(s, x0, y0)));
      need(C.flat().every(Number.isInteger), "C의 성분이 정수가 아닙니다.");
      const cells = L.flatMap((r, i) =>
        r.map((s, j) => ({ i, j, s, z: plus(s, n(C[i][j]), -1) })),
      );
      const isLin = (s: Sum) =>
        degree(s, "x") <= 1 &&
        degree(s, "y") === 1 &&
        num(coef(coef(s, "x", 1), "y", 1)) === 0;
      const qx = cells.filter(
        ({ s }) => degree(s, "x") === 2 && degree(s, "y") === 0,
      );
      const lin = cells.filter(({ s }) => isLin(s));
      need(
        qx.length === 1 && lin.length === 1,
        "x의 이차식 성분과 일차식 성분이 하나씩이어야 합니다.",
      );
      const [Q] = qx;
      const [Ln] = lin;
      const [qa, qb, qc] = coeffs(Q.z, "x", 2);
      need(qa === 1, "이차항의 계수는 1로 둡니다.");
      const x1 = -qb - x0;
      need(x1 !== x0 && x1 * x0 === qc, "두 정수 근이 아닙니다.");
      // 일차식 성분: cx x + cy y + c0 = 0
      const cx = num(coef(coef(Ln.z, "x", 1), "y", 0));
      const cy = num(coef(coef(Ln.z, "x", 0), "y", 1));
      const c0 = num(coef(coef(Ln.z, "x", 0), "y", 0));
      const yOf = (x: number) => -(cx * x + c0) / cy;
      need(yOf(x0) === y0, "일차식 성분이 맞지 않습니다.");
      const y1 = yOf(x1);
      const rest = cells.filter(
        (c) => c !== Q && c !== Ln && degree(c.s, "x") + degree(c.s, "y") > 0,
      );
      const cut = rest.find((c) => at(c.z, x1, y1) !== 0);
      need(!!cut, "다른 쌍을 버리는 성분이 없습니다.");
      const pass = rest.filter((c) => c !== cut && at(c.z, x1, y1) === 0);
      const consts = cells.filter(
        (c) => !(degree(c.s, "x") > 0 || degree(c.s, "y") > 0),
      );
      const T = (s: Sum) => polyXY(s);
      const pairT = (x: number, y: number) => `x=${frT(x)}, y=${frT(y)}`;
      const [lo, hi] = [x0, x1].sort((a, b) => a - b);
      // 흔한 오류: pB를 더할 때 부호를 반대로 한 것
      const slipL = A.map((r, i) =>
        r.map((t, j) => plus(E(`${t}`), n(-p * B[i][j]))),
      );
      const varies = (s: Sum) => degree(s, "x") + degree(s, "y") > 0;
      const slipEqs = slipL.flatMap((r, i) =>
        r.flatMap((s, j) => (varies(s) ? [`${T(s)}=${C[i][j]}`] : [])),
      );
      const eqs = L.flatMap((r, i) =>
        r.flatMap((s, j) => (varies(s) ? [`${T(s)}=${C[i][j]}`] : [])),
      );
      need(slipEqs.join() !== eqs.join(), "흔한 오류가 같은 등식을 냅니다.");
      const cutT = (x: number, y: number) =>
        `$x=${frT(x)}$, $y=${frT(y)}$이면 ${place(cut!.i + 1, cut!.j + 1)} 성분이 $${frT(at(cut!.s, x, y))}$`;
      const linT2 = `${T(Ln.s)}=${C[Ln.i][Ln.j]}`;
      const yT = `y=${linT([-cx / cy, 0, -c0 / cy], "x", "s")}`;
      need(
        Number.isInteger(cx / cy) && Number.isInteger(c0 / cy),
        "y를 정수 계수의 식으로 쓸 수 없습니다.",
      );
      return {
        branch:
          degree(cut!.s, "x") === 0
            ? "y의 이차식 성분으로 거름"
            : "x, y의 곱이 든 성분으로 거름",
        slots: [mat(A), mat(B), expr, mat(C)],
        answer: `$x=${x0}$, $y=${frT(y0)}$`,
        steps: [
          row(
            `$${expr}=${mat(L.map((r) => r.map(T)))}$이므로 ${consts.length ? `${consts.map((c) => place(c.i + 1, c.j + 1)).join(", ")} 성분은 양변이 같고, 나머지 ` : ""}같은 자리의 성분을 비교하면 $${eqs.join("$, $")}$이다.`,
            `$${expr}$를 계산했으나 같은 자리의 성분을 비교한 등식을 세우지 못했다.`,
            [
              `$${comboT([[p, "B"]])}$의 성분을 우변으로 옮겨 $A$의 성분과 바로 비교해도 같은 등식을 얻는다.`,
              eqs.join("; "),
            ],
            [
              `$${comboT([[p, "B"]])}$를 더할 때 부호를 반대로 하여 성분을 비교했다.`,
              slipEqs.join("; "),
            ],
            eqs.join("; "),
          ),
          row(
            `${place(Q.i + 1, Q.j + 1)} 성분의 등식에서 $${polyT([1, qb, qc], "x")}=0$, $${factorT(x0, x1, "x")}=0$이므로 $x=${lo}$ 또는 $x=${hi}$이다.`,
            `${place(Q.i + 1, Q.j + 1)} 성분의 이차방정식을 세웠으나 근을 하나만 구했다.`,
            [
              `근의 공식으로 풀어도 $x=${lo}$ 또는 $x=${hi}$이다.`,
              `${lo},${hi}`,
            ],
            [
              `인수분해에서 부호를 반대로 하여 $x=${-hi}$ 또는 $x=${-lo}$로 구했다.`,
              `${-hi},${-lo}`,
            ],
            `${lo},${hi}`,
          ),
          `${place(Ln.i + 1, Ln.j + 1)} 성분의 등식 $${linT2}$에서 $${yT}$이므로 $x=${x0}$이면 $y=${frT(y0)}$, $x=${x1}$이면 $y=${frT(y1)}$이다.`,
          row(
            `${place(cut!.i + 1, cut!.j + 1)} 성분은 $${T(cut!.s)}=${C[cut!.i][cut!.j]}$이어야 하는데, ${cutT(x1, y1)}이므로 이 쌍은 버리고, ${cutT(x0, y0)}이므로 맞는다.`,
            `두 쌍을 구했으나 남은 성분의 등식에 넣어 버릴 쌍을 골라내지 못했다.`,
            [
              `두 쌍을 처음 식 $${expr}$에 각각 넣어 $${mat(C)}$와 같은지 성분을 모두 비교해도 $x=${frT(x1)}$, $y=${frT(y1)}$인 쌍을 버린다.`,
              pairT(x0, y0),
            ],
            [
              `${place(cut!.i + 1, cut!.j + 1)} 성분의 등식을 확인하지 않고 두 쌍을 모두 답으로 썼다.`,
              `${pairT(x0, y0)}; ${pairT(x1, y1)}`,
            ],
            pairT(x0, y0),
          ),
          pass.length
            ? `$x=${frT(x0)}$, $y=${frT(y0)}$이면 ${pass.map((c) => `${place(c.i + 1, c.j + 1)}`).join(", ")} 성분도 양변이 같다.`
            : `$x=${frT(x0)}$, $y=${frT(y0)}$이면 비교한 등식이 모두 성립한다.`,
          `따라서 $x=${x0}$, $y=${frT(y0)}$이다.`,
        ],
      };
    },
    check([a, b, expr, c]) {
      const eqs = entryEqs(`${expr}=C`, {
        A: readM(a),
        B: readM(b),
        C: readM(c),
      }).flat();
      const quad = eqs.find(
        (s) => degree(s, "x") === 2 && degree(s, "y") === 0,
      );
      need(!!quad, "x만의 이차식 성분이 없습니다.");
      const [qa, qb] = [2, 1].map((d) => num(coef(quad!, "x", d)));
      const qc = num(put(quad!, "x", 0));
      const D = qb * qb - 4 * qa * qc;
      need(D >= 0, "실근이 없습니다.");
      const xs = [
        ...new Set([
          (-qb - Math.sqrt(D)) / (2 * qa),
          (-qb + Math.sqrt(D)) / (2 * qa),
        ]),
      ];
      const found: [number, number][] = [];
      for (const x of xs) {
        const inY = eqs.map((s) => put(s, "x", exact(x)));
        const lin = inY.find((s) => degree(s, "y") === 1);
        if (!lin) continue;
        const y = -num(put(lin, "y", 0)) / num(coef(lin, "y", 1));
        if (inY.every((s) => Math.abs(num(put(s, "y", exact(y)))) < 1e-9))
          found.push([x, y]);
      }
      need(found.length === 1, "모든 등식을 만족시키는 쌍이 하나가 아닙니다.");
      const [[x, y]] = found;
      const left = entrywise(`${expr}`, { A: readM(a), B: readM(b) }).flat();
      return res(
        `$x=${frT(x)}$, $y=${frT(y)}$`,
        left
          .filter((s) => degree(s, "x") + degree(s, "y") > 0)
          .map((s) => eq("", s)),
        xs.map((r) => eq("x", exact(r))),
        [eq("x", exact(x)), eq("y", exact(y))],
      );
    },
  }),
  spec({
    key: "system-product-extreme",
    format: "서술형",
    difficulty: "심화중",
    title: "두 행렬을 구해 만든 성분의 곱의 최대 최소",
    ability: "problem_solving",
    plan: "두 등식을 더해 X를, 다시 X에서 Y를 k로 나타내고, 두 성분의 곱을 k의 이차식으로 정리하여 주어진 범위에서 최대나 최소를 구한다.",
    why: "행렬의 등식을 연립하여 두 행렬을 모두 구해야 하고, 이차식의 꼭짓점이 주어진 범위 안에 있는지 따져야 한다.",
    concepts: [3, 4, 1],
    pre: [SYSTEM, QMAX, RANGE_EXTREME],
    idle: {
      slots: [2, 3],
      why: "범위의 두 끝 가운데 답을 정하지 않는 끝은 조금 옮겨도 최댓값이나 최솟값이 그대로이다.",
    },
    prompt: `두 행렬 $X$, $Y$가 $2X+Y=@$, $X-Y=@$를 만족시킨다. 행렬 $X$의 $(1, 1)$ 성분과 행렬 $Y$의 모든 성분의 합의 곱을 $f(k)$라 할 때, $@\\leq k\\leq @$에서 $f(k)$의 @을 구하고, 그 과정을 서술하시오.`,
    args: [
      [
        [
          [-1, 2],
          [-1, 4],
        ],
        [
          [
            [3, 10],
            [-3, -5],
          ],
          [
            [0, -2],
            [-3, -4],
          ],
        ],
        [-3, 1],
        "최솟값",
      ],
      [
        [
          [1, 4],
          [-1, -4],
        ],
        [
          [
            [-3, -4],
            [3, 5],
          ],
          [
            [0, 1],
            [-3, 7],
          ],
        ],
        [2, 4],
        "최댓값",
      ],
      [
        [
          [4, 4],
          [4, -6],
        ],
        [
          [
            [-3, -1],
            [3, 8],
          ],
          [
            [0, -4],
            [3, 9],
          ],
        ],
        [2, 4],
        "최솟값",
      ],
      [
        [
          [5, -5],
          [-6, -2],
        ],
        [
          [
            [3, 7],
            [0, -1],
          ],
          [
            [-3, 0],
            [3, -4],
          ],
        ],
        [-1, 2],
        "최댓값",
      ],
      [
        [
          [2, 4],
          [5, 1],
        ],
        [
          [
            [6, -8],
            [-3, -1],
          ],
          [
            [0, 1],
            [0, -1],
          ],
        ],
        [1, 4],
        "최댓값",
      ],
    ] as [
      A: M,
      B: (readonly (readonly [number, number])[])[],
      range: [number, number],
      kind: "최솟값" | "최댓값",
    ][],
    make(
      A: M,
      B: (readonly (readonly [number, number])[])[],
      range: [number, number],
      kind: "최솟값" | "최댓값",
    ) {
      const BT = B.map((r) => r.map(([a, b]) => linT([a, 0, b], "k", "s")));
      // 3X = A + B, Y = X - B
      const S = A.map((r, i) =>
        r.map((a, j) => [B[i][j][0], a + B[i][j][1]] as const),
      );
      need(
        S.flat().every(([u, v]) => u % 3 === 0 && v % 3 === 0),
        "X의 성분이 정수 계수가 아닙니다.",
      );
      const X = S.map((r) => r.map(([u, v]) => [u / 3, v / 3] as const));
      const Y = X.map((r, i) =>
        r.map(([u, v], j) => [u - B[i][j][0], v - B[i][j][1]] as const),
      );
      const XT = X.map((r) => r.map(([u, v]) => linT([u, 0, v], "k", "s")));
      const YT = Y.map((r) => r.map(([u, v]) => linT([u, 0, v], "k", "s")));
      const [al, be] = X[0][0];
      const de = sum(Y.flat().map(([u]) => u));
      const ga = sum(Y.flat().map(([, v]) => v));
      const sYT = linT([de, 0, ga], "k", "s");
      need(al !== 0 && de !== 0, "곱이 이차식이 아닙니다.");
      const fa = al * de;
      const fb = al * ga + be * de;
      const fc = be * ga;
      const f = (k: number) => fa * k * k + fb * k + fc;
      const h = -fb / (2 * fa);
      const top = f(h);
      need(Number.isInteger(h) && fb !== 0, "꼭짓점이 정수가 아닙니다.");
      need(
        (kind === "최솟값") === fa > 0,
        "볼록한 방향과 구하는 값이 맞지 않습니다.",
      );
      const inside = range[0] <= h && h <= range[1];
      const near = !inside ? (h < range[0] ? range[0] : range[1]) : h;
      const v = f(near);
      // 범위의 양 끝에서의 값만 비교한 값
      const ends = (kind === "최솟값" ? Math.min : Math.max)(
        f(range[0]),
        f(range[1]),
      );
      need(!inside || ends !== v, "끝값만 비교해도 답이 같습니다.");
      need(inside || top !== v, "범위를 확인하지 않아도 답이 같습니다.");
      // 흔한 오류: Y = B - X 로 구함
      const slipY = [-de, -ga];
      const fT = polyT([fa, fb, fc]);
      const sqT = `${fa === 1 ? "" : fa === -1 ? "-" : fa}${h === 0 ? "k^2" : `(k${sgn(-h)})^2`}${sgn(top)}`;
      const vT = frT(v);
      return {
        branch: inside ? "꼭짓점에서 구하는 값" : "범위의 끝에서 구하는 값",
        slots: [mat(A), mat(BT), range[0], range[1], kind],
        answer: `$${vT}$`,
        steps: [
          `두 등식을 변끼리 더하면 $3X=${mat(S.map((r) => r.map(([u, v]) => linT([u, 0, v], "k", "s"))))}$이므로 $X=${mat(XT)}$이다.`,
          row(
            `$X-Y=${mat(BT)}$에서 $Y=X-${mat(BT)}=${mat(YT)}$이므로 $Y$의 모든 성분의 합은 $${sYT}$이다.`,
            `$Y$를 $X$와 주어진 행렬로 나타냈으나 성분을 계산하지 못했다.`,
            [
              `첫 등식에서 둘째 등식의 $2$배를 변끼리 빼어 $3Y$를 먼저 구해도 같은 $Y$를 얻는다.`,
              `${de},${ga}`,
            ],
            [
              `$X-Y$의 등식을 $Y$에 대하여 풀 때 부호를 반대로 하여 $Y$의 모든 성분의 합을 $${linT([slipY[0], 0, slipY[1]], "k", "s")}$로 구했다.`,
              `${slipY[0]},${slipY[1]}`,
            ],
            `${de},${ga}`,
          ),
          row(
            `$f(k)=(${XT[0][0]})(${sYT})=${fT}=${sqT}$이다.`,
            `$f(k)$를 $k$의 이차식으로 전개했으나 완전제곱식으로 고치지 못했다.`,
            [
              `$f(k)=0$의 두 근 $${frT(-be / al)}$, $${frT(-ga / de)}$의 한가운데인 $k=${h}$에서 꼭짓점이 생기는 것으로 구해도 같다.`,
              `${h},${top}`,
            ],
            [
              `완전제곱식으로 고칠 때 상수항을 잘못 계산하여 꼭짓점의 값을 $${frT(fc + (fb * fb) / (4 * fa))}$로 구했다.`,
              `${h},${fc + (fb * fb) / (4 * fa)}`,
            ],
            `${h},${top}`,
          ),
          inside
            ? row(
                `$k=${h}$는 $${range[0]}\\leq k\\leq ${range[1]}$에 들어 있고, 이차항의 계수가 ${fa > 0 ? "양수" : "음수"}이므로 $f(k)$는 $k=${h}$일 때 ${kind} $${frT(top)}$을 가진다.`,
                `꼭짓점이 범위 안에 있음을 확인했으나 ${kind}을 가지는 까닭을 이차항의 계수의 부호로 밝히지 못했다.`,
                [
                  `범위의 양 끝에서의 값 $f(${range[0]})=${frT(f(range[0]))}$, $f(${range[1]})=${frT(f(range[1]))}$와 꼭짓점의 값을 모두 비교해도 된다.`,
                  vT,
                ],
                [
                  `꼭짓점이 범위 안에 있는 것을 보지 않고 범위의 양 끝에서의 값만 비교하여 $${frT(ends)}$을 답했다.`,
                  frT(ends),
                ],
                vT,
              )
            : row(
                `꼭짓점의 $k=${h}$는 $${range[0]}\\leq k\\leq ${range[1]}$ 밖에 있으므로 이 범위에서 $f(k)$는 꼭짓점에 가까운 끝 $k=${near}$일 때 ${kind} $f(${near})=${vT}$를 가진다.`,
                `꼭짓점이 범위 밖에 있음을 확인했으나 범위의 끝에서의 값을 구하지 못했다.`,
                [
                  `꼭짓점이 범위 밖에 있음을 확인한 뒤, 범위의 양 끝에서의 값 $f(${range[0]})=${frT(f(range[0]))}$, $f(${range[1]})=${frT(f(range[1]))}$를 비교하여 ${kind === "최솟값" ? "작은" : "큰"} 값을 골라도 된다.`,
                  vT,
                ],
                [
                  `꼭짓점이 범위 밖인 것을 확인하지 않고 꼭짓점의 값 $${frT(top)}$을 답했다.`,
                  frT(top),
                ],
                vT,
              ),
          `따라서 $f(k)$의 ${kind}은 $${vT}$이다.`,
        ],
      };
    },
    check(slots) {
      const [a, b] = slots;
      const kind = slots[slots.length - 1];
      const range = [slots[2], slots[3]].map((t) => int(E(t)));
      need(range[0] < range[1], "범위가 비어 있습니다.");
      const A = readM(a);
      const B = readM(b);
      const X = A.map((r, i) =>
        r.map((s, j) => times(plus(s, B[i][j]), n(1, 3))),
      );
      const Y = X.map((r, i) => r.map((s, j) => plus(s, B[i][j], -1)));
      const sY = Y.flat().reduce((s, y) => plus(s, y));
      const f = times(X[0][0], sY);
      const g = (k: number) => num(put(f, "k", exact(k)));
      const [fa, fb] = [2, 1].map((d) => num(coef(f, "k", d)));
      const h = -fb / (2 * fa);
      const cands = [...range];
      if (range[0] <= h && h <= range[1]) cands.push(h);
      const vals = cands.map(g);
      const v = kind === "최솟값" ? Math.min(...vals) : Math.max(...vals);
      need(Number.isFinite(v), "값이 없습니다.");
      return res(exact(v), [eq("", sY)], [eq("", f)], [eq("", exact(v))]);
    },
  }),
];
