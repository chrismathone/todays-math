/**
 * HC10225 절댓값 기호를 포함한 일차부등식.
 *
 * 절댓값 안의 식의 부호로 범위를 나누어 풀거나 |px+q|<k 꼴을 바로 풀고, 절댓값을 수직선 위의 거리로 읽으며,
 * 해가 주어질 때 상수를 정한다. 이차부등식의 결과와 가우스 기호는 쓰지 않는다.
 */
import {
  eq,
  minus,
  n,
  need,
  plus,
  res,
  times,
  val,
  type Sum,
} from "../../check";
import { spec, type HighLessonSpecs } from "../../spec";
import {
  absT,
  caseLines,
  pwT,
  countT,
  directT,
  linT,
  openT,
  pieceAt,
  piecesOf,
  breaks,
  solvePw,
  union,
  type CaseLine,
  type Pw,
} from "./abs";
import {
  integers,
  sameRegion as same,
  size,
  solve,
  writeRegion,
  type Region as Found,
} from "./check";
import {
  F,
  apart,
  fadd,
  fdiv,
  fmul,
  fsub,
  type Frac,
  fv,
  linked,
  num,
  sumT,
  cx,
  end,
  flip,
  ints,
  ivT,
  join,
  lin,
  linear,
  meet,
  ordered,
  regionT,
  rs,
  single,
  strict,
  texts,
  toggle,
  total,
  type Region,
  type Rel,
} from "./kit";

const ABS = "m1-02-02-c1";
const BY_NEGATIVE = "m2-02-02-c7";
const POINT = "m1-04-01-c1";
const ABS_EQ = "h1-02-07-c1";
const ABS_SPLIT = "h1-02-07-c2";
const SOLVE = "h1-02-23-c2";
const SYSTEM = "h1-02-23-c4";
const CHAIN = "h1-02-23-c5";

/* ── 검산 쪽 도구 (발문의 글만 읽는다) ─────────────────────────────────────── */

/** 해의 끝점들 */
const endsOf = (r: Found) =>
  r.flatMap((iv) => [iv.lo?.v, iv.hi?.v].filter((v) => !!v)) as Sum[];
const sumOf = (z: readonly number[]) => z.reduce((a, b) => a + b, 0);
/** 아래 끝 e 에서 시작하는 해에 드는 가장 작은 정수 */
function leastIn(e: { v: Sum; in: boolean }): number {
  const v = size(e.v);
  const c = Math.ceil(v - 1e-9);
  return Math.abs(c - v) < 1e-9 && !e.in ? c + 1 : c;
}

/* ── 저작 쪽 도구 ─────────────────────────────────────────────────────────── */

const one = (p: number, q: number): Pw => ({ terms: [[1, p, q]] });
const absIneq = (p: number, q: number, rel: Rel, k: number) =>
  `|${lin(p, q)}|${rs(rel)}${k}`;
/** 정수들의 합의 수식 `-2-1+1+2+3=3`. 0 은 빼고, 더할 것이 하나뿐이면 그 수만 */
function addT(z: readonly number[]): string {
  const w = z.filter((v) => v);
  if (w.length < 2) return `${w[0] ?? 0}`;
  return `${w.map((v, i) => (i && v >= 0 ? `+${v}` : `${v}`)).join("")}=${total(w)}`;
}
const inside = (rel: Rel) => rel === "<" || rel === "\\le";
/**
 * |px+q| (rel) k 와 같은 두 일차부등식 «px+q (r1) c1», «px+q (r2) c2» 를 이항해 푼 해.
 * outer 이면 둘 중 하나(또는), 아니면 둘 다.
 */
function pair(
  p: number,
  q: number,
  r1: Rel,
  c1: number,
  r2: Rel,
  c2: number,
  outer: boolean,
  solveP = (r: Rel, c: number) => linear(p, r, c - q),
): Region {
  const [a, b] = [solveP(r1, c1), solveP(r2, c2)];
  return outer ? join(a, b) : meet(a, b);
}
/** |px+q| (rel) k 를 바로 푸는 문장들 */
function directLines(p: number, q: number, rel: Rel, k: number): string[] {
  const e = lin(p, q);
  const head = `$${k}>0$이므로 $|${e}|${rs(rel)}${k}$는 $${directT(p, q, rel, k)}$와 같다.`;
  const lo = flip(rel);
  if (inside(rel)) {
    const lines = [head];
    if (q)
      lines.push(
        `각 변에 $${-q}$를 더하면 $${-k - q}${rs(rel)}${cx(p)}${rs(rel)}${k - q}$이다.`,
      );
    if (p !== 1) {
      const r = pair(p, q, lo, -k, rel, k, false);
      lines.push(
        `각 변을 ${p < 0 ? `음수 $${p}$로 나누면 부등호의 방향이 바뀌어` : `$${p}$로 나누면`} $${ivT(r[0])}$이다.`,
      );
    }
    return lines;
  }
  const part = (r: Rel, c: number) => {
    const s = linear(p, r, c - q);
    // p=1 이면 옮긴 식이 곧 해라 한 번만 쓴다.
    const moved = q && p !== 1 ? `$${cx(p)}${rs(r)}${c - q}$이고 ` : "";
    return p === 1 && !q
      ? `$${ivT(s[0])}$`
      : `$${e}${rs(r)}${c}$에서 ${moved}${p < 0 ? "부등호의 방향이 바뀌어 " : ""}$${ivT(s[0])}$`;
  };
  return [head, `${part(lo, -k)}, ${part(rel, k)}이다.`];
}
/** |px+q| (rel) k 를 풀 때의 흔한 잘못과 그 결과 */
function directSlips(
  p: number,
  q: number,
  rel: Rel,
  k: number,
): [Region, string][] {
  const e = lin(p, q);
  const out0 = !inside(rel);
  const lo = flip(rel);
  const out: [Region, string][] = [
    [
      linear(p, rel, k - q),
      out0
        ? `절댓값 기호를 그냥 떼어 $${e}${rs(rel)}${k}$만 풀고 $${e}${rs(lo)}-${k}$인 경우를 빠뜨렸다.`
        : `절댓값 기호를 그냥 떼어 $${e}${rs(rel)}${k}$만 풀고 $-${k}${rs(rel)}${e}$를 빠뜨렸다.`,
    ],
    [
      pair(p, q, rel, -k, lo, k, !out0),
      out0
        ? `절댓값이 $${k}$보다 큰 것을 작은 것으로 보아 부등호의 방향을 거꾸로 하여 $-${k}${rs(lo)}${e}${rs(lo)}${k}$로 세웠다.`
        : `절댓값이 $${k}$보다 작은 것을 큰 것으로 보아 부등호의 방향을 거꾸로 하여 $${e}${rs(rel)}-${k}$ 또는 $${e}${rs(lo)}${k}$로 세웠다.`,
    ],
    [
      pair(p, q, toggle(lo), -k, toggle(rel), k, out0),
      `부등호에 등호가 ${strict(rel) ? "없는데 넣어" : "있는데 빼고"} 풀었다.`,
    ],
  ];
  if (q)
    out.push([
      pair(p, q, lo, -k, rel, k, out0, (r, c) => linear(p, r, c + q)),
      out0
        ? `상수항을 부호를 바꾸지 않고 옮겨 $${cx(p)}${rs(lo)}${sumT(-k, q)}$ 또는 $${cx(p)}${rs(rel)}${sumT(k, q)}$로 구했다.`
        : `각 변에 $${-q}$를 더해야 할 것을 $${q}$를 더해 $${sumT(-k, q)}${rs(rel)}${cx(p)}${rs(rel)}${sumT(k, q)}$로 구했다.`,
    ]);
  if (p > 1)
    out.push([
      pair(p, q, lo, -k, rel, k, out0, (r, c) => linear(1, r, c - q)),
      out0
        ? `$${-k - q}$, $${k - q}$를 $${p}$로 나누지 않고 $x${rs(lo)}${-k - q}$ 또는 $x${rs(rel)}${k - q}$로 썼다.`
        : `양 끝을 $${p}$로 나누지 않고 $${-k - q}${rs(rel)}x${rs(rel)}${k - q}$로 썼다.`,
    ]);
  if (p < 0)
    out.push([
      pair(p, q, lo, -k, rel, k, out0, (r, c) => single(r, F(c - q, p))),
      `음수 $${p}$로 나누면서 부등호의 방향을 바꾸지 않았다.`,
    ]);
  if (p > 1 && q) out.push(halfSlip(p, q, rel, k));
  return out;
}
/** 각 변을 p 로 먼저 나누면서 상수항 q 는 나누지 않은 잘못 */
function halfSlip(p: number, q: number, rel: Rel, k: number): [Region, string] {
  const out0 = !inside(rel);
  const lo = flip(rel);
  const r = pair(p, q, lo, -k, rel, k, out0, (r2, c) =>
    linear(1, r2, fsub(F(c, p), F(q))),
  );
  const x = lin(1, q);
  return [
    r,
    out0
      ? `양변을 $${p}$로 나누면서 상수항은 나누지 않아 $${x}${rs(lo)}${num(F(-k, p))}$ 또는 $${x}${rs(rel)}${num(F(k, p))}$로 구했다.`
      : `각 변을 $${p}$로 나누면서 상수항은 나누지 않아 $${num(F(-k, p))}${rs(rel)}${x}${rs(rel)}${num(F(k, p))}$로 구했다.`,
  ];
}
/**
 * |px+q| (rel) k 를 거리로 읽는 다른 풀이. p 가 1 이 아니면 양변을 p 로 나눈 뒤의 거리의 한계를 적는다.
 * (|px+q| 는 x 와 -q/p 사이의 거리의 p 배다.)
 */
function distanceAlt(p: number, q: number, rel: Rel, k: number): string {
  need(p > 0, "x 의 계수가 양수여야 합니다.");
  const c = num(F(-q, p));
  const lim = num(F(k, p));
  const kind = strict(rel)
    ? inside(rel)
      ? "보다 작은"
      : "보다 큰"
    : inside(rel)
      ? " 이하인"
      : " 이상인";
  const inner = q ? `x${q > 0 ? "+" : "-"}${num(F(Math.abs(q), p))}` : "x";
  const head =
    p === 1
      ? `$${absIneq(p, q, rel, k)}$를`
      : `양변을 $${p}$${p === 3 || p === 6 ? "으로" : "로"} 나눈 $\\left|${inner}\\right|${rs(rel)}${lim}$를`;
  return `${head} 수직선 위에서 $x$와 $${c}$ 사이의 거리가 $${lim}$${kind} 것으로 보아 풀어도 된다.`;
}
/** 구간마다 정수를 세는 글 */

/** 부등호의 부정 (`<` ↔ `\ge`, `\le` ↔ `>`) */
const negate = (r: Rel): Rel =>
  r === "<" ? "\\ge" : r === "\\le" ? ">" : r === ">" ? "\\le" : "<";
/** 차례를 우리말로: 1 → «첫째», 7 → «일곱째» (수식 밖에 숫자를 쓰지 않는다) */
function nth(i: number): string {
  const words = [
    "첫",
    "둘",
    "셋",
    "넷",
    "다섯",
    "여섯",
    "일곱",
    "여덟",
    "아홉",
    "열",
    "열한",
    "열두",
  ];
  need(i >= 1 && i <= words.length, "차례가 너무 큽니다.");
  return `${words[i - 1]}째`;
}
/** 범위 안 정수의 개수를 세는 글. 조각이 둘 이상이면 조각마다 세어 더한다. 끝에 «개»를 붙여 쓴다. */
function countSay(r: Region): string {
  const parts = r.map((iv) => ints([iv])).filter((z) => z.length);
  if (!parts.length) return "$0$";
  const each = parts.map((z) => countT(z[0], z[z.length - 1]));
  if (parts.length === 1) return each[0];
  return `${each.join("개, ")}개로 모두 $${addT(parts.map((z) => z.length))}$`;
}

/* ── 문항 ───────────────────────────────────────────────────────────────── */

export const i25: HighLessonSpecs = {
  lesson: "HC10225",
  specs: [
    /* ── 기본 ── */
    spec({
      key: "abs-direct-solve",
      format: "객관식",
      difficulty: "기본",
      title: "|ax+b|와 양수를 비교하는 부등식의 해",
      ability: "calculation",
      plan: "양수 k에 대하여 |A|<k는 -k<A<k로, |A|>k는 A<-k 또는 A>k로 바꾸고 일차부등식을 푼다.",
      why: "절댓값의 뜻으로 부등식 하나나 둘을 세워 풀면 된다.",
      concepts: [2],
      pre: [ABS, CHAIN, BY_NEGATIVE],
      prompt: `절댓값 기호를 포함한 부등식 $@$의 해는?`,
      args: [
        [2, -3, "<", 5],
        [3, 1, "\\ge", 7],
        [1, 4, "\\le", 6],
        [-2, 5, ">", 3],
        [4, 3, "\\le", 9],
      ] as [p: number, q: number, rel: Rel, k: number][],
      make(p: number, q: number, rel: Rel, k: number) {
        const r = solvePw(one(p, q), rel, k);
        const answer = regionT(r);
        return {
          branch: inside(rel) ? "절댓값이 작다" : "절댓값이 크다",
          slots: [absIneq(p, q, rel, k)],
          answer,
          steps: [...directLines(p, q, rel, k), `따라서 해는 ${answer}이다.`],
          wrong: texts(
            answer,
            directSlips(p, q, rel, k).map(([v, why]) => [regionT(v), why]),
          ),
        };
      },
      check([text]) {
        const r = solve([text]);
        return res(writeRegion(r), endsOf(r));
      },
    }),
    spec({
      key: "abs-direct-integer-sum",
      format: "객관식",
      difficulty: "기본",
      title: "|ax+b|<k를 만족시키는 정수의 합",
      ability: "understanding",
      plan: "|A|<k를 -k<A<k로 바꾸어 x의 범위를 구하고, 끝점이 해에 속하는지 따져 정수를 모두 더한다.",
      why: "이어 쓴 부등식 하나를 풀고 정수를 더하면 된다.",
      concepts: [2],
      pre: [ABS, CHAIN, SOLVE],
      prompt: `부등식 $@$를 만족시키는 모든 정수 $x$의 값의 합은?`,
      args: [
        [2, -1, "<", 11, 1],
        [3, -5, "<", 10, 3],
        [4, 7, "\\le", 9, 0],
        [5, 1, "\\le", 5, 2],
        [3, -2, "\\le", 10, 4],
      ] as [p: number, q: number, rel: Rel, k: number, under: number][],
      make(p: number, q: number, rel: Rel, k: number, under: number) {
        const r = solvePw(one(p, q), rel, k);
        const z = ints(r);
        const N = total(z);
        const lo = flip(rel);
        const counted = (R: Region, why: string): [number, string] => {
          const w = ints(R);
          return [
            total(w),
            `${why} 정수 $${w.join(", ")}$의 합을 $${addT(w)}$로 구했다.`,
          ];
        };
        const list: [number, string][] = [
          counted(
            pair(p, q, toggle(lo), -k, toggle(rel), k, false),
            `부등호에 등호가 ${strict(rel) ? "없는데 넣어" : "있는데 빼고"} $${ivT(pair(p, q, toggle(lo), -k, toggle(rel), k, false)[0])}$로 보아`,
          ),
          counted(
            pair(p, q, lo, -k, rel, k, false, (r2, c) => linear(p, r2, c + q)),
            `각 변에 $${-q}$를 더해야 할 것을 $${q}$를 더해 $${ivT(pair(p, q, lo, -k, rel, k, false, (r2, c) => linear(p, r2, c + q))[0])}$로 구하고`,
          ),
          counted(
            pair(p, q, lo, -k, rel, k, false, (r2, c) => linear(1, r2, c - q)),
            `양 끝을 $${p}$로 나누지 않고 $${-k - q}${rs(rel)}x${rs(rel)}${k - q}$로 보아`,
          ),
          ...(p > 1 && q
            ? [halfSlip(p, q, rel, k)].map(([R, why]) =>
                counted(R, `${linked(why)}`),
              )
            : []),
          ...(q
            ? [
                counted(
                  pair(p, q, lo, -k, rel, k, false, (r2, c) =>
                    linear(p, r2, c),
                  ),
                  `상수항 $${q}$를 옮기는 것을 빠뜨리고 $-${k}${rs(rel)}${cx(p)}${rs(rel)}${k}$로 보아`,
                ),
              ]
            : []),
          ...r.flatMap(({ lo: L }) => {
            // 분수인 아래 끝에서 가장 작은 정수를 내림으로 잡는 잘못
            if (!L || Number.isInteger(L.v)) return [];
            const f = Math.floor(L.v);
            const w = [f, ...z];
            return [
              [
                total(w),
                `$x${L.in ? "\\ge " : ">"}${L.t}$에서 가장 작은 정수를 $${f}$로 잡아 정수 $${w.join(", ")}$의 합을 $${addT(w)}$로 구했다.`,
              ] as [number, string],
            ];
          }),
          ...r.flatMap(({ hi: H }) => {
            // 분수인 위 끝에서 가장 큰 정수를 올림으로 잡는 잘못
            if (!H || Number.isInteger(H.v)) return [];
            const c = Math.ceil(H.v);
            const w = [...z, c];
            return [
              [
                total(w),
                `$x${H.in ? "\\le " : "<"}${H.t}$에서 가장 큰 정수를 $${c}$로 잡아 정수 $${w.join(", ")}$의 합을 $${addT(w)}$로 구했다.`,
              ] as [number, string],
            ];
          }),
        ];
        return {
          branch: strict(rel) ? "끝점 제외" : "끝점 포함",
          slots: [absIneq(p, q, rel, k)],
          answer: `$${N}$`,
          steps: [
            ...directLines(p, q, rel, k),
            `이 범위의 정수는 $${z.join(", ")}$이고, 그 합은 $${addT(z)}$이다.`,
          ],
          wrong: ordered(N, list, under),
        };
      },
      check([text]) {
        const r = solve([text]);
        return res(sumOf(integers(r)), endsOf(r));
      },
    }),
    spec({
      key: "distance-integer-count",
      format: "단답형",
      difficulty: "기본",
      title: "수직선 위의 거리로 나타낸 조건을 만족시키는 정수의 개수",
      ability: "understanding",
      plan: "두 점 사이의 거리를 절댓값으로 나타내 |x-a|<b 꼴의 부등식을 세우고, 풀어서 정수를 센다.",
      why: "거리를 절댓값으로 옮기면 이어 쓴 부등식 하나로 풀린다.",
      concepts: [3, 2],
      pre: [ABS, POINT, CHAIN],
      prompt: [
        `수직선 위에서 실수 $x$에 대응하는 점과 $@$에 대응하는 점 사이의 거리가 $@$보다 작을 때, 정수 $x$의 개수를 구하시오.`,
        `수직선 위에서 실수 $x$에 대응하는 점과 $@$에 대응하는 점 사이의 거리가 $@$보다 크지 않을 때, 정수 $x$의 개수를 구하시오.`,
      ],
      args: [
        [3, 4, 0],
        [-2, 5, 1],
        [-4, 3, 0],
        [1, 6, 1],
        [6, 5, 0],
      ] as [a: number, b: number, form: number][],
      make(a: number, b: number, form: number) {
        const rel: Rel = form ? "\\le" : "<";
        const r = solvePw(one(1, -a), rel, b);
        const z = ints(r);
        return {
          branch: form ? "끝점 포함" : "끝점 제외",
          form,
          slots: [a, b],
          answer: `$${z.length}$`,
          steps: [
            `두 점 사이의 거리는 $|${lin(1, -a)}|$이므로 조건은 $|${lin(1, -a)}|${rs(rel)}${b}$이다.`,
            `$-${b}${rs(rel)}${lin(1, -a)}${rs(rel)}${b}$에서 각 변에 $${a}$를 더하면 $${a - b}${rs(rel)}x${rs(rel)}${a + b}$이다.`,
            `${form ? "양 끝점이 해에 속하므로" : "양 끝점은 해에 속하지 않으므로"} 정수 $x$는 ${countSay(r)}개이다.`,
          ],
        };
      },
      check([a, b], form) {
        const r = solve([`|x-(${a})|${form ? "\\le " : "<"}${b}`]);
        return res(integers(r).length, endsOf(r));
      },
    }),
    spec({
      key: "abs-against-linear-least-integer",
      format: "단답형",
      difficulty: "기본",
      title: "절댓값과 일차식을 비교하는 부등식의 가장 작은 정수인 해",
      ability: "calculation",
      plan: "절댓값 안의 식이 0이 되는 x의 값을 기준으로 두 범위로 나누어 절댓값을 벗기고, 범위마다 푼 해를 합친다.",
      why: "범위를 둘로 나누어 일차부등식을 두 번 풀면 된다.",
      concepts: [1],
      pre: [ABS_SPLIT, SOLVE, BY_NEGATIVE],
      prompt: `부등식 $@$를 만족시키는 $x$의 값 중 가장 작은 정수를 구하시오.`,
      args: [
        [1, -2, "<", 2, 1],
        [2, 3, "\\le", 1, 6],
        [1, 4, "<", 3, 10],
        [3, -1, "<", 1, 5],
        [2, -5, "\\le", 1, 1],
      ] as [p: number, q: number, rel: Rel, m: number, c: number][],
      make(p: number, q: number, rel: Rel, m: number, c: number) {
        const lines = caseLines(one(p, q), rel, { terms: [], m, c });
        const r = union(lines);
        need(r.length === 1 && !!r[0].lo, "아래가 막힌 해가 아닙니다.");
        const least = ints([
          { lo: r[0].lo, hi: { v: r[0].lo!.v + 3, t: "", in: true } },
        ])[0];
        return {
          branch: r[0].hi ? "양쪽이 막힌 해" : "한쪽이 열린 해",
          slots: [`|${lin(p, q)}|${rs(rel)}${lin(m, c)}`],
          answer: `$${least}$`,
          steps: [
            ...lines.map((l) => l.text),
            `두 범위의 해를 합치면 ${regionT(r)}이므로 가장 작은 정수는 $${least}$이다.`,
          ],
        };
      },
      check([text]) {
        const r = solve([text]);
        need(r.length === 1 && !!r[0].lo, "아래가 막힌 해가 아닙니다.");
        return res(leastIn(r[0].lo!), endsOf(r));
      },
    }),
    spec({
      key: "two-abs-sum-cases",
      format: "서술형",
      difficulty: "기본",
      title: "두 절댓값의 합에 대한 부등식을 범위를 나누어 풀기",
      ability: "reasoning",
      plan: "두 절댓값 안의 식이 0이 되는 x의 값으로 수직선을 세 범위로 나누고, 범위마다 절댓값을 벗겨 푼 해와 그 범위의 공통부분을 모두 합친다.",
      why: "세 범위에서 일차부등식을 풀고 가운데 범위의 상수 부등식을 따지면 된다.",
      concepts: [1],
      pre: [ABS_SPLIT, SOLVE, SYSTEM],
      prompt: `두 절댓값의 합에 대한 부등식 $@$의 해를 구하고, 그 과정을 서술하시오.`,
      args: [
        [1, 3, "<", 6],
        [-2, 4, "\\le", 10],
        [0, 5, ">", 7],
        [-3, 1, "\\ge", 6],
        [-1, 2, "<", 5],
      ] as [a: number, b: number, rel: Rel, c: number][],
      make(a: number, b: number, rel: Rel, c: number) {
        const f: Pw = {
          terms: [
            [1, 1, -a],
            [1, 1, -b],
          ],
        };
        const lines = caseLines(f, rel, c);
        const r = union(lines);
        const answer = regionT(r);
        const [eA, eB] = [lin(1, -a), lin(1, -b)];
        /** 한 절댓값의 부호를 거꾸로 벗긴 그 범위의 해 */
        const flipped = (i: number, which: 0 | 1): Region => {
          const s = lines[i].piece.probe;
          const sg = (q: number) => (s.n / s.d - q < 0 ? -1 : 1);
          const [s1, s2] = [sg(a), sg(b)];
          const [w1, w2] = which ? [s1, -s2] : [-s1, s2];
          const A = w1 + w2;
          const B = -w1 * a - w2 * b;
          return meet(linear(A, rel, c - B), lines[i].piece.region);
        };
        const rows = lines.map((l, i) => {
          const label = l.piece.label;
          if (i === 1) {
            const ok = l.part.length > 0;
            return [
              l.text,
              `$${label}$일 때 절댓값을 벗긴 식은 세웠으나 $x$가 없어진 부등식을 판단하지 못했다.`,
              `$${label}$에서는 $x$에 대응하는 점이 두 점 $${a}$, $${b}$ 사이에 있으므로 거리의 합이 언제나 $${b - a}$임을 써서 판단해도 된다.`,
              ok
                ? `$${label}$일 때 정리한 식에 $x$가 없어지자 이 범위에는 해가 없다고 보았다.`
                : `$${label}$일 때 정리한 식에 $x$가 없어지자 이 범위의 $x$가 모두 해라고 보았다.`,
            ] as const;
          }
          const bad = [flipped(i, i ? 0 : 1), flipped(i, i ? 1 : 0)].find(
            (w) => regionT(w) !== regionT(l.part),
          )!;
          const term = i ? eA : eB;
          return [
            l.text,
            `$${label}$일 때 절댓값을 벗긴 식은 세웠으나 정리하여 해를 구하지 못했다.`,
            `$${label}$에서는 두 점 $${a}$, $${b}$까지의 거리의 합을 $x$의 일차식으로 나타내어 같은 부등식을 세워도 된다.`,
            bad.length
              ? `$${label}$일 때 $|${term}|$의 부호를 거꾸로 벗겨 이 범위의 해를 ${regionT(bad)}로 구했다.`
              : `$${label}$일 때 $|${term}|$의 부호를 거꾸로 벗겨 이 범위에는 해가 없다고 보았다.`,
          ] as const;
        });
        return {
          branch: inside(rel) ? "합이 작다" : "합이 크다",
          slots: [`|${eA}|+|${eB}|${rs(rel)}${c}`],
          answer,
          steps: [
            `절댓값 안의 식 $${eA}$, $${eB}$는 각각 $x=${a}$, $x=${b}$에서 $0$이 되므로 $${lines.map((l) => l.piece.label).join("$, $")}$의 세 범위로 나눈다.`,
            ...rows,
            [
              `세 범위에서 구한 해를 합치면 ${answer}이다.`,
              `세 범위의 해를 모았으나 끝점의 등호를 틀렸다.`,
              r.length > 1
                ? `범위마다 구한 해를 수직선 위에 나타내어 두 부분을 ‘또는’으로 이어 읽어도 된다.`
                : `범위마다 구한 해를 수직선 위에 나타내어 이어지는 부분을 하나로 읽어도 된다.`,
              `세 범위에서 구한 해의 공통부분을 답으로 썼다.`,
            ],
          ],
        };
      },
      check([text]) {
        const r = solve([text]);
        // 절댓값 안이 0 이 되는 두 점으로 나눈 세 범위마다의 해
        const [p, q] = [...text.matchAll(/\|x([+-]\d+)?\|/g)].map((m) =>
          m[1] ? -Number(m[1]) : 0,
        );
        const c = Number(/(-?\d+)$/.exec(text)![1]);
        // 범위 안에 해가 없으면 그 범위에서 좌변이 c 와 같아지는 값(가운데는 일정한 좌변)을 본다.
        const none = [n(p + q - c, 2), n(q - p), n(p + q + c, 2)];
        const parts = [[`x<${p}`], [`${p}\\le x<${q}`], [`x\\ge ${q}`]].map(
          (extra, i) => {
            const e = endsOf(solve([text, ...extra]));
            return e.length ? e : [none[i]];
          },
        );
        return res(writeRegion(r), ...parts, endsOf(r));
      },
    }),
    spec({
      key: "abs-between-two-bounds",
      format: "서술형",
      difficulty: "기본",
      title: "절댓값이 두 수 사이에 있도록 하는 정수의 합",
      ability: "problem_solving",
      plan: "이어 쓴 부등식을 절댓값이 아래 수 이상인 조건과 위 수보다 작은 조건으로 나누어 각각 풀고, 두 해의 공통부분에서 정수를 모은다.",
      why: "|A|≥m 과 |A|<M 을 각각 풀어 공통부분을 구하면 된다.",
      concepts: [2],
      pre: [ABS, SYSTEM, CHAIN],
      prompt: `부등식 $@$를 만족시키는 모든 정수 $x$의 값의 합을 구하고, 그 과정을 서술하시오.`,
      args: [
        [1, -1, 2, "\\le", 5, "<"],
        [1, 2, 1, "<", 6, "\\le"],
        [2, -1, 3, "\\le", 9, "\\le"],
        [1, -3, 2, "<", 6, "<"],
        [3, 2, 1, "\\le", 8, "<"],
      ] as [p: number, q: number, m: number, r1: Rel, M: number, r2: Rel][],
      make(p: number, q: number, m: number, r1: Rel, M: number, r2: Rel) {
        const e = lin(p, q);
        const low = flip(r1);
        const R1 = solvePw(one(p, q), low, m);
        const R2 = solvePw(one(p, q), r2, M);
        const R = meet(R1, R2);
        const z = ints(R);
        const s = total(z);
        const swapped = pair(p, q, low, -m, flip(low), m, false);
        const onlyUp = linear(p, r2, M - q);
        // 아래 수와 같아지는 끝점을 거꾸로 따진 합
        const Rt = meet(solvePw(one(p, q), toggle(low), m), R2);
        const zt = ints(Rt);
        apart(`${s}`, `${total(zt)}`, "셋째 줄의 오류");
        const center = F(-q, p);
        const dist = (k: number) => num(F(k, Math.abs(p)));
        const near =
          p === 1
            ? lin(1, q)
            : `\\left|x${fv(center) < 0 ? "+" : "-"}${num(F(Math.abs(q), p))}\\right|`;
        return {
          branch: strict(r1) ? "아래 수 제외" : "아래 수 포함",
          slots: [`${m}${rs(r1)}|${e}|${rs(r2)}${M}`],
          answer: `$${s}$`,
          steps: [
            `주어진 부등식은 두 부등식 $|${e}|${rs(low)}${m}$, $|${e}|${rs(r2)}${M}$을 함께 만족시키는 것이다.`,
            [
              directLines(p, q, low, m).join(" "),
              `$|${e}|${rs(low)}${m}$를 두 일차부등식으로 나누어 적었으나 $x$의 범위를 구하지 못했다.`,
              `${p === 1 ? "" : `$${near}${rs(low)}${dist(m)}$로 고쳐 `}$x$가 $${num(center)}$에서 $${dist(m)}$${strict(low) ? "보다 멀리" : " 이상"} 떨어진 점이므로 ${regionT(R1)}로 읽어도 된다.`,
              `$|${e}|${rs(low)}${m}$를 $-${m}${rs(flip(low))}${e}${rs(flip(low))}${m}$로 풀어 ${regionT(swapped)}를 얻었다.`,
            ],
            [
              directLines(p, q, r2, M).join(" "),
              `$|${e}|${rs(r2)}${M}$를 이어 쓴 부등식으로 적었으나 각 변을 정리하지 못했다.`,
              `$x$가 $${num(center)}$에서 $${dist(M)}$${strict(r2) ? "보다 가까운" : " 이내인"} 점으로 보아도 된다.`,
              `$|${e}|${rs(r2)}${M}$에서 절댓값 기호를 그냥 떼어 ${regionT(onlyUp)}만 얻었다.`,
            ],
            [
              `두 해의 공통부분은 ${regionT(R)}이고, 이를 만족시키는 정수는 $${z.join(", ")}$이다.`,
              `공통부분은 바르게 정했으나 그 안의 정수를 다 찾지 못했다.`,
              `두 해를 수직선 위에 나타내어 겹치는 부분을 읽어도 된다.`,
              `$|${e}|=${m}$이 되는 끝점을 거꾸로 따져 정수 $${zt.join(", ")}$을 모아 합을 $${addT(zt)}$로 구했다.`,
            ],
            `따라서 모든 정수 $x$의 값의 합은 $${addT(z)}$이다.`,
          ],
        };
      },
      check([text]) {
        const m = /^(-?\d+)(\\le |<)(.+?)(\\le |<)(-?\d+)$/.exec(text);
        need(!!m, "이어 쓴 부등식을 읽을 수 없습니다.");
        const [, lo, r1, mid, r2, hi] = m!;
        const R1 = solve([`${lo}${r1}${mid}`]);
        const R2 = solve([`${mid}${r2}${hi}`]);
        const r = solve([text]);
        return res(sumOf(integers(r)), endsOf(R1), endsOf(R2), endsOf(r));
      },
    }),
    /* ── 응용 ── */
    spec({
      key: "abs-difference-solution",
      format: "객관식",
      difficulty: "응용",
      title: "두 절댓값의 차에 대한 부등식의 해",
      ability: "reasoning",
      plan: "두 절댓값 안의 식이 0이 되는 점으로 세 범위를 나누고, 양 끝 범위에서는 차가 일정한 수가 됨을 보고 그 수가 부등식을 만족시키는지 따진다.",
      why: "세 범위 가운데 둘에서 x가 없어지므로, 그 상수 부등식의 참과 거짓을 바르게 판단해야 한다.",
      concepts: [1],
      pre: [ABS_SPLIT, SOLVE, BY_NEGATIVE],
      prompt: `부등식 $@$의 해는?`,
      args: [
        [-1, 3, "\\ge", 2],
        [2, -4, "<", 2],
        [1, 6, ">", 3],
        [-5, 1, "\\le", -2],
        [3, -1, ">", 1],
      ] as [a: number, b: number, rel: Rel, c: number][],
      make(a: number, b: number, rel: Rel, c: number) {
        const f: Pw = {
          terms: [
            [1, 1, -a],
            [-1, 1, -b],
          ],
        };
        const lines = caseLines(f, rel, c);
        const r = union(lines);
        const answer = regionT(r);
        const [eA, eB] = [lin(1, -a), lin(1, -b)];
        const ends = [lines[0], lines[2]];
        /** 일정한 수가 나오는 범위 하나의 판단을 거꾸로 한 해 */
        const misjudged = (l: CaseLine) =>
          lines.reduce<Region>(
            (acc, m) =>
              join(
                acc,
                m === l ? (m.part.length ? [] : m.piece.region) : m.part,
              ),
            [],
          );
        const mid = lines[1];
        // 가운데 범위에서 뒤의 절댓값 |x-b| 의 부호를 거꾸로 벗긴 해: sA(x-a) + sB(x-b)
        const s = fv(mid.piece.probe);
        const [sA, sB] = [s < a ? -1 : 1, s < b ? -1 : 1];
        const midSlip = lines.reduce<Region>(
          (acc, m) =>
            join(
              acc,
              m === mid
                ? meet(
                    linear(sA + sB, rel, c + sA * a + sB * b),
                    mid.piece.region,
                  )
                : m.part,
            ),
          [],
        );
        const cut = `$${eA}=0$, $${eB}=0$에서 나눈 범위 가운데`;
        const slips: [string, string][] = [
          ...ends.map((l): [string, string] => {
            const B = pieceAt(f, l.piece.probe)[1];
            return [
              regionT(misjudged(l)),
              `${cut} $${l.piece.label}$에서 좌변이 $${openT(f, l.piece.probe)}=${B}$로 일정한데, ${l.part.length ? `이 범위가 해가 아니라고 보아 빠뜨렸다` : `이 범위가 모두 해라고 보아 넣었다`}.`,
            ];
          }),
          [
            regionT(midSlip),
            `${cut} $${mid.piece.label}$에서 $|${eB}|$의 부호를 거꾸로 벗겨 $${linT(sA + sB, -sA * a - sB * b)}${rs(rel)}${c}$로 정리했다.`,
          ],
          [
            regionT(solvePw(f, toggle(rel), c)),
            `부등호에 등호가 ${strict(rel) ? "없는데 넣어" : "있는데 빼고"} 풀었다.`,
          ],
          [
            regionT(mid.part),
            `${cut} 가운데 $${mid.piece.label}$에서 구한 해만 답으로 쓰고 양 끝 범위를 빠뜨렸다.`,
          ],
        ];
        return {
          branch: r[0].lo ? "오른쪽으로 열린 해" : "왼쪽으로 열린 해",
          slots: [`|${eA}|-|${eB}|${rs(rel)}${c}`],
          answer,
          steps: [
            ...lines.map((l) => l.text),
            `세 범위의 해를 합치면 ${answer}이다.`,
          ],
          wrong: texts(answer, slips),
        };
      },
      check([text]) {
        const r = solve([text]);
        return res(writeRegion(r), endsOf(r));
      },
    }),
    spec({
      key: "abs-constants-from-solution",
      format: "객관식",
      difficulty: "응용",
      title: "해가 주어진 |px-a|≤b의 두 상수",
      ability: "calculation",
      plan: "|px-a|≤b를 풀어 해의 양 끝을 a, b의 식으로 나타내고, 주어진 해의 양 끝과 같게 놓아 연립방정식을 푼다.",
      why: "양 끝을 짝지어 일차방정식 두 개를 세우고 더하고 빼면 된다.",
      concepts: [4, 2],
      pre: [ABS, CHAIN, SOLVE],
      prompt: [
        `부등식 $|@x-a|\\le b$의 해가 $@$일 때, 두 상수 $a$, $b$에 대하여 $ab$의 값은?`,
        `부등식 $|@x-a|<b$의 해가 $@$일 때, 두 상수 $a$, $b$에 대하여 $ab$의 값은?`,
      ],
      args: [
        [2, 0, 3, 5, 4],
        [3, 1, -2, 4, 0],
        [4, 0, 7, 5, 3],
        [3, 0, 3, 6, 2],
        [5, 1, -2, 3, 1],
      ] as [p: number, form: number, a: number, b: number, under: number][],
      make(p: number, form: number, a: number, b: number, under: number) {
        const rel: Rel = form ? "<" : "\\le";
        const [m, M] = [F(a - b, p), F(a + b, p)];
        const given = regionT(solvePw(one(p, -a), rel, b));
        const v = a * b;
        const prod = (x: Frac, y: Frac, why: string): [Frac, string] => {
          const xy = fmul(x, y);
          return [
            xy,
            `${why} $a=${num(x)}$, $b=${num(y)}$로 구해 $ab=${num(x)}\\times ${y.n < 0 ? `\\left(${num(y)}\\right)` : num(y)}=${num(xy)}$을 답으로 골랐다.`,
          ];
        };
        const half = (s: Frac) => fdiv(s, F(2));
        const list: [Frac, string][] = [
          prod(
            half(fadd(m, M)),
            half(fsub(M, m)),
            `양 끝을 $${p}$로 나누어야 함을 빠뜨리고 $a-b=${num(m)}$, $a+b=${num(M)}$으로 놓아`,
          ),
          prod(
            F(a),
            F(-b),
            `해의 양 끝을 거꾸로 짝지어 $\\dfrac{a-b}{${p}}=${num(M)}$, $\\dfrac{a+b}{${p}}=${num(m)}$으로 놓아`,
          ),
          // 2a 를 2 로 나누지 않고 a=2a 로 둔 뒤, 두 식 가운데 한 식에 넣어 b 를 구한다.
          // a+b 식에 넣은 값이 정답과 같으면 a-b 식에 넣는다.
          ((): [Frac, string] => {
            const viaSum = a + b - 2 * a;
            const useSum = 2 * a * viaSum !== v;
            const bb = useSum ? viaSum : 2 * a - (a - b);
            return prod(
              F(2 * a),
              F(bb),
              `$a-b=${a - b}$, $a+b=${a + b}$을 더한 $2a=${2 * a}$에서 $2$로 나누지 않아 $a=${2 * a}$로 두고, 이것을 $a${useSum ? "+" : "-"}b=${useSum ? a + b : a - b}$에 넣어`,
            );
          })(),
          prod(
            half(fadd(m, fmul(F(p), M))),
            half(fsub(fmul(F(p), M), m)),
            `한쪽 끝에만 $${p}$를 곱해 $a-b=${num(m)}$, $a+b=${a + b}$으로 놓아`,
          ),
          prod(
            F(-a),
            F(b),
            `$|${p}x-a|$의 해의 가운데를 $-\\dfrac{a}{${p}}$로 보아 $-\\dfrac{a}{${p}}=${num(half(fadd(m, M)))}$으로 놓아`,
          ),
          prod(
            F(a),
            half(fsub(M, m)),
            `가운데 $\\dfrac{a}{${p}}=${num(half(fadd(m, M)))}$에서 $a$는 바르게 구했으나 해의 길이의 절반 $${num(half(fsub(M, m)))}$을 $\\dfrac{b}{${p}}$가 아니라 $b$로 보아`,
          ),
        ];
        return {
          branch: form ? "끝점 제외" : "끝점 포함",
          form,
          slots: [p, given.replace(/\$/g, "")],
          answer: `$${v}$`,
          steps: [
            form
              ? `$b\\le 0$이면 해가 없으므로 $b>0$이고, 주어진 부등식은 $-b${rs(rel)}${p}x-a${rs(rel)}b$와 같다.`
              : `$b<0$이면 해가 없고 $b=0$이면 해가 $x=\\dfrac{a}{${p}}$ 하나뿐이므로 $b>0$이고, 주어진 부등식은 $-b${rs(rel)}${p}x-a${rs(rel)}b$와 같다.`,
            `각 변에 $a$를 더하고 $${p}$로 나누면 $\\dfrac{a-b}{${p}}${rs(rel)}x${rs(rel)}\\dfrac{a+b}{${p}}$이다.`,
            `이것이 ${given}와 같으므로 $\\dfrac{a-b}{${p}}=${num(m)}$, $\\dfrac{a+b}{${p}}=${num(M)}$, 즉 $a-b=${a - b}$, $a+b=${a + b}$이다.`,
            `두 식을 더하면 $2a=${2 * a}$에서 $a=${a}$이고, $b=${a + b}-${a < 0 ? `\\left(${a}\\right)` : a}=${b}$이다.`,
            `따라서 $ab=${a}\\times ${b}=${v}$이다.`,
          ],
          wrong: ordered(v, list, under),
        };
      },
      check([p, given], form) {
        const want = solve([given]);
        const [lo, hi] = endsOf(want);
        // -b ≤ px - a ≤ b 를 거치지 않고, 해의 가운데와 반너비로 정한다: a = p·(가운데), b = p·(반너비)
        const P = n(Number(p));
        const a = times(P, times(plus(lo, hi), n(1, 2)));
        const b = times(P, times(minus(hi, lo), n(1, 2)));
        need(
          same(solve([`|${p}x-a|${form ? "<" : "\\le "}b`], { a, b }), want),
          "해가 맞지 않습니다.",
        );
        return res(times(a, b), [eq("a", a), eq("b", b)]);
      },
    }),
    spec({
      key: "distance-ratio-integers",
      format: "단답형",
      difficulty: "응용",
      title: "두 점까지의 거리의 비로 정하는 정수의 개수",
      ability: "problem_solving",
      plan: "거리를 절댓값으로 나타내 |x-a|≥k|x-b|를 세우고, 두 절댓값 안의 식이 0이 되는 점으로 범위를 나누어 푼다.",
      why: "두 절댓값의 부호로 세 범위를 나누어 일차부등식을 세 번 풀면 된다.",
      concepts: [3, 1],
      pre: [ABS, POINT, ABS_SPLIT],
      prompt: [
        `수직선 위의 두 점 $\\mathrm{A}(@)$, $\\mathrm{B}(@)$와 점 $\\mathrm{P}(x)$에 대하여 두 점 $\\mathrm{P}$, $\\mathrm{A}$ 사이의 거리가 두 점 $\\mathrm{P}$, $\\mathrm{B}$ 사이의 거리의 $@$배 이상일 때, 정수 $x$의 개수를 구하시오.`,
        `수직선 위의 두 점 $\\mathrm{A}(@)$, $\\mathrm{B}(@)$와 점 $\\mathrm{P}(x)$에 대하여 두 점 $\\mathrm{P}$, $\\mathrm{A}$ 사이의 거리가 두 점 $\\mathrm{P}$, $\\mathrm{B}$ 사이의 거리의 $@$배보다 클 때, 정수 $x$의 개수를 구하시오.`,
      ],
      args: [
        // 배수와 등호의 짝이 모두 다르다 — 같은 짝이면 평행이동 · 배율로 같은 문항이 된다.
        [0, 6, 2, 0],
        [-3, 5, 2, 1],
        [1, 7, 3, 0],
        [-4, 6, 4, 0],
        [-2, 10, 3, 1],
      ] as [a: number, b: number, k: number, form: number][],
      make(a: number, b: number, k: number, form: number) {
        const rel: Rel = form ? ">" : "\\ge";
        const f = one(1, -a);
        const g: Pw = { terms: [[k, 1, -b]] };
        const pieces = piecesOf(breaks({ terms: [...f.terms, ...g.terms] }));
        const lines = caseLines(f, rel, g, pieces);
        const r = union(lines);
        const z = ints(r);
        return {
          branch: form ? "끝점 제외" : "끝점 포함",
          form,
          slots: [a, b, k],
          answer: `$${z.length}$`,
          steps: [
            `$\\overline{\\mathrm{PA}}=|${lin(1, -a)}|$, $\\overline{\\mathrm{PB}}=|${lin(1, -b)}|$이므로 조건은 $|${lin(1, -a)}|${rs(rel)}${k}|${lin(1, -b)}|$이다.`,
            ...lines.map((l) => l.text),
            `세 범위의 해를 합치면 ${regionT(r)}이고, 정수 $x$는 ${countSay(r)}개이다.`,
          ],
        };
      },
      check([a, b, k], form) {
        const r = solve([`|x-(${a})|${form ? ">" : "\\ge "}${k}|x-(${b})|`]);
        return res(integers(r).length, endsOf(r));
      },
    }),
    spec({
      key: "abs-system-integer-count",
      format: "단답형",
      difficulty: "응용",
      title: "절댓값 부등식 두 개로 이루어진 연립부등식의 정수인 해",
      ability: "calculation",
      plan: "두 절댓값 부등식을 각각 풀어 하나는 이어 쓴 범위, 하나는 두 갈래의 범위로 나타내고, 공통부분에서 정수를 센다.",
      why: "두 부등식을 따로 풀어 수직선에서 겹치는 부분을 찾으면 된다.",
      concepts: [2],
      pre: [ABS, SYSTEM, CHAIN],
      prompt: `연립부등식 $\\begin{cases}@\\\\ @\\end{cases}$를 만족시키는 정수 $x$의 개수를 구하시오.`,
      args: [
        [1, -2, "<", 5, 1, 1, "\\ge", 3],
        [1, 1, "\\le", 4, 2, -3, ">", 5],
        [2, -3, "<", 13, 1, -6, ">", 2],
        [1, -4, "\\le", 6, 3, -2, "\\ge", 7],
        [3, 1, "\\le", 14, 1, 2, ">", 4],
      ] as [
        p1: number,
        q1: number,
        r1: Rel,
        k1: number,
        p2: number,
        q2: number,
        r2: Rel,
        k2: number,
      ][],
      make(
        p1: number,
        q1: number,
        r1: Rel,
        k1: number,
        p2: number,
        q2: number,
        r2: Rel,
        k2: number,
      ) {
        const R1 = solvePw(one(p1, q1), r1, k1);
        const R2 = solvePw(one(p2, q2), r2, k2);
        const R = meet(R1, R2);
        const z = ints(R);
        need(z.length > 0, "정수인 해가 없습니다.");
        // «또는»으로 나온 갈래 가운데 다른 해와 겹치지 않아 버리는 것은 까닭을 적는다.
        const dropped = [
          [R1, R2],
          [R2, R1],
        ].flatMap(([A, B]) =>
          A.length > 1
            ? A.filter((iv) => !meet([iv], B).length).map(
                (iv) => `$${ivT(iv)}$은 ${regionT(B)}과 공통부분이 없다.`,
              )
            : [],
        );
        return {
          branch: R.length > 1 ? "두 조각" : "한 조각",
          slots: [absIneq(p1, q1, r1, k1), absIneq(p2, q2, r2, k2)],
          answer: `$${z.length}$`,
          steps: [
            ...directLines(p1, q1, r1, k1),
            ...directLines(p2, q2, r2, k2),
            `${dropped.length ? `${dropped.join(" ")} 따라서 ` : ""}두 해의 공통부분은 ${regionT(R)}이고, 정수 $x$는 ${countSay(R)}개이다.`,
          ],
        };
      },
      check([t1, t2]) {
        const r = solve([t1, t2]);
        return res(
          integers(r).length,
          endsOf(solve([t1])),
          endsOf(solve([t2])),
          endsOf(r),
        );
      },
    }),
    spec({
      key: "abs-overlap-letter-range",
      format: "서술형",
      difficulty: "응용",
      title: "두 절댓값 부등식을 함께 만족시키는 x가 있을 조건",
      ability: "reasoning",
      plan: "두 부등식을 각각 풀어 하나는 수로, 하나는 a로 나타낸 범위로 쓰고, 두 범위가 겹칠 조건을 양 끝의 대소로 세운다.",
      why: "겹칠 조건과 포함될 조건을 구별하고, 끝점이 같을 때 공통부분이 생기는지를 따져야 한다.",
      concepts: [4, 2],
      pre: [ABS, SYSTEM, CHAIN],
      prompt: `두 부등식 $@$, $|x-a|@$를 동시에 만족시키는 실수 $x$가 존재하도록 하는 실수 $a$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
      args: [
        [1, -1, "<", 3, "\\le", 2],
        [2, 1, "\\le", 7, "\\le", 1],
        [1, 3, "\\le", 2, "<", 1],
        [3, -6, "<", 9, "<", 2],
        [2, -5, "\\le", 9, "\\le", 3],
      ] as [p: number, q: number, r1: Rel, k: number, r2: Rel, d: number][],
      make(p: number, q: number, r1: Rel, k: number, r2: Rel, d: number) {
        const R1 = solvePw(one(p, q), r1, k);
        const [L, H] = [R1[0].lo!, R1[0].hi!];
        const [lo, hi] = [L.v, H.v];
        need(
          Number.isInteger(lo) && Number.isInteger(hi),
          "끝점이 정수가 아닙니다.",
        );
        // 겹칠 조건: 두 끝이 모두 포함될 때만 등호를 허락한다.
        const touch: Rel = L.in && !strict(r2) ? "\\le" : "<";
        const touchH: Rel = H.in && !strict(r2) ? "\\le" : "<";
        const ans: Region = meet(
          single(flip(touch), F(lo - d)),
          single(touchH, F(hi + d)),
        );
        const answer = regionT(ans, "a");
        // 포함될 조건으로 잘못 세운 범위
        const inL: Rel = !L.in && !strict(r2) ? ">" : "\\ge";
        const inH: Rel = !H.in && !strict(r2) ? "<" : "\\le";
        const contain = meet(single(inL, F(lo + d)), single(inH, F(hi - d)));
        need(contain.length > 0, "포함 조건의 범위가 비었습니다.");
        const R2 = `a-${d}${rs(r2)}x${rs(r2)}a+${d}`;
        const t1 = absIneq(p, q, r1, k);
        /** 둘째 범위의 끝 e 가 첫째 범위의 끝 v 와 같을 때 x=v 가 공통부분에 드는지 */
        const edge = (e: string, v: number, inFirst: boolean) =>
          `$${e}=${v}$이면 $x=${v}$${
            inFirst && !strict(r2)
              ? "가 두 부등식을 모두 만족시키므로 등호를 넣는다."
              : `가 ${inFirst ? "둘째" : "첫째"} 범위에 속하지 않으므로 등호를 넣지 않는다.`
          }`;
        return {
          branch: strict(touch) && strict(touchH) ? "끝점 제외" : "끝점 포함",
          slots: [t1, `${rs(r2)}${d}`],
          answer,
          steps: [
            `두 부등식의 해를 수직선 위에 나타내었을 때 겹치는 부분이 있어야 한다.`,
            [
              `첫째 부등식에서 ${directLines(p, q, r1, k).join(" ")}`,
              `$${t1}$를 이어 쓴 부등식으로 고쳤으나 $x$의 범위를 구하지 못했다.`,
              distanceAlt(p, q, r1, k),
              `$${t1}$에서 절댓값 기호를 그냥 떼어 ${regionT(linear(p, r1, k - q))}만 얻었다.`,
            ],
            [
              `$${d}>0$이므로 $|x-a|${rs(r2)}${d}$는 $-${d}${rs(r2)}x-a${rs(r2)}${d}$와 같고, 각 변에 $a$를 더하면 $${R2}$이다.`,
              `둘째 부등식을 이어 쓴 부등식으로 고쳤으나 $x$의 범위를 $a$로 나타내지 못했다.`,
              `$|x-a|${rs(r2)}${d}$는 $x$와 $a$ 사이의 거리가 $${d}$${strict(r2) ? "보다 작은" : " 이하인"} 것이므로 $${R2}$이다.`,
              `각 변에 $a$를 더해야 할 것을 빼서 $|x-a|${rs(r2)}${d}$의 해를 $-a-${d}${rs(r2)}x${rs(r2)}-a+${d}$로 구했다.`,
            ],
            [
              `두 범위가 겹치려면 $a-${d}${rs(touchH)}${hi}$이고 $a+${d}${rs(flip(touch))}${lo}$이어야 한다. ${edge("a-" + d, hi, H.in)} ${edge("a+" + d, lo, L.in)} 따라서 $a${rs(touchH)}${hi + d}$, $a${rs(flip(touch))}${lo - d}$이다.`,
              `겹칠 조건은 세웠으나 끝점이 같을 때를 잘못 판단해 등호를 틀렸다.`,
              `두 범위가 겹치지 않을 조건 ${regionT(
                [
                  // 답의 나머지: 답이 끝점을 빼면 나머지는 그 끝점을 품는다.
                  { hi: end(F(lo - d), strict(touch)) },
                  { lo: end(F(hi + d), strict(touchH)) },
                ],
                "a",
              )}를 구해 그 나머지인 ${answer}를 답으로 해도 된다.`,
              `둘째 범위가 첫째 범위에 포함되어야 한다고 보아 $a-${d}${rs(inL)}${lo}$, $a+${d}${rs(inH)}${hi}$에서 ${regionT(contain, "a")}를 얻었다.`,
            ],
            `따라서 구하는 $a$의 값의 범위는 ${answer}이다.`,
          ],
        };
      },
      check([t1, tail]) {
        const R1 = solve([t1]);
        const [lo, hi] = endsOf(R1);
        const d = n(Number(/(\d+)$/.exec(tail)![1]));
        // 두 경계 후보에서 실제로 공통부분이 생기는지 따져 등호를 정한다.
        const meets = (a: Sum) => solve([t1, `|x-a|${tail}`], { a }).length > 0;
        const [aLo, aHi] = [minus(lo, d), plus(hi, d)];
        need(
          !meets(minus(aLo, n(1, 10))) && meets(plus(aLo, n(1, 10))),
          "왼쪽 경계가 맞지 않습니다.",
        );
        const r: Found = [
          { lo: { v: aLo, in: meets(aLo) }, hi: { v: aHi, in: meets(aHi) } },
        ];
        return res(writeRegion(r, "a"), endsOf(R1), [d], [aHi, aLo]);
      },
    }),
    spec({
      key: "temperature-tolerance",
      format: "서술형",
      difficulty: "응용",
      title: "화씨온도의 허용 범위로 정하는 섭씨온도의 범위",
      ability: "problem_solving",
      plan: "화씨온도와 기준 온도의 차를 절댓값으로 나타내고, 섭씨온도와의 관계식을 넣어 절댓값 부등식을 푼다.",
      why: "차가 일정 범위 안이라는 말을 절댓값 부등식으로 옮기고 분수 계수를 정리하면 된다.",
      concepts: [2],
      pre: [ABS, CHAIN, SOLVE],
      prompt: [
        `섭씨온도 $C\\,{}^{\\circ}\\mathrm{C}$와 화씨온도 $F\\,{}^{\\circ}\\mathrm{F}$ 사이에는 $F=\\dfrac{9}{5}C+32$인 관계가 있다. 어느 보관실의 화씨온도와 $@\\,{}^{\\circ}\\mathrm{F}$의 차가 $@\\,{}^{\\circ}\\mathrm{F}$ 이하일 때, 섭씨온도 $C$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
        `섭씨온도 $C\\,{}^{\\circ}\\mathrm{C}$와 화씨온도 $F\\,{}^{\\circ}\\mathrm{F}$ 사이에는 $F=\\dfrac{9}{5}C+32$인 관계가 있다. 어느 보관실의 화씨온도와 $@\\,{}^{\\circ}\\mathrm{F}$의 차가 $@\\,{}^{\\circ}\\mathrm{F}$보다 작을 때, 섭씨온도 $C$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
      ],
      args: [
        [68, 9, 0],
        [50, 18, 1],
        [104, 18, 0],
        [41, 27, 1],
        [95, 36, 0],
      ] as [F0: number, t: number, form: number][],
      make(F0: number, t: number, form: number) {
        const rel: Rel = form ? "<" : "\\le";
        const c = F0 - 32;
        const [lo, hi] = [F((c - t) * 5, 9), F((c + t) * 5, 9)];
        const R = meet(single(flip(rel), lo), single(rel, hi));
        const answer = regionT(R, "C");
        const nine = `\\dfrac{9}{5}C`;
        const g = `${nine}${c < 0 ? `+${-c}` : `-${c}`}`;
        const onlyUp = regionT(single(rel, hi), "C");
        const plusSlip = meet(
          single(flip(rel), F((-c - t) * 5, 9)),
          single(rel, F((-c + t) * 5, 9)),
        );
        const timesSlip = meet(
          single(flip(rel), F((c - t) * 9, 5)),
          single(rel, F((c + t) * 9, 5)),
        );
        return {
          branch: form ? "끝점 제외" : "끝점 포함",
          form,
          slots: [F0, t],
          answer,
          steps: [
            `화씨온도 $F$와 $${F0}$의 차는 $|F-${F0}|$로 나타낼 수 있다.`,
            [
              `조건은 $|F-${F0}|${rs(rel)}${t}$이고, $F=\\dfrac{9}{5}C+32$를 넣으면 $\\left|${nine}+32-${F0}\\right|${rs(rel)}${t}$이다. $32-${F0}=${-c}$이므로 $\\left|${g}\\right|${rs(rel)}${t}$이다.`,
              `차가 $${t}$${form ? "보다 작다" : " 이하라"}는 조건을 절댓값으로 나타냈으나 $C$에 대한 식으로 바꾸지 못했다.`,
              `먼저 $${F0 - t}${rs(rel)}F${rs(rel)}${F0 + t}$를 구한 뒤 $F=\\dfrac{9}{5}C+32$를 넣어도 된다.`,
              `차를 절댓값 없이 $F-${F0}${rs(rel)}${t}$로만 세워 ${onlyUp}를 얻었다.`,
            ],
            [
              `$${t}>0$이므로 $-${t}${rs(rel)}${g}${rs(rel)}${t}$이고, 각 변에 $${c}$를 더하면 $${c - t}${rs(rel)}${nine}${rs(rel)}${c + t}$이다.`,
              `이어 쓴 부등식으로 고쳤으나 각 변을 정리하지 못했다.`,
              `$${g}$를 $\\dfrac{9}{5}\\left(C-${num(F(c * 5, 9))}\\right)$로 묶어 $\\left|C-${num(F(c * 5, 9))}\\right|${rs(rel)}${num(F(t * 5, 9))}$로 풀어도 된다.`,
              `각 변에 $${c}$를 더해야 할 것을 빼서 $${-c - t}${rs(rel)}${nine}${rs(rel)}${-c + t}$로 정리해 ${regionT(plusSlip, "C")}를 얻었다.`,
            ],
            [
              `각 변에 $\\dfrac{5}{9}$를 곱하면 ${answer}이다.`,
              `각 변에 $\\dfrac{5}{9}$를 곱했으나 한쪽 끝만 바르게 구했다.`,
              `각 변을 $\\dfrac{9}{5}$로 나누어도 ${answer}이다.`,
              `각 변에 $\\dfrac{9}{5}$를 곱해 ${regionT(timesSlip, "C")}를 얻었다.`,
            ],
            `따라서 섭씨온도 $C$의 값의 범위는 ${answer}이다.`,
          ],
        };
      },
      check([F0, t], form) {
        const r = solve([
          `|\\dfrac{9}{5}x+32-${F0}|${form ? "<" : "\\le "}${t}`,
        ]);
        const c = n(Number(F0) - 32);
        return res(
          writeRegion(r, "C"),
          [minus(n(0), c)],
          [minus(c, n(Number(t))), plus(c, n(Number(t)))],
          endsOf(r),
        );
      },
    }),
    /* ── 심화하 ── */
    spec({
      key: "nested-abs-integer-count",
      format: "객관식",
      difficulty: "심화하",
      title: "절댓값 안에 절댓값이 있는 부등식의 정수인 해의 개수",
      ability: "understanding",
      plan: "바깥 절댓값을 먼저 풀어 안쪽 절댓값을 두 수 사이에 두고, 안쪽 절댓값의 위아래 두 조건을 각각 풀어 공통부분의 정수를 센다.",
      why: "바깥을 벗기면 안쪽 절댓값의 아래 조건과 위 조건이 함께 생기므로, 해가 두 조각으로 나뉨을 보아야 한다.",
      concepts: [2],
      pre: [ABS, SYSTEM, CHAIN],
      prompt: `부등식 $@$를 만족시키는 자연수 $x$의 개수는?`,
      args: [
        [8, 7, "<", 2, 0],
        [3, 4, "\\le", 3, 3],
        [2, 2, "<", 2, 2],
        [6, 5, "\\le", 3, 4],
        [5, 6, "\\le", 2, 1],
      ] as [a: number, b: number, rel: Rel, c: number, under: number][],
      make(a: number, b: number, rel: Rel, c: number, under: number) {
        need(c <= b && c > 0, "안쪽 절댓값의 아래 조건이 있어야 합니다.");
        const e = lin(1, -a);
        const inner = one(1, -a);
        const low = flip(rel);
        const up = solvePw(inner, rel, b + c);
        const down =
          b - c
            ? solvePw(inner, low, b - c)
            : strict(rel)
              ? join(single("<", F(a)), single(">", F(a)))
              : [];
        const R = b - c ? meet(up, down) : strict(rel) ? meet(up, down) : up;
        const natural = (r: Region) => meet(r, single("\\ge", 1));
        const N = ints(natural(R)).length;
        const count = (r: Region) => ints(natural(r)).length;
        const reversed = solvePw(inner, rel, b - c);
        const bare = meet(up, linear(1, low, b - c + a));
        const toggled =
          b - c
            ? meet(
                solvePw(inner, toggle(rel), b + c),
                solvePw(inner, toggle(low), b - c),
              )
            : solvePw(inner, toggle(rel), b + c);
        const say = (r: Region) =>
          `${regionT(r)}에서 자연수를 ${countSay(natural(r))}개로 세었다`;
        const pieces = natural(R).filter((iv) => ints([iv]).length);
        const list: [number, string][] = [
          [
            ints(R).length,
            `자연수가 아닌 정수까지 세어 ${regionT(R)}의 정수를 ${countSay(R)}개로 보았다.`,
          ],
          [
            count(up),
            `$${b - c}${rs(rel)}|${e}|$를 빠뜨리고 $|${e}|${rs(rel)}${b + c}$만 풀어 ${say(up)}.`,
          ],
          ...(b - c
            ? [
                [
                  count(reversed),
                  `$|${e}|${rs(low)}${b - c}$의 부등호 방향을 거꾸로 하여 $|${e}|${rs(rel)}${b - c}$로 풀어 ${say(reversed)}.`,
                ] as [number, string],
              ]
            : []),
          [
            count(bare),
            `안쪽 절댓값을 그냥 떼어 $${b - c}${rs(rel)}${e}${rs(rel)}${b + c}$만 풀어 ${say(bare)}.`,
          ],
          [
            N - pieces.length,
            `자연수를 끝 수의 차로만 세어 ${pieces
              .map((iv) => {
                const zz = ints([iv]);
                return `$${zz[zz.length - 1]}-${zz[0]}=${zz.length - 1}$`;
              })
              .join(", ")}${
              pieces.length > 1
                ? `을 더해 $${pieces.map((iv) => ints([iv]).length - 1).join("+")}=${N - pieces.length}$개로 보았다.`
                : `에서 $${N - pieces.length}$개로 보았다.`
            }`,
          ],
          [
            count(toggled),
            `부등호에 등호가 ${strict(rel) ? "없는데 넣어" : "있는데 빼고"} 풀어 ${say(toggled)}.`,
          ],
        ];
        return {
          branch: b - c ? "두 조각" : "한 점을 뺀 범위",
          slots: [`||${e}|-${b}|${rs(rel)}${c}`],
          answer: `$${N}$`,
          steps: [
            `$${c}>0$이므로 $-${c}${rs(rel)}|${e}|-${b}${rs(rel)}${c}$이고, 각 변에 $${b}$를 더하면 $${b - c}${rs(rel)}|${e}|${rs(rel)}${b + c}$이다.`,
            `$|${e}|${rs(rel)}${b + c}$에서 ${regionT(up)}이다.`,
            b - c
              ? `$|${e}|${rs(low)}${b - c}$에서 ${regionT(down)}이다.`
              : strict(rel)
                ? `$|${e}|>0$에서 $x\\ne ${a}$이다.`
                : `$|${e}|\\ge 0$은 항상 참이다.`,
            `두 조건을 함께 만족시키는 범위는 ${regionT(R)}이다.`,
            `이 가운데 자연수 $x$는 ${countSay(natural(R))}개이다.`,
          ],
          wrong: ordered(N, list, under),
        };
      },
      check([text]) {
        const r = solve([text]);
        return res(integers(r).filter((v) => v >= 1).length, endsOf(r));
      },
    }),
    spec({
      key: "abs-count-to-k-range",
      format: "객관식",
      difficulty: "심화하",
      title: "정수인 해의 개수로 정하는 절댓값 부등식의 상수의 범위",
      ability: "reasoning",
      plan: "정수 x마다 절댓값의 값을 작은 것부터 늘어놓고, 그중 몇 번째 값까지 부등식을 만족시켜야 하는지로 k의 양 끝을 정한다.",
      why: "개수가 바뀌는 k의 값에서 정수가 하나 더 들어가는지를 등호로 따져야 한다.",
      concepts: [4, 2],
      pre: [ABS, SOLVE, POINT],
      idle: {
        slots: [0],
        why: "절댓값 안의 상수항을 x의 계수의 배수만큼 옮기거나 부호를 바꾸어도 정수 x에서 절댓값이 갖는 값들의 모임이 같아, 개수의 조건과 k의 범위가 그대로이다.",
      },
      prompt: `부등식 $@$를 만족시키는 정수 $x$의 개수가 $@$일 때, 양수 $k$의 값의 범위는?`,
      args: [
        [1, -2, "\\le", 7],
        [2, -1, "<", 6],
        [3, -1, "\\le", 3],
        [1, 3, "<", 5],
        [3, 2, "<", 5],
      ] as [p: number, q: number, rel: Rel, N: number][],
      make(p: number, q: number, rel: Rel, N: number) {
        const e = lin(p, q);
        const list = Array.from({ length: 41 }, (_, i) => i - 20)
          .map((x) => ({ x, d: Math.abs(p * x + q) }))
          .sort((u, v) => u.d - v.d || u.x - v.x);
        const d = (i: number) => list[i - 1].d;
        need(d(N) < d(N + 1), "개수가 바뀌는 값이 겹칩니다.");
        const range = (lo: number, loIn: boolean, hi: number, hiIn: boolean) =>
          regionT(
            [
              {
                lo: { v: lo, t: `${lo}`, in: loIn },
                hi: { v: hi, t: `${hi}`, in: hiIn },
              },
            ] as Region,
            "k",
          );
        const le = !strict(rel);
        const answer = range(d(N), le, d(N + 1), !le);
        const atX = (x: number) => {
          const body = `${p === 1 ? "" : `${p}\\times `}${x < 0 && p !== 1 ? `\\left(${x}\\right)` : x}${q < 0 ? q : `+${q}`}`;
          const calc = p * x + q < 0 ? `-\\left(${body}\\right)` : body;
          return `$x=${x}$일 때 $|${e}|=${calc}=${Math.abs(p * x + q)}$`;
        };
        const at = (i: number) => atX(list[i - 1].x);
        const half = F(N - 1, 2);
        // 값이 같은 정수를 하나로 세는 잘못: 서로 다른 값의 차례로 끝을 잡는다.
        const distinct = [...new Set(list.map((u) => u.d))];
        const [dN, dN1] = [distinct[N - 1], distinct[N]];
        const slips: [string, string][] = [
          [
            range(d(N), !le, d(N + 1), le),
            `$k=${d(N)}$일 때와 $k=${d(N + 1)}$일 때 정수가 들어가는지를 거꾸로 따져 등호를 반대로 붙였다.`,
          ],
          ...(dN !== d(N)
            ? [
                [
                  range(dN, le, dN1, !le),
                  `$|${e}|$의 값이 같은 두 정수를 하나로 세어, 서로 다른 값이 작은 쪽부터 $${N}$개 들어가도록 ${atX(list.find((u) => u.d === dN)!.x)}을 아래 끝, ${atX(list.find((u) => u.d === dN1)!.x)}을 위 끝으로 잡았다.`,
                ] as [string, string],
              ]
            : []),
          [
            `$k=${num(half)}$`,
            `정수의 개수를 $2k+1$로 보아 $2k+1=${N}$에서 $k=${num(half)}$ 하나만 답으로 골랐다.`,
          ],
          ...(d(N - 1) < d(N)
            ? [
                [
                  range(d(N - 1), le, d(N), !le),
                  `작은 쪽부터 ${nth(N - 1)} 값까지만 들어가면 된다고 보아 ${at(N - 1)}을 아래 끝으로 잡았다.`,
                ] as [string, string],
              ]
            : []),
          ...(d(N + 1) < d(N + 2)
            ? [
                [
                  range(d(N + 1), le, d(N + 2), !le),
                  `작은 쪽부터 ${nth(N + 1)} 값까지 들어가야 한다고 보아 ${at(N + 2)}을 위 끝으로 잡았다.`,
                ] as [string, string],
              ]
            : []),
          [
            range(d(N), true, d(N + 1), true),
            `개수가 바뀌는 두 값 $${d(N)}$, $${d(N + 1)}$을 모두 포함한다고 보아 등호를 양쪽에 붙였다.`,
          ],
          [
            range(d(N), false, d(N + 1), false),
            `개수가 바뀌는 두 값 $${d(N)}$, $${d(N + 1)}$을 모두 빼야 한다고 보아 등호를 붙이지 않았다.`,
          ],
        ];
        return {
          branch: le ? "등호 포함" : "등호 제외",
          slots: [`|${e}|${rs(rel)}k`, N],
          answer,
          steps: [
            `정수 $x$마다 $|${e}|$의 값을 작은 것부터 구하면 ${Array.from({ length: N + 1 }, (_, i) => at(i + 1)).join(", ")}이다.`,
            `부등식을 만족시키는 정수는 $|${e}|$의 값이 $k$${le ? " 이하인" : "보다 작은"} 것이므로, 그 개수가 $${N}$이려면 작은 쪽부터 ${nth(N)} 값 $${d(N)}$은 $k$${le ? " 이하" : "보다 작고"}${le ? "이고" : ""}, ${nth(N + 1)} 값 $${d(N + 1)}$은 $k$${le ? "보다 커야" : " 이상이어야"} 한다.`,
            `따라서 $k$의 값의 범위는 ${answer}이다.`,
          ],
          wrong: texts(answer, slips),
        };
      },
      check([text, N]) {
        const count = (k: Sum) => integers(solve([text], { k })).length;
        const grid = Array.from({ length: 160 }, (_, i) => n(i + 1, 4));
        const hit = grid.filter((k) => count(k) === Number(N));
        need(hit.length > 0, "그런 k 가 없습니다.");
        const [first, last] = [hit[0], hit[hit.length - 1]];
        const edge = (k: Sum, step: Sum) =>
          Number.isInteger(size(k))
            ? { v: k, in: true }
            : { v: plus(k, step), in: false };
        const lo = edge(first, n(-1, 4));
        const hi = edge(last, n(1, 4));
        const r: Found = [{ lo, hi }];
        return res(writeRegion(r, "k"), [lo.v, hi.v]);
      },
    }),
    spec({
      key: "three-abs-integer-count",
      format: "단답형",
      difficulty: "심화하",
      title: "세 절댓값의 합에 대한 부등식의 정수인 해의 개수",
      ability: "calculation",
      plan: "세 절댓값 안의 식이 0이 되는 세 점으로 네 범위를 나누고, 범위마다 일차부등식을 풀어 합친 뒤 정수를 센다.",
      why: "범위가 넷으로 늘어 범위마다 부호를 바르게 정하고, 분수 끝점에서 정수의 처음과 끝을 가려야 한다.",
      concepts: [1],
      pre: [ABS_SPLIT, SOLVE, BY_NEGATIVE],
      prompt: `부등식 $@$를 만족시키는 정수 $x$의 개수를 구하시오.`,
      args: [
        [-1, 2, 4, "\\le", 11],
        [0, 3, 5, "<", 14],
        [-3, 0, 1, "\\le", 9],
        [-2, -1, 3, "<", 10],
        [1, 2, 6, "\\le", 8],
      ] as [z1: number, z2: number, z3: number, rel: Rel, m: number][],
      make(z1: number, z2: number, z3: number, rel: Rel, m: number) {
        const f: Pw = {
          terms: [
            [1, 1, -z1],
            [1, 1, -z2],
            [1, 1, -z3],
          ],
        };
        const lines = caseLines(f, rel, m);
        const r = union(lines);
        const z = ints(r);
        return {
          branch: strict(rel) ? "끝점 제외" : "끝점 포함",
          slots: [`${pwT(f)}${rs(rel)}${m}`],
          answer: `$${z.length}$`,
          steps: [
            `절댓값 안의 식은 각각 $x=${z1}$, $x=${z2}$, $x=${z3}$에서 $0$이 되므로 네 범위로 나눈다.`,
            ...lines.map((l) => l.text),
            `네 범위의 해를 합치면 ${regionT(r)}이고, 정수 $x$는 ${countSay(r)}개이다.`,
          ],
        };
      },
      check([text]) {
        const r = solve([text]);
        return res(integers(r).length, endsOf(r));
      },
    }),
    spec({
      key: "abs-letter-coefficient-from-solution",
      format: "단답형",
      difficulty: "심화하",
      title: "x의 계수가 미지수인 절댓값 부등식의 해로 두 상수 구하기",
      ability: "calculation",
      plan: "해가 길이가 있는 범위임에서 b>0, a≠0을 밝히고, |ax+m|≤b를 이어 쓴 부등식으로 고친 뒤 a>0과 a<0으로 나누어 양 끝을 주어진 양 끝과 같게 놓아 연립하고, 얻은 a가 그 경우에 맞는지 확인한다.",
      why: "b와 a의 부호를 스스로 정해야 하고, a의 부호에 따라 나눌 때 부등호의 방향이 바뀌어 양 끝의 짝이 달라지므로 두 경우를 풀어 맞지 않는 쪽을 버려야 한다.",
      concepts: [4, 2],
      pre: [ABS, CHAIN, SOLVE, BY_NEGATIVE],
      prompt: `두 상수 $a$, $b$에 대하여 부등식 $@$의 해가 $@$이다. 이때 $a+b$의 값을 구하시오.`,
      args: [
        [3, "\\le", 2, 7],
        [-4, "\\le", 3, 5],
        [6, "<", -2, 4],
        [1, "\\le", -5, 9],
        [5, "<", 3, 7],
      ] as [m: number, rel: Rel, a: number, b: number][],
      make(m: number, rel: Rel, a: number, b: number) {
        // 해의 양 끝. a<0 이면 -b-m 쪽이 오른쪽 끝이 된다.
        const ends = [F(-b - m, a), F(b - m, a)].sort((u, v) => fv(u) - fv(v));
        const [lo, hi] = ends;
        need(fv(lo) + fv(hi) !== 0, "가운데가 0이면 a를 정할 수 없습니다.");
        // (b-m)/a=-1 이면 a+b=m 이라 a, b 를 구하지 않아도 발문의 상수가 답이 된다.
        need(
          fv(F(b - m, a)) !== -1 && a + b !== Math.abs(m),
          "발문의 상수가 그대로 답이 됩니다.",
        );
        need(
          ![fv(lo), fv(hi)].includes(a + b),
          "해의 끝이 그대로 답이 됩니다.",
        );
        const pos = a > 0;
        const given = meet(single(flip(rel), lo), single(rel, hi));
        const sg = (v: number) => (v < 0 ? `${v}` : `+${v}`);
        const ka = (v: Frac) =>
          v.d === 1 && Math.abs(v.n) === 1
            ? v.n < 0
              ? "-a"
              : "a"
            : `${num(v)}a`;
        const tm = (v: Frac) => (v.d === 1 ? `${v.n}` : num(v));
        const sum = fadd(lo, hi);
        return {
          branch: strict(rel) ? "끝점 제외" : "끝점 포함",
          slots: [`|ax${sg(m)}|${rs(rel)}b`, regionT(given).replace(/\$/g, "")],
          answer: `$${a + b}$`,
          steps: [
            strict(rel)
              ? `$|ax${sg(m)}|\\ge 0$이므로 $b\\le 0$이면 해가 없다. 해가 ${regionT(given)}이므로 $b>0$이다.`
              : `$|ax${sg(m)}|\\ge 0$이므로 $b<0$이면 해가 없고, $b=0$이면 해는 많아야 한 점이다. 해가 ${regionT(given)}이므로 $b>0$이다.`,
            `$a=0$이면 부등식은 $${Math.abs(m)}${rs(rel)}b$가 되어 해가 모든 실수이거나 없으므로 $a\\ne 0$이다.`,
            `$b>0$이므로 주어진 부등식은 $-b${rs(rel)}ax${sg(m)}${rs(rel)}b$와 같고, 각 변에 $${-m}$을 더하면 $-b${sg(-m)}${rs(rel)}ax${rs(rel)}b${sg(-m)}$이다.`,
            `(i) $a>0$이면 각 변을 $a$로 나누어 $\\dfrac{-b${sg(-m)}}{a}${rs(rel)}x${rs(rel)}\\dfrac{b${sg(-m)}}{a}$이다. 이것이 ${regionT(given)}와 같${pos ? "으므로" : "으면"} $-b${sg(-m)}=${ka(lo)}$, $b${sg(-m)}=${ka(hi)}$이${pos ? "다. 두 식을 더하면" : "고, 두 식을 더하면"} $${-2 * m}=${ka(sum)}$${pos ? `이므로 $a=${a}$이고, 이 값은 $a>0$을 만족시킨다. 이때 $b=${fv(hi) === 1 ? a : `${fv(hi) < 0 ? `\\left(${tm(hi)}\\right)` : tm(hi)}\\times ${a}`}${sg(m)}=${b}$이다.` : `에서 $a=${a}$이므로 $a>0$에 맞지 않는다.`}`,
            `(ii) $a<0$이면 각 변을 $a$로 나눌 때 부등호의 방향이 바뀌어 $\\dfrac{b${sg(-m)}}{a}${rs(rel)}x${rs(rel)}\\dfrac{-b${sg(-m)}}{a}$이다. 이것이 ${regionT(given)}와 같${pos ? "으면" : "으므로"} $b${sg(-m)}=${ka(lo)}$, $-b${sg(-m)}=${ka(hi)}$이${pos ? "고, 두 식을 더하면" : "다. 두 식을 더하면"} $${-2 * m}=${ka(sum)}$${pos ? `에서 $a=${a}$이므로 $a<0$에 맞지 않는다.` : `이므로 $a=${a}$이고, 이 값은 $a<0$을 만족시킨다. 이때 $b=${fv(lo) === 1 ? a : `${fv(lo) < 0 ? `\\left(${tm(lo)}\\right)` : tm(lo)}\\times (${a})`}${sg(m)}=${b}$이다.`}`,
            `따라서 $a=${a}$, $b=${b}$이고 $a+b=${a}+${b}=${a + b}$이다.`,
          ],
        };
      },
      check([text, given]) {
        const m = Number(/ax([+-]\d+)/.exec(text)![1]);
        const want = solve([given]);
        const [lo, hi] = endsOf(want);
        // 해의 가운데는 a 의 부호와 관계없이 -m/a, 반너비는 b/|a| 이다.
        const s = val(plus(lo, hi));
        const a = n(-2 * m * Number(s.d), Number(s.n));
        const b = times(n(Math.abs(size(a))), times(minus(hi, lo), n(1, 2)));
        need(same(solve([text], { a, b }), want), "해가 맞지 않습니다.");
        return res(plus(a, b), [eq("a", a), b]);
      },
    }),
    spec({
      key: "distance-sum-always-letter",
      format: "서술형",
      difficulty: "심화하",
      title: "두 절댓값의 합이 항상 일정한 수 이상이 되는 조건",
      ability: "reasoning",
      plan: "두 절댓값의 합을 수직선 위의 거리의 합으로 보아 최솟값이 두 점 사이의 거리임을 밝히고, 그 최솟값이 조건을 만족시키도록 a의 범위를 구한다.",
      why: "모든 실수 x에 대하여 성립한다는 조건을 최솟값에 대한 조건으로 바꾸어야 하고, 그 최솟값을 거리로 구해야 한다.",
      concepts: [3, 4],
      pre: [ABS, POINT, ABS_EQ],
      prompt: `모든 실수 $x$에 대하여 부등식 $@$가 성립하도록 하는 실수 $a$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
      args: [
        [2, "\\ge", 5],
        [-1, ">", 4],
        [3, "\\ge", 2],
        [0, ">", 6],
        [-4, "\\ge", 3],
      ] as [b: number, rel: Rel, k: number][],
      make(b: number, rel: Rel, k: number) {
        const eB = lin(1, -b);
        const aB = b ? `a${b < 0 ? `+${-b}` : `-${b}`}` : "a";
        const not: Rel = rel === ">" ? "\\le" : "<";
        const R = join(single(flip(rel), F(b - k)), single(rel, F(b + k)));
        const answer = regionT(R, "a");
        const inner = meet(
          single(not === "<" ? ">" : "\\ge", F(b - k)),
          single(not, F(b + k)),
        );
        return {
          branch: strict(rel) ? "끝점 제외" : "끝점 포함",
          slots: [`|${eB}|+|x-a|${rs(rel)}${k}`],
          answer,
          steps: [
            `$|${eB}|$, $|x-a|$는 수직선 위의 점 $\\mathrm{P}(x)$와 두 점 $\\mathrm{B}(${b})$, $\\mathrm{A}(a)$ 사이의 거리이다.`,
            [
              `점 $\\mathrm{P}$가 두 점 $\\mathrm{A}$, $\\mathrm{B}$ 사이에 있으면 두 거리의 합은 $\\overline{\\mathrm{AB}}$이고 그 밖에 있으면 이보다 크므로, 좌변의 최솟값은 $\\overline{\\mathrm{AB}}=|${aB}|$이다. 예를 들어 $x=${b}$일 때 좌변은 $|${aB}|$이다.`,
              `좌변을 두 거리의 합으로 보았으나 최솟값을 구하지 못했다.`,
              `$a$와 $${b}$의 크기에 따라 범위를 나누어 좌변을 정리하면, $x$가 두 수 사이에 있을 때 좌변이 $|${aB}|$로 일정하고 그 밖에서는 이보다 크다.`,
              `$|${eB}|+|x-a|\\ge |2x-a${b < 0 ? `+${-b}` : b ? `-${b}` : ""}|$에서 좌변의 최솟값을 $0$으로 보아 조건을 만족시키는 $a$가 없다고 했다.`,
            ],
            [
              `모든 실수 $x$에 대하여 성립하려면 좌변의 최솟값도 조건을 만족시켜야 하므로 $|${aB}|${rs(rel)}${k}$이다.`,
              `최솟값은 구했으나 모든 실수에 대하여 성립할 조건으로 옮기지 못했다.`,
              `성립하지 않는 $x$가 있을 조건 $|${aB}|${rs(not)}${k}$를 구해 그 밖의 범위를 택해도 된다.`,
              `조건을 거꾸로 세워 $|${aB}|${rs(not)}${k}$로 보아 ${regionT(inner, "a")}를 얻었다.`,
            ],
            [
              b
                ? `$${aB}${rs(flip(rel))}-${k}$ 또는 $${aB}${rs(rel)}${k}$이므로 ${answer}이다.`
                : `$|a|${rs(rel)}${k}$이므로 ${answer}이다.`,
              `두 경우로 나누었으나 $a$의 범위를 구하지 못했다.`,
              `수직선 위에서 $a$와 $${b}$ 사이의 거리가 $${k}$${strict(rel) ? "보다 큰" : " 이상인"} 점으로 보아 읽어도 된다.`,
              b
                ? `$-${k}${rs(flip(rel))}${aB}${rs(flip(rel))}${k}$로 풀어 ${regionT(meet(single(rel, F(b - k)), single(flip(rel), F(b + k))), "a")}를 얻었다.`
                : `$|a|${rs(rel)}${k}$를 $-${k}${rs(flip(rel))}a${rs(flip(rel))}${k}$로 풀었다.`,
            ],
            `따라서 구하는 $a$의 값의 범위는 ${answer}이다.`,
          ],
        };
      },
      check([text]) {
        const m = /^\|x([+-]\d+)?\|\+\|x-a\|(\\ge |>)(\d+)$/.exec(text);
        need(!!m, "발문의 부등식을 읽을 수 없습니다.");
        const bv = m![1] ? -Number(m![1]) : 0;
        const kv = Number(m![3]);
        const [b, k] = [n(bv), n(kv)];
        const neg = m![2] === ">" ? "\\le " : "<";
        // a 에서 «성립하지 않는 x» 가 하나도 없는가
        const ok = (a: Sum) =>
          solve([`|x-(${bv})|+|x-a|${neg}${kv}`], { a }).length === 0;
        const [L, H] = [minus(b, k), plus(b, k)];
        need(
          !ok(b) && ok(minus(L, n(1, 2))) && ok(plus(H, n(1, 2))),
          "경계가 맞지 않습니다.",
        );
        const r: Found = [
          { hi: { v: L, in: ok(L) } },
          { lo: { v: H, in: ok(H) } },
        ];
        return res(writeRegion(r, "a"), [b], [k], [L, H]);
      },
    }),
    spec({
      key: "budget-tolerance-naturals",
      format: "서술형",
      difficulty: "심화하",
      title: "예산과의 차가 허용 범위 안이 되는 구매 개수",
      ability: "problem_solving",
      plan: "물건값이 기준 금액 미만인지 이상인지로 나누어 낸 금액을 x의 식으로 세우고, 경우마다 예산과의 차에 대한 절댓값 부등식을 풀어 그 경우의 x의 범위와의 공통부분에서 자연수를 모은 뒤 더한다.",
      why: "배송비가 붙는지에 따라 식이 달라져 경우를 나누어야 하고, 경우마다 푼 해를 그 경우의 범위로 잘라야 하며, 물건값이 기준 금액과 같을 때 어느 경우인지 가려야 한다.",
      concepts: [2, 3],
      pre: [ABS, CHAIN, SOLVE, SYSTEM],
      prompt: [
        `한 개에 $@$원인 물건을 $x$개 살 때, 물건값의 합이 $@$원 미만이면 배송비 $@$원을 더 내고 그 이상이면 내지 않는다. 낸 금액과 $@$원의 차가 $@$원 이하인 자연수 $x$의 값의 합을 구하고, 그 과정을 서술하시오.`,
        `한 개에 $@$원인 물건을 $x$개 살 때, 물건값의 합이 $@$원 미만이면 배송비 $@$원을 더 내고 그 이상이면 내지 않는다. 낸 금액과 $@$원의 차가 $@$원보다 작은 자연수 $x$의 값의 합을 구하고, 그 과정을 서술하시오.`,
      ],
      args: [
        [1200, 3000, 15000, 2000, 12000, 0],
        [800, 2500, 10000, 1500, 8000, 1],
        [1500, 4000, 20000, 2500, 15000, 0],
        [600, 3500, 12000, 1300, 9000, 1],
        [2000, 5000, 29000, 3000, 24000, 0],
      ] as [
        p: number,
        c: number,
        B: number,
        t: number,
        S: number,
        form: number,
      ][],
      make(
        p: number,
        c: number,
        B: number,
        t: number,
        S: number,
        form: number,
      ) {
        const rel: Rel = form ? "<" : "\\le";
        need(S % p === 0, "기준 금액이 한 개 값의 배수여야 합니다.");
        const xs = S / p;
        const M = B - c;
        const raw = (cst: number, r: Rel = rel): Region =>
          meet(single(flip(r), F(cst - t, p)), single(r, F(cst + t, p)));
        const nat = single("\\ge", 1);
        const dom1 = meet(nat, single("<", F(xs)));
        const dom2 = single("\\ge", F(xs));
        const raw1 = raw(M);
        const raw2 = raw(B);
        const z1 = ints(meet(raw1, dom1));
        const z2 = ints(meet(raw2, dom2));
        need(
          z1.length > 0 && z2.length > 0,
          "두 경우 모두 자연수가 있어야 합니다.",
        );
        const z = [...z1, ...z2];
        const s = total(z);
        // 기준 1: 배송비가 없어지는 경우를 빠뜨리고 모든 x에 배송비를 더함
        const allShip = ints(meet(raw1, nat));
        need(total(allShip) !== s, "기준 1 의 오류가 정답과 같습니다.");
        /** 한 경우의 잘못을 정답과 다른 결과가 나오는 것으로 고른다. */
        const pick = (cands0: [number[], string][], what: string): string => {
          // 두 경우에서 겹쳐 나온 수는 한 번만 센다.
          const cands = cands0.map(
            ([w, t2]) =>
              [[...new Set(w)].sort((u, v) => u - v), t2] as [number[], string],
          );
          const hit = cands.find(([w]) => total(w) !== s);
          need(!!hit, `${what}의 오류가 정답과 같습니다.`);
          return `${hit![1]} 합을 $${total(hit![0])}$로 구했다.`;
        };
        const err1 = pick(
          [
            [
              [...ints(meet(raw1, nat)), ...z2],
              `$x<${xs}$와의 공통부분을 잡지 않아`,
            ],
            [
              [...ints(meet(raw(M, toggle(rel)), dom1)), ...z2],
              `$x<${xs}$일 때 끝점의 등호를 거꾸로 붙여`,
            ],
            [
              [...ints(meet(raw2, dom1)), ...z2],
              `$x<${xs}$일 때 배송비를 빠뜨려`,
            ],
          ],
          "기준 2",
        );
        const err2 = pick(
          [
            [
              [...z1, ...ints(meet(raw2, nat))],
              `$x\\ge ${xs}$와의 공통부분을 잡지 않아`,
            ],
            [
              [...z1, ...ints(meet(raw(B, toggle(rel)), dom2))],
              `$x\\ge ${xs}$일 때 끝점의 등호를 거꾸로 붙여`,
            ],
            // 기준 1 의 오류(배송비를 늘 더함)와 겹치지 않게, 이 경우 안에서 절댓값의 한쪽만 푼 잘못을 쓴다.
            [
              [...z1, ...ints(meet(single(rel, F(B + t, p)), dom2))],
              `$x\\ge ${xs}$일 때 절댓값 기호를 그대로 떼어 $${p}x-${B}${rs(rel)}${t}$만 풀어`,
            ],
          ],
          "기준 3",
        );
        // 기준 4: 물건값이 기준 금액과 같을 때도 배송비를 낸다고 본 잘못
        const zb = [
          ...ints(meet(raw1, meet(nat, single("\\le", F(xs))))),
          ...ints(meet(raw2, single(">", F(xs)))),
        ];
        need(total(zb) !== s, "기준 4 의 오류가 정답과 같습니다.");
        const caseT = (dom: string, cst: number, R0: Region, zz: number[]) =>
          `$${dom}$일 때 $-${t}${rs(rel)}${p}x-${cst}${rs(rel)}${t}$에서 ${regionT(R0)}이므로 자연수 $x$는 $${zz.join(", ")}$이다.`;
        // 푼 범위가 그 경우의 범위를 벗어날 때만 «그 경우인 것만 고르지 못했다»가 생길 수 있다.
        const casePart = (dom: string, R0: Region, D0: Region) =>
          regionT(meet(R0, D0)) === regionT(meet(R0, nat))
            ? `$${dom}$일 때 $x$의 범위는 구했으나 그 안의 자연수를 빠뜨리거나 더 넣었다.`
            : `$${dom}$일 때 $x$의 범위는 구했으나 $${dom}$인 것만 고르지 못했다.`;
        return {
          branch: form ? "끝점 제외" : "끝점 포함",
          form,
          slots: [p, S, c, B, t],
          answer: `$${s}$`,
          steps: [
            [
              `$${p}x<${S}$, 곧 $x<${xs}$이면 낸 금액이 $${p}x+${c}$원이므로 조건은 $|${p}x-${M}|${rs(rel)}${t}$이고, $x\\ge ${xs}$이면 $|${p}x-${B}|${rs(rel)}${t}$이다.`,
              `$x<${xs}$일 때의 식은 세웠으나 $x\\ge ${xs}$일 때의 식을 세우지 못했다.`,
              `낸 금액이 $${B - t}$원${form ? "보다 크고" : " 이상이고"} $${B + t}$원${form ? "보다 작다고" : " 이하라고"} 보아 세워도 된다.`,
              `$x\\ge ${xs}$일 때도 배송비를 더해 합을 $${total(allShip)}$로 구했다.`,
            ],
            [
              caseT(`x<${xs}`, M, raw1, z1),
              casePart(`x<${xs}`, raw1, dom1),
              `$x<${xs}$인 자연수를 하나씩 넣어 보아도 된다.`,
              err1,
            ],
            [
              caseT(`x\\ge ${xs}`, B, raw2, z2),
              casePart(`x\\ge ${xs}`, raw2, dom2),
              `$x\\ge ${xs}$인 자연수를 하나씩 넣어 보아도 된다.`,
              err2,
            ],
            [
              `두 경우를 합치면 구하는 합은 $${addT(z)}$이다.`,
              `두 경우의 자연수를 합치는 식은 세웠으나 합을 틀렸다.`,
              `두 경우의 자연수를 수직선 위에 함께 나타내어 모아도 된다.`,
              `$x=${xs}$일 때도 배송비를 낸다고 보아 합을 $${total(zb)}$로 구했다.`,
            ],
            `따라서 가능한 자연수 $x$의 값의 합은 $${s}$이다.`,
          ],
        };
      },
      check([p, S, c, B, t], form) {
        // 발문을 그대로 읽어 자연수 x마다 낸 금액을 세어 본다.
        const [P, Sv, C, Bv, T] = [p, S, c, B, t].map(Number);
        const z: number[] = [];
        for (let x = 1; x <= 400; x++) {
          const paid = P * x + (P * x < Sv ? C : 0);
          const d = Math.abs(paid - Bv);
          if (form ? d < T : d <= T) z.push(x);
        }
        need(z.length > 0, "가능한 x가 없습니다.");
        const r = form ? "<" : "\\le ";
        return res(
          sumOf(z),
          [n(Sv, P)],
          endsOf(solve([`|${P}x+${C}-${Bv}|${r}${T}`])),
          endsOf(solve([`|${P}x-${Bv}|${r}${T}`])),
          [sumOf(z)],
        );
      },
    }),
    /* ── 심화중 ── */
    spec({
      key: "abs-containment-integer-a",
      format: "객관식",
      difficulty: "심화중",
      title: "한 절댓값 부등식의 해가 다른 해에 포함되는 정수 a의 합",
      ability: "reasoning",
      plan: "두 부등식의 해를 각각 구해 a를 품은 범위가 수로 된 범위 안에 들어갈 조건을 양 끝의 대소로 세우고, 끝점이 같을 때 포함되는지를 따진 뒤 정수 a를 모두 더한다.",
      why: "겹침이 아니라 포함의 조건을 세워야 하고, 양 끝마다 등호를 넣을지를 두 해의 등호로 각각 판단해야 한다.",
      concepts: [4, 2],
      pre: [ABS, SYSTEM, CHAIN],
      prompt: `부등식 $|x-a|@$의 해가 부등식 $@$의 해에 포함되도록 하는 모든 정수 $a$의 값의 합은?`,
      args: [
        [2, -3, "\\le", 7, "<", 2, 1],
        [1, 1, "<", 6, "\\le", 2, 2],
        [3, -2, "<", 10, "<", 1, 4],
        [2, 5, "\\le", 9, "\\le", 2, 0],
        [1, -4, "\\le", 8, "<", 3, 3],
      ] as [
        p: number,
        q: number,
        r1: Rel,
        k: number,
        r2: Rel,
        d: number,
        under: number,
      ][],
      make(
        p: number,
        q: number,
        r1: Rel,
        k: number,
        r2: Rel,
        d: number,
        under: number,
      ) {
        const [lo, hi] = [F(-k - q, p), F(k - q, p)];
        const R1 = meet(single(flip(r1), lo), single(r1, hi));
        const closed1 = !strict(r1);
        const open2 = strict(r2);
        // 포함의 조건: 첫 해가 끝을 품거나 둘째 해가 끝을 빼면 끝이 같아도 된다.
        const relL: Rel = closed1 || open2 ? "\\ge" : ">";
        const relH: Rel = closed1 || open2 ? "\\le" : "<";
        const A = meet(
          single(relL, fadd(lo, F(d))),
          single(relH, fsub(hi, F(d))),
        );
        const zA = ints(A);
        need(zA.length > 1, "정수 a가 둘 이상이어야 합니다.");
        const S = total(zA);
        const touch: Rel = closed1 && !open2 ? "\\le" : "<";
        const over = meet(
          single(flip(touch), fsub(lo, F(d))),
          single(touch, fadd(hi, F(d))),
        );
        const togL: Rel = relL === "\\ge" ? ">" : "\\ge";
        const togH: Rel = relH === "\\le" ? "<" : "\\le";
        const tog = meet(
          single(togL, fadd(lo, F(d))),
          single(togH, fsub(hi, F(d))),
        );
        const L = num(lo);
        const H = num(hi);
        // 두 해는 «첫째 · 둘째» 가 아니라 식으로 부른다(발문의 차례와 헷갈리지 않게).
        const big = `$${absIneq(p, q, r1, k)}$의 해`;
        const small = `$|x-a|${rs(r2)}${d}$의 해`;
        /** 범위 안 정수의 합을 구하는 글 */
        const sumSay = (r: Region) => `$${addT(ints(r))}$`;
        const list: [number, string][] = [
          [
            total(ints(over)),
            `포함이 아니라 두 해가 겹치기만 하면 된다고 보아 $a-${d}${rs(touch)}${H}$, $a+${d}${rs(flip(touch))}${L}$에서 ${regionT(over, "a")}의 정수의 합을 ${sumSay(over)}로 구했다.`,
          ],
          [
            total(ints(tog)),
            `끝점이 같을 때 포함되는지를 거꾸로 따져 ${regionT(tog, "a")}의 정수의 합을 ${sumSay(tog)}로 구했다.`,
          ],
          [
            -S,
            `$|x-a|${rs(r2)}${d}$의 해를 $-a-${d}${rs(r2)}x${rs(r2)}-a+${d}$로 잘못 옮겨 $${num(fadd(lo, F(d)))}${rs(flip(relL))}-a${rs(relH)}${num(fsub(hi, F(d)))}$의 정수 $a$를 더해 $${addT(zA.map((v) => -v))}$를 얻었다.`,
          ],
          [
            total(ints(R1)),
            `${small}의 가운데 $a$만 ${big} ${regionT(R1)} 안에 있으면 된다고 보아 그 안의 정수의 합을 ${sumSay(R1)}로 구했다.`,
          ],
          [
            zA.length,
            `${regionT(A, "a")}는 바르게 구했으나 정수 $a$의 값의 합이 아니라 개수를 세어 ${countT(zA[0], zA[zA.length - 1])}로 답했다.`,
          ],
        ];
        // 포함 조건의 한쪽 끝에서 반지름을 빠뜨린 잘못
        const loose: [Region, string][] = [
          [
            meet(single(relL, lo), single(relH, fsub(hi, F(d)))),
            `$a-${d}${rs(relL)}${L}$를 $a${rs(relL)}${L}$로 써 왼쪽 끝에서 $${d}$를 빠뜨리고`,
          ],
          [
            meet(single(relL, fadd(lo, F(d))), single(relH, hi)),
            `$a+${d}${rs(relH)}${H}$를 $a${rs(relH)}${H}$로 써 오른쪽 끝에서 $${d}$를 빠뜨리고`,
          ],
        ];
        for (const [r, why] of loose)
          if (ints(r).length > 1)
            list.push([
              total(ints(r)),
              `${why} ${regionT(r, "a")}의 정수의 합을 ${sumSay(r)}로 구했다.`,
            ]);
        if (p > 1) {
          const [lo2, hi2] = [F(-k - q), F(k - q)];
          const A2 = meet(
            single(relL, fadd(lo2, F(d))),
            single(relH, fsub(hi2, F(d))),
          );
          list.push([
            total(ints(A2)),
            `$${lin(p, q)}$의 범위를 $${p}$로 나누지 않아 ${big}를 $${-k - q}${rs(r1)}x${rs(r1)}${k - q}$로 보고 ${regionT(A2, "a")}의 정수의 합을 ${sumSay(A2)}로 구했다.`,
          ]);
        }
        return {
          branch:
            closed1 || open2
              ? "끝점이 같아도 포함"
              : "끝점이 같으면 포함되지 않음",
          slots: [`${rs(r2)}${d}`, absIneq(p, q, r1, k)],
          answer: `$${S}$`,
          steps: [
            `${directLines(p, q, r1, k).join(" ")}`,
            `$|x-a|${rs(r2)}${d}$의 해는 $a-${d}${rs(r2)}x${rs(r2)}a+${d}$이다.`,
            `이 범위가 ${regionT(R1)}에 포함되려면 $a-${d}${rs(relL)}${L}$이고 $a+${d}${rs(relH)}${H}$이어야 한다. ${closed1 ? `${big}가 양 끝을 포함하므로 끝점이 같아도 포함된다.` : open2 ? `${small}가 양 끝을 포함하지 않으므로 끝점이 같아도 포함된다.` : `끝점이 같으면 ${small}의 끝이 ${big}에 들지 않으므로 등호가 빠진다.`}`,
            `따라서 ${regionT(A, "a")}이고, 정수 $a$의 값의 합은 ${sumSay(A)}이다.`,
          ],
          wrong: ordered(S, list, under),
        };
      },
      check([tail, t1]) {
        const R1 = solve([t1]);
        const hit: number[] = [];
        for (let a = -40; a <= 40; a++) {
          const inner = solve([`|x-a|${tail}`], { a: n(a) });
          if (same(solve([t1, `|x-a|${tail}`], { a: n(a) }), inner))
            hit.push(a);
        }
        return res(sumOf(hit), endsOf(R1));
      },
    }),
    spec({
      key: "sum-abs-count-k-values",
      format: "객관식",
      difficulty: "심화중",
      title:
        "두 절댓값의 합에 대한 부등식의 자연수인 해의 개수로 정하는 자연수 k",
      ability: "problem_solving",
      plan: "k가 두 점 사이의 거리 이상일 때의 해를 k로 나타내고, 왼쪽 끝이 1보다 작음을 확인한 뒤 오른쪽 끝이 k에 따라 반씩 커지는 것으로 자연수의 개수를 세어 조건에 맞는 k를 모두 찾는다.",
      why: "해가 생기는 k의 조건, 왼쪽 끝과 1의 대소, 오른쪽 끝이 정수인지를 차례로 따져 같은 개수를 주는 k가 둘임을 찾아야 한다.",
      concepts: [1, 4],
      pre: [ABS_SPLIT, SOLVE, CHAIN],
      prompt: `부등식 $@$를 만족시키는 자연수 $x$의 개수가 $@$가 되도록 하는 모든 자연수 $k$의 값의 합은?`,
      args: [
        [-1, 3, "\\le", 5, 0],
        [-2, 5, "\\le", 6, 2],
        [-3, 2, "<", 4, 3],
        [-4, 1, "\\le", 4, 1],
        [-1, 6, "<", 8, 4],
      ] as [a: number, b: number, rel: Rel, N: number, under: number][],
      make(a: number, b: number, rel: Rel, N: number, under: number) {
        const f: Pw = {
          terms: [
            [1, 1, -a],
            [1, 1, -b],
          ],
        };
        const D = b - a;
        const nat = (r: Region) => ints(meet(r, single("\\ge", 1)));
        const region = (k: number) => solvePw(f, rel, k);
        const ks = (cnt: (k: number) => number) =>
          Array.from({ length: 60 }, (_, i) => i + 1).filter(
            (k) => cnt(k) === N,
          );
        const good = ks((k) => nat(region(k)).length);
        need(
          good.length === 2 && good[0] > D,
          "k가 둘이고 두 점 사이의 거리보다 커야 합니다.",
        );
        need(
          good.every((k) => a + b - k < 2),
          "왼쪽 끝이 1보다 작아야 합니다.",
        );
        const s = total(good);
        const reg = (k: number) => regionT(region(k));
        const show = (k: number) => {
          const z = nat(region(k));
          return `해의 오른쪽 끝이 $\\dfrac{${a + b}+k}{2}=${num(F(a + b + k, 2))}$인 $k=${k}$일 때 해는 ${reg(k)}이고 자연수는 ${countT(z[0], z[z.length - 1])}개`;
        };
        const tog = ks((k) => nat(solvePw(f, toggle(rel), k)).length);
        const noHalf = ks(
          (k) =>
            nat(
              meet(single(flip(rel), F(a + b - k)), single(rel, F(a + b + k))),
            ).length,
        );
        const allInts = ks((k) => ints(region(k)).length);
        const sumOrOne = (v: number[]) =>
          v.length > 1 ? `$${v.join("+")}=${total(v)}$` : `$${v[0] ?? 0}$`;
        // 끝 수의 차에 1을 더하지 않고 세면, 실제로 자연수가 N+1개인 k를 고르게 된다.
        const fence = Array.from({ length: 60 }, (_, i) => i + 1).filter(
          (k) => nat(region(k)).length === N + 1,
        );
        // 범위를 나누어 놓고 한 범위의 해를 빠뜨리면 자연수가 줄어 더 큰 k를 고르게 된다.
        const onlyRight = ks(
          (k) => nat(meet(region(k), single("\\ge", F(b)))).length,
        );
        // 오른쪽 끝이 정수인 이웃 k에서 그 끝의 등호를 거꾸로 따지면 같은 개수를 주는 k가 셋으로 보인다.
        const third = [good[0] - 1, good[1] + 1].find(
          (k) =>
            k > D &&
            (a + b + k) % 2 === 0 &&
            nat(solvePw(f, toggle(rel), k)).length === N,
        );
        const three =
          third === undefined ? [] : [...good, third].sort((p, q) => p - q);
        const list: [number, string][] = [
          ...(third !== undefined
            ? [
                [
                  total(three),
                  `$k=${third}$일 때 해의 오른쪽 끝 $${(a + b + third) / 2}$${strict(rel) ? "을 해에 넣어" : "을 해에서 빼"} 자연수를 $${N}$개로 세어, $k=${three.join("$, $k=")}$의 합을 ${sumOrOne(three)}로 구했다.`,
                ] as [number, string],
              ]
            : []),
          ...(onlyRight.length
            ? [
                [
                  total(onlyRight),
                  `$x\\ge ${b}$인 범위에서만 해를 구해 $${b}\\le x${rs(rel)}\\dfrac{${a + b}+k}{2}$의 자연수를 세어 $k=${onlyRight.join("$, $k=")}$을 얻고 합을 ${sumOrOne(onlyRight)}로 구했다.`,
                ] as [number, string],
              ]
            : []),
          [
            good[0],
            `${show(good[0])}임을 찾고, 같은 개수를 주는 $k=${good[1]}$를 빠뜨렸다.`,
          ],
          [
            good[1],
            `${show(good[1])}임을 찾고, 같은 개수를 주는 $k=${good[0]}$를 빠뜨렸다.`,
          ],
          ...(allInts.length > 1
            ? [
                [
                  total(allInts),
                  `자연수가 아닌 정수까지 세어 정수가 $${N}$개인 $k=${allInts.join("$, $k=")}$을 얻고 합을 ${sumOrOne(allInts)}로 구했다.`,
                ] as [number, string],
              ]
            : []),
          ...(tog.length > 1
            ? [
                [
                  total(tog),
                  `부등호에 등호가 ${strict(rel) ? "없는데 넣어" : "있는데 빼고"} 개수를 세어 $k=${tog.join("$, $k=")}$을 얻고 합을 ${sumOrOne(tog)}로 구했다.`,
                ] as [number, string],
              ]
            : []),
          ...(noHalf.length > 1
            ? [
                [
                  total(noHalf),
                  `해의 양 끝을 $2$로 나누지 않아 $${a + b}-k${rs(rel)}x${rs(rel)}${a + b}+k$로 보고 $k=${noHalf.join("$, $k=")}$을 얻어 합을 ${sumOrOne(noHalf)}로 구했다.`,
                ] as [number, string],
              ]
            : []),
          ...(fence.length > 1
            ? [
                [
                  total(fence),
                  `자연수의 개수를 끝 수의 차로만 세어, 실제로는 자연수가 $${N}+1=${N + 1}$개인 $k=${fence.join("$, $k=")}$을 골라 합을 ${sumOrOne(fence)}로 구했다.`,
                ] as [number, string],
              ]
            : []),
        ];
        return {
          branch: strict(rel) ? "끝점 제외" : "끝점 포함",
          slots: [`|${lin(1, -a)}|+|${lin(1, -b)}|${rs(rel)}k`, N],
          answer: `$${s}$`,
          steps: [
            `$x<${a}$일 때 좌변은 $${lin(-2, a + b)}$, $${a}\\le x<${b}$일 때 좌변은 $${D}$, $x\\ge ${b}$일 때 좌변은 $${lin(2, -a - b)}$이다.`,
            `$k${strict(rel) ? "\\le" : "<"} ${D}$이면 해가 없으므로 $k${strict(rel) ? ">" : "\\ge"} ${D}$이고, 이때 해는 $\\dfrac{${a + b}-k}{2}${rs(rel)}x${rs(rel)}\\dfrac{${a + b}+k}{2}$이다.`,
            `이 범위의 $k$에서 왼쪽 끝 $\\dfrac{${a + b}-k}{2}$는 $\\dfrac{${a + b}-${D}}{2}=${a}$ 이하여서 $1$보다 작으므로, 자연수인 해는 $1$부터 오른쪽 끝까지의 자연수이다. 오른쪽 끝은 $k$가 $1$ 커질 때마다 $\\dfrac{1}{2}$씩 커지므로 자연수의 개수는 두 번에 한 번씩 $1$개 늘어난다.`,
            `${show(good[0])}, ${show(good[1])}이며, 그 밖의 $k$에서는 개수가 $${N}$이 아니다.`,
            `따라서 모든 자연수 $k$의 값의 합은 $${good[0]}+${good[1]}=${s}$이다.`,
          ],
          wrong: ordered(s, list, under),
        };
      },
      check([text, N]) {
        const hit: number[] = [];
        for (let k = 1; k <= 60; k++)
          if (
            integers(solve([text], { k: n(k) })).filter((v) => v >= 1)
              .length === Number(N)
          )
            hit.push(k);
        return res(sumOf(hit), hit);
      },
    }),
    spec({
      key: "weighted-abs-integer-sum",
      format: "단답형",
      difficulty: "심화중",
      title: "계수가 다른 두 절댓값의 합에 대한 부등식의 정수인 해의 합",
      ability: "calculation",
      plan: "첫째 부등식은 두 절댓값 안의 식이 0이 되는 점으로 세 범위를 나누어 풀어 합치고, 둘째 부등식은 «또는»으로 이어진 두 범위로 푼 뒤, 두 해의 공통부분에서 정수를 모아 더한다.",
      why: "첫째 부등식은 경계점이 분수가 될 수 있고 범위마다 계수가 달라 부호를 바르게 정해야 하며, 둘째 부등식의 «또는»으로 나뉜 두 범위를 각각 첫째 해와 겹쳐 공통부분을 두 조각으로 읽어야 한다.",
      concepts: [1, 2],
      pre: [ABS_SPLIT, SOLVE, BY_NEGATIVE, SYSTEM],
      prompt: `연립부등식 $\\begin{cases}@\\\\ @\\end{cases}$를 만족시키는 모든 정수 $x$의 값의 합을 구하시오.`,
      args: [
        [2, -6, 1, "<", 12, -2, "\\ge", 2],
        [3, 3, -2, "\\le", 14, -1, "\\ge", 2],
        [2, 5, -3, "<", 15, -1, ">", 2],
        [3, -9, 2, "\\le", 13, -2, ">", 1],
        [2, 1, -4, "<", 11, -1, "\\ge", 2],
      ] as [
        p: number,
        q: number,
        r: number,
        rel: Rel,
        m: number,
        s: number,
        rel2: Rel,
        d: number,
      ][],
      make(
        p: number,
        q: number,
        r: number,
        rel: Rel,
        m: number,
        s: number,
        rel2: Rel,
        d: number,
      ) {
        const f: Pw = {
          terms: [
            [1, p, q],
            [1, 1, r],
          ],
        };
        const lines = caseLines(f, rel, m);
        const R1 = union(lines);
        const R2 = solvePw(one(1, s), rel2, d);
        need(R2.length === 2, "둘째 해가 두 조각이어야 합니다.");
        need(
          R2.every((iv) => ints(meet([iv], R1)).length > 0),
          "둘째 해의 두 조각이 모두 첫째 해와 정수를 나누어야 합니다.",
        );
        const R = meet(R1, R2);
        const z = ints(R);
        need(z.length < ints(R1).length, "둘째 부등식이 정수를 덜어야 합니다.");
        need(total(z) !== 0, "합이 0이면 안 됩니다.");
        return {
          branch: strict(rel) ? "끝점 제외" : "끝점 포함",
          slots: [`${pwT(f)}${rs(rel)}${m}`, absIneq(1, s, rel2, d)],
          answer: `$${total(z)}$`,
          steps: [
            `첫째 부등식에서 절댓값 안의 식은 각각 $x=${num(F(-q, p))}$, $x=${-r}$에서 $0$이 되므로 세 범위로 나눈다.`,
            ...lines.map((l) =>
              l.text.replace("주어진 부등식은", "첫째 부등식은"),
            ),
            `세 범위의 해를 합치면 첫째 부등식의 해는 ${regionT(R1)}이다.`,
            ...directLines(1, s, rel2, d),
            `두 해의 공통부분은 ${regionT(R)}이고, 이를 만족시키는 정수는 $${z.join(", ")}$이다.`,
            `따라서 모든 정수 $x$의 값의 합은 $${addT(z)}$이다.`,
          ],
        };
      },
      check([t1, t2]) {
        const r = solve([t1, t2]);
        return res(
          sumOf(integers(r)),
          endsOf(solve([t1])),
          endsOf(solve([t2])),
          endsOf(r),
        );
      },
    }),
    spec({
      key: "weighted-abs-unique-solution",
      format: "단답형",
      difficulty: "심화중",
      title: "해가 오직 하나인 절댓값 부등식의 상수와 그 해",
      ability: "understanding",
      plan: "좌변을 범위마다 일차식으로 정리해 x의 계수가 음에서 양으로 바뀌는 경계를 찾고, 그 점에서의 최솟값과 k가 같을 때만 해가 하나임을 이용한다.",
      why: "세 절댓값의 계수가 달라 가장 작아지는 점이 가운데 점이 아닐 수 있으므로 범위마다 기울기로 판단해야 하고, «해가 하나»를 «k가 최솟값»으로 바꾸어야 한다.",
      concepts: [1, 4],
      pre: [ABS_SPLIT, SOLVE, POINT],
      idle: {
        slots: [1],
        why: "가운데 자리의 절댓값은 좌변이 가장 작아지는 점에서 0이 되므로, 그 계수를 키워도 최솟점과 최솟값이 그대로이다.",
      },
      prompt: `부등식 $@+@+@\\le k$의 해가 오직 하나일 때, 그 해를 $x=\\alpha$라 하자. 상수 $k$에 대하여 $k+\\alpha$의 값을 구하시오.`,
      args: [
        [1, -1, 1, 2, 1, 6],
        [2, 1, 1, 3, 2, 7],
        [1, -4, 2, 0, 1, 6],
        [3, 2, 1, 4, 1, 9],
        [1, -6, 1, -3, 3, 1],
      ] as [
        w1: number,
        a: number,
        w2: number,
        b: number,
        w3: number,
        c: number,
      ][],
      make(
        w1: number,
        a: number,
        w2: number,
        b: number,
        w3: number,
        c: number,
      ) {
        const f: Pw = {
          terms: [
            [w1, 1, -a],
            [w2, 1, -b],
            [w3, 1, -c],
          ],
        };
        const pcs = piecesOf(breaks(f));
        const slopes = pcs.map((pc) => pieceAt(f, pc.probe));
        need(
          slopes.every(([A]) => A !== 0),
          "좌변이 일정한 범위가 있으면 해가 하나가 아닙니다.",
        );
        // 기울기가 음에서 양으로 바뀌는 경계
        const turn = slopes.findIndex(([A]) => A > 0);
        const xs = [a, b, c].sort((u, v) => u - v);
        const alpha = xs[turn - 1];
        const value = (x: number) =>
          w1 * Math.abs(x - a) + w2 * Math.abs(x - b) + w3 * Math.abs(x - c);
        const min = value(alpha);
        // 가장 작아지는 점의 항을 가운데 자리에 둔다(덧셈은 순서를 바꾸어도 같다).
        const terms = f.terms.filter((t) => -t[2] !== alpha);
        const own = f.terms.find((t) => -t[2] === alpha)!;
        const shown: Pw = { terms: [terms[0], own, terms[1]] };
        const lines = pcs.map((pc, i) => {
          const [A, B] = slopes[i];
          return `$${pc.label}$일 때 좌변은 $${openT(shown, pc.probe)}=${linT(A, B)}$이므로 $x$가 커질 때 좌변은 ${A > 0 ? "커진다" : "작아진다"}.`;
        });
        const parts = [terms[0], terms[1]].map(
          ([w, , q]) =>
            `${w === 1 ? "" : `${w}\\times `}${Math.abs(alpha + q)}`,
        );
        return {
          branch: alpha === xs[1] ? "가운데 점" : "끝 점",
          slots: [absT(terms[0]), absT(own), absT(terms[1])],
          answer: `$${min + alpha}$`,
          steps: [
            `절댓값 안의 식은 $x=${xs[0]}$, $x=${xs[1]}$, $x=${xs[2]}$에서 $0$이 되므로 네 범위로 나누어 좌변을 정리한다.`,
            ...lines,
            `따라서 좌변은 $x=${alpha}$에서 가장 작고, 그 값은 $${parts.join("+")}=${min}$이다.`,
            `$k>${min}$이면 해가 $x=${alpha}$를 품은 범위가 되고, $k<${min}$이면 해가 없으므로, 해가 오직 하나이려면 $k=${min}$이고 그 해는 $x=${alpha}$이다.`,
            alpha
              ? `따라서 $k+\\alpha=${min}+${alpha < 0 ? `\\left(${alpha}\\right)` : alpha}=${min + alpha}$이다.`
              : `따라서 $\\alpha=0$이므로 $k+\\alpha=${min}$이다.`,
          ],
        };
      },
      check([t0, t1, t2]) {
        const text = `${t0}+${t1}+${t2}\\le k`;
        // 해가 생기는 가장 작은 k 를 찾아 그때의 해가 한 점인지 본다.
        const has = (top: number, bottom = 1) =>
          solve([text], { k: n(top, bottom) }).length > 0;
        let k = 0;
        while (!has(k)) k++;
        need(!has(2 * k - 1, 2), "가장 작은 k 가 정수가 아닙니다.");
        const r = solve([text], { k: n(k) });
        need(
          r.length === 1 &&
            !!r[0].lo &&
            !!r[0].hi &&
            size(r[0].lo.v) === size(r[0].hi.v),
          "해가 한 점이 아닙니다.",
        );
        return res(plus(n(k), r[0].lo!.v), [n(k), r[0].lo!.v]);
      },
    }),
    spec({
      key: "abs-system-letter-integer-count",
      format: "서술형",
      difficulty: "심화중",
      title:
        "절댓값 부등식과 문자를 품은 일차부등식의 연립에서 정수인 해의 개수",
      ability: "reasoning",
      plan: "절댓값 부등식의 해에 드는 정수를 모두 적고, 문자를 품은 부등식이 그중 어느 정수들을 남겨야 하는지 정한 뒤, 남는 정수와 빠지는 정수의 경계로 a의 범위와 등호를 정한다.",
      why: "남아야 할 정수를 먼저 정하고, 경계의 두 정수에서 등호가 들어가는지를 부등호의 종류에 따라 따져야 한다.",
      concepts: [4, 2],
      pre: [ABS, SYSTEM, CHAIN],
      prompt: `연립부등식 $\\begin{cases}@\\\\ x@a\\end{cases}$를 만족시키는 정수 $x$가 $@$개일 때, 실수 $a$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
      args: [
        [1, -1, "\\le", 4, ">", 3],
        [2, -3, "<", 9, "\\ge", 4],
        [1, 2, "<", 5, "<", 5],
        [3, -1, "\\le", 8, "\\le", 2],
        [2, 1, "\\le", 11, ">", 5],
      ] as [p: number, q: number, r1: Rel, k: number, r2: Rel, N: number][],
      make(p: number, q: number, r1: Rel, k: number, r2: Rel, N: number) {
        const R1 = meet(
          single(flip(r1), F(-k - q, p)),
          single(r1, F(k - q, p)),
        );
        const z = ints(R1);
        need(z.length > N, "정수가 더 많아야 합니다.");
        const up = r2 === ">" || r2 === "\\ge";
        // 남는 정수와 바로 빠지는 정수
        const keep = up ? z.slice(z.length - N) : z.slice(0, N);
        const [inner, outer] = up
          ? [keep[0], keep[0] - 1]
          : [keep[N - 1], keep[N - 1] + 1];
        // x>a: outer ≤ a < inner, x≥a: outer < a ≤ inner, x<a: inner < a ≤ outer, x≤a: inner ≤ a < outer
        const lo = up ? outer : inner;
        const hi = up ? inner : outer;
        const loIn = r2 === ">" || r2 === "\\le";
        const hiIn = !loIn;
        const range = (l: number, li: boolean, h: number, hi2: boolean) =>
          regionT(
            [
              {
                lo: { v: l, t: `${l}`, in: li },
                hi: { v: h, t: `${h}`, in: hi2 },
              },
            ] as Region,
            "a",
          );
        const answer = range(lo, loIn, hi, hiIn);
        /** 정수 목록 zs 에서 같은 방법으로 N 개를 남길 때의 a 의 범위 (정수가 N 개 이하이면 없음) */
        const ansOf = (zs: readonly number[]) => {
          if (zs.length <= N) return undefined;
          const kp = up ? zs.slice(zs.length - N) : zs.slice(0, N);
          const [i2, o2] = up ? [kp[0], kp[0] - 1] : [kp[N - 1], kp[N - 1] + 1];
          return range(up ? o2 : i2, loIn, up ? i2 : o2, hiIn);
        };
        const t1 = absIneq(p, q, r1, k);
        const list = (v: readonly number[]) =>
          v.map((w) => `$${w}$`).join(", ");
        // 기준 1 의 오류: 첫째 부등식을 잘못 풀어 남기는 쪽의 정수가 달라지는 것만 쓴다(답이 우연히 같은 오류는 버린다).
        // 기준 2 의 오류: 끝점의 등호를 거꾸로 본 정수 목록이 남기는 쪽을 바꾸면 그것을, 아니면
        // 남기는 쪽 끝점에 가장 가까운 정수를 끝점 바깥의 정수로 잡은 목록을 쓴다.
        const tog = toggle(r1);
        const zt = ints(
          meet(single(flip(tog), F(-k - q, p)), single(tog, F(k - q, p))),
        );
        const zo = up ? [...z, z[z.length - 1] + 1] : [z[0] - 1, ...z];
        const byToggle = !!ansOf(zt) && ansOf(zt) !== answer;
        const slip2 = byToggle
          ? `끝점의 등호를 거꾸로 보아 정수를 ${list(zt)}로 적어 ${ansOf(zt)}를 얻었다.`
          : `${up ? "가장 큰" : "가장 작은"} 정수를 끝점 $${num(up ? F(k - q, p) : F(-k - q, p))}$ 바깥의 $${up ? z[z.length - 1] + 1 : z[0] - 1}$로 잡아 정수를 ${list(zo)}로 적어 ${ansOf(zo)}를 얻었다.`;
        need(ansOf(zo) !== answer, "기준 2 의 오류가 정답과 같습니다.");
        // 기준 1 의 오류: 첫째 부등식을 잘못 풀어 남기는 쪽의 정수가 달라지는 것만 쓴다(답이 우연히 같은 오류는 버린다).
        // 등호를 거꾸로 본 잘못은 기준 2 가 쓰면 여기서는 뺀다.
        const slip1 = directSlips(p, q, r1, k)
          .filter(
            ([r, why]) =>
              r.length === 1 &&
              r[0].lo &&
              r[0].hi &&
              !(byToggle && why.includes("등호")),
          )
          .map(([r, why]) => [ansOf(ints(r)), why, r] as const)
          .find(([a]) => a && a !== answer);
        need(!!slip1, "기준 1 의 오류가 없습니다.");
        return {
          branch: up ? "위에서부터 남김" : "아래에서부터 남김",
          slots: [t1, rs(r2), N],
          answer,
          steps: [
            `둘째 부등식 $x${rs(r2)}a$를 만족시키는 정수는 ${up ? "큰" : "작은"} 쪽에서부터 차례로 남으므로, 첫째 부등식의 해에 드는 정수 중 ${up ? "큰" : "작은"} 것부터 $${N}$개가 남아야 한다.`,
            [
              `첫째 부등식에서 ${directLines(p, q, r1, k).join(" ")}`,
              `$${t1}$를 이어 쓴 부등식으로 고쳤으나 $x$의 범위를 구하지 못했다.`,
              distanceAlt(p, q, r1, k),
              `${slip1![1]} 그러면 해는 ${regionT(slip1![2])}이고, 그 안의 정수 가운데 ${up ? "큰" : "작은"} 것부터 $${N}$개를 남겨 ${slip1![0]}를 얻었다.`,
            ],
            [
              `이 범위의 정수는 ${list(z)}이고, 남아야 할 $${N}$개는 ${list(keep)}이다.`,
              `첫째 부등식의 해는 구했으나 그 안의 정수를 모두 찾지 못했다.`,
              `해를 수직선 위에 나타내어 정수를 ${up ? "오른쪽" : "왼쪽"}부터 세어도 된다.`,
              slip2,
            ],
            [
              `$x=${inner}$는 $x${rs(r2)}a$를 만족시키고 $x=${outer}$는 만족시키지 않아야 하므로 $${inner}${rs(r2)}a$이고 $${outer}${rs(negate(r2))}a$이다. 즉 ${answer}이다.`,
              `남아야 할 정수는 찾았으나 $a$의 범위의 등호를 정하지 못했다.`,
              `$a$를 ${up ? "아래" : "위"}에서부터 옮겨 가며 남는 정수의 개수가 $${N}$이 되는 범위를 읽어도 된다.`,
              `등호를 거꾸로 붙여 ${range(lo, !loIn, hi, !hiIn)}로 썼다.`,
            ],
            `따라서 구하는 $a$의 값의 범위는 ${answer}이다.`,
          ],
        };
      },
      check([t1, r2, N]) {
        const R1 = solve([t1]);
        const z = integers(R1);
        const count = (a: Sum) =>
          integers(solve([t1, `x${r2}a`], { a })).length;
        const grid = Array.from({ length: 161 }, (_, i) => n(i - 80, 4));
        const hit = grid.filter((a) => count(a) === Number(N));
        need(hit.length > 0, "그런 a 가 없습니다.");
        const [first, last] = [hit[0], hit[hit.length - 1]];
        const edge = (a: Sum, step: Sum) =>
          Number.isInteger(size(a))
            ? { v: a, in: true }
            : { v: plus(a, step), in: false };
        const lo = edge(first, n(-1, 4));
        const hi = edge(last, n(1, 4));
        const r: Found = [{ lo, hi }];
        return res(
          writeRegion(r, "a"),
          endsOf(R1),
          [z[0], z[z.length - 1]],
          [lo.v, hi.v],
        );
      },
    }),
    spec({
      key: "bus-stop-two-distances",
      format: "서술형",
      difficulty: "심화중",
      title: "두 거리 조건을 함께 만족시키는 정류장의 위치",
      ability: "problem_solving",
      plan: "두 조건을 각각 절댓값 부등식으로 세워 범위를 나누어 풀고, 두 해의 공통부분에서 정수인 위치를 센다.",
      why: "거리의 배수 조건과 거리의 합 조건을 각각 범위를 나누어 풀어야 하고, 첫 조건의 해가 두 갈래여서 공통부분을 갈래마다 따져야 한다.",
      concepts: [3, 1],
      pre: [ABS, POINT, ABS_SPLIT],
      prompt: `직선 도로 위에서 집의 위치를 $0$, 학교의 위치를 $@$로 나타낸다(단위는 $\\mathrm{km}$). 새 정류장의 위치 $x$는 학교까지의 거리가 집까지의 거리의 $@$배 이하이고, 집과 학교까지의 거리의 합이 $@\\,\\mathrm{km}$ 이하가 되도록 정한다. 이때 $x$가 정수인 위치의 개수를 구하고, 그 과정을 서술하시오.`,
      args: [
        [6, 2, 20],
        [8, 3, 14],
        [4, 3, 12],
        [10, 4, 16],
        [5, 2, 9],
      ] as [b: number, k: number, s: number][],
      make(b: number, k: number, s: number) {
        const f1 = one(1, -b);
        const g1: Pw = { terms: [[k, 1, 0]] };
        const pc = piecesOf(breaks({ terms: [...f1.terms, ...g1.terms] }));
        const l1 = caseLines(f1, "\\le", g1, pc);
        const R1 = union(l1);
        const f2: Pw = {
          terms: [
            [1, 1, 0],
            [1, 1, -b],
          ],
        };
        const l2 = caseLines(f2, "\\le", s);
        const R2 = union(l2);
        const R = meet(R1, R2);
        const z = ints(R);
        const noLeft = meet(R1, single("\\ge", 0));
        const countWith = (r: Region) => ints(meet(r, R2)).length;
        // 기준 1 의 오류는 끝의 개수가 달라지는 것만 쓴다. x<0 을 빠뜨려도 개수가 같으면
        // 두 거리를 바꾸어 읽은 잘못(|x| ≤ k|x-b|)을 쓴다.
        const g2: Pw = { terms: [[k, 1, -b]] };
        const swapped = union(
          caseLines(
            one(1, 0),
            "\\le",
            g2,
            piecesOf(breaks({ terms: [[1, 1, 0], ...g2.terms] })),
          ),
        );
        // 0≤x<b 에서 |x-b| 를 x-b 로 둔 잘못: 그 범위 전체가 해가 된다(k≥1).
        const midSign = join(meet(R1, single("<", 0)), single("\\ge", 0));
        const slip1 = (
          [
            [
              noLeft,
              `$x<0$인 범위를 빠뜨려 첫째 조건의 해를 ${regionT(noLeft)}로만 얻고`,
            ],
            [
              midSign,
              `$0\\le x<${b}$인 범위에서 $|x-${b}|$를 $x-${b}$로 두어 이 범위 전체를 해로 보고 첫째 조건의 해를 ${regionT(midSign)}로 얻고`,
            ],
            [
              swapped,
              `학교까지의 거리와 집까지의 거리를 바꾸어 $|x|\\le ${k}|x-${b}|$로 세워 첫째 조건의 해를 ${regionT(swapped)}로 얻고`,
            ],
          ] as [Region, string][]
        )
          .map(([r, t]) => [countWith(r), t] as const)
          .find(([c]) => c !== z.length);
        need(!!slip1, "기준 1 의 오류가 정답과 같습니다.");
        const noMid = union(l2.filter((l) => l !== l2[1]));
        const either = join(R1, R2);
        const eitherN = (() => {
          try {
            return ints(either).length;
          } catch {
            return -1;
          }
        })();
        return {
          branch: R.length > 1 ? "두 갈래" : "한 갈래",
          slots: [b, k, s],
          answer: `$${z.length}$`,
          steps: [
            `정류장에서 집과 학교까지의 거리는 각각 $|x|$, $|x-${b}|$이므로 두 조건은 $|x-${b}|\\le ${k}|x|$, $|x|+|x-${b}|\\le ${s}$이다.`,
            [
              `첫째 조건에서 ${brief(f1, "\\le", g1, l1)} 따라서 첫째 조건의 해는 ${regionT(R1)}이다.`,
              `범위를 나누어 식을 세웠으나 범위마다의 해를 합치지 못했다.`,
              `학교까지의 거리가 집까지의 거리의 $${k}$배와 같아지는 두 점을 먼저 찾고, 그 바깥쪽과 안쪽을 따져 범위를 읽어도 된다.`,
              `${slip1![1]}, 공통부분의 정수를 $${slip1![0]}$개로 세었다.`,
            ],
            [
              `둘째 조건에서 ${brief(f2, "\\le", s, l2)} 따라서 둘째 조건의 해는 ${regionT(R2)}이다.`,
              `범위를 나누어 식을 세웠으나 범위마다의 해를 합치지 못했다.`,
              `집과 학교 사이의 점은 거리의 합이 $${b}$로 일정하고, 바깥으로 $1$ 갈 때마다 합이 $2$씩 늘어남을 이용해도 된다.`,
              `가운데 범위 $0\\le x<${b}$에서 좌변이 $${b}$로 일정한 것을 해가 아니라고 보아 둘째 조건의 해를 ${regionT(noMid)}로 얻었다.`,
            ],
            [
              `두 해의 공통부분은 ${regionT(R)}이고, 정수 $x$는 ${countSay(R)}개이다.`,
              `두 해는 구했으나 공통부분을 정하지 못했다.`,
              `두 해를 수직선 위에 함께 나타내어 겹치는 부분을 읽어도 된다.`,
              eitherN > 0
                ? `두 조건 중 하나만 만족시켜도 된다고 보아 ${regionT(either)}의 정수를 ${countSay(either)}개로 세었다.`
                : `두 해의 공통부분 대신 첫째 조건의 해만 보아 정수의 개수가 끝없이 많다고 했다.`,
            ],
            `따라서 $x$가 정수인 위치는 $${z.length}$개이다.`,
          ],
        };
      },
      check([b, k, s]) {
        const c1 = `|x-${b}|\\le ${k}|x|`;
        const c2 = `|x|+|x-${b}|\\le ${s}`;
        const r = solve([c1, c2]);
        return res(
          integers(r).length,
          endsOf(solve([c1])),
          endsOf(solve([c2])),
          [integers(r).length],
        );
      },
    }),
    /* ── 심화상 ─────────────────────────────────────────────────────────── */
    spec({
      key: "weighted-abs-length-k",
      format: "객관식",
      difficulty: "심화상",
      title: "계수가 다른 두 절댓값의 합에 대한 부등식의 해의 길이로 정하는 k",
      ability: "reasoning",
      plan: "좌변을 범위마다 정리해 가장 작은 값과 다른 꺾인 점에서의 값을 구하고, 해의 한쪽 끝이 두 꺾인 점 사이에 있는 경우와 바깥에 있는 경우로 나누어 해의 길이를 k로 나타낸 뒤, 얻은 k가 그 경우의 조건을 만족시키는지 확인한다.",
      why: "해의 한쪽 끝이 어느 범위에 놓이는지가 k에 따라 달라 경우를 나누어야 하고, 각 경우에서 얻은 k가 그 경우의 조건을 만족시키는지 따져 하나를 골라야 한다.",
      concepts: [1, 4],
      pre: [ABS_SPLIT, SOLVE, CHAIN],
      prompt: `부등식 $@\\le k$의 해가 $\\alpha\\le x\\le \\beta$이고 $\\beta-\\alpha=@$일 때, 상수 $k$의 값은?`,
      args: [
        [2, 1, 4, 8, false, 1],
        [2, 4, -2, 4, true, 4],
        [3, 0, 4, 9, false, 2],
        [3, 7, -1, 6, true, 3],
        [4, -2, 4, 8, true, 0],
      ] as [
        w: number,
        p: number,
        q: number,
        L: number,
        lightFirst: boolean,
        under: number,
      ][],
      make(
        w: number,
        p: number,
        q: number,
        L: number,
        lightFirst: boolean,
        under: number,
      ) {
        const heavy = [w, 1, -p] as const;
        const light = [1, 1, -q] as const;
        const f: Pw = { terms: lightFirst ? [light, heavy] : [heavy, light] };
        const D = Math.abs(q - p);
        const top = w * D;
        const dir = q > p ? 1 : -1;
        const pcs = piecesOf(breaks(f));
        const [farPc, midPc, outPc] =
          dir > 0 ? [pcs[0], pcs[1], pcs[2]] : [pcs[2], pcs[1], pcs[0]];
        const far = pieceAt(f, farPc.probe);
        const mid = pieceAt(f, midPc.probe);
        const out = pieceAt(f, outPc.probe);
        /** Ax+B=k 의 해 x=k/A-B/A 의 [k의 계수, 상수항] */
        const root = ([A, B]: [number, number]) => [F(1, A), F(-B, A)] as const;
        const lenOf = (near: [number, number]) => {
          const [n1, n0] = root(near);
          const [f1, f0] = root(far);
          return [
            fmul(F(dir), fsub(n1, f1)),
            fmul(F(dir), fsub(n0, f0)),
          ] as const;
        };
        const solveK = ([c1, c0]: readonly [Frac, Frac]) =>
          fdiv(fsub(F(L), c0), c1);
        const kMid = solveK(lenOf(mid));
        const kOut = solveK(lenOf(out));
        const midOk = fv(kMid) > D && fv(kMid) <= top;
        const outOk = fv(kOut) > top;
        need(midOk !== outOk, "한 경우만 맞아야 합니다.");
        const k = midOk ? kMid : kOut;
        need(k.d === 1, "k가 정수여야 합니다.");
        const R = solvePw(f, "\\le", fv(k));
        need(
          R.length === 1 && Math.abs(R[0].hi!.v - R[0].lo!.v - L) < 1e-9,
          "해의 길이가 맞지 않습니다.",
        );
        const endT = ([A, B]: [number, number]) => {
          const t = A > 0 ? lin(1, -B, "k") : `${B}-k`;
          return Math.abs(A) === 1 ? t : `\\dfrac{${t}}{${Math.abs(A)}}`;
        };
        const wrap = (s: string) => (s.startsWith("\\dfrac") ? s : `(${s})`);
        const lenT = (near: [number, number]) =>
          dir > 0
            ? `${endT(near)}-${wrap(endT(far))}`
            : `${endT(far)}-${wrap(endT(near))}`;
        const [nearSide, farSide] =
          dir > 0 ? ["오른쪽", "왼쪽"] : ["왼쪽", "오른쪽"];
        const condMid = `${D}<k\\le ${top}`;
        const condOut = `k>${top}`;
        const caseT = (
          near: [number, number],
          inside: boolean,
          cond: string,
          kv: Frac,
          ok: boolean,
        ) =>
          `$${cond}$이면 $x=${q}$에서의 값 $${top}$이 $k$${inside ? ` 이상이므로 해의 ${nearSide} 끝은 $x=${q}$ 또는 그보다 ${farSide}에 있고` : `보다 작으므로 해의 ${nearSide} 끝은 $x=${q}$보다 ${nearSide}에 있고`}, $${linT(...near)}=k$에서 $x=${endT(near)}$이다. $${lenT(near)}=${L}$에서 $k=${num(kv)}$이고, 이 값은 $${cond}$를 ${ok ? "만족시킨다" : "만족시키지 않는다"}.`;
        const pieceT = pcs
          .map((pc) => `$${pc.label}$일 때 $${linT(...pieceAt(f, pc.probe))}$`)
          .join(", ");
        const [other, otherNear, otherPc, otherCond] = midOk
          ? ([kOut, out, outPc, condOut] as const)
          : ([kMid, mid, midPc, condMid] as const);
        const list: [Frac, string][] = [];
        if (fv(other) > 0)
          list.push([
            other,
            `해의 ${nearSide} 끝이 $${otherPc.label}$에 있다고 보고 $${lenT(otherNear)}=${L}$에서 $k=${num(other)}$를 얻었으나, 이 값이 $${otherCond}$를 만족시키는지 확인하지 않았다.`,
          ]);
        // 해가 x=p 에 대하여 대칭이라고 잘못 보아 한쪽 끝까지의 거리를 두 배로 한 잘못.
        // 두 꺾인 점 사이에서 좌변은 (w-1)|x-p|+D, x=p 의 바깥쪽에서는 (w+1)|x-p|+D 이다.
        const twice = (m: number) => {
          const dist = m === 1 ? `k-${D}` : `\\dfrac{k-${D}}{${m}}`;
          return [dist, m === 1 ? `2(k-${D})` : `2\\times ${dist}`] as const;
        };
        const symMid = fadd(F(D), fmul(F(L), F(w - 1, 2)));
        const [midDist, midTwice] = twice(w - 1);
        list.push([
          symMid,
          `해가 $x=${p}$에 대하여 대칭이라고 보아, 두 꺾인 점 사이 범위의 식 $${linT(...mid)}=k$로 구한 $x=${p}$에서 ${nearSide} 끝까지의 거리 $${midDist}$의 $2$배를 해의 길이로 보고 $${midTwice}=${L}$에서 $k=${num(symMid)}$를 얻었다.`,
        ]);
        const symOut = fadd(F(D), fmul(F(L), F(w + 1, 2)));
        const [outDist, outTwice] = twice(w + 1);
        list.push([
          symOut,
          `해가 $x=${p}$에 대하여 대칭이라고 보아, $x=${p}$에서 ${farSide} 끝까지의 거리 $${outDist}$의 $2$배를 해의 길이로 보고 $${outTwice}=${L}$에서 $k=${num(symOut)}$를 얻었다.`,
        ]);
        list.push([
          F(L),
          `$${absT(heavy)}$의 계수 $${w}$를 빼고 $${pwT({ terms: [[1, 1, -p], light] })}\\le k$로 보아 해를 $\\dfrac{${p + q}-k}{2}\\le x\\le \\dfrac{${p + q}+k}{2}$로 두고, $\\dfrac{${p + q}+k}{2}-\\dfrac{${p + q}-k}{2}=${L}$에서 $k=${L}$를 얻었다.`,
        ]);
        const farOnly = fadd(F(D), F(L * (w + 1)));
        list.push([
          farOnly,
          `해의 길이를 $x=${p}$에서 ${farSide} 끝까지의 거리 $\\dfrac{k-${D}}{${w + 1}}$로만 보아 $\\dfrac{k-${D}}{${w + 1}}=${L}$에서 $k=${num(farOnly)}$를 얻었다.`,
        ]);
        {
          // 맞는 경우의 길이 식 c1·k+c0 에서 생기는 잘못 둘
          const near = midOk ? mid : out;
          const [n1, n0] = root(near);
          const [f1, f0] = root(far);
          const c1 = fmul(F(dir), fsub(n1, f1));
          const c0 = fmul(F(dir), fsub(n0, f0));
          // 상수항끼리의 차를 빠뜨린 잘못: c1·k=L
          const noConst = fdiv(F(L), c1);
          if (fv(c0) !== 0)
            list.push([
              noConst,
              `양 끝 $x=${endT(near)}$, $x=${endT(far)}$의 차에서 상수항끼리의 차를 빠뜨려 $k$가 든 항만 남기고 $${num(c1)}k=${L}$에서 $k=${num(noConst)}$를 얻었다.`,
            ]);
          // 빼는 끝의 분자 부호를 바꾸지 않은 잘못: k의 계수가 n1+f1 이 된다.
          const s1 = fmul(F(dir), fadd(n1, f1));
          if (fv(s1) > 0) {
            const slip = fdiv(fsub(F(L), c0), s1);
            list.push([
              slip,
              `$${lenT(near)}$에서 빼는 분수의 분자 가운데 상수항의 부호만 바꾸고 $k$의 부호는 바꾸지 않아 $${num(s1)}k${fv(c0) < 0 ? "-" : "+"}${num(F(Math.abs(c0.n), c0.d))}=${L}$로 정리하고 $k=${num(slip)}$를 얻었다.`,
            ]);
          }
          // x=p 에서 가까운 끝까지의 거리만 해의 길이로 본 잘못
          const [nk, nc] = [
            fmul(F(dir), n1),
            fsub(fmul(F(dir), n0), F(dir * p)),
          ];
          const nearOnly = fdiv(fsub(F(L), nc), nk);
          list.push([
            nearOnly,
            `해의 길이를 $x=${p}$에서 ${nearSide} 끝까지의 거리로만 보아 $${dir > 0 ? `${endT(near)}-${p < 0 ? `(${p})` : p}` : `${p}-${wrap(endT(near))}`}=${L}$에서 $k=${num(nearOnly)}$를 얻었다.`,
          ]);
        }
        return {
          branch: midOk ? "끝이 두 점 사이" : "끝이 바깥",
          slots: [pwT(f), L],
          answer: `$${num(k)}$`,
          steps: [
            `좌변을 범위를 나누어 정리하면 ${pieceT}이다.`,
            `$x=${p}$를 지나면서 좌변의 기울기가 음수에서 양수로 바뀌므로 좌변은 $x=${p}$에서 가장 작은 값 $${D}$를 가지고, $x=${q}$에서의 값은 $${w}\\times ${D}=${top}$이다. 해가 길이를 가지려면 $k>${D}$이어야 한다.`,
            `해의 ${farSide} 끝은 $${farPc.label}$에 있고 $${linT(...far)}=k$에서 $x=${endT(far)}$이다.`,
            `(i) ${caseT(mid, true, condMid, kMid, midOk)}`,
            `(ii) ${caseT(out, false, condOut, kOut, outOk)}`,
            `따라서 $k=${num(k)}$이고, 이때 해는 ${regionT(R)}이다.`,
          ],
          wrong: ordered(k, list, under),
        };
      },
      check([text, L]) {
        const hit: Sum[] = [];
        for (let i = 1; i <= 240; i++) {
          const k = n(i, 2);
          const r = solve([`${text}\\le k`], { k });
          if (
            r.length === 1 &&
            r[0].lo &&
            r[0].hi &&
            size(minus(r[0].hi.v, r[0].lo.v)) === Number(L)
          )
            hit.push(k);
        }
        need(hit.length === 1, "k가 하나가 아닙니다.");
        return res(hit[0], endsOf(solve([`${text}\\le k`], { k: hit[0] })));
      },
    }),
    spec({
      key: "warehouse-cost-integer-count",
      format: "객관식",
      difficulty: "심화상",
      title:
        "두 공장을 오가는 하루 비용이 가장 적을 때보다 정해진 만큼까지 더 드는 창고의 정수 위치",
      ability: "problem_solving",
      plan: "하루 비용을 계수가 다른 두 절댓값의 합으로 세우고, 범위마다 기울기를 보아 비용이 가장 적은 위치와 그 값을 구한 뒤, 더 드는 비용이 정해진 값 이하인 범위를 범위마다 풀어 정수를 센다.",
      why: "비용이 가장 적은 곳이 두 공장의 가운데가 아니라 더 자주 오가는 공장임을 기울기로 판단해야 하고, 그 값을 넣은 부등식을 세 범위로 나누어 풀어야 한다.",
      concepts: [3, 1],
      pre: [ABS, POINT, ABS_SPLIT],
      prompt: `직선 도로 위의 두 공장 A, B의 위치를 각각 수 $0$, $@$로 나타낸다(단위는 $\\mathrm{km}$). 도로 위의 위치 $x$에 창고를 두고 공장 A와는 하루에 $@$번, 공장 B와는 하루에 $@$번 오가며, 한 번 오갈 때마다 창고와 공장 사이의 거리 $1\\,\\mathrm{km}$당 $1$만 원의 비용이 든다. 하루 비용이 가장 적을 때보다 더 드는 비용이 $@$만 원 이하인 위치 중 $x$가 정수인 곳의 개수는?`,
      args: [
        [6, 1, 3, 10, 4],
        [8, 2, 1, 7, 0],
        [6, 2, 3, 15, 1],
        [6, 1, 2, 12, 2],
        [4, 2, 5, 10, 3],
      ] as [b: number, m: number, k: number, E: number, under: number][],
      make(b: number, m: number, k: number, E: number, under: number) {
        need(m !== k, "두 공장을 오가는 횟수가 달라야 합니다.");
        const f: Pw = {
          terms: [
            [m, 1, 0],
            [k, 1, -b],
          ],
        };
        const heavyAt = m > k ? 0 : b;
        const lo = Math.min(m, k);
        const hi = Math.max(m, k);
        const fmin = lo * b;
        const lines = caseLines(f, "\\le", fmin + E);
        const R = union(lines);
        const z = ints(R);
        const N = z.length;
        const say = (r: Region) =>
          `${regionT(r)}의 정수를 ${countSay(r)}개로 세었다`;
        const Rl = solvePw(f, "\\le", hi * b + E);
        const Ru = solvePw(f, "\\le", b + E);
        const Rs = solvePw(f, "<", fmin + E);
        const between = meet(R, meet(single("\\ge", 0), single("\\le", b)));
        const list: [number, string][] = [
          [
            ints(Rl).length,
            `비용이 가장 적은 곳을 덜 자주 오가는 공장 ${m > k ? "B" : "A"}의 위치로 보아 가장 적은 비용을 $${hi}\\times ${b}=${hi * b}$로 두고 $${pwT(f)}\\le ${hi * b + E}$를 풀어 ${say(Rl)}.`,
          ],
          [
            ints(Rs).length,
            `더 드는 비용이 $${E}$만 원보다 적은 경우만 세어 $${pwT(f)}<${fmin + E}$를 풀고 ${say(Rs)}.`,
          ],
          [
            ints(between).length,
            `두 공장 사이의 범위에서만 해를 찾아 ${say(between)}.`,
          ],
          [
            N - 1,
            `정수의 개수를 끝 수의 차로만 세어 $${z[N - 1]}-${z[0] < 0 ? `(${z[0]})` : z[0]}=${N - 1}$개로 보았다.`,
          ],
        ];
        if (Ru.length)
          list.push([
            ints(Ru).length,
            `가장 적은 비용을 두 공장 사이의 거리인 $${b}$로 보아 $${pwT(f)}\\le ${b + E}$를 풀어 ${say(Ru)}.`,
          ]);
        // 오가는 횟수를 빼고 거리의 합으로만 본 잘못
        const plain: Pw = {
          terms: [
            [1, 1, 0],
            [1, 1, -b],
          ],
        };
        const Rp = solvePw(plain, "\\le", b + E);
        list.push([
          ints(Rp).length,
          `오가는 횟수를 빼고 두 공장까지의 거리의 합만 보아 $|x|+|x-${b}|\\le ${b}+${E}$를 풀어 ${say(Rp)}.`,
        ]);
        // 가운데에서 가장 적다고 본 잘못
        const midV = F((m + k) * b, 2);
        if (midV.d === 1) {
          const Rm = solvePw(f, "\\le", fv(midV) + E);
          list.push([
            ints(Rm).length,
            `비용이 두 공장의 가운데 $x=${num(F(b, 2))}$에서 가장 적다고 보아 그 값을 $${m}\\times ${num(F(b, 2))}+${k}\\times ${num(F(b, 2))}=${num(midV)}$로 두고 $${pwT(f)}\\le ${fv(midV) + E}$를 풀어 ${say(Rm)}.`,
          ]);
        }
        // 범위마다 x의 계수로 나누지 않은 잘못
        const noDiv = lines.reduce<Region>((acc, l) => {
          const [A1, B1] = pieceAt(f, l.piece.probe);
          const C = fmin + E - B1;
          return A1
            ? join(acc, meet(linear(Math.sign(A1), "\\le", C), l.piece.region))
            : acc;
        }, []);
        list.push([
          ints(noDiv).length,
          `범위마다 부등식을 풀 때 $x$의 계수로 나누지 않아 해를 ${regionT(noDiv)}로 보고 정수를 ${countSay(noDiv)}개로 세었다.`,
        ]);
        // 세 범위 가운데 한 범위의 해를 빠뜨린 잘못
        for (const l of lines) {
          if (!l.part.length) continue;
          const rest = lines
            .filter((o) => o !== l)
            .reduce<Region>((acc, o) => join(acc, o.part), []);
          if (!rest.length) continue;
          list.push([
            ints(rest).length,
            `$${l.piece.label}$인 범위의 해를 빠뜨리고 나머지 범위의 해 ${regionT(rest)}만 합쳐 정수를 ${countSay(rest)}개로 세었다.`,
          ]);
        }
        const pcs = piecesOf(breaks(f));
        return {
          branch: m > k ? "A 쪽이 무거움" : "B 쪽이 무거움",
          slots: [b, m, k, E],
          answer: `$${N}$`,
          steps: [
            `창고에서 공장 A, B까지의 거리는 각각 $|x|$, $|x-${b}|$이므로 하루 비용은 $${pwT(f)}$(만 원)이다.`,
            `범위를 나누어 정리하면 ${pcs.map((pc) => `$${pc.label}$일 때 $${linT(...pieceAt(f, pc.probe))}$`).join(", ")}이다. $x=${heavyAt}$를 지나면서 기울기가 음수에서 양수로 바뀌므로 하루 비용은 $x=${heavyAt}$에서 가장 적고, 그 값은 $${lo}\\times ${b}=${fmin}$이다.`,
            `따라서 조건은 $${pwT(f)}\\le ${fmin}+${E}$, 곧 $${pwT(f)}\\le ${fmin + E}$이다.`,
            lines.map((l) => l.text).join(" "),
            `따라서 조건을 만족시키는 위치는 ${regionT(R)}이고, $x$가 정수인 곳은 ${countSay(R)}개이다.`,
          ],
          wrong: ordered(N, list, under),
        };
      },
      check([b, m, k, E]) {
        const w = (v: unknown) => (Number(v) === 1 ? "" : `${v}`);
        const text = `${w(m)}|x|+${w(k)}|x-${b}|`;
        let M = 0;
        while (!solve([`${text}\\le ${M}`]).length) {
          M++;
          need(M < 2000, "가장 적은 값을 찾지 못했습니다.");
        }
        const r = solve([`${text}\\le ${M + Number(E)}`]);
        return res(integers(r).length, [n(M)], endsOf(r));
      },
    }),
    spec({
      key: "nested-abs-count-to-k",
      format: "단답형",
      difficulty: "심화상",
      title:
        "절댓값 안에 절댓값이 있는 부등식의 정수인 해의 개수로 정하는 자연수 k",
      ability: "calculation",
      plan: "안쪽 절댓값을 t로 두어 t의 범위를 k로 나타내고, t의 아래 끝이 1 이상인지 0 이하인지로 나누어 정수 x의 개수를 k의 식으로 센 뒤, 주어진 개수에 맞는 경우를 고른다.",
      why: "t의 아래 끝이 0 이하로 내려가는지에 따라 개수의 식이 달라지고, t=0일 때만 x가 하나라는 점을 따로 세어야 하며, 얻은 k가 그 경우의 조건을 만족시키는지 확인해야 한다.",
      concepts: [2, 1],
      pre: [ABS, ABS_SPLIT, CHAIN],
      prompt: `부등식 $@$를 만족시키는 정수 $x$의 개수가 $@$일 때, 자연수 $k$의 값을 구하시오.`,
      args: [
        [1, 3, "<", 10],
        [-2, 2, "<", 13],
        [0, 5, "\\le", 18],
        [3, 2, "\\le", 9],
        [-1, 1, "\\le", 15],
      ] as [p: number, q: number, rel: Rel, N: number][],
      make(p: number, q: number, rel: Rel, N: number) {
        const e = lin(1, -p);
        const inner = one(1, -p);
        const st = strict(rel);
        const regionAt = (k: number): Region => {
          const up = solvePw(inner, rel, q + k);
          const c = q - k;
          const down: Region =
            c > 0
              ? solvePw(inner, flip(rel), c)
              : c === 0 && st
                ? join(single("<", F(p)), single(">", F(p)))
                : [{}];
          return meet(up, down);
        };
        const hits = Array.from({ length: 40 }, (_, i) => i + 1).filter(
          (k) => ints(regionAt(k)).length === N,
        );
        need(hits.length === 1, "k가 하나여야 합니다.");
        const k = hits[0];
        const R = regionAt(k);
        const pm = p ? `${p}\\pm t` : `\\pm t`;
        // (i) t의 아래 끝이 1 이상, (ii) 0 이하
        const cI = st ? -2 : 2;
        const cII = st ? 2 * q - 1 : 2 * q + 1;
        const kI = F(N - cI, 4);
        const kII = F(N - cII, 2);
        const okI =
          kI.d === 1 && fv(kI) >= 1 && (st ? fv(kI) <= q : fv(kI) < q);
        const okII = kII.d === 1 && fv(kII) > q;
        const okQ = !st && 4 * q + 1 === N;
        need(
          [okI, okII, okQ].filter(Boolean).length === 1,
          "한 경우만 맞아야 합니다.",
        );
        const judge = (v: Frac, ok: boolean, cond: string) =>
          v.d !== 1 || fv(v) < 1
            ? "자연수가 아니다"
            : ok
              ? `$${cond}$를 만족시킨다`
              : `$${cond}$를 만족시키지 않는다`;
        const condI = st ? `k\\le ${q}` : `k<${q}`;
        const fI = st ? `4k-2` : `4k+2`;
        const fII = `2k+${cII}`;
        // k<1 인 자연수는 없으므로 등호가 있고 q=1 이면 (i)은 k=1 하나만 따진다.
        const noI = !st && q === 1;
        need(!(noI && okI), "(i)이 비었는데 답이 (i)에 있습니다.");
        const lineI = noI
          ? `(i) $k=1$이면 $1-k=0$이므로 $t$는 $0$부터 $2$까지이고, 정수 $x$는 $1+2\\times 2=5$개이다.`
          : st
            ? `(i) $${condI}$이면 $${q}-k\\ge 0$이므로 $t$는 $${q}-k+1$부터 $${q}+k-1$까지 $2k-1$개이고 모두 $1$ 이상이므로, 정수 $x$는 $2(2k-1)=${fI}$개이다.`
            : `(i) $${condI}$이면 $${q}-k>0$이므로 $t$는 $${q}-k$부터 $${q}+k$까지 $2k+1$개이고 모두 $1$ 이상이므로, 정수 $x$는 $2(2k+1)=${fI}$개이다. $k=${q}$이면 $t$는 $0$부터 $${2 * q}$까지이므로 정수 $x$는 $1+2\\times ${2 * q}=${4 * q + 1}$개이다.`;
        const judgeI = noI
          ? `$k=1$이면 개수가 $5$로 ${okQ ? `$${N}$과 같다` : `$${N}$이 아니다`}.`
          : `(i)에서 $${fI}=${N}$이면 $k=${num(kI)}$이고 ${judge(kI, okI, condI)}.${st ? "" : ` $k=${q}$이면 개수가 $${4 * q + 1}$이므로 ${okQ ? "알맞다" : "알맞지 않다"}.`}`;
        return {
          branch: okI
            ? "아래 끝이 양수"
            : okQ
              ? "아래 끝이 0"
              : "아래 끝이 음수",
          slots: [`||${e}|-${q}|${rs(rel)}k`, N],
          answer: `$${k}$`,
          steps: [
            `$|${e}|=t$로 두면 $t$는 $0$ 이상의 정수이고, 주어진 부등식은 $|t-${q}|${rs(rel)}k$, 곧 $${q}-k${rs(rel)}t${rs(rel)}${q}+k$이다. $t=0$이면 $x=${p}$ 하나이고, $t\\ge 1$이면 $x=${pm}$로 두 개이다.`,
            lineI,
            `(ii) $k>${q}$이면 $${q}-k<0$이므로 $t$는 $0$부터 $${q}+k${st ? "-1" : ""}$까지이고, 정수 $x$는 $1+2(${q}+k${st ? "-1" : ""})=${fII}$개이다.`,
            `개수가 $${N}$이므로 ${judgeI} (ii)에서 $${fII}=${N}$이면 $k=${num(kII)}$이고 ${judge(kII, okII, `k>${q}`)}.`,
            `따라서 $k=${k}$이고, 이때 해는 ${regionT(R)}이다.`,
          ],
        };
      },
      check([text, N]) {
        const hit: number[] = [];
        for (let k = 1; k <= 40; k++)
          if (integers(solve([String(text)], { k: n(k) })).length === Number(N))
            hit.push(k);
        need(hit.length === 1, "k가 하나가 아닙니다.");
        return res(hit[0], endsOf(solve([String(text)], { k: n(hit[0]) })));
      },
    }),
    spec({
      key: "abs-ratio-solution-sum",
      format: "단답형",
      difficulty: "심화상",
      title: "|x-a|와 |x-b|의 몇 배를 견준 부등식의 해로 정하는 a+b",
      ability: "understanding",
      plan: "두 절댓값이 같아지는 두 점을 a, b로 나타내고, 해가 그 두 점의 바깥쪽인지 사이인지를 계수의 크기로 판단한 뒤, 두 점과 주어진 끝점을 짝짓는 두 경우에서 a, b를 구해 a+b를 견준다.",
      why: "해의 모양을 계수로 먼저 판단해야 하고, 두 점 가운데 어느 것이 작은 끝인지가 a, b의 크기에 따라 달라 두 경우를 모두 따져야 한다.",
      concepts: [4, 1],
      pre: [ABS, ABS_EQ, ABS_SPLIT],
      prompt: [
        `부등식 $|x-a|@|x-b|$의 해가 $x@$ 또는 $x@$일 때, 가능한 $a+b$의 값 중 가장 작은 값을 구하시오. (단, $a$, $b$는 상수이다.)`,
        `부등식 $|x-a|@|x-b|$의 해가 $@x@$일 때, 가능한 $a+b$의 값 중 가장 작은 값을 구하시오. (단, $a$, $b$는 상수이다.)`,
      ],
      args: [
        [2, "\\le", -1, 3],
        [3, "<", -2, 4],
        [2, "\\ge", 1, 9],
        [3, ">", 0, 3],
        [4, "\\le", 1, 9],
      ] as [m: number, rel: Rel, s: number, t: number][],
      make(m: number, rel: Rel, s: number, t: number) {
        const outside = rel === "<" || rel === "\\le";
        const pairOf = (sg: number) => {
          const b = fdiv(F(t * (1 + sg * m) - s * (1 - sg * m)), F(2 * sg * m));
          const a = fadd(F(s * (1 - sg * m)), fmul(F(sg * m), b));
          return [a, b] as const;
        };
        const [a1, b1] = pairOf(1);
        const [a2, b2] = pairOf(-1);
        need(
          [a1, b1, a2, b2].every((v) => v.d === 1),
          "a, b가 정수여야 합니다.",
        );
        const want = regionT(
          outside
            ? [{ hi: end(s, !strict(rel)) }, { lo: end(t, !strict(rel)) }]
            : [{ lo: end(s, !strict(rel)), hi: end(t, !strict(rel)) }],
        );
        for (const [a, b] of [
          [a1, b1],
          [a2, b2],
        ])
          need(
            regionT(
              solvePw({ terms: [[1, 1, -fv(a)]] }, rel, {
                terms: [[m, 1, -fv(b)]],
              }),
            ) === want,
            "해가 주어진 것과 다릅니다.",
          );
        const s1 = fadd(a1, b1);
        const s2 = fadd(a2, b2);
        const low = fv(s1) < fv(s2) ? s1 : s2;
        const x1 = m === 2 ? `2b-a` : `\\dfrac{${m}b-a}{${m - 1}}`;
        const x2 = `\\dfrac{a+${m}b}{${m + 1}}`;
        const pair = (a: Frac, b: Frac, sum: Frac) =>
          `$a=${num(a)}$, $b=${num(b)}$이고, $a+b=${num(sum)}$이다`;
        return {
          branch: outside ? "해가 바깥쪽" : "해가 사이",
          form: outside ? 0 : 1,
          slots: outside
            ? [`${rs(rel)}${m}`, `${rs(rel)}${s}`, `${rs(flip(rel))}${t}`]
            : [
                `${rs(rel)}${m}`,
                `${s}${rs(flip(rel))}`,
                `${rs(flip(rel))}${t}`,
              ],
          answer: `$${num(low)}$`,
          steps: [
            `$|x-a|=${m}|x-b|$이면 $x-a=${m}(x-b)$ 또는 $x-a=-${m}(x-b)$이므로 $x=${x1}$ 또는 $x=${x2}$이다.`,
            `$x$가 두 점에서 멀어질수록 $${m}|x-b|$가 $|x-a|$보다 빨리 커지므로, 부등식의 해는 이 두 점의 ${outside ? "바깥쪽" : "사이"}이다. 따라서 이 두 점은 $${s}$와 $${t}$이다.`,
            `(i) $${x1}=${s}$, $${x2}=${t}$이면 두 식을 연립하여 ${pair(a1, b1, s1)}.`,
            `(ii) $${x1}=${t}$, $${x2}=${s}$이면 두 식을 연립하여 ${pair(a2, b2, s2)}.`,
            `두 경우 모두 해가 주어진 것과 같으므로, 가능한 $a+b$의 값 중 가장 작은 값은 $${num(low)}$이다.`,
          ],
        };
      },
      check(slots, form) {
        const [mr, e1, e2] = slots.map(String);
        const m = Number(mr.match(/-?\d+$/)![0]);
        const rel = mr.replace(/\s*-?\d+$/, "");
        const s = Number(e1.match(/-?\d+/)![0]);
        const t = Number(e2.match(/-?\d+/)![0]);
        const inc = !/^[<>]/.test(rel);
        const found: [Sum, Sum][] = [];
        for (const sg of [1, -1]) {
          const b = n(sg * (t * (1 + sg * m) - s * (1 - sg * m)), 2 * m);
          const a = plus(n(s * (1 - sg * m)), times(n(sg * m), b));
          const r = solve([`|x-a|${mr}|x-b|`], { a, b });
          const fits = form
            ? r.length === 1 &&
              !!r[0].lo &&
              !!r[0].hi &&
              size(r[0].lo.v) === s &&
              size(r[0].hi.v) === t &&
              r[0].lo.in === inc &&
              r[0].hi.in === inc
            : r.length === 2 &&
              !r[0].lo &&
              !r[1].hi &&
              size(r[0].hi!.v) === s &&
              size(r[1].lo!.v) === t &&
              r[0].hi!.in === inc &&
              r[1].lo!.in === inc;
          if (fits) found.push([a, b]);
        }
        need(found.length > 0, "맞는 a, b가 없습니다.");
        const sums = found.map(([a, b]) => plus(a, b));
        const low = sums.reduce((x, y) => (size(y) < size(x) ? y : x));
        return res(low, ...found.map((p) => [...p]));
      },
    }),
    spec({
      key: "abs-below-line-k-range",
      format: "서술형",
      difficulty: "심화상",
      title: "두 절댓값의 합이 kx 이하가 되는 x가 있도록 하는 k의 범위",
      ability: "reasoning",
      plan: "x=0에서는 성립하지 않음을 확인하고, x>0과 x<0으로 나누어 양변을 x로 나눈 뒤, 좌변을 x로 나눈 값이 범위마다 어떻게 변하는지 보아 그 값이 갖는 가장 작은 값(가장 큰 값)과 가지지 못하는 경계를 가려 k의 범위를 정한다.",
      why: "x의 부호에 따라 나눌 때 부등호의 방향이 바뀌고, 경계의 값을 꺾인 점에서 실제로 갖는지 가까워지기만 하는지에 따라 등호가 갈린다.",
      concepts: [1],
      pre: [ABS_SPLIT, SOLVE, BY_NEGATIVE],
      prompt: `부등식 $@$를 만족시키는 실수 $x$가 존재하도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
      args: [
        [1, 1, 1, -2, "\\le"],
        [2, -1, 1, 3, "\\le"],
        [1, -1, 1, -4, "<"],
        [3, 2, 1, -2, "\\le"],
        [1, 3, 2, -3, "<"],
      ] as [w1: number, c1: number, w2: number, c2: number, rel: Rel][],
      make(w1: number, c1: number, w2: number, c2: number, rel: Rel) {
        const f: Pw = {
          terms: [
            [w1, 1, c1],
            [w2, 1, c2],
          ],
        };
        const st = strict(rel);
        const bs = breaks(f);
        need(
          bs.every((b) => b.n !== 0),
          "꺾인 점이 원점이면 안 됩니다.",
        );
        const value = (x: Frac) => {
          const [A, B] = pieceAt(f, x);
          return fadd(fmul(F(A), x), F(B));
        };
        const f0 = fv(value(F(0)));
        const slopeR = pieceAt(f, fadd(bs[bs.length - 1], F(1)))[0];
        const slopeL = pieceAt(f, fsub(bs[0], F(1)))[0];
        const ratio = (b: Frac) => fdiv(value(b), b);
        const pos = bs.filter((b) => fv(b) > 0);
        const neg = bs.filter((b) => fv(b) < 0);
        const bestR = pos.reduce<Frac | null>(
          (m, b) => (!m || fv(ratio(b)) < fv(ratio(m)) ? b : m),
          null,
        );
        const bestL = neg.reduce<Frac | null>(
          (m, b) => (!m || fv(ratio(b)) > fv(ratio(m)) ? b : m),
          null,
        );
        const rAt = !!bestR && fv(ratio(bestR)) <= slopeR;
        const lAt = !!bestL && fv(ratio(bestL)) >= slopeL;
        const rV = rAt ? ratio(bestR!) : F(slopeR);
        const lV = lAt ? ratio(bestL!) : F(slopeL);
        need(fv(lV) < 0 && fv(rV) > 0, "두 경계의 부호가 맞지 않습니다.");
        const rIn = rAt && !st;
        const lIn = lAt && !st;
        const ans: Region = [{ hi: end(lV, lIn) }, { lo: end(rV, rIn) }];
        const answer = regionT(ans, "k");
        const pcs = piecesOf(bs);
        const hT = (A: number, B: number) => {
          const frac = `\\dfrac{${Math.abs(B)}}{x}`;
          if (!B) return `${A}`;
          if (!A) return B > 0 ? frac : `-${frac}`;
          return `${A}${B > 0 ? "+" : "-"}${frac}`;
        };
        const sidePieces = (sign: 1 | -1) =>
          pcs.flatMap((pc) => {
            const part = meet(pc.region, single(sign > 0 ? ">" : "<", 0));
            return part.length ? [[part, pieceAt(f, pc.probe)] as const] : [];
          });
        const sideT = (sign: 1 | -1) =>
          sidePieces(sign)
            .map(([part, [A, B]]) => `${regionT(part)}에서 $${hT(A, B)}$`)
            .join(", ");
        // 조각마다 x로 나눈 분수의 분자 부호로 증감을 읽는다(분자가 0인 조각은 일정).
        const flat = [...sidePieces(1), ...sidePieces(-1)].some(
          ([, [, B]]) => !B,
        );
        const moveT = `각 조각은 분자가 양수이면 감소하고 음수이면 증가${flat ? "하고, 분수가 없는 조각은 일정하다" : "한다"}.`;
        const geRel: Rel = st ? ">" : "\\ge";
        const leRel: Rel = st ? "<" : "\\le";
        /**
         * 끝 조각에서 해가 있는 것과 없는 것을 일차부등식으로 보인다. 끝 조각의 좌변은 Ax+B 이고
         * Ax+B (rel) kx 는 (k-A)x (≥ 또는 >) B 이다.
         */
        const tail = (side: 1 | -1) => {
          const b = side > 0 ? bs[bs.length - 1] : bs[0];
          const [A, B] = pieceAt(f, side > 0 ? fadd(b, F(1)) : fsub(b, F(1)));
          const dom = side > 0 ? `x\\ge ${num(b)}` : `x\\le ${num(b)}`;
          const kA = `(k${A < 0 ? "+" : "-"}${Math.abs(A)})x${rs(geRel)}${B}`;
          const fr = `\\dfrac{${B}}{k${A < 0 ? "+" : "-"}${Math.abs(A)}}`;
          // 끝 조각의 일차부등식은 그 조각에서만, «늘 A보다 크다(작다)»는 x 의 부호가 같은 쪽에서만 참이다.
          return side > 0
            ? `$${dom}$에서 주어진 부등식은 $${kA}$이므로 $k>${A}$이면 $${dom}$, $x${rs(geRel)}${fr}$인 해가 있고, $x>0$에서 좌변을 $x$로 나눈 값 $g(x)$는 늘 $${A}$보다 크`
            : `$${dom}$에서 주어진 부등식은 $${kA}$이므로 $k<${A}$이면 $${dom}$, $x${rs(st ? "<" : "\\le")}${fr}$인 해가 있고, $x<0$에서 좌변을 $x$로 나눈 값 $g(x)$는 늘 $${A}$보다 작으`;
        };
        const rSay = rAt
          ? `$x>0$에서 좌변을 $x$로 나눈 값 $g(x)$는 $x=${num(bestR!)}$일 때 가장 작은 값 $${num(rV)}$를 가지므로 $x>0$인 해가 있으려면 $k${rs(rIn ? geRel : ">")}${num(rV)}$이다.`
          : `${tail(1)}므로 $x>0$인 해가 있으려면 $k>${slopeR}$이다.`;
        const lSay = lAt
          ? `$x<0$에서 좌변을 $x$로 나눈 값 $g(x)$는 $x=${num(bestL!)}$일 때 가장 큰 값 $${num(lV)}$를 가지므로 $x<0$인 해가 있으려면 $k${rs(lIn ? leRel : "<")}${num(lV)}$이다.`
          : `${tail(-1)}므로 $x<0$인 해가 있으려면 $k<${slopeL}$이다.`;
        // 등호가 있으면 직선이 그래프와 만나는 점도 해이고, 없으면 직선이 그래프보다 위에 있는 점만 해이다.
        const lineAlt = (side: string, got: string) =>
          `${side}에서 직선 $y=kx$가 좌변의 그래프${st ? "보다 위에 있는" : "와 만나거나 그래프보다 위에 있는"} 부분이 있을 조건을 그래프로 구해도 ${got}를 얻는다.`;
        const rWrong = rAt
          ? st
            ? `$x=${num(bestR!)}$에서도 해가 있다고 보아 $k\\ge ${num(rV)}$로 썼다.`
            : `등호를 빼 $k>${num(rV)}$로 썼다.`
          : `$k=${slopeR}$일 때도 해가 있다고 보아 $k\\ge ${slopeR}$로 썼다.`;
        const lWrong = lAt
          ? st
            ? `$x=${num(bestL!)}$에서도 해가 있다고 보아 $k\\le ${num(lV)}$로 썼다.`
            : `등호를 빼 $k<${num(lV)}$로 썼다.`
          : `$k=${slopeL}$일 때도 해가 있다고 보아 $k\\le ${slopeL}$로 썼다.`;
        return {
          branch: `${rAt ? "오른쪽은 꺾인 점" : "오른쪽은 기울기"} · ${lAt ? "왼쪽은 꺾인 점" : "왼쪽은 기울기"}`,
          slots: [`${pwT(f)}${rs(rel)}kx`],
          answer,
          steps: [
            `좌변은 ${pcs.map((pc) => `$${pc.label}$일 때 $${linT(...pieceAt(f, pc.probe))}$`).join(", ")}이다. 좌변을 $x$로 나눈 값을 $g(x)$라 하면, 양변을 $x$로 나누어 $x>0$이면 $g(x)$가 $k$${st ? "보다 작아야" : " 이하여야"} 하고, $x<0$이면 $k$${st ? "보다 커야" : " 이상이어야"} 한다. $g(x)$는 ${sideT(1)}이고, ${sideT(-1)}이다. ${moveT}`,
            [
              rSay,
              `$x>0$에서 $x$로 나눈 식은 세웠으나 $k$의 범위를 정하지 못했다.`,
              lineAlt(
                "$x>0$",
                `$k${rs(rAt ? (rIn ? geRel : ">") : ">")}${rAt ? num(rV) : slopeR}$`,
              ),
              rWrong,
            ],
            [
              lSay,
              `$x<0$에서 부등호의 방향은 바꾸었으나 $k$의 범위를 정하지 못했다.`,
              lineAlt(
                "$x<0$",
                `$k${rs(lAt ? (lIn ? leRel : "<") : "<")}${lAt ? num(lV) : slopeL}$`,
              ),
              lWrong,
            ],
            [
              `$x=0$이면 좌변 $${f0}$이 우변 $0$보다 커 해가 아니므로 두 경우를 합친 ${answer}이다.`,
              `두 경우의 범위는 각각 구했으나 하나로 합치지 못했다.`,
              `두 경우의 범위를 수직선 위에 함께 나타내어 합쳐도 된다.`,
              `두 경우의 범위의 공통부분을 잡아 해가 존재하는 $k$가 없다고 했다.`,
            ],
            `따라서 구하는 $k$의 값의 범위는 ${answer}이다.`,
          ],
        };
      },
      check([text]) {
        const ok = (k: Sum) => solve([String(text)], { k }).length > 0;
        const grid = Array.from({ length: 241 }, (_, i) => n(i - 120, 12));
        const hits = grid.map(ok);
        need(hits[0] && hits[240], "양 끝의 k에서 해가 있어야 합니다.");
        let i = 0;
        while (hits[i + 1]) i++;
        let j = 240;
        while (hits[j - 1]) j--;
        need(
          i + 1 < j && hits.slice(i + 1, j).every((h) => !h),
          "해가 없는 k가 한 구간이어야 합니다.",
        );
        const half = n(1, 24);
        const L = ok(plus(grid[i], half))
          ? { v: grid[i + 1], in: false }
          : { v: grid[i], in: true };
        const R = ok(minus(grid[j], half))
          ? { v: grid[j - 1], in: false }
          : { v: grid[j], in: true };
        return res(
          writeRegion([{ hi: L }, { lo: R }], "k"),
          [R.v],
          [L.v],
          [L.v, R.v],
        );
      },
    }),
    spec({
      key: "turnaround-point-distance-time",
      format: "서술형",
      difficulty: "심화상",
      title: "되돌아오는 점과 움직이는 점 사이의 거리가 정해진 값 이하인 시간",
      ability: "problem_solving",
      plan: "되돌아오기 전과 뒤로 나누어 점 P의 좌표를 t의 식으로 나타내고, 범위마다 두 점 사이의 거리에 대한 절댓값 부등식을 풀어 그 시간의 범위와의 공통부분을 구한 뒤, 시간의 길이를 더한다.",
      why: "점 P가 되돌아오는 때를 기준으로 경우를 나누어야 하고, 범위마다 푼 해를 시간의 범위로 잘라 합쳐야 한다.",
      concepts: [3, 1],
      pre: [ABS, POINT, ABS_SPLIT],
      prompt: `수직선의 원점을 출발한 점 $\\mathrm{P}$는 양의 방향으로 매초 $@$의 빠르기로 가다가 좌표가 $@$인 점에서 곧바로 같은 빠르기로 되돌아와 원점에서 멈춘다. 동시에 출발한 점 $\\mathrm{Q}$의 $t$초 후의 좌표는 $@$이다. 점 $\\mathrm{P}$가 움직이는 동안 두 점 사이의 거리가 $@$ 이하인 시간은 모두 몇 초인지 구하고, 그 과정을 서술하시오.`,
      args: [
        [3, 18, 6, 1, 2],
        [2, 16, 3, 1, 1],
        [4, 20, 2, 2, 4],
        [2, 12, 20, -2, 4],
        [3, 15, 12, 1, 4],
      ] as [u: number, L: number, c: number, v: number, d: number][],
      make(u: number, L: number, c: number, v: number, d: number) {
        const T = L / u;
        need(Number.isInteger(T), "되돌아오는 시각이 정수여야 합니다.");
        const qT = `${c}${v > 0 ? "+" : "-"}${Math.abs(v) === 1 ? "" : Math.abs(v)}t`;
        const pT1 = cx(u, "t");
        const pT2 = `${2 * L}-${u === 1 ? "" : u}t`;
        const absSol = (A: number, B: number, r: Rel = "\\le"): Region =>
          A ? solvePw(one(A, B), r, d) : holdsT(Math.abs(B), r, d) ? [{}] : [];
        const dom1 = meet(single("\\ge", 0), single("<", T));
        const dom2 = meet(single("\\ge", T), single("\\le", 2 * T));
        const [A1, B1] = [u - v, -c];
        const [A2, B2] = [-(u + v), 2 * L - c];
        const raw1 = absSol(A1, B1);
        const raw2 = absSol(A2, B2);
        const R1 = meet(raw1, dom1);
        const R2 = meet(raw2, dom2);
        need(
          R1.length > 0 && R2.length > 0,
          "두 범위 모두 해가 있어야 합니다.",
        );
        const all = join(R1, R2);
        const lenOf = (r: Region) =>
          r.reduce((s, iv) => fadd(s, fsub(toF(iv.hi!), toF(iv.lo!))), F(0));
        const total = lenOf(all);
        // 아래 끝이 0 인 조각은 길이를 위 끝 그대로 쓴다.
        const lenT = (iv: (typeof all)[number]) =>
          iv.lo!.t === "0" ? iv.hi!.t : `${iv.hi!.t}-${paren(iv.lo!.t)}`;
        const lensT =
          all.length === 1
            ? lenT(all[0])
            : all
                .map((iv) => (iv.lo!.t === "0" ? lenT(iv) : `(${lenT(iv)})`))
                .join("+");
        const caseT = (
          A0: number,
          B0: number,
          dom: string,
          raw: Region,
          R: Region,
        ) => {
          // |At+B| 는 t 의 계수가 양수인 꼴로 쓴다.
          const [A, B] = A0 < 0 ? [-A0, -B0] : [A0, B0];
          const e = lin(A, B, "t");
          const head = `$${dom}$일 때 두 점 사이의 거리는 `;
          if (!A)
            return `${head}$|${B}|=${Math.abs(B)}$로 일정하고 $${Math.abs(B)}\\le ${d}$이므로 ${regionT(R, "t")}가 모두 알맞다.`;
          const same = regionT(raw, "t") === regionT(R, "t");
          return `${head}$|${e}|$이고, $|${e}|\\le ${d}$에서 ${regionT(raw, "t")}${same ? `이며 모두 $${dom}$에 든다` : `이므로 $${dom}$와의 공통부분은 ${regionT(R, "t")}이다`}.`;
        };
        const domT1 = `0\\le t<${T}`;
        const domT2 = `${T}\\le t\\le ${2 * T}`;
        const betweenT = (dom: string) =>
          `두 점의 좌표의 차가 $${d}$, $-${d}$가 되는 시각을 먼저 구하고, 그 사이의 시각 가운데 $${dom}$에 드는 것을 택해도 된다.`;
        const partOf = (A: number, B: number, dom: string) =>
          A
            ? `$${dom}$에서 두 점 사이의 거리를 절댓값으로 나타내었으나 부등식을 풀지 못했다.`
            : `$${dom}$에서 두 점 사이의 거리가 $${Math.abs(B)}$로 일정함은 구했으나 조건을 만족시키는지 판단하지 못했다.`;
        /**
         * 한 범위의 흔한 오류. 그 범위의 해를 잘못 쓴 채로 다른 범위의 해와 합친 시간이 정답과 같으면
         * (우연히 같은 오류) 다음 오류를 쓴다.
         */
        const caseErr = (
          A: number,
          B: number,
          dom: Region,
          domT: string,
          raw: Region,
          R: Region,
          other: Region,
        ) => {
          const wrongs: [Region, string][] = [];
          if (
            regionT(raw, "t") !== regionT(R, "t") &&
            raw.every((iv) => iv.lo && iv.hi)
          )
            wrongs.push([
              raw,
              `$${domT}$와의 공통부분을 잡지 않아 ${regionT(raw, "t")}로 쓰고`,
            ]);
          const over = meet(absSol(A, B, ">"), dom);
          wrongs.push([
            over,
            over.length
              ? `거리가 $${d}$보다 큰 때를 구해 ${regionT(over, "t")}로 쓰고`
              : `거리가 $${d}$보다 큰 때를 구해 $${domT}$에서는 해가 없다고 보고`,
          ]);
          const pick = wrongs
            .map(([r, t]) => [lenOf(join(r, other)), t] as const)
            .find(([v]) => num(v) !== num(total));
          need(!!pick, "범위의 오류가 정답과 같습니다.");
          return `${pick![1]}, 시간을 모두 $${num(pick![0])}$초로 구했다.`;
        };
        const stay = meet(
          absSol(A1, B1),
          meet(single("\\ge", 0), single("\\le", 2 * T)),
        );
        need(
          num(lenOf(stay)) !== num(total),
          "되돌아오지 않는 잘못이 정답을 내면 안 됩니다.",
        );
        return {
          branch: all.length > 1 ? "두 구간" : "한 구간",
          slots: [u, L, qT, d],
          answer: `$${num(total)}$`,
          steps: [
            [
              `점 P는 $${T}$초 후에 되돌아와 $${2 * T}$초 후에 멈추므로, 좌표는 $${domT1}$일 때 $${pT1}$, $${domT2}$일 때 $${pT2}$이다.`,
              `되돌아오기 전 점 P의 좌표는 $t$의 식으로 나타내었으나 되돌아온 뒤의 좌표를 나타내지 못했다.`,
              `점 P의 좌표를 $${L}-|${lin(u, -L, "t")}|$로 한 식에 나타내어 풀어도 된다.`,
              `되돌아온 뒤에도 점 P의 좌표를 $${pT1}$로 두어 거리가 $${d}$ 이하인 시간을 ${regionT(stay, "t")}로 얻었다.`,
            ],
            [
              caseT(A1, B1, domT1, raw1, R1),
              partOf(A1, B1, domT1),
              A1
                ? betweenT(domT1)
                : `두 점이 같은 빠르기로 같은 방향으로 움직여 거리가 $${Math.abs(B1)}$로 바뀌지 않음을 이용해도 된다.`,
              caseErr(A1, B1, dom1, domT1, raw1, R1, R2),
            ],
            [
              caseT(A2, B2, domT2, raw2, R2),
              partOf(A2, B2, domT2),
              A2
                ? betweenT(domT2)
                : `$t=${T}$일 때 두 점 사이의 거리가 $${Math.abs(B2)}$이고, 그 뒤로는 두 점이 같은 빠르기로 같은 방향으로 움직여 거리가 바뀌지 않음을 이용해도 된다.`,
              caseErr(A2, B2, dom2, domT2, raw2, R2, R1),
            ],
            `두 범위에서 구한 시각을 합치면 두 점 사이의 거리가 $${d}$ 이하인 때는 ${regionT(all, "t")}이다.`,
            `따라서 그 시간은 모두 $${lensT}=${num(total)}$(초)이다.`,
          ],
        };
      },
      check([u, L, Q, d]) {
        const T = Number(L) / Number(u);
        const q = String(Q).replace(/t/g, "x");
        // 되돌아오기 전에는 P=ux, 뒤에는 P=2L-ux 이다(발문의 움직임을 그대로 읽는다).
        const r1 = solve([`|${u}x-(${q})|\\le ${d}`, `x\\ge 0`, `x<${T}`]);
        const r2 = solve([
          `|${2 * Number(L)}-${u}x-(${q})|\\le ${d}`,
          `x\\ge ${T}`,
          `x\\le ${2 * T}`,
        ]);
        const len = [...r1, ...r2].reduce(
          (s, iv) => plus(s, minus(iv.hi!.v, iv.lo!.v)),
          n(0),
        );
        return res(len, [n(T), n(2 * T)], endsOf(r1), endsOf(r2));
      },
    }),
  ],
};
/**
 * 범위마다 정리한 식만 적는 짧은 풀이(절댓값을 벗기는 부호는 적지 않는다).
 * «$x<0$일 때 $-2x+6\le 20$에서 $x\ge -7$이므로 $-7\le x<0$이다.» 꼴. 범위와 해는 `lines` 의 것을 쓴다.
 */
function brief(
  f: Pw,
  rel: Rel,
  g: Pw | number,
  lines: readonly CaseLine[],
): string {
  const G: Pw = typeof g === "number" ? { terms: [], c: g } : g;
  return lines
    .map(({ piece, part }) => {
      const [A1, B1] = pieceAt(f, piece.probe);
      const [A2, B2] = pieceAt(G, piece.probe);
      const [A, C] = [A1 - A2, B2 - B1];
      const head = `$${piece.label}$일 때 `;
      if (!A)
        return part.length
          ? `${head}$${linT(A1, B1)}${rs(rel)}${linT(A2, B2)}$는 항상 성립하므로 ${regionT(part)}가 모두 해이다.`
          : `${head}좌변에서 우변을 뺀 값이 $${B1 - B2}$로 일정하여 해가 없다.`;
      const sol = regionT(linear(A, rel, C));
      const eqT = `${head}$${linT(A1, B1)}${rs(rel)}${linT(A2, B2)}$에서`;
      if (regionT(part) === sol) return `${eqT} ${sol}이다.`;
      return `${eqT} ${sol}이므로 ${part.length ? `${regionT(part)}이다` : "해가 없다"}.`;
    })
    .join(" ");
}
/** 끝점의 값을 분수로 */
function toF(e: { v: number; t: string }): Frac {
  for (let d = 1; d <= 120; d++) {
    const v = e.v * d;
    if (Math.abs(v - Math.round(v)) < 1e-9) return F(Math.round(v), d);
  }
  throw Error(`분수로 바꿀 수 없습니다: ${e.t}`);
}
const paren = (t: string) => (t.startsWith("-") ? `(${t})` : t);
const holdsT = (v: number, r: Rel, d: number) =>
  r === "\\le" ? v <= d : r === "<" ? v < d : r === "\\ge" ? v >= d : v > d;
void ABS_EQ;
void SYSTEM;
void apart;
