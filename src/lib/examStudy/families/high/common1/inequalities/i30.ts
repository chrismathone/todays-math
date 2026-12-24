/**
 * HC10230 연립이차부등식.
 *
 * 일차부등식과 이차부등식, 또는 이차부등식 둘을 함께 풀어 공통부분을 구하고, 그 안의 정수를 센다.
 * 문자가 든 이차부등식은 두 근의 크기를 비교해 경우를 나누고, 끝점이 같을 때의 등호를 따로 따진다.
 * 이차방정식의 실근의 부호나 위치(HC10231 · HC10232), 항상 성립할 조건(HC10229)은 묻지 않는다.
 */
import {
  E,
  coef,
  eq,
  int,
  minus,
  n,
  need,
  plus,
  put,
  rat,
  res,
  same,
  times,
  val,
  type Sum,
} from "../../check";
import { spec, type HighLessonSpecs, type Marked } from "../../spec";
import {
  fillText,
  integers,
  letterRange,
  pointOnly,
  realRoots,
  sameRegion,
  sign,
  size,
  solve,
  writeRegion,
} from "./check";
import {
  addT,
  coeffs,
  endsOf,
  factT,
  gcd,
  less,
  paren,
  primitive,
  qT,
  signed,
  sumOf,
  turn,
} from "./i26";
import {
  F,
  cx,
  end as endAt,
  expr,
  ints,
  join,
  linear,
  meet,
  meetAll,
  num,
  ordered,
  regionT,
  rs,
  single,
  strict,
  texts,
  toggle,
  type Frac,
  type Region,
  type Rel,
} from "./kit";

const FACTOR = "m3-03-01-c5";
const DISCRIMINANT = "h1-02-08-c1";
const SYSTEM = "h1-02-23-c4";
const CHAIN = "h1-02-23-c5";
const ABS = "h1-02-25-c2";
const QSOLVE = "h1-02-26-c1";
const QDISC = "h1-02-26-c3";
const QAPPLY = "h1-02-26-c5";

const SYS = `$\\begin{cases}@\\\\ @\\end{cases}$`;

/* ── 저작 쪽 도구 ─────────────────────────────────────────────────────────── */

/** k(x-p)(x-r) (rel) 0. p ≤ r */
type Qd = readonly [k: number, p: number, r: number, rel: Rel];
/** ax+b (rel) cx+d */
type Ln = readonly [a: number, b: number, rel: Rel, c: number, d: number];

const qc = ([k, p, r]: Qd) => coeffs(k, F(p), F(r));
const qExpr = (q: Qd) => qT(...qc(q));
const qText = (q: Qd) => `${qExpr(q)}${rs(q[3])}0`;
const qRegion = ([k, p, r, rel]: Qd): Region => signed(k, F(p), F(r), rel);
/** 이차항의 계수를 양수로 맞춘 꼴 */
const qStd = ([k, p, r, rel]: Qd): Qd =>
  k < 0 ? [-k, p, r, turn(rel)] : [k, p, r, rel];
const qFact = ([k, p, r]: Qd) => factT(k, F(p), F(r));
/** 이차부등식 하나를 푸는 문장 */
function qSolveT(q: Qd): string {
  const s = qStd(q);
  const head =
    q[0] < 0
      ? `$${qText(q)}$의 양변에 $-1$을 곱하면 $${qText(s)}$이고, `
      : `$${qText(q)}$에서 `;
  return `${head}$${qFact(s)}${rs(s[3])}0$이므로 ${regionT(qRegion(q))}이다.`;
}

const lnText = ([a, b, rel, c, d]: Ln) =>
  `${expr([a, b])}${rs(rel)}${expr([c, d])}`;
const lnParts = ([a, b, rel, c, d]: Ln) => ({ A: a - c, B: d - b, rel });
const lnEnd = (L: Ln): Frac => {
  const { A, B } = lnParts(L);
  return F(B, A);
};
const lnRegion = (L: Ln): Region => {
  const { A, B, rel } = lnParts(L);
  return linear(A, rel, B);
};
/** 일차부등식 하나를 푸는 문장 */
function lnSolveT(L: Ln): string {
  const { A, B, rel } = lnParts(L);
  const r = lnRegion(L);
  if (A === 1) return `$${lnText(L)}$에서 ${regionT(r)}이다.`;
  return `$${lnText(L)}$에서 $${cx(A)}${rs(rel)}${B}$이고, 양변을 $${A}$로 나누면${A < 0 ? " 부등호의 방향이 바뀌어" : ""} ${regionT(r)}이다.`;
}

/** 해의 끝값들 */
const endVals = (r: Region) =>
  r.flatMap((iv) => [iv.lo?.v, iv.hi?.v]).filter((v) => v !== undefined);
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;
/**
 * 오답의 까닭 끝에, 정답에 없는 끝값을 어디서 얻었는지 덧붙인다(그 값을 내는 등식이 까닭에 없을 때만).
 * eqs 는 [끝값, 그 값을 내는 등식] 이다.
 */
function reached(
  why: string,
  got: Region,
  right: Region,
  eqs: readonly (readonly [number, string])[],
): string {
  const have = endVals(right);
  const need = endVals(got).filter((v) => !have.some((h) => near(h, v)));
  const add = eqs.filter(
    ([v, t]) => need.some((w) => near(w, v)) && !why.includes(t),
  );
  const uniq = [...new Set(add.map(([, t]) => t))];
  return uniq.length
    ? `${why} 이때 끝값은 ${uniq.join(", ")}에서 얻었다.`
    : why;
}

/** 정수들을 이어지는 묶음으로 */
function runs(z: readonly number[]): number[][] {
  const out: number[][] = [];
  for (const v of z)
    if (out.length && out[out.length - 1].at(-1)! + 1 === v)
      out[out.length - 1].push(v);
    else out.push([v]);
  return out;
}
/** 정수를 세는 식 «4-(-2)+1=7», 묶음이 여럿이면 «2+3=5» */
function countT(z: readonly number[]): string {
  const g = runs(z);
  if (g.length === 1) {
    const [lo, hi] = [g[0][0], g[0].at(-1)!];
    return `${lo === 0 ? hi : less(hi, lo)}+1=${z.length}`;
  }
  return `${g.map((r) => r.length).join("+")}=${z.length}`;
}
const listT = (z: readonly number[]) => z.map((v) => `$${v}$`).join(", ");

/** 공통부분을 수직선에서 읽는 문장 */
const meetT = (_a: Region, _b: Region, ans: Region) =>
  ans.length
    ? `두 해를 수직선 위에 함께 나타내면 공통부분은 ${regionT(ans)}이다.`
    : `두 해를 수직선 위에 함께 나타내면 공통부분이 없다.`;
/** 해가 값 v 를 품는가 */
const holdsIn = (r: Region, v: number) =>
  r.some(
    ({ lo, hi }) =>
      (!lo || lo.v < v - 1e-9 || (lo.in && near(lo.v, v))) &&
      (!hi || v < hi.v - 1e-9 || (hi.in && near(hi.v, v))),
  );
/**
 * 공통부분의 끝점마다 두 부등식을 모두 만족시키는지 따로 따지는 문장.
 * names 는 부등식의 이름(«일차부등식», «이차부등식»)이다.
 */
function endsCheckT(
  ans: Region,
  parts: readonly (readonly [name: string, r: Region])[],
): string {
  const ends = ans
    .flatMap((iv) => [iv.lo, iv.hi])
    .filter((e): e is NonNullable<typeof e> => !!e)
    .filter((e, i, all) => all.findIndex((f) => near(f.v, e.v)) === i);
  const said = ends.map((e) => {
    const fail = parts.find(([, r]) => !holdsIn(r, e.v));
    return fail
      ? ([
          `$x=${e.t}$은 ${fail[0]}을 만족시키지 않으므로 해에서 빠지`,
          "진다",
        ] as const)
      : ([
          `$x=${e.t}$은 두 부등식을 모두 만족시키므로 해에 들어가`,
          "간다",
        ] as const);
  });
  return `공통부분의 끝점을 따로 따지면 ${said
    .map(([s, last], i) =>
      i === said.length - 1
        ? `${s.replace(/(빠지|들어가)$/, (w) => w.slice(0, -1))}${last}`
        : `${s}고`,
    )
    .join(", ")}.`;
}

export const i30: HighLessonSpecs = {
  lesson: "HC10230",
  specs: [
    /* ── 기본 ── */
    spec({
      key: "linear-quadratic-system",
      format: "객관식",
      difficulty: "기본",
      title: "일차부등식과 이차부등식으로 이루어진 연립부등식의 해",
      ability: "calculation",
      plan: "일차부등식과 이차부등식을 각각 풀어 수직선 위에 나타내고, 두 해의 공통부분을 고른다.",
      why: "두 부등식을 따로 풀고 공통부분을 한 번 읽으면 된다.",
      concepts: [1],
      pre: [SYSTEM, QSOLVE, FACTOR],
      prompt: `연립부등식 ${SYS}의 해는?`,
      args: [
        [
          [3, -2, ">", 1, 4],
          [1, -4, 5, "\\le"],
        ],
        [
          [1, 7, "\\ge", 4, -2],
          [1, -3, 2, ">"],
        ],
        [
          [2, 5, "\\ge", 5, -1],
          [-1, -2, 4, "\\ge"],
        ],
        [
          [4, -7, "\\le", 1, 5],
          [1, -3, 6, "\\le"],
        ],
        [
          [-2, 3, "\\le", 1, 12],
          [-1, -4, 2, ">"],
        ],
      ] as [L: Ln, Q: Qd][],
      make(L: Ln, Q: Qd) {
        const { A, B, rel } = lnParts(L);
        const c0 = lnEnd(L);
        const [Lr, Qr] = [lnRegion(L), qRegion(Q)];
        const R = meet(Lr, Qr);
        need(R.length > 0, "해가 없습니다.");
        const answer = regionT(R);
        const s = qStd(Q);
        const eqs: [number, string][] = [
          [c0.n / c0.d, `$${cx(A)}=${B}$`],
          [Q[1], `$${qExpr(s)}=0$`],
          [Q[2], `$${qExpr(s)}=0$`],
        ];
        const why = (t: string, got: Region): [string, string] => [
          regionT(got),
          reached(t, got, R, eqs),
        ];
        const outside = s[0] > 0 === (s[3] === ">" || s[3] === "\\ge");
        const list: [string, string][] = [
          ...(A < 0
            ? [
                why(
                  `일차부등식 $${cx(A)}${rs(rel)}${B}$의 양변을 음수 $${A}$로 나누면서 부등호의 방향을 바꾸지 않아 $x${rs(rel)}${num(c0)}$로 보았다.`,
                  meet(single(rel, c0), Qr),
                ),
              ]
            : []),
          why(
            `두 부등식 가운데 하나만 만족시켜도 해에 속한다고 보아 두 해를 합쳤다.`,
            join(Lr, Qr),
          ),
          why(
            `이차부등식 $${qText(s)}$의 부등호의 방향을 반대로 읽어 두 근의 ${outside ? "사이를" : "바깥을"} 골랐다.`,
            meet(Lr, qRegion([Q[0], Q[1], Q[2], turn(Q[3])])),
          ),
          why(
            `이차부등식의 등호를 거꾸로 따져 두 근 $${Q[1]}$, $${Q[2]}$의 포함 여부를 바꾸었다.`,
            meet(Lr, qRegion([Q[0], Q[1], Q[2], toggle(Q[3])])),
          ),
          why(
            `일차부등식의 등호를 거꾸로 따져 $x=${num(c0)}$의 포함 여부를 바꾸었다.`,
            meet(linear(A, toggle(rel), B), Qr),
          ),
          ...(L[1]
            ? [
                why(
                  `일차부등식에서 좌변의 $${L[1]}$를 이항하면서 부호를 바꾸지 않아 $${cx(A)}${rs(rel)}${L[4] + L[1]}$로 정리했다.`,
                  meet(linear(A, rel, L[4] + L[1]), Qr),
                ),
              ]
            : []),
        ];
        const cut = R.some((iv) =>
          [iv.lo, iv.hi].some((e) => e && near(e.v, c0.n / c0.d)),
        );
        return {
          branch: `${A < 0 ? "음수로 나눔" : "양수로 나눔"}, ${cut ? "일차부등식이 범위를 자름" : "일차부등식이 범위를 자르지 않음"}`,
          slots: [lnText(L), qText(Q)],
          answer,
          steps: [
            lnSolveT(L),
            qSolveT(Q),
            meetT(Lr, Qr, R),
            endsCheckT(R, [
              ["일차부등식", Lr],
              ["이차부등식", Qr],
            ]),
            `따라서 연립부등식의 해는 ${answer}이다.`,
          ],
          wrong: texts(answer, list),
        };
      },
      check([t1, t2]) {
        const r = solve([t1, t2]);
        const roots = endsOf(solve([t2]));
        return res(writeRegion(r), [
          leftOf(t2),
          ...endsOf(solve([t1])),
          ...roots,
        ]);
      },
    }),
    spec({
      key: "two-quadratic-integer-count",
      format: "객관식",
      difficulty: "기본",
      title: "두 이차부등식을 함께 만족시키는 정수의 개수",
      ability: "calculation",
      plan: "두 이차부등식을 인수분해하여 각각 풀고, 공통부분에 드는 정수를 묶음마다 센다.",
      why: "인수분해로 두 해를 구하고 공통부분의 정수를 세면 된다.",
      concepts: [2],
      pre: [QSOLVE, FACTOR, SYSTEM],
      prompt: `연립부등식 ${SYS}를 만족시키는 정수 $x$의 개수는?`,
      args: [
        [[1, -3, 5, "\\le"], [1, -2, 2, ">"], 2],
        [[1, -6, 3, "<"], [1, -3, 4, ">"], 0],
        [[1, -3, -1, ">"], [1, -5, 4, "<"], 1],
        [[1, -5, 6, "\\le"], [1, 1, 5, ">"], 3],
        [[-1, -5, -2, "\\le"], [1, -6, 4, "\\le"], 4],
      ] as [Q1: Qd, Q2: Qd, under: number][],
      make(Q1: Qd, Q2: Qd, under: number) {
        const [R1, R2] = [qRegion(Q1), qRegion(Q2)];
        const R = meet(R1, R2);
        const z = ints(R);
        need(z.length > 1, "정수가 너무 적습니다.");
        const told = (t: string, r: Region): [number, string] | undefined => {
          try {
            const w = ints(r);
            return w.length > 1
              ? [
                  w.length,
                  `${t} 정수 $x$를 ${listT(w)}로 보아 $${countT(w)}$개로 셌다.`,
                ]
              : undefined;
          } catch {
            return undefined;
          }
        };
        const s2 = qStd(Q2);
        const s1 = qStd(Q1);
        const raw = [
          told(
            `둘째 부등식의 등호를 거꾸로 따져 $x=${Q2[1]}$, $x=${Q2[2]}$의 포함 여부를 바꾸었다.`,
            meet(R1, qRegion([Q2[0], Q2[1], Q2[2], toggle(Q2[3])])),
          ),
          told(
            `첫째 부등식의 등호를 거꾸로 따져 $x=${Q1[1]}$, $x=${Q1[2]}$의 포함 여부를 바꾸었다.`,
            meet(qRegion([Q1[0], Q1[1], Q1[2], toggle(Q1[3])]), R2),
          ),
          told(
            `둘째 부등식 $${qText(s2)}$의 부등호의 방향을 반대로 읽었다.`,
            meet(R1, qRegion([Q2[0], Q2[1], Q2[2], turn(Q2[3])])),
          ),
          told(
            `둘째 부등식을 확인하지 않고 첫째 부등식 $${qText(s1)}$만 풀었다.`,
            R1,
          ),
          told(
            `첫째 부등식 $${qText(s1)}$의 부등호의 방향을 반대로 읽었다.`,
            meet(qRegion([Q1[0], Q1[1], Q1[2], turn(Q1[3])]), R2),
          ),
          told(
            `두 부등식의 등호를 모두 거꾸로 따져 두 식의 근의 포함 여부를 바꾸었다.`,
            meet(
              qRegion([Q1[0], Q1[1], Q1[2], toggle(Q1[3])]),
              qRegion([Q2[0], Q2[1], Q2[2], toggle(Q2[3])]),
            ),
          ),
          ...runs(z)
            .filter((g) => g.length > 1 && runs(z).length > 1)
            .map((g): [number, string] => [
              g.length,
              `공통부분이 두 범위로 나뉘는 것을 놓쳐 $${g[0]}$부터 $${g.at(-1)!}$까지의 한쪽만 보아 $${less(g.at(-1)!, g[0])}+1=${g.length}$개로 셌다.`,
            ]),
          ...(runs(z).length > 1
            ? [
                [
                  z.at(-1)! - z[0] + 1,
                  `두 묶음 사이의 빈 곳을 빼지 않고 $${z[0]}$부터 $${z.at(-1)!}$까지 세어 $${less(z.at(-1)!, z[0])}+1=${z.at(-1)! - z[0] + 1}$개로 셌다.`,
                ] as [number, string],
              ]
            : []),
          [
            z.length - runs(z).length,
            `묶음마다 끝의 수에서 처음의 수를 빼기만 하여 $${runs(z)
              .map((g) => less(g.at(-1)!, g[0]))
              .join("+")}=${z.length - runs(z).length}$개로 셌다.`,
          ] as [number, string],
          [
            z.length + runs(z).length,
            `묶음마다 양 끝의 정수를 한 번씩 더 세어 $${runs(z)
              .map((g) => `${less(g.at(-1)!, g[0])}+2`)
              .join("+")}=${z.length + runs(z).length}$개로 셌다.`,
          ] as [number, string],
        ].filter((w): w is [number, string] => !!w);
        return {
          branch: `${runs(z).length === 1 ? "정수가 한 묶음" : "정수가 두 묶음"}, ${Q1[0] < 0 ? "이차항의 계수가 음수인 식이 있음" : "이차항의 계수가 모두 양수"}`,
          slots: [qText(Q1), qText(Q2)],
          answer: `$${z.length}$`,
          steps: [
            qSolveT(Q1),
            qSolveT(Q2),
            meetT(R1, R2, R),
            `이 범위의 정수 $x$는 ${listT(z)}이다.`,
            `따라서 정수 $x$의 개수는 $${countT(z)}$이다.`,
          ],
          wrong: ordered(z.length, raw, under),
        };
      },
      check([t1, t2]) {
        const r = solve([t1, t2]);
        const z = integers(r);
        return res(z.length, [
          leftOf(t1),
          leftOf(t2),
          ...endsOf(r),
          ...endsOf(solve([t1])),
          ...endsOf(solve([t2])),
        ]);
      },
    }),
    spec({
      key: "chain-quadratic-integer-sum",
      format: "단답형",
      difficulty: "기본",
      title: "가운데 변이 이차식인 A<B<C 꼴 부등식의 정수인 해의 합",
      ability: "calculation",
      plan: "A<B<C 를 연립부등식 A<B, B<C 로 나누어 각각 이차부등식으로 풀고, 공통부분의 정수를 더한다.",
      why: "두 부등식으로 나누는 것을 알면 이차부등식 둘을 푸는 계산이다.",
      concepts: [1, 2],
      pre: [CHAIN, QSOLVE, FACTOR],
      prompt: `부등식 $@$를 만족시키는 모든 정수 $x$의 값의 합을 구하시오.`,
      args: [
        [[3, -2], "<", [1, 0, 0], "\\le", [2, 8]],
        [[0, 3], "\\le", [1, 2, 0], "\\le", [1, 12]],
        [[0, -3], "<", [1, -4, 0], "<", [0, 12]],
        [[2, -1], "\\le", [1, 1, -3], "<", [3, 12]],
        [[-1, -1], "<", [-1, 3, 4], "\\le", [-2, 8]],
      ] as [
        A: [number, number],
        r1: Rel,
        B: [number, number, number],
        r2: Rel,
        C: [number, number],
      ][],
      make(
        A: [number, number],
        r1: Rel,
        B: [number, number, number],
        r2: Rel,
        C: [number, number],
      ) {
        const text = `${expr(A)}${rs(r1)}${qT(...B)}${rs(r2)}${expr(C)}`;
        // A (r1) B ⇔ B-A (뒤집은 r1) 0, B (r2) C ⇔ C-B (뒤집은 r2) 0
        const left = [B[0], B[1] - A[0], B[2] - A[1]] as const;
        const right = [-B[0], C[0] - B[1], C[1] - B[2]] as const;
        const solveOne = (cs: readonly [number, number, number], rel: Rel) => {
          const s = cs[0] < 0 ? (cs.map((v) => -v) as number[]) : [...cs];
          const rr = cs[0] < 0 ? turn(rel) : rel;
          const D = s[1] * s[1] - 4 * s[0] * s[2];
          const root = Math.round(Math.sqrt(D));
          need(root * root === D && D > 0, "근이 정수가 아닙니다.");
          const [p, r] = [
            (-s[1] - root) / (2 * s[0]),
            (-s[1] + root) / (2 * s[0]),
          ];
          need(
            Number.isInteger(p) && Number.isInteger(r),
            "근이 정수가 아닙니다.",
          );
          const q: Qd = [s[0], p, r, rr];
          return { q, raw: cs, rel, flipped: cs[0] < 0 };
        };
        // A<B ⇔ B-A>0 이므로 r1 을 뒤집어 쓴다(«<» → «>»).
        const one = solveOne(left, turn(r1));
        const two = solveOne(right, turn(r2));
        const R = meet(qRegion(one.q), qRegion(two.q));
        const z = ints(R);
        need(z.length > 1, "정수가 너무 적습니다.");
        const piece = (lt: string, rel: Rel, rt: string, o: typeof one) => {
          const rawT = `${qT(...o.raw)}${rs(o.rel)}0`;
          return `$${lt}${rs(rel)}${rt}$에서 ${o.flipped ? `$${rawT}$이고, 양변에 $-1$을 곱하면 ` : ""}$${qText(o.q)}$, 곧 $${qFact(o.q)}${rs(o.q[3])}0$이므로 ${regionT(qRegion(o.q))}이다.`;
        };
        const sum = sumOf(z);
        return {
          branch: `${runs(z).length === 1 ? "정수가 한 묶음" : "정수가 두 묶음"}, ${B[0] < 0 ? "가운데 식의 이차항의 계수가 음수" : "가운데 식의 이차항의 계수가 양수"}`,
          slots: [text],
          answer: `$${sum}$`,
          steps: [
            `주어진 부등식은 연립부등식 $${expr(A)}${rs(r1)}${qT(...B)}$, $${qT(...B)}${rs(r2)}${expr(C)}$와 같다.`,
            piece(expr(A), r1, qT(...B), one),
            piece(qT(...B), r2, expr(C), two),
            `${meetT(qRegion(one.q), qRegion(two.q), R)} 이 범위의 정수 $x$는 ${listT(z)}이다.`,
            `따라서 구하는 합은 $${addT(z)}$이다.`,
          ],
        };
      },
      check([text]) {
        const r = solve([text]);
        const z = integers(r);
        return res(sumOf(z), [...chainPolys(text), ...endsOf(r)]);
      },
    }),
    spec({
      key: "square-root-real-integer-count",
      format: "단답형",
      difficulty: "기본",
      title: "두 제곱근 식이 모두 실수가 되는 정수의 개수",
      ability: "understanding",
      plan: "근호 안이 0 이상일 때 제곱근이 실수이고, 분모의 근호 안은 0 이 될 수 없으므로 양수여야 함을 써서 연립이차부등식을 세운다.",
      why: "실수가 될 조건을 등호까지 바르게 옮기면 연립이차부등식 하나가 된다.",
      concepts: [2, 1],
      pre: [QSOLVE, FACTOR, SYSTEM],
      prompt: `두 식 $\\sqrt{@}$, $\\dfrac{1}{\\sqrt{@}}$의 값이 모두 실수가 되도록 하는 정수 $x$의 개수를 구하시오.`,
      args: [
        [
          [1, -2, 3],
          [-1, -4, 4],
        ],
        [
          [1, -4, 2],
          [-1, -4, 6],
        ],
        [
          [-1, -4, 3],
          [1, -1, 1],
        ],
        [
          [1, 0, 4],
          [-1, -3, 7],
        ],
        [
          [-1, -3, 4],
          [1, -3, 2],
        ],
      ] as [
        S: [k: number, p: number, r: number],
        T: [k: number, p: number, r: number],
      ][],
      make(S: [number, number, number], T: [number, number, number]) {
        const q1: Qd = [...S, "\\ge"];
        const q2: Qd = [...T, ">"];
        const [R1, R2] = [qRegion(q1), qRegion(q2)];
        const R = meet(R1, R2);
        const z = ints(R);
        need(z.length > 1, "정수가 너무 적습니다.");
        return {
          branch: `${runs(z).length === 1 ? "정수가 한 묶음" : "정수가 두 묶음"}, ${S[0] < 0 ? "근호 안의 이차항의 계수가 음수" : "분모의 근호 안의 이차항의 계수가 음수"}`,
          slots: [qExpr(q1), qExpr(q2)],
          answer: `$${z.length}$`,
          steps: [
            `$\\sqrt{${qExpr(q1)}}$이 실수이려면 근호 안이 $0$ 이상이어야 하므로 $${qText(q1)}$이다. 분모의 $\\sqrt{${qExpr(q2)}}$는 실수이면서 $0$이 아니어야 하므로 $${qText(q2)}$이다.`,
            qSolveT(q1),
            qSolveT(q2),
            `${meetT(R1, R2, R)} 이 범위의 정수 $x$는 ${listT(z)}이다.`,
            `따라서 정수 $x$의 개수는 $${countT(z)}$이다.`,
          ],
        };
      },
      check([u, v]) {
        const r = solve([`${u}\\ge 0`, `${v}>0`]);
        return res(integers(r).length, [E(u), E(v), ...endsOf(r)]);
      },
    }),
    spec({
      key: "always-or-never-system-reason",
      format: "서술형",
      difficulty: "기본",
      title: "판별식으로 한 부등식의 해를 정하는 연립이차부등식",
      ability: "understanding",
      plan: "인수분해되지 않는 이차부등식은 판별식으로 그래프와 x축의 위치를 정해 해(모든 실수, 없음, 한 점, 한 점을 뺀 모든 실수)를 구하고, 다른 부등식의 해와 공통부분을 잡는다.",
      why: "판별식으로 한 부등식의 해를 정하는 것과 공통부분을 잡는 것을 차례로 하면 된다.",
      concepts: [1],
      pre: [QDISC, DISCRIMINANT, QSOLVE],
      prompt: `연립부등식 ${SYS}의 해를 구하고, 그 과정을 서술하시오.`,
      args: [
        [
          [1, -2, 3, ">"],
          [1, -3, 4, "\\le"],
        ],
        [
          [1, 4, 5, "\\le"],
          [1, -3, 3, "<"],
        ],
        [
          [1, -6, 9, ">"],
          [1, -1, 5, "<"],
        ],
        // 검토 반영(2026-12-24): 해가 한 점 x=2 인 꼴은 둘째 부등식을 빼도 답이 같거나(점이 들 때)
        // 둘째 문항과 같은 «해 없음»이 되어(점이 빠질 때), 한 점만 빠지는 꼴을 이차항의 계수가 음수인 식으로 두었다.
        [
          [-1, 4, -4, "<"],
          [1, -4, 3, "<"],
        ],
        [
          [-1, 2, -5, "<"],
          [1, -2, 1, ">"],
        ],
      ] as [P: [a: number, b: number, c: number, rel: Rel], Q: Qd][],
      make(
        P: [number, number, number, Rel],
        Q: Qd,
      ): ReturnType<typeof alwaysCase> {
        return alwaysCase(P, Q);
      },
      check([t1, t2]) {
        const r = solve([t1, t2]);
        const f = posLead(leftOf(t1));
        const [a, b, c] = intCoefs(f);
        const D = b * b - 4 * a * c;
        return res(
          writeRegion(r),
          [eq("D", n(D)), f],
          [D === 0 ? n(-b, 2 * a) : f],
          [leftOf(t2), ...endsOf(solve([t2])), ...endsOf(r)],
        );
      },
    }),
    spec({
      key: "absolute-quadratic-system-reason",
      format: "서술형",
      difficulty: "기본",
      title: "절댓값 부등식과 이차부등식으로 이루어진 연립부등식",
      ability: "calculation",
      plan: "절댓값 부등식을 |x-a|<b 꼴의 성질로 풀고, 이차부등식을 인수분해하여 풀어 두 해의 공통부분을 구한다.",
      why: "절댓값 부등식과 이차부등식을 각각 풀고 공통부분을 잡는 계산이다.",
      concepts: [1],
      pre: [ABS, QSOLVE, SYSTEM],
      prompt: `연립부등식 ${SYS}를 만족시키는 $x$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
      args: [
        [
          [1, -1, "\\le", 3],
          [1, -1, 2, ">"],
        ],
        [
          [1, 2, "<", 4],
          [1, -3, 0, "\\ge"],
        ],
        [
          [2, -3, "\\le", 5],
          [1, -2, 3, "<"],
        ],
        [
          [1, -3, ">", 2],
          [1, -4, 6, "\\le"],
        ],
        [
          [1, 1, "\\le", 2],
          [1, -2, 1, "\\ge"],
        ],
      ] as [M: [m: number, c: number, rel: Rel, b: number], Q: Qd][],
      make(M: [number, number, Rel, number], Q: Qd) {
        const [m, c, rel, b] = M;
        const inner = expr([m, c]);
        const absT = `|${inner}|${rs(rel)}${b}`;
        const lo = F(-b - c, m);
        const hi = F(b - c, m);
        const within = rel === "<" || rel === "\\le";
        const Ar = within
          ? meet(single(strict(rel) ? ">" : "\\ge", lo), single(rel, hi))
          : join(single(strict(rel) ? "<" : "\\le", lo), single(rel, hi));
        const Qr = qRegion(Q);
        const R = meet(Ar, Qr);
        need(R.length > 0, "해가 없습니다.");
        const answer = regionT(R);
        const outside = !within;
        const rr = strict(rel) ? "<" : "\\le";
        const absStep = outside
          ? `$${absT}$에서 $${inner}${rs(rr)}-${b}$ 또는 $${inner}${rs(rel)}${b}$이므로 ${regionT(Ar)}이다.`
          : `$${absT}$에서 $-${b}${rs(rel)}${inner}${rs(rel)}${b}$이므로 ${regionT(Ar)}이다.`;
        const s = qStd(Q);
        const steps: (string | Marked)[] = [
          `연립부등식의 해는 두 부등식의 해의 공통부분이므로 두 부등식을 각각 푼다.`,
          [
            absStep,
            outside
              ? `절댓값 안의 식이 $-${b}$보다 작거나 $${b}$보다 큰 두 경우로 나누었으나 각 경우의 $x$의 범위를 구하지 못했다.`
              : `$-${b}${rs(rel)}${inner}${rs(rel)}${b}$로 고쳐 썼으나 $x$의 범위를 구하지 못했다.`,
            `수직선 위에서 $x$와 $${num(F(-c, m))}$ 사이의 거리가 $${num(F(b, m))}$${outside ? (strict(rel) ? "보다 큰" : " 이상인") : strict(rel) ? "보다 작은" : " 이하인"} 점을 찾아 ${regionT(Ar)}를 얻어도 된다.`,
            outside
              ? `$${inner}${rs(rel)}${b}$만 풀어 ${regionT(single(rel, hi))}로 보았다.`
              : `$${inner}${rs(rel)}${b}$만 풀어 ${regionT(single(rel, hi))}로 보았다.`,
          ],
          [
            qSolveT(Q),
            `좌변을 인수분해했으나 해의 범위를 정하지 못했다.`,
            `이차함수 $y=${qExpr(s)}$의 그래프가 $x$축과 $x=${Q[1]}$, $x=${Q[2]}$에서 만나는 것을 그려 ${regionT(Qr)}를 읽어도 된다.`,
            `부등호의 방향을 반대로 읽어 ${regionT(qRegion([Q[0], Q[1], Q[2], turn(Q[3])]))}로 보았다.`,
          ],
          [
            meetT(Ar, Qr, R),
            // 공통부분에 한 점이 있으면 그 점을 빠뜨린 답안도 이 부분 점수로 정한다(검토 23).
            R.some((iv) => !!iv.lo && !!iv.hi && iv.lo.v === iv.hi.v)
              ? `공통부분의 범위는 바르게 잡았으나 끝점이 포함되는지나 두 범위가 만나는 한 점을 바르게 정하지 못했다.`
              : `공통부분의 범위는 바르게 잡았으나 끝점이 포함되는지를 바르게 정하지 못했다.`,
            `두 해의 끝점 $${[...new Set(endVals(Ar).concat(endVals(Qr)))]
              .sort((u, v) => u - v)
              .map((v) => num(F(Math.round(v * m), m)))
              .join(
                "$, $",
              )}$로 수직선을 나누어 각 범위와 끝점에서 두 부등식이 모두 성립하는지 보면 ${answer}를 얻는다.`,
            `두 해를 합쳐 ${regionT(join(Ar, Qr))}로 답했다.`,
          ],
          `따라서 구하는 범위는 ${answer}이다.`,
        ];
        return {
          branch: `${outside ? "절댓값이 큰 쪽" : "절댓값이 작은 쪽"}, ${R.length > 1 ? "공통부분이 두 구간" : "공통부분이 한 구간"}`,
          slots: [absT, qText(Q)],
          answer,
          steps,
        };
      },
      check([t1, t2]) {
        const r = solve([t1, t2]);
        return res(
          writeRegion(r),
          endsOf(solve([t1])),
          [leftOf(t2), ...endsOf(solve([t2]))],
          endsOf(r),
        );
      },
    }),

    /* ── 응용 ── */
    spec({
      key: "meet-and-cover-coefficients",
      format: "객관식",
      difficulty: "응용",
      title: "공통부분과 합친 범위로 정하는 이차부등식의 계수",
      ability: "reasoning",
      plan: "첫째 부등식을 풀고, 두 해를 합친 것이 모든 실수라는 조건에서 둘째 부등식의 해가 첫째 부등식의 해에서 빠진 범위를 덮어야 함을, 공통부분에서 다른 끝점을 읽어 둘째 부등식의 해를 정한 뒤 두 근으로 계수를 구한다.",
      why: "합친 범위로 한 끝점을, 공통부분으로 다른 끝점을 정하는 두 판단이 있다.",
      concepts: [1],
      pre: [QSOLVE, SYSTEM, FACTOR],
      prompt: `연립부등식 ${SYS}의 해가 $@$이고, 두 부등식 가운데 적어도 하나를 만족시키는 $x$의 값의 범위가 모든 실수일 때, $@$의 값은? (단, $a$, $b$는 상수이다.)`,
      args: [
        [-1, 3, ">", "right", 4, "a+b", 0],
        [-5, 1, ">", "right", 3, "2a+b", 1],
        [-2, 1, "\\ge", "left", -5, "2a+b", 2],
        [-3, 2, "\\ge", "right", 5, "a-b", 3],
        [-4, -1, "\\ge", "left", -6, "2a+b", 4],
      ] as [
        r1: number,
        r2: number,
        rel1: Rel,
        side: "right" | "left",
        far: number,
        target: Target,
        under: number,
      ][],
      make(
        r1: number,
        r2: number,
        rel1: Rel,
        side: "right" | "left",
        far: number,
        target: Target,
        under: number,
      ) {
        need(
          rel1 === ">" || rel1 === "\\ge",
          "첫째 부등식은 두 근의 바깥이어야 합니다.",
        );
        need(
          side === "right" ? far > r2 : far < r1,
          "끝점의 자리가 맞지 않습니다.",
        );
        const Q1: Qd = [1, r1, r2, rel1];
        const rel2: Rel = rel1 === ">" ? "\\le" : "<";
        const [lo, hi] = side === "right" ? [r1, far] : [far, r2];
        const Q2: Qd = [1, lo, hi, rel2];
        const [R1, R2] = [qRegion(Q1), qRegion(Q2)];
        const R = meet(R1, R2);
        need(R.length === 1, "공통부분이 한 구간이 아닙니다.");
        const [a, b] = [-(lo + hi), lo * hi];
        need(a !== 0 && b !== 0, "계수가 0입니다.");
        const [calc, value] = targetT(target, a, b);
        const gap = qRegion([1, r1, r2, rel1 === ">" ? "\\le" : "<"]);
        const other = side === "right" ? r1 : r2;
        const shown = regionT(R);
        need(/^\$[^$]+\$$/.test(shown), "해가 한 식이 아닙니다.");
        const by = (A: number, B: number, why: string): [number, string] => {
          const [c, v] = targetT(target, A, B);
          return [v, `${why} $${target}=${c}=${v}$로 계산했다.`];
        };
        const fromRoots = (p: number, q: number, why: string) =>
          by(
            -(p + q),
            p * q,
            `${why} $x^2+ax+b=${qFact([1, p, q, rel2])}=${qExpr([1, p, q, rel2])}$에서 $a=${-(p + q)}$, $b=${p * q}$로 놓고`,
          );
        const [p1, q1] = side === "right" ? [r2, far] : [far, r1];
        const raw: [number, string][] = [
          fromRoots(
            p1,
            q1,
            `두 해를 합친 범위를 생각하지 않고 공통부분만 보아 둘째 부등식의 해를 ${regionT(qRegion([1, p1, q1, rel2]))}로 놓았다.`,
          ),
          fromRoots(
            r1,
            r2,
            `공통부분을 생각하지 않고 둘째 부등식의 해가 첫째 부등식의 해에서 빠진 ${regionT(gap)}와 같다고 보았다.`,
          ),
          by(
            lo + hi,
            b,
            `둘째 부등식의 해가 ${regionT(R2)}임은 구했으나, 두 근의 합을 그대로 $a$로 놓아 $a=${lo}+${paren(hi)}=${lo + hi}$, $b=${b}$로 보고`,
          ),
          by(
            a,
            -b,
            `둘째 부등식의 해가 ${regionT(R2)}임은 구했으나, 두 근의 곱의 부호를 바꾸어 $a=${a}$, $b=${-b}$로 보고`,
          ),
          by(
            lo + hi,
            -b,
            `둘째 부등식의 해가 ${regionT(R2)}임은 구했으나, 두 근의 합과 곱의 부호를 모두 바꾸어 $a=${lo + hi}$, $b=${-b}$로 보고`,
          ),
        ];
        return {
          branch: `${side === "right" ? "공통부분이 큰 쪽" : "공통부분이 작은 쪽"}, ${rel1 === ">" ? "첫째 부등식에 등호가 없음" : "첫째 부등식에 등호가 있음"}`,
          slots: [
            qText(Q1),
            `x^2+ax+b${rs(rel2)}0`,
            shown.slice(1, -1),
            target,
          ],
          answer: `$${value}$`,
          steps: [
            qSolveT(Q1),
            `두 부등식 가운데 적어도 하나를 만족시키는 $x$가 모든 실수이려면, 첫째 부등식의 해에서 빠진 ${regionT(gap)}가 둘째 부등식의 해에 모두 들어가야 한다.`,
            `공통부분이 ${shown}이므로 둘째 부등식의 해의 한 끝은 $x=${far}$이다. 또 둘째 부등식의 해가 $x=${other}$보다 ${side === "right" ? "작은" : "큰"} 값까지 이어지면 공통부분에 $x${side === "right" ? "<" : ">"}${other}$인 값이 생기므로, 둘째 부등식의 해는 ${regionT(R2)}이다.`,
            `$x^2+ax+b${rs(rel2)}0$의 해가 ${regionT(R2)}이므로 $x^2+ax+b=${qFact(Q2)}=${qExpr(Q2)}$에서 $a=${a}$, $b=${b}$이다.`,
            `따라서 $${target}=${calc}=${value}$이다.`,
          ],
          wrong: ordered(value, raw, under),
        };
      },
      check([t1, t2, given, target]) {
        const R = solve([given]);
        const hits: [number, number][] = [];
        for (let u = -15; u <= 15; u++)
          for (let v = u; v <= 15; v++) {
            const ab = { a: -(u + v), b: u * v };
            if (!sameRegion(solve([t1, t2], ab), R)) continue;
            if (solve([negate(t1), negate(t2)], ab).length) continue;
            hits.push([ab.a, ab.b]);
          }
        need(hits.length === 1, "조건에 맞는 a, b가 하나가 아닙니다.");
        const [a, b] = hits[0];
        return res(int(E(fillText(target, { a, b }))), [
          eq("a", n(a)),
          eq("b", n(b)),
        ]);
      },
    }),
    spec({
      key: "rectangle-area-longer-side",
      format: "객관식",
      difficulty: "응용",
      title:
        "넓이와 두 변의 차의 조건을 함께 만족시키는 직사각형의 가로의 길이",
      ability: "problem_solving",
      plan: "가로의 길이를 x로 놓아 세로의 길이를 나타내고, 두 변의 길이가 양수인 조건, 넓이의 조건(이차부등식), 두 변의 차의 조건(일차부등식)을 연립한다.",
      why: "글을 세 부등식으로 옮기고 그 공통부분을 구해야 한다.",
      concepts: [1],
      pre: [SYSTEM, QSOLVE, FACTOR],
      prompt: `둘레의 길이가 $@$ m인 직사각형 모양의 꽃밭이 있다. 꽃밭의 가로의 길이를 $x$ m라 할 때, 꽃밭의 넓이가 $@$ m$^2$ 이상이고 가로의 길이가 세로의 길이보다 $@$ m 이상 길도록 하는 $x$의 값의 범위는?`,
      args: [
        [20, 16, 2],
        [24, 20, 4],
        [30, 44, 3],
        [28, 33, 1],
        [36, 65, 6],
      ] as [L: number, S: number, d: number][],
      make(L: number, S: number, d: number) {
        need(L % 2 === 0, "둘레의 반이 정수가 아닙니다.");
        const h = L / 2;
        const roots = intRoots(-h, S);
        need(!!roots, "넓이의 조건이 인수분해되지 않습니다.");
        const [p, q] = roots!;
        const m = F(h + d, 2);
        const back = F(h - d, 2);
        const Q: Qd = [1, p, q, "\\le"];
        const Pos = meet(single(">", 0), single("<", h));
        const Ar = qRegion(Q);
        const Dr = single("\\ge", m);
        const R = meetAll(Pos, Ar, Dr);
        need(R.length === 1, "범위가 한 구간이 아닙니다.");
        need(
          m.n / m.d > p && m.n / m.d < q,
          "길이의 조건이 넓이의 범위를 자르지 않습니다.",
        );
        const answer = regionT(R);
        const quad = `x^2-${h}x+${S}`;
        const eqs: [number, string][] = [
          [p, `$${quad}=0$`],
          [q, `$${quad}=0$`],
          [m.n / m.d, `$2x=${h + d}$`],
          [h, `$${h}-x=0$`],
        ];
        const why = (t: string, got: Region): [string, string] => [
          regionT(got),
          reached(t, got, R, eqs),
        ];
        // 보기의 끝값이 정답과 같고 등호만 갈리는 것을 앞에 두어, 값 몇 개를 넣어 보는 것만으로 정답이 남지 않게 한다.
        const list: [string, string][] = [
          why(
            `등호를 빼어 두 변의 길이의 차가 정확히 $${d}$ m인 경우를 버리고 $x>${num(m)}$로 보았다.`,
            meetAll(Pos, Ar, single(">", m)),
          ),
          why(
            `등호를 빼어 넓이가 정확히 $${S}$ m$^2$인 경우를 버리고 이차부등식을 $${qFact(Q)}<0$으로 풀었다.`,
            meetAll(Pos, qRegion([1, p, q, "<"]), Dr),
          ),
          why(
            `두 조건에서 모두 등호를 빼어 $x>${num(m)}$, $${qFact(Q)}<0$으로 풀었다.`,
            meetAll(Pos, qRegion([1, p, q, "<"]), single(">", m)),
          ),
          why(
            `두 변의 길이의 차에 대한 조건을 빠뜨리고 넓이의 조건과 $0<x<${h}$만 풀었다.`,
            meet(Pos, Ar),
          ),
          why(
            `세로의 길이가 가로의 길이보다 $${d}$ m 이상 길다고 거꾸로 읽어 $(${h}-x)-x\\ge ${d}$, 곧 $x\\le ${num(back)}$로 보았다.`,
            meetAll(Pos, Ar, single("\\le", back)),
          ),
        ].filter(([v]) => v !== "해는 없다");
        return {
          branch: `${m.d === 1 ? "길이의 경계가 정수" : "길이의 경계가 분수"}`,
          slots: [String(L), String(S), String(d)],
          answer,
          steps: [
            `가로의 길이가 $x$ m이면 세로의 길이는 $(${h}-x)$ m이고, 두 길이가 모두 양수이므로 $0<x<${h}$이다.`,
            `넓이가 $${S}$ m$^2$ 이상이므로 $x(${h}-x)\\ge ${S}$이고, 정리하면 $${quad}\\le 0$, 곧 $${qFact(Q)}\\le 0$이므로 ${regionT(Ar)}이다.`,
            `가로의 길이가 세로의 길이보다 $${d}$ m 이상 길므로 $x-(${h}-x)\\ge ${d}$, 곧 $2x\\ge ${h + d}$이므로 $x\\ge ${num(m)}$이다.`,
            `세 범위 $0<x<${h}$, ${regionT(Ar)}, $x\\ge ${num(m)}$의 공통부분은 ${answer}이다.`,
            `따라서 구하는 범위는 ${answer}이다.`,
          ],
          wrong: texts(answer, list),
        };
      },
      check([L, S, d]) {
        const h = Number(L) / 2;
        const r = solve([
          `x(${h}-x)\\ge ${S}`,
          `x-(${h}-x)\\ge ${d}`,
          `x>0`,
          `${h}-x>0`,
        ]);
        return res(writeRegion(r), [
          minus(n(Number(S)), E(`x(${h}-x)`)),
          ...endsOf(r),
        ]);
      },
    }),
    spec({
      key: "absolute-quadratic-integer-count",
      format: "단답형",
      difficulty: "응용",
      title: "절댓값 안이 이차식인 부등식을 만족시키는 정수의 개수",
      ability: "calculation",
      plan: "|f(x)|<k 를 -k<f(x)<k 로 고쳐 두 이차부등식의 연립으로 풀고, 두 해의 공통부분의 정수를 센다. 아래쪽 부등식 f(x)>-k 도 정수를 뺀다.",
      why: "절댓값을 연립이차부등식으로 바꾸고 두 이차부등식을 푸는 계산이다.",
      concepts: [2, 1],
      pre: [ABS, QSOLVE, QDISC],
      prompt: `부등식 $@$를 만족시키는 정수 $x$는 모두 몇 개인지 구하시오.`,
      args: [
        [-5, 0, "<", 6],
        [-1, -7, "\\le", 5],
        [4, -1, "<", 4],
        [-3, -9, "\\le", 9],
        [-2, -12, "\\le", 12],
      ] as [b: number, c: number, rel: Rel, k: number][],
      make(b: number, c: number, rel: Rel, k: number) {
        need(rel === "<" || rel === "\\le", "절댓값이 작은 쪽만 씁니다.");
        const f = qT(1, b, c);
        const up = intRoots(b, c - k);
        need(!!up, "위쪽 부등식이 인수분해되지 않습니다.");
        const U: Qd = [1, up![0], up![1], rel];
        const lowRel: Rel = rel === "<" ? ">" : "\\ge";
        const lowT = `${qT(1, b, c + k)}${rs(lowRel)}0`;
        const low = intRoots(b, c + k);
        const D = b * b - 4 * (c + k);
        need(
          !!low || D < 0 || (D === 0 && lowRel === "\\ge"),
          "아래쪽 부등식이 늘 성립하지 않습니다.",
        );
        const Lr: Region = low ? qRegion([1, low[0], low[1], lowRel]) : [{}];
        const Ur = qRegion(U);
        const R = meet(Ur, Lr);
        const z = ints(R);
        need(z.length > 1, "정수가 너무 적습니다.");
        need(
          !!low && ints(Ur).length !== z.length,
          "아래쪽 부등식을 빠뜨려도 정수의 개수가 같습니다.",
        );
        const lowStep = low
          ? qSolveT([1, low[0], low[1], lowRel])
          : D < 0
            ? `$${lowT}$은 좌변의 판별식이 $${paren(b)}^2-4\\times ${paren(c + k)}=${D}<0$이므로 모든 실수 $x$에 대하여 성립한다.`
            : `$${lowT}$은 $(${expr([1, b / 2])})^2\\ge 0$이므로 모든 실수 $x$에 대하여 성립한다.`;
        return {
          branch: `${strict(rel) ? "등호 없음" : "등호 있음"}, ${runs(z).length === 1 ? "정수가 한 묶음" : "정수가 두 묶음"}`,
          slots: [`|${f}|${rs(rel)}${k}`],
          answer: `$${z.length}$`,
          steps: [
            `주어진 부등식은 $-${k}${rs(rel)}${f}${rs(rel)}${k}$와 같고, 이것은 연립부등식 $${lowT}$, $${qT(1, b, c - k)}${rs(rel)}0$과 같다.`,
            qSolveT(U),
            lowStep,
            `${meetT(Ur, Lr, R)} 이 범위의 정수 $x$는 ${listT(z)}이다.`,
            `따라서 정수 $x$의 개수는 $${countT(z)}$이다.`,
          ],
        };
      },
      check([t]) {
        const m = /^\|(.+)\|(<|\\le )(.+)$/.exec(t);
        need(!!m, "|f(x)|<k 꼴이 아닙니다.");
        const [inner, k] = [E(m![1]), n(Number(m![3]))];
        const r = solve([t]);
        return res(integers(r).length, [
          minus(inner, k),
          plus(inner, k),
          ...endsOf(r),
        ]);
      },
    }),
    spec({
      key: "product-and-squares-integer-count",
      format: "단답형",
      difficulty: "응용",
      title: "두 수의 곱과 제곱의 합의 조건을 함께 만족시키는 정수의 개수",
      ability: "problem_solving",
      plan: "두 수를 x, x+d 로 놓아 곱의 조건과 제곱의 합의 조건을 각각 이차부등식으로 옮기고, 두 해의 공통부분의 정수를 센다.",
      why: "말로 된 두 조건을 이차부등식 둘로 옮기고 공통부분을 구해야 한다.",
      concepts: [2],
      pre: [SYSTEM, QSOLVE, FACTOR],
      prompt: `정수 $x$에 대하여 두 수 $x$, $x+@$의 곱은 $@$ 이하이고, 두 수의 제곱의 합은 $@$보다 크다. 이를 만족시키는 정수 $x$의 개수를 구하시오.`,
      args: [
        [2, 15, 10],
        [3, 28, 17],
        [1, 30, 5],
        [4, 45, 16],
        [5, 14, 37],
      ] as [d: number, P: number, S: number][],
      make(d: number, P: number, S: number) {
        const one = intRoots(d, -P);
        need(!!one, "곱의 조건이 인수분해되지 않습니다.");
        need((d * d - S) % 2 === 0, "제곱의 합의 조건을 2로 나눌 수 없습니다.");
        const half = (d * d - S) / 2;
        const two = intRoots(d, half);
        need(!!two, "제곱의 합의 조건이 인수분해되지 않습니다.");
        const A: Qd = [1, one![0], one![1], "\\le"];
        const B: Qd = [1, two![0], two![1], ">"];
        const [Ar, Br] = [qRegion(A), qRegion(B)];
        const R = meet(Ar, Br);
        const z = ints(R);
        need(z.length > 1, "정수가 너무 적습니다.");
        return {
          // 두 식의 근은 모두 x=-d/2 에 대하여 대칭이어서 정수는 늘 두 묶음이다. 대칭의 중심이 정수인지로 가른다.
          branch: `${runs(z).length === 1 ? "정수가 한 묶음" : "정수가 두 묶음"}, ${d % 2 ? "대칭의 중심이 정수가 아님" : "대칭의 중심이 정수"}`,
          slots: [String(d), String(P), String(S)],
          answer: `$${z.length}$`,
          steps: [
            `두 수는 $x$, $x+${d}$이므로 곱의 조건은 $x(x+${d})\\le ${P}$, 제곱의 합의 조건은 $x^2+(x+${d})^2>${S}$이다.`,
            `$x(x+${d})\\le ${P}$에서 $${qT(1, d, -P)}\\le 0$, 곧 $${qFact(A)}\\le 0$이므로 ${regionT(Ar)}이다.`,
            `$x^2+(x+${d})^2>${S}$에서 $${qT(2, 2 * d, d * d - S)}>0$이고, 양변을 $2$로 나누면 $${qT(1, d, half)}>0$, 곧 $${qFact(B)}>0$이므로 ${regionT(Br)}이다.`,
            `${meetT(Ar, Br, R)} 이 범위의 정수 $x$는 ${listT(z)}이다.`,
            `따라서 정수 $x$의 개수는 $${countT(z)}$이다.`,
          ],
        };
      },
      check([d, P, S]) {
        const t1 = `x(x+${d})\\le ${P}`;
        const t2 = `x^2+(x+${d})^2>${S}`;
        const r = solve([t1, t2]);
        return res(integers(r).length, [leftOf(t1), leftOf(t2), ...endsOf(r)]);
      },
    }),
    spec({
      key: "obtuse-triangle-sides-reason",
      format: "서술형",
      difficulty: "응용",
      title: "세 변의 길이가 일차식인 둔각삼각형이 될 조건",
      ability: "problem_solving",
      plan: "가장 긴 변을 찾아 삼각형이 될 조건(일차부등식)과 그 변의 맞은편 각이 둔각일 조건(이차부등식)을 세우고, 두 해의 공통부분을 구한다.",
      why: "가장 긴 변을 정하고, 둔각의 조건만이 아니라 삼각형이 될 조건까지 함께 세워야 한다.",
      concepts: [1],
      pre: [SYSTEM, QSOLVE, FACTOR],
      prompt: `세 변의 길이가 $x$, $x+@$, $x+@$인 삼각형이 둔각삼각형이 되도록 하는 $x$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
      args: [
        [7, 8],
        [7, 9],
        [17, 18],
        [23, 25],
        [1, 9],
      ] as [a: number, b: number][],
      make(a: number, b: number) {
        need(0 < a && a < b, "x+b 가 가장 긴 변이어야 합니다.");
        const t = b - a;
        const roots = intRoots(-2 * t, a * a - b * b);
        need(!!roots, "둔각의 조건이 인수분해되지 않습니다.");
        const Q: Qd = [1, roots![0], roots![1], "<"];
        const Qr = qRegion(Q);
        const Tr = single(">", t);
        const R = meet(Qr, Tr);
        need(R.length === 1 && roots![0] < 0, "범위가 한 구간이 아닙니다.");
        const answer = regionT(R);
        const quad = qT(1, -2 * t, a * a - b * b);
        return {
          branch: `가장 긴 변과 나머지 두 변의 차가 ${t === 1 ? "1" : "1보다 큼"}`,
          slots: [String(a), String(b)],
          answer,
          steps: [
            `$x>0$이므로 세 변 가운데 가장 긴 변은 길이가 $x+${b}$인 변이고, 둔각삼각형이면 둔각은 이 변의 맞은편에 있다.`,
            [
              `삼각형이 되려면 가장 긴 변의 길이가 나머지 두 변의 길이의 합보다 작아야 하므로 $x+${b}<x+(x+${a})$, 곧 $x>${t}$이다.`,
              `가장 긴 변이 길이가 $x+${b}$인 변임은 찾았으나 삼각형이 될 조건을 부등식으로 세우지 못했다.`,
              `두 변의 길이의 합이 나머지 한 변의 길이보다 크다는 부등식 셋을 모두 세워 풀면 공통부분 $x>${t}$를 얻는다.`,
              `삼각형이 될 조건을 빠뜨리고 변의 길이가 양수라는 $x>0$만 썼다.`,
            ],
            [
              `가장 긴 변의 맞은편 각이 둔각이려면 $(x+${b})^2>x^2+(x+${a})^2$이어야 한다. 정리하면 $${quad}<0$, 곧 $${qFact(Q)}<0$이므로 ${regionT(Qr)}이다.`,
              `둔각이 될 조건 $(x+${b})^2>x^2+(x+${a})^2$은 세웠으나 이차부등식으로 정리하여 풀지 못했다.`,
              `$x^2+(x+${a})^2-(x+${b})^2<0$으로 놓고 정리해도 $${qFact(Q)}<0$이 되어 ${regionT(Qr)}를 얻는다.`,
              `부등호를 거꾸로 세워 $(x+${b})^2<x^2+(x+${a})^2$, 곧 예각삼각형이 될 조건을 풀었다.`,
            ],
            [
              `두 조건의 공통부분을 구하면 ${answer}이다.`,
              `공통부분의 범위는 바르게 잡았으나 끝점이 포함되는지를 바르게 정하지 못했다.`,
              `${regionT(Qr)} 가운데 삼각형이 되는 $x>${t}$만 남기면 ${answer}이다.`,
              `둔각의 조건과 $x>0$만 써서 ${regionT(meet(Qr, single(">", 0)))}로 답했다.`,
            ],
            `따라서 구하는 범위는 ${answer}이다.`,
          ],
        };
      },
      check([a, b]) {
        const obtuse = `(x+${b})^2>x^2+(x+${a})^2`;
        const r = solve([obtuse, `x+${b}<x+(x+${a})`, `x>0`]);
        return res(
          writeRegion(r),
          [n(Number(b) - Number(a))],
          [posLead(leftOf(obtuse))],
          endsOf(r),
        );
      },
    }),
    spec({
      key: "both-equations-real-roots-reason",
      format: "서술형",
      difficulty: "응용",
      title: "두 이차방정식이 모두 실근을 가질 조건",
      ability: "reasoning",
      plan: "두 이차방정식이 모두 실근을 가지려면 두 판별식이 모두 0 이상이어야 하므로, 두 판별식에 대한 이차부등식을 각각 풀어 공통부분을 구한다. 끝점이 겹치는 한 점은 따로 따진다.",
      why: "실근을 가질 조건을 판별식의 부등식 둘로 옮기고, 두 조건을 함께 만족시키는 공통부분을 잡아야 한다.",
      concepts: [1],
      pre: [DISCRIMINANT, QSOLVE, SYSTEM],
      prompt: `두 이차방정식 $@=0$, $@=0$이 모두 실근을 갖도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
      args: [
        [-2, 3, 1, -2, 4],
        [-1, 2, 2, -2, 6],
        [1, 4, 2, 0, 4],
        [0, 5, -1, -3, 1],
        [-3, 1, -1, -4, 2],
      ] as [r1: number, r2: number, m: number, p: number, q: number][],
      make(r1: number, r2: number, m: number, p: number, q: number) {
        need(p + q === 2 * m, "둘째 판별식의 두 근의 합이 맞지 않습니다.");
        const [c1, d1] = [r1 + r2, -r1 * r2];
        const e = m * m + p * q;
        const eq1 = `x^2-2kx${tail(expr([c1, d1], "k"))}`;
        const eq2 = `x^2+2${m === 0 ? "k" : `(${expr([1, m], "k")})`}x+2k^2${e === 0 ? "" : e > 0 ? `+${e}` : `${e}`}`;
        const R1 = qRegion([1, r1, r2, "\\ge"]);
        const R2 = qRegion([1, p, q, "\\le"]);
        const R = meet(R1, R2);
        need(R.length > 0, "공통부분이 없습니다.");
        const answer = regionT(R, "k");
        const points = R.filter(
          (iv) => iv.lo && iv.hi && near(iv.lo.v, iv.hi.v),
        );
        const kq = (cs: number[]) => expr(cs, "k");
        const kf = (u: number, v: number) => factL(u, v, "k");
        const inner = kq([c1, d1]);
        const four = d1 === 0 ? `4\\times ${inner}` : `4(${inner})`;
        const less1 = d1 === 0 ? inner : `(${inner})`;
        const mSq = m === 0 ? "k^2" : `(${kq([1, m])})^2`;
        return {
          branch: `${points.length ? "끝점 한 곳에서 두 범위가 만남" : "끝점에서 만나지 않음"}, ${R.length > 1 ? "공통부분이 둘로 나뉨" : "공통부분이 하나"}`,
          slots: [eq1, eq2],
          answer,
          steps: [
            `두 이차방정식이 모두 실근을 가지려면 두 판별식이 모두 $0$ 이상이어야 한다.`,
            [
              `$${eq1}=0$의 판별식을 $D_1$이라 할 때, $x$의 계수의 절반 $b'=-k$를 쓰면 $\\dfrac{D_1}{4}=(-k)^2-${less1}=${kq([1, -c1, -d1])}\\ge 0$이므로 $${kf(r1, r2)}\\ge 0$에서 ${regionT(R1, "k")}이다.`,
              `$\\dfrac{D_1}{4}=${kq([1, -c1, -d1])}\\ge 0$까지 정리했으나 $k$의 범위를 구하지 못했다.`,
              `$D_1=4k^2-${four}\\ge 0$으로 계산하여 양변을 $4$로 나누어도 ${regionT(R1, "k")}를 얻는다.`,
              `짝수 공식과 일반 공식을 섞어 $\\dfrac{D_1}{4}=k^2-${four}$로 놓았다.`,
            ],
            [
              `$${eq2}=0$의 판별식을 $D_2$라 할 때, $x$의 계수의 절반 $b'=${kq([1, m])}$를 쓰면 $\\dfrac{D_2}{4}=${mSq}-(2k^2${e === 0 ? "" : e > 0 ? `+${e}` : `${e}`})=${kq([-1, p + q, -p * q])}\\ge 0$이므로, 양변에 $-1$을 곱하면 $${kq([1, -(p + q), p * q])}\\le 0$, 곧 $${kf(p, q)}\\le 0$에서 ${regionT(R2, "k")}이다.`,
              `$\\dfrac{D_2}{4}=${kq([-1, p + q, -p * q])}\\ge 0$까지 정리했으나 $k$의 범위를 구하지 못했다.`,
              `$\\dfrac{D_2}{4}=-${kf(p, q)}$로 인수분해하여 이차함수의 그래프가 $k$축 위쪽에 있거나 만나는 범위를 읽어도 ${regionT(R2, "k")}를 얻는다.`,
              `양변에 $-1$을 곱하면서 부등호의 방향을 바꾸지 않아 ${regionT(qRegion([1, p, q, "\\ge"]), "k")}로 보았다.`,
            ],
            [
              `두 범위를 수직선 위에 함께 나타내면 공통부분은 ${answer}이다.${points.length ? ` 이때 $k=${points[0].lo!.t}$는 두 범위의 끝점이 만나는 곳으로 두 범위에 모두 들어가므로 빠뜨리지 않는다.` : ""}`,
              `공통부분의 범위는 바르게 잡았으나 끝점이 포함되는지${points.length ? "나 두 범위가 만나는 한 점을" : "를"} 바르게 정하지 못했다.`,
              `둘째 조건의 범위 ${regionT(R2, "k")}에서 첫째 조건을 만족시키는 $k$만 남기면 ${answer}이다.`,
              `두 범위를 합쳐 ${regionT(join(R1, R2), "k")}로 답했다.`,
            ],
            `따라서 구하는 범위는 ${answer}이다.`,
          ],
        };
      },
      check([e1, e2]) {
        const quarter = (text: string) => {
          const s = E(text);
          const [A, B, C] = [2, 1, 0].map((p) => coef(s, "x", p));
          const half = times(B, n(1, 2));
          return minus(times(half, half), times(A, C));
        };
        const [D1, D2] = [quarter(e1), quarter(e2)];
        // 판별식은 일차항의 계수의 부호를 보지 않으므로, 해설에 적은 b/2 를 사실로 둔다.
        const halfB = (text: string) => times(coef(E(text), "x", 1), n(1, 2));
        const r = letterRange(
          (v) => sign(put(D1, "k", v)) >= 0 && sign(put(D2, "k", v)) >= 0,
          -12,
          12,
          2,
        );
        return res(
          writeRegion(r, "k"),
          [D1, eq("b'", halfB(e1))],
          [minus(n(0), D2), eq("b'", halfB(e2))],
          endsOf(r),
        );
      },
    }),

    /* ── 심화하 ── */
    spec({
      key: "no-solution-moving-interval",
      format: "객관식",
      // 둘째 검토: 정수의 개수 유형(판단 하나 + 등호)과 난도를 맞바꾸었다 — 이 유형은 «해가 없다»를
      // «빠진 범위 안에 든다»로 바꾸어 두 끝 a, a+w 를 따로 묶는 판단과 끝값의 등호 판단이 있다.
      difficulty: "심화중",
      title: "연립부등식의 해가 없도록 하는 상수의 범위",
      ability: "reasoning",
      plan: "고정된 이차부등식의 해를 구하고, 문자가 든 이차부등식의 해를 두 근 a, a+w 로 나타낸 뒤, 두 해가 겹치지 않으려면 한쪽 해가 다른 쪽 해에서 빠진 범위 안에 들어가야 함을 쓰고, 양 끝값에서 두 해가 한 점에서 겹치는지 따로 따진다.",
      why: "«해가 없다»를 «빠진 범위 안에 들어간다»로 바꾸는 판단과, 끝값에서 등호가 되는지 따로 따지는 판단이 있다.",
      concepts: [1],
      pre: [QSOLVE, SYSTEM, FACTOR],
      prompt: `연립부등식 ${SYS}의 해가 없도록 하는 실수 $a$의 값의 범위는?`,
      args: [
        [[1, -2, 3, ">"], 2, "<"],
        [[1, -3, 4, "\\ge"], 3, "\\le"],
        [[1, 1, 3, "\\le"], 4, ">"],
        [[1, -3, 1, "<"], 6, "\\ge"],
        [[1, -1, 2, "\\le"], 4, "\\ge"],
      ] as [Q1: Qd, w: number, rel2: Rel][],
      make(Q1: Qd, w: number, rel2: Rel) {
        const [, p, q, rel1] = Q1;
        const F1 = qRegion(Q1);
        const outer1 = rel1 === ">" || rel1 === "\\ge";
        const outer2 = rel2 === ">" || rel2 === "\\ge";
        need(
          outer1 !== outer2,
          "한쪽은 두 근의 바깥, 다른 쪽은 사이여야 합니다.",
        );
        const M = (v: number) => qRegion([1, v, v + w, rel2]);
        // 두 해가 끝점에서 한 점으로 겹칠 수 있는 것은 두 부등식에 모두 등호가 있을 때뿐이다.
        const tight = !strict(rel1) && !strict(rel2);
        const [aLo, aHi] = outer1 ? [p, q - w] : [q - w, p];
        need(aLo < aHi, "a의 범위가 한 점이거나 없습니다.");
        const rng = (lo: Rel, hi: Rel, u = aLo, v = aHi) =>
          meet(single(lo, u), single(hi, v));
        const A = tight ? rng(">", "<") : rng("\\ge", "\\le");
        const answer = regionT(A, "a");
        for (const v of [aLo - 1, aLo, aLo + 1, aHi, aHi + 1])
          need(
            (meet(F1, M(v)).length === 0) === holdsIn(A, v),
            "a의 범위가 해가 없을 조건과 맞지 않습니다.",
          );
        const st = (r: Rel) => (strict(r) ? "<" : "\\le");
        const Mtext = outer2
          ? `$x${rs(st(rel2))}a$ 또는 $x${rs(strict(rel2) ? ">" : "\\ge")}a+${w}$`
          : `$a${rs(st(rel2))}x${rs(st(rel2))}a+${w}$`;
        const touch = outer1 ? [p, q] : [q, p];
        const at = (v: number, x0: number) =>
          meet(F1, M(v)).length
            ? `$a=${v}$이면 둘째 부등식의 해가 ${regionT(M(v))}이어서 $x=${x0}$에서 첫째 부등식의 해와 겹치므로 $a=${v}$는 범위에서 빠지`
            : `$a=${v}$이면 둘째 부등식의 해가 ${regionT(M(v))}이어서 첫째 부등식의 해와 겹치지 않으므로 $a=${v}$는 범위에 들어가`;
        const last = (s: string) =>
          s.replace(/빠지$/, "빠진다").replace(/들어가$/, "들어간다");
        const shown = regionT(rng("\\ge", "\\le"), "a");
        const gap = regionT(qRegion([1, p, q, strict(rel1) ? "\\le" : "<"]));
        const Htext = `$a${rs(strict(rel2) ? "\\le" : "<")}x${rs(strict(rel2) ? "\\le" : "<")}a+${w}$`;
        const said = (got: Region) => regionT(got, "a");
        const list = (
          [
            [
              said(tight ? rng("\\ge", "\\le") : rng(">", "<")),
              tight
                ? `끝값 $a=${aLo}$, $a=${aHi}$에서 두 해가 한 점에서 겹치는 것을 놓쳐 등호를 넣었다.`
                : `끝값 $a=${aLo}$, $a=${aHi}$에서도 두 해가 겹친다고 보아 등호를 뺐다.`,
            ],
            [
              said(
                join(
                  single(tight ? "\\le" : "<", aLo),
                  single(tight ? "\\ge" : ">", aHi),
                ),
              ),
              `해가 없을 조건 대신 해가 있을 조건을 구하여, 끝값이 포함되는지까지 거꾸로 된 ${said(join(single(tight ? "\\le" : "<", aLo), single(tight ? "\\ge" : ">", aHi)))}로 보았다.`,
            ],
            ...(outer1
              ? ([
                  [
                    said(
                      tight ? rng(">", "<", p, q) : rng("\\ge", "\\le", p, q),
                    ),
                    `둘째 부등식의 해의 한 끝 $x=a$만 빠진 범위에 넣고 다른 끝 $x=a+${w}$를 따지지 않아, $a$의 위 끝을 $${q - w}+${w}=${q}$로 잡아 ${said(tight ? rng(">", "<", p, q) : rng("\\ge", "\\le", p, q))}로 보았다.`,
                  ],
                  [
                    said(
                      tight
                        ? rng(">", "<", p + w, q)
                        : rng("\\ge", "\\le", p + w, q),
                    ),
                    `이차방정식 $x^2-(2a+${w})x+a^2+${w}a=0$의 두 근을 $a$, $a-${w}$로 잘못 보아 $a-${w}${tight ? ">" : "\\ge "}${p}$, $a${tight ? "<" : "\\le "}${q}$, 곧 $a${tight ? ">" : "\\ge "}${p}+${w}$, $a${tight ? "<" : "\\le "}${q - w}+${w}$인 ${said(tight ? rng(">", "<", p + w, q) : rng("\\ge", "\\le", p + w, q))}로 보았다.`,
                  ],
                  [
                    said(single(tight ? ">" : "\\ge", p)),
                    `두 끝 가운데 하나만 따져 $a${tight ? ">" : "\\ge "}${p}$로 보았다.`,
                  ],
                ] as [string, string][])
              : ([
                  [
                    said(
                      tight
                        ? rng(">", "<", q, p + w)
                        : rng("\\ge", "\\le", q, p + w),
                    ),
                    `이차방정식 $x^2-(2a+${w})x+a^2+${w}a=0$의 두 근을 $a-${w}$, $a$로 잘못 보아 $a-${w}${tight ? "<" : "\\le "}${p}$, $a${tight ? ">" : "\\ge "}${q}$, 곧 $a${tight ? "<" : "\\le "}${p}+${w}$, $a${tight ? ">" : "\\ge "}${q - w}+${w}$인 ${said(tight ? rng(">", "<", q, p + w) : rng("\\ge", "\\le", q, p + w))}로 보았다.`,
                  ],
                  [
                    said(single(tight ? "<" : "\\le", p)),
                    `두 끝 가운데 하나만 따져 $a${tight ? "<" : "\\le "}${p}$로 보았다.`,
                  ],
                ] as [string, string][])),
          ] as [string, string][]
        ).filter(([v]) => v !== "해는 없다");
        return {
          branch: `${outer1 ? "고정된 해가 두 근의 바깥" : "고정된 해가 두 근의 사이"}, ${tight ? "끝값에서 등호가 안 됨" : "끝값에서 등호가 됨"}`,
          slots: [qText(Q1), `x^2-(2a+${w})x+a^2+${w}a${rs(rel2)}0`],
          answer,
          steps: [
            qSolveT(Q1),
            `둘째 부등식의 좌변을 인수분해하면 $(x-a)(x-a-${w})${rs(rel2)}0$이고, $a<a+${w}$이므로 둘째 부등식의 해는 ${Mtext}이다.`,
            outer1
              ? `두 해가 겹치지 않으려면 둘째 부등식의 해가 첫째 부등식의 해에서 빠진 ${gap} 안에 있어야 한다. $a<${p}$이거나 $a+${w}>${q}$이면 그렇게 될 수 없으므로 ${shown}인 경우만 보면 된다.`
              : `두 해가 겹치지 않으려면 첫째 부등식의 해 ${regionT(F1)}가 둘째 부등식의 해에서 빠진 ${Htext} 안에 있어야 한다. $a>${p}$이거나 $a+${w}<${q}$이면 그렇게 될 수 없으므로 ${shown}인 경우만 보면 된다.`,
            `$${aLo}<a<${aHi}$이면 두 해가 겹치지 않는다. 끝값을 따로 보면 ${at(aLo, touch[0])}고, ${last(at(aHi, touch[1]))}.`,
            `따라서 구하는 범위는 ${answer}이다.`,
          ],
          wrong: texts(answer, list),
        };
      },
      check([t1, t2]) {
        windowWidth(t2);
        const A = letterRange(
          (v) => solve([t1, t2], { a: v }).length === 0,
          -12,
          12,
          2,
        );
        return res(writeRegion(A, "a"), [leftOf(t1), ...endsOf(A)]);
      },
    }),
    spec({
      key: "moving-interval-covers-system",
      format: "객관식",
      difficulty: "심화하",
      title: "연립부등식의 해를 모두 품는 부등식의 정수인 상수의 개수",
      ability: "understanding",
      plan: "연립부등식의 해를 구해 두 끝을 찾고(두 부등식이 끝을 하나씩 정한다), 문자가 든 부등식의 해 a-k, a+k 사이의 범위가 그 두 끝을 품을 조건을 끝점이 해에 드는지에 따라 등호까지 정한 뒤 정수 a 를 센다.",
      why: "두 부등식이 해의 끝을 하나씩 정한다는 판단과, 끝점이 해에 드는지에 따라 등호를 정하는 판단이 있다.",
      concepts: [1, 2],
      pre: [SYSTEM, QSOLVE, FACTOR],
      prompt: `연립부등식 ${SYS}의 해가 모두 부등식 $@$의 해에 속하도록 하는 정수 $a$의 개수는?`,
      args: [
        [[1, -2, 3, "\\le"], [1, -4, 1, ">"], 4, "\\le", 2],
        // 반지름이 해의 길이와 같던 63 · 64 · 65 를 가른다(검토 4): 63 은 반지름 7, 65 는 5.
        // 붙임의 36(반지름 6)은 답이 7 로 62 와 같아 49 로 했다.
        [[1, -4, 2, "\\le"], [1, -3, 5, "<"], 7, "<", 0],
        [[1, -2, 4, "<"], [1, -2, 1, "\\ge"], 3, "<", 1],
        [[1, -5, 3, "<"], [1, -1, 4, "\\le"], 5, "<", 3],
        [[1, -5, 2, "\\le"], [1, -1, 7, "\\le"], 6, "\\le", 4],
      ] as [Q1: Qd, Q2: Qd, k: number, rel: Rel, under: number][],
      make(Q1: Qd, Q2: Qd, k: number, rel: Rel, under: number) {
        need(
          rel === "<" || rel === "\\le",
          "둘째 부등식의 해는 두 근 사이여야 합니다.",
        );
        const [R1, R2] = [qRegion(Q1), qRegion(Q2)];
        const S = meet(R1, R2);
        need(
          S.length > 0 && !!S[0].lo && !!S.at(-1)!.hi,
          "해가 유한하지 않습니다.",
        );
        const lo = S[0].lo!;
        const hi = S.at(-1)!.hi!;
        type E2 = { v: number; in: boolean; t: string };
        // 끝마다 «등호가 안 되는가». 품는 부등식에 등호가 없고 그 끝이 해에 들 때만 안 된다.
        const byEnds = (
          kk: number,
          sLo: boolean,
          sHi: boolean,
          L: E2 = lo,
          H: E2 = hi,
        ) => {
          const z: number[] = [];
          for (let v = -60; v <= 60; v++) {
            const [x1, x2] = [v - kk, v + kk];
            const okLo = x1 < L.v - 1e-9 || (near(x1, L.v) && !sLo);
            const okHi = x2 > H.v + 1e-9 || (near(x2, H.v) && !sHi);
            if (okLo && okHi) z.push(v);
          }
          return z;
        };
        const by = (kk: number, rr: Rel, L: E2 = lo, H: E2 = hi) =>
          byEnds(kk, strict(rr) && L.in, strict(rr) && H.in, L, H);
        const z = by(k, rel);
        const [sLo, sHi] = [strict(rel) && lo.in, strict(rel) && hi.in];
        need(z.length >= 2 && runs(z).length === 1, "정수 a가 너무 적습니다.");
        const loRel: Rel = strict(rel) && lo.in ? "<" : "\\le";
        const hiRel: Rel = strict(rel) && hi.in ? ">" : "\\ge";
        const loSay = strict(rel)
          ? lo.in
            ? `$x=${lo.t}$는 연립부등식의 해에 들어가므로 $a-${k}<${lo.t}$이어야 하고`
            : `$x=${lo.t}$는 연립부등식의 해에 들어가지 않으므로 $a-${k}\\le ${lo.t}$이면 되고`
          : `$a-${k}\\le ${lo.t}$이어야 하고`;
        const hiSay = strict(rel)
          ? hi.in
            ? `$x=${hi.t}$는 연립부등식의 해에 들어가므로 $a+${k}>${hi.t}$이어야 한다`
            : `$x=${hi.t}$는 연립부등식의 해에 들어가지 않으므로 $a+${k}\\ge ${hi.t}$이면 된다`
          : `$a+${k}\\ge ${hi.t}$이어야 한다`;
        const aR = meet(
          single(hiRel === ">" ? ">" : "\\ge", hi.v - k),
          single(loRel === "<" ? "<" : "\\le", lo.v + k),
        );
        const told = (
          zz: number[],
          why: string,
        ): [number, string] | undefined =>
          zz.length > 0 && runs(zz).length === 1
            ? [
                zz.length,
                zz.length === 1
                  ? `${why} 정수 $a$는 $${zz[0]}$의 $1$개로 셌다.`
                  : `${why} 정수 $a$를 $${zz[0]}$부터 $${zz.at(-1)!}$까지 $${countT(zz)}$개로 셌다.`,
              ]
            : undefined;
        const edge = (r: Region) => ({
          L: { ...r[0].lo! },
          H: { ...r.at(-1)!.hi! },
        });
        const bounded = (r: Region) =>
          r.length > 0 && !!r[0].lo && !!r.at(-1)!.hi;
        const raw = [
          told(
            byEnds(k, !sLo, sHi),
            sLo
              ? `$x=${lo.t}$가 연립부등식의 해에 들어가는 것을 놓쳐 $a-${k}\\le ${lo.t}$로 놓고`
              : `$x=${lo.t}$ 쪽에서 등호가 성립하면 안 된다고 보아 $a-${k}<${lo.t}$로 놓고`,
          ),
          told(
            byEnds(k, sLo, !sHi),
            sHi
              ? `$x=${hi.t}$가 연립부등식의 해에 들어가는 것을 놓쳐 $a+${k}\\ge ${hi.t}$로 놓고`
              : `$x=${hi.t}$ 쪽에서 등호가 성립하면 안 된다고 보아 $a+${k}>${hi.t}$로 놓고`,
          ),
          told(
            strict(rel) ? byEnds(k, false, false) : byEnds(k, true, true),
            strict(rel)
              ? `끝점에서도 등호가 성립해도 된다고 보아 $a-${k}\\le ${lo.t}$, $a+${k}\\ge ${hi.t}$로 놓고`
              : `끝점에서는 등호가 성립하면 안 된다고 보아 $a-${k}<${lo.t}$, $a+${k}>${hi.t}$로 놓고`,
          ),
          told(
            by(k * k, rel),
            `부등식 $x^2-2ax+a^2-${k * k}${rs(rel)}0$의 해를 $a-${k * k}${rs(rel)}x${rs(rel)}a+${k * k}$로 보아 $a-${k * k}${rs(loRel)}${lo.t}$, $a+${k * k}${rs(hiRel)}${hi.t}$로 놓고`,
          ),
          told(
            byEnds(k, false, false, hi, lo),
            `두 해의 끝이 맞닿기만 해도 된다고 보아 $a-${k}\\le ${hi.t}$, $a+${k}\\ge ${lo.t}$로 놓고`,
          ),
          ...(() => {
            const zs = ints(S);
            if (zs.length < 2 || (zs[0] === lo.v && zs.at(-1) === hi.v))
              return [];
            const [z0, z1] = [zs[0], zs.at(-1)!];
            const at = (v: number): E2 => ({ v, in: true, t: String(v) });
            // 품는 부등식에 등호가 없으면 정수 끝을 품는 데에도 등호가 없어야 하므로, 등호를 넣은 오류까지 적는다
            // (정수만 품는 오류 하나로는 정답이 나온다).
            return [
              told(
                byEnds(k, false, false, at(z0), at(z1)),
                strict(rel)
                  ? `연립부등식의 해 가운데 정수 ${listT(zs)}만 품으면 되고 그 끝에서는 등호가 성립해도 된다고 보아 $a-${k}\\le ${z0}$, $a+${k}\\ge ${z1}$로 놓고`
                  : `연립부등식의 해 가운데 정수 ${listT(zs)}만 품으면 된다고 보아 $a-${k}\\le ${z0}$, $a+${k}\\ge ${z1}$로 놓고`,
              ),
            ];
          })(),
          ...(bounded(R1) && regionT(R1) !== regionT(S)
            ? [
                told(
                  by(k, rel, edge(R1).L, edge(R1).H),
                  `둘째 부등식을 빼고 첫째 부등식의 해 ${regionT(R1)}만 품도록 하여`,
                ),
              ]
            : []),
          ...(bounded(R2) && regionT(R2) !== regionT(S)
            ? [
                told(
                  by(k, rel, edge(R2).L, edge(R2).H),
                  `첫째 부등식을 빼고 둘째 부등식의 해 ${regionT(R2)}만 품도록 하여`,
                ),
              ]
            : []),
          [
            z.length - 1,
            `조건 ${regionT(aR, "a")}에서 정수의 개수를 끝의 수에서 처음의 수를 빼기만 하여 $${less(z.at(-1)!, z[0])}=${z.length - 1}$개로 셌다.`,
          ] as [number, string],
          [
            z.length + 1,
            `조건 ${regionT(aR, "a")}에서 끝의 수에서 처음의 수를 뺀 뒤 두 끝 $${z[0]}$, $${z.at(-1)!}$을 하나씩 더해야 한다고 보아 $${less(z.at(-1)!, z[0])}+2=${z.length + 1}$개로 셌다.`,
          ] as [number, string],
        ].filter((w): w is [number, string] => !!w);
        need(
          S.length === 1 &&
            regionT(S) !== regionT(R1) &&
            regionT(S) !== regionT(R2),
          "두 부등식이 해의 끝을 하나씩 정해야 합니다.",
        );
        return {
          branch: `${lo.in ? "아래 끝이 해에 듦" : "아래 끝이 해에 안 듦"}, ${hi.in ? "위 끝이 해에 듦" : "위 끝이 해에 안 듦"}, ${strict(rel) ? "품는 부등식에 등호가 없음" : "품는 부등식에 등호가 있음"}`,
          slots: [qText(Q1), qText(Q2), `x^2-2ax+a^2-${k * k}${rs(rel)}0`],
          answer: `$${z.length}$`,
          steps: [
            qSolveT(Q1),
            qSolveT(Q2),
            `${meetT(R1, R2, S)} 이 해의 가장 작은 끝은 $x=${lo.t}$이고 가장 큰 끝은 $x=${hi.t}$이다.`,
            `$x^2-2ax+a^2-${k * k}${rs(rel)}0$에서 $(x-a+${k})(x-a-${k})${rs(rel)}0$이므로 그 해는 $a-${k}${rs(rel)}x${rs(rel)}a+${k}$이다. 이 해가 연립부등식의 해를 모두 품으려면 ${loSay}, ${hiSay}. 곧 ${regionT(aR, "a")}이므로 정수 $a$는 ${listT(z)}이다.`,
            `따라서 정수 $a$의 개수는 $${countT(z)}$이다.`,
          ],
          wrong: ordered(z.length, raw, under),
        };
      },
      check([t1, t2, t3]) {
        squareWindow(t3);
        const found: number[] = [];
        for (let a = -40; a <= 40; a++)
          if (!solve([t1, t2, negate(t3)], { a }).length) found.push(a);
        const S = solve([t1, t2]);
        return res(found.length, [leftOf(t1), leftOf(t2), ...endsOf(S)]);
      },
    }),
    spec({
      key: "rocket-height-band-time",
      format: "단답형",
      difficulty: "심화하",
      title: "높이가 두 값 사이에 있는 시간의 합",
      ability: "problem_solving",
      plan: "높이가 아래 값 이상인 조건과 위 값 이하인 조건을 각각 이차부등식으로 풀어 공통부분을 구하고, 날아가는 시간 안에 드는지 확인한 뒤 두 구간의 길이를 더한다.",
      why: "두 조건을 연립하면 올라갈 때와 내려올 때의 두 토막으로 나뉜다는 것을 보고 토막마다 길이를 더해야 하며, 지면에 떨어질 때까지의 시간 안에 드는지도 따져야 한다.",
      concepts: [1],
      pre: [QAPPLY, QSOLVE, SYSTEM],
      prompt: `지면에서 위로 쏘아 올린 물로켓의 $t$초 후의 높이가 $(@)$ m일 때, 높이가 $@$ m 이상 $@$ m 이하인 시간은 모두 몇 초 동안인지 구하시오. (단, 지면에 떨어질 때까지만 생각한다.)`,
      args: [
        [30, 25, 40],
        [50, 45, 120],
        [80, 75, 300],
        [60, 55, 175],
        [70, 120, 200],
      ] as [v: number, H1: number, H2: number][],
      make(v: number, H1: number, H2: number) {
        need(
          v % 5 === 0 && H1 % 5 === 0 && H2 % 5 === 0,
          "5로 나누어떨어지지 않습니다.",
        );
        const m = v / 5;
        const h = `${v}t-5t^2`;
        const one = intRoots(-m, H1 / 5);
        need(!!one, "아래 조건이 인수분해되지 않습니다.");
        const [t1, t2] = one!;
        const two = intRoots(-m, H2 / 5);
        const D = m * m - (4 * H2) / 5;
        need(!!two || D <= 0, "위 조건이 인수분해되지 않습니다.");
        // 위 값이 가장 높은 높이 이상이면 위 조건이 늘 성립해 답을 가르지 않는다(검토 반영).
        need(!!two && D > 0, "위 조건이 시간을 자르지 않습니다.");
        const A = qRegion([1, t1, t2, "\\le"]);
        const B: Region = two ? qRegion([1, two[0], two[1], "\\ge"]) : [{}];
        const R = meet(A, B);
        const parts = R.map((iv) => [iv.lo!.v, iv.hi!.v] as const);
        const total = parts.reduce((s, [a, b]) => s + b - a, 0);
        const tq = (c: number) => expr([1, -m, c], "t");
        const sumT =
          parts.length === 1
            ? `${parts[0][1]}-${parts[0][0]}`
            : parts.map(([a, b]) => `(${less(b, a)})`).join("+");
        return {
          branch: `토막 하나의 길이가 ${parts[0][1] - parts[0][0] === 1 ? "1" : "1보다 큼"}, ${t1 === 1 ? "아래 값을 1초에 지남" : "아래 값을 1초 뒤에 지남"}`,
          slots: [h, String(H1), String(H2)],
          answer: `$${total}$`,
          steps: [
            `물로켓의 높이가 $${H1}$ m 이상 $${H2}$ m 이하이려면 $${H1}\\le ${h}\\le ${H2}$이어야 한다. 또 $${h}=0$에서 $t=0$ 또는 $t=${m}$이므로 물로켓은 $${m}$초 뒤에 지면에 떨어지고, $0\\le t\\le ${m}$에서만 생각한다.`,
            `$${h}\\ge ${H1}$에서 $5t^2-${v}t+${H1}\\le 0$이고, 양변을 $5$로 나누면 $${tq(H1 / 5)}\\le 0$, 곧 $${factL(t1, t2, "t")}\\le 0$이므로 ${regionT(A, "t")}이다.`,
            two
              ? `$${h}\\le ${H2}$에서 $5t^2-${v}t+${H2}\\ge 0$이고, 양변을 $5$로 나누면 $${tq(H2 / 5)}\\ge 0$, 곧 $${factL(two[0], two[1], "t")}\\ge 0$이므로 ${regionT(B, "t")}이다.`
              : D === 0
                ? `$${h}\\le ${H2}$에서 $5t^2-${v}t+${H2}\\ge 0$이고, 양변을 $5$로 나누면 $${tq(H2 / 5)}\\ge 0$, 곧 $(${expr([1, -m / 2], "t")})^2\\ge 0$이므로 모든 $t$에서 성립한다. 곧 물로켓의 높이는 늘 $${H2}$ m 이하이다.`
                : `$${h}\\le ${H2}$에서 $5t^2-${v}t+${H2}\\ge 0$이고, 양변을 $5$로 나누면 $${tq(H2 / 5)}\\ge 0$이다. 좌변의 판별식이 $${m * m}-${(4 * H2) / 5}<0$이므로 모든 $t$에서 성립한다.`,
            `두 범위의 공통부분은 ${regionT(R, "t")}이고, 이 시각은 모두 $0\\le t\\le ${m}$에 들어간다.`,
            `따라서 구하는 시간은 $${sumT}=${total}$(초) 동안이다.`,
          ],
        };
      },
      check([h, H1, H2]) {
        const x = h.replace(/t/g, "x");
        const r = solve([
          `${x}\\ge ${H1}`,
          `${x}\\le ${H2}`,
          "x\\ge 0",
          `${x}\\ge 0`,
        ]);
        need(
          r.length > 0 && r.every((iv) => !!iv.lo && !!iv.hi),
          "시각의 범위가 유한하지 않습니다.",
        );
        const len = r.reduce<Sum>(
          (s, iv) => plus(s, minus(iv.hi!.v, iv.lo!.v)),
          n(0),
        );
        const f = E(h);
        const fifth = (H: string) => times(minus(f, n(Number(H))), n(-1, 5));
        return res(len, [fifth(H1), fifth(H2), ...endsOf(r)]);
      },
    }),
    spec({
      key: "exactly-one-integer-sum",
      format: "단답형",
      difficulty: "심화하",
      title: "두 이차부등식 가운데 하나만 만족시키는 정수의 합",
      ability: "reasoning",
      plan: "두 이차부등식을 각각 풀고, «하나만 만족시킨다»를 «첫째는 만족시키고 둘째는 만족시키지 않는다» 또는 «둘째는 만족시키고 첫째는 만족시키지 않는다»의 두 경우로 나누어, 경우마다 한 부등식과 다른 부등식의 부정의 공통부분을 구한 뒤 정수를 모아 더한다.",
      why: "«하나만»을 두 경우로 나누고, 경우마다 부등식의 부정을 등호까지 바르게 세워 공통부분을 잡아야 한다. 근이 분수인 끝에서 정수를 따지는 계산이 겹친다.",
      concepts: [2],
      pre: [QSOLVE, FACTOR, SYSTEM],
      prompt: `두 부등식 $@$, $@$ 가운데 하나만 만족시키는 정수 $x$의 값을 모두 더한 값을 구하시오.`,
      args: [
        [
          [1, [-5, 2], [3, 1], "\\le"],
          [1, [-1, 1], [9, 2], "<"],
        ],
        // 함께 드는 정수의 합이 0 이면 «적어도 하나» · «따로 더함» 이 정답과 같아지므로 둘째를 2x^2-5x-7<0 으로(검토 75).
        [
          [-1, [-4, 1], [3, 2], "\\ge"],
          [1, [-1, 1], [7, 2], "<"],
        ],
        [
          [1, [-7, 2], [1, 1], "<"],
          [-1, [-2, 1], [5, 2], "\\ge"],
        ],
        [
          [1, [-1, 2], [5, 1], "\\le"],
          [1, [2, 1], [15, 2], "<"],
        ],
        [
          [1, [-3, 1], [4, 3], "\\le"],
          [-1, [-5, 2], [3, 1], ">"],
        ],
      ] as [Q1: Qf, Q2: Qf][],
      make(Q1: Qf, Q2: Qf) {
        const not = (Q: Qf): Qf => [
          Q[0],
          Q[1],
          Q[2],
          ({ "<": "\\ge", ">": "\\le", "\\le": ">", "\\ge": "<" } as const)[
            Q[3]
          ],
        ];
        const [R1, R2] = [qfRegion(Q1), qfRegion(Q2)];
        const [A1, A2] = [
          meet(R1, qfRegion(not(Q2))),
          meet(qfRegion(not(Q1)), R2),
        ];
        const [z1, z2] = [ints(A1), ints(A2)];
        need(
          z1.length > 0 && z2.length > 0,
          "두 경우 가운데 하나에 정수가 없습니다.",
        );
        need(
          ints(meet(R1, R2)).length > 0,
          "두 부등식을 모두 만족시키는 정수가 없습니다.",
        );
        const z = [...z1, ...z2].sort((u, v) => u - v);
        const part = (which: string, other: string, A: Region, zz: number[]) =>
          `${which} 부등식의 해 가운데 ${other} 부등식의 해에 들지 않는 것은 ${regionT(A)}이고, 이 범위의 정수는 ${listT(zz)}이다.`;
        return {
          branch: `${[Q1, Q2].some(([k]) => k < 0) ? "이차항의 계수가 음수인 식이 있음" : "이차항의 계수가 모두 양수"}, ${z1.length === z2.length ? "두 경우의 정수의 개수가 같음" : "두 경우의 정수의 개수가 다름"}`,
          slots: [qfText(Q1), qfText(Q2)],
          answer: `$${sumOf(z)}$`,
          steps: [
            qfSolveT(Q1),
            qfSolveT(Q2),
            `두 부등식 가운데 하나만 만족시키는 것은 첫째 부등식만 만족시키고 둘째 부등식은 만족시키지 않는 경우와, 둘째 부등식만 만족시키고 첫째 부등식은 만족시키지 않는 경우이다. 두 부등식을 모두 만족시키는 ${regionT(meet(R1, R2))}는 빠진다.`,
            part("첫째", "둘째", A1, z1),
            part("둘째", "첫째", A2, z2),
            `따라서 구하는 합은 $${addT(z)}$이다.`,
          ],
        };
      },
      check([t1, t2]) {
        const A1 = solve([t1, negate(t2)]);
        const A2 = solve([negate(t1), t2]);
        return res(sumOf([...integers(A1), ...integers(A2)]), [
          posLead(leftOf(t1)),
          posLead(leftOf(t2)),
          ...endsOf(A1),
          ...endsOf(A2),
        ]);
      },
    }),
    spec({
      key: "given-solution-parameter-reason",
      format: "서술형",
      difficulty: "심화하",
      title: "연립부등식의 해가 주어질 때 상수의 범위",
      ability: "reasoning",
      plan: "고정된 이차부등식을 풀고, 문자가 든 이차부등식을 (x-r)(x-a) 로 인수분해해 a 와 r 의 크기로 경우를 나눈 뒤, 공통부분이 주어진 해가 되는 경우만 남기고 끝값에서 등호를 따로 따진다.",
      why: "근의 크기에 따른 경우 나누기와 끝값에서의 등호 판단, 두 가지를 스스로 정해야 한다.",
      concepts: [1],
      pre: [QSOLVE, SYSTEM, FACTOR],
      prompt: `연립부등식 ${SYS}의 해가 $@$일 때, 실수 $a$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
      args: [
        [[1, -1, 5, "\\le"], 2, ">", "left"],
        [[1, -3, 4, "<"], 1, "\\ge", "left"],
        [[1, -3, 5, "\\le"], -1, "\\ge", "right"],
        [[1, -3, 2, "<"], 0, ">", "right"],
        [[1, -2, 6, "\\le"], 3, "\\ge", "left"],
      ] as [F: Qd, r: number, rel2: Rel, side: "left" | "right"][],
      make(Fq: Qd, r: number, rel2: Rel, side: "left" | "right") {
        const [, p, q, relF] = Fq;
        need(
          relF === "<" || relF === "\\le",
          "첫째 부등식의 해는 두 근 사이여야 합니다.",
        );
        need(
          rel2 === ">" || rel2 === "\\ge",
          "둘째 부등식의 해는 두 근 바깥이어야 합니다.",
        );
        need(p < r && r < q, "r이 첫째 부등식의 두 근 사이에 있어야 합니다.");
        const Fr = qRegion(Fq);
        const left = side === "left";
        const T = meet(
          Fr,
          single(
            left ? (strict(rel2) ? "<" : "\\le") : strict(rel2) ? ">" : "\\ge",
            r,
          ),
        );
        const tight = !strict(rel2) && !strict(relF);
        const edgeV = left ? q : p;
        const A = left
          ? single(tight ? ">" : "\\ge", edgeV)
          : single(tight ? "<" : "\\le", edgeV);
        const answer = regionT(A, "a");
        const M = (v: number) =>
          qRegion([1, Math.min(v, r), Math.max(v, r), rel2]);
        for (const v of [
          edgeV - 1,
          edgeV,
          edgeV + 1,
          r,
          r + (left ? 1 : -1),
          left ? p - 1 : q + 1,
        ])
          need(
            (regionT(meet(Fr, M(v))) === regionT(T)) === holdsIn(A, v),
            "a의 범위가 주어진 해와 맞지 않습니다.",
          );
        const lt = strict(rel2) ? "<" : "\\le";
        const gt = strict(rel2) ? ">" : "\\ge";
        const awayT = left ? `$x>${r}$` : `$x<${r}$`;
        // 둘째 부등식의 좌변을 인수분해한 앞 인수(r=0 이면 «x», 아니면 «(x-r)» 을 부호에 맞게)
        const xr = r === 0 ? "x" : `(${expr([1, -r])})`;
        const eqCase = strict(rel2) ? `$x\\ne ${r}$인 모든 실수` : "모든 실수";
        const symMeet = left
          ? `${regionT(T)} 또는 $a${rs(lt)}x${rs(strict(relF) ? "<" : "\\le")}${q}$`
          : `$${p}${rs(strict(relF) ? "<" : "\\le")}x${rs(lt)}a$ 또는 ${regionT(T)}`;
        const atEdge = meet(Fr, M(edgeV));
        const edgeSay =
          regionT(atEdge) === regionT(T)
            ? `$a=${edgeV}$이면 둘째 부등식의 해가 ${regionT(M(edgeV))}이어서 공통부분이 ${regionT(T)}이므로 $a=${edgeV}$도 된다.`
            : `$a=${edgeV}$이면 둘째 부등식의 해가 ${regionT(M(edgeV))}이어서 공통부분에 $x=${edgeV}$가 더 들어가므로 $a=${edgeV}$는 안 된다.`;
        const mv =
          r === 0
            ? "x^2-ax"
            : `x^2-(a${r > 0 ? "+" : "-"}${Math.abs(r)})x${r > 0 ? "+" : "-"}${Math.abs(r) === 1 ? "" : Math.abs(r)}a`;
        return {
          branch: `${left ? "남는 해가 작은 쪽" : "남는 해가 큰 쪽"}, ${tight ? "끝값에서 등호가 안 됨" : "끝값에서 등호가 됨"}`,
          slots: [qText(Fq), `${mv}${rs(rel2)}0`, regionT(T).slice(1, -1)],
          answer,
          steps: [
            `연립부등식의 해는 두 부등식의 해의 공통부분이므로, 첫째 부등식을 풀고 둘째 부등식은 $a$의 값에 따라 해를 나누어 본다.`,
            [
              qSolveT(Fq),
              `좌변을 인수분해했으나 해의 범위를 정하지 못했다.`,
              `이차함수 $y=${qExpr(Fq)}$의 그래프가 $x$축과 $x=${p}$, $x=${q}$에서 만나는 것을 그려 ${regionT(Fr)}를 읽어도 된다.`,
              `부등호의 방향을 반대로 읽어 ${regionT(qRegion([1, p, q, turn(relF)]))}로 보았다.`,
            ],
            [
              `둘째 부등식은 $${xr}(x-a)${rs(rel2)}0$이다. $a${left ? "<" : ">"}${r}$이면 해가 ${left ? `$x${rs(lt)}a$ 또는 $x${rs(gt)}${r}$` : `$x${rs(lt)}${r}$ 또는 $x${rs(gt)}a$`}이어서 공통부분에 ${awayT}인 값이 들어가고, $a=${r}$이면 해가 ${eqCase}이어서 역시 ${awayT}인 값이 들어간다. 주어진 해에는 ${awayT}인 값이 없으므로 $a${left ? ">" : "<"}${r}$이어야 한다.`,
              `둘째 부등식의 좌변을 $${xr}(x-a)$로 인수분해했으나 $a$와 $${r}$의 크기에 따라 경우를 나누지 못했다.`,
              `$a$의 값을 바꾸어 가며 둘째 부등식의 해를 수직선 위에 그려 보아, $a${left ? ">" : "<"}${r}$일 때만 공통부분에 ${awayT}인 값이 들어가지 않을 수 있음을 보여도 된다.`,
              `$a$와 $${r}$의 크기를 따지지 않고 둘째 부등식의 해를 ${left ? `$x${rs(lt)}a$ 또는 $x${rs(gt)}${r}$` : `$x${rs(lt)}${r}$ 또는 $x${rs(gt)}a$`}로 놓았다.`,
            ],
            [
              `$a${left ? ">" : "<"}${r}$이면 둘째 부등식의 해는 ${left ? `$x${rs(lt)}${r}$ 또는 $x${rs(gt)}a$` : `$x${rs(lt)}a$ 또는 $x${rs(gt)}${r}$`}이므로 공통부분은 ${symMeet}이다. 주어진 해가 되려면 ${left ? "뒤" : "앞"}의 범위가 없어야 하므로 $a${left ? "\\ge " : "\\le "}${edgeV}$이어야 한다. ${edgeSay}`,
              `$a${left ? ">" : "<"}${r}$일 때의 공통부분은 구했으나 남는 범위를 없앨 조건과 끝값 $a=${edgeV}$에서의 등호를 따지지 못했다.`,
              `$a$가 $${edgeV}$보다 ${left ? "작으면" : "크면"} $a$와 $${edgeV}$ 사이의 $x$가 공통부분에 들어가므로 $a${left ? "\\ge " : "\\le "}${edgeV}$이어야 하고, $a=${edgeV}$을 넣어 따로 확인하면 ${answer}를 얻는다.`,
              tight
                ? `끝값 $a=${edgeV}$에서 공통부분에 $x=${edgeV}$가 더 들어가는 것을 놓쳐 $a${left ? "\\ge " : "\\le "}${edgeV}$로 답했다.`
                : `끝값 $a=${edgeV}$에서도 해가 달라진다고 보아 $a${left ? ">" : "<"}${edgeV}$로 답했다.`,
            ],
            `따라서 구하는 범위는 ${answer}이다.`,
          ],
        };
      },
      check([t1, t2, given]) {
        const T = solve([given]);
        const A = letterRange(
          (v) => sameRegion(solve([t1, t2], { a: v }), T),
          -12,
          12,
          2,
        );
        // a 의 계수가 0 이 되는 x 가 a 와 상관없는 근이다.
        const P = leftOf(t2);
        const lin = coef(P, "a", 1);
        const [c1, c0] = [val(coef(lin, "x", 1)), val(coef(lin, "x", 0))];
        const K = rat(c0.neg().div(c1));
        return res(writeRegion(A, "a"), endsOf(solve([t1])), [K], endsOf(A));
      },
    }),
    spec({
      key: "wire-two-squares-reason",
      format: "서술형",
      difficulty: "심화하",
      title:
        "철사를 잘라 만든 두 정사각형의 넓이의 합이 두 값 사이에 있을 조건",
      ability: "problem_solving",
      plan: "한 정사각형의 한 변을 x 로 놓아 다른 정사각형의 한 변을 나타내고, 넓이의 합이 아래 값 이상인 조건과 위 값 이하인 조건을 각각 이차부등식으로 풀어 변의 길이가 양수인 조건과 함께 공통부분을 구한다.",
      why: "둘레와 한 변의 관계로 식을 세우고, 아래 값의 조건이 가운데를 빼고 위 값의 조건이 양 끝을 정해 범위가 두 토막이 된다는 것을 두 조건과 길이가 양수인 조건을 함께 따져 읽어야 한다.",
      concepts: [1],
      pre: [QAPPLY, QSOLVE, SYSTEM],
      prompt: `길이가 $@$ cm인 철사를 두 도막으로 잘라 두 도막을 각각 모두 써서 정사각형을 하나씩 만들려고 한다. 한 정사각형의 한 변의 길이를 $x$ cm라 할 때, 두 정사각형의 넓이의 합이 $@$ cm$^2$ 이상 $@$ cm$^2$ 이하가 되도록 하는 $x$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
      args: [
        [40, 52, 68],
        [48, 80, 122],
        [32, 34, 40],
        [56, 100, 148],
        [60, 117, 173],
      ] as [L: number, A1: number, A2: number][],
      make(L: number, A1: number, A2: number) {
        need(L % 4 === 0, "철사의 길이가 4의 배수가 아닙니다.");
        const m = L / 4;
        const sq = m * m;
        const sumT = `2x^2-${2 * m}x+${sq}`;
        const lowC = sq - A1;
        const upC = sq - A2;
        need(upC % 2 === 0, "위 조건을 2로 나눌 수 없습니다.");
        const low = lowC % 2 === 0 ? intRoots(-m, lowC / 2) : undefined;
        const lowD4 = m * m - 2 * lowC;
        need(!!low || lowD4 < 0, "아래 조건이 인수분해되지 않습니다.");
        const up =
          upC === 0 ? ([0, m] as [number, number]) : intRoots(-m, upC / 2);
        need(!!up, "위 조건이 인수분해되지 않습니다.");
        // 두 넓이의 조건이 모두 범위의 끝을 정해야 한다(검토 반영 — 늘 성립하는 조건을 두지 않는다).
        need(
          !!low && up![0] > 0 && up![0] < low[0],
          "넓이의 조건 가운데 하나가 범위를 자르지 않습니다.",
        );
        const Lr: Region = low ? qRegion([1, low[0], low[1], "\\ge"]) : [{}];
        const Ur = qRegion([1, up![0], up![1], "\\le"]);
        const Pos = meet(single(">", 0), single("<", m));
        const R = meetAll(Pos, Lr, Ur);
        need(R.length > 0, "해가 없습니다.");
        const answer = regionT(R);
        const cut = R[0].lo?.v === 0 || R.at(-1)!.hi?.v === m;
        const outside = up![0] < 0;
        const cutSay = !cut
          ? ""
          : outside
            ? ` 이때 ${regionT(Ur)}는 $0<x<${m}$을 모두 품으므로 공통부분의 양 끝은 $0<x<${m}$이 정한다.`
            : ` $x=0$, $x=${m}$이면 한 도막의 길이가 $0$이 되어 정사각형을 만들 수 없으므로 빠진다.`;
        const two = (c: number) =>
          `2x^2-${2 * m}x${c === 0 ? "" : c > 0 ? `+${c}` : `${c}`}`;
        const half = (c: number) => qT(1, -m, c / 2);
        const fac = (u: number, v: number) => factL(u, v, "x");
        return {
          branch: `넓이의 합이 가장 작을 때의 x 가 ${m % 2 === 0 ? "정수" : "정수가 아님"}, 두 토막의 길이가 ${low![0] - up![0] === 1 ? "1" : "1보다 큼"}`,
          slots: [String(L), String(A1), String(A2)],
          answer,
          steps: [
            `한 정사각형의 한 변의 길이가 $x$ cm이면 그 둘레는 $4x$ cm이므로, 다른 정사각형의 둘레는 $(${L}-4x)$ cm이고 한 변의 길이는 $(${m}-x)$ cm이다. 두 길이가 모두 양수이므로 $0<x<${m}$이고, 넓이의 합은 $x^2+(${m}-x)^2=${sumT}$이다.`,
            [
              low
                ? `$${sumT}\\ge ${A1}$에서 $${two(lowC)}\\ge 0$이고, 양변을 $2$로 나누면 $${half(lowC)}\\ge 0$, 곧 $${fac(low[0], low[1])}\\ge 0$이므로 ${regionT(Lr)}이다.`
                : `$${sumT}\\ge ${A1}$에서 $${two(lowC)}\\ge 0$이다. 좌변의 판별식 $D$에 대하여 $\\dfrac{D}{4}=(-${m})^2-2\\times ${lowC}=${lowD4}<0$이므로 이 부등식은 모든 실수 $x$에서 성립한다.`,
              `넓이의 합을 $x$의 식으로 나타냈으나 $${A1}$ 이상일 조건을 풀지 못했다.`,
              low
                ? `이차함수 $y=${sumT}$의 그래프와 직선 $y=${A1}$이 $x=${low[0]}$, $x=${low[1]}$에서 만나는 것을 구해 그래프가 직선보다 위쪽에 있거나 만나는 범위 ${regionT(Lr)}를 읽어도 된다.`
                : `$${sumT}=2\\left(x-${num(F(m, 2))}\\right)^2+${num(F(sq, 2))}$이므로 넓이의 합은 늘 $${num(F(sq, 2))}$ 이상이고, $${num(F(sq, 2))}\\ge ${A1}$이므로 이 조건은 모든 실수 $x$에서 성립한다고 해도 된다.`,
              `다른 정사각형의 한 변의 길이를 $(${L}-x)$ cm로 놓아 넓이의 합을 $x^2+(${L}-x)^2$으로 썼다.`,
            ],
            [
              `$${sumT}\\le ${A2}$에서 $${two(upC)}\\le 0$이고, 양변을 $2$로 나누면 $${half(upC)}\\le 0$, 곧 $${fac(up![0], up![1])}\\le 0$이므로 ${regionT(qRegion([1, up![0], up![1], "\\le"]))}이다.`,
              `$${A2}$ 이하일 조건을 $${two(upC)}\\le 0$으로 정리했으나 풀지 못했다.`,
              `이차함수 $y=${sumT}$의 그래프와 직선 $y=${A2}$가 $x=${up![0]}$, $x=${up![1]}$에서 만나는 것을 구해 그래프가 직선보다 아래쪽에 있거나 만나는 범위 ${regionT(Ur)}를 읽어도 된다.`,
              `부등호의 방향을 반대로 하여 ${regionT(qRegion([1, up![0], up![1], "\\ge"]))}로 보았다.`,
            ],
            [
              low
                ? `세 범위 $0<x<${m}$, ${regionT(Lr)}, ${regionT(Ur)}의 공통부분은 ${answer}이다.${cutSay}`
                : `넓이의 합이 $${A1}$ 이상인 조건은 늘 성립하므로 두 범위 $0<x<${m}$, ${regionT(Ur)}의 공통부분을 구하면 ${answer}이다.`,
              // 두 조건의 점수는 기준 1, 2 에서 주었으므로 이 기준 안에서 이룬 것을 적는다(검토 86 · 88 · 90).
              !low
                ? `두 조건은 구했으나 $0<x<${m}$과의 공통부분을 바르게 잡지 못했다.`
                : R.length > 1
                  ? `공통부분의 두 토막 가운데 하나는 구했으나 다른 하나를 구하지 못했다.`
                  : `공통부분을 잡았으나 그 한 끝을 바르게 정하지 못했다.`,
              `두 이차부등식의 해를 수직선 위에 함께 나타내고 $0<x<${m}$인 부분만 남기면 ${answer}이다.`,
              cut
                ? `$0<x<${m}$을 빠뜨려 ${regionT(meet(Lr, Ur))}로 답했다.`
                : `두 조건 가운데 하나만 만족시켜도 된다고 보아 ${regionT(meet(Pos, join(Lr, Ur)))}로 답했다.`,
            ],
            `따라서 구하는 범위는 ${answer}이다.`,
          ],
        };
      },
      check([L, A1, A2]) {
        const m = Number(L) / 4;
        const t1 = `x^2+(${m}-x)^2\\ge ${A1}`;
        const t2 = `x^2+(${m}-x)^2\\le ${A2}`;
        const r = solve([t1, t2, "x>0", `${m}-x>0`]);
        return res(writeRegion(r), [leftOf(t1)], [leftOf(t2)], endsOf(r));
      },
    }),
    /* ── 심화중 ── */
    spec({
      key: "linear-letter-integer-count-range",
      format: "객관식",
      // 둘째 검토(96~100): 조건 해석이 하나이고 경우 나누기가 없어 심화하로 옮겼다.
      difficulty: "심화하",
      title: "정수인 해의 개수로 정하는 일차부등식의 상수의 범위",
      ability: "reasoning",
      plan: "이차부등식의 해에 드는 정수를 늘어놓고, 문자가 든 일차부등식을 x 에 대하여 풀어 어느 쪽 정수가 남는지 정한 뒤, 남는 정수가 주어진 개수가 되는 끝값의 범위를 등호까지 따져 a 의 범위로 바꾼다.",
      why: "일차부등식의 계수의 부호로 남는 쪽을 정하는 판단과, 끝값에서 정수가 하나 더 들거나 빠지는지 등호를 따지는 판단이 겹친다.",
      concepts: [2, 1],
      pre: [QSOLVE, SYSTEM, FACTOR],
      prompt: `연립부등식 ${SYS}를 만족시키는 정수 $x$가 $@$개일 때, 실수 $a$의 값의 범위는?`,
      args: [
        [[1, -1, 6, "\\le"], 2, ">", 3],
        [[1, -3, 4, "<"], -1, "<", 2],
        [[-1, -2, 5, "\\ge"], 3, "\\le", 4],
        [[1, -4, 2, "\\le"], -2, "\\ge", 2],
        [[1, -2, 4, "<"], -3, ">", 3],
      ] as [Q: Qd, c: number, rel: Rel, n: number][],
      make(Q: Qd, c: number, rel: Rel, n: number) {
        const Qr = qRegion(Q);
        const z = ints(Qr);
        need(n >= 2 && n < z.length, "정수의 개수가 맞지 않습니다.");
        need(c !== 0 && c !== 1, "x 의 계수로 나누는 판단이 없습니다.");
        const relX = c < 0 ? turn(rel) : rel;
        const up = relX === ">" || relX === "\\ge";
        const tT =
          c === -1 ? "-a" : c > 0 ? `\\dfrac{a}{${c}}` : `-\\dfrac{a}{${-c}}`;
        /** a 의 값 v 에서 a/c 를 분수로 */
        const over = (v: number) =>
          c > 0 ? F(Math.round(v * 2), 2 * c) : F(-Math.round(v * 2), -2 * c);
        const cntA = (r: Rel, v: number) =>
          ints(meet(Qr, single(r, over(v)))).length;
        const cntT = (r: Rel, t: number) =>
          ints(meet(Qr, single(r, hf(t)))).length;
        const A = aScan((v) => cntA(relX, v) === n);
        const T = aScan((t) => cntT(relX, t) === n);
        need(A.length === 1 && T.length === 1, "범위가 한 덩이가 아닙니다.");
        const keep = up ? z.slice(-n) : z.slice(0, n);
        const answer = regionT(A, "a");
        const said = (e: { v: number; t: string; in: boolean }) =>
          `$${tT}=${e.t}$이면 정수가 $${cntT(relX, e.v)}$개여서 등호가 ${e.in ? "들어가" : "빠지"}`;
        const wRel = turn(relX);
        const W = aScan((v) => cntA(wRel, v) === n);
        const Tw = aScan((t) => cntT(wRel, t) === n);
        const mul = (t: number) => `${paren(c)}\\times ${paren(t)}=${c * t}`;
        const wrongSide: [string, string][] =
          W.length === 1 && Tw.length === 1
            ? [
                [
                  regionT(W, "a"),
                  `일차부등식을 풀 때 ${c < 0 ? `양변을 $${c}$로 나누면서 부등호의 방향을 바꾸지 않아` : "부등호의 방향을 반대로 보아"} $x${rs(wRel)}${tT}$로 놓고, 남는 정수를 ${listT(up ? z.slice(0, n) : z.slice(-n))}로 보았다. 그래서 ${regionT(Tw, tT)}이고, 끝값을 $${mul(Tw[0].lo!.v)}$, $${mul(Tw[0].hi!.v)}$로 바꾸었다.`,
                ],
              ]
            : [];
        // 남는 정수를 하나 더 센 풀이(n+1 개가 남는 범위)
        const keep1 = up ? z.slice(-n - 1) : z.slice(0, n + 1);
        const oneMore: [string, string][] =
          n + 1 < z.length
            ? (() => {
                const A1 = aScan((v) => cntA(relX, v) === n + 1);
                const T1 = aScan((t) => cntT(relX, t) === n + 1);
                return A1.length === 1 && T1.length === 1
                  ? [
                      [
                        regionT(A1, "a"),
                        `남는 정수를 셀 때 $${up ? keep1[0] : keep1.at(-1)!}$까지 넣어 ${listT(keep1)}로 보았다. 그래서 ${regionT(T1, tT)}이고, 끝값을 $${mul(T1[0].lo!.v)}$, $${mul(T1[0].hi!.v)}$로 바꾸었다.`,
                      ] as [string, string],
                    ]
                  : [];
              })()
            : [];
        return {
          branch: `${up ? "큰 쪽 정수가 남음" : "작은 쪽 정수가 남음"}, ${c < 0 ? "x 의 계수가 음수" : "x 의 계수가 양수"}`,
          slots: [qText(Q), `${cx(c)}${rs(rel)}a`, String(n)],
          answer,
          steps: [
            `${qSolveT(Q)} 이 범위의 정수는 ${listT(z)}이다.`,
            `$${cx(c)}${rs(rel)}a$의 양변을 $${c}$로 나누면${c < 0 ? " 부등호의 방향이 바뀌어" : ""} $x${rs(relX)}${tT}$이므로, 공통부분에는 ${up ? "큰" : "작은"} 쪽의 정수가 남는다.`,
            `정수 $x$가 $${n}$개이려면 남는 정수가 ${listT(keep)}이어야 하므로 ${regionT(T, tT)}이다. ${said(T[0].lo!)}고, ${said(T[0].hi!)}기 때문이다.`,
            `각 변에 $${c}$를 곱하면${c < 0 ? " 부등호의 방향이 바뀌어" : ""} ${answer}이다.`,
          ],
          // 보기의 끝값과 등호가 함께 갈리게: 등호만 다른 보기와 끝값이 다른 보기를 섞어 앞에 둔다.
          // 양 끝이 모두 빠진 보기보다 양 끝에 등호가 든 보기를 먼저 보인다 — 끝값 하나만 넣어 보아도
          // 정답만 남지 않게(검토 96 · 100).
          wrong: (() => {
            const lowFlip: [string, string] = [
              regionT(flipEnds(A, true, false), "a"),
              `끝값 $a=${A[0].lo!.t}$에서 등호가 들어가는지를 거꾸로 따졌다.`,
            ];
            const highFlip: [string, string] = [
              regionT(flipEnds(A, false, true), "a"),
              `끝값 $a=${A[0].hi!.t}$에서 등호가 들어가는지를 거꾸로 따졌다.`,
            ];
            const lowOpens =
              !flipEnds(A, true, false)[0].lo!.in &&
              !flipEnds(A, true, false)[0].hi!.in;
            const listOf = ([first, last]: [string, string][]) =>
              texts(answer, [
                [
                  regionT(flipEnds(A), "a"),
                  `끝값 $a=${A[0].lo!.t}$, $a=${A[0].hi!.t}$에서 등호가 들어가는지를 모두 거꾸로 따졌다.`,
                ],
                ...oneMore,
                first,
                ...wrongSide,
                last,
              ]);
            const plain = listOf([lowFlip, highFlip]);
            // 양 끝에 등호가 든 보기가 보이는 넷에서 잘려 나갈 때만 차례를 바꾼다.
            return lowOpens &&
              !plain.slice(0, 4).some(([v]) => v === highFlip[0])
              ? listOf([highFlip, lowFlip])
              : plain;
          })(),
        };
      },
      check([t1, t2, k]) {
        const nn = Number(k);
        const A = letterRange(
          (v) => integers(solve([t1, t2], { a: v })).length === nn,
          -20,
          20,
          2,
        );
        return res(
          writeRegion(A, "a"),
          [leftOf(t1), ...endsOf(solve([t1]))],
          endsOf(A),
        );
      },
    }),
    spec({
      key: "common-length-letter-values",
      format: "객관식",
      difficulty: "심화중",
      title: "공통부분의 길이가 주어진 연립이차부등식의 정수인 해의 합",
      ability: "reasoning",
      plan: "고정된 이차부등식을 풀고, 문자가 든 이차부등식을 (x-r)(x-a) 로 인수분해해 a 와 r 의 크기로 경우를 나눈 뒤, 경우마다 공통부분의 길이를 a 의 식으로 나타내어 주어진 길이와 같게 놓고 첫째 부등식의 해의 끝을 넘지 않는지 확인한다. 남은 a 로 공통부분을 끝까지 정해 그 안의 정수를 더한다.",
      why: "두 근의 크기로 경우를 나누는 판단과, 구한 a 가 첫째 부등식의 해의 끝을 넘어 공통부분이 잘리는지 확인하는 판단이 겹친다.",
      concepts: [1],
      pre: [QSOLVE, SYSTEM, FACTOR],
      prompt: `연립부등식 ${SYS}의 해가 $\\alpha\\le x\\le \\beta$이고 $\\beta-\\alpha=@$일 때, 이 연립부등식을 만족시키는 모든 정수 $x$의 합은?`,
      // 검토 반영(2026-12-24): 두 경우가 다 되는 꼴은 첫째 부등식을 빼도 답이 같아, 다섯 문항 모두
      // 첫째 부등식의 끝이 한쪽 경우를 자르게 했다. 둘째 검토(91~95): a 가 하나뿐이면 보기를 a 에 넣어
      // 정답이 가려지므로 «a 의 값의 합» 대신 «정수인 해의 합»을 묻는다. 91 · 95, 93 · 94 가 옮기거나
      // 뒤집으면 같던 것은 길이와 남는 쪽을 바꾸어 가른다.
      args: [
        [[1, -1, 12, "\\le"], 2, 4, 4],
        [[1, -4, 5, "\\le"], 3, 3, 2],
        [[1, -3, 6, "\\le"], -1, 5, 1],
        [[1, -1, 11, "\\le"], 3, 6, 3],
        // 공개 전 확인(94): 91 을 왼쪽으로 4 옮긴 것과 답에 안 쓰이는 왼쪽 끝만 달라 첫째 부등식과 길이를 바꿨다.
        [[-1, -10, 1, "\\ge"], -1, 7, 0],
      ] as [F: Qd, r: number, L: number, under: number][],
      make(Fq: Qd, r: number, L: number, under: number) {
        const Fr = qRegion(Fq);
        need(
          Fr.length === 1 && !!Fr[0].lo?.in && !!Fr[0].hi?.in,
          "첫째 부등식의 해가 닫힌 구간이 아닙니다.",
        );
        const [p, q] = [Fr[0].lo!.v, Fr[0].hi!.v];
        need(
          p < r && r < q && r + L !== q && r - L !== p,
          "끝값에서 a 가 하나로 정해지지 않습니다.",
        );
        const right = r + L < q;
        const left = r - L > p;
        need(right || left, "a 가 없습니다.");
        need(!(right && left), "첫째 부등식을 빼도 a 의 값이 같습니다.");
        const vals = [...(left ? [r - L] : []), ...(right ? [r + L] : [])];
        const good = (v: number) => {
          const R = meet(Fr, pairRegion(r, v, "\\le"));
          return (
            R.length === 1 &&
            !!R[0].lo &&
            !!R[0].hi &&
            near(R[0].hi.v - R[0].lo.v, L)
          );
        };
        for (let k = -60; k <= 60; k++)
          need(
            good(k / 2) === vals.includes(k / 2),
            "a 의 값이 맞지 않습니다.",
          );
        need(vals.length === 1, "알맞은 a 가 하나가 아닙니다.");
        const a0 = vals[0];
        const bad = right ? r - L : r + L;
        const [lo0, hi0] = [Math.min(r, a0), Math.max(r, a0)];
        const zs = (lo: number, hi: number) =>
          Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
        const keepZ = zs(lo0, hi0);
        const total = sumOf(keepZ);
        /** 정수의 합의 계산식. 0 은 더하지 않는다. */
        const nzSumT = (vs: readonly number[]) => {
          const nz = vs.filter((v) => v !== 0);
          return nz.length ? sumEqT(nz) : "0";
        };
        const add = (u: number) => `${u}+${L}=${u + L}`;
        const sub = (u: number) => `${u}-${L}=${u - L}`;
        const side = (big: boolean) => {
          const head = big
            ? `$a>${r}$이면 둘째 부등식의 해는 $${r}\\le x\\le a$이므로 공통부분은 $${r}\\le x\\le a$와 $${r}\\le x\\le ${q}$ 가운데 짧은 쪽이다.`
            : `$a<${r}$이면 둘째 부등식의 해는 $a\\le x\\le ${r}$이므로 공통부분은 $a\\le x\\le ${r}$와 $${p}\\le x\\le ${r}$ 가운데 짧은 쪽이다.`;
          if (big ? right : left)
            return `${head} 길이가 $${L}$이려면 ${big ? `$a-${paren(r)}=${L}$` : `$${r}-a=${L}$`}, 곧 $a=${big ? r + L : r - L}$이고, 이 값은 ${big ? `$${q}$보다 작으므로` : `$${p}$보다 크므로`} 알맞다.`;
          return `${head} 그 길이는 많아야 $${big ? less(q, r) : less(r, p)}=${big ? q - r : r - p}$이어서 $${L}$이 될 수 없다.`;
        };
        return {
          branch: `${right ? "a 가 큰 근인 경우만 됨" : "a 가 작은 근인 경우만 됨"}, ${Fq[0] < 0 ? "이차항의 계수가 음수인 식" : "이차항의 계수가 양수인 식"}`,
          slots: [qText(Fq), `${rootLetterT(r)}\\le 0`, String(L)],
          answer: `$${total}$`,
          steps: [
            qSolveT(Fq),
            `둘째 부등식의 좌변을 인수분해하면 $${xrT(r)}(x-a)\\le 0$이다. $a=${r}$이면 해가 $x=${r}$뿐이어서 $\\beta-\\alpha=0$이므로 맞지 않는다.`,
            side(true),
            side(false),
            `따라서 $a=${a0}$이고, 연립부등식의 해는 $${lo0}\\le x\\le ${hi0}$이다. 이 범위의 정수 $x$는 ${listT(keepZ)}이므로 그 합은 $${nzSumT(keepZ)}$이다.`,
          ],
          wrong: ordered(
            total,
            [
              [
                sumOf(zs(Math.min(r, bad), Math.max(r, bad))),
                `첫째 부등식의 해의 끝을 따지지 않고 $a=${right ? sub(r) : add(r)}$로 골라 공통부분을 $${Math.min(r, bad)}\\le x\\le ${Math.max(r, bad)}$로 보고, 그 안의 정수를 더해 $${nzSumT(zs(Math.min(r, bad), Math.max(r, bad)))}$로 구했다.`,
              ],
              [
                total - r - a0,
                `공통부분의 두 끝 $x=${lo0}$, $x=${hi0}$에서 등호를 빠뜨려 $${lo0}<x<${hi0}$의 정수만 더해 $${nzSumT(zs(lo0 + 1, hi0 - 1))}$로 구했다.`,
              ],
              [
                total - a0,
                `공통부분의 한 끝 $x=${a0}$에서 등호를 빠뜨려 $x=${a0}$을 빼고 더해 $${nzSumT(keepZ.filter((v) => v !== a0))}$로 구했다.`,
              ],
              [
                sumOf(zs(Math.min(bad, a0), Math.max(bad, a0))),
                `$a=${add(r)}$, $a=${sub(r)}$를 모두 알맞다고 보아 두 공통부분을 합친 $${Math.min(bad, a0)}\\le x\\le ${Math.max(bad, a0)}$의 정수를 더해 $${nzSumT(zs(Math.min(bad, a0), Math.max(bad, a0)))}$로 구했다.`,
              ],
              [
                total - r,
                `공통부분의 한 끝 $x=${r}$에서 등호를 빠뜨려 $x=${r}$을 빼고 더해 $${nzSumT(keepZ.filter((v) => v !== r))}$로 구했다.`,
              ],
              [
                sumOf(right ? zs(r, q) : zs(p, r)),
                `공통부분을 $a$까지가 아니라 첫째 부등식의 해의 끝까지로 보아 $${right ? r : p}\\le x\\le ${right ? q : r}$의 정수를 더해 $${nzSumT(right ? zs(r, q) : zs(p, r))}$로 구했다.`,
              ],
              [
                sumOf(zs(p, q)),
                `둘째 부등식을 따지지 않고 첫째 부등식의 해 $${p}\\le x\\le ${q}$의 정수를 모두 더해 $${nzSumT(zs(p, q))}$로 구했다.`,
              ],
              [
                keepZ.length,
                `공통부분 $${lo0}\\le x\\le ${hi0}$의 정수의 합 대신 그 개수 $${keepZ.length}$를 답으로 썼다.`,
              ],
              [a0, `정수 $x$의 합 대신 $a$의 값 $${a0}$을 답으로 썼다.`],
            ],
            under,
          ),
        };
      },
      check([t1, t2, Ls]) {
        const LL = Number(Ls);
        const A = letterRange(
          (v) => {
            const s = solve([t1, t2], { a: v });
            return (
              s.length === 1 &&
              !!s[0].lo?.in &&
              !!s[0].hi?.in &&
              Math.abs(size(s[0].hi.v) - size(s[0].lo.v) - LL) < 1e-9
            );
          },
          -20,
          20,
          2,
        );
        need(
          A.every((iv) => !!iv.lo && !!iv.hi && same(iv.lo.v, iv.hi.v)),
          "a 의 값이 낱낱의 수가 아닙니다.",
        );
        // 한 점인 범위는 끝값이 둘로 읽히므로 한 번만 센다.
        const vs = A.map((iv) => iv.lo!.v);
        need(vs.length === 1, "알맞은 a 가 하나가 아닙니다.");
        const S = solve([t1, t2], { a: vs[0] });
        const zs = integers(S);
        return res(
          zs.reduce((s, v) => s + v, 0),
          [...endsOf(solve([t1])), fixedRoot(t2)],
          vs,
          endsOf(S),
        );
      },
    }),
    spec({
      key: "removed-integers-letter-sum",
      format: "단답형",
      // 검토 반영(2026-12-24): 경우 나누기와 첫째 부등식의 끝 확인이 겹쳐 심화상으로 옮겼다(액자 유형과 자리를 바꿈).
      difficulty: "심화상",
      title: "정수인 해의 개수가 주어질 때 정수인 상수의 합",
      ability: "reasoning",
      plan: "고정된 이차부등식의 해에 드는 정수를 세고, 문자가 든 이차부등식을 (x-r)(x-a) 로 인수분해해 a 와 r 의 크기로 경우를 나눈 뒤, 경우마다 공통부분에서 빠지는 정수의 개수를 세어 조건에 맞는 정수 a 를 모두 찾는다.",
      why: "두 근의 크기로 경우를 나누는 판단과, 첫째 부등식의 해의 끝 때문에 한쪽 경우에서는 빠지는 정수가 모자라는지 따지는 판단이 겹친다.",
      concepts: [2, 1],
      pre: [QSOLVE, SYSTEM, FACTOR],
      prompt: `연립부등식 ${SYS}를 만족시키는 정수 $x$가 $@$개가 되도록 하는 모든 정수 $a$의 값의 합을 구하시오.`,
      args: [
        [[1, -2, 5, "\\le"], 3, ">", 3],
        [[1, -3, 4, "<"], -1, "\\ge", 4],
        [[-1, -5, 3, "\\ge"], 1, ">", 4],
        [[1, -1, 6, "\\le"], 1, "\\ge", 5],
        [[1, -5, 4, "<"], -2, ">", 4],
      ] as [F: Qd, r: number, rel2: Rel, k: number][],
      make(Fq: Qd, r: number, rel2: Rel, k: number) {
        const Fr = qRegion(Fq);
        const Z = ints(Fr);
        const N = Z.length;
        need(
          Z.includes(r) && r !== Z[0] && r !== Z.at(-1),
          "r 이 해의 안쪽 정수가 아닙니다.",
        );
        need(
          rel2 === ">" || rel2 === "\\ge",
          "둘째 부등식의 해가 두 근의 바깥이 아닙니다.",
        );
        const m = N - k;
        const out = (v: number) =>
          Z.filter((x) => !holdsIn(pairRegion(r, v, rel2), x));
        const as: number[] = [];
        for (let v = -30; v <= 30; v++) if (N - out(v).length === k) as.push(v);
        need(
          as.length > 0 && !as.includes(-30) && !as.includes(30),
          "정수 a 가 없거나 끝없이 많습니다.",
        );
        need(!as.includes(r), "a=r 이 답입니다.");
        const open = rel2 === "\\ge";
        const [lt, gt]: [Rel, Rel] = open ? ["\\le", "\\ge"] : ["<", ">"];
        const sideT = (big: boolean) => {
          const mine = as.filter((v) => (big ? v > r : v < r));
          need(mine.length <= 1, "한 경우에 a 가 여럿입니다.");
          const sol = big
            ? `$x${rs(lt)}${r}$ 또는 $x${rs(gt)}a$`
            : `$x${rs(lt)}a$ 또는 $x${rs(gt)}${r}$`;
          const gone = big
            ? open
              ? `$${r}$보다 크고 $a$보다 작은`
              : `$${r}$ 이상 $a$ 이하인`
            : open
              ? `$a$보다 크고 $${r}$보다 작은`
              : `$a$ 이상 $${r}$ 이하인`;
          const head = `$a${big ? ">" : "<"}${r}$이면 둘째 부등식의 해는 ${sol}이므로 공통부분에서 ${gone} 정수가 빠진다.`;
          if (mine.length)
            return `${head} 빠지는 정수가 ${listT(out(mine[0]))}의 $${m}$개이려면 $a=${mine[0]}$이다.`;
          const counts: number[] = [];
          for (let d = 1; d <= 30; d++)
            counts.push(out(big ? r + d : r - d).length);
          const most = Math.max(...counts);
          const least = Math.min(...counts);
          return `${head} 빠지는 정수는 ${m > most ? `많아야 $${most}$개` : `적어도 $${least}$개`}이어서 $${m}$개가 될 수 없다.`;
        };
        const sum = sumOf(as);
        return {
          branch: `${as.length > 1 ? "두 경우 모두 됨" : "한 경우만 됨"}, ${open ? "둘째 부등식에 등호가 있음" : "둘째 부등식에 등호가 없음"}`,
          slots: [qText(Fq), `${rootLetterT(r)}${rs(rel2)}0`, String(k)],
          answer: `$${sum}$`,
          steps: [
            `${qSolveT(Fq)} 이 범위의 정수는 ${listT(Z)}로 $${N}$개이다.`,
            `둘째 부등식의 좌변을 인수분해하면 $${xrT(r)}(x-a)${rs(rel2)}0$이다. 공통부분의 정수가 $${k}$개이려면 첫째 부등식의 정수 가운데 둘째 부등식을 만족시키지 않아 빠지는 것이 $${N}-${k}=${m}$개이어야 한다.`,
            `$a=${r}$이면 ${open ? "둘째 부등식의 해가 모든 실수이어서 빠지는 정수가 없으므로" : `둘째 부등식의 해가 $x\\ne ${r}$인 모든 실수이어서 빠지는 정수가 $${r}$ 하나뿐이므로`} 맞지 않는다.`,
            sideT(true),
            sideT(false),
            as.length > 1
              ? `따라서 정수 $a$의 값은 ${listT(as)}이고, 그 합은 $${sumEqT(as)}$이다.`
              : `따라서 조건을 만족시키는 정수 $a$는 $${as[0]}$뿐이므로 그 합은 $${sum}$이다.`,
          ],
        };
      },
      check([t1, t2, ks]) {
        const kk = Number(ks);
        const as: number[] = [];
        for (let v = -30; v <= 30; v++)
          if (integers(solve([t1, t2], { a: v })).length === kk) as.push(v);
        need(
          !as.includes(-30) && !as.includes(30),
          "정수 a 가 끝없이 많습니다.",
        );
        const N = integers(solve([t1])).length;
        return res(sumOf(as), [
          ...endsOf(solve([t1])),
          fixedRoot(t2),
          n(N - kk),
        ]);
      },
    }),
    spec({
      key: "price-revenue-sales-band",
      format: "단답형",
      difficulty: "심화중",
      title:
        "판매 금액과 판매량의 조건을 함께 만족시키는 가격 인상의 정수 개수",
      ability: "problem_solving",
      plan: "올린 값으로 한 개의 값과 판매량을 나타내어, 판매 금액의 조건은 이차부등식, 판매량의 조건은 일차부등식으로 세우고, 값을 내리지 않는다는 조건과 함께 공통부분을 구해 정수를 센다.",
      why: "식을 세우는 것 말고도, 판매 금액의 조건이 아래 끝을, 판매량의 조건이 위 끝을 정한다는 것을 두 조건의 해를 견주어 스스로 가려야 한다.",
      concepts: [1, 2],
      pre: [QAPPLY, QSOLVE, SYSTEM],
      prompt: `한 개에 $@$원인 물건을 팔면 하루에 $@$개씩 팔린다. 한 개의 값을 $@x$원 올리면 하루 판매량은 $@x$개 줄어든다고 한다. 하루 판매 금액이 $@$원 이상이고 하루 판매량이 $@$개 이상이 되도록 할 때, 정수 $x$의 개수를 구하시오. (단, 값은 내리지 않는다.)`,
      args: [
        [500, 200, 10, 2, 108000, 140],
        [800, 200, 10, 2, 161500, 180],
        [600, 300, 10, 3, 185250, 210],
        [400, 150, 20, 3, 68640, 105],
        [1000, 120, 50, 2, 150000, 66],
      ] as [P: number, N: number, u: number, s: number, R: number, M: number][],
      make(P: number, N: number, u: number, s: number, R: number, M: number) {
        const A = u * s;
        const B = u * N - s * P;
        const C = P * N - R;
        need(
          B % A === 0 && C % A === 0,
          "x^2 의 계수로 나누어떨어지지 않습니다.",
        );
        const roots = intRoots(-B / A, -C / A);
        need(!!roots, "판매 금액의 조건이 인수분해되지 않습니다.");
        const [r1, r2] = roots!;
        need((N - M) % s === 0, "판매량 조건의 끝이 정수가 아닙니다.");
        const top = (N - M) / s;
        need(
          r1 !== 0 && r2 !== top && Math.max(r1, 0) < Math.min(r2, top),
          "조건이 끝에서 겹칩니다.",
        );
        // 판매 금액의 조건과 판매량의 조건이 끝을 하나씩 정해야 한다(검토 반영 — 빼도 답이 같은 조건을 두지 않는다).
        need(
          r1 > 0 && top < r2,
          "판매 금액이나 판매량의 조건이 범위를 자르지 않습니다.",
        );
        const R0 = meetAll(
          single("\\ge", 0),
          qRegion([1, r1, r2, "\\le"]),
          single("\\le", top),
        );
        const z = ints(R0);
        return {
          branch: `판매 금액이 아래 끝 · 판매량이 위 끝을 정함, ${u === 10 ? "값을 10원 단위로 올림" : "값을 10원보다 큰 단위로 올림"}`,
          slots: [
            String(P),
            String(N),
            String(u),
            String(s),
            String(R),
            String(M),
          ],
          answer: `$${z.length}$`,
          steps: [
            `값을 $${u}x$원 올리면 한 개의 값은 $(${P}+${u}x)$원, 하루 판매량은 $(${N}-${s}x)$개이다. 값은 내리지 않으므로 $x\\ge 0$이다.`,
            `판매 금액의 조건 $(${P}+${u}x)(${N}-${s}x)\\ge ${R}$의 좌변을 전개하여 정리하면 $${qT(A, -B, -C)}\\le 0$이고, 양변을 $${A}$로 나누면 $${qT(1, -B / A, -C / A)}\\le 0$, 곧 $${factL(r1, r2, "x")}\\le 0$이므로 $${r1}\\le x\\le ${r2}$이다.`,
            `판매량의 조건 $${N}-${s}x\\ge ${M}$에서 $${s}x\\le ${N - M}$, 곧 $x\\le ${top}$이다.`,
            `세 범위 $x\\ge 0$, $${r1}\\le x\\le ${r2}$, $x\\le ${top}$의 공통부분은 ${regionT(R0)}이다.`,
            `따라서 정수 $x$의 개수는 $${countT(z)}$이다.`,
          ],
        };
      },
      check([P, N, u, s, R, M]) {
        const t1 = `(${P}+${u}x)(${N}-${s}x)\\ge ${R}`;
        const r = solve([t1, `${N}-${s}x\\ge ${M}`, "x\\ge 0"]);
        // 판매량의 조건이 범위를 자르지 않는 문항도 그 끝 x≤(N-M)/s 는 해설에 적는다.
        return res(integers(r).length, [
          posLead(primitive(leftOf(t1))),
          n(Number(N) - Number(M), Number(s)),
          ...endsOf(r),
        ]);
      },
    }),
    spec({
      key: "wall-fence-reason",
      format: "서술형",
      difficulty: "심화중",
      title: "벽의 일부를 한 변으로 쓰는 울타리 안의 넓이가 기준 이상인 범위",
      ability: "problem_solving",
      plan: "벽에 수직인 변의 길이를 x 로 놓아 넓이에 대한 이차부등식을 풀고, 벽과 평행한 변이 벽의 길이를 넘지 않는다는 조건과 길이가 양수라는 조건으로 해를 좁힌다.",
      why: "넓이의 부등식 말고도 벽의 길이에서 나오는 조건을 스스로 세워야 하고, 그 조건과 길이가 양수인 조건 가운데 어느 것이 범위를 자르는지 가려야 한다.",
      concepts: [1],
      pre: [QAPPLY, QSOLVE, SYSTEM],
      prompt: `길이가 $@$ m인 울타리를 모두 써서, 길이가 $@$ m인 곧은 벽의 일부 또는 전부를 한 변으로 하는 직사각형 모양의 우리를 만들려고 한다. 벽에 수직인 변의 길이를 $x$ m라 할 때, 우리의 넓이가 $@$ m$^2$ 이상이 되도록 하는 $x$의 값의 범위를 구하고, 그 과정을 서술하시오. (단, 벽에 붙는 변에는 울타리를 쓰지 않는다.)`,
      args: [
        [40, 20, 150],
        [27, 17, 63],
        [36, 16, 144],
        [50, 35, 200],
        [48, 24, 280],
      ] as [L: number, W: number, S: number][],
      make(L: number, W: number, S: number) {
        const D = L * L - 8 * S;
        const sq = Math.round(Math.sqrt(Math.max(D, 0)));
        need(D > 0 && sq * sq === D, "넓이의 조건의 근이 유리수가 아닙니다.");
        const [x1, x2] = [F(L - sq, 4), F(L + sq, 4)];
        const g0 = gcd(gcd(2, L), S);
        const v = (f: Frac) => f.n / f.d;
        const wallMin = F(L - W, 2);
        need(
          v(x1) !== v(wallMin) && v(wallMin) < v(x2),
          "벽의 조건이 끝점과 같거나 범위를 모두 지웁니다.",
        );
        const cuts = v(x1) < v(wallMin);
        // 벽의 조건이 범위를 잘라야 한다(검토 반영 — 빼도 답이 같은 조건을 두지 않는다).
        need(cuts, "벽의 조건이 범위를 자르지 않습니다.");
        const lo = cuts ? wallMin : x1;
        const answer = `$${num(lo)}\\le x\\le ${num(x2)}$`;
        return {
          branch: `${x1.d === 1 && x2.d === 1 ? "넓이의 조건의 근이 정수" : "넓이의 조건의 근이 분수"}, ${wallMin.d === 1 ? "벽의 조건의 끝이 정수" : "벽의 조건의 끝이 분수"}`,
          slots: [String(L), String(W), String(S)],
          answer,
          steps: [
            `벽과 평행한 변의 길이는 $(${L}-2x)$ m이다.`,
            [
              `넓이의 조건은 $x(${L}-2x)\\ge ${S}$이고, 정리하면 $${qT(2, -L, S)}\\le 0$${g0 > 1 ? `, 곧 $${qT(2 / g0, -L / g0, S / g0)}\\le 0$` : ""}이다. $${qT(2 / g0, -L / g0, S / g0)}=${factT(2 / g0 / (x1.d * x2.d), x1, x2)}$이므로 $${num(x1)}\\le x\\le ${num(x2)}$이다.`,
              `넓이의 부등식은 세웠으나 해를 구하지 못했다.`,
              `근의 공식으로 $${qT(2, -L, S)}=0$의 두 근 $${num(x1)}$, $${num(x2)}$를 구해 두 근 사이를 골라도 된다.`,
              `두 근의 바깥을 골라 $x\\le ${num(x1)}$ 또는 $x\\ge ${num(x2)}$로 보았다.`,
            ],
            [
              `길이는 양수이므로 $x>0$, $${L}-2x>0$에서 $0<x<${num(F(L, 2))}$이고, 벽과 평행한 변은 벽보다 길 수 없으므로 $${L}-2x\\le ${W}$에서 $x\\ge ${num(wallMin)}$이다.`,
              `길이가 양수라는 조건은 썼으나 벽의 길이에서 나오는 조건을 세우지 못했다.`,
              `벽과 평행한 변의 길이의 범위를 $0<${L}-2x\\le ${W}$로 잡아 $${num(wallMin)}\\le x<${num(F(L, 2))}$을 얻어도 된다.`,
              `벽과 평행한 변이 벽보다 길어도 된다고 보아 벽의 조건을 세우지 않았다.`,
            ],
            [
              cuts
                ? `넓이의 조건 $${num(x1)}\\le x\\le ${num(x2)}$ 가운데 $x\\ge ${num(wallMin)}$인 부분만 남으므로 세 조건의 공통부분은 ${answer}이다.`
                : `$${num(x1)}\\le x\\le ${num(x2)}$은 모두 $${num(wallMin)}\\le x<${num(F(L, 2))}$에 속하므로 세 조건의 공통부분은 ${answer}이다.`,
              // 두 조건의 점수는 기준 1, 2 에서 주었으므로 이 기준 안에서 이룬 것을 적는다(검토 116~120).
              `세 조건의 공통부분을 잡았으나 그 한 끝을 바르게 정하지 못했다.`,
              `넓이의 조건과 길이의 조건을 수직선 위에 함께 나타내어 겹치는 부분을 읽으면 ${answer}이다.`,
              cuts
                ? `벽의 조건을 빠뜨리고 $${num(x1)}\\le x\\le ${num(x2)}$로 답했다.`
                : `벽의 조건을 $x\\le ${num(wallMin)}$로 거꾸로 보아 조건에 맞는 $x$가 없다고 답했다.`,
            ],
            `따라서 구하는 범위는 ${answer}이다.`,
          ],
        };
      },
      check([L, W, S]) {
        const area = `x(${L}-2x)\\ge ${S}`;
        const r = solve([area, "x>0", `${L}-2x>0`, `${L}-2x\\le ${W}`]);
        const f = primitive(leftOf(area));
        return res(
          writeRegion(r),
          [f, ...realRoots(f)],
          [n(Number(L) - Number(W), 2)],
          endsOf(r),
        );
      },
    }),
    spec({
      key: "single-point-letter-reason",
      format: "서술형",
      difficulty: "심화중",
      title: "연립부등식의 해가 한 개뿐일 때 상수의 값",
      ability: "reasoning",
      plan: "고정된 이차부등식을 풀고, 문자가 든 이차부등식을 (x-r)(x-a) 로 인수분해해 a 와 r 의 크기로 경우를 나눈 뒤, 경우마다 공통부분이 한 점이 되는 a 를 찾는다.",
      why: "두 근의 크기로 경우를 나누는 판단, 두 해가 끝점 하나에서만 닿는 때를 찾는 판단, a=r 일 때를 따로 보는 판단이 겹친다.",
      concepts: [1],
      pre: [QSOLVE, SYSTEM, FACTOR],
      prompt: `연립부등식 ${SYS}의 해가 한 개뿐일 때, 실수 $a$의 값을 모두 구하고, 그 과정을 서술하시오.`,
      args: [
        [[1, -2, 5, "\\ge"], 1],
        [[-1, -3, 4, "\\le"], 2],
        [[1, -1, 5, "\\ge"], 0],
        [[1, 2, 7, "\\ge"], 4],
        [[-1, -6, -2, "\\le"], -3],
      ] as [F: Qd, r: number][],
      make(Fq: Qd, r: number) {
        const Fr = qRegion(Fq);
        need(
          Fr.length === 2 && !!Fr[0].hi?.in && !!Fr[1].lo?.in,
          "첫째 부등식의 해가 두 근의 바깥(등호 있음)이 아닙니다.",
        );
        const [p, q] = [Fr[0].hi!.v, Fr[1].lo!.v];
        need(p < r && r < q, "r 이 두 근 사이에 있지 않습니다.");
        const one = (v: number) => {
          const R = meet(Fr, pairRegion(r, v, "\\le"));
          return (
            R.length === 1 &&
            !!R[0].lo &&
            !!R[0].hi &&
            near(R[0].lo.v, R[0].hi.v)
          );
        };
        for (let k = -60; k <= 60; k++)
          need(
            one(k / 2) === (k / 2 === p || k / 2 === q),
            "a 의 값이 맞지 않습니다.",
          );
        const answer = regionT(pointsOf([p, q]), "a");
        return {
          branch: `${Fq[0] < 0 ? "이차항의 계수가 음수인 식" : "이차항의 계수가 양수인 식"}, ${r === 0 ? "둘째 식의 한 근이 0" : "둘째 식의 한 근이 0이 아님"}`,
          slots: [qText(Fq), `${rootLetterT(r)}\\le 0`],
          answer,
          steps: [
            `첫째 부등식을 풀고, $a$와 $${r}$의 크기에 따라 경우를 나누어 공통부분이 한 점이 되는 $a$를 찾는다.`,
            [
              `${qSolveT(Fq)} 둘째 부등식의 좌변을 인수분해하면 $${xrT(r)}(x-a)\\le 0$이다. $a=${r}$이면 해는 $x=${r}$뿐인데, $${p}<${r}<${q}$이므로 이 값은 첫째 부등식을 만족시키지 않아 연립부등식의 해가 없다.`,
              // 두 근이 같은 경우만 틀린 답안과 첫째 부등식만 틀린 답안의 점수도 정한다(검토 111~115).
              `첫째 부등식의 해와 둘째 부등식의 인수분해는 구했으나 $a$와 $${r}$의 크기에 따라 경우를 나누지 못했거나 두 근이 같은 $a=${r}$인 경우를 빠뜨렸거나 잘못 판단했다. 첫째 부등식의 해는 틀렸으나 둘째 부등식의 인수분해와 두 근이 같은 경우의 판단은 바르게 한 답안도 이 점수를 받는다.`,
              `근의 공식으로 이차방정식 $${xrT(r)}(x-a)=0$의 두 근 $${r}$, $a$를 구하고, 두 근이 같을 때를 따로 보아도 된다.`,
              `$a=${r}$일 때 해가 $x=${r}$ 하나라고 보아 $a=${r}$도 답에 넣었다.`,
            ],
            [
              `$a>${r}$이면 둘째 부등식의 해는 $${r}\\le x\\le a$이다. $a<${q}$이면 공통부분이 없고, $a=${q}$이면 공통부분은 $x=${q}$ 하나이며, $a>${q}$이면 공통부분이 $${q}\\le x\\le a$이어서 해가 무수히 많다. 따라서 $a=${q}$이다.`,
              `$a>${r}$일 때 둘째 부등식의 해는 구했으나 해가 한 개가 되는 $a$를 찾지 못했다.`,
              `수직선 위에서 $${r}\\le x\\le a$의 오른쪽 끝 $a$를 움직여 보아, 첫째 부등식의 해 $x\\ge ${q}$에 처음 닿는 $a=${q}$에서만 공통부분이 한 점임을 보여도 된다.`,
              `$a\\ge ${q}$이면 공통부분이 한 점이라고 보아 $a\\ge ${q}$로 답했다.`,
            ],
            [
              `$a<${r}$이면 둘째 부등식의 해는 $a\\le x\\le ${r}$이다. $a>${p}$이면 공통부분이 없고, $a=${p}$이면 공통부분은 $x=${p}$ 하나이며, $a<${p}$이면 공통부분이 $a\\le x\\le ${p}$이어서 해가 무수히 많다. 따라서 $a=${p}$이다.`,
              `$a<${r}$일 때 둘째 부등식의 해는 구했으나 해가 한 개가 되는 $a$를 찾지 못했다.`,
              `수직선 위에서 $a\\le x\\le ${r}$의 왼쪽 끝 $a$를 움직여 보아, 첫째 부등식의 해 $x\\le ${p}$에 처음 닿는 $a=${p}$에서만 공통부분이 한 점임을 보여도 된다.`,
              `$a<${r}$인 경우를 따지지 않아 $a=${q}$만 답했다.`,
            ],
            `따라서 구하는 $a$의 값은 ${answer}이다.`,
          ],
        };
      },
      check([t1, t2]) {
        const A = letterRange(
          (v) => pointOnly(solve([t1, t2], { a: v })),
          -12,
          12,
          2,
        );
        const [p, q] = endsOf(solve([t1]));
        return res(writeRegion(A, "a"), [p, q, fixedRoot(t2)], [q], [p]);
      },
    }),
    /* ── 심화상 ── */
    spec({
      key: "integer-count-two-sided-range",
      format: "객관식",
      difficulty: "심화상",
      title:
        "정수인 해의 개수로 정하는 상수의 범위 — 두 근의 크기로 나눈 경우 가운데 하나가 없어지는 범위",
      ability: "reasoning",
      plan: "고정된 이차부등식의 해에 드는 정수를 늘어놓고, 문자가 든 이차부등식을 (x-r)(x-a) 로 인수분해해 a 와 r 의 크기로 경우를 나눈 뒤, 첫째 부등식의 해의 끝 때문에 한쪽 경우에는 정수가 모자라 없어지는 것을 보이고, 남은 경우에서 공통부분의 정수가 주어진 개수가 되는 a 의 범위를 끝값의 등호까지 따진다.",
      why: "두 근의 크기로 경우를 나누는 판단, 첫째 부등식의 해의 끝 때문에 한쪽 경우가 없어지는지 보는 판단, 남은 경우의 끝값에서 정수가 하나 더 들거나 빠지는지 따지는 판단이 겹친다.",
      concepts: [2, 1],
      pre: [QSOLVE, SYSTEM, FACTOR],
      prompt: `연립부등식 ${SYS}를 만족시키는 정수 $x$가 $@$개가 되도록 하는 실수 $a$의 값의 범위는?`,
      // 검토 반영(2026-12-24): 두 경우가 다 되는 꼴은 첫째 부등식을 빼도 범위가 같아, 다섯 문항 모두
      // 첫째 부등식의 끝이 한쪽 경우를 없애게 했다.
      args: [
        // 121 을 옮긴 것과 답에 안 쓰이는 왼쪽 끝만 달랐다(검토) — 왼쪽 끝 -3, 정수 6개로
        // (붙임의 5개는 답이 125 와 같은 -2<a≤-1 이 된다).
        [[1, -3, 5, "\\le"], 3, "\\le", 6],
        [[1, -3, 6, "<"], -1, "<", 3],
        [[-1, -4, 2, "\\ge"], 0, "\\le", 4],
        [[1, -1, 7, "\\le"], 1, "<", 4],
        [[1, -4, 3, "<"], 1, "\\le", 3],
      ] as [F: Qd, r: number, rel2: Rel, n: number][],
      make(Fq: Qd, r: number, rel2: Rel, n: number) {
        const Fr = qRegion(Fq);
        const Z = ints(Fr);
        need(
          Z.includes(r) && (rel2 === "<" || rel2 === "\\le") && n >= 2,
          "둘째 부등식의 해가 두 근 사이가 아니거나 r 이 해 밖입니다.",
        );
        const cnt = (v: number, rel: Rel = rel2) =>
          ints(meet(Fr, pairRegion(r, v, rel))).length;
        const A = aScan((v) => cnt(v) === n);
        need(A.length === 1 || A.length === 2, "범위가 맞지 않습니다.");
        need(
          regionT(A, "a") !==
            regionT(
              aScan((v) => ints(pairRegion(r, v, rel2)).length === n),
              "a",
            ),
          "첫째 부등식을 빼도 범위가 같습니다.",
        );
        const answer = regionT(A, "a");
        const Ar = A.filter((iv) => iv.lo!.v >= r);
        const Al = A.filter((iv) => iv.hi!.v <= r);
        const sol = (big: boolean) =>
          big
            ? `$${r}${rs(rel2)}x${rs(rel2)}a$`
            : `$a${rs(rel2)}x${rs(rel2)}${r}$`;
        const side = (big: boolean) => {
          const mine = big ? Ar : Al;
          const head = `$a${big ? ">" : "<"}${r}$이면 둘째 부등식의 해는 ${sol(big)}이다.`;
          if (!mine.length) {
            const counts: number[] = [];
            for (let d = 1; d <= 60; d++)
              counts.push(cnt(big ? r + d / 2 : r - d / 2));
            return `${head} 이때 공통부분의 정수는 많아야 $${Math.max(...counts)}$개이므로 $${n}$개가 될 수 없다.`;
          }
          const iv = mine[0];
          const kept = ints(
            meet(Fr, pairRegion(r, (iv.lo!.v + iv.hi!.v) / 2, rel2)),
          );
          return `${head} 공통부분의 정수가 $${n}$개이려면 그 정수가 ${listT(kept)}이어야 하므로 ${regionT([iv], "a")}이다. $a=${iv.lo!.t}$이면 정수가 $${cnt(iv.lo!.v)}$개, $a=${iv.hi!.t}$이면 $${cnt(iv.hi!.v)}$개이기 때문이다.`;
        };
        const list: [string, string][] = [];
        if (A.length === 2) {
          list.push(
            [regionT(Ar, "a"), `$a>${r}$인 경우 하나만 따졌다.`],
            [regionT(Al, "a"), `$a<${r}$인 경우 하나만 따졌다.`],
            [
              regionT(flipEnds(A), "a"),
              `두 경우 모두 끝값에서 등호가 들어가는지를 거꾸로 따졌다.`,
            ],
            [
              regionT([...flipEnds(Al), ...Ar], "a"),
              `$a<${r}$인 경우의 끝값에서 등호가 들어가는지를 거꾸로 따졌다.`,
            ],
            [
              regionT([...Al, ...flipEnds(Ar)], "a"),
              `$a>${r}$인 경우의 끝값에서 등호가 들어가는지를 거꾸로 따졌다.`,
            ],
          );
          // 보기의 끝값이 정답과 갈리게: 둘째 부등식의 등호를 거꾸로 보고 센 범위를 셋째 자리에 둔다.
          try {
            const B = aScan((v) => cnt(v, toggle(rel2)) === n);
            if (B.length && regionT(B, "a") !== answer)
              list.splice(2, 0, [
                regionT(B, "a"),
                `둘째 부등식의 등호를 ${strict(rel2) ? `넣어 $x=${r}$도 해에 든다고` : `빼어 $x=${r}$가 해에서 빠진다고`} 보고 정수를 세어, 끝값을 ${B.flatMap(
                  (iv) => [iv.lo!.v, iv.hi!.v],
                )
                  .map((v) => `$a=${fromT(r, v)}$`)
                  .join(", ")}로 잡았다.`,
              ]);
          } catch {
            // 범위가 끝없이 이어지면 이 오답은 두지 않는다.
          }
        } else {
          const [lo, hi] = [A[0].lo!, A[0].hi!];
          list.push(
            [
              regionT(flipEnds(A), "a"),
              `끝값 $a=${lo.t}$, $a=${hi.t}$에서 등호가 들어가는지를 모두 거꾸로 따졌다.`,
            ],
            [
              regionT(flipEnds(A, true, false), "a"),
              `끝값 $a=${lo.t}$에서 등호가 들어가는지를 거꾸로 따졌다.`,
            ],
            [
              regionT(flipEnds(A, false, true), "a"),
              `끝값 $a=${hi.t}$에서 등호가 들어가는지를 거꾸로 따졌다.`,
            ],
          );
          // 첫째 부등식의 해의 끝을 생각하지 않고 다른 쪽에도 범위를 둔 풀이
          const G = aScan((v) => ints(pairRegion(r, v, rel2)).length === n);
          const extra = G.filter(
            (iv) => !A.some((jv) => near(jv.lo!.v, iv.lo!.v)),
          );
          if (extra.length === 1) {
            const e = extra[0];
            list.push([
              regionT(
                [...A, e].sort((s, t) => s.lo!.v - t.lo!.v),
                "a",
              ),
              `첫째 부등식의 해의 끝을 생각하지 않고 $a${e.lo!.v > r ? ">" : "<"}${r}$인 경우에도 정수 $${n}$개가 들 수 있다고 보아, 끝값을 $${fromT(r, e.lo!.v)}$, $${fromT(r, e.hi!.v)}$로 잡아 ${regionT([e], "a")}도 답에 넣었다.`,
            ]);
          }
        }
        return {
          branch: `${A.length === 2 ? "두 경우 모두 됨" : Ar.length ? "a 가 큰 근인 경우만 됨" : "a 가 작은 근인 경우만 됨"}, ${strict(rel2) ? "둘째 부등식에 등호가 없음" : "둘째 부등식에 등호가 있음"}`,
          slots: [qText(Fq), `${rootLetterT(r)}${rs(rel2)}0`, String(n)],
          answer,
          steps: [
            `${qSolveT(Fq)} 이 범위의 정수는 ${listT(Z)}이다.`,
            `둘째 부등식의 좌변을 인수분해하면 $${xrT(r)}(x-a)${rs(rel2)}0$이다. $a=${r}$이면 해가 ${strict(rel2) ? "없으므로" : `$x=${r}$뿐이므로`} 맞지 않는다.`,
            side(true),
            side(false),
            `따라서 구하는 범위는 ${answer}이다.`,
          ],
          wrong: texts(answer, list),
        };
      },
      check([t1, t2, k]) {
        const nn = Number(k);
        const A = letterRange(
          (v) => integers(solve([t1, t2], { a: v })).length === nn,
          -20,
          20,
          2,
        );
        return res(
          writeRegion(A, "a"),
          [...endsOf(solve([t1])), fixedRoot(t2)],
          endsOf(A),
        );
      },
    }),
    spec({
      key: "scaled-roots-integer-letter-sum",
      format: "객관식",
      difficulty: "심화상",
      title:
        "두 근이 a 와 ma 인 부등식과의 연립에서 정수인 해의 개수로 정하는 정수 a",
      ability: "reasoning",
      plan: "고정된 이차부등식의 해에 드는 정수를 늘어놓고, (x-a)(x-ma)<0 의 해를 a 의 부호로 나누어 구한 뒤, 정수 a 를 차례로 넣어 공통부분의 정수의 개수가 주어진 수가 되는 a 를 모두 찾는다.",
      why: "a 의 부호에 따라 두 근의 크기가 바뀌는 판단, a=0 일 때를 따로 보는 판단, 정수 a 를 차례로 넣어 개수가 늘다가 줄어드는 것을 끝까지 세는 판단이 겹친다.",
      concepts: [2, 1],
      pre: [QSOLVE, SYSTEM, FACTOR],
      prompt: `연립부등식 ${SYS}를 만족시키는 정수 $x$가 $@$개가 되도록 하는 모든 정수 $a$의 값의 합은?`,
      args: [
        [[1, -3, 5, "\\le"], 2, 1, 1],
        [[1, -5, 8, "\\le"], 3, 3, 0],
        [[1, -8, 5, "\\le"], 2, 2, 2],
        [[1, -7, 5, "\\le"], 3, 3, 4],
        [[1, -6, 3, "\\le"], 2, 1, 3],
      ] as [F: Qd, m: number, k: number, under: number][],
      make(Fq: Qd, m: number, k: number, under: number) {
        const Fr = qRegion(Fq);
        const Z = ints(Fr);
        const [lo, hi] = [Z[0], Z.at(-1)!];
        need(
          lo < 0 && hi > 0 && m >= 2,
          "첫째 부등식의 해가 0 을 품지 않습니다.",
        );
        const cnt = (a: number, rel: Rel = "<", F0: Region = Fr) =>
          ints(meet(F0, pairRegion(a, m * a, rel))).length;
        const posA: number[] = [];
        for (let a = 1; a < hi; a++) posA.push(a);
        const negA: number[] = [];
        for (let a = -1; a > lo; a--) negA.push(a);
        const pick = (f: (a: number) => boolean) =>
          [...negA.slice().reverse(), ...posA].filter(f);
        const pos = posA.filter((a) => cnt(a) === k);
        const neg = negA.filter((a) => cnt(a) === k);
        need(pos.length > 0 && neg.length > 0, "한쪽 경우에 a 가 없습니다.");
        for (const a of [hi, hi + 1, lo, lo - 1, 0])
          need(cnt(a) !== k, "경우의 끝 밖에도 a 가 있습니다.");
        const as = [...neg.slice().reverse(), ...pos];
        const sum = sumOf(as);
        const Ft = qRegion([Fq[0], Fq[1], Fq[2], toggle(Fq[3])]);
        const cand = (
          vs: number[],
          why: string,
        ): [number, string] | undefined =>
          vs.length > 1
            ? [
                sumOf(vs),
                `${why} $a$의 값을 ${listT(vs)}로 보고 $${sumEqT(vs)}$로 구했다.`,
              ]
            : undefined;
        const raw = [
          cand(pos, `$a>0$인 경우만 따져`),
          cand(neg.slice().reverse(), `$a<0$인 경우만 따져`),
          cand(
            pick((a) => cnt(a, "\\le") === k),
            `둘째 부등식에 등호가 있는 것으로 보아 $x=a$, $x=${m}a$도 해에 넣어`,
          ),
          cand(
            pick((a) => cnt(a, "<", Ft) === k),
            `첫째 부등식의 등호를 거꾸로 보아`,
          ),
          cand(
            pick((a) => cnt(a) >= k),
            `정수 $x$가 $${k}$개 이상인 경우까지 넣어`,
          ),
          cand(
            pick((a) => cnt(a) === k + 1),
            `정수 $x$의 개수를 셀 때 끝의 정수를 하나 더 세어 $${k + 1}$개인 경우를 골라`,
          ),
          cand(
            Array.from({ length: 61 }, (_, i) => i - 30).filter(
              (a) => a !== 0 && ints(pairRegion(a, m * a, "<")).length === k,
            ),
            `첫째 부등식을 생각하지 않고 둘째 부등식만의 정수 $x$가 $${k}$개인 경우를 골라`,
          ),
          cand(
            pick((a) => k > 1 && cnt(a) === k - 1),
            `정수 $x$의 개수를 셀 때 끝의 정수를 하나 빠뜨려 $${k - 1}$개인 경우를 골라`,
          ),
          cand(
            pick((a) => cnt(a) >= 1 && cnt(a) <= k),
            `정수 $x$가 $1$개 이상 $${k}$개 이하인 경우까지 넣어`,
          ),
        ].filter((w): w is [number, string] => !!w);
        const counts = (vs: number[]) =>
          vs.map((a) => `$${cnt(a)}$`).join(", ");
        return {
          branch: `${neg.length > 1 ? "음수인 a 가 둘 이상" : "음수인 a 가 하나"}, 두 근의 비가 ${m}`,
          slots: [qText(Fq), `(x-a)(x-${m}a)<0`, String(k)],
          answer: `$${sum}$`,
          steps: [
            `${qSolveT(Fq)} 이 범위의 정수는 ${listT(Z)}이다.`,
            `$a=0$이면 둘째 부등식은 $x^2<0$이 되어 해가 없다.`,
            `$a>0$이면 $a<${m}a$이므로 둘째 부등식의 해는 $a<x<${m}a$이다. $a=${posA.join(", ")}$일 때 공통부분의 정수의 개수는 차례로 ${counts(posA)}이고, $a\\ge ${hi}$이면 $x>a\\ge ${hi}$이어서 공통부분이 없다. 따라서 이 경우 $a$의 값은 ${listT(pos)}이다.`,
            `$a<0$이면 $${m}a<a$이므로 둘째 부등식의 해는 $${m}a<x<a$이다. $a=${negA.join(", ")}$일 때 공통부분의 정수의 개수는 차례로 ${counts(negA)}이고, $a\\le ${lo}$이면 $x<a\\le ${lo}$이어서 공통부분이 없다. 따라서 이 경우 $a$의 값은 ${listT(neg)}이다.`,
            `따라서 정수 $a$의 값은 ${listT(as)}이고, 그 합은 $${sumEqT(as)}$이다.`,
          ],
          wrong: ordered(sum, raw, under),
        };
      },
      check([t1, t2, ks]) {
        const kk = Number(ks);
        const [, m] = /\(x-(\d+)a\)/.exec(t2) ?? [];
        need(
          !!m &&
            same(
              leftOf(t2),
              times(
                minus(E("x"), E("a")),
                minus(E("x"), times(n(Number(m)), E("a"))),
              ),
            ) &&
            /<0$/.test(t2),
          "둘째 부등식의 꼴이 다릅니다.",
        );
        const as: number[] = [];
        for (let v = -20; v <= 20; v++)
          if (integers(solve([t1, t2], { a: v })).length === kk) as.push(v);
        need(!as.includes(-20) && !as.includes(20), "a 가 끝없이 많습니다.");
        return res(sumOf(as), [leftOf(t1), ...endsOf(solve([t1]))]);
      },
    }),
    spec({
      key: "two-balls-above-and-higher",
      format: "단답형",
      difficulty: "심화상",
      title: "한 공은 기준 이상, 다른 공은 기준 이하이고 한 공이 더 높은 시간",
      ability: "problem_solving",
      plan: "공 A가 기준 이상인 조건과 공 B가 기준 이하인 조건을 각각 이차부등식으로 풀고(B의 조건은 올라갈 때와 내려올 때의 두 토막이 된다), A가 B보다 높은 조건은 이차항이 없어져 일차부등식이 되는 것을 보고 푼 뒤, 세 범위의 공통부분의 두 토막의 길이를 더한다.",
      why: "조건 셋을 스스로 세워야 하고, B가 기준 이하인 시간이 두 토막으로 나뉜다는 판단, 높이의 차가 일차식이 되어 앞 토막을 자른다는 판단, A의 조건이 뒤 토막을 자른다는 판단이 겹친다.",
      concepts: [1],
      pre: [QAPPLY, QSOLVE, SYSTEM],
      prompt: `지면에서 위로 던진 공 A의 $t$초 후의 높이는 $(@)$ m이고, 같은 순간 높이 $@$ m인 곳에서 위로 던진 공 B의 $t$초 후의 높이는 $(@)$ m이다. 공 A는 $@$ m 이상, 공 B는 $@$ m 이하의 높이에 있으면서 A가 B보다 높은 시간은 모두 몇 초 동안인지 구하시오.`,
      args: [
        [60, 30, 50, 100, 150],
        [50, 10, 45, 45, 100],
        [70, 60, 55, 165, 210],
        [80, 60, 65, 195, 270],
        [70, 30, 60, 120, 205],
      ] as [v1: number, h0: number, v2: number, H: number, K: number][],
      make(v1: number, h0: number, v2: number, H: number, K: number) {
        need(
          v1 % 5 === 0 && v2 % 5 === 0 && H % 5 === 0 && (K - h0) % 5 === 0,
          "5로 나누어떨어지지 않습니다.",
        );
        need(v1 > v2 && h0 > 0 && K > h0, "두 공의 조건이 맞지 않습니다.");
        const ra = intRoots(-v1 / 5, H / 5);
        const rb = intRoots(-v2 / 5, (K - h0) / 5);
        need(!!ra && !!rb, "높이의 조건이 인수분해되지 않습니다.");
        const [a1, a2] = ra!;
        const [b1, b2] = rb!;
        const tau = F(h0, v1 - v2);
        const tv = tau.n / tau.d;
        // 세 조건이 모두 끝을 정하는 꼴: a1 < τ < b1 < b2 < a2. a2 ≤ v2/5 이면 그때 B는 아직 h0 이상의 높이에 있다.
        need(
          a1 < tv && tv < b1 && b2 < a2 && a2 <= v2 / 5,
          "세 조건 가운데 하나가 범위를 자르지 않습니다.",
        );
        const RA = qRegion([1, a1, a2, "\\le"]);
        const RB = qRegion([1, b1, b2, "\\ge"]);
        const R = meetAll(RA, RB, single(">", tau));
        need(
          R.length === 2 && R.every((iv) => !!iv.lo && !!iv.hi),
          "시간이 두 토막이 아닙니다.",
        );
        const parts = R.map((iv) => [iv.lo!, iv.hi!] as const);
        const lens = parts.map(([s, e]) =>
          F(Math.round((e.v - s.v) * tau.d), tau.d),
        );
        const len =
          parts[0][1].v - parts[0][0].v + (parts[1][1].v - parts[1][0].v);
        need(Number.isInteger(len) && len > 0, "시간이 자연수가 아닙니다.");
        const At = `${v1}t-5t^2`;
        const Bt = `${h0}+${v2}t-5t^2`;
        return {
          branch: `앞 토막이 ${num(lens[0]) === "1" ? "1초" : "1초가 아님"}, ${tau.d === 1 ? "두 공의 높이가 같아지는 때가 정수" : "두 공의 높이가 같아지는 때가 정수가 아님"}`,
          slots: [At, String(h0), Bt, String(H), String(K)],
          answer: `$${len}$`,
          steps: [
            `공 A의 높이가 $${H}$ m 이상이려면 $${At}\\ge ${H}$, 곧 $5t^2-${v1}t+${H}\\le 0$이다. 양변을 $5$로 나누면 $${expr([1, -v1 / 5, H / 5], "t")}\\le 0$, 곧 $${factL(a1, a2, "t")}\\le 0$이므로 $${a1}\\le t\\le ${a2}$이다.`,
            `공 B의 높이가 $${K}$ m 이하이려면 $${Bt}\\le ${K}$, 곧 $5t^2-${v2}t+${K - h0}\\ge 0$이다. 양변을 $5$로 나누면 $${expr([1, -v2 / 5, (K - h0) / 5], "t")}\\ge 0$, 곧 $${factL(b1, b2, "t")}\\ge 0$이므로 $t\\le ${b1}$ 또는 $t\\ge ${b2}$이다. 곧 B가 올라가는 동안과 내려오는 동안의 두 토막이다.`,
            `공 A가 공 B보다 높으려면 $${At}>${Bt}$이고, 양변의 $-5t^2$이 없어져 $${v1 - v2}t>${h0}$, 곧 $t>${num(tau)}$이다.`,
            `세 범위의 공통부분은 ${regionT(R, "t")}이다. 앞 토막은 A가 B보다 높아지는 때가 시작을 정하고, 뒤 토막은 A가 $${H}$ m 아래로 내려가는 때가 끝을 정한다.`,
            `따라서 구하는 시간은 $(${less(parts[0][1].v, parts[0][0].v)})+(${less(parts[1][1].v, parts[1][0].v)})=${len}$(초)이다.`,
          ],
        };
      },
      check([a, h0, b, H, K]) {
        const x = (s: string) => s.replace(/t/g, "x");
        const r = solve([
          `${x(a)}\\ge ${H}`,
          `${x(b)}\\le ${K}`,
          `${x(a)}>${x(b)}`,
          "x\\ge 0",
        ]);
        need(
          r.length > 0 && r.every((iv) => !!iv.lo && !!iv.hi),
          "시간이 유한하지 않습니다.",
        );
        need(
          same(coef(E(b), "t", 0), n(Number(h0))),
          "공 B 를 던진 높이가 식과 다릅니다.",
        );
        // 해설은 t 로 적으므로 사실도 t 의 식으로 둔다.
        const fifth = (s: string, v: string) =>
          times(minus(E(s), n(Number(v))), n(-1, 5));
        const len = r.reduce<Sum>(
          (s, iv) => plus(s, minus(iv.hi!.v, iv.lo!.v)),
          n(0),
        );
        return res(len, [fifth(a, H), fifth(b, K), ...endsOf(r)]);
      },
    }),
    spec({
      key: "picture-frame-width-range",
      format: "단답형",
      // 검토 반영(2026-12-24): 조건 셋을 차례로 옮겨 푸는 유형이라 심화중으로 옮겼다.
      difficulty: "심화중",
      title:
        "테두리의 넓이 · 액자의 넓이 · 가로의 길이의 조건을 함께 만족시키는 테두리의 폭",
      ability: "problem_solving",
      plan: "테두리의 폭을 x 로 놓아 테두리의 넓이와 액자 전체의 넓이를 x 의 식으로 나타내고, 두 넓이 조건을 이차부등식으로, 가로의 길이 조건을 일차부등식으로 풀어 x>0 과 함께 공통부분을 구한다.",
      why: "조건 셋을 스스로 세우고, 두 이차부등식에서 음수인 근을 버리는 판단과, 위 끝 두 개 가운데 어느 것이 범위를 정하는지 가리는 판단이 겹친다.",
      concepts: [1],
      pre: [QAPPLY, QSOLVE, SYSTEM],
      prompt: `가로 $@$ cm, 세로 $@$ cm인 직사각형 사진의 둘레에 폭이 $x$ cm로 일정한 테두리를 둘러 직사각형 액자를 만든다. 테두리의 넓이가 $@$ cm$^2$ 이상, 액자 전체의 넓이가 $@$ cm$^2$ 이하, 액자의 가로가 $@$ cm 이하가 되는 $x$의 값의 범위가 $\\alpha\\le x\\le \\beta$일 때, $\\alpha+\\beta$의 값을 구하시오.`,
      args: [
        [20, 10, 136, 600, 28],
        [30, 20, 336, 1200, 44],
        [24, 16, 84, 1008, 32],
        [12, 8, 96, 396, 24],
        [40, 30, 624, 3000, 56],
      ] as [a: number, b: number, S1: number, S2: number, W: number][],
      make(a: number, b: number, S1: number, S2: number, W: number) {
        const s = a + b;
        need(
          s % 2 === 0 &&
            S1 % 4 === 0 &&
            (S2 - a * b) % 4 === 0 &&
            (W - a) % 2 === 0,
          "나누어떨어지지 않습니다.",
        );
        const r1 = intRoots(s / 2, -S1 / 4);
        const r2 = intRoots(s / 2, (a * b - S2) / 4);
        need(
          !!r1 && !!r2 && r1![0] < 0 && r2![0] < 0,
          "넓이의 조건이 인수분해되지 않습니다.",
        );
        const wTop = (W - a) / 2;
        const lo = r1![1];
        const hi = Math.min(r2![1], wTop);
        need(lo > 0 && lo < hi && r2![1] !== wTop, "조건이 끝에서 겹칩니다.");
        const R0 = meetAll(
          single(">", 0),
          join(single("\\le", r1![0]), single("\\ge", r1![1])),
          qRegion([1, r2![0], r2![1], "\\le"]),
          single("\\le", wTop),
        );
        need(
          R0.length === 1 && R0[0].lo?.v === lo && R0[0].hi?.v === hi,
          "범위가 맞지 않습니다.",
        );
        return {
          branch:
            wTop < r2![1]
              ? "가로의 길이가 위 끝을 정함"
              : "액자의 넓이가 위 끝을 정함",
          slots: [String(a), String(b), String(S1), String(S2), String(W)],
          answer: `$${lo + hi}$`,
          steps: [
            `액자 전체의 가로의 길이는 $(${a}+2x)$ cm, 세로의 길이는 $(${b}+2x)$ cm이므로 액자 전체의 넓이는 $(${a}+2x)(${b}+2x)=4x^2+${2 * s}x+${a * b}$이고, 테두리의 넓이는 여기서 사진의 넓이 $${a * b}$을 뺀 $4x^2+${2 * s}x$이다. 또 폭은 양수이므로 $x>0$이다.`,
            `테두리의 넓이의 조건 $4x^2+${2 * s}x\\ge ${S1}$의 양변을 $4$로 나누어 정리하면 $${qT(1, s / 2, -S1 / 4)}\\ge 0$, 곧 $${factL(r1![0], r1![1], "x")}\\ge 0$이므로 $x\\le ${r1![0]}$ 또는 $x\\ge ${r1![1]}$이고, $x>0$이므로 $x\\ge ${r1![1]}$이다.`,
            `액자 전체의 넓이의 조건 $4x^2+${2 * s}x+${a * b}\\le ${S2}$의 양변을 $4$로 나누어 정리하면 $${qT(1, s / 2, (a * b - S2) / 4)}\\le 0$, 곧 $${factL(r2![0], r2![1], "x")}\\le 0$이므로 $${r2![0]}\\le x\\le ${r2![1]}$이다.`,
            `가로의 길이의 조건 $${a}+2x\\le ${W}$에서 $x\\le ${wTop}$이다.`,
            `네 범위의 공통부분은 ${regionT(R0)}이므로 $\\alpha=${lo}$, $\\beta=${hi}$이다.`,
            `따라서 $\\alpha+\\beta=${lo}+${hi}=${lo + hi}$이다.`,
          ],
        };
      },
      check([a, b, S1, S2, W]) {
        const ab = Number(a) * Number(b);
        const t1 = `(${a}+2x)(${b}+2x)-${ab}\\ge ${S1}`;
        const t2 = `(${a}+2x)(${b}+2x)\\le ${S2}`;
        const r = solve([t1, t2, `${a}+2x\\le ${W}`, "x>0"]);
        need(
          r.length === 1 && !!r[0].lo?.in && !!r[0].hi?.in,
          "범위가 닫힌 구간이 아닙니다.",
        );
        return res(plus(r[0].lo!.v, r[0].hi!.v), [
          posLead(primitive(leftOf(t1))),
          posLead(primitive(leftOf(t2))),
          n(Number(W) - Number(a), 2),
          ...endsOf(r),
        ]);
      },
    }),
    spec({
      key: "scaled-roots-no-solution-reason",
      format: "서술형",
      difficulty: "심화상",
      title: "두 근이 a 와 ma 인 부등식과의 연립부등식의 해가 없을 조건",
      ability: "reasoning",
      plan: "고정된 이차부등식을 풀고, (x-a)(x-ma) 꼴 부등식의 해를 a 의 부호로 나누어(a=0 포함) 구한 뒤, 경우마다 두 해가 겹치지 않을 조건을 끝값의 등호까지 따져 합친다.",
      why: "a 의 부호에 따라 두 근의 크기가 바뀌는 판단, a=0 일 때 해가 없거나 한 점이 되는 판단, 끝값에서 두 해가 한 점에서 닿는지 따지는 판단이 겹친다.",
      concepts: [1],
      pre: [QSOLVE, SYSTEM, FACTOR],
      prompt: `연립부등식 ${SYS}의 해가 없도록 하는 실수 $a$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
      args: [
        [[1, -3, 5, "\\le"], 2, "<"],
        [[1, -3, 4, "<"], 3, "\\le"],
        [[-1, -3, 2, "\\ge"], 2, "\\le"],
        [[1, -2, 6, "\\le"], 3, "<"],
        [[1, -5, 2, "<"], 2, "<"],
      ] as [F: Qd, m: number, rel2: Rel][],
      make(Fq: Qd, m: number, rel2: Rel) {
        const Fr = qRegion(Fq);
        need(
          Fr.length === 1 && !!Fr[0].lo && !!Fr[0].hi,
          "첫째 부등식의 해가 구간이 아닙니다.",
        );
        const [p, q] = [Fr[0].lo!.v, Fr[0].hi!.v];
        need(
          p < 0 && q > 0 && m >= 2,
          "첫째 부등식의 해가 0 을 품지 않습니다.",
        );
        need(
          rel2 === "<" || rel2 === "\\le",
          "둘째 부등식의 해가 두 근 사이가 아닙니다.",
        );
        const touch = !strict(rel2) && !!Fr[0].lo!.in && !!Fr[0].hi!.in;
        const none = (a: number) =>
          meet(Fr, pairRegion(a, m * a, rel2)).length === 0;
        const zero = none(0);
        const A: Region = [
          { hi: endAt(p, !touch) },
          ...(zero ? [{ lo: endAt(0, true), hi: endAt(0, true) }] : []),
          { lo: endAt(q, !touch) },
        ];
        for (let k = -60; k <= 60; k++)
          need(none(k / 2) === holdsIn(A, k / 2), "범위가 맞지 않습니다.");
        const answer = regionT(A, "a");
        const noZero = regionT([A[0], A.at(-1)!], "a");
        const rr = rs(rel2);
        return {
          branch: `${zero ? "a=0 이 범위에 듦" : "a=0 이 범위에 들지 않음"}, ${touch ? "끝값에서 두 해가 닿음" : "끝값에서 두 해가 닿지 않음"}`,
          slots: [qText(Fq), `(x-a)(x-${m}a)${rr}0`],
          answer,
          steps: [
            `첫째 부등식을 풀고, 둘째 부등식의 해를 $a$의 부호로 나누어 구한 뒤 두 해가 겹치지 않을 조건을 찾는다.`,
            [
              `${qSolveT(Fq)} 이차방정식 $(x-a)(x-${m}a)=0$의 두 근은 $a$, $${m}a$이고, 그 크기는 $a$의 부호에 따라 달라진다. $a>0$이면 $a<${m}a$이므로 둘째 부등식의 해는 $a${rr}x${rr}${m}a$, $a<0$이면 $${m}a<a$이므로 해는 $${m}a${rr}x${rr}a$이다.`,
              // 첫째 부등식만 틀린 답안의 점수도 정한다(검토 146~150).
              `첫째 부등식의 해와 두 근 $a$, $${m}a$는 구했으나 그 크기를 $a$의 부호에 따라 나누지 못했다. 첫째 부등식의 해는 틀렸으나 두 근의 크기를 $a$의 부호에 따라 바르게 나눈 답안도 이 점수를 받는다.`,
              `$a$에 양수 하나와 음수 하나를 넣어 두 근의 차례가 바뀌는 것을 확인하고 경우를 나누어도 된다.`,
              `$a$의 부호를 따지지 않고 해를 늘 $a${rr}x${rr}${m}a$로 놓았다.`,
            ],
            [
              `$a>0$이면 둘째 부등식의 해는 모두 $x>0$ 쪽에 있고 그 왼쪽 끝이 $a$이므로, 첫째 부등식의 해 ${regionT(Fr)}와 겹치지 않으려면 $a${touch ? ">" : "\\ge "}${q}$이어야 한다. ${touch ? `$a=${q}$이면 두 해가 $x=${q}$에서 만나므로 빠진다.` : `$a=${q}$이면 두 해가 겹치지 않으므로 들어간다.`} 같은 까닭으로 $a<0$이면 둘째 부등식의 해의 오른쪽 끝이 $a$이므로 $a${touch ? "<" : "\\le "}${p}$이어야 한다. ${touch ? `$a=${p}$이면 두 해가 $x=${p}$에서 만나므로 빠진다.` : `$a=${p}$이면 두 해가 겹치지 않으므로 들어간다.`}`,
              `한 경우의 조건은 구했으나 다른 경우의 조건이나 끝값의 등호를 바르게 정하지 못했다.`,
              `수직선 위에 첫째 부등식의 해를 그리고 둘째 부등식의 해를 $a$에 따라 움직여 보아, 끝값 $a=${q}$, $a=${p}$에서 두 해가 한 점에서 닿는지를 따져도 된다.`,
              touch
                ? `끝값 $a=${q}$, $a=${p}$에서도 해가 없다고 보아 등호를 넣었다.`
                : `끝값 $a=${q}$, $a=${p}$에서 두 해가 한 점에서 닿는다고 보아 등호를 뺐다.`,
            ],
            [
              zero
                ? `$a=0$이면 둘째 부등식은 $x^2<0$이 되어 해가 없으므로 연립부등식의 해도 없다. 따라서 $a=0$도 범위에 들어간다.`
                : `$a=0$이면 둘째 부등식은 $x^2\\le 0$이 되고, 그 해 $x=0$이 첫째 부등식을 만족시키므로 연립부등식의 해가 있다. 따라서 $a=0$은 범위에 들어가지 않는다.`,
              `$a=0$일 때 둘째 부등식이 $x^2${rr}0$이 되는 것은 보았으나 연립부등식의 해가 있는지를 따지지 못했다.`,
              zero
                ? `$a=0$을 넣으면 둘째 부등식이 $x^2<0$이 되어 성립하는 $x$가 없음을 보여도 된다.`
                : `$a=0$을 넣으면 둘째 부등식이 $x^2\\le 0$이 되어 $x=0$만 성립하고, 이 값이 첫째 부등식의 해에 들어감을 보여도 된다.`,
              zero
                ? `$a=0$일 때를 빠뜨려 ${noZero}로 답했다.`
                : `$a=0$이면 둘째 부등식의 해가 없다고 보아 $a=0$도 범위에 넣었다.`,
            ],
            `따라서 구하는 범위는 ${answer}이다.`,
          ],
        };
      },
      check([t1, t2]) {
        const [, m] = /\(x-(\d+)a\)/.exec(t2) ?? [];
        const [, right] = t2.split(/\\le |\\ge |<|>/);
        need(
          !!m &&
            right.trim() === "0" &&
            same(
              leftOf(t2),
              times(
                minus(E("x"), E("a")),
                minus(E("x"), times(n(Number(m)), E("a"))),
              ),
            ),
          "둘째 부등식의 꼴이 다릅니다.",
        );
        const A = letterRange(
          (v) => solve([t1, t2], { a: v }).length === 0,
          -12,
          12,
          2,
        );
        return res(
          writeRegion(A, "a"),
          [times(n(Number(m)), E("a")), ...endsOf(solve([t1]))],
          endsOf(solve([t1])),
          [put(leftOf(t2), "a", n(0))],
        );
      },
    }),
    spec({
      key: "letter-lead-integer-count-reason",
      format: "서술형",
      difficulty: "심화상",
      title:
        "이차항의 계수가 문자인 부등식과의 연립에서 정수인 해의 개수로 정하는 상수의 범위",
      ability: "reasoning",
      plan: "고정된 이차부등식을 풀고, ax^2-(a+1)x+1 을 (ax-1)(x-1) 로 인수분해해 두 근 1/a 과 1 의 크기를 a 와 1 의 크기로 나누어 비교한 뒤, 공통부분의 정수가 주어진 개수가 되는 1/a 의 범위를 끝값의 등호까지 따져 a 의 범위로 바꾼다.",
      why: "문자가 든 식을 인수분해하는 판단, 두 근 1/a 과 1 의 크기를 비교하는 판단, 첫째 부등식의 해의 끝 때문에 1/a 의 위 끝이 없어지는지 보는 판단, 역수를 취할 때 부등호의 방향이 바뀌는 판단이 겹친다.",
      concepts: [2, 1],
      pre: [QSOLVE, SYSTEM, FACTOR],
      prompt: `양수 $a$에 대하여 연립부등식 ${SYS}를 만족시키는 정수 $x$가 $@$개일 때, $a$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
      // 검토 반영(2026-12-24): 1/a 의 두 끝이 다 정해지는 꼴은 첫째 부등식을 빼도 범위가 같아, 다섯 문항
      // 모두 첫째 부등식의 해의 끝이 정수를 막아 1/a 의 위 끝이 없어지게 했다(첫째 부등식의 끝의 등호를 갈랐다).
      args: [
        [[1, -2, 5, "\\le"], "<", 4],
        [[1, -1, 4, "<"], "<", 2],
        [[1, -3, 6, "\\le"], "\\le", 6],
        [[-1, -2, 3, "\\ge"], "\\le", 3],
        [[1, -4, 5, "<"], "\\le", 4],
      ] as [F: Qd, rel2: Rel, n: number][],
      make(Fq: Qd, rel2: Rel, n: number) {
        const Fr = qRegion(Fq);
        const Z = ints(Fr);
        need(
          [0, 1, 2].every((v) => Z.includes(v)),
          "첫째 부등식의 해가 0, 1, 2 를 품지 않습니다.",
        );
        need(
          rel2 === "<" || rel2 === "\\le",
          "둘째 부등식의 해가 두 근 사이가 아닙니다.",
        );
        const closed = rel2 === "\\le";
        need(n > (closed ? 1 : 0), "a≥1 에서도 정수의 개수가 맞습니다.");
        const one = F(1);
        const cntT = (t: Frac) =>
          ints(
            meet(
              Fr,
              t.n / t.d <= 1
                ? signed(1, t, one, rel2)
                : signed(1, one, t, rel2),
            ),
          ).length;
        const ok = (k: number) => cntT(hf(k / 2)) === n;
        let first = -1;
        let last = -1;
        for (let k = 1; k <= 40; k++)
          if (ok(k)) {
            if (first < 0) first = k;
            last = k;
          }
        need(first > 2, "1/a 가 1 이하인 범위가 들어 있습니다.");
        for (let k = first; k <= last; k++)
          need(ok(k), "범위가 한 덩이가 아닙니다.");
        const tLo =
          first % 2 === 0
            ? endAt(first / 2, true)
            : endAt((first - 1) / 2, false);
        const open = last === 40;
        need(open, "첫째 부등식을 빼도 범위가 같습니다.");
        const tHi = open
          ? undefined
          : last % 2 === 0
            ? endAt(last / 2, true)
            : endAt((last + 1) / 2, false);
        const A: Region = [
          {
            lo: tHi ? endAt(F(1, tHi.v), tHi.in) : endAt(0, false),
            hi: endAt(F(1, tLo.v), tLo.in),
          },
        ];
        for (let k = 1; k <= 120; k++)
          need(
            (cntT(F(60, k)) === n) === holdsIn(A, k / 60),
            "a 의 범위가 맞지 않습니다.",
          );
        const answer = regionT(A, "a");
        const T: Region = [{ lo: tLo, hi: tHi }];
        const inv = "t";
        const kept = ints(meet(Fr, signed(1, one, hf(first / 2), rel2)));
        const at = (e: { v: number; t: string }) =>
          `$${inv}=${e.t}$이면 $${cntT(hf(e.v))}$개`;
        const r = rs(rel2);
        return {
          branch: `${open ? "첫째 부등식의 해가 위 끝을 정함" : "1/a 의 두 끝이 모두 정해짐"}, ${closed ? "둘째 부등식에 등호가 있음" : "둘째 부등식에 등호가 없음"}`,
          slots: [qText(Fq), `ax^2-(a+1)x+1${r}0`, String(n)],
          answer,
          steps: [
            `첫째 부등식을 풀고, 이차방정식 $(ax-1)(x-1)=0$의 두 근의 크기를 $a$와 $1$의 크기로 나누어 견준 뒤 정수가 $${n}$개가 되는 범위를 찾는다.`,
            [
              `${qSolveT(Fq)} 이 범위의 정수는 ${listT(Z)}이다. 둘째 부등식은 $(ax-1)(x-1)${r}0$이고 $a>0$이므로 이차방정식 $(ax-1)(x-1)=0$의 두 근은 $\\dfrac{1}{a}$, $1$이다. 이제 $t=\\dfrac{1}{a}$로 놓는다.`,
              // 첫째 부등식만 틀린 답안의 점수도 정한다(검토 141~145).
              `첫째 부등식의 해와 두 근 가운데 $1$은 구했으나 다른 근 $\\dfrac{1}{a}$을 구하지 못했다. 첫째 부등식의 해는 틀렸으나 두 근 $\\dfrac{1}{a}$, $1$은 바르게 구한 답안도 이 점수를 받는다.`,
              `근의 공식으로 이차방정식 $ax^2-(a+1)x+1=0$의 두 근 $\\dfrac{1}{a}$, $1$을 구해도 된다.`,
              `좌변을 $(x-a)(x-1)$로 잘못 인수분해했다.`,
            ],
            [
              `$a>1$이면 $t<1$이어서 해 $t${r}x${r}1$에 정수가 ${closed ? "$1$뿐이고" : "없고"}, $a=1$이면 해가 ${closed ? "$x=1$뿐이다" : "없다"}. 따라서 $0<a<1$, 곧 $t>1$이고 해는 $1${r}x${r}t$이다.`,
              `$a$와 $1$의 크기에 따라 경우를 나누었으나 정수가 $${n}$개가 될 수 있는 경우를 가리지 못했다.`,
              `두 근의 차례를 확인한 뒤 $a>1$, $a=1$이면 정수의 개수가 $${n}$개가 될 수 없음을 보이면 된다.`,
              `두 근의 크기를 따지지 않고 해를 $t${r}x${r}1$로만 놓았다.`,
            ],
            [
              `${regionT(Fr)}와의 공통부분의 정수가 ${listT(kept)}이어야 하므로 ${regionT(T, inv)}이다${open ? `(${regionT(Fr)}에 $${Z.at(-1)}$보다 큰 정수가 없고, ${at(tLo)})` : `(${at(tLo)}, ${at(tHi!)})`}. $a=\\dfrac{1}{t}$이므로 역수를 취하면 ${answer}이다.`,
              `$t$의 범위는 구했으나 $a$의 범위로 바르게 바꾸지 못했다.`,
              `$t$로 바꾸지 않고 $\\dfrac{1}{a}$의 범위를 바로 구해도 된다.`,
              open
                ? `첫째 부등식의 해의 끝을 생각하지 않고 $t$에도 위 끝이 있다고 보았다.`
                : `역수를 취할 때 부등호의 방향을 바꾸지 않았다.`,
            ],
            `따라서 구하는 범위는 ${answer}이다.`,
          ],
        };
      },
      check([t1, t2, ns]) {
        const nn = Number(ns);
        const [, right] = t2.split(/\\le |\\ge |<|>/);
        need(
          right.trim() === "0" &&
            same(
              leftOf(t2),
              times(minus(times(E("a"), E("x")), n(1)), minus(E("x"), n(1))),
            ),
          "둘째 부등식의 꼴이 다릅니다.",
        );
        // a 를 잘게 훑으면 계수가 커져 근호 범위를 넘는다. 발문의 꼴을 확인했으므로 t=1/a 로 바꾸어
        // (x-1)(x-t) 를 훑고(양변에 t>0 을 곱해도 부등호는 그대로), 끝값을 역수로 돌린다.
        const rel = /\\le |\\ge |<|>/.exec(t2)![0];
        const T = letterRange(
          (v) =>
            sign(v) > 0 &&
            integers(solve([t1, `(x-1)(x-a)${rel}0`], { a: v })).length === nn,
          0,
          30,
          2,
        );
        const inv = (e: { v: Sum; in: boolean }) => ({
          v: rat(val(n(1)).div(val(e.v))),
          in: e.in,
        });
        const A = T.map((iv) => ({
          lo: iv.hi ? inv(iv.hi) : { v: n(0), in: false },
          hi: iv.lo ? inv(iv.lo) : undefined,
        }));
        need(
          A.every((iv) => !!iv.hi),
          "a 의 범위가 위로 열려 있습니다.",
        );
        return res(
          writeRegion(A, "a"),
          [...endsOf(solve([t1])), leftOf(t2)],
          [n(1)],
          [...endsOf(T), ...endsOf(A)],
        );
      },
    }),
  ],
};

/** 근이 분수인 이차부등식 k(x-p)(x-r) (rel) 0. p, r 는 [분자, 분모] */
type Qf = readonly [
  k: number,
  p: readonly [number, number],
  r: readonly [number, number],
  rel: Rel,
];
const qfc = ([k, p, r]: Qf) => coeffs(k, F(...p), F(...r));
const qfText = (Q: Qf) => `${qT(...qfc(Q))}${rs(Q[3])}0`;
const qfRegion = ([k, p, r, rel]: Qf): Region =>
  signed(k, F(...p), F(...r), rel);
function qfSolveT(Q: Qf): string {
  const [k, p, r, rel] = Q;
  const s: Qf = k < 0 ? [-k, p, r, turn(rel)] : Q;
  const head =
    k < 0
      ? `$${qfText(Q)}$의 양변에 $-1$을 곱하면 $${qfText(s)}$이고, `
      : `$${qfText(Q)}$에서 `;
  return `${head}$${factT(s[0], F(...p), F(...r))}${rs(s[3])}0$이므로 ${regionT(qfRegion(Q))}이다.`;
}
/** (t-u)(t-v) 를 문자 letter 로 쓴다. 근이 0 이면 그 인수를 앞에 괄호 없이 */
const factL = (u: number, v: number, letter: string) =>
  [u, v]
    .sort((s, t) => (s === 0 ? -1 : t === 0 ? 1 : 0))
    .map((w) => (w === 0 ? letter : `(${expr([1, -w], letter)})`))
    .join("");

/** 계수 표를 «a+b» 같은 식에 넣은 계산과 값 */
type Target = "a+b" | "a-b" | "ab" | "2a+b";
function targetT(target: Target, a: number, b: number): [string, number] {
  switch (target) {
    case "a+b":
      return [`${a}${b < 0 ? "" : "+"}${b}`, a + b];
    case "a-b":
      return [`${a}-${paren(b)}`, a - b];
    case "ab":
      return [`${paren(a)}\\times ${paren(b)}`, a * b];
    case "2a+b":
      return [`2\\times ${paren(a)}${b < 0 ? "" : "+"}${b}`, 2 * a + b];
  }
}
/** x^2+bx+c 의 두 정수근(서로 다를 때) */
function intRoots(b: number, c: number): [number, number] | undefined {
  const D = b * b - 4 * c;
  if (D <= 0) return undefined;
  const s = Math.round(Math.sqrt(D));
  if (s * s !== D || Math.abs(b + s) % 2) return undefined;
  return [(-b - s) / 2, (-b + s) / 2];
}
/** 식 뒤에 붙이는 항(«k+6» → «+k+6», 0 이면 빈 글) */
const tail = (t: string) => (t === "0" ? "" : t.startsWith("-") ? t : `+${t}`);
/** 부등식의 부등호를 반대로(부정) */
const negate = (text: string) =>
  text.replace(
    /\\le |\\ge |<|>/,
    (m) => ({ "<": "\\ge ", ">": "\\le ", "\\le ": ">", "\\ge ": "<" })[m]!,
  );

/** 판별식으로 해를 정하는 이차부등식 P 와 인수분해되는 Q 의 연립 */
function alwaysCase(P: [number, number, number, Rel], Q: Qd) {
  const [a, b, c, rel] = P;
  const flip = a < 0;
  const [A, B, C] = flip ? [-a, -b, -c] : [a, b, c];
  const std = flip ? turn(rel) : rel;
  const D = B * B - 4 * A * C;
  need(D <= 0, "판별식이 양수입니다.");
  const pT = `${qT(a, b, c)}${rs(rel)}0`;
  const stdT = `${qT(A, B, C)}${rs(std)}0`;
  const v = F(-B, 2 * A);
  const Pr = signed(1, v, v, std);
  // D<0 이면 위쪽에만 있다: 양수인 범위면 모든 실수, 음수인 범위면 해가 없다.
  const Preg: Region = D < 0 ? (std === ">" || std === "\\ge" ? [{}] : []) : Pr;
  const Qr = qRegion(Q);
  const R = meet(Preg, Qr);
  const answer = regionT(R);
  const top = C - (B * B) / (4 * A);
  const sq = `${A === 1 ? "" : A}(${expr([1, -v.n / v.d])})^2`;
  const pAnswer = regionT(Preg);
  const pSays =
    D < 0 ? (Preg.length ? `모든 실수이다` : `없다`) : `${pAnswer}이다`;
  const word =
    D < 0
      ? Preg.length
        ? "모든 실수"
        : "없음"
      : Pr.length === 1
        ? "한 점"
        : "한 점을 뺀 모든 실수";
  const wrongP: Region =
    D < 0 ? (Preg.length ? [] : [{}]) : signed(1, v, v, toggle(std));
  const wrongAns = regionT(meet(wrongP, Qr));
  const D2 = B * B + 4 * A * C;
  const steps: (string | Marked)[] = [
    D < 0
      ? `첫째 부등식의 좌변은 정수의 범위에서 인수분해되지 않으므로 판별식으로 그래프와 $x$축의 위치를 정한다.`
      : `첫째 부등식의 좌변이 $0$이 되는 $x$가 몇 개인지 판별식으로 정한다.`,
    [
      `${flip ? `$${pT}$의 양변에 $-1$을 곱하면 $${stdT}$이다. ` : ""}이차방정식 $${qT(A, B, C)}=0$의 판별식은 $D=${paren(B)}^2-4\\times ${A}\\times ${paren(C)}=${D}$이다.`,
      `판별식의 식은 세웠으나 값을 구하지 못했다.`,
      D < 0
        ? `$${qT(A, B, C)}=${sq}+${top}$로 고쳐 써서 좌변이 늘 $${top}$ 이상임을 보여도 된다.`
        : `$${qT(A, B, C)}=${sq}$로 고쳐 써서 같은 결론을 얻어도 된다.`,
      `판별식을 $b^2+4ac$로 계산하여 $D=${D2}$로 보았다.`,
    ],
    [
      D < 0
        ? `$D<0$이므로 이차함수 $y=${qT(A, B, C)}$의 그래프는 $x$축보다 늘 위쪽에 있다. 따라서 $${stdT}$의 해는 ${pSays}.`
        : `$D=0$이므로 이차함수 $y=${qT(A, B, C)}$의 그래프는 $x$축과 $x=${num(v)}$인 점에서 접하고, 그 밖에서는 $x$축보다 위쪽에 있다. 따라서 $${stdT}$의 해는 ${pSays}.`,
      // 부호는 기준 1 의 값에서 바로 나오므로 같은 일에 두 번 주지 않는다(검토 26~30).
      `그래프와 $x$축의 위치는 바르게 말했으나 이 부등식의 해를 정하지 못했다.`,
      D < 0
        ? `$${qT(A, B, C)}=${sq}+${top}\\ge ${top}>0$에서 좌변이 늘 양수임을 보이고 바로 $${stdT}$의 해가 ${Preg.length ? "모든 실수임" : "없음"}을 써도 된다.`
        : `$${qT(A, B, C)}=${sq}$에서 좌변이 $x=${num(v)}$일 때만 $0$이고 그 밖에서는 양수임을 보이고 바로 $${stdT}$의 해를 써도 된다.`,
      D < 0
        ? `판별식이 음수이면 해가 ${Preg.length ? "없다" : "모든 실수라"}고 보아 ${wrongAns === "해는 없다" ? "연립부등식의 해가 없다고 답했다" : `${wrongAns}로 답했다`}.`
        : regionT(wrongP) === "해는 없다"
          ? `판별식이 $0$인 이차부등식에서 등호를 거꾸로 따져 이 부등식의 해가 없다고 보았다.`
          : `접하는 점 $x=${num(v)}$에서 등호를 거꾸로 따져 이 부등식의 해를 ${regionT(wrongP)}로 보았다.`,
    ],
    [
      `${qSolveT(Q)} ${Preg.length ? meetT(Preg, Qr, R) : "첫째 부등식의 해가 없으므로 공통부분도 없다."}`,
      `둘째 부등식의 해는 구했으나 첫째 부등식의 해와 공통부분을 잡지 못했다.`,
      !Preg.length
        ? `첫째 부등식의 해가 없으므로 둘째 부등식을 풀지 않고 연립부등식의 해가 없다고 해도 된다.`
        : answer === "해는 없다"
          ? `둘째 부등식의 해 가운데 첫째 부등식을 만족시키는 것이 없으므로 해가 없다고 해도 된다.`
          : `둘째 부등식의 해 가운데 첫째 부등식을 만족시키는 것만 남기면 ${answer}이다.`,
      `두 해를 합쳐 ${regionT(join(Preg, Qr))}로 답했다.`,
    ],
    answer === "해는 없다"
      ? `따라서 연립부등식의 해는 없다.`
      : `따라서 연립부등식의 해는 ${answer}이다.`,
  ];
  return {
    branch: `판별식으로 정한 해가 ${word}`,
    slots: [pT, qText(Q)],
    answer,
    steps,
  };
}
/** 부등식 «L (rel) R» 의 L-R(인쇄된 글에서) */
const leftOf = (text: string): Sum => {
  const [L, R] = text.split(/\\le |\\ge |<|>/);
  return minus(E(L), E(R));
};
/** 이차항의 계수를 양수로 맞춘 식 */
const posLead = (s: Sum): Sum => (intCoefs(s)[0] < 0 ? minus(n(0), s) : s);
/** A (r1) B (r2) C 를 B-A, C-B 의 이차식(이차항의 계수를 양수로)으로 */
const chainPolys = (text: string): Sum[] => {
  const [A, B, C] = text.split(/\\le |\\ge |<|>/).map((t) => E(t));
  return [posLead(minus(B, A)), posLead(minus(C, B))];
};
/** 다항식의 계수(높은 차수부터, 정수) */
const intCoefs = (s: Sum): [number, number, number] =>
  [2, 1, 0].map((e) => {
    const v = val(coef(s, "x", e));
    return Number(v.n) / Number(v.d);
  }) as [number, number, number];

/* ── 심화중 · 심화상 유형의 도구 ───────────────────────────────────────────── */

/** 반 간격의 수(정수 또는 정수 + 1/2)를 분수로 */
const hf = (v: number): Frac =>
  Number.isInteger(v) ? F(v) : F(Math.round(v * 2), 2);
/** (x-u)(x-w) (rel) 0 의 해. u, w 는 반 간격의 수 */
const pairRegion = (u: number, w: number, rel: Rel): Region =>
  signed(1, hf(Math.min(u, w)), hf(Math.max(u, w)), rel);
/**
 * 문자의 값을 lo~hi 에서 반 간격으로 훑어 test 가 참인 범위를 모은다. 범위의 끝은 정수여야 하고,
 * 훑은 곳의 끝에서도 참이면 범위가 끝없이 이어지는 것이므로 거절한다.
 */
function aScan(test: (v: number) => boolean, lo = -30, hi = 30): Region {
  const out: Region = [];
  for (let k = lo * 2; k <= hi * 2; k++) {
    if (!test(k / 2)) continue;
    const s = k;
    while (k + 1 <= hi * 2 && test((k + 1) / 2)) k++;
    need(s > lo * 2 && k < hi * 2, "범위가 훑은 곳 밖으로 이어집니다.");
    out.push({
      lo: s % 2 === 0 ? endAt(s / 2, true) : endAt((s - 1) / 2, false),
      hi: k % 2 === 0 ? endAt(k / 2, true) : endAt((k + 1) / 2, false),
    });
  }
  return out;
}
/** 범위의 끝의 등호를 바꾼 것 */
const flipEnds = (r: Region, lo = true, hi = true): Region =>
  r.map((iv) => ({
    lo: iv.lo && lo ? { ...iv.lo, in: !iv.lo.in } : iv.lo,
    hi: iv.hi && hi ? { ...iv.hi, in: !iv.hi.in } : iv.hi,
  }));
/** 값들을 «a=… 또는 a=…» 의 범위로 */
const pointsOf = (vs: readonly number[]): Region =>
  [...new Set(vs)]
    .sort((s, t) => s - t)
    .map((v) => ({ lo: endAt(v, true), hi: endAt(v, true) }));
/** (x-r)(x-a) 를 펼친 글 «x^2-(a+r)x+ra» */
function rootLetterT(r: number): string {
  if (r === 0) return "x^2-ax";
  const s = r > 0 ? "+" : "-";
  const m = Math.abs(r);
  return `x^2-(a${s}${m})x${s}${m === 1 ? "" : m}a`;
}
/** (x-r)(x-a) 의 앞 인수 «(x-r)» · r=0 이면 «x» */
const xrT = (r: number) => (r === 0 ? "x" : `(${expr([1, -r])})`);
/** 수 v 를 r 에서 몇만큼 옮긴 계산 «1+3=4» */
const fromT = (r: number, v: number) =>
  `${r}${v >= r ? "+" : "-"}${Math.abs(v - r)}=${v}`;
/**
 * 발문의 «(x-K)(x-a) (부등호) 0» 꼴 부등식에서 a 와 상관없는 근 K. 우변이 0 이고 좌변이 꼭
 * (x-K)(x-a) 를 펼친 식이어야 한다(계수나 상수를 바꾼 발문은 여기서 걸린다).
 */
function fixedRoot(text: string): Sum {
  const [, right] = text.split(/\\le |\\ge |<|>/);
  need(right.trim() === "0", "우변이 0 이 아닙니다.");
  const P = leftOf(text);
  const lin = coef(P, "a", 1);
  const [c1, c0] = [val(coef(lin, "x", 1)), val(coef(lin, "x", 0))];
  const K = rat(c0.neg().div(c1));
  need(
    same(P, times(minus(E("x"), K), minus(E("x"), E("a")))),
    "좌변이 (x-K)(x-a) 꼴이 아닙니다.",
  );
  return K;
}
/** 발문의 «(x-a)(x-a-w) (부등호) 0» 꼴 부등식의 w. 우변이 0 이고 좌변이 꼭 그 꼴이어야 한다. */
function windowWidth(text: string): number {
  const [, right] = text.split(/\\le |\\ge |<|>/);
  need(right.trim() === "0", "우변이 0 이 아닙니다.");
  const P = leftOf(text);
  const v = val(coef(coef(P, "x", 1), "a", 0));
  const w = -Number(v.n) / Number(v.d);
  need(
    same(P, times(minus(E("x"), E("a")), minus(E("x"), plus(E("a"), n(w))))),
    "좌변이 (x-a)(x-a-w) 꼴이 아닙니다.",
  );
  return w;
}
/** 발문의 «(x-a)^2-w^2 (부등호) 0» 꼴 부등식의 w. 우변이 0, w 는 자연수여야 한다. */
function squareWindow(text: string): number {
  const [, right] = text.split(/\\le |\\ge |<|>/);
  need(right.trim() === "0", "우변이 0 이 아닙니다.");
  const P = leftOf(text);
  const c = val(coef(coef(P, "x", 0), "a", 0));
  const w2 = -Number(c.n) / Number(c.d);
  const w = Math.round(Math.sqrt(Math.max(w2, 0)));
  need(w > 0 && w * w === w2, "반지름이 자연수가 아닙니다.");
  const xa = minus(E("x"), E("a"));
  need(
    same(P, minus(times(xa, xa), n(w2))),
    "좌변이 (x-a)^2-w^2 꼴이 아닙니다.",
  );
  return w;
}
/** 수들의 합을 계산식으로 «2+4+(-2)=4» */
const sumEqT = (vs: readonly number[]) =>
  `${vs.map((v, i) => (i && v >= 0 ? `+${v}` : `${v}`)).join("")}=${sumOf(vs)}`;
