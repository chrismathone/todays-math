/**
 * HC10227 절댓값(가우스) 기호를 포함한 이차부등식.
 *
 * 중심은 절댓값이다. |x|를 한 문자로 놓거나, 절댓값 안의 식의 부호로 범위를 나누거나, |이차식|을 상수 · 일차식과
 * 견주어 이차부등식으로 바꾼다. [x](x보다 크지 않은 최대의 정수)는 발문에서 뜻을 밝히고, [x]를 한 문자로 보아
 * 이차부등식을 푼 뒤 정수의 범위를 x의 범위로 바꾸는 데까지만 쓴다. x와 [x]가 섞인 식, x-[x]는 쓰지 않는다.
 * 해의 조건 · 모든 실수에서 성립(HC10228), 제한된 범위(HC10229), 연립이차부등식의 절차(HC10230)는 핵심에 두지 않는다.
 */
import {
  E,
  coef,
  eq,
  minus,
  n,
  need,
  only,
  plus,
  put,
  res,
  same,
  times,
  type Sum,
} from "../../check";
import { withGraph } from "../../graph";
import { spec, type HighLessonSpecs, type Marked } from "../../spec";
import { write } from "../equations/check";
import {
  inside as inRegion,
  integers,
  realRoots,
  sign,
  size,
  solve,
  writeRegion,
  type Region as Found,
} from "./check";
import { coeffs, endsOf, factT, plotX, qT, signed } from "./i26";
import {
  F,
  NONE,
  end,
  expr,
  fv,
  ints,
  join,
  meet,
  ordered,
  regionT,
  rs,
  single,
  strict,
  t as numT,
  texts,
  toggle,
  type End,
  type Region,
  type Rel,
} from "./kit";

const FACTOR = "m3-03-01-c5";
const ABS_MEAN = "m1-02-02-c1";
const ABS_SPLIT = "h1-02-25-c1";
const ABS_FORM = "h1-02-25-c2";
const QSOLVE = "h1-02-26-c1";
const QDISC = "h1-02-26-c3";
const X_CUT = "m3-04-02-c4";

/* ── 발문의 부등식 틀 — 식의 꼴을 발문에 드러내어 유형마다 발문의 뼈대가 갈린다 ── */

const T_LETTER = "x^2@|x|@";
const T_OUTER = "|x^2@|@";
const T_X_ABS = "x|x@|@";
const T_VS_ABS = "|x^2@|@|@|";
const T_SUM_ABS = "|x^2@|+|x^2@|@";
const T_BAND = "|x^2-@|@";
const T_SHIFT = "x^2@|x@|@";
const T_COMMON = "|x^2@x|@|x|";
const T_SQ_ABS = "x^2@|x^2@|@";
const T_ROOT = "x^2@\\sqrt{x^2@}";

/** gauss-abs-letter 의 발문마다 묻는 값: 끝 [α, β, γ, δ] 의 두 번째와 셈 */
const GAUSS_ABS_ASK: readonly (readonly [number, number, "*" | "+"])[] = [
  [0, 1, "*"],
  [1, 3, "*"],
  [0, 2, "*"],
  [1, 3, "+"],
  [2, 3, "*"],
];

const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** 부등식의 글을 틀의 @ 자리마다 잘라 자리 글로 */
function holes(tpl: string, text: string): string[] {
  const m = new RegExp(`^${tpl.split("@").map(escRe).join("(.+?)")}$`).exec(
    text,
  );
  need(!!m, `부등식이 발문의 틀에 맞지 않습니다. ${text}`);
  return m!.slice(1);
}
/** 자리 글을 틀에 넣어 부등식의 글로 */
function fillT(tpl: string, slots: readonly string[]): string {
  const parts = tpl.split("@");
  need(slots.length === parts.length - 1, "자리의 수가 틀과 맞지 않습니다.");
  return parts.map((p, i) => (i ? slots[i - 1] : "") + p).join("");
}

/* ── 저작 쪽 도구 ─────────────────────────────────────────────────────────── */

/** 부등호를 반대 방향으로 (등호는 그대로) */
const turn = (r: Rel): Rel =>
  r === "<" ? ">" : r === ">" ? "<" : r === "\\le" ? "\\ge" : "\\le";
const above = (r: Rel) => r === ">" || r === "\\ge";
/** 수 v 가 범위 R 에 드는가 */
const within = (R: Region, v: number) =>
  R.some(
    ({ lo, hi }) =>
      (!lo || v > lo.v || (lo.in && v === lo.v)) &&
      (!hi || v < hi.v || (hi.in && v === hi.v)),
  );
/** 이차항의 계수가 1이고 두 근이 p ≤ q 인 이차식 (rel) 0 의 해 */
function monic(p: number, q: number, rel: Rel): Region {
  const eq0 = !strict(rel);
  if (p === q) {
    if (above(rel))
      return eq0 ? [{}] : [{ hi: end(p, false) }, { lo: end(p, false) }];
    return eq0 ? [{ lo: end(p, true), hi: end(p, true) }] : NONE;
  }
  return above(rel)
    ? join(single(eq0 ? "\\le" : "<", p), single(eq0 ? "\\ge" : ">", q))
    : meet(single(eq0 ? "\\ge" : ">", p), single(eq0 ? "\\le" : "<", q));
}
/** (x-p)(x-q) 의 글. 문자를 바꿀 수 있다. */
const factor = (p: number, q: number, letter = "x") =>
  factT(1, F(p), F(q)).replace(/x/g, letter);
/** x^2+bx+c 의 글 */
const quad = (b: number, c: number, letter = "x") => expr([1, b, c], letter);
/** 이차식의 일차항의 x 를 |x| 로 바꾼 글: x^2-5|x|+4 */
const absX = (b: number, c: number) => quad(b, c).replace(/x(?!\^)/g, "|x|");
/** 끝점의 부호를 바꾼 것 */
const negE = (e: End): End => ({
  v: -e.v || 0,
  t: e.v === 0 ? "0" : e.t.startsWith("-") ? e.t.slice(1) : `-${e.t}`,
  in: e.in,
});
/** |x| 의 범위(t 의 범위)에서 x 의 범위로. t ≥ 0 이 아닌 부분은 버린다. */
function absBack(tR: Region): Region {
  const pos = meet(tR, single("\\ge", 0));
  let out: Region = NONE;
  for (const iv of pos) {
    const left = {
      ...(iv.hi && { lo: negE(iv.hi) }),
      ...(iv.lo && { hi: negE(iv.lo) }),
    };
    out = join(out, join([left], [iv]));
  }
  return out;
}
/** 범위를 한 문자로 쓴 글. 0 이상 같은 아래 끝이 0 이면 «|x|\le 3» 처럼 줄인다. */
function absRegionT(tR: Region, name = "|x|"): string {
  if (!tR.length) return "해는 없다";
  return tR
    .map(({ lo, hi }) => {
      if (lo && hi && lo.v === hi.v) return `$${name}=${lo.t}$`;
      if (lo && lo.v === 0 && lo.in && hi)
        return `$${name}${hi.in ? "\\le " : "<"}${hi.t}$`;
      if (lo && hi)
        return `$${lo.t}${lo.in ? "\\le " : "<"}${name}${hi.in ? "\\le " : "<"}${hi.t}$`;
      if (lo) return `$${name}${lo.in ? "\\ge " : ">"}${lo.t}$`;
      return `$${name}${hi!.in ? "\\le " : "<"}${hi!.t}$`;
    })
    .join(" 또는 ");
}
/** 정수의 목록 «$-2$, $-1$, $0$» */
const listT = (z: readonly number[]) => z.map((v) => `$${v}$`).join(", ");
/** 정수들을 이어지는 묶음으로 */
function runs(z: readonly number[]): number[][] {
  const out: number[][] = [];
  for (const v of z)
    if (out.length && out[out.length - 1].at(-1)! + 1 === v)
      out[out.length - 1].push(v);
    else out.push([v]);
  return out;
}
/** 정수를 세는 식 «3+3=6» (묶음이 하나이면 개수만) */
/** 정수들의 개수의 셈: 한 묶음이면 «끝-처음+1=개수», 여러 묶음이면 «묶음마다의 개수의 합=개수» */
function howMany(z: readonly number[]): string {
  const g = runs(z);
  return g.length === 1
    ? `${span(z.at(-1)!, z[0])}+1=${z.length}`
    : `${g.map((r) => r.length).join("+")}=${z.length}`;
}
/** 끝값의 차 hi-lo 의 식. 0 을 빼거나 0 에서 빼는 식은 적지 않는다. */
function span(hi: number, lo: number): string {
  return lo === 0 ? `${hi}` : hi === 0 ? `${-lo}` : `${hi}-${paren(lo)}`;
}
/**
 * 토막마다 끝값의 차를 정수의 개수로 본 잘못의 글. 끝값이 0 인 토막 하나뿐이면 차의 식이 «4=4» 가 되므로,
 * 그 셈을 «0 은 빼고 다른 끝은 넣어 센 것»으로 적는다(같은 수가 나온다).
 */
function spanWrong(ivs: Region, total: number, what: string): string {
  const parts = ivs.map((iv) => span(iv.hi!.v, iv.lo!.v));
  if (parts.length === 1 && parts[0] === `${total}`) {
    const [lo, hi] = [ivs[0].lo!.v, ivs[0].hi!.v];
    const [a, b] = lo === 0 ? [1, hi] : [lo, -1];
    return `${what} ${regionT(ivs)}에서 끝값을 잘못 따져 정수를 $${a}$부터 $${b}$까지로 보아 $${span(b, a)}+1=${total}$개로 셌다.`;
  }
  // 토막이 하나이면 «토막마다»라 하지 않는다(2026-12-24 재검토 124).
  return `${what} ${regionT(ivs)}에서 ${parts.length > 1 ? "토막마다 " : ""}끝값의 차를 정수의 개수로 보아 $${parts.join("+")}=${total}$개로 셌다.`;
}
/** 범위의 여집합 */
function comp(R: Region): Region {
  let out: Region = [{}];
  for (const iv of R)
    out = meet(out, [
      ...(iv.lo ? [{ hi: { ...iv.lo, in: !iv.lo.in } }] : []),
      ...(iv.hi ? [{ lo: { ...iv.hi, in: !iv.hi.in } }] : []),
    ]);
  return out;
}
function countT(z: readonly number[]): string {
  const g = runs(z);
  return g.length === 1
    ? `${z.length}`
    : `${g.map((r) => r.length).join("+")}=${z.length}`;
}
/** 완전제곱식 (x-h)^2+m 의 글(h 는 정수) */
const squareT = (h: number, m: number, letter = "x") =>
  `(${expr([1, -h], letter)})^2${m ? (m > 0 ? `+${m}` : `${m}`) : ""}`;
/** 정수인 해가 늘어선 꼴을 부르는 말 */
const inT = (r: Rel) => (strict(r) ? "<" : "\\le ");

/* ── 검산 쪽 도구 (발문의 글만 읽는다) ─────────────────────────────────────── */

const REL = /\\le |\\ge |<|>/;
/** 부등식의 좌변 - 우변 (절댓값이 없을 때) */
const leftOf = (text: string): Sum => {
  const [L, R] = text.split(REL);
  return minus(E(L), E(R));
};
/** 첫 절댓값 안의 식 */
const innerOf = (text: string) => {
  const m = /\|([^|]+)\|/.exec(text);
  need(!!m, "절댓값이 없습니다.");
  return m![1];
};
/** 첫 절댓값을 sign 쪽으로 벗긴 글 */
const opened = (text: string, s: 1 | -1) =>
  text.replace(/\|([^|]+)\|/, (_, a: string) =>
    s > 0 ? `(${a})` : `(-(${a}))`,
  );
/** |x| 를 x 로 바꾼 좌변의 식(t 에 대한 식으로 읽는다) */
const asT = (text: string) => leftOf(text.replace(/\|x\|/g, "x"));
const relOfText = (text: string): Rel => {
  const m = REL.exec(text);
  need(!!m, "부등호가 없습니다.");
  return m![0].trim() as Rel;
};

export const i27: HighLessonSpecs = {
  lesson: "HC10227",
  specs: [
    /* ── 기본 ── */
    spec({
      key: "abs-letter-solution",
      format: "객관식",
      difficulty: "기본",
      title: "|x|를 한 문자로 놓아 푸는 이차부등식의 해",
      ability: "calculation",
      plan: "x^2=|x|^2 임을 써서 |x|=t(t≥0)에 대한 이차부등식을 풀고, 음수인 범위를 버린 뒤 |x|의 범위를 x의 범위로 바꾼다.",
      why: "치환한 이차부등식을 풀고 |x|의 범위를 x로 되돌리는 두 걸음이다.",
      concepts: [1],
      pre: [ABS_MEAN, ABS_FORM, QSOLVE],
      prompt: `부등식 $${T_LETTER}$의 해는?`,
      args: [
        [1, 4, "<"],
        [-2, 3, "\\le"],
        [2, 5, "\\ge"],
        [-1, 4, ">"],
        [0, 3, "<"],
      ] as [p: number, q: number, rel: Rel][],
      make(p: number, q: number, rel: Rel) {
        const [b, c] = [-(p + q), p * q];
        const text = `${absX(b, c)}${rs(rel)}0`;
        const tR = monic(p, q, rel);
        const tPos = meet(tR, single("\\ge", 0));
        const R = absBack(tR);
        const answer = regionT(R);
        const tq = quad(b, c, "t");
        const drop = p < 0;
        const steps = [
          `$x^2=|x|^2$이므로 $|x|=t$로 놓으면 $t\\ge 0$이고, 주어진 부등식은 $${tq}${rs(rel)}0$이다.`,
          `$${factor(p, q, "t")}${rs(rel)}0$이므로 ${regionT(tR, "t")}이다.${drop ? ` 그런데 $t\\ge 0$이므로 ${regionT(tPos, "t")}이다.` : ""}`,
          `곧 ${absRegionT(tPos)}이므로 ${answer}이다.`,
          `따라서 부등식의 해는 ${answer}이다.`,
        ];
        const pos = meet(R, single("\\ge", 0));
        // 양수 쪽만 쓴 오답은 새 끝값(0)이 생기지 않을 때만 — 0 은 계산으로 닿지 않는다.
        const posNew = pos.some(
          (iv) => iv.lo?.v === 0 && !R.some((r) => r.lo?.v === 0),
        );
        const list: [string, string][] = [
          [
            regionT(tR),
            `$|x|=t$로 놓고 $${tq}${rs(rel)}0$을 풀어 얻은 $t$의 범위를 그대로 $x$의 범위로 보아 음수인 $x$를 빠뜨렸다.`,
          ],
          ...(posNew
            ? []
            : [
                [
                  regionT(pos),
                  `$|x|$를 $x$로 보고 $${quad(b, c)}${rs(rel)}0$의 해 가운데 $x\\ge 0$인 쪽 하나만 답으로 썼다.`,
                ] as [string, string],
              ]),
          // |x| 의 아래 끝 조건을 빠뜨림
          ...(tPos.length === 1 && tPos[0].lo && tPos[0].hi
            ? [
                [
                  regionT(absBack([{ hi: tPos[0].hi }])),
                  tPos[0].lo.v === 0
                    ? `$t>0$이므로 $x=0$이 해에서 빠지는 것을 빠뜨렸다.`
                    : `${absRegionT(tPos)}에서 $|x|${inT(rel)}${q}$만 풀어 $|x|${tPos[0].lo.in ? "\\ge " : ">"}${tPos[0].lo.t}$인 조건을 빠뜨렸다.`,
                ] as [string, string],
              ]
            : []),
          // |x| 의 범위가 둘이면 앞의 것을 빠뜨림
          ...(tPos.length > 1
            ? [
                [
                  regionT(absBack(tPos.slice(1))),
                  `${absRegionT(tPos)}에서 ${absRegionT(tPos.slice(0, 1))}인 쪽을 빠뜨렸다.`,
                ] as [string, string],
              ]
            : []),
          // |x|≤q 를 x≤q 로
          ...(tPos.length === 1 && tPos[0].lo?.v === 0 && tPos[0].lo.in
            ? [
                [
                  regionT([{ hi: tPos[0].hi! }]),
                  `${absRegionT(tPos)}을 $x${inT(rel)}${q}$로 보아 $x${strict(rel) ? ">" : "\\ge "}-${q}$인 조건을 빠뜨렸다.`,
                ] as [string, string],
              ]
            : []),
          [
            regionT(absBack(monic(p, q, turn(rel)))),
            `$${factor(p, q, "t")}${rs(rel)}0$의 부등호의 방향을 반대로 읽어 $t$의 범위를 ${regionT(meet(monic(p, q, turn(rel)), single("\\ge", 0)), "t")}로 보았다.`,
          ],
          [
            regionT(absBack(monic(p, q, toggle(rel)))),
            `$t$의 범위의 끝 ${p < 0 ? "" : `$t=${p}$, `}$t=${q}$에서 등호를 거꾸로 따져 끝값이 포함되는지를 바꾸었다.`,
          ],
          ...(p === 0
            ? [
                [
                  regionT(absBack(monic(p, q, toggle(rel)))),
                  `$t=0$, 곧 $x=0$도 해에 속한다고 보았다.`,
                ] as [string, string],
              ]
            : []),
        ];
        return {
          branch: `${drop ? "t 의 근 하나가 음수" : p === 0 ? "t 의 근 하나가 0" : "t 의 두 근이 양수"}, ${above(rel) ? "바깥" : "사이"}`,
          slots: holes(T_LETTER, text),
          answer,
          steps,
          wrong: texts(answer, list),
        };
      },
      check(s) {
        const t = fillT(T_LETTER, s);
        const r = solve([t]);
        const roots = realRoots(asT(t));
        need(roots.length === 2, "t 에 대한 이차식의 근이 둘이 아닙니다.");
        return res(writeRegion(r), roots, endsOf(r));
      },
    }),
    spec({
      key: "abs-quad-outer-solution",
      format: "객관식",
      difficulty: "기본",
      title: "이차식의 절댓값이 양수 이상인 부등식의 해",
      ability: "calculation",
      plan: "양수 k 에 대하여 |A|≥k 를 A≤-k 또는 A≥k 로 바꾸어 두 이차부등식을 각각 풀고, 두 해를 합친다.",
      why: "절댓값을 두 경우로 바꾸고 이차부등식 두 개를 푸는 계산이다.",
      concepts: [3],
      pre: [ABS_FORM, QSOLVE, QDISC],
      prompt: `부등식 $${T_OUTER}$의 해는?`,
      args: [
        [-1, 6, 6, "\\ge"],
        [-2, 4, 4, ">"],
        [-1, 3, 3, "\\ge"],
        [0, 4, 2, "\\ge"],
        [-5, 2, 5, ">"],
      ] as [a: number, d: number, k: number, rel: Rel][],
      make(a: number, d: number, k: number, rel: Rel) {
        const B = -(a + d);
        const f = quad(B, a * d + k);
        const fk = quad(B, a * d);
        const fpk = quad(B, a * d + 2 * k);
        const text = `|${f}|${rs(rel)}${k}`;
        const le: Rel = strict(rel) ? "<" : "\\le";
        const D = (d - a) ** 2 - 8 * k;
        const s = Math.round(Math.sqrt(Math.max(D, 0)));
        need(D <= 0 || s * s === D, "안쪽 이차식의 근이 정수가 아닙니다.");
        const [b, c] = [(-B - s) / 2, (-B + s) / 2];
        const O = monic(a, d, rel);
        const I: Region = D < 0 ? NONE : monic(b, c, le);
        need(
          D !== 0 || !strict(rel),
          "중근에서 등호가 없으면 안쪽 해가 없습니다.",
        );
        const R = join(O, I);
        const answer = regionT(R);
        const h = -B / 2;
        need(
          D >= 0 || Number.isInteger(h),
          "완전제곱식의 꼭짓점이 정수가 아닙니다.",
        );
        const innerStep =
          D > 0
            ? `$${f}${rs(le)}-${k}$에서 $${fpk}${rs(le)}0$, $${factor(b, c)}${rs(le)}0$이므로 ${regionT(I)}이다.`
            : D === 0
              ? `$${f}${rs(le)}-${k}$에서 $${fpk}${rs(le)}0$, 곧 $${squareT(b, 0)}\\le 0$이므로 $x=${b}$이다.`
              : `$${f}${rs(le)}-${k}$에서 $${fpk}${rs(le)}0$인데, $${fpk}=${squareT(h, a * d + 2 * k - h * h)}>0$이므로 이 부등식의 해는 없다.`;
        const band = meet(
          monic(a, d, turn(rel)),
          D < 0 ? [{}] : monic(b, c, strict(rel) ? ">" : "\\ge"),
        );
        const list: [string, string][] = [
          ...(I.length
            ? [
                [
                  regionT(O),
                  `$${f}${rs(le)}-${k}$인 경우를 빠뜨리고 $${f}${rs(rel)}${k}$만 풀었다.`,
                ] as [string, string],
              ]
            : []),
          [
            regionT(I),
            `$${f}${rs(rel)}${k}$인 경우를 빠뜨리고 $${f}${rs(le)}-${k}$만 풀었다.`,
          ],
          [
            regionT(band),
            `부등호의 방향을 반대로 보아 $-${k}${rs(le === "<" ? "<" : "\\le")}${f}${rs(le === "<" ? "<" : "\\le")}${k}$를 풀었다.`,
          ],
          [
            regionT(
              join(
                monic(a, d, toggle(rel)),
                D < 0 ? NONE : monic(b, c, toggle(le)),
              ),
            ),
            `두 이차부등식의 등호를 거꾸로 따져 끝점이 포함되는지를 바꾸었다.`,
          ],
          [
            regionT(join(monic(-d, -a, rel), I)),
            `$${fk}$를 $${factor(-d, -a)}$로 잘못 인수분해하여 $${quad(-B, a * d)}${rs(rel)}0$을 풀고 다른 범위와 합쳤다.`,
          ],
        ];
        return {
          branch:
            D > 0
              ? "두 범위 모두 해가 있음"
              : D === 0
                ? "안쪽이 한 점"
                : "안쪽은 해가 없음",
          slots: holes(T_OUTER, text),
          answer,
          steps: [
            `$${text}$이면 $${f}${rs(le)}-${k}$ 또는 $${f}${rs(rel)}${k}$이다.`,
            `$${f}${rs(rel)}${k}$에서 $${fk}${rs(rel)}0$, $${factor(a, d)}${rs(rel)}0$이므로 ${regionT(O)}이다.`,
            innerStep,
            `두 범위를 합치면 해는 ${answer}이다.`,
          ],
          wrong: texts(answer, list),
        };
      },
      check(s) {
        const t = fillT(T_OUTER, s);
        const r = solve([t]);
        const f = E(innerOf(t));
        const k = E(t.split(REL)[1]);
        need(sign(k) > 0, "우변이 양수가 아닙니다.");
        return res(
          writeRegion(r),
          [...realRoots(minus(f, k)), ...realRoots(plus(f, k))],
          endsOf(r),
        );
      },
    }),
    spec({
      key: "abs-square-band-count",
      format: "단답형",
      difficulty: "기본",
      title: "x^2 에서 수를 뺀 식의 절댓값이 양수 이하인 정수의 개수",
      ability: "calculation",
      plan: "|x^2-a|≤b 를 -b≤x^2-a≤b 로 고쳐 x^2 의 범위를 구하고, 양수인 아래 끝에서 |x| 의 아래 끝도 구해 |x| 의 범위로 바꾼 뒤 정수를 센다.",
      why: "x^2 의 범위를 |x| 의 범위로 바꾸고 정수를 세는 계산이다.",
      concepts: [3, 1],
      pre: [ABS_FORM, ABS_MEAN],
      prompt: `부등식 $${T_BAND}$를 만족시키는 정수 $x$의 개수를 구하시오.`,
      args: [
        // 아래 끝 a-b 는 양수로 둔다 — 0 이하이면 x^2 의 아래 끝을 빠뜨린 풀이도 같은 개수를 낸다(2026-12-24 검토).
        [10, 6, "\\le"],
        [7, 4, "<"],
        [26, 10, "<"],
        [34, 30, "\\le"],
        [15, 11, "\\le"],
      ] as [a: number, b: number, rel: Rel][],
      make(a: number, b: number, rel: Rel) {
        const text = `|x^2-${a}|${rs(rel)}${b}`;
        const [lo, hi] = [a - b, a + b];
        const r = inT(rel);
        const ge = strict(rel) ? ">" : "\\ge ";
        need(
          lo > 0,
          "아래 끝이 0 이하이면 아래 끝을 빠뜨린 풀이도 같은 개수를 냅니다.",
        );
        const z: number[] = [];
        for (let x = -20; x <= 20; x++) {
          const v = x * x;
          if (
            (strict(rel) ? v > lo : v >= lo) &&
            (strict(rel) ? v < hi : v <= hi)
          )
            z.push(x);
        }
        const rt = (v: number) => {
          const s = Math.round(Math.sqrt(v));
          return s * s === v ? `${s}` : `\\sqrt{${v}}`;
        };
        const est = (v: number) => {
          const s = Math.floor(Math.sqrt(v));
          return s * s === v ? "" : `$${s}<\\sqrt{${v}}<${s + 1}$`;
        };
        const guess = [est(lo), est(hi)].filter(Boolean).join(", ");
        const at = (v: number): End => ({
          v: Math.sqrt(v),
          t: rt(v),
          in: !strict(rel),
        });
        const xR = absBack([{ lo: at(lo), hi: at(hi) }]);
        const second = `$x^2${ge}${lo}$에서 $|x|${ge}${rt(lo)}$이고, $x^2${r}${hi}$에서 $|x|${r}${rt(hi)}$이므로 $${rt(lo)}${r}|x|${r}${rt(hi)}$, 곧 ${regionT(xR)}이다.`;
        const squares = [lo, hi].filter((v) => !est(v)).length;
        return {
          branch:
            squares === 2
              ? "두 끝이 모두 제곱수"
              : squares === 1
                ? "한 끝만 제곱수"
                : "두 끝이 모두 제곱수가 아님",
          slots: holes(T_BAND, text),
          answer: `$${z.length}$`,
          steps: [
            `$${text}$에서 $-${b}${r}x^2-${a}${r}${b}$이므로 $${lo}${r}x^2${r}${hi}$이다.`,
            second,
            `${guess && `${guess}이므로 `}이를 만족시키는 정수 $x$는 ${listT(z)}이고, 그 개수는 $${countT(z)}$이다.`,
          ],
        };
      },
      check(s) {
        const t = fillT(T_BAND, s);
        const r = solve([t]);
        const m = /^\|x\^2-(\d+)\|(?:\\le |<)(\d+)$/.exec(t);
        need(!!m, "|x^2-a| 꼴이 아닙니다.");
        const [a, b] = [Number(m![1]), Number(m![2])];
        const z = integers(r);
        return res(n(z.length), [n(a - b), n(a + b)], endsOf(r));
      },
    }),
    spec({
      key: "abs-self-sign-count",
      format: "단답형",
      difficulty: "기본",
      title: "절댓값의 뜻으로 이차부등식 하나로 바꾸는 식의 정수인 해의 개수",
      ability: "understanding",
      plan: "|A|=-A 와 |A|+A=0 은 A≤0 일 때, |A|>A 는 A<0 일 때만 성립함을 써서 A 에 대한 이차부등식 하나를 풀고 정수를 센다.",
      why: "절댓값의 뜻을 한 번 쓰고 이차부등식 하나를 푸는 단계이다.",
      concepts: [3],
      pre: [ABS_MEAN, QSOLVE],
      prompt: [
        `등식 $|@|=@$를 만족시키는 정수 $x$의 개수를 구하시오.`,
        `부등식 $|@|>@$를 만족시키는 정수 $x$의 개수를 구하시오.`,
        `등식 $|@|+@=0$을 만족시키는 정수 $x$의 개수를 구하시오.`,
      ],
      args: [
        [0, -1, 4],
        [1, -2, 4],
        [2, -5, 3],
        [1, 1, 5],
        [0, 0, 7],
      ] as [form: number, p: number, q: number][],
      make(form: number, p: number, q: number) {
        const f = quad(-(p + q), p * q);
        const s2 = form === 0 ? expr([-1, p + q, -p * q]) : f;
        const r: Rel = form === 1 ? "<" : "\\le";
        const z = ints(monic(p, q, r));
        const head =
          form === 0
            ? `실수 $A$에 대하여 $|A|=-A$는 $A\\le 0$일 때 성립한다. $${s2}=-(${f})$이므로 주어진 등식은 $${f}\\le 0$과 같다.`
            : form === 1
              ? `$A\\ge 0$이면 $|A|=A$이고 $A<0$이면 $|A|=-A>A$이므로, $|A|>A$는 $A<0$일 때만 성립한다. 따라서 $${f}<0$이다.`
              : `$|A|+A=0$, 곧 $|A|=-A$는 $A\\le 0$일 때 성립하므로 $${f}\\le 0$이다.`;
        const cnt =
          r === "<"
            ? `${q}${p < 0 ? `-(${p})` : `-${p}`}-1=${z.length}`
            : `${p === 0 ? q : p < 0 ? `${q}-(${p})` : `${q}-${p}`}+1=${z.length}`;
        return {
          branch: form === 1 ? "등호 없음" : "등호 있음",
          form,
          slots: [f, s2],
          answer: `$${z.length}$`,
          steps: [
            head,
            `$${factor(p, q)}${rs(r)}0$이므로 $${p}${inT(r)}x${inT(r)}${q}$이다.`,
            `이 범위의 정수는 $${z[0]}$부터 $${z.at(-1)}$까지이므로 그 개수는 $${cnt}$이다.`,
          ],
        };
      },
      check([f, s2], form) {
        const F0 = E(f);
        need(
          form === 0 ? same(E(s2), minus(n(0), F0)) : same(E(s2), F0),
          "두 식의 관계가 다릅니다.",
        );
        const r = solve([`${f}${form === 1 ? "<" : "\\le "}0`]);
        return res(n(integers(r).length), realRoots(F0), endsOf(r));
      },
    }),
    spec({
      key: "abs-inner-split-reason",
      format: "서술형",
      difficulty: "기본",
      title: "절댓값 안의 식의 부호로 범위를 나누어 푸는 이차부등식",
      ability: "calculation",
      plan: "절댓값 안의 일차식이 0이 되는 x 로 범위를 둘로 나누어 절댓값을 벗기고, 범위마다 이차부등식을 풀어 그 범위와 겹치는 부분을 모은다.",
      why: "범위를 나누어 이차부등식 두 개를 풀고 범위와 겹치는 부분을 합치는 계산이다.",
      concepts: [2],
      pre: [ABS_SPLIT, QSOLVE],
      prompt: `부등식 $${T_SHIFT}$를 만족시키는 $x$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
      // 절댓값 앞이 음수이면 «크다»로 둔다 — «이차식 ≤ 양수×절댓값»은 범위와 견주지 않고 합쳐도 정답이 나온다(2026-12-24 검토).
      args: [
        [-3, 1, -7, "\\ge"],
        [3, 3, -19, "\\le"],
        [-4, 2, -13, ">"],
        [5, -1, -19, "\\le"],
        [-5, 3, -21, ">"],
      ] as [a: number, c: number, b: number, rel: Rel][],
      make(a: number, c: number, b: number, rel: Rel) {
        const inner = expr([1, -c]);
        const absPart =
          a === 1 ? `|${inner}|` : a === -1 ? `-|${inner}|` : `${a}|${inner}|`;
        const text = `x^2${a > 0 ? "+" : ""}${absPart}${b > 0 ? "+" : ""}${b}${rs(rel)}0`;
        const roots = (B: number, C: number) => {
          const D = B * B - 4 * C;
          const s = Math.round(Math.sqrt(D));
          need(D > 0 && s * s === D, "근이 정수가 아닙니다.");
          return [(-B - s) / 2, (-B + s) / 2] as const;
        };
        const [r1, r2] = roots(a, b - a * c);
        const [l1, l2] = roots(-a, b + a * c);
        const qR = quad(a, b - a * c);
        const qL = quad(-a, b + a * c);
        const right = meet(monic(r1, r2, rel), single("\\ge", c));
        const left = meet(monic(l1, l2, rel), single("<", c));
        need(right.length > 0 && left.length > 0, "한쪽 범위에 해가 없습니다.");
        // 채점의 다른 풀이(두 부등식을 «둘 다» 만족시킴)는 |A|≤B 꼴에서만 맞다.
        need(a > 0 !== above(rel), "절댓값이 «이하» 쪽이 아닙니다.");
        const R = join(left, right);
        const answer = regionT(R);
        const wholeR = regionT(monic(r1, r2, rel));
        const wholeL = regionT(monic(l1, l2, rel));
        // 그래프로 풀 때 두 그래프: y=x^2+b 와 y=-a|x-c|
        const [gl, gr] = [
          quad(0, b),
          `${-a === 1 ? "" : -a === -1 ? "-" : -a}|${inner}|`,
        ];
        const steps: (string | Marked)[] = [
          `절댓값 안의 식 $${inner}$가 $0$이 되는 $x=${c}$를 기준으로 범위를 나눈다.`,
          [
            `$x\\ge ${c}$일 때 $|${inner}|=${inner}$이므로 부등식은 $${qR}${rs(rel)}0$이고, $${factor(r1, r2)}${rs(rel)}0$에서 ${wholeR}이다. 이 가운데 $x\\ge ${c}$인 부분은 ${regionT(right)}이다.`,
            `$x\\ge ${c}$일 때의 이차부등식을 세웠으나 $x\\ge ${c}$와 겹치는 부분을 잡지 못했다.`,
            // |A|≤B 를 -B≤A≤B 의 두 부등식으로 바꾸는 풀이는 범위를 나누지 않는다(2026-12-24 재검토).
            `근의 공식으로 $${qR}=0$의 두 근 $${r1}$, $${r2}$를 구하거나, 두 그래프 $y=${gl}$, $y=${gr}$가 $x\\ge ${c}$에서 만나는 점의 $x$좌표로 범위를 정해도 된다. 두 부등식으로 바꾸어 푸는 경우에는 $${qR}${rs(rel)}0$의 해를 구하면 점수를 준다.`,
            `$x\\ge ${c}$와 겹치는지 따지지 않고 ${wholeR}를 그대로 이 범위의 해로 썼다.`,
          ],
          [
            `$x<${c}$일 때 $|${inner}|=-(${inner})$이므로 부등식은 $${qL}${rs(rel)}0$이고, $${factor(l1, l2)}${rs(rel)}0$에서 ${wholeL}이다. 이 가운데 $x<${c}$인 부분은 ${regionT(left)}이다.`,
            `$x<${c}$일 때 절댓값을 부호를 바꾸어 바르게 벗겨 이차부등식을 세웠으나 $x<${c}$와 겹치는 부분을 잡지 못했다.`,
            `근의 공식으로 $${qL}=0$의 두 근 $${l1}$, $${l2}$를 구하거나, 두 그래프가 $x<${c}$에서 만나는 점의 $x$좌표로 범위를 정해도 된다. 두 부등식으로 바꾸어 푸는 경우에는 $${qL}${rs(rel)}0$의 해를 구하면 점수를 준다.`,
            `$x<${c}$에서도 $|${inner}|$를 $${inner}$로 두어 $${qR}${rs(rel)}0$을 다시 풀었다.`,
          ],
          [
            `두 범위에서 구한 해를 합치면 ${answer}이다.`,
            `두 범위의 해는 구했으나 합친 범위를 바르게 쓰지 못했다.`,
            `두 범위의 해를 수직선 위에 함께 나타내거나 두 그래프의 위아래를 읽어 범위를 정해도 된다. 두 부등식으로 바꾸어 풀었으면 두 해를 둘 다 만족시키는 범위로 얻어도 된다.`,
            `$x\\ge ${c}$일 때의 해 ${regionT(right)}만 답으로 썼다.`,
          ],
          `따라서 구하는 범위는 ${answer}이다.`,
        ];
        return {
          branch: `${a > 0 ? "절댓값 앞이 양수" : "절댓값 앞이 음수"}, ${strict(rel) ? "등호 없음" : "등호 있음"}`,
          slots: holes(T_SHIFT, text),
          answer,
          steps,
        };
      },
      check(s) {
        const t = fillT(T_SHIFT, s);
        const c = realRoots(E(innerOf(t)));
        need(c.length === 1, "절댓값 안이 일차식이 아닙니다.");
        const cT = write(c[0]);
        const tR = opened(t, 1);
        const tL = opened(t, -1);
        const pR = solve([tR, `x\\ge ${cT}`]);
        const pL = solve([tL, `x<${cT}`]);
        const all = solve([t]);
        return res(
          writeRegion(all),
          [...realRoots(leftOf(tR)), ...endsOf(pR)],
          [...realRoots(leftOf(tL)), ...endsOf(pL)],
          endsOf(all),
        );
      },
    }),
    spec({
      key: "abs-quad-band-reason",
      format: "서술형",
      difficulty: "기본",
      title: "이차식의 절댓값이 양수 이하인 부등식",
      ability: "calculation",
      plan: "양수 k 에 대하여 |A|≤k 를 -k≤A≤k 로 고쳐, A≤k 와 A≥-k 를 둘 다 만족시키는 x 의 범위를 구한다.",
      why: "절댓값을 이어 쓴 부등식으로 바꾸고 두 이차부등식의 해를 겹치는 계산이다.",
      concepts: [3],
      pre: [ABS_FORM, QSOLVE],
      prompt: `부등식 $${T_OUTER}$를 만족시키는 $x$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
      // 완전제곱식으로 고친 |(x-h)^2-D| 와 k 의 짝이 이 차시의 다른 문항(평행이동 · 정수배 배율)과 겹치지 않게 골랐다(2026-12-24 검토).
      args: [
        [-4, 5, 4, "\\le"],
        [-2, 7, 7, "<"],
        [-4, 1, 2, "\\le"],
        [-1, 4, 3, "<"],
        [0, 7, 3, "\\le"],
      ] as [a: number, d: number, k: number, rel: Rel][],
      make(a: number, d: number, k: number, rel: Rel) {
        const B = -(a + d);
        const f = quad(B, a * d + k);
        const fk = quad(B, a * d);
        const fpk = quad(B, a * d + 2 * k);
        const text = `|${f}|${rs(rel)}${k}`;
        const D = (d - a) ** 2 - 8 * k;
        const s = Math.round(Math.sqrt(Math.max(D, 0)));
        need(D > 0 && s * s === D, "두 조건이 모두 해를 자르지 않습니다.");
        const [b, c] = [(-B - s) / 2, (-B + s) / 2];
        const ge: Rel = strict(rel) ? ">" : "\\ge";
        const upper = monic(a, d, rel);
        const lower = monic(b, c, ge);
        const R = meet(upper, lower);
        const answer = regionT(R);
        const e = inT(rel);
        const steps: (string | Marked)[] = [
          `$${text}$에서 $-${k}${e}${f}${e}${k}$이므로 $${f}${rs(rel)}${k}$와 $${f}${rs(ge)}-${k}$를 둘 다 만족시키는 $x$의 범위를 구한다.`,
          [
            `$${f}${rs(rel)}${k}$에서 $${fk}${rs(rel)}0$, $${factor(a, d)}${rs(rel)}0$이므로 ${regionT(upper)}이다.`,
            `$${f}${rs(rel)}${k}$를 $${fk}${rs(rel)}0$으로 정리했으나 인수분해하여 범위를 정하지 못했다.`,
            `근의 공식이나 완전제곱식으로 $${fk}=0$의 두 근 $${a}$, $${d}$를 구해도 된다. 양변을 제곱해 $(${fk})(${fpk})${rs(rel)}0$으로 풀거나 $${f}$의 부호로 범위를 나누어 풀 때도 이 두 근을 구하면 된다.`,
            `부등호의 방향을 반대로 읽어 ${regionT(monic(a, d, turn(rel)))}로 보았다.`,
          ],
          [
            `$${f}${rs(ge)}-${k}$에서 $${fpk}${rs(ge)}0$, $${factor(b, c)}${rs(ge)}0$이므로 ${regionT(lower)}이다.`,
            `$${f}${rs(ge)}-${k}$를 $${fpk}${rs(ge)}0$으로 정리했으나 범위를 바르게 정하지 못했다.`,
            `근의 공식이나 완전제곱식으로 $${fpk}=0$의 두 근 $${b}$, $${c}$를 구해도 된다. 제곱하거나 부호로 범위를 나누어 풀 때도 이 두 근을 구하면 된다.`,
            `$-${k}$를 이항할 때 부호를 바꾸지 않아 $${fk}${rs(ge)}0$을 풀어 ${regionT(monic(a, d, ge))}로 보았다.`,
          ],
          [
            `두 범위를 둘 다 만족시키는 $x$의 범위는 ${answer}이다.`,
            `두 범위는 구했으나 둘 다 만족시키는 부분을 바르게 잡지 못했다.`,
            `수직선 위에 두 범위를 함께 나타내거나, $y=|${f}|$의 그래프가 직선 $y=${k}$${strict(rel) ? "보다 아래에 있는" : "와 만나거나 그보다 아래에 있는"} $x$의 범위를 읽어도 된다. 제곱하여 풀었으면 네 근 $${a}$, $${b}$, $${c}$, $${d}$로 부호를 정해도 된다.`,
            `두 범위를 합쳐 ${regionT(join(upper, lower))}로 답했다.`,
          ],
          `따라서 구하는 범위는 ${answer}이다.`,
        ];
        return {
          branch: strict(rel) ? "등호 없음" : "등호 있음",
          slots: holes(T_OUTER, text),
          answer,
          steps,
        };
      },
      check(s) {
        const t = fillT(T_OUTER, s);
        const r = solve([t]);
        const f = E(innerOf(t));
        const k = E(t.split(REL)[1]);
        need(sign(k) > 0, "우변이 양수가 아닙니다.");
        const rel = relOfText(t);
        const up = solve([`${innerOf(t)}${rs(rel)}${t.split(REL)[1]}`]);
        const low = solve([
          `${innerOf(t)}${strict(rel) ? ">" : "\\ge "}-${t.split(REL)[1]}`,
        ]);
        return res(
          writeRegion(r),
          [...realRoots(minus(f, k)), ...endsOf(up)],
          [...realRoots(plus(f, k)), ...endsOf(low)],
          endsOf(r),
        );
      },
    }),
    /* ── 응용 ── */
    spec({
      key: "x-abs-shift-solution",
      format: "객관식",
      difficulty: "응용",
      title: "x 와 일차식의 절댓값의 곱이 든 부등식의 해",
      ability: "understanding",
      plan: "절댓값 안의 식이 0 이 되는 x 로 범위를 나누어 절댓값을 벗기고, 범위마다 이차부등식을 풀어(이차항의 부호가 반대가 되는 쪽은 양변에 -1 을 곱해 부등호를 바꾸고) 그 범위와 겹치는 부분을 합친다.",
      why: "범위를 나누면 두 범위에서 이차항의 부호가 달라지는 판단과, 한쪽 이차부등식이 판별식으로 늘 성립하거나 해가 없을 수 있는 판단이 겹친다.",
      concepts: [2],
      pre: [ABS_SPLIT, QSOLVE, QDISC],
      prompt: `부등식 $${T_X_ABS}$의 해는?`,
      args: [
        [2, 3, "<"],
        [4, -5, ">"],
        [5, 6, "<"],
        // 두 범위에 모두 해가 있게 둔다 — 한 범위에 해가 없으면 그 범위를 빠뜨린 풀이도 정답이 나온다(2026-12-24 검토).
        [3, 10, "\\le"],
        [3, -4, "\\le"],
      ] as [a: number, k: number, rel: Rel][],
      make(a: number, k: number, rel: Rel) {
        const inner = expr([1, -a]);
        const text = `x|${inner}|${rs(rel)}${k}`;
        const qR = quad(-a, -k);
        const qL = quad(-a, k);
        const tl = turn(rel);
        const rawR = solveMonic(-a, -k, rel);
        const rawL = solveMonic(-a, k, tl);
        const right = meet(rawR.region, single("\\ge", a));
        const left = meet(rawL.region, single("<", a));
        const R = join(left, right);
        const answer = regionT(R);
        const kind = (raw: Region, side: Region, range: Region) =>
          !side.length
            ? "해가 없음"
            : regionT(side) === regionT(range)
              ? "범위 전체"
              : regionT(raw) === "모든 실수"
                ? "범위 전체"
                : "잘림";
        const kR = kind(rawR.region, right, single("\\ge", a));
        const kL = kind(rawL.region, left, single("<", a));
        need(R.length > 0, "해가 없습니다.");
        const sideT = (big: boolean) => {
          const raw = big ? rawR : rawL;
          const mine = big ? right : left;
          const range = big ? `x\\ge ${a}` : `x<${a}`;
          const head = big
            ? `$x\\ge ${a}$일 때 $|${inner}|=${inner}$이므로 부등식은 $x(${inner})${rs(rel)}${k}$, 곧 $${qR}${rs(rel)}0$이다.`
            : `$x<${a}$일 때 $|${inner}|=-(${inner})$이므로 부등식은 $-x(${inner})${rs(rel)}${k}$이고, 양변에 $-1$을 곱하면 $${qL}${rs(tl)}0$이다.`;
          const body = raw.text;
          const tail = !mine.length
            ? ` 따라서 $${range}$인 범위에는 해가 없다.`
            : regionT(mine) ===
                regionT(big ? single("\\ge", a) : single("<", a))
              ? ` 따라서 $${range}$인 모든 $x$가 해이다.`
              : ` 이 가운데 $${range}$인 부분은 ${regionT(mine)}이다.`;
          return `${head} ${body}${tail}`;
        };
        const whole = (r: Rel) =>
          join(
            meet(solveMonic(-a, k, turn(r)).region, single("<", a)),
            meet(solveMonic(-a, -k, r).region, single("\\ge", a)),
          );
        const list: [string, string][] = [
          [
            regionT(whole(toggle(rel))),
            `두 범위의 이차부등식에서 등호를 거꾸로 따져 끝점이 포함되는지를 바꾸었다.`,
          ],
          ...(right.length
            ? [
                [
                  regionT(right),
                  `$${inner}<0$인 범위를 빠뜨리고 $${inner}\\ge 0$일 때의 해만 답으로 썼다.`,
                ] as [string, string],
              ]
            : []),
          [
            regionT(join(rawL.region, rawR.region)),
            `$${inner}\\ge 0$, $${inner}<0$이라는 범위를 빠뜨리고 두 이차부등식 $${rawR.ineq}$, $${rawL.ineq}$의 해를 그대로 합쳤다.`,
          ],
          [
            regionT(
              join(meet(solveMonic(-a, k, rel).region, single("<", a)), right),
            ),
            `$${inner}<0$일 때 양변에 $-1$을 곱하면서 부등호의 방향을 바꾸지 않아 $${solveMonic(-a, k, rel).ineq}$을 풀었다.`,
          ],
          ...(left.length
            ? [
                [
                  regionT(left),
                  `$${inner}\\ge 0$인 범위를 빠뜨리고 $${inner}<0$일 때의 해만 답으로 썼다.`,
                ] as [string, string],
              ]
            : []),
          [
            regionT(rawR.region),
            `$x<${a}$에서도 $|${inner}|$를 $${inner}$로 두어 $${rawR.ineq}$만 풀고 범위와 겹치는 부분을 따지는 것을 빠뜨렸다.`,
          ],
          // 우변을 이항할 때 부호를 바꾸지 않은 풀이(두 식이 인수분해되거나 판별식이 음수일 때만)
          ...(() => {
            try {
              const L2 = meet(solveMonic(-a, -k, tl).region, single("<", a));
              const R2 = meet(solveMonic(-a, k, rel).region, single("\\ge", a));
              return [
                [
                  regionT(join(L2, R2)),
                  `우변의 $${k}$를 이항할 때 부호를 바꾸지 않아 $x\\ge ${a}$에서 $${quad(-a, k)}${rs(rel)}0$, $x<${a}$에서 $${quad(-a, -k)}${rs(tl)}0$을 풀었다.`,
                ] as [string, string],
              ];
            } catch {
              return [];
            }
          })(),
        ];
        return {
          branch: `경계의 오른쪽은 ${kR}, 왼쪽은 ${kL}`,
          slots: holes(T_X_ABS, text),
          answer,
          steps: [
            `절댓값 안의 식 $${inner}$가 $0$이 되는 $x=${a}$를 기준으로 범위를 나눈다.`,
            sideT(true),
            sideT(false),
            `두 범위의 해를 합치면 ${answer}이다.`,
            `따라서 부등식의 해는 ${answer}이다.`,
          ],
          wrong: texts(answer, list),
        };
      },
      check(s) {
        const t = fillT(T_X_ABS, s);
        const r = solve([t]);
        const c = realRoots(E(innerOf(t)));
        need(c.length === 1, "절댓값 안이 일차식이 아닙니다.");
        return res(writeRegion(r), [
          ...realRoots(leftOf(opened(t, 1))),
          ...realRoots(leftOf(opened(t, -1))),
          ...endsOf(r),
        ]);
      },
    }),
    spec({
      key: "gauss-quadratic-solution",
      format: "객관식",
      difficulty: "응용",
      title: "[x]에 대한 이차부등식의 해",
      ability: "understanding",
      plan: "[x]=t 로 놓아 t 에 대한 이차부등식을 풀고, 그 범위에 드는 정수 t 를 고른 뒤, [x]=n 이면 n≤x<n+1 임을 써서 x 의 범위로 바꾼다.",
      why: "t 의 범위에서 정수만 고르는 판단과, [x] 의 범위를 x 의 범위로 바꿀 때 오른쪽 끝이 다음 정수의 앞에서 열린다는 판단이 겹친다.",
      concepts: [6],
      pre: [QSOLVE, FACTOR],
      prompt: `실수 $x$에 대하여 $[x]$는 $x$보다 크지 않은 최대의 정수이다. 부등식 $@$의 해는?`,
      // 근이 -2, 3 이던 첫 문항은 셋째 문항(-1, 4)을 정수만큼 옮긴 것이라 -2, 4 로 바꾸었다(2026-12-24 검토).
      args: [
        [[-2, 1], [4, 1], "<"],
        [[-1, 2], [3, 1], "<"],
        [[-1, 1], [4, 1], ">"],
        [[-3, 1], [1, 1], "\\le"],
        [[1, 2], [3, 1], "\\ge"],
      ] as [p: [number, number], q: [number, number], rel: Rel][],
      make(p: [number, number], q: [number, number], rel: Rel) {
        const [P, Q] = [F(...p), F(...q)];
        const cs = coeffs(1, P, Q);
        const tq = qT(...cs).replace(/x/g, "t");
        const text = `${qT(...cs).replace(/x/g, "[x]")}${rs(rel)}0`;
        const tR = signed(cs[0], P, Q, rel);
        const zs: number[] = [];
        for (let v = -40; v <= 40; v++) if (holdsIn(tR, v)) zs.push(v);
        need(
          zs.length > 0 && zs.length < 81,
          "정수 t 의 범위가 맞지 않습니다.",
        );
        const groups = runs(zs);
        const xR = gaussBack(groups, "right");
        const answer = regionT(xR);
        const ft = factT(1, P, Q).replace(/x/g, "t");
        // 정수 t 의 글: 끝이 있는 묶음은 하나하나 늘어놓는다(2026-12-24 검토).
        const tList = (gs: readonly (readonly number[])[]) =>
          gs
            .map((g) =>
              g[0] === -40
                ? `$t\\le ${g.at(-1)}$인 정수`
                : g.at(-1) === 40
                  ? `$t\\ge ${g[0]}$인 정수`
                  : listT(g),
            )
            .join(" 또는 ");
        const intsT = tList(groups);
        const backT = groups
          .map((g) => {
            const iv = gaussBack([g], "right");
            const gT =
              g[0] === -40
                ? `$[x]\\le ${g.at(-1)}$`
                : g.at(-1) === 40
                  ? `$[x]\\ge ${g[0]}$`
                  : g.length === 1
                    ? `$[x]=${g[0]}$`
                    : `$${g[0]}\\le [x]\\le ${g.at(-1)}$`;
            return `${gT}이면 ${regionT(iv)}`;
          })
          .join("이고, ");
        // 끝값을 내는 계산: 두 끝을 다 적는다(2026-12-24 검토). 아래 끝은 가장 작은 정수 t 그대로이고,
        // 오른쪽 끝만 «n+1» 로 적는다 — 아래 끝을 «-3+1» 로 적으면 왼쪽 끝에도 1 을 더하는 것처럼 읽힌다(2026-12-24 재검토).
        const reach = (R: Region) =>
          R.flatMap(({ lo, hi }) => [
            ...(lo ? [`$x\\ge ${lo.v}$`] : []),
            ...(hi ? [`$x<${hi.v - 1}+1$`] : []),
          ]).join(", ");
        // 등호를 거꾸로 보면 정수인 근이 빠져 가장 작은 정수가 «근 다음의 정수»가 된다. 그 수는 정수 t 를 잡을 때
        // 계산으로 적는다(2026-12-24 재검토 — x 의 끝은 그대로 «x≥-2» 로 둔다).
        const intRoots = [fv(P), fv(Q)].filter(Number.isInteger);
        const flipList = (gs: readonly (readonly number[])[]) =>
          gs
            .map((g) => {
              const r = g[0] - 1;
              if (g[0] === -40 || !intRoots.includes(r)) return tList([g]);
              const next = `근 $${r}$ 다음의 정수 $${r}+1=${g[0]}$`;
              return g.at(-1) === 40
                ? `${next} 이상인 정수`
                : `${next}부터 $${g.at(-1)}$까지`;
            })
            .join(" 또는 ");
        const list: [string, string][] = [
          [
            regionT(gaussBack(groups, "closed")),
            `$[x]=n$이면 $n\\le x\\le n+1$이라고 보아 오른쪽 끝을 포함했다.`,
          ],
          [
            regionT(tR),
            `$t$가 정수라는 것을 따지지 않고 $${ft}${rs(rel)}0$의 해 ${regionT(tR, "t")}를 그대로 $x$의 범위로 보았다.`,
          ],
          ...(() => {
            const zt: number[] = [];
            const tt = signed(cs[0], P, Q, toggle(rel));
            for (let v = -40; v <= 40; v++) if (holdsIn(tt, v)) zt.push(v);
            if (!zt.length || zt.length > 80) return [];
            const W = gaussBack(runs(zt), "right");
            return [
              [
                regionT(W),
                `등호를 거꾸로 보아 $${ft}${rs(toggle(rel))}0$을 풀어 정수 $t$를 ${flipList(runs(zt))}로 잡고, ${reach(W)}로 보았다.`,
              ] as [string, string],
            ];
          })(),
          [
            regionT(gaussBack(groups, "left")),
            `$[x]=n$이면 $n<x\\le n+1$이라고 보아 정수에서 끝점이 포함되는지를 거꾸로 따졌다.`,
          ],
        ];
        return {
          branch: `${P.d === 1 && Q.d === 1 ? "t 의 근이 정수" : "t 의 근이 분수"}, ${above(rel) ? "바깥" : "사이"}`,
          slots: [text],
          answer,
          steps: [
            `$[x]=t$로 놓으면 $t$는 정수이고, 주어진 부등식은 $${tq}${rs(rel)}0$이다.`,
            `$${ft}${rs(rel)}0$이므로 ${regionT(tR, "t")}이다. 이 범위의 정수 $t$는 ${intsT}이다.`,
            `$[x]=n$이면 $n\\le x<n+1$이므로, ${backT}이다.`,
            `따라서 부등식의 해는 ${answer}이다.`,
          ],
          wrong: texts(answer, list),
        };
      },
      check([t]) {
        const inT0 = t.replace(/\[x\]/g, "x");
        const tR = solve([inT0]);
        const xR = gaussFound(tR);
        return res(writeRegion(xR), [
          ...realRoots(leftOf(inT0)),
          ...endsOf(xR),
        ]);
      },
    }),
    spec({
      key: "abs-shift-substitution-count",
      format: "단답형",
      difficulty: "응용",
      title:
        "전개된 식에서 일차식의 절댓값을 한 문자로 놓는 부등식의 정수인 해",
      ability: "understanding",
      plan: "x^2-2cx 를 (x-c)^2-c^2 으로 고쳐 (x-c)^2=|x-c|^2 임을 보고, |x-c|=t(t≥0)에 대한 이차부등식을 풀어 |x-c| 의 범위를 x 의 범위로 바꾼 뒤 정수를 센다.",
      why: "전개된 식에서 절댓값 안의 식의 제곱을 찾아내는 판단과, t≥0 으로 음수 범위를 버린 뒤 |x-c| 의 범위를 x 로 되돌리는 판단이 겹친다.",
      concepts: [1],
      pre: [ABS_FORM, QSOLVE],
      prompt: `부등식 $${T_SHIFT}$를 만족시키는 정수 $x$의 개수를 구하시오.`,
      // t 에 대한 식의 두 근 p, q 는 «x^2+a|x|+b» 꼴의 두 유형(abs-letter-solution · abs-letter-coefficients)과
      // 비 p:q 가 겹치지 않게 골랐다 — 같으면 x 를 옮기기만 한 같은 문항이다(2026-12-24 검토).
      args: [
        [2, -1, 3, "<"],
        [-1, 1, 5, "\\le"],
        [3, 2, 7, "<"],
        [1, -3, 4, "\\le"],
        [-2, 3, 5, "\\le"],
      ] as [c: number, p: number, q: number, rel: Rel][],
      make(c: number, p: number, q: number, rel: Rel) {
        need(c !== 0 && p < q, "꼴이 맞지 않습니다.");
        const [B, C] = [-(p + q), p * q];
        const inner = expr([1, -c]);
        const absTerm =
          B === 1
            ? `+|${inner}|`
            : B === -1
              ? `-|${inner}|`
              : `${B > 0 ? "+" : ""}${B}|${inner}|`;
        need(B !== 0, "절댓값의 항이 없습니다.");
        const k0 = c * c + C;
        const text = `${expr([1, -2 * c, 0])}${absTerm}${k0 ? (k0 > 0 ? `+${k0}` : `${k0}`) : ""}${rs(rel)}0`;
        const tR = monic(p, q, rel);
        const tPos = meet(tR, single("\\ge", 0));
        const xR = shift(absBack(tR), c);
        const z = ints(xR);
        need(z.length > 0, "정수가 없습니다.");
        const sq = `${expr([1, -2 * c, 0])}=(${inner})^2-${c * c}`;
        return {
          branch: `${p < 0 ? "t 의 근 하나가 음수" : p === 0 ? "t 의 근 하나가 0" : "t 의 두 근이 양수"}, ${strict(rel) ? "등호 없음" : "등호 있음"}`,
          slots: holes(T_SHIFT, text),
          answer: `$${z.length}$`,
          steps: [
            `$${sq}$이고 $(${inner})^2=|${inner}|^2$이므로 $|${inner}|=t$로 놓으면 $t\\ge 0$이고, 주어진 부등식은 $${quad(B, C, "t")}${rs(rel)}0$이다.`,
            `$${factor(p, q, "t")}${rs(rel)}0$이므로 ${regionT(tR, "t")}이다.${p < 0 ? ` 그런데 $t\\ge 0$이므로 ${regionT(tPos, "t")}이다.` : ""}`,
            `곧 ${absRegionT(tPos, `|${inner}|`)}이므로 ${regionT(xR)}이다.`,
            `이 범위의 정수 $x$는 ${listT(z)}이고, 그 개수는 $${countT(z)}$이다.`,
          ],
        };
      },
      check(s) {
        const t = fillT(T_SHIFT, s);
        const r = solve([t]);
        const c = realRoots(E(innerOf(t)));
        need(c.length === 1, "절댓값 안이 일차식이 아닙니다.");
        // |x-c| 를 y 로 놓은 식에 y=x-c 를 넣고 x 를 x+c 로 옮기면 t(=|x-c|)에 대한 식이 된다.
        const Ly = leftOf(t.replace(/\|[^|]+\|/, "(y)"));
        const G = put(
          put(Ly, "y", minus(E("x"), c[0])),
          "x",
          plus(E("x"), c[0]),
        );
        return res(n(integers(r).length), [...realRoots(G), ...endsOf(r)]);
      },
    }),
    spec({
      key: "abs-letter-coefficients",
      format: "단답형",
      difficulty: "응용",
      title: "해가 주어진 x^2+a|x|+b 꼴 부등식의 계수",
      ability: "understanding",
      plan: "|x|=t(t≥0)로 놓아 t^2+at+b 에 대한 부등식으로 보고, 주어진 x 의 해를 |x| 의 범위로 바꾸어 t^2+at+b=0 의 두 근을 읽은 뒤 근과 계수의 관계로 a, b 를 구한다.",
      why: "x 의 해에서 |x| 의 범위를 읽어 내는 판단과, 그 범위의 끝이 t 에 대한 이차방정식의 두 근이 되는 판단이 겹친다.",
      concepts: [4, 1],
      pre: [ABS_FORM, QSOLVE],
      // 해가 두 토막인 발문 셋, 세 토막인 발문 셋(묻는 값 a+b, ab, b-a 차례)
      prompt: [
        `부등식 $x^2+a|x|+b@0$의 해가 $@$ 또는 $@$일 때, 두 상수 $a$, $b$에 대하여 $a+b$의 값을 구하시오.`,
        `부등식 $x^2+a|x|+b@0$의 해가 $@$ 또는 $@$일 때, 두 상수 $a$, $b$에 대하여 $ab$의 값을 구하시오.`,
        `부등식 $x^2+a|x|+b@0$의 해가 $@$ 또는 $@$일 때, 두 상수 $a$, $b$에 대하여 $b-a$의 값을 구하시오.`,
        `부등식 $x^2+a|x|+b@0$의 해가 $@$ 또는 $@$ 또는 $@$일 때, 두 상수 $a$, $b$에 대하여 $a+b$의 값을 구하시오.`,
        `부등식 $x^2+a|x|+b@0$의 해가 $@$ 또는 $@$ 또는 $@$일 때, 두 상수 $a$, $b$에 대하여 $ab$의 값을 구하시오.`,
        `부등식 $x^2+a|x|+b@0$의 해가 $@$ 또는 $@$ 또는 $@$일 때, 두 상수 $a$, $b$에 대하여 $b-a$의 값을 구하시오.`,
      ],
      args: [
        [0, 1, 3, "<"],
        [1, 2, 5, "\\le"],
        [2, 1, 4, ">"],
        [0, 3, 4, "\\ge"],
        [1, 2, 3, "<"],
      ] as [form: number, p: number, q: number, rel: Rel][],
      make(form: number, p: number, q: number, rel: Rel) {
        need(0 < p && p < q, "두 근이 양수가 아닙니다.");
        const [a, b] = [-(p + q), p * q];
        const tR = monic(p, q, rel);
        const tPos = meet(tR, single("\\ge", 0));
        const xR = absBack(tR);
        const sol = regionT(xR);
        const value = [a + b, a * b, b - a][form];
        const calc = [
          `a+b=${a}+${b}=${a + b}`,
          `ab=(${a})\\times ${b}=${a * b}`,
          `b-a=${b}-(${a})=${b - a}`,
        ][form];
        return {
          branch: `${above(rel) ? "해가 세 토막" : "해가 두 토막"}, ${strict(rel) ? "등호 없음" : "등호 있음"}`,
          form: form + (xR.length === 3 ? 3 : 0),
          slots: [rs(rel), ...xR.map((iv) => regionT([iv]).replace(/\$/g, ""))],
          answer: `$${value}$`,
          steps: [
            `$x^2=|x|^2$이므로 $|x|=t$로 놓으면 $t\\ge 0$이고, 주어진 부등식은 $t^2+at+b${rs(rel)}0$이다.`,
            `주어진 해 ${sol}은 ${absRegionT(tPos)}와 같으므로, $t\\ge 0$에서 $t^2+at+b${rs(rel)}0$의 해는 ${regionT(tPos, "t")}이다.`,
            `${above(rel) ? "끝 $t=0$은 $t\\ge 0$에서 생긴 끝이고, 나머지 " : "이 해의 "}끝 $t=${p}$, $t=${q}$는 이차방정식 $t^2+at+b=0$의 두 근이고 이차항의 계수가 $1$이므로 $t^2+at+b=${factor(p, q, "t")}=${quad(a, b, "t")}$이다. 따라서 $a=${a}$, $b=${b}$이다.`,
            `따라서 $${calc}$이다.`,
          ],
        };
      },
      check([relS, ...pieces], form0) {
        const rel = relS.trim() as Rel;
        const form = form0 % 3;
        need(
          pieces.length === (form0 < 3 ? 2 : 3),
          "해의 토막 수가 발문과 다릅니다.",
        );
        const R = pieces.flatMap((s) => solve([s]));
        // x>0 쪽 해의 끝은 x>0 에서의 부등식 x^2+ax+b (부등호) 0 의 경계, 곧 x^2+ax+b=0 의 두 양수 근이다.
        const pos = endsOf(R).filter((v) => sign(v) > 0);
        const uniq = pos.filter(
          (v, i) => pos.findIndex((w) => same(w, v)) === i,
        );
        need(uniq.length === 2, "양수 쪽 끝이 둘이 아닙니다.");
        const a = minus(n(0), plus(uniq[0], uniq[1]));
        const b = times(uniq[0], uniq[1]);
        const back = solve([`x^2+a|x|+b${rs(rel)}0`], { a, b });
        need(
          writeRegion(back) === writeRegion(R),
          "구한 계수로 푼 해가 주어진 해와 다릅니다.",
        );
        const value = [plus(a, b), times(a, b), minus(b, a)][form];
        return res(value, [eq("a", a), eq("b", b)]);
      },
    }),
    spec({
      key: "abs-quad-vs-linear-reason",
      format: "서술형",
      difficulty: "응용",
      title: "이차식의 절댓값이 일차식보다 작은 부등식",
      ability: "understanding",
      plan: "절댓값 안의 이차식이 0 이상인 범위와 음수인 범위로 나누어 절댓값을 벗기고, 범위마다 이차부등식을 풀어 그 범위와 겹치는 부분을 모은 뒤 합친다.",
      why: "절댓값 안이 이차식이라 부호가 바뀌는 범위가 두 근으로 정해지는 판단과, 범위마다 푼 해를 그 범위와 겹쳐 합치는 판단이 겹친다.",
      concepts: [3, 2],
      pre: [ABS_SPLIT, QSOLVE, QDISC],
      prompt: `부등식 $${T_OUTER}$를 만족시키는 실수 $x$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
      args: [
        [-2, 2, 3, 0, "<"],
        [-1, 3, 1, 1, "<"],
        // 옛 [-2, 3, 2, 4](|x^2-x-6|≤2x+4)는 x 에 x-2 를 넣으면 abs-common-factor-reason 의 |x^2-5x|≤2|x| 와
        // 같은 문제였다(2026-12-24 재검토).
        [-6, 1, 2, 12, "\\le"],
        // 넷째 · 다섯째는 f>-g 쪽이 늘 성립해 절댓값을 그냥 벗겨도 답이 나오던 것을 두 식이 모두 해를 자르게 바꾸었다(2026-12-24 검토).
        // 옮기면 첫째와 같아지는 수(|x^2+2x-3|<3x+3 등)는 같은 문제라 쓰지 않는다.
        [-2, 1, 4, 2, "<"],
        [-1, 7, 1, 11, "\\le"],
      ] as [p: number, r: number, k: number, l: number, rel: Rel][],
      make(p: number, r: number, k: number, l: number, rel: Rel) {
        const f = quad(-(p + r), p * r);
        const g = expr([k, l]);
        const ng = expr([-k, -l]);
        const text = `|${f}|${rs(rel)}${g}`;
        const fmg = quad(-(p + r) - k, p * r - l);
        const fpg = quad(-(p + r) + k, p * r + l);
        const tl = turn(rel);
        const A1 = solveMonic(-(p + r) - k, p * r - l, rel);
        const A2 = solveMonic(-(p + r) + k, p * r + l, tl);
        const P = monic(p, r, "\\ge");
        const N = monic(p, r, "<");
        const R1 = meet(P, A1.region);
        const R2 = meet(N, A2.region);
        need(R1.length > 0 && R2.length > 0, "한쪽 범위에 해가 없습니다.");
        const R = join(R1, R2);
        need(regionT(R) !== regionT(R1), "합쳐도 답이 그대로입니다.");
        const answer = regionT(R);
        const e = inT(rel);
        const fg = `${f}`;
        // 우변이 절댓값 안의 일차식 하나를 품으면(k(x-s)) 그 일차식으로 묶어 푸는 풀이도 채점 줄마다 받는다.
        const s0 = -l / k;
        const common = s0 === p || s0 === r;
        const [xs, xt] = common
          ? [expr([1, -s0]), expr([1, -(s0 === p ? r : p)])]
          : ["", ""];
        const mustT = common ? `$${k > 0 ? xs : expr([-1, s0])}>0$` : "";
        // 그래프나 제곱으로 푸는 학생은 이차부등식을 풀지 않고 이차방정식의 근을 구한다(2026-12-24 재검토 — 26~30 처럼).
        const rootsOf = (B: number, C: number) => {
          const D = B * B - 4 * C;
          const s = Math.round(Math.sqrt(Math.max(D, 0)));
          need(D < 0 || (D > 0 && s * s === D), "두 근이 정수가 아닙니다.");
          return D > 0 ? [(-B - s) / 2, (-B + s) / 2] : [];
        };
        const rootT = (B: number, C: number) => {
          const r = rootsOf(B, C);
          return r.length
            ? `$${quad(B, C)}=0$의 두 근 $${r[0]}$, $${r[1]}$를 구하면`
            : `$${quad(B, C)}=0$의 판별식이 음수임을 보이면`;
        };
        const [bm, cm] = [-(p + r) - k, p * r - l];
        const [bp, cp] = [-(p + r) + k, p * r + l];
        const four = [
          ...new Set([...rootsOf(bm, cm), ...rootsOf(bp, cp)]),
        ].sort((u, w) => u - w);
        const posT = strict(rel) ? "양수" : "$0$ 이상";
        const steps: (string | Marked)[] = [
          `절댓값 안의 식 $${fg}=${factor(p, r)}$의 부호에 따라 범위를 나눈다. $${fg}\\ge 0$인 범위는 ${regionT(P)}이고, $${fg}<0$인 범위는 ${regionT(N)}이다.`,
          [
            `$${fg}\\ge 0$일 때 부등식은 $${fg}${rs(rel)}${g}$, 곧 $${fmg}${rs(rel)}0$이다. ${A1.text} 이 가운데 $${fg}\\ge 0$인 범위와 겹치는 부분은 ${regionT(R1)}이다.`,
            `$${fg}\\ge 0$일 때의 이차부등식 $${fmg}${rs(rel)}0$을 세웠으나 $${fg}\\ge 0$인 범위와 겹치는 부분을 잡지 못했다.`,
            `$${ng}${e}${fg}${e}${g}$로 바꾸어 푸는 경우에는 $${fmg}${rs(rel)}0$의 해를 구하면, $y=|${fg}|$의 그래프와 직선 $y=${g}$를 견주거나 우변이 ${posT}인 범위에서 양변을 제곱해 $(${fmg})(${fpg})${rs(rel)}0$으로 푸는 경우에는 ${rootT(bm, cm)} 이 기준의 점수를 준다.${common ? ` $|${fg}|=|${xs}||${xt}|$로 묶어 푸는 경우에는 ${strict(rel) ? `${mustT}이어야 함` : `$x=${s0}$이거나 ${mustT}이어야 함`}을 보이면 이 기준의 점수를 준다.` : ""}`,
            regionT(A1.region) !== answer
              ? `$${fg}\\ge 0$인 범위와 겹치는지 따지지 않고 ${regionT(A1.region)}를 그대로 이 범위의 해로 썼다.`
              : `$${fg}\\ge 0$인 범위를 $x\\ge ${r}$로만 보아 이 범위의 해를 ${regionT(meet(A1.region, single("\\ge", r)))}로 썼다.`,
          ],
          [
            `$${fg}<0$일 때 부등식은 $-(${fg})${rs(rel)}${g}$, 곧 $${fpg}${rs(tl)}0$이다. ${A2.text} 이 가운데 $${fg}<0$인 범위와 겹치는 부분은 ${regionT(R2)}이다.`,
            `$${fg}<0$일 때 절댓값을 부호를 바꾸어 바르게 벗겨 $${fpg}${rs(tl)}0$을 세웠으나 $${fg}<0$인 범위와 겹치는 부분을 잡지 못했다.`,
            `$${ng}${e}${fg}${e}${g}$로 바꾸어 푸는 경우에는 $${fg}${rs(tl)}${ng}$, 곧 $${fpg}${rs(tl)}0$의 해를 구하면, 그래프나 제곱으로 푸는 경우에는 ${rootT(bp, cp)} 이 기준의 점수를 준다.${common ? ` 묶어 푸는 경우에는 $|${xt}|${rs(rel)}${Math.abs(k)}$를 풀면 이 기준의 점수를 준다.` : ""}`,
            `$${fg}<0$일 때에도 절댓값을 그대로 벗겨 $${fmg}${rs(rel)}0$을 다시 풀었다.`,
          ],
          [
            `두 범위에서 구한 해를 합치면 ${answer}이다.`,
            `두 범위의 해는 구했으나 합친 범위를 바르게 쓰지 못했다.`,
            `$${ng}${e}${fg}${e}${g}$로 바꾼 경우에는 두 이차부등식의 해를 둘 다 만족시키는 범위로, 그래프로 푼 경우에는 $y=|${fg}|$의 그래프가 직선${strict(rel) ? "보다 아래에 있는" : "과 만나거나 그보다 아래에 있는"} $x$의 범위로 ${answer}을 얻으면 된다. 양변을 제곱한 경우에는 ${four.length === 4 ? "네 " : ""}근 ${listT(four)}로 부호를 정해 우변이 ${posT}인 범위에서 읽어도 된다.${common ? ` 묶어 푼 경우에는 두 조건을 함께 만족시키는 범위로 얻으면 된다.` : ""}`,
            `$${fg}<0$인 범위의 해를 빠뜨리고 ${regionT(R1)}만 답으로 썼다.`,
          ],
          `따라서 구하는 범위는 ${answer}이다.`,
        ];
        const kindOf = (s: Solved) =>
          s.kind === "all" ? "한쪽 식이 늘 성립" : "두 식 모두 인수분해";
        return {
          branch: `${A1.kind === "all" || A2.kind === "all" ? kindOf({ ...A1, kind: "all" }) : kindOf(A1)}, ${R.some((iv) => iv.lo && iv.hi && iv.lo.v === iv.hi.v) ? "한 점이 따로 듦" : strict(rel) ? "등호 없음" : "등호 있음"}`,
          slots: holes(T_OUTER, text),
          answer,
          steps,
        };
      },
      check(s) {
        const t = fillT(T_OUTER, s);
        const r = solve([t]);
        const [L, Rt] = t.split(REL);
        const f = E(L.replace(/\|/g, ""));
        const g = E(Rt);
        // 근이 없는 식은 판별식의 값을 해설에서 찾는다.
        const rootsOr = (p: Sum) => {
          const rr = realRoots(p);
          if (rr.length) return rr;
          const [a2, b2, c2] = [2, 1, 0].map((k) => coef(p, "x", k));
          return [eq("D", minus(times(b2, b2), times(n(4), times(a2, c2))))];
        };
        return res(
          writeRegion(r),
          rootsOr(minus(f, g)),
          rootsOr(plus(f, g)),
          endsOf(r),
        );
      },
    }),
    spec({
      key: "abs-common-factor-reason",
      format: "서술형",
      difficulty: "응용",
      title: "|x| 로 묶이는 절댓값 이차부등식",
      ability: "understanding",
      plan: "|x^2-ax|=|x||x-a| 로 고쳐 x=0 인 경우와 x≠0 인 경우로 나누고, x≠0 이면 양변을 |x|>0 으로 나누어 |x-a| 의 부등식을 푼 뒤 두 경우를 합친다.",
      why: "|AB|=|A||B| 로 공통인 |x| 를 찾는 판단과, |x| 로 나누기 전에 x=0 인 경우를 따로 보아 해에 넣거나 빼는 판단이 겹친다.",
      concepts: [3],
      pre: [ABS_MEAN, ABS_FORM, FACTOR],
      prompt: `부등식 $${T_COMMON}$를 만족시키는 $x$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
      args: [
        [5, 2, "\\le"],
        [2, 3, "<"],
        [-4, 3, "\\le"],
        [1, 2, "<"],
        [-6, 2, "\\le"],
      ] as [a: number, b: number, rel: Rel][],
      make(a: number, b: number, rel: Rel) {
        const inner = expr([1, -a]);
        const lhs = quad(-a, 0);
        const bT = b === 1 ? "" : `${b}`;
        const text = `|${lhs}|${rs(rel)}${bT}|x|`;
        const zeroOK = !strict(rel);
        const S = monic(a - b, a + b, rel);
        need(
          zeroOK ? !holdsIn(S, 0) : holdsIn(S, 0),
          "x=0 을 따로 보지 않아도 답이 같습니다.",
        );
        const R = zeroOK
          ? join(S, [{ lo: end(0, true), hi: end(0, true) }])
          : meet(S, join(single("<", 0), single(">", 0)));
        const answer = regionT(R);
        const e = inT(rel);
        // 좌변의 절댓값만 그냥 벗긴 $x^2-ax (rel) b|x|$ 의 해. 정답과 같으면 그 오류로는 틀린 답이 나오지 않으므로,
        // 흔한 오류를 «양변의 절댓값을 모두 그냥 벗김»으로 적는다(2026-12-24 재검토 51 · 54).
        const leftOnly = join(
          meet(
            monic(Math.min(0, a + b), Math.max(0, a + b), rel),
            single("\\ge", 0),
          ),
          meet(
            monic(Math.min(0, a - b), Math.max(0, a - b), rel),
            single("<", 0),
          ),
        );
        const dropErr =
          regionT(leftOnly) === answer
            ? `양변의 절댓값을 모두 그냥 벗겨 $${lhs}${rs(rel)}${bT}x$로 풀었다.`
            : `$|${lhs}|$를 $${lhs}$로 보아 절댓값을 그냥 벗겼다.`;
        const steps: (string | Marked)[] = [
          [
            `$${lhs}=x(${inner})$이므로 $|${lhs}|=|x||${inner}|$이고, 주어진 부등식은 $|x||${inner}|${rs(rel)}${bT}|x|$이다.`,
            `좌변을 $x(${inner})$로 인수분해했으나 절댓값을 $|x||${inner}|$로 나누어 쓰지 못했다.`,
            `양변을 제곱하여 $x^2(${inner})^2${rs(rel)}${b * b}x^2$로 놓고 $x^2$으로 묶어도 된다. $x$와 $${inner}$의 부호로 범위를 나누어 절댓값을 벗겨 푸는 경우에는 범위를 바르게 나누면 이 기준의 점수를 준다.`,
            dropErr,
          ],
          [
            zeroOK
              ? `$x=0$이면 양변이 모두 $0$이므로 부등식이 성립한다. 따라서 $x=0$은 해이다.`
              : `$x=0$이면 양변이 모두 $0$이어서 좌변이 우변보다 작지 않으므로 부등식이 성립하지 않는다. 따라서 $x=0$은 해가 아니다.`,
            `$x=0$일 때를 따로 보았으나 그때 부등식이 성립하는지를 바르게 정하지 못했다.`,
            `$x=0$을 주어진 부등식에 넣어 양변을 견주어도 된다. 범위를 나누어 푼 경우에는 경계인 $x=0$이 해${zeroOK ? "임" : "가 아님"}을 밝히면 이 기준의 점수를 준다.`,
            zeroOK
              ? `양변을 $|x|$로 나누면서 $x=0$인 경우를 빠뜨렸다.`
              : `$x=0$에서도 $|${inner}|<${b}$가 성립하므로 $x=0$도 해라고 보았다.`,
          ],
          [
            `$x\\ne 0$이면 $|x|>0$이므로 양변을 $|x|$로 나누면 $|${inner}|${rs(rel)}${b}$, 곧 $${a - b}${e}x${e}${a + b}$이다.`,
            `양변을 $|x|$로 나누었으나 $|${inner}|${rs(rel)}${b}$를 바르게 풀지 못했다.`,
            `$|${inner}|${rs(rel)}${b}$를 $-${b}${e}${inner}${e}${b}$로 고쳐 풀어도 된다. 제곱한 경우에는 $x\\ne 0$일 때 $(${inner})^2${rs(rel)}${b * b}$을, 범위를 나누어 푼 경우에는 범위마다 부등식을 풀어 $${a - b}$, $${a + b}$를 끝으로 하는 해를 얻으면 이 기준의 점수를 준다.`,
            `$|${inner}|${rs(rel)}${b}$를 $${inner}${rs(rel)}${b}$로만 풀어 $x${e}${a + b}$로 보았다.`,
          ],
          [
            zeroOK
              ? `두 경우를 합치면 ${answer}이다.`
              : `$x=0$은 해가 아니므로 ${regionT(S)}에서 $x=0$을 빼면 ${answer}이다.`,
            zeroOK
              ? `두 경우의 해는 구했으나 합친 범위를 바르게 쓰지 못했다.`
              : `두 경우의 해는 구했으나 $x=0$을 뺀 범위를 바르게 쓰지 못했다.`,
            `수직선 위에 두 경우의 해를 함께 나타내어 읽어도 된다. 범위를 나누어 푼 경우에는 범위마다의 해를 모아 ${answer}을 얻으면 된다.`,
            zeroOK
              ? `$x=0$을 빠뜨리고 ${regionT(S)}로 답했다.`
              : `$x=0$을 빼지 않고 ${regionT(S)}로 답했다.`,
          ],
          `따라서 구하는 범위는 ${answer}이다.`,
        ];
        return {
          branch: `${zeroOK ? "x=0 이 더해짐" : "x=0 이 빠짐"}, ${a > 0 ? "a 가 양수" : "a 가 음수"}`,
          slots: holes(T_COMMON, text),
          answer,
          steps,
        };
      },
      check(s) {
        const t = fillT(T_COMMON, s);
        const r = solve([t]);
        const roots = realRoots(E(innerOf(t)));
        const a = roots.find((v) => sign(v) !== 0);
        need(roots.length === 2 && !!a, "절댓값 안이 x(x-a) 꼴이 아닙니다.");
        const m = /(\d*)\|x\|$/.exec(t);
        need(!!m, "우변이 b|x| 꼴이 아닙니다.");
        const b = n(m![1] ? Number(m![1]) : 1);
        const rel = relOfText(t);
        const S = solve([`|x-(${write(a!)})|${rs(rel)}${write(b)}`]);
        return res(
          writeRegion(r),
          [E(innerOf(t))],
          [n(0)],
          endsOf(S),
          endsOf(r),
        );
      },
    }),

    /* ── 심화하 ──────────────────────────────────────────────────────────── */

    spec({
      key: "graph-abs-vs-shift",
      format: "객관식",
      difficulty: "심화하",
      title: "그래프로 정한 f(x)에 대하여 |f(x)|<f(x)+(일차식) 꼴 부등식의 해",
      ability: "reasoning",
      plan: "그림의 두 x절편과 y절편으로 f(x)를 정하고 f(x)≥0 일 때와 f(x)<0 일 때로 나눈다. f(x)≥0 이면 부등식은 일차부등식 0<mx+n 이 되고, f(x)<0 이면 -f(x)<f(x)+mx+n, 곧 2f(x)+mx+n>0 이 되므로, 범위마다 푼 해를 그 범위와 겹친 뒤 두 경우를 합친다.",
      why: "그래프에서 f(x)의 식을 정하는 판단과, f(x)의 부호로 나눈 두 경우가 일차부등식과 이차부등식으로 갈려 범위마다 해를 그 범위와 겹치는 판단이 겹친다.",
      concepts: [5, 2],
      pre: [X_CUT, ABS_SPLIT, QSOLVE],
      figure: { only: "그래프가 x축과 만나는 두 점의 x좌표와 y절편" },
      prompt: `이차함수 $y=f(x)$의 그래프가 그림과 같이 $x$축과 두 점에서 만날 때, 부등식 $|f(x)|<f(x)@$의 해는?`,
      // 우변은 f(x) 에 일차식을 더한 것이다. f(x)+k 이면 f(x)≥0 쪽이 늘 성립해, 절댓값을 어디에서나 -f(x)로 벗긴
      // 풀이도 정답이 나온다(2026-12-24 검토). 이제 f(x)≥0 쪽은 일차부등식이 범위를 자르고, f(x)<0 쪽은
      // 2f(x)+mx+n>0 이 범위를 자른다. 해의 끝에 0 이 없다(그림의 y절편으로 끝을 읽지 않게).
      args: [
        [1, -5, -1, -2, 2],
        [1, -3, 2, -2, 10],
        [-1, -4, 1, 4, 4],
        [-1, -2, 5, -4, 4],
        [2, -3, 3, -4, 28],
      ] as [a: number, p: number, r: number, m: number, l: number][],
      make(a: number, p: number, r: number, m: number, l: number) {
        need(
          p * r !== 0 && m !== 0 && l % m === 0,
          "그래프와 상수가 맞지 않습니다.",
        );
        const c0 = a * p * r;
        const fE = expr([a, -a * (p + r), c0]);
        const fF = prodT(a, p, r);
        const gT = expr([m, l]);
        const plusG = `${m > 0 ? "+" : ""}${gT}`;
        const x0 = -l / m;
        const pos = signed(a, F(p), F(r), "\\ge");
        const neg = signed(a, F(p), F(r), "<");
        const G = single(m > 0 ? ">" : "<", x0);
        const Ge = single(m > 0 ? "\\ge" : "\\le", x0);
        // 2f(x)+mx+l = 2a(x-q1)(x-q2)
        const [A2, B2, C2] = [2 * a, m - 2 * a * (p + r), 2 * a * p * r + l];
        const D = B2 * B2 - 4 * A2 * C2;
        const sD = Math.round(Math.sqrt(Math.max(D, 0)));
        need(D > 0 && sD * sD === D, "2f(x)+mx+n 이 인수분해되지 않습니다.");
        const [q1, q2] = [(-B2 - sD) / (2 * A2), (-B2 + sD) / (2 * A2)].sort(
          (u, w) => u - w,
        );
        need(
          Number.isInteger(q1) && Number.isInteger(q2),
          "근이 정수가 아닙니다.",
        );
        const twoE = expr([A2, B2, C2]);
        const twoF = prodT(2 * a, q1, q2);
        const S = signed(2 * a, F(q1), F(q2), ">");
        const Se = signed(2 * a, F(q1), F(q2), "\\ge");
        const part1 = meet(pos, G);
        const part2 = meet(neg, S);
        need(part1.length > 0 && part2.length > 0, "한 경우에 해가 없습니다.");
        const R = join(part1, part2);
        const answer = regionT(R);
        need(
          answer !== regionT(S) && answer !== regionT(G),
          "절댓값을 한쪽으로만 벗겨도 답이 같습니다.",
        );
        const list: [string, string][] = [
          [
            regionT(S),
            `$f(x)$의 부호를 따지지 않고 $|f(x)|=-f(x)$로 보아 $${twoF}>0$만 풀어 $f(x)<0$인 범위와 겹치는지 보는 것을 빠뜨렸다.`,
          ],
          [
            regionT(G),
            `$f(x)$의 부호를 따지지 않고 $|f(x)|=f(x)$로 보아 $${gT}>0$만 풀어 $f(x)\\ge 0$인 범위와 겹치는지 보는 것을 빠뜨렸다.`,
          ],
          [
            regionT(part1),
            `$f(x)<0$인 범위를 빠뜨리고 $${fF}\\ge 0$과 $${gT}>0$을 둘 다 만족시키는 범위만 답으로 썼다.`,
          ],
          [
            regionT(part2),
            `$f(x)\\ge 0$인 범위를 빠뜨리고 $${fF}<0$과 $${twoF}>0$을 둘 다 만족시키는 범위만 답으로 썼다.`,
          ],
          [
            regionT(join(G, S)),
            `범위와 겹치는지 따지지 않고 $${gT}>0$의 해와 $${twoF}>0$의 해를 그대로 합쳤다.`,
          ],
          [
            regionT(join(meet(pos, Ge), meet(neg, Se))),
            `끝점에서도 부등식이 성립한다고 보아 $${gT}\\ge 0$, $${twoF}\\ge 0$으로 풀었다.`,
          ],
        ];
        return {
          branch: `${a > 0 ? "아래로 볼록" : "위로 볼록"}, ${Math.abs(a) === 1 ? "이차항의 계수가 ±1" : "이차항의 계수가 ±1 이 아님"}`,
          slots: [plusG],
          answer,
          figure: plotX({
            curves: [{ c: through(a, p, r), name: "y=f(x)" }],
            x: [p, r],
            y: [c0],
          }),
          steps: [
            `그림에서 $f(x)=a${facX(p)}${facX(r)}$로 놓으면 $f(0)=a\\times ${paren(-p)}\\times ${paren(-r)}=${c0}$이므로 $a=${a}$이고, $f(x)=${fF}=${fE}$이다.`,
            `$f(x)\\ge 0$, 곧 ${regionT(pos)}일 때 $|f(x)|=f(x)$이므로 부등식은 $f(x)<f(x)${plusG}$, 곧 $${gT}>0$이고 ${regionT(G)}이다. 이 가운데 $f(x)\\ge 0$인 범위와 겹치는 부분은 ${regionT(part1)}이다.`,
            `$f(x)<0$, 곧 ${regionT(neg)}일 때 $|f(x)|=-f(x)$이므로 부등식은 $-f(x)<f(x)${plusG}$, 곧 $2f(x)${plusG}>0$이다. $${twoE}>0$에서 $${twoF}>0$이므로 ${regionT(S)}이고, 이 가운데 $f(x)<0$인 범위와 겹치는 부분은 ${regionT(part2)}이다.`,
            `두 경우를 합치면 구하는 해는 ${answer}이다.`,
          ],
          wrong: texts(answer, list),
        };
      },
      check([gT], _form, _choices, g) {
        const [p, r] = g.x;
        const f = parabolaOf(p, r, only(g.y));
        const ft = write(f);
        const R = solve([`|${ft}|<${ft}${gT}`]);
        const lin = E(gT.replace(/^\+/, ""));
        return withGraph(
          res(writeRegion(R), [
            ...realRoots(lin),
            ...realRoots(plus(plus(f, f), lin)),
          ]),
          { curves: [{ f, name: "y=f(x)" }], x: g.x, y: g.y },
        );
      },
    }),
    spec({
      key: "gauss-root-letter-range",
      format: "객관식",
      difficulty: "심화하",
      title: "[x]에 대한 이차부등식의 해가 주어질 때 상수의 범위",
      ability: "reasoning",
      plan: "[x]=t 로 놓으면 t 는 정수이다. 주어진 해에서 [x] 가 될 수 있는 정수를 읽고, a 와 p 의 크기에 따라 부등식을 만족시키는 정수 t 가 p 의 어느 쪽에 있는지 따져 맞는 경우를 고른 뒤, 끝의 정수는 부등식을 만족시키고 그 바깥의 정수는 만족시키지 않도록 a 의 범위를 정한다.",
      why: "주어진 x 의 범위를 정수 [x] 의 범위로 바꾸는 판단과, a 와 p 의 크기로 나눈 경우 가운데 맞는 쪽을 고르고 두 끝의 정수에서 등호를 따지는 판단이 겹친다.",
      concepts: [6, 4],
      pre: [QSOLVE, FACTOR],
      prompt: `실수 $x$에 대하여 $[x]$는 $x$보다 크지 않은 최대의 정수이다. 부등식 $([x]@)([x]-a)@0$의 해가 $@$일 때, 상수 $a$의 값의 범위는?`,
      args: [
        [2, "<", 3, 5],
        [1, "<", -3, 0],
        [-1, "\\le", -1, 2],
        [4, "\\le", 1, 4],
        [3, "\\le", -2, 3],
      ] as [p: number, rel: Rel, m: number, M: number][],
      make(p: number, rel: Rel, m: number, M: number) {
        const lt = strict(rel);
        const up = lt ? m === p + 1 : m === p;
        const down = lt ? M === p - 1 : M === p;
        need(
          up !== down && M > m,
          "주어진 정수가 p 의 한쪽에 붙어 있지 않습니다.",
        );
        const pS = p > 0 ? `-${p}` : `+${-p}`;
        const [L, H] = up ? [M, M + 1] : [m - 1, m];
        const inL = up ? !lt : lt;
        const box = (lo?: End, hi?: End): Region => [
          { ...(lo && { lo }), ...(hi && { hi }) },
        ];
        const answer = regionT(box(end(L, inL), end(H, !inL)), "a");
        const zs: number[] = [];
        for (let v = m; v <= M; v++) zs.push(v);
        const tRel = lt ? "<" : "\\le ";
        const back = lt ? "\\le " : "<";
        // 끝 L, H 를 정하는 정수와, 그 정수가 부등식을 만족시켜야 하는가
        const [jL, jH] = up ? [M, M + 1] : [m - 1, m];
        // past: 그 보기의 범위가 p 를 넘어 끝없이 뻗는다 — 끝의 조건 하나만 빠뜨려서는 나오지 않고, a 와 p 의 크기도
        // 견주지 않아야 나온다(2026-12-24 검토).
        const cond = (j: number, must: boolean, past: boolean) =>
          `${past ? `$a$와 $${p}$의 크기도 견주지 않고, ` : ""}$t=${j}$은 부등식을 ${must ? "만족시켜야" : "만족시키지 않아야"} 한다는 조건을 빠뜨렸다.`;
        const twoT = lt
          ? `$(t${pS})^2<0$을 만족시키는 정수 $t$가 없다`
          : `부등식을 만족시키는 정수는 $t=${p}$뿐이다`;
        const sideT = up
          ? `$a<${p}$이면 부등식을 만족시키는 정수 $t$는 ${lt ? `$a<t<${p}$` : `$a\\le t\\le ${p}$`}인 정수로 모두 $${p}$${lt ? "보다 작고" : " 이하이고"}, $a=${p}$이면 ${twoT}. 두 경우 모두 $${p}$보다 큰 정수 $${M}$이 해에 들지 않는다. 따라서 $a>${p}$이고, 부등식을 만족시키는 정수 $t$는 $${p}${tRel}t${tRel}a$인 정수이다.`
          : `$a>${p}$이면 부등식을 만족시키는 정수 $t$는 ${lt ? `$${p}<t<a$` : `$${p}\\le t\\le a$`}인 정수로 모두 $${p}$${lt ? "보다 크고" : " 이상이고"}, $a=${p}$이면 ${twoT}. 두 경우 모두 $${p}$보다 작은 정수 $${m}$이 해에 들지 않는다. 따라서 $a<${p}$이고, 부등식을 만족시키는 정수 $t$는 $a${tRel}t${tRel}${p}$인 정수이다.`;
        const endT = up
          ? `이런 정수가 $${m}$부터 $${M}$까지이려면 $t=${M}$은 부등식을 만족시키고 $t=${M + 1}$은 만족시키지 않아야 한다. 따라서 $${M}${tRel}a$이고 $a${back}${M + 1}$이다.`
          : `이런 정수가 $${m}$부터 $${M}$까지이려면 $t=${m}$은 부등식을 만족시키고 $t=${m - 1}$은 만족시키지 않아야 한다. 따라서 $a${tRel}${m}$이고 $${m - 1}${back}a$이다.`;
        const list: [string, string][] = [
          [
            regionT(box(end(L, true), end(H, true)), "a"),
            `$a=${L}$, $a=${H}$일 때에도 부등식을 만족시키는 정수 $t$가 $${m}$부터 $${M}$까지라고 보아 두 끝을 모두 포함했다.`,
          ],
          [
            regionT(box(end(L, !inL), end(H, inL)), "a"),
            `두 끝 $a=${L}$, $a=${H}$에서 등호를 거꾸로 따졌다.`,
          ],
          [regionT(box(end(L, inL)), "a"), cond(jH, !up, !up)],
          [regionT(box(undefined, end(H, !inL)), "a"), cond(jL, up, up)],
          [
            regionT(box(end(L, false), end(H, false)), "a"),
            `두 끝 $a=${L}$, $a=${H}$에서 등호를 따지지 않고 두 끝을 모두 빠뜨렸다.`,
          ],
        ];
        return {
          branch: `${up ? "a 가 p 보다 큼" : "a 가 p 보다 작음"}, ${lt ? "등호 없음" : "등호 있음"}`,
          slots: [pS, rs(rel), `${m}\\le x<${M + 1}`],
          answer,
          steps: [
            `$[x]=t$로 놓으면 $t$는 정수이고, 주어진 부등식은 $(t${pS})(t-a)${rs(rel)}0$이다.`,
            `해가 $${m}\\le x<${M + 1}$이므로 $[x]$가 될 수 있는 정수는 ${listT(zs)}이다. 곧 부등식을 만족시키는 정수 $t$는 $${m}\\le t\\le ${M}$인 정수이다.`,
            sideT,
            endT,
            `따라서 구하는 범위는 ${answer}이다.`,
          ],
          wrong: texts(answer, list),
        };
      },
      check([pS, relS, given]) {
        const p = -Number(pS.replace("+", ""));
        const lt = relS.trim() === "<";
        const G = solve([given]);
        const zs: number[] = [];
        for (let v = -40; v <= 40; v++) if (inRegion(G, v)) zs.push(v);
        need(
          zs.length > 1 && writeRegion(gaussFound(G)) === writeRegion(G),
          "주어진 해가 [x]의 해의 꼴이 아닙니다.",
        );
        const want = zs.join(",");
        // a 를 1/4 간격으로 옮기며 정수 t 의 모임이 같은 것을 모은다(끝은 정수이다).
        const good: number[] = [];
        for (let i = -200; i <= 200; i++) {
          const a = i / 4;
          const got: number[] = [];
          for (let t = -40; t <= 40; t++) {
            const v = (t - p) * (t - a);
            if (lt ? v < 0 : v <= 0) got.push(t);
          }
          if (got.join(",") === want) good.push(i);
        }
        need(
          good.length > 0 && good.at(-1)! - good[0] === good.length - 1,
          "a 의 범위가 이어지지 않습니다.",
        );
        const mod = (i: number) => ((i % 4) + 4) % 4;
        const [g0, g1] = [good[0], good.at(-1)!];
        need(mod(g0) <= 1 && mod(g1) % 4 !== 2, "a 의 끝이 정수가 아닙니다.");
        const lo =
          mod(g0) === 0
            ? { v: n(g0 / 4), in: true }
            : { v: n((g0 - 1) / 4), in: false };
        const hi =
          mod(g1) === 0
            ? { v: n(g1 / 4), in: true }
            : { v: n((g1 + 1) / 4), in: false };
        return res(writeRegion([{ lo, hi }], "a"), [n(zs[0]), n(zs.at(-1)!)]);
      },
    }),
    spec({
      key: "abs-band-coefficients",
      format: "단답형",
      difficulty: "심화하",
      title: "해가 주어진 |x^2+ax+c|와 상수 b 의 부등식의 계수",
      ability: "reasoning",
      plan: "|f(x)|≤b 를 -b≤f(x)≤b(또는 |f(x)|≥b 를 f(x)≥b 또는 f(x)≤-b)로 바꾸고, b>0 임을 확인한 뒤 f(x)-b=0 의 두 근이 바깥 끝, f(x)+b=0 의 두 근이 안쪽 끝임을 가려 근과 계수의 관계로 a, b 를 구하고 다른 두 끝으로 되짚는다.",
      why: "절댓값을 두 이차부등식으로 바꾸는 판단과, 주어진 해의 네 끝 가운데 어느 둘이 어느 이차방정식의 근인지 가르는 판단이 겹친다.",
      concepts: [4, 3],
      pre: [ABS_FORM, QSOLVE],
      // 해가 두 토막인 발문 셋, 세 토막인 발문 셋(묻는 값 a+b, ab, b-a 차례)
      prompt: [
        `부등식 $|x^2+ax@|@b$의 해가 $@$ 또는 $@$일 때, 두 상수 $a$, $b$에 대하여 $a+b$의 값을 구하시오.`,
        `부등식 $|x^2+ax@|@b$의 해가 $@$ 또는 $@$일 때, 두 상수 $a$, $b$에 대하여 $ab$의 값을 구하시오.`,
        `부등식 $|x^2+ax@|@b$의 해가 $@$ 또는 $@$일 때, 두 상수 $a$, $b$에 대하여 $b-a$의 값을 구하시오.`,
        `부등식 $|x^2+ax@|@b$의 해가 $@$ 또는 $@$ 또는 $@$일 때, 두 상수 $a$, $b$에 대하여 $a+b$의 값을 구하시오.`,
        `부등식 $|x^2+ax@|@b$의 해가 $@$ 또는 $@$ 또는 $@$일 때, 두 상수 $a$, $b$에 대하여 $ab$의 값을 구하시오.`,
        `부등식 $|x^2+ax@|@b$의 해가 $@$ 또는 $@$ 또는 $@$일 때, 두 상수 $a$, $b$에 대하여 $b-a$의 값을 구하시오.`,
      ],
      args: [
        [[-1, 1, 3, 5], "\\le", 1],
        [[-3, 1, 3, 7], "\\le", 0],
        [[-3, -1, 3, 5], "\\ge", 1],
        [[-4, -2, 1, 3], "<", 0],
        [[-2, 0, 6, 8], ">", 2],
      ] as [ends: number[], rel: Rel, form: number][],
      make(ends: number[], rel: Rel, form: number) {
        const [e1, e2, e3, e4] = ends;
        need(
          e1 < e2 && e2 < e3 && e3 < e4 && e1 + e4 === e2 + e3,
          "네 끝이 축에 대칭이 아닙니다.",
        );
        const a = -(e1 + e4);
        const d2 = e1 * e4 + e2 * e3;
        need(d2 % 2 === 0, "상수항이 정수가 아닙니다.");
        const d = d2 / 2;
        const b = (e2 * e3 - e1 * e4) / 2;
        need(b > 0 && d !== 0, "b 가 양수가 아니거나 상수항이 0 입니다.");
        const dS = d > 0 ? `+${d}` : `${d}`;
        const f = `x^2+ax${dS}`;
        const out = above(rel);
        const cl = !strict(rel);
        const R: Region = out
          ? [
              { hi: end(e1, cl) },
              { lo: end(e2, cl), hi: end(e3, cl) },
              { lo: end(e4, cl) },
            ]
          : [
              { lo: end(e1, cl), hi: end(e2, cl) },
              { lo: end(e3, cl), hi: end(e4, cl) },
            ];
        const value = [a + b, a * b, b - a][form];
        const calc = [
          `a+b=${plusT(a, b)}=${a + b}`,
          `ab=${paren(a)}\\times ${paren(b)}=${a * b}`,
          `b-a=${b}-${paren(a)}=${b - a}`,
        ][form];
        const e = inT(rel);
        return {
          branch: `${out ? "해가 세 토막" : "해가 두 토막"}, ${cl ? "등호 있음" : "등호 없음"}`,
          form: form + (out ? 3 : 0),
          slots: [
            dS,
            rs(rel),
            ...R.map((iv) => regionT([iv]).replace(/\$/g, "")),
          ],
          answer: `$${value}$`,
          steps: [
            out
              ? `$|${f}|${rs(rel)}b$에서 $${f}${rs(rel)}b$ 또는 $${f}${rs(turn(rel))}-b$이므로, $${f}-b${rs(rel)}0$ 또는 $${f}+b${rs(turn(rel))}0$이다.`
              : `$|${f}|${rs(rel)}b$에서 $-b${e}${f}${e}b$이므로, $${f}-b${rs(rel)}0$과 $${f}+b${rs(turn(rel))}0$을 둘 다 만족시키는 범위가 해이다.`,
            `$b\\le 0$이면 주어진 해처럼 끝이 네 개인 범위가 나오지 않으므로 $b>0$이고, $x^2+ax${dS}-b<x^2+ax${dS}+b$이다.`,
            out
              ? `$${f}-b${rs(rel)}0$의 해는 이차방정식 $${f}-b=0$의 두 근의 바깥이고 $${f}+b${rs(turn(rel))}0$의 해는 $${f}+b=0$의 두 근 사이이므로, 바깥 끝 $${e1}$, $${e4}$는 $${f}-b=0$의 두 근이고 가운데 범위의 끝 $${e2}$, $${e3}$은 $${f}+b=0$의 두 근이다.`
              : `$${f}-b${rs(rel)}0$의 해는 이차방정식 $${f}-b=0$의 두 근 사이이고 $${f}+b${rs(turn(rel))}0$의 해는 $${f}+b=0$의 두 근의 바깥이므로, 바깥 끝 $${e1}$, $${e4}$는 $${f}-b=0$의 두 근이고 안쪽 끝 $${e2}$, $${e3}$은 $${f}+b=0$의 두 근이다.`,
            `근과 계수의 관계에서 $${plusT(e1, e4)}=${e1 + e4}=-a$이고 $${paren(e1)}\\times ${paren(e4)}=${e1 * e4}=${d}-b$이므로 $a=${a}$, $b=${b}$이다.`,
            `이때 $${plusT(e2, e3)}=${e2 + e3}=-a$, $${paren(e2)}\\times ${paren(e3)}=${e2 * e3}=${d}+b$이므로 다른 두 끝도 맞는다.`,
            `따라서 $${calc}$이다.`,
          ],
        };
      },
      check([dS, relS, ...pieces], form0) {
        const rel = relS.trim() as Rel;
        const form = form0 % 3;
        need(
          pieces.length === (form0 < 3 ? 2 : 3),
          "해의 토막 수가 발문과 다릅니다.",
        );
        const R = pieces.flatMap((s) => solve([s]));
        const es = endsOf(R)
          .filter((v, i, all) => all.findIndex((w) => same(w, v)) === i)
          .sort((u, w) => size(u) - size(w));
        need(es.length === 4, "해의 끝이 넷이 아닙니다.");
        const [e1, e2, e3, e4] = es;
        const c = E(dS);
        // 바깥 끝은 f-b=0 의 근, 안쪽 끝은 f+b=0 의 근이다.
        const a = minus(n(0), plus(e1, e4));
        const b = minus(c, times(e1, e4));
        need(
          same(a, minus(n(0), plus(e2, e3))) &&
            same(b, minus(times(e2, e3), c)),
          "안쪽 끝이 같은 계수에서 나오지 않습니다.",
        );
        const back = solve([`|x^2+ax+c|${rs(rel)}b`], { a, b, c });
        need(
          writeRegion(back) === writeRegion(R),
          "구한 계수로 푼 해가 주어진 해와 다릅니다.",
        );
        return res([plus(a, b), times(a, b), minus(b, a)][form], [
          eq("a", a),
          eq("b", b),
        ]);
      },
    }),
    spec({
      key: "gauss-abs-letter",
      format: "단답형",
      // 넓이 유형을 심화하로 내린 자리를 메운다(칸마다 두 유형). |[x]| → [x] → x 로 세 번 되돌리고 끝값의 식까지
      // 세우는 유형이라 심화중에 둔다(2026-12-24 검토).
      difficulty: "심화중",
      title: "|[x]|를 한 문자로 보는 [x]에 대한 이차부등식",
      ability: "reasoning",
      plan: "[x]^2=|[x]|^2 이므로 |[x]|=s 로 놓아 s 에 대한 이차부등식을 풀고 s≥0 인 정수 s 를 고른다. |[x]|=s 에서 [x]=±s 를 모두 적고, [x]=n 이면 n≤x<n+1 임을 써서 x 의 범위로 바꾼 뒤 끝을 읽는다.",
      why: "|[x]|를 0 이상의 정수인 한 문자로 보는 판단과, 그 값에서 [x]를 두 부호로 되돌리고 다시 x 의 범위로 바꿀 때 오른쪽 끝이 다음 정수에서 열리는 판단이 겹친다.",
      concepts: [6, 1],
      pre: [ABS_MEAN, QSOLVE, FACTOR],
      prompt: [
        `실수 $x$에 대하여 $[x]$는 $x$보다 크지 않은 최대의 정수이다. 부등식 $@$의 해가 $\\alpha\\le x<\\beta$일 때, $\\alpha\\beta$의 값을 구하시오.`,
        `실수 $x$에 대하여 $[x]$는 $x$보다 크지 않은 최대의 정수이다. 부등식 $@$의 해가 $\\alpha\\le x<\\beta$ 또는 $\\gamma\\le x<\\delta$일 때, $\\beta\\delta$의 값을 구하시오. (단, $\\beta<\\gamma$)`,
        `실수 $x$에 대하여 $[x]$는 $x$보다 크지 않은 최대의 정수이다. 부등식 $@$의 해가 $\\alpha\\le x<\\beta$ 또는 $\\gamma\\le x<\\delta$일 때, $\\alpha\\gamma$의 값을 구하시오. (단, $\\beta<\\gamma$)`,
        `실수 $x$에 대하여 $[x]$는 $x$보다 크지 않은 최대의 정수이다. 부등식 $@$의 해가 $\\alpha\\le x<\\beta$ 또는 $\\gamma\\le x<\\delta$일 때, $\\beta+\\delta$의 값을 구하시오. (단, $\\beta<\\gamma$)`,
        `실수 $x$에 대하여 $[x]$는 $x$보다 크지 않은 최대의 정수이다. 부등식 $@$의 해가 $\\alpha\\le x<\\beta$ 또는 $\\gamma\\le x<\\delta$일 때, $\\gamma\\delta$의 값을 구하시오. (단, $\\beta<\\gamma$)`,
      ],
      // 묻는 값은 [x] 를 x 로 읽은 풀이와 갈리는 끝을 쓴다(2026-12-24 검토). 등호가 없으면 β, δ 가, 등호가 있으면
      // α, γ 가 그 풀이와 같게 나온다. 첫 문항은 αγ 가 넷째 문항의 답(-6)과 같아 γδ 를 묻는다.
      args: [
        [-5, 4, "<", 4],
        [-2, -8, "\\le", 0],
        [-6, 5, "\\le", 3],
        [1, -12, "<", 0],
        [-7, 10, "<", 2],
      ] as [B: number, C: number, rel: Rel, form: number][],
      make(B: number, C: number, rel: Rel, form: number) {
        need(!above(rel), "s 의 범위가 끝없이 넓습니다.");
        const D = B * B - 4 * C;
        const sD = Math.round(Math.sqrt(D));
        need(D > 0 && sD * sD === D, "근이 정수가 아닙니다.");
        const [r1, r2] = [(-B - sD) / 2, (-B + sD) / 2];
        need(Number.isInteger(r1), "근이 정수가 아닙니다.");
        const sR = monic(r1, r2, rel);
        const sPos = meet(sR, single("\\ge", 0));
        const zs = ints(sPos);
        need(zs.length > 0, "정수 s 가 없습니다.");
        const gx = [...new Set(zs.flatMap((v) => (v ? [-v, v] : [0])))].sort(
          (u, w) => u - w,
        );
        const groups = runs(gx);
        const xR = gaussBack(groups, "right");
        need(
          form === 0 ? xR.length === 1 : xR.length === 2,
          "해의 토막 수가 발문과 다릅니다.",
        );
        const es = xR.flatMap((iv) => [iv.lo!.v, iv.hi!.v]);
        const names = ["\\alpha", "\\beta", "\\gamma", "\\delta"];
        const [i, j, op] = GAUSS_ABS_ASK[form];
        const value = op === "+" ? es[i] + es[j] : es[i] * es[j];
        const backT = groups
          .map((g) => {
            const gT =
              g.length === 1
                ? `$[x]=${g[0]}$`
                : `$${g[0]}\\le [x]\\le ${g.at(-1)}$`;
            return `${gT}이면 ${regionT(gaussBack([g], "right"))}`;
          })
          .join("이고, ");
        return {
          branch: `${r1 < 0 ? "음수인 근을 버림" : "두 근이 모두 양수"}, ${xR.length === 1 ? "해가 한 토막" : "해가 두 토막"}`,
          form,
          slots: [`${absX(B, C).replace(/x/g, "[x]")}${rs(rel)}0`],
          answer: `$${value}$`,
          steps: [
            `$[x]^2=|[x]|^2$이므로 $|[x]|=s$로 놓으면 $s$는 $0$ 이상의 정수이고, 주어진 부등식은 $${quad(B, C, "s")}${rs(rel)}0$이다.`,
            `$${factor(r1, r2, "s")}${rs(rel)}0$이므로 ${regionT(sR, "s")}이다. ${r1 < 0 ? `$s\\ge 0$이므로 ${regionT(sPos, "s")}이고, ` : ""}이 범위의 정수 $s$는 ${listT(zs)}이다.`,
            `$|[x]|=s$에서 $[x]=s$ 또는 $[x]=-s$이므로 $[x]$가 될 수 있는 정수는 ${listT(gx)}이다.`,
            `$[x]=n$이면 $n\\le x<n+1$이므로, ${backT}이다. 곧 부등식의 해는 ${regionT(xR)}이다.`,
            `따라서 ${es.map((v, k) => `$${names[k]}=${v}$`).join(", ")}이므로 ${op === "+" ? `$${names[i]}+${names[j]}=${es[i]}+${paren(es[j])}=${value}$` : `$${names[i]}${names[j]}=${paren(es[i])}\\times ${paren(es[j])}=${value}$`}이다.`,
          ],
        };
      },
      check([t], form) {
        const rel = relOfText(t);
        // [x]^2=|[x]|^2 이므로 |[x]| 에 넣어 견준다(좌변 - 우변).
        const P = leftOf(t.replace(/\|\[x\]\|/g, "x").replace(/\[x\]/g, "x"));
        const ok = (v: number) => {
          const sg = sign(put(P, "x", n(Math.abs(v))));
          return rel === "<"
            ? sg < 0
            : rel === "\\le"
              ? sg <= 0
              : rel === ">"
                ? sg > 0
                : sg >= 0;
        };
        const zs: number[] = [];
        for (let v = -40; v <= 40; v++) if (ok(v)) zs.push(v);
        need(
          zs.length > 0 && zs[0] > -40 && zs.at(-1)! < 40,
          "정수 [x] 의 범위가 맞지 않습니다.",
        );
        const gs = runs(zs);
        need(
          form === 0 ? gs.length === 1 : gs.length === 2,
          "해의 토막 수가 발문과 다릅니다.",
        );
        const es = gs.flatMap((g) => [g[0], g.at(-1)! + 1]);
        const [i, j, op] = GAUSS_ABS_ASK[form];
        return res(
          n(op === "+" ? es[i] + es[j] : es[i] * es[j]),
          realRoots(P),
          es.map((v) => n(v)),
        );
      },
    }),
    spec({
      key: "square-plus-abs-square-reason",
      format: "서술형",
      difficulty: "심화하",
      title: "x^2 과 |이차식|의 합이나 차에 대한 부등식",
      ability: "reasoning",
      plan: "절댓값 안의 이차식의 부호로 범위를 나눈다. 한 범위에서는 x^2 끼리 더해져 이차부등식이 되고, 다른 범위에서는 x^2 이 지워져 일차부등식이 된다. 각 부등식을 풀어 그 범위와 겹치는 부분을 구하고 두 범위의 해를 합친다.",
      why: "절댓값 안의 식의 부호로 나눈 두 범위에서 부등식의 차수가 다르다는 판단과, 각 해를 제 범위와 겹치는 판단이 두 번 겹친다.",
      concepts: [2, 3],
      pre: [ABS_SPLIT, QSOLVE, FACTOR],
      prompt: `부등식 $${T_SQ_ABS}$를 만족시키는 $x$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
      // x^2+|A| 는 두 식 x^2+A, x^2-A 의 큰 쪽, x^2-|A| 는 작은 쪽이다. 그래서 x^2+|A|≥m · x^2-|A|≤m 은
      // 두 범위의 해를 범위와 견주지 않고 합쳐도 정답이 나온다(2026-12-24 검토). 더하면 작은 쪽, 빼면 큰 쪽만 둔다.
      args: [
        [1, 4, 0, 6, "\\le"],
        [1, -4, -12, 18, "<"],
        [1, -3, -10, 17, "\\le"],
        [-1, 6, 0, -4, "\\ge"],
        [-1, 4, -12, -6, "\\ge"],
      ] as [s: 1 | -1, p: number, q: number, m: number, rel: Rel][],
      make(s: 1 | -1, p: number, q: number, m: number, rel: Rel) {
        const A = quad(p, q);
        const D = p * p - 4 * q;
        const sD = Math.round(Math.sqrt(D));
        need(D > 0 && sD * sD === D, "절댓값 안의 식의 근이 정수가 아닙니다.");
        const [u, v] = [(-p - sD) / 2, (-p + sD) / 2];
        need(Number.isInteger(u), "절댓값 안의 식의 근이 정수가 아닙니다.");
        const Pos = monic(u, v, "\\ge");
        const Neg = monic(u, v, "<");
        // x^2+(A) (rel) m 은 이차부등식, x^2-(A) (rel) m 은 일차부등식이다.
        const QD = p * p - 8 * (q - m);
        const qs = Math.round(Math.sqrt(QD));
        need(QD > 0 && qs * qs === QD, "이차부등식의 근이 유리수가 아닙니다.");
        const [w1, w2] = [F(-p - qs, 4), F(-p + qs, 4)];
        const Qreg = signed(2, w1, w2, rel);
        const quadP = expr([2, p, q - m]);
        const qSum = expr([2, p, q]);
        const qF = factT(2 / (w1.d * w2.d), w1, w2);
        need(p !== 0, "일차부등식이 되지 않습니다.");
        const lin = expr([-p, -q]);
        const Lreg = single(-p > 0 ? rel : turn(rel), F(m + q, -p));
        const [caseQ, caseL] = s > 0 ? [Pos, Neg] : [Neg, Pos];
        const [cmpQ, cmpL] = s > 0 ? ["\\ge ", "<"] : ["<", "\\ge "];
        const quadPart = meet(Qreg, caseQ);
        const linPart = meet(Lreg, caseL);
        const R = join(quadPart, linPart);
        const answer = regionT(R);
        need(
          quadPart.length > 0 && linPart.length > 0,
          "한쪽 범위의 해가 없습니다.",
        );
        const both = s > 0 === !above(rel);
        const altHead = pairT(
          `x^2+(${A})${rs(rel)}${m}`,
          `x^2-(${A})${rs(rel)}${m}`,
          both,
        );
        const absQ = s > 0 ? A : `-(${A})`;
        const absL = s > 0 ? `-(${A})` : A;
        // 그래프로 푸는 길: s|A| (rel) m-x^2 를 |A| 와 y=±(m-x^2) 의 위아래로 읽는다.
        const side = s > 0 ? rel : turn(rel);
        need(!above(side), "|A| 가 아래에 있는 범위가 아닙니다.");
        const rhsT = s > 0 ? expr([-1, 0, m]) : expr([1, 0, -m]);
        const hitQ = [w1, w2].filter((w) => within(caseQ, fv(w)));
        const hitL = [F(m + q, -p)].filter((w) => within(caseL, fv(w)));
        need(
          hitQ.length > 0 && hitL.length > 0,
          "범위마다 만나는 점이 없습니다.",
        );
        // 그래프 풀이는 먼저 나오는 기준에만 그래프 둘을 적고, 뒤 기준은 만나는 점만 적는다(별책 한 쪽).
        // 경우마다의 기준은 만나는 점을, 합치는 기준은 위아래를 읽은 범위를 본다.
        const graphT = (caseT: string, hit: typeof hitQ, first: boolean) =>
          `${first ? `$y=|${A}|$와 $y=${rhsT}$의 그래프로 풀면` : "그래프로 풀면"} $${caseT}$에서 만나는 점의 $x$좌표 ${hit.map((w) => `$${numT(w)}$`).join(", ")}를 구하면 된다.`;
        // 다른 풀이 셋(두 식 · 그래프)을 한 문장으로: «…로 푸는 경우에는 …의 해를, 그래프로 풀면 …를 구하면 된다»
        const altT = (
          head: string,
          ineq: string,
          caseT: string,
          hit: typeof hitQ,
          first: boolean,
        ) => `${head} $${ineq}$의 해를, ${graphT(caseT, hit, first)}`;
        // 경우마다 식을 세우는 문장은 첫 풀이 줄에 한 번 적고, 채점 줄에는 그 경우의 해만 둔다(별책 한 쪽).
        const quadPre = `$${A}${cmpQ}0$이면 $|${A}|=${absQ}$이므로 좌변은 $${qSum}$이고 부등식은 $${quadP}${rs(rel)}0$이다.`;
        const linPre = `$${A}${cmpL}0$이면 $|${A}|=${absL}$이므로 좌변은 $${lin}$이고 부등식은 $${lin}${rs(rel)}${m}$이다.`;
        // 다른 풀이의 머리는 먼저 나오는 기준에만 적고, 뒤 기준은 그것을 가리킨다.
        const firstQ = s > 0;
        const quadC: Marked = [
          `$${qF}${rs(rel)}0$의 해 ${regionT(Qreg)} 가운데 $${A}${cmpQ}0$인 부분은 ${regionT(quadPart)}이다.`,
          `이차부등식은 세웠으나 그 해나 겹치는 부분을 바르게 구하지 못했다.`,
          altT(
            firstQ ? altHead : "앞 기준의 다른 풀이로는",
            `${quadP}${rs(rel)}0`,
            `${A}${cmpQ}0`,
            hitQ,
            firstQ,
          ),
          `$${A}${cmpQ}0$인 범위와 겹치는지 따지지 않고 ${regionT(Qreg)}를 그대로 썼다.`,
        ];
        const linC: Marked = [
          `$${lin}${rs(rel)}${m}$의 해 ${regionT(Lreg)} 가운데 $${A}${cmpL}0$인 부분은 ${regionT(linPart)}이다.`,
          `절댓값을 바르게 벗겨 부등식을 세웠으나 그 해나 겹치는 부분을 바르게 구하지 못했다.`,
          altT(
            firstQ ? "앞 기준의 다른 풀이로는" : altHead,
            `${lin}${rs(rel)}${m}`,
            `${A}${cmpL}0`,
            hitL,
            !firstQ,
          ),
          `$${A}${cmpL}0$일 때에도 $|${A}|=${absQ}$로 보아 이차부등식을 다시 풀었다.`,
        ];
        const steps: (string | Marked)[] = [
          `$${A}=${factor(u, v)}$이므로 $${A}\\ge 0$인 범위는 ${regionT(Pos)}, $${A}<0$인 범위는 ${regionT(Neg)}이다. ${s > 0 ? `${quadPre} ${linPre}` : `${linPre} ${quadPre}`}`,
          ...(s > 0 ? [quadC, linC] : [linC, quadC]),
          [
            `두 범위에서 구한 해를 합치면 ${answer}이다.`,
            `두 범위의 해는 구했으나 합친 범위를 바르게 쓰지 못했다.`,
            `위의 다른 풀이도 같은 범위를 얻으면 되고, 그래프로 풀면 $y=|${A}|$가 ${strict(side) ? "아래에 있는" : "아래에 있거나 만나는"} 범위를 읽으면 된다.`,
            `$${A}${cmpL}0$인 범위의 해를 빠뜨리고 ${regionT(quadPart)}만 답으로 썼다.`,
          ],
          `따라서 구하는 범위는 ${answer}이다.`,
        ];
        return {
          branch: `${s > 0 ? "x^2 에 절댓값을 더함" : "x^2 에서 절댓값을 뺌"}, ${above(rel) ? "큰 쪽" : "작은 쪽"}`,
          slots: holes(T_SQ_ABS, `x^2${s > 0 ? "+" : "-"}|${A}|${rs(rel)}${m}`),
          answer,
          steps,
        };
      },
      check(slots) {
        const t = fillT(T_SQ_ABS, slots);
        const R = solve([t]);
        const inner = innerOf(t);
        const m = E(t.split(REL).at(-1)!);
        // 채점 줄은 절댓값 안이 0 이상인 범위, 음수인 범위, 합침의 차례다.
        // x^2 에 절댓값을 더하면 0 이상인 범위가 이차부등식, 빼면 일차부등식이다.
        const quadRow = realRoots(minus(E(`x^2+(${inner})`), m));
        const linRow = realRoots(minus(E(`x^2-(${inner})`), m));
        const added = /^x\^2\+\|/.test(t);
        need(
          added || /^x\^2-\|/.test(t),
          "x^2 과 절댓값의 합이나 차가 아닙니다.",
        );
        return res(
          writeRegion(R),
          added ? quadRow : linRow,
          added ? linRow : quadRow,
          endsOf(R),
        );
      },
    }),
    spec({
      key: "root-of-square-split-reason",
      format: "서술형",
      difficulty: "심화하",
      title: "근호 안이 완전제곱식인 부등식",
      ability: "reasoning",
      plan: "근호 안의 식을 완전제곱식 (x-c)^2 으로 고쳐 √((x-c)^2)=|x-c| 로 바꾸고, x≥c 일 때와 x<c 일 때로 나누어 각각 이차부등식을 푼 뒤 그 범위와 겹치는 부분을 모아 합친다.",
      why: "근호 안의 식이 완전제곱식임을 알아보고 √(A^2)=|A| 로 바꾸는 판단과, x-c 의 부호로 나눈 두 범위에서 해를 제 범위와 겹치는 판단이 겹친다.",
      concepts: [2],
      pre: [ABS_MEAN, ABS_SPLIT, QSOLVE],
      prompt: `부등식 $${T_ROOT}$를 만족시키는 $x$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
      // 이차식 ≤ (양수)×|x-c| 꼴은 두 범위의 해를 범위와 견주지 않고 합쳐도 정답이 나온다(2026-12-24 검토). 그래서
      // 모두 «이차식 ≥ (양수)×|x-c|» 꼴이다. 둘째 · 셋째 문항은 다른 문항(24 · 81)과 같은 문제여서 수를 바꿨다.
      args: [
        [-2, 2, 5, 6, ">"],
        [3, 3, 0, -19, "\\ge"],
        [4, 2, -3, -22, ">"],
        [2, 3, -1, -18, ">"],
        [-1, 2, -1, -8, "\\ge"],
      ] as [c: number, k: number, p: number, q: number, rel: Rel][],
      make(c: number, k: number, p: number, q: number, rel: Rel) {
        need(
          c !== 0 && p !== -2 * c,
          "근호를 벗기지 않고도 한 문자로 풀립니다.",
        );
        const g = quad(p, q);
        const lin = expr([1, -c]);
        const sq = quad(-2 * c, c * c);
        const kT = k === 1 ? "" : `${k}`;
        const q1 = quad(p - k, q + k * c);
        const q2 = quad(p + k, q - k * c);
        const S1 = solveMonic(p - k, q + k * c, rel);
        const S2 = solveMonic(p + k, q - k * c, rel);
        const P1 = meet(S1.region, single("\\ge", c));
        const P2 = meet(S2.region, single("<", c));
        need(P1.length > 0 && P2.length > 0, "한쪽 범위의 해가 없습니다.");
        const R = join(P1, P2);
        const answer = regionT(R);
        const both = above(rel);
        const altHead = pairT(
          `${g}${rs(rel)}${kT}(${lin})`,
          `${g}${rs(rel)}-${kT}(${lin})`,
          both,
        );
        // 그래프로 푸는 길: 포물선 y=g 와 꺾인 직선 y=k|x-c| 가 범위마다 만나는 점
        const meetAt = (
          b: number,
          c0: number,
          keep: (x: number) => boolean,
        ) => {
          const D = b * b - 4 * c0;
          const s = Math.round(Math.sqrt(Math.max(D, 0)));
          need(
            D > 0 && s * s === D && (b + s) % 2 === 0,
            "만나는 점이 정수가 아닙니다.",
          );
          return [(-b - s) / 2, (-b + s) / 2].filter(keep);
        };
        const hit1 = meetAt(p - k, q + k * c, (x) => x >= c);
        const hit2 = meetAt(p + k, q - k * c, (x) => x < c);
        const upT = above(rel)
          ? strict(rel)
            ? "위에 있는"
            : "위에 있거나 만나는"
          : strict(rel)
            ? "아래에 있는"
            : "아래에 있거나 만나는";
        const graphT = (side: string, hit: number[]) =>
          `$y=${g}$와 $y=${kT}|${lin}|$의 그래프를 그려 $${side}$에서 두 그래프가 만나는 점의 $x$좌표 ${listT(hit)}를 구하고 포물선이 꺾인 직선보다 ${upT} 범위를 읽어도 된다.`;
        const steps: (string | Marked)[] = [
          [
            `$${sq}=(${lin})^2$이므로 $\\sqrt{${sq}}=|${lin}|$이고, 주어진 부등식은 $${g}${rs(rel)}${kT}|${lin}|$이다.`,
            `근호 안의 식을 $(${lin})^2$으로 고쳤으나 $\\sqrt{(${lin})^2}$을 $|${lin}|$로 쓰지 못했다.`,
            `$x\\ge ${c}$이면 $\\sqrt{${sq}}=${lin}$이고 $x<${c}$이면 $\\sqrt{${sq}}=-(${lin})$임을 밝혀 범위를 나누어도 된다.`,
            `$\\sqrt{(${lin})^2}=${lin}$으로 보아 범위를 나누지 않고 $${q1}${rs(rel)}0$만 풀었다.`,
          ],
          [
            `$x\\ge ${c}$일 때 $|${lin}|=${lin}$이므로 부등식은 $${g}${rs(rel)}${kT}(${lin})$, 곧 $${q1}${rs(rel)}0$이다. ${S1.text} 이 가운데 $x\\ge ${c}$인 부분은 ${regionT(P1)}이다.`,
            `$x\\ge ${c}$일 때의 이차부등식은 세웠으나 그 해나 $x\\ge ${c}$인 범위와 겹치는 부분을 바르게 구하지 못했다.`,
            `${altHead} $${q1}${rs(rel)}0$을 풀어 그 해를 구하면 이 기준의 점수를 준다. ${graphT(`x\\ge ${c}`, hit1)}`,
            `$x\\ge ${c}$인 범위와 겹치는지 따지지 않고 ${regionT(S1.region)}를 그대로 이 범위의 해로 썼다.`,
          ],
          [
            `$x<${c}$일 때 $|${lin}|=-(${lin})$이므로 부등식은 $${g}${rs(rel)}-${kT}(${lin})$, 곧 $${q2}${rs(rel)}0$이다. ${S2.text} 이 가운데 $x<${c}$인 부분은 ${regionT(P2)}이다.`,
            `$x<${c}$일 때 절댓값을 부호를 바꾸어 바르게 벗겨 이차부등식을 세웠으나 그 해나 범위와 겹치는 부분을 바르게 구하지 못했다.`,
            `${altHead} $${q2}${rs(rel)}0$을 풀어 그 해를 구하면 이 기준의 점수를 준다. ${graphT(`x<${c}`, hit2)}`,
            `$x<${c}$인 범위와 겹치는지 따지지 않고 ${regionT(S2.region)}를 그대로 이 범위의 해로 썼다.`,
          ],
          [
            `두 범위에서 구한 해를 합치면 ${answer}이다.`,
            `두 범위의 해는 구했으나 합친 범위를 바르게 쓰지 못했다.`,
            `${both ? "두 부등식을 둘 다 만족시키는" : "두 부등식 가운데 적어도 하나를 만족시키는"} 범위로 풀거나 그래프로 읽은 경우에는 그렇게 얻은 범위 ${answer}을 답으로 쓰면 된다.`,
            `$x<${c}$인 범위의 해를 빠뜨리고 ${regionT(P1)}만 답으로 썼다.`,
          ],
          `따라서 구하는 범위는 ${answer}이다.`,
        ];
        return {
          branch: `${above(rel) ? "큰 쪽" : "작은 쪽"}, ${strict(rel) ? "등호 없음" : "등호 있음"}`,
          slots: holes(T_ROOT, `${g}${rs(rel)}${kT}\\sqrt{${sq}}`),
          answer,
          steps,
        };
      },
      check(s) {
        const t = fillT(T_ROOT, s);
        const m = /\\sqrt\{([^{}]*)\}/.exec(t);
        need(!!m, "근호가 없습니다.");
        const inside = E(m![1]);
        const rr = realRoots(inside).filter(
          (v, i, all) => all.findIndex((w) => same(w, v)) === i,
        );
        need(rr.length === 1, "근호 안이 완전제곱식이 아닙니다.");
        const h = E(`x-(${write(rr[0])})`);
        need(same(inside, times(h, h)), "근호 안이 완전제곱식이 아닙니다.");
        const rel = relOfText(t);
        const [gT, rhs] = t.split(REL);
        const kT = rhs.replace(/\\sqrt\{[^{}]*\}$/, "").trim();
        const k = n(kT === "" ? 1 : Number(kT));
        const R = solve([`${gT}${rs(rel)}${write(k)}|x-(${write(rr[0])})|`]);
        const g = E(gT);
        return res(
          writeRegion(R),
          [times(h, h)],
          realRoots(minus(g, times(k, h))),
          realRoots(plus(g, times(k, h))),
          endsOf(R),
        );
      },
    }),

    /* ── 심화중 ──────────────────────────────────────────────────────────── */

    spec({
      key: "abs-vs-abs-product",
      format: "객관식",
      // 해를 보기로 두지 않고 정수의 개수를 묻게 바꾼 뒤(2026-12-24 검토), 중첩 절댓값 유형을 심화중으로 내린
      // 자리를 메워 심화상에 둔다(칸마다 두 유형).
      difficulty: "심화상",
      title: "이차식의 절댓값과 일차식의 절댓값을 견주는 부등식의 정수인 해",
      ability: "reasoning",
      plan: "양변이 모두 0 이상이므로 양변을 제곱해도 부등호는 그대로이다. f^2-g^2=(f-g)(f+g) 로 인수분해하고, 두 인수의 부호가 같은 경우(또는 다른 경우)를 둘로 나누어 각 경우마다 두 이차부등식을 둘 다 만족시키는 범위를 구한 뒤 합친다. 해가 끝이 있는 범위이면 그 안의 정수를, 끝없이 넓으면 해가 아닌 범위의 정수를 센다.",
      why: "양변이 0 이상임을 확인하고 제곱하는 판단과, 곱의 부호를 두 인수의 부호가 같은지 다른지로 나누어 두 경우를 합치는 판단이 겹친다. 끝값이 해에 드는지에 따라 세는 정수가 달라진다.",
      concepts: [3, 2],
      pre: [ABS_MEAN, ABS_FORM, FACTOR],
      // 해를 보기로 두면 보기의 수를 넣어 보아 지울 수 있다(2026-12-24 검토). 정수인 해의 개수(곱이 음수 쪽)나
      // 해가 아닌 정수의 개수(곱이 양수 쪽 — 해가 끝없이 넓다)를 묻는다.
      prompt: [
        `부등식 $${T_VS_ABS}$를 만족시키는 정수 $x$의 개수는?`,
        `부등식 $${T_VS_ABS}$를 만족시키지 않는 정수 $x$의 개수는?`,
      ],
      // f+g 가 늘 양수이면 절댓값을 그냥 벗긴 풀이가 답을 내므로, 두 인수 모두 근이 둘이다. 첫째 · 셋째는 다른 문항과
      // 같은 문제이거나(넷째를 옮긴 것) 개수가 같아 수를 바꿨다.
      // 곱의 부호를 가른 두 경우에 모두 정수가 들게 한다 — 옛 [[-6, 1], [0, 3]] · [[-4, 3], [-1, 4]] 는 한 경우
      // (0<x<1 · 3<x<4)를 빠뜨려도 세는 정수가 같았다(2026-12-24 재검토 127 · 129).
      // 수 하나를 바꾸면 우연히 완전제곱이 되어 답이 같은 수는 쓰지 않는다(아래 셋째).
      args: [
        [[-7, 1], [-1, 3], ">", 4],
        [[-1, 4], [-6, 1], "<", 1],
        // [[-2, 4], [0, 6]](|x^2-4x-4|<|2x-4|)는 -4 를 +4 로 바꾼 (x-2)^2<|2x-4| 도 답이 2 라 변조를 못 가린다.
        [[-3, 3], [-1, 5], "<", 0],
        // 옛 [[1, 6], [-2, 3]] 은 절댓값을 그냥 벗겨도 세는 정수가 4개로 같았다.
        [[-6, 1], [-3, 4], "\\ge", 2],
        // 옛 [[-4, 2], [0, 4]](|x^2-x-4|≤|3x-4|)는 x 에 1-x 를 넣으면 abs-ge-linear-reason 의 |x^2-x-4|≥3x+1 과
        // 같은 두 이차식이었다(2026-12-24 재검토).
        [[-1, 5], [-5, 3], "\\le", 3],
      ] as [
        a: [number, number],
        b: [number, number],
        rel: Rel,
        under: number,
      ][],
      make(
        [a1, a2]: [number, number],
        b: [number, number],
        rel: Rel,
        under: number,
      ) {
        // f-g 의 두 근 a1, a2, f+g 의 두 근 b[0], b[1]
        const [sb, pb] = [b[0] + b[1], b[0] * b[1]];
        const sa = a1 + a2;
        const pa = a1 * a2;
        const [p, k] = [-(sa + sb) / 2, (sa - sb) / 2];
        const [q, r] = [(pa + pb) / 2, (pb - pa) / 2];
        need(
          [p, k, q, r].every(Number.isInteger) && k !== 0,
          "계수가 정수가 아닙니다.",
        );
        const f = quad(p, q);
        const g = expr([k, r]);
        // 일차식의 계수가 음수이면 |−g| 로 적는다. 그러면 f−g 와 f+g 의 자리가 바뀐다.
        const neg = k < 0;
        const gS = neg ? expr([-k, -r]) : g;
        const fm = quad(-sa, pa);
        const fp = quad(-sb, pb);
        const roots = [a1, a2, ...b].sort((u, w) => u - w);
        need(new Set(roots).size === roots.length, "근이 겹칩니다.");
        const R = chart(roots, rel);
        const answer = regionT(R);
        // 곱이 양수 쪽이면 해가 끝없이 넓어 해가 아닌 정수를 센다.
        const form = above(rel) ? 1 : 0;
        const aim = (X: Region) => (form ? comp(X) : X);
        const bounded = (X: Region) =>
          X.length > 0 && X.every((iv) => iv.lo && iv.hi);
        need(bounded(aim(R)), "셀 범위가 끝없이 넓습니다.");
        const zR = ints(aim(R));
        need(zR.length > 0, "셀 정수가 없습니다.");
        const value = zR.length;
        const fmF = factor(a1, a2);
        const fpF = factor(b[0], b[1]);
        const minusR = monic(a1, a2, rel);
        const plusR = monic(b[0], b[1], rel);
        // 곱의 부호는 두 인수의 부호로 가른다(이차부등식만 쓴다).
        const up = above(rel);
        const [r1, r2] = up ? [rel, rel] : [turn(rel), rel];
        const case1 = meet(monic(a1, a2, r1), monic(b[0], b[1], r2));
        const case2 = meet(
          monic(a1, a2, turn(r1)),
          monic(b[0], b[1], turn(r2)),
        );
        need(
          regionT(join(case1, case2)) === regionT(R),
          "두 경우를 합친 해가 다릅니다.",
        );
        const caseT = (ra: Rel, rb: Rel, C: Region) =>
          `$${fm}${rs(ra)}0$이고 $${fp}${rs(rb)}0$인 경우: $${fmF}${rs(ra)}0$에서 ${regionT(monic(a1, a2, ra))}, $${fpF}${rs(rb)}0$에서 ${regionT(monic(b[0], b[1], rb))}이므로 ${C.length ? `둘 다 만족시키는 범위는 ${regionT(C)}이다` : "둘 다 만족시키는 $x$는 없다"}.`;
        const signText = [
          strict(rel)
            ? `곱이 ${up ? "양수" : "음수"}이려면 두 인수의 부호가 ${up ? "같아야" : "달라야"} 한다.`
            : `곱이 ${up ? "양수" : "음수"} 또는 $0$이려면 두 인수의 부호가 ${up ? "같거나" : "다르거나"} 어느 하나가 $0$이어야 한다.`,
          caseT(r1, r2, case1),
          caseT(turn(r1), turn(r2), case2),
        ];
        // 틀린 풀이로 잡은 해 X 에서 센 개수와 그 셈. 셀 범위가 끝없이 넓거나 정수가 없으면 보기로 두지 않는다.
        const raw: [number, string][] = [];
        const add = (X: Region, why: string) => {
          const T = aim(X);
          if (!bounded(T)) return;
          const z = ints(T);
          if (!z.length) return;
          raw.push([
            z.length,
            `${why} ${form ? `해가 아닌 범위를 ${regionT(T)}로 잡아` : `해를 ${regionT(X)}로 잡아`} 정수를 $${howMany(z)}$개로 셌다.`,
          ]);
        };
        add(
          neg ? plusR : minusR,
          `양변의 절댓값을 그냥 벗겨 $${f}${rs(rel)}${gS}$, 곧 $${neg ? fpF : fmF}${rs(rel)}0$만 풀고,`,
        );
        add(
          chart(roots, turn(rel)),
          `$(${fm})(${fp})${rs(rel)}0$에서 부등호의 방향을 거꾸로 읽어`,
        );
        add(
          meet(minusR, plusR),
          above(rel)
            ? `두 인수가 모두 양수인 경우만 보고 두 인수가 모두 음수인 경우를 빠뜨려`
            : `곱이 음수이려면 두 인수가 모두 음수여야 한다고 잘못 보아`,
        );
        add(
          chart(roots, toggle(rel)),
          strict(rel)
            ? `곱이 $0$이 되는 점도 해에 넣어`
            : `곱이 $0$이 되는 점을 해에서 빼고`,
        );
        add(
          join(minusR, plusR),
          `두 인수 가운데 하나라도 $${fmF}${rs(rel)}0$, $${fpF}${rs(rel)}0$을 만족시키면 해라고 보아`,
        );
        // 일차식의 절댓값을 그냥 벗겨 |f| (rel) g 로 푼 경우: f-g (rel) 0 과 f+g (반대) 0 을 «이고»(작은 쪽) · «또는»(큰 쪽)으로
        {
          const [P, Q] = neg ? [b, [a1, a2]] : [[a1, a2], b];
          const X = (above(rel) ? join : meet)(
            monic(P[0], P[1], rel),
            monic(Q[0], Q[1], turn(rel)),
          );
          add(
            X,
            `일차식의 절댓값을 그냥 벗겨 ${above(rel) ? `$${f}${rs(rel)}${gS}$ 또는 $${f}${rs(turn(rel))}-(${gS})$` : `$-(${gS})${rs(rel)}${f}${rs(rel)}${gS}$`}로 풀고,`,
          );
        }
        // 토막마다 끝값의 차를 그대로 정수의 개수로 본 경우
        {
          const ivs = aim(R);
          const total = ivs.reduce((u, iv) => u + iv.hi!.v - iv.lo!.v, 0);
          raw.push([
            total,
            spanWrong(ivs, total, form ? "해가 아닌 범위" : "해"),
          ]);
        }
        // 두 토막 가운데 한 토막만 센 경우
        for (const iv of aim(R)) {
          const z = ints([iv]);
          if (z.length)
            raw.push([
              z.length,
              `${form ? "해가 아닌 범위" : "해"} ${regionT(aim(R))} 가운데 ${regionT([iv])}의 정수만 $${howMany(z)}$개로 셌다.`,
            ]);
        }
        const zs = zR;
        return {
          branch: `${above(rel) ? "곱이 양수" : "곱이 음수"}, ${strict(rel) ? "등호 없음" : "등호 있음"}`,
          form,
          slots: holes(T_VS_ABS, `|${f}|${rs(rel)}|${gS}|`),
          answer: `$${value}$`,
          steps: [
            `양변이 모두 $0$ 이상이므로 양변을 제곱해도 부등호의 방향은 그대로이다. 곧 주어진 부등식은 $(${f})^2-(${gS})^2${rs(rel)}0$과 같다.`,
            `$(${f})^2-(${gS})^2=\\{(${f})-(${gS})\\}\\{(${f})+(${gS})\\}=(${neg ? fp : fm})(${neg ? fm : fp})$이고, $${fm}=${fmF}$, $${fp}=${fpF}$이다.`,
            ...signText,
            `따라서 두 경우를 합친 ${answer}이 부등식의 해이다.`,
            form
              ? `해가 아닌 $x$의 범위는 ${regionT(aim(R))}이고, 이 범위의 정수는 ${spanT(zs)}이므로 그 개수는 $${howMany(zs)}$이다.`
              : `이 범위의 정수는 ${spanT(zs)}이므로 그 개수는 $${howMany(zs)}$이다.`,
          ],
          wrong: ordered(value, raw, under),
        };
      },
      check(s, form) {
        const t = fillT(T_VS_ABS, s);
        const [L, Rt] = t.split(REL);
        const f = E(L.replace(/\|/g, ""));
        const g = E(Rt.replace(/\|/g, ""));
        const R = solve([t]);
        let c = 0;
        for (let v = -80; v <= 80; v++)
          if (inRegion(R, v) === (form === 0)) {
            need(Math.abs(v) < 80, "셀 정수가 끝없이 많습니다.");
            c++;
          }
        return res(n(c), [...realRoots(minus(f, g)), ...realRoots(plus(f, g))]);
      },
    }),
    spec({
      key: "gauss-symmetric-length",
      format: "객관식",
      difficulty: "심화중",
      title: "[x]에 대한 이차부등식의 해의 길이로 정하는 상수의 범위",
      ability: "reasoning",
      plan: "[x]=t 로 놓아 (t-p)^2 과 p^2-k 를 견주는 꼴로 고친다. 부등식을 만족시키는 정수 t 는 p 에 대칭으로 놓이므로 해의 길이에서 p 와의 거리가 몇까지인지 정하고, 그 거리의 제곱과 p^2-k 의 크기를 비교해 k 의 범위를 구한다.",
      why: "정수 [x] 가 p 를 가운데로 하여 대칭으로 놓인다는 판단과, 정수의 개수를 p^2-k 의 범위로 바꿀 때 두 끝의 등호를 따지는 판단이 겹친다.",
      concepts: [6, 4],
      pre: [QSOLVE, FACTOR],
      prompt: `실수 $x$에 대하여 $[x]$는 $x$보다 크지 않은 최대의 정수이다. 부등식 $[x]^2@[x]+k@0$의 해가 $\\alpha\\le x<\\beta$이고 $\\beta-\\alpha=@$일 때, 상수 $k$의 값의 범위는?`,
      args: [
        [2, 3, "<"],
        [-1, 5, "\\le"],
        [4, 5, "<"],
        [-3, 3, "\\le"],
        [1, 7, "<"],
      ] as [p: number, L: number, rel: Rel][],
      make(p: number, L: number, rel: Rel) {
        need(L % 2 === 1 && L >= 3 && p !== 0, "해의 길이가 홀수가 아닙니다.");
        const N = (L - 1) / 2;
        const lt = strict(rel);
        const pT = -2 * p > 0 ? `+${-2 * p}` : `${-2 * p}`;
        const [lo, hi] = [p * p - (N + 1) ** 2, p * p - N * N];
        // < : N^2 < p^2-k ≤ (N+1)^2 → lo ≤ k < hi,  ≤ : N^2 ≤ p^2-k < (N+1)^2 → lo < k ≤ hi
        const box = (
          l: number,
          li: boolean,
          h: number,
          hi2: boolean,
        ): Region => [{ lo: end(l, li), hi: end(h, hi2) }];
        const answer = regionT(box(lo, lt, hi, !lt), "k");
        const ts: number[] = [];
        for (let v = p - N; v <= p + N; v++) ts.push(v);
        const D = `${p * p}-k`;
        const cmp = lt ? "<" : "\\le ";
        const list: [string, string][] = [
          [
            regionT(box(lo, !lt, hi, lt), "k"),
            `두 끝 $k=${lo}$, $k=${hi}$에서 등호를 거꾸로 따졌다.`,
          ],
          [
            regionT(box(lo, true, hi, true), "k"),
            `$k=${lo}$, $k=${hi}$일 때에도 정수 $t$가 $${L}$개라고 보아 두 끝을 모두 포함했다.`,
          ],
          [
            regionT(
              box(p * p - (N + 2) ** 2, lt, p * p - (N + 1) ** 2, !lt),
              "k",
            ),
            `$\\beta=${p + N + 1}$이므로 $[x]$가 $${p + N + 1}$까지 된다고 보아 $${p}$와의 거리를 $${N + 1}$까지로 잡아 $${(N + 1) ** 2}${cmp}${D}${lt ? "\\le " : "<"}${(N + 2) ** 2}$으로 풀었다.`,
          ],
          [
            regionT(box(p * p - (N + 1), lt, p * p - N, !lt), "k"),
            `$(t${p > 0 ? `-${p}` : `+${-p}`})^2${cmp}${D}$에서 제곱을 빠뜨려 $|t${p > 0 ? `-${p}` : `+${-p}`}|${cmp}${D}$로 보고, $${N}${lt ? "<" : "\\le "}${D}${lt ? "\\le " : "<"}${N + 1}$으로 풀었다.`,
          ],
          [
            regionT(box(lo, false, hi, false), "k"),
            `두 끝 $k=${lo}$, $k=${hi}$에서 등호를 따지지 않고 두 끝을 모두 빠뜨렸다.`,
          ],
        ];
        return {
          branch: `${lt ? "등호 없음" : "등호 있음"}, ${p > 0 ? "축이 양수" : "축이 음수"}`,
          slots: [pT, rs(rel), `${L}`],
          answer,
          steps: [
            `$[x]=t$로 놓으면 $t$는 정수이고, 주어진 부등식은 $t^2${pT}t+k${rs(rel)}0$, 곧 $(t${p > 0 ? `-${p}` : `+${-p}`})^2${rs(rel)}${D}$이다.`,
            `이 부등식을 만족시키는 정수 $t$는 $${p}$를 가운데로 하여 대칭으로 놓이고, 그런 정수가 $${p - N}$부터 $${p + N}$까지이면 해는 $${p - N}\\le x<${p + N + 1}$이다. 해의 길이가 $${L}$이므로 정수 $t$는 ${listT(ts)}이고, $${p}$와의 거리는 $${N}$까지이다.`,
            `따라서 $(t${p > 0 ? `-${p}` : `+${-p}`})^2=${N * N}$인 $t$는 부등식을 만족시키고 $(t${p > 0 ? `-${p}` : `+${-p}`})^2=${(N + 1) ** 2}$인 $t$는 만족시키지 않아야 하므로 $${N * N}${cmp}${D}$이고 $${D}${lt ? "\\le " : "<"}${(N + 1) ** 2}$이다.`,
            `곧 $${p * p}-${(N + 1) ** 2}${lt ? "\\le " : "<"}k${cmp}${p * p}-${N * N}$이므로 구하는 범위는 ${answer}이다.`,
          ],
          wrong: texts(answer, list),
        };
      },
      check([pT, relS, LS]) {
        const lt = relS.trim() === "<";
        const B = Number(pT);
        const L = Number(LS);
        // k 를 1/4 간격으로 옮기며 정수 t 의 모임이 이어지고 개수가 L 인 것을 모은다.
        const good: number[] = [];
        for (let i = -400; i <= 400; i++) {
          const k = i / 4;
          const got: number[] = [];
          for (let t = -60; t <= 60; t++) {
            const v = t * t + B * t + k;
            if (lt ? v < 0 : v <= 0) got.push(t);
          }
          if (got.length === L && got.at(-1)! - got[0] === L - 1) good.push(i);
        }
        need(
          good.length > 0 && good.at(-1)! - good[0] === good.length - 1,
          "k 의 범위가 이어지지 않습니다.",
        );
        const mod = (i: number) => ((i % 4) + 4) % 4;
        const [g0, g1] = [good[0], good.at(-1)!];
        const lo =
          mod(g0) === 0
            ? { v: n(g0 / 4), in: true }
            : { v: n((g0 - 1) / 4), in: false };
        const hi =
          mod(g1) === 0
            ? { v: n(g1 / 4), in: true }
            : { v: n((g1 + 1) / 4), in: false };
        return res(writeRegion([{ lo, hi }], "k"), [lo.v, hi.v]);
      },
    }),
    spec({
      key: "abs-split-coefficients",
      format: "단답형",
      difficulty: "심화중",
      title: "해가 주어진 x^2+a|x-c|+b<0 의 계수",
      ability: "reasoning",
      plan: "해의 두 끝이 c 의 어느 쪽에 있는지 보고 경우를 나눈다. 두 끝이 c 의 양쪽에 있으면 왼쪽 끝은 x<c 에서의 식, 오른쪽 끝은 x≥c 에서의 식의 근이므로 두 식에 넣어 연립하고, 두 끝이 c 의 한쪽에 있으면 그쪽 식의 두 근이므로 근과 계수의 관계를 쓴다. 구한 a, b 로 다른 쪽 범위에 해가 생기지 않는지 되짚는다.",
      why: "해의 두 끝이 c 의 양쪽인지 한쪽인지에 따라 절댓값을 벗기는 방법을 고르는 판단과, 구한 계수로 다른 범위에 해가 더 생기지 않는지 되짚는 판단이 겹친다.",
      concepts: [4, 2],
      pre: [ABS_SPLIT, QSOLVE],
      prompt: `부등식 $x^2+a|x@|+b<0$의 해가 $@<x<@$일 때, 두 상수 $a$, $b$에 대하여 $a+b$의 값을 구하시오.`,
      // 끝과 c 의 거리가 1 이면 그 끝 하나를 넣은 식이 곧 1+a+b=0 이라 a+b 가 나온다. 두 끝이 c 보다 크면
      // |x-c| 를 그냥 벗겨도 같은 a, b 가 나온다(2026-12-24 검토). 그래서 끝은 c 에서 2 이상 떨어지고, 한쪽에 있는
      // 문항은 두 끝이 c 보다 작다. 셋째 · 넷째를 이에 맞춰 바꿨다(x^2-4|x-2|-13 은 다른 문항과 같은 식이라 쓰지 않는다).
      args: [
        [1, -2, 3],
        [2, -2, 4],
        [-3, -5, 3],
        [2, -3, 0],
        [3, -2, 1],
      ] as [c: number, al: number, be: number][],
      make(c: number, al: number, be: number) {
        const cS = c > 0 ? `-${c}` : `+${-c}`;
        const lin = expr([1, -c]);
        const straddle = al < c && c < be;
        need(straddle || c < al || be < c, "끝이 c 와 같습니다.");
        let a: number;
        let b: number;
        let mid: string[];
        if (straddle) {
          // al^2 - a(al-c) + b = 0, be^2 + a(be-c) + b = 0
          a = (al * al - be * be) / (al + be - 2 * c);
          b = -be * be - a * (be - c);
          need(
            Number.isInteger(a) && Number.isInteger(b),
            "계수가 정수가 아닙니다.",
          );
          mid = [
            `해의 두 끝 $x=${al}$, $x=${be}$에서 좌변은 $0$이다. $${al}<${c}<${be}$이므로 $x=${al}$에서는 $|${lin}|=-(${lin})=${c - al}$, $x=${be}$에서는 $|${lin}|=${lin}=${be - c}$이다.`,
            `따라서 $${al * al}+${ka(c - al)}a+b=0$, $${be * be}+${ka(be - c)}a+b=0$이고, 두 식을 빼면 $${expr([be + al - 2 * c, be * be - al * al], "a")}=0$이므로 $a=${a}$이고, $b=-${be * be}-${be - c}\\times ${paren(a)}=${b}$이다.`,
          ];
        } else {
          // 두 끝이 같은 쪽: 그쪽에서 x^2 + s a (x-c) + b 의 두 근이 al, be
          const s = c < al ? 1 : -1;
          a = -(al + be) * s;
          b = al * be + s * a * c;
          // 그 범위에서 x^2 + s·a(x-c) + b = x^2 + s·a·x + (b - s·a·c)
          const cc = Math.abs(c);
          const prodT2 = `b${s * -c > 0 ? "+" : "-"}${cc === 1 ? "" : cc}a`;
          mid = [
            `해의 두 끝이 모두 $${c}$보다 ${s > 0 ? "크므로" : "작으므로"} 해는 $x${s > 0 ? "\\ge " : "<"}${c}$인 범위에 있고, 그 범위에서 $|${lin}|=${s > 0 ? lin : `-(${lin})`}$이다. 그 범위에서 부등식은 $x^2${s > 0 ? "+" : "-"}a(${lin})+b<0$, 곧 $x^2${s > 0 ? "+" : "-"}ax+${prodT2.replace(/^b/, "(b")})<0$이고, 그 해가 $${al}<x<${be}$이므로 $${al}$, $${be}$는 이차방정식 $x^2${s > 0 ? "+" : "-"}a(${lin})+b=0$의 두 근이다.`,
            // 끝값이 0 이면 «-3+0» · «(-3)×0» 처럼 0 을 더하거나 곱한 식을 적지 않는다.
            `근과 계수의 관계에서 두 근의 합은 $${al * be === 0 ? "" : `${plusT(al, be)}=`}${al + be}=${s > 0 ? "-a" : "a"}$이므로 $a=${a}$이고, 두 근의 곱은 $${al * be === 0 ? "" : `${paren(al)}\\times ${paren(be)}=`}${al * be}=${prodT2}$이므로 $b=${b}$이다.`,
          ];
        }
        // 되짚음: 두 범위의 이차부등식
        const right = solveMonic(a, b - a * c, "<");
        const left = solveMonic(-a, b + a * c, "<");
        const R = join(
          meet(right.region, single("\\ge", c)),
          meet(left.region, single("<", c)),
        );
        need(
          regionT(R) === regionT([{ lo: end(al, false), hi: end(be, false) }]),
          "구한 계수로 푼 해가 주어진 해와 다릅니다.",
        );
        return {
          branch: straddle ? "두 끝이 c 의 양쪽" : "두 끝이 c 의 한쪽",
          slots: [cS, `${al}`, `${be}`],
          answer: `$${a + b}$`,
          steps: [
            ...mid,
            `되짚으면 $x\\ge ${c}$에서 부등식은 $${quad(a, b - a * c)}<0$이다. ${partT(right, single("\\ge", c), `$x\\ge ${c}$`)}`,
            `$x<${c}$에서 부등식은 $${quad(-a, b + a * c)}<0$이다. ${partT(left, single("<", c), `$x<${c}$`)} 두 범위를 합치면 $${al}<x<${be}$이므로 맞다.`,
            `따라서 $a+b=${plusT(a, b)}=${a + b}$이다.`,
          ],
        };
      },
      check([cS, alS, beS]) {
        const c = -Number(cS.replace("+", ""));
        const given = solve([`${alS}<x<${beS}`]);
        const [al, be] = [Number(alS), Number(beS)];
        // 두 끝이 양쪽인 경우와 같은 쪽인 경우의 계수를 모두 만들어 보고, 주어진 해를 내는 것만 남긴다.
        const cands: [number, number][] = [];
        if (al + be - 2 * c !== 0) {
          const a = (al * al - be * be) / (al + be - 2 * c);
          cands.push([a, -be * be - a * (be - c)]);
        }
        for (const s of [1, -1]) {
          const a = -(al + be) * s;
          cands.push([a, al * be + s * a * c]);
        }
        const fit = cands.filter(([a, b]) => {
          try {
            return (
              writeRegion(solve([`x^2+a|x-(${c})|+b<0`], { a, b })) ===
              writeRegion(given)
            );
          } catch {
            return false;
          }
        });
        const uniq = fit.filter(
          ([a, b], i) => fit.findIndex(([u, w]) => u === a && w === b) === i,
        );
        need(uniq.length === 1, "주어진 해를 내는 계수가 하나가 아닙니다.");
        const [a, b] = uniq[0];
        return res(n(a + b), [eq("a", n(a)), eq("b", n(b))]);
      },
    }),
    spec({
      key: "area-tolerance-sum",
      format: "단답형",
      // 절댓값을 띠로 바꾸는 한 걸음과 양수 조건 하나라 심화중에 견줄 만큼 무겁지 않다(2026-12-24 검토).
      difficulty: "심화하",
      title: "넓이의 차가 주어진 값 이하인 직사각형의 가로의 길이",
      ability: "problem_solving",
      plan: "넓이를 x 의 식으로 세우고, 넓이와 목표의 차가 e 이하라는 조건을 |넓이-S|≤e 로 나타낸다. 이것을 S-e≤넓이≤S+e 의 두 이차부등식으로 풀어 둘 다 만족시키는 범위를 구한 뒤, 변의 길이가 양수라는 조건으로 음수 쪽 범위를 버린다.",
      why: "차가 e 이하라는 말을 절댓값의 부등식으로 옮기는 판단과, 두 이차부등식의 공통부분 가운데 변의 길이가 양수인 쪽만 남기는 판단이 겹친다.",
      concepts: [3],
      pre: [ABS_FORM, QSOLVE, FACTOR],
      prompt: [
        `가로의 길이가 $x$ m이고 세로의 길이가 가로의 길이보다 $@$ m 긴 직사각형 모양의 꽃밭을 만들려고 한다. 꽃밭의 넓이와 $@$ m$^2$의 차가 $@$ m$^2$ 이하가 되도록 할 때, $x$의 최댓값과 최솟값의 합을 구하시오.`,
        `가로의 길이가 $x$ m이고 세로의 길이가 가로의 길이보다 $@$ m 짧은 직사각형 모양의 꽃밭을 만들려고 한다. 꽃밭의 넓이와 $@$ m$^2$의 차가 $@$ m$^2$ 이하가 되도록 할 때, $x$의 최댓값과 최솟값의 합을 구하시오.`,
      ],
      // 넓이의 띠 |x^2+kx-S|≤e 는 (u1+k/2):(u2+k/2) 의 비가 같으면 다른 문항의 |이차식|≤상수 와 같은 문제다.
      // 첫째 · 둘째 · 넷째가 그렇게 겹쳐(2026-12-24 검토) 수를 바꿨다. 넷째의 [-2, 5, 7] 은 비가 2:3 으로
      // abs-square-band-count 셋째(|x^2-26|<10)와 같아 다시 바꿨다.
      args: [
        [1, 3, 5],
        [3, 1, 4],
        [1, 3, 6],
        [-1, 3, 7],
        [-3, 6, 8],
      ] as [k: number, u1: number, u2: number][],
      make(k: number, u1: number, u2: number) {
        const T1 = u1 * (u1 + k);
        const T2 = u2 * (u2 + k);
        need(
          (T1 + T2) % 2 === 0 && u1 < u2,
          "넓이의 가운데 값이 정수가 아닙니다.",
        );
        const S = (T1 + T2) / 2;
        const e = (T2 - T1) / 2;
        const long = k > 0;
        const kk = Math.abs(k);
        const area = `x(x${long ? "+" : "-"}${kk})`;
        const aE = expr([1, k, 0]);
        // x^2+kx-T = (x-u)(x+u+k)
        const [v1, v2] = [-u1 - k, -u2 - k];
        const lowR = monic(v1, u1, "\\ge");
        const upR = monic(v2, u2, "\\le");
        const band = meet(lowR, upR);
        const posLen = long ? 0 : kk;
        const R = meet(band, single(">", posLen));
        need(
          regionT(R) === regionT([{ lo: end(u1, true), hi: end(u2, true) }]),
          "범위가 맞지 않습니다.",
        );
        return {
          branch: long ? "세로가 더 김" : "세로가 더 짧음",
          form: long ? 0 : 1,
          slots: [`${kk}`, `${S}`, `${e}`],
          answer: `$${u1 + u2}$`,
          steps: [
            `세로의 길이는 $(x${long ? "+" : "-"}${kk})$ m이고 두 변의 길이가 양수이므로 $x>${posLen}$이다. 넓이는 $${area}=${aE}$이다.`,
            `넓이와 $${S}$의 차가 $${e}$ 이하이므로 $|${aE}-${S}|\\le ${e}$, 곧 $${S - e}\\le ${aE}\\le ${S + e}$이다.`,
            `$${aE}\\ge ${T1}$에서 $${factor(v1, u1)}\\ge 0$이므로 ${regionT(lowR)}이다.`,
            `$${aE}\\le ${T2}$에서 $${factor(v2, u2)}\\le 0$이므로 ${regionT(upR)}이다.`,
            `두 부등식을 둘 다 만족시키는 범위는 ${regionT(band)}이고, $x>${posLen}$이므로 ${regionT(R)}이다.`,
            `따라서 $x$의 최댓값은 $${u2}$, 최솟값은 $${u1}$이고 그 합은 $${u2}+${u1}=${u1 + u2}$이다.`,
          ],
        };
      },
      check([kS, S, e], form) {
        const k = Number(kS) * (form === 0 ? 1 : -1);
        const R = solve([
          `|x^2+(${k})x-${S}|\\le ${e}`,
          `x>${form === 0 ? 0 : -k}`,
        ]);
        need(
          R.length === 1 && !!R[0].lo && !!R[0].hi,
          "범위가 한 토막이 아닙니다.",
        );
        return res(plus(R[0].lo!.v, R[0].hi!.v), endsOf(R));
      },
    }),
    spec({
      key: "abs-ge-linear-reason",
      format: "서술형",
      difficulty: "심화중",
      title: "이차식의 절댓값이 일차식 이상인 부등식",
      ability: "reasoning",
      plan: "|f(x)|≥g(x) 는 g(x) 의 부호와 상관없이 f(x)≥g(x) 또는 f(x)≤-g(x) 와 같음을 밝힌다. 두 이차부등식을 각각 풀고 두 해를 합친다.",
      why: "g(x)<0 인 범위에서도 같은 바꿈이 성립함을 따지는 판단과, 두 이차부등식의 해를 «또는»으로 합치는 판단이 겹친다.",
      concepts: [3],
      pre: [ABS_MEAN, ABS_FORM, FACTOR],
      prompt: `부등식 $${T_OUTER}$의 해를 구하고, 그 과정을 서술하시오.`,
      // 첫째(|x^2-4|≥3x)는 abs-quad-vs-linear-reason 의 |x^2-4|<3x 와 같은 식이라(2026-12-24 검토) 수를 바꿨다.
      args: [
        [[-1, 5], [-3, 1], "\\ge"],
        [[-2, 5], [-3, 0], "\\ge"],
        [[-2, 4], [-2, 2], ">"],
        [[-3, 1], [-1, 3], "\\ge"],
        [[-3, 4], [-5, 2], ">"],
      ] as [a: [number, number], b: [number, number], rel: Rel][],
      make([a1, a2]: [number, number], [b1, b2]: [number, number], rel: Rel) {
        const [sa, pa, sb, pb] = [a1 + a2, a1 * a2, b1 + b2, b1 * b2];
        const [p, k] = [-(sa + sb) / 2, (sa - sb) / 2];
        const [q, r] = [(pa + pb) / 2, (pb - pa) / 2];
        need(
          [p, k, q, r].every(Number.isInteger) && k !== 0,
          "계수가 정수가 아닙니다.",
        );
        const f = quad(p, q);
        const g = expr([k, r]);
        const x0 = F(-r, k);
        const x0T = regionT(single("<", x0)).replace(/^\$x<|\$$/g, "");
        const neg = single(k > 0 ? "<" : ">", x0);
        const lo = turn(rel);
        const A = monic(a1, a2, rel);
        const B = monic(b1, b2, lo);
        const R = join(A, B);
        const answer = regionT(R);
        const fm = quad(-sa, pa);
        const fp = quad(-sb, pb);
        // -(g) 를 풀어 쓴 글(«-(-2x)» 가 아니라 «2x»)
        const ng = expr([-k, -r]);
        // g≥0 인 범위: 기울기가 양수이면 x0 이상, 음수이면 x0 이하
        const gPosT = `$x$가 $${x0T}$ ${k > 0 ? "이상" : "이하"}인 범위`;
        // 긴 설명은 풀이에만 한 번 적고, 채점 줄에는 그 기준의 결론만 둔다(별책 한 쪽).
        const steps: (string | Marked)[] = [
          `$${g}\\ge 0$이면 절댓값의 뜻에 따라 $|${f}|${rs(rel)}${g}$는 $${f}${rs(rel)}${g}$ 또는 $${f}${rs(lo)}${ng}$와 같다. $${g}<0$이면 $|${f}|\\ge 0>${g}$이므로 주어진 부등식은 늘 성립하고, $${f}${rs(rel)}${g}$가 아닐 때에도 $${f}${rs(toggle(lo))}${g}<0<${ng}$이므로 $${f}${rs(lo)}${ng}$가 되어 두 식 가운데 하나는 늘 성립한다.`,
          [
            // 만점 글은 별책에 세 번 찍힌다 — 까닭은 앞 풀이 줄에 두고 여기에는 결론만 둔다.
            // «양쪽»이 무엇인지 적는다 — 두 부등식이 모두 성립한다고 읽힌다(2026-12-24 재검토). 주어는 앞의 «주어진 부등식»이
            // 잇는다 — 다시 적으면 별책 한 쪽(228.7mm)을 넘는다.
            `${regionT(neg)}에서는 주어진 부등식도, 두 식 가운데 하나도 늘 성립하므로 모든 실수 $x$에서 $${f}${rs(rel)}${g}$ 또는 $${f}${rs(lo)}${ng}$와 같다.`,
            `두 식으로 바꾸었으나 $${g}<0$인 범위에서도 그렇게 바꿀 수 있는 까닭을 밝히지 못했다.`,
            `$${f}$의 부호로 나누거나 $y=|${f}|$와 $y=${g}$의 그래프로 풀어도 된다. 양변을 제곱하면 $${g}<0$인 범위를 따로 밝혀야 이 기준의 점수를 준다.`,
            `$${g}\\ge 0$이어야 한다고 보아 ${gPosT}에서만 풀었다.`,
          ],
          [
            `$${f}${rs(rel)}${g}$에서 $${fm}${rs(rel)}0$, 곧 $${factor(a1, a2)}${rs(rel)}0$이므로 ${regionT(A)}이다.`,
            `$${fm}${rs(rel)}0$은 세웠으나 그 해를 바르게 구하지 못했다.`,
            `$${f}\\ge 0$인 범위로 나누어 풀면 $${fm}${rs(rel)}0$의 해를, 제곱하거나 그래프로 풀면 $${fm}=0$의 두 근 $${a1}$, $${a2}$를 구하면 된다.`,
            `$${factor(a1, a2)}${rs(rel)}0$의 해를 두 근 사이로 보아 ${regionT(monic(a1, a2, turn(rel)))}로 썼다.`,
          ],
          [
            `$${f}${rs(lo)}${ng}$에서 $${fp}${rs(lo)}0$, 곧 $${factor(b1, b2)}${rs(lo)}0$이므로 ${regionT(B)}이다.`,
            `$${fp}${rs(lo)}0$은 세웠으나 그 해를 바르게 구하지 못했다.`,
            `$${f}<0$인 범위로 나누어 풀면 $${fp}${rs(lo)}0$의 해를, 제곱하거나 그래프로 풀면 $${fp}=0$의 두 근 $${b1}$, $${b2}$를 구하면 된다.`,
            `$${f}${rs(lo)}${ng}$를 $${f}${rs(lo)}${g}$로 써서 $${fm}${rs(lo)}0$을 풀었다.`,
          ],
          [
            `두 해를 합치면 ${answer}이다.`,
            `두 부등식의 해는 구했으나 합친 범위를 바르게 쓰지 못했다.`,
            `범위로 나누어 풀거나 제곱하거나 그래프로 푼 경우에는 그 범위들을 합쳐 ${answer}을 얻으면 된다.`,
            meet(A, B).length
              ? `두 해를 «또는»으로 합치지 않고 공통부분 ${regionT(meet(A, B))}만 답으로 썼다.`
              : `두 해를 «또는»으로 합치지 않고 공통부분만 남겨 해가 없다고 썼다.`,
          ],
          `따라서 구하는 범위는 ${answer}이다.`,
        ];
        return {
          branch: `${k > 0 ? "일차식의 기울기가 양수" : "일차식의 기울기가 음수"}, ${strict(rel) ? "등호 없음" : "등호 있음"}`,
          slots: holes(T_OUTER, `|${f}|${rs(rel)}${g}`),
          answer,
          steps,
        };
      },
      check(s) {
        const t = fillT(T_OUTER, s);
        const R = solve([t]);
        const rel = relOfText(t);
        const [L, Rt] = t.split(REL);
        const f = E(L.replace(/\|/g, ""));
        const g = E(Rt);
        const x0 = realRoots(g);
        need(x0.length === 1, "우변이 일차식이 아닙니다.");
        need(above(rel), "부등호가 «크다» 쪽이 아닙니다.");
        return res(
          writeRegion(R),
          x0,
          realRoots(minus(f, g)),
          realRoots(plus(f, g)),
          endsOf(R),
        );
      },
    }),
    spec({
      key: "gauss-length-letter-reason",
      format: "서술형",
      difficulty: "심화중",
      title:
        "한 근이 상수 a 인 [x]의 이차부등식에서 해의 길이로 정하는 a 의 범위",
      ability: "reasoning",
      plan: "[x]=t 로 놓으면 해의 길이는 부등식을 만족시키는 정수 t 의 개수이다. a 가 p 보다 클 때와 작을 때로 나누어 정수 t 가 어디부터 어디까지인지 정하고, 그 개수가 주어진 길이가 되도록 a 의 범위를 구해 두 경우를 합친다.",
      why: "해의 길이를 정수 [x] 의 개수로 바꾸는 판단과, a 와 p 의 크기로 나눈 두 경우마다 끝의 정수에서 등호를 따지는 판단이 겹친다.",
      concepts: [6, 4],
      pre: [QSOLVE, FACTOR],
      prompt: `실수 $x$에 대하여 $[x]$는 $x$보다 크지 않은 최대의 정수이다. 부등식 $([x]@)([x]-a)@0$의 해가 $\\alpha\\le x<\\beta$이고 $\\beta-\\alpha=@$일 때, 상수 $a$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
      args: [
        [2, "\\le", 3],
        [-1, "<", 2],
        [3, "<", 4],
        [-2, "\\le", 4],
        [1, "<", 3],
      ] as [p: number, rel: Rel, L: number][],
      make(p: number, rel: Rel, L: number) {
        need(L >= 2 && p !== 0, "길이가 2 보다 작습니다.");
        const lt = strict(rel);
        const pS = p > 0 ? `-${p}` : `+${-p}`;
        const tl = lt ? "<" : "\\le ";
        // a>p: ≤ 이면 p..⌊a⌋ → p+L-1 ≤ a < p+L,  < 이면 p+1..⌈a⌉-1 → p+L < a ≤ p+L+1
        // a<p: ≤ 이면 ⌈a⌉..p → p-L < a ≤ p-L+1,  < 이면 ⌊a⌋+1..p-1 → p-L-1 ≤ a < p-L
        const upR: Region = lt
          ? [{ lo: end(p + L, false), hi: end(p + L + 1, true) }]
          : [{ lo: end(p + L - 1, true), hi: end(p + L, false) }];
        const dnR: Region = lt
          ? [{ lo: end(p - L - 1, true), hi: end(p - L, false) }]
          : [{ lo: end(p - L, false), hi: end(p - L + 1, true) }];
        const R = join(dnR, upR);
        const answer = regionT(R, "a");
        const [upTop, dnBot] = lt ? [p + L, p - L] : [p + L - 1, p - L + 1];
        const steps: (string | Marked)[] = [
          [
            `$[x]=t$로 놓으면 $t$는 정수이고 부등식은 $(t${pS})(t-a)${rs(rel)}0$이다. 부등식을 만족시키는 정수 $t$가 이어진 정수 $m$부터 $M$까지이면 해는 $m\\le x<M+1$이므로, $\\beta-\\alpha$는 그런 정수 $t$의 개수이다. 따라서 부등식을 만족시키는 정수 $t$는 $${L}$개이다.`,
            `$[x]=t$로 놓았으나 $\\beta-\\alpha$가 부등식을 만족시키는 정수 $t$의 개수임을 밝히지 못했다.`,
            `정수 $t$마다 $t\\le x<t+1$인 $x$를 모아 해의 길이를 세어도 된다.`,
            `$\\beta-\\alpha$를 정수 $t$의 개수보다 $1$ 작은 수로 보았다.`,
          ],
          [
            `$a>${p}$이면 부등식을 만족시키는 정수 $t$는 $${p}${tl}t${tl}a$인 정수이다. ${lt ? `$${p + 1}$부터 $${upTop}$까지 $${L}$개이려면 $t=${upTop}$은 $t<a$를 만족시키고 $t=${upTop + 1}$은 만족시키지 않아야 하므로 $${upTop}<a\\le ${upTop + 1}$이다.` : `$${p}$부터 $${upTop}$까지 $${L}$개이려면 $t=${upTop}$은 $t\\le a$를 만족시키고 $t=${upTop + 1}$은 만족시키지 않아야 하므로 $${upTop}\\le a<${upTop + 1}$이다.`} ${lt ? `또 $a=${p}$이면 $(t${pS})^2<0$을 만족시키는 정수가 없다.` : `또 $a=${p}$이면 정수는 $t=${p}$ 하나뿐이다.`}`,
            `$a>${p}$일 때 정수 $t$의 범위는 구했으나 $a$의 범위를 바르게 정하지 못했다.`,
            `$a$에 값을 넣어 보며 정수 $t$가 $${L}$개가 되는 $a$의 범위를 찾아 ${regionT(upR, "a")}을 얻어도 된다.`,
            `정수 $t$의 가장 큰 값이 $${upTop}$이므로 $a=${upTop}$으로만 보았다.`,
          ],
          [
            `$a<${p}$이면 부등식을 만족시키는 정수 $t$는 $a${tl}t${tl}${p}$인 정수이다. ${lt ? `$${dnBot}$부터 $${p - 1}$까지 $${L}$개이려면 $t=${dnBot}$은 $a<t$를 만족시키고 $t=${dnBot - 1}$은 만족시키지 않아야 하므로 $${dnBot - 1}\\le a<${dnBot}$이다.` : `$${dnBot}$부터 $${p}$까지 $${L}$개이려면 $t=${dnBot}$은 $a\\le t$를 만족시키고 $t=${dnBot - 1}$은 만족시키지 않아야 하므로 $${dnBot - 1}<a\\le ${dnBot}$이다.`}`,
            `$a<${p}$일 때 정수 $t$의 범위는 구했으나 $a$의 범위를 바르게 정하지 못했다.`,
            `$a$에 값을 넣어 보며 정수 $t$가 $${L}$개가 되는 $a$의 범위를 찾아 ${regionT(dnR, "a")}을 얻어도 된다.`,
            `정수 $t$의 가장 작은 값이 $${dnBot}$이므로 $a=${dnBot}$으로만 보았다.`,
          ],
          [
            `두 경우를 합치면 ${answer}이다.`,
            `두 경우의 범위는 구했으나 합친 범위를 바르게 쓰지 못했다.`,
            `수직선 위에 두 범위를 함께 나타내어 읽어도 된다.`,
            `$a<${p}$인 경우를 빠뜨리고 ${regionT(upR, "a")}만 답으로 썼다.`,
          ],
          `따라서 구하는 범위는 ${answer}이다.`,
        ];
        return {
          branch: `${lt ? "등호 없음" : "등호 있음"}, ${p > 0 ? "p 가 양수" : "p 가 음수"}`,
          slots: [pS, rs(rel), `${L}`],
          answer,
          steps,
        };
      },
      check([pS, relS, LS]) {
        const p = -Number(pS.replace("+", ""));
        const lt = relS.trim() === "<";
        const L = Number(LS);
        const good: number[] = [];
        for (let i = -160; i <= 160; i++) {
          const a = i / 4;
          const got: number[] = [];
          for (let t = -60; t <= 60; t++) {
            const v = (t - p) * (t - a);
            if (lt ? v < 0 : v <= 0) got.push(t);
          }
          if (got.length === L && got.at(-1)! - got[0] === L - 1) good.push(i);
        }
        const mod = (i: number) => ((i % 4) + 4) % 4;
        const parts: number[][] = [];
        for (const i of good)
          if (parts.length && parts.at(-1)!.at(-1)! + 1 === i)
            parts.at(-1)!.push(i);
          else parts.push([i]);
        need(parts.length === 2, "a 의 범위가 두 토막이 아닙니다.");
        const R = parts.map((g) => {
          const [g0, g1] = [g[0], g.at(-1)!];
          return {
            lo:
              mod(g0) === 0
                ? { v: n(g0 / 4), in: true }
                : { v: n((g0 - 1) / 4), in: false },
            hi:
              mod(g1) === 0
                ? { v: n(g1 / 4), in: true }
                : { v: n((g1 + 1) / 4), in: false },
          };
        });
        return res(
          writeRegion(R, "a"),
          [n(L)],
          [R[1].lo.v, R[1].hi.v],
          [R[0].lo.v, R[0].hi.v],
          R.flatMap((iv) => [iv.lo.v, iv.hi.v]),
        );
      },
    }),

    /* ── 심화상 ── */
    spec({
      key: "nested-abs-band",
      format: "객관식",
      // 두 부등식으로 바꾸어 정수를 세는 한 줄기라 심화상에는 못 미친다(2026-12-24 검토).
      difficulty: "심화중",
      title: "|x^2-a|x||와 상수의 부등식을 만족시키는 정수의 개수",
      ability: "reasoning",
      plan: "|x|=t 로 놓으면 t≥0 이고 부등식은 |t^2-at| (rel) b 이다. 이것을 t^2-at-b (rel) 0 과 t^2-at+b (반대 방향) 0 으로 바꾸어 둘 다 만족시키는 t 의 범위를 구하고, t≥0 인 부분의 정수 t 마다 x=±t 로 되돌려 센다(t=0 이면 x=0 하나).",
      why: "|x|를 한 문자로 보고 절댓값을 두 이차부등식으로 바꾸어 둘 다 만족시키는 범위를 잡는 판단과, 음수인 t 를 버린 뒤 t 하나에 x 가 둘(t=0 이면 하나)씩 대응함을 따져 세는 판단이 겹친다.",
      concepts: [1, 3],
      pre: [ABS_MEAN, ABS_FORM, QSOLVE, QDISC],
      prompt: `부등식 $\\left|x^2-@|x|\\right|@$를 만족시키는 정수 $x$의 개수는?`,
      // 아래 끝(t^2-at+b (반대) 0)이 범위를 자르지 않으면 바깥 절댓값을 그냥 벗겨도 개수가 같다(2026-12-24 검토).
      // 그래서 다섯 모두 a^2>4b 이다. 둘 다 정수근인 수는 (5,6) · (13,30) 무리와 큰 수뿐이라, 첫째 · 셋째 · 다섯째는
      // 위 끝이 a/2+√(a^2/4+b) 인 수로 했다(a 는 짝수).
      args: [
        [5, 6, "<", 2],
        [6, 8, "<", 3],
        [4, 3, "<", 1],
        [13, 30, "<", 0],
        [8, 15, "\\le", 4],
      ] as [a: number, b: number, rel: Rel, under: number][],
      make(a: number, b: number, rel: Rel, under: number) {
        need(!above(rel), "t 의 범위가 끝없이 넓습니다.");
        const D1 = a * a + 4 * b;
        const s1 = Math.round(Math.sqrt(D1));
        // 위 끝: 정수이거나 a/2+√w (a 는 짝수)
        const exact = s1 * s1 === D1 && (a + s1) % 2 === 0;
        need(exact || a % 2 === 0, "근이 정수도 a/2+√w 꼴도 아닙니다.");
        const [h, w] = [a / 2, (a * a) / 4 + b];
        const sw = Math.floor(Math.sqrt(w));
        const eIn = !strict(rel);
        const nE: End = exact
          ? end((a - s1) / 2, eIn)
          : { v: h - Math.sqrt(w), t: `${h}-\\sqrt{${w}}`, in: eIn };
        const mE: End = exact
          ? end((a + s1) / 2, eIn)
          : { v: h + Math.sqrt(w), t: `${h}+\\sqrt{${w}}`, in: eIn };
        const band = (lo: End, hi: End, rr: Rel): Region => [
          { lo: { ...lo, in: !strict(rr) }, hi: { ...hi, in: !strict(rr) } },
        ];
        const up2 = turn(rel);
        const D2 = a * a - 4 * b;
        const r2 = Math.round(Math.sqrt(Math.max(D2, 0)));
        need(
          D2 > 0 && r2 * r2 === D2 && (a + r2) % 2 === 0,
          "아래 끝이 범위를 자르지 않거나 근이 정수가 아닙니다.",
        );
        const s2: [number, number] = [(a - r2) / 2, (a + r2) / 2];
        const upOf = (rr: Rel): Region => monic(s2[0], s2[1], rr);
        const lowR = band(nE, mE, rel);
        const upR = upOf(up2);
        const tZ = (R1: Region, R2: Region) =>
          ints(meet(meet(R1, R2), single("\\ge", 0)));
        const cnt = (z: readonly number[]) =>
          z.length === 0 ? 0 : z[0] === 0 ? 2 * z.length - 1 : 2 * z.length;
        const say = (z: readonly number[]) =>
          z.length === 0
            ? "$0$"
            : z[0] === 0
              ? `$1+2\\times ${z.length - 1}=${cnt(z)}$`
              : `$2\\times ${z.length}=${cnt(z)}$`;
        const tR = meet(lowR, upR);
        const pos = meet(tR, single("\\ge", 0));
        const z = ints(pos);
        need(z[0] === 0, "t=0 이 해에 들지 않습니다.");
        const count = cnt(z);
        const q1 = quad(-a, -b, "t");
        const q2 = quad(-a, b, "t");
        const e = inT(rel);
        const zT = (zs: readonly number[]) =>
          zs.length
            ? `정수 $t$를 ${spanT(zs)}로 보아`
            : "정수 $t$가 없다고 보아";
        const lens = runs(z).map((g) => g.length);
        const raw: [number, string][] = [
          [
            z.length,
            `정수 $t$의 개수를 그대로 정수 $x$의 개수로 보아 $${lens.length > 1 ? lens.join("+") : `${z.at(-1)}+1`}=${z.length}$개로 셌다.`,
          ],
          [
            2 * z.length,
            `$t=0$일 때에도 $x$가 두 개라고 보아 $2\\times ${z.length}=${2 * z.length}$개로 셌다.`,
          ],
          [
            2 * (z.length - 1),
            `$t=0$일 때의 $x=0$을 빠뜨려 $2\\times ${z.length - 1}=${2 * (z.length - 1)}$개로 셌다.`,
          ],
        ];
        // 정수 t 가 없게 되는 오답은 셈이 없어 보기에 두지 않는다.
        const add = (v: readonly number[], why: string) => {
          if (v.length)
            raw.push([cnt(v), `${why} ${zT(v)} ${say(v)}개로 셌다.`]);
        };
        add(
          tZ(band(nE, mE, toggle(rel)), upR),
          `첫째 부등식 $${q1}${rs(rel)}0$의 등호를 거꾸로 따져`,
        );
        add(
          tZ(lowR, upOf(toggle(up2))),
          `둘째 부등식 $${q2}${rs(up2)}0$의 등호를 거꾸로 따져`,
        );
        if (exact)
          add(
            tZ(band(negE(mE), negE(nE), rel), upR),
            `첫째 부등식의 좌변을 $${factor(-mE.v, -nE.v, "t")}$로 잘못 인수분해하여`,
          );
        add(
          tZ(lowR, [{}]),
          `둘째 부등식 $${q2}${rs(up2)}0$을 빠뜨리고 첫째 부등식만 풀어`,
        );
        add(
          tZ(lowR, upOf(rel)),
          `둘째 부등식의 부등호의 방향을 반대로 하여 $${q2}${rs(rel)}0$을 풀어`,
        );
        add(
          tZ(band(nE, mE, toggle(rel)), upOf(toggle(up2))),
          "두 부등식의 등호를 모두 거꾸로 따져",
        );
        return {
          branch: `${exact ? "위 끝이 정수" : "위 끝이 무리수"}, ${strict(rel) ? "등호 없음" : "등호 있음"}`,
          slots: [`${a}`, `${rs(rel)}${b}`],
          answer: `$${count}$`,
          steps: [
            `$|x|=t$로 놓으면 $t\\ge 0$이고 $x^2=t^2$이므로 주어진 부등식은 $|t^2-${a}t|${rs(rel)}${b}$, 곧 $-${b}${e}t^2-${a}t${e}${b}$이다. 따라서 $${q1}${rs(rel)}0$과 $${q2}${rs(up2)}0$을 둘 다 만족시키는 $t$의 범위를 구한다.`,
            exact
              ? `$${q1}${rs(rel)}0$에서 $${factor(nE.v, mE.v, "t")}${rs(rel)}0$이므로 ${regionT(lowR, "t")}이다.`
              : `이차방정식 $${q1}=0$의 두 근은 $t=${h}\\pm\\sqrt{${w}}$이므로 $${q1}${rs(rel)}0$에서 ${regionT(lowR, "t")}이다.`,
            `$${q2}${rs(up2)}0$에서 $${factor(s2[0], s2[1], "t")}${rs(up2)}0$이므로 ${regionT(upR, "t")}이다.`,
            `두 부등식을 둘 다 만족시키는 범위는 ${regionT(tR, "t")}이고, $t\\ge 0$이므로 ${regionT(pos, "t")}이다.${exact ? "" : ` $${sw}<\\sqrt{${w}}<${sw + 1}$이므로 $${h + sw}<${h}+\\sqrt{${w}}<${h + sw + 1}$이다.`} $x$가 정수이면 $t=|x|$도 정수이므로 $t$는 ${runs(z).some((g) => g.length > 2) ? `${spanT(z)}의 정수` : listT(z)}이다.`,
            `$t=0$이면 $x=0$ 하나이고, $t$가 양의 정수이면 $x=t$, $x=-t$ 두 개이다. 따라서 정수 $x$의 개수는 $1+2\\times ${z.length - 1}=${count}$이다.`,
          ],
          wrong: ordered(count, raw, under),
        };
      },
      check([aS, side]) {
        const rel = relOfText(side);
        const bS = side.replace(REL, "");
        need(rel === "<" || rel === "\\le", "부등호가 «작다» 쪽이 아닙니다.");
        const g = E(`x^2-${aS}x`);
        const b = n(Number(bS));
        let c = 0;
        for (let v = -80; v <= 80; v++) {
          const y = put(g, "x", n(Math.abs(v)));
          const [lo, hi] = [sign(minus(y, b)), sign(plus(y, b))];
          if (rel === "<" ? lo < 0 && hi > 0 : lo <= 0 && hi >= 0) {
            need(Math.abs(v) < 80, "정수가 끝없이 많습니다.");
            c++;
          }
        }
        return res(n(c), realRoots(minus(g, b)));
      },
    }),
    spec({
      key: "abs-sum-equality",
      format: "객관식",
      difficulty: "심화상",
      title:
        "두 이차식의 절댓값의 합과 두 식에 부호를 붙여 더한 식을 견주는 부등식",
      ability: "reasoning",
      plan: "우변이 두 절댓값 안의 식에 부호를 붙여 더한 것임을 알아본다. |A|≥A, |A|≥-A 이므로 좌변은 늘 우변 이상이고, 같아지는 것은 부호를 붙인 두 식이 모두 0 이상일 때뿐이다. 부등호가 ≤ 이면 두 조건을 둘 다 만족시키는 범위를, > 이면 두 조건 가운데 적어도 하나가 깨지는 범위를 구한다. 해가 끝이 있는 범위이면 그 안의 정수를, 끝없이 넓으면 해가 아닌 범위의 정수를 센다.",
      why: "우변을 두 절댓값 안의 식으로 나타내어 좌변이 늘 우변 이상임을 알아보는 판단과, 등호가 성립할 조건을 두 식의 부호로 바꾸어 «둘 다»와 «적어도 하나»를 가르는 판단이 겹친다.",
      concepts: [3, 2],
      pre: [ABS_MEAN, QSOLVE, FACTOR],
      // 해를 보기로 두면 보기의 수를 넣어 보아 지울 수 있다(2026-12-24 검토). 정수인 해의 개수나 해가 아닌 정수의
      // 개수를 묻는다. 보기마다 셈이 다르게 나오도록 다섯 문항의 수를 새로 골랐다.
      prompt: [
        `부등식 $${T_SUM_ABS}$를 만족시키는 정수 $x$의 개수는?`,
        `부등식 $${T_SUM_ABS}$를 만족시키지 않는 정수 $x$의 개수는?`,
      ],
      args: [
        [[-4, 4], [-2, 0], -1, 1, "\\le", 4],
        [[-2, 0], [-1, 4], 1, -1, ">", 3],
        // 옛 [[-3, 0], [-1, 3]] 은 우변이 0 이상인 정수가 셋뿐이라 넣어 보면 끝났다 — 이제 -3 ~ 3 의 일곱(2026-12-24 재검토).
        [[-2, 9], [-7, 0], -1, -1, "\\le", 0],
        [[-4, 0], [-3, 3], -1, -1, ">", 1],
        [[-2, 2], [0, 5], 1, 1, "\\le", 2],
      ] as [
        f: [number, number],
        g: [number, number],
        sf: number,
        sg: number,
        rel: Rel,
        under: number,
      ][],
      make(
        [p1, p2]: [number, number],
        [q1, q2]: [number, number],
        sf: number,
        sg: number,
        rel: Rel,
        under: number,
      ) {
        need(rel === "\\le" || rel === ">", "부등호는 ≤ 나 > 이다.");
        const fT = quad(-(p1 + p2), p1 * p2);
        const gT = quad(-(q1 + q2), q1 * q2);
        const c = [
          sf + sg,
          -sf * (p1 + p2) - sg * (q1 + q2),
          sf * p1 * p2 + sg * q1 * q2,
        ];
        const rhs = c[0] === 0 ? expr([c[1], c[2]]) : expr(c);
        const hold = rel === "\\le";
        // 등호가 성립하는 조건: sf·f ≥ 0, sg·g ≥ 0. > 이면 그 부정.
        const relOf = (s: number, h: boolean): Rel =>
          h ? (s > 0 ? "\\ge" : "\\le") : s > 0 ? "<" : ">";
        const [rf, rg] = [relOf(sf, hold), relOf(sg, hold)];
        const Af = monic(p1, p2, rf);
        const Bg = monic(q1, q2, rg);
        const R = hold ? meet(Af, Bg) : join(Af, Bg);
        const answer = regionT(R);
        need(
          answer !== regionT(Af) && answer !== regionT(Bg),
          "한 조건만으로 답이 정해집니다.",
        );
        const term = (s: number, t: string) => (s > 0 ? `(${t})` : `-(${t})`);
        const splitT = `${term(sf, fT)}${sg > 0 ? "+" : ""}${term(sg, gT)}`;
        const lowT = (s: number, t: string) => (s > 0 ? t : `-(${t})`);
        const condT = (s: number, t: string) =>
          `${t}${s > 0 ? "\\ge " : "\\le "}0`;
        const cF = `${fT}${rs(rf)}0`;
        const cG = `${gT}${rs(rg)}0`;
        const both = (r1: Rel, r2: Rel, h: boolean) =>
          h
            ? meet(monic(p1, p2, r1), monic(q1, q2, r2))
            : join(monic(p1, p2, r1), monic(q1, q2, r2));
        // 해가 끝없이 넓으면 해가 아닌 정수를 센다.
        const bounded = (X: Region) =>
          X.length > 0 && X.every((iv) => iv.lo && iv.hi);
        const form = bounded(R) ? 0 : 1;
        const aim = (X: Region) => (form ? comp(X) : X);
        need(bounded(aim(R)), "셀 범위가 끝없이 넓습니다.");
        const zR = ints(aim(R));
        need(zR.length > 0, "셀 정수가 없습니다.");
        const raw: [number, string][] = [];
        const add = (X: Region, why: string) => {
          const T = aim(X);
          if (!bounded(T)) return;
          const z = ints(T);
          if (!z.length) return;
          raw.push([
            z.length,
            `${why} ${form ? `해가 아닌 범위를 ${regionT(T)}로 잡아` : `해를 ${regionT(X)}로 잡아`} 정수를 $${howMany(z)}$개로 셌다.`,
          ]);
        };
        add(
          hold ? join(Af, Bg) : meet(Af, Bg),
          hold
            ? `두 조건 가운데 하나만 만족시켜도 등호가 성립한다고 보아`
            : `두 조건이 모두 깨져야 한다고 보아`,
        );
        add(Af, `$${cG}$인 조건을 빠뜨리고`);
        add(Bg, `$${cF}$인 조건을 빠뜨리고`);
        add(
          both(toggle(rf), toggle(rg), hold),
          `두 조건의 등호를 거꾸로 따져 $${fT}${rs(toggle(rf))}0$, $${gT}${rs(toggle(rg))}0$으로 풀고,`,
        );
        add(
          both(turn(rf), turn(rg), hold),
          `등호가 성립할 조건의 부등호의 방향을 반대로 보아 $${fT}${rs(turn(rf))}0$, $${gT}${rs(turn(rg))}0$으로 풀고,`,
        );
        // 두 절댓값을 그냥 벗긴 경우: (1-sf)f+(1-sg)g (rel) 0
        {
          const dc = [
            2 - sf - sg,
            -(1 - sf) * (p1 + p2) - (1 - sg) * (q1 + q2),
            (1 - sf) * p1 * p2 + (1 - sg) * q1 * q2,
          ];
          const D = dc[1] * dc[1] - 4 * dc[0] * dc[2];
          const sD = Math.round(Math.sqrt(Math.max(D, 0)));
          if (dc[0] !== 0 && D > 0 && sD * sD === D)
            add(
              signed(
                dc[0],
                F(-dc[1] - sD, 2 * dc[0]),
                F(-dc[1] + sD, 2 * dc[0]),
                rel,
              ),
              `두 절댓값을 그냥 벗겨 $${expr(dc)}${rs(rel)}0$을 풀고,`,
            );
        }
        // 부호를 붙이지 않고 «절댓값 안의 두 식이 모두 0 이상»을 등호의 조건으로 본 경우
        if (sf < 0 || sg < 0) {
          const u = relOf(1, hold);
          add(
            both(u, u, hold),
            `등호의 조건을 부호를 붙이지 않고 $${fT}\\ge 0$, $${gT}\\ge 0$으로 보아`,
          );
        }
        // 토막마다 끝값의 차를 그대로 정수의 개수로 본 경우
        {
          const ivs = aim(R);
          const total = ivs.reduce((s, iv) => s + iv.hi!.v - iv.lo!.v, 0);
          raw.push([
            total,
            spanWrong(ivs, total, form ? "해가 아닌 범위" : "해"),
          ]);
          if (ivs.length > 1)
            for (const iv of ivs) {
              const z = ints([iv]);
              if (z.length)
                raw.push([
                  z.length,
                  `${form ? "해가 아닌 범위" : "해"} ${regionT(ivs)} 가운데 ${regionT([iv])}의 정수만 $${howMany(z)}$개로 셌다.`,
                ]);
            }
        }
        return {
          branch: `${hold ? "등호가 성립하는 범위" : "등호가 성립하지 않는 범위"}, ${sf === sg ? "우변이 이차식" : "우변이 일차식"}`,
          form,
          slots: holes(T_SUM_ABS, `|${fT}|+|${gT}|${rs(rel)}${rhs}`),
          answer: `$${zR.length}$`,
          steps: [
            `우변은 $${rhs}=${splitT}$이다.`,
            `모든 실수 $x$에서 $|${fT}|\\ge ${lowT(sf, fT)}$, $|${gT}|\\ge ${lowT(sg, gT)}$이므로 두 식을 변끼리 더하면 좌변은 늘 우변 이상이다. 등호는 $${condT(sf, fT)}$이고 $${condT(sg, gT)}$일 때만 성립한다.`,
            hold
              ? `따라서 주어진 부등식은 좌변과 우변이 같을 때만 성립하므로, $${cF}$이고 $${cG}$인 범위를 구한다.`
              : `따라서 주어진 부등식은 좌변과 우변이 같지 않을 때 성립하므로, $${cF}$ 또는 $${cG}$인 범위를 구한다.`,
            `$${cF}$에서 $${factor(p1, p2)}${rs(rf)}0$이므로 ${regionT(Af)}이고, $${cG}$에서 $${factor(q1, q2)}${rs(rg)}0$이므로 ${regionT(Bg)}이다.`,
            hold
              ? `두 범위를 둘 다 만족시키는 범위 ${answer}가 부등식의 해이다.`
              : `두 범위를 합친 ${answer}가 부등식의 해이다.`,
            form
              ? `해가 아닌 $x$의 범위는 ${regionT(aim(R))}이고, 이 범위의 정수는 ${spanT(zR)}이므로 그 개수는 $${howMany(zR)}$이다.`
              : `이 범위의 정수는 ${spanT(zR)}이므로 그 개수는 $${howMany(zR)}$이다.`,
          ],
          wrong: ordered(zR.length, raw, under),
        };
      },
      check(s, form) {
        const t = fillT(T_SUM_ABS, s);
        const m = /^\|([^|]+)\|\+\|([^|]+)\|/.exec(t);
        need(!!m, "절댓값 둘의 합이 아닙니다.");
        const R = solve([t]);
        let c = 0;
        for (let v = -80; v <= 80; v++)
          if (inRegion(R, v) === (form === 0)) {
            need(Math.abs(v) < 80, "셀 정수가 끝없이 많습니다.");
            c++;
          }
        // 우변의 수를 바꾸어도 세는 정수의 개수는 같을 수 있다 — 해의 끝값도 중간값으로 본다.
        const ends = R.flatMap((iv) => [
          ...(iv.lo ? [iv.lo.v] : []),
          ...(iv.hi ? [iv.hi.v] : []),
        ]);
        return res(n(c), realRoots(E(m![1])), realRoots(E(m![2])), ends);
      },
    }),
    spec({
      key: "graph-abs-plus-f-sum",
      format: "단답형",
      difficulty: "심화상",
      title:
        "그래프로 정한 f(x)에 대하여 |f(x)|와 f(x)의 합이나 차가 일차식 이하인 정수의 합",
      ability: "reasoning",
      plan: "그림의 두 x절편과 y절편으로 f(x)를 정한다. |f(x)|+f(x)(또는 |f(x)|-f(x))는 f(x)(또는 -f(x))가 음수인 범위에서 0 이고 0 이상인 범위에서 그 식의 2배이므로, 두 범위로 나누어 한쪽은 일차부등식, 다른 쪽은 이차부등식을 풀고 각 범위와 겹치는 부분을 합친 뒤 정수를 더한다.",
      why: "그래프에서 f(x)를 정하는 판단과, f(x)의 부호로 나눈 두 범위에서 좌변이 0 이 되는 쪽과 2배가 되는 쪽을 가려 서로 다른 부등식을 풀고 범위와 겹치는 판단이 겹친다.",
      concepts: [5, 2],
      pre: [X_CUT, ABS_SPLIT, QSOLVE],
      figure: { only: "그래프가 x축과 만나는 두 점의 x좌표와 y절편" },
      prompt: [
        `이차함수 $y=f(x)$의 그래프가 그림과 같이 $x$축과 두 점에서 만날 때, 부등식 $|f(x)|+f(x)\\le @$를 만족시키는 모든 정수 $x$의 합을 구하시오.`,
        `이차함수 $y=f(x)$의 그래프가 그림과 같이 $x$축과 두 점에서 만날 때, 부등식 $|f(x)|-f(x)\\le @$를 만족시키는 모든 정수 $x$의 합을 구하시오.`,
      ],
      args: [
        [1, -1, 5, 4, -10],
        [1, -3, 4, 6, 0],
        [1, -6, -1, -6, -30],
        [-1, -2, 3, -6, 4],
        // 옛 [-1, -2, 5, 6, -6] 은 둘째 문항을 오른쪽으로 1 옮긴 것과 같았다(2026-12-24 검토).
        // [-1, -3, 4, 4, -4] 는 graph-abs-vs-shift 넷째를 뒤집고 옮긴 것과 같아 쓰지 않는다.
        [-1, -3, 3, 6, 2],
      ] as [a: number, p: number, r: number, m: number, k: number][],
      make(a: number, p: number, r: number, m: number, k: number) {
        need(Math.abs(a) === 1 && p * r !== 0, "그래프의 수가 맞지 않습니다.");
        const up = a > 0;
        const c0 = a * p * r;
        const fE = expr([a, -a * (p + r), c0]);
        const fF = prodT(a, p, r);
        const gT = expr([m, k]);
        // F = ±f 는 아래로 볼록하고 두 근이 p, r 이다.
        const neg = monic(p, r, "<");
        const pos = monic(p, r, "\\ge");
        const G = single(m > 0 ? "\\ge" : "\\le", F(-k, m));
        const part1 = meet(neg, G);
        // 2F - g = 2x^2 - (2(p+r)+m)x + 2pr - k
        const [B2, C2] = [-(2 * (p + r) + m), 2 * p * r - k];
        const D = B2 * B2 - 8 * C2;
        const sd = Math.round(Math.sqrt(Math.max(D, 0)));
        need(
          D > 0 && sd * sd === D && (-B2 - sd) % 4 === 0,
          "근이 정수가 아닙니다.",
        );
        const [u, v] = [(-B2 - sd) / 4, (-B2 + sd) / 4];
        const H = monic(u, v, "\\le");
        const part2 = meet(pos, H);
        const R = join(part1, part2);
        const z = ints(R);
        need(
          z.length >= 3 && ints(part1).length > 0 && ints(part2).length > 0,
          "두 범위에 모두 정수가 들지 않습니다.",
        );
        const total = z.reduce((t, x) => t + x, 0);
        const hE = expr([2, B2, C2]);
        // 좌변이 0 이 되는 쪽과 2배가 되는 쪽
        const [zeroT, twiceT] = up
          ? ["f(x)<0", "f(x)\\ge 0"]
          : ["f(x)>0", "f(x)\\le 0"];
        return {
          branch: `${up ? "아래로 볼록 · 합" : "위로 볼록 · 차"}, ${p < 0 && r < 0 ? "두 근이 음수" : "두 근의 부호가 다름"}`,
          form: up ? 0 : 1,
          slots: [gT],
          answer: `$${total}$`,
          figure: plotX({
            curves: [{ c: through(a, p, r), name: "y=f(x)" }],
            x: [p, r],
            y: [c0],
          }),
          steps: [
            `그림에서 $f(x)=a${facX(p)}${facX(r)}$로 놓으면 $f(0)=a\\times ${paren(-p)}\\times ${paren(-r)}=${c0}$이므로 $a=${a}$이고, $f(x)=${fF}=${fE}$이다.`,
            `$${zeroT}$, 곧 ${regionT(neg)}일 때 $|f(x)|=${up ? "-f(x)" : "f(x)"}$이므로 좌변은 $0$이고, 부등식은 $0\\le ${gT}$, 곧 ${regionT(G)}이다. 이 가운데 ${regionT(neg)}인 부분은 ${regionT(part1)}이다.`,
            `$${twiceT}$, 곧 ${regionT(pos)}일 때 $|f(x)|=${up ? "f(x)" : "-f(x)"}$이므로 부등식은 $${up ? "2f(x)" : "-2f(x)"}\\le ${gT}$, 곧 $${up ? "2" : "-2"}(${fE})\\le ${gT}$이다. 정리하면 $${hE}\\le 0$이고, 양변을 $2$로 나누면 $${factor(u, v)}\\le 0$이므로 ${regionT(H)}이다. 이 가운데 ${regionT(pos)}인 부분은 ${regionT(part2)}이다.`,
            `두 경우를 합치면 ${regionT(R)}이고, 이 범위의 정수는 ${spanT(z)}이므로 그 합은 $${sumT(z)}$이다.`,
          ],
        };
      },
      check([gS], form, _choices, g) {
        const [p, r] = g.x;
        const f = parabolaOf(p, r, only(g.y));
        const ft = write(f);
        const R = solve([`|${ft}|${form === 0 ? "+" : "-"}(${ft})\\le ${gS}`]);
        const z = integers(R);
        need(z.length > 0 && z.length < 60, "정수인 해가 끝없이 많습니다.");
        const two = times(n(2), f);
        const h = minus(form === 0 ? two : minus(n(0), two), E(gS));
        return withGraph(
          res(n(z.reduce((t, x) => t + x, 0)), realRoots(E(gS)), realRoots(h)),
          { curves: [{ f, name: "y=f(x)" }], x: g.x, y: g.y },
        );
      },
    }),
    spec({
      key: "gauss-window-letter",
      format: "단답형",
      difficulty: "심화상",
      title: "[x]에 대한 이차부등식의 두 근이 함께 움직일 때 해로 정하는 상수",
      ability: "reasoning",
      plan: "[x]=t 로 놓고 좌변을 (t-a)(t-a-k) 로 인수분해한다. 부등식을 만족시키는 정수 t 는 a 가 정수일 때와 아닐 때 개수가 다르므로, 주어진 해에서 정수 t 의 개수를 읽어 a 가 정수인지 가리고 가장 작은 정수 t 로 a 의 값이나 범위를 정한다.",
      why: "문자가 든 좌변을 두 근이 a, a+k 인 꼴로 인수분해하는 판단과, a 가 정수인지 아닌지에 따라 정수 t 의 개수가 달라지는 것을 가려 a 의 값이나 범위를 정하는 판단이 겹친다.",
      concepts: [6, 4],
      pre: [QSOLVE, FACTOR],
      prompt: `실수 $x$에 대하여 $[x]$는 $x$보다 크지 않은 최대의 정수이다. 부등식 $[x]^2-(2a+@)[x]+a^2+@a@0$의 해가 $@$일 때, 실수 $a$의 값 또는 값의 범위를 구하시오.`,
      // 답은 모두 범위로 둔다(2026-12-24 검토 — a=0 · a=-1 처럼 값 하나가 답인 문항을 바꿨다). a 가 정수가
      // 아니면 등호의 있고 없음이 해를 바꾸지 않으므로, 근의 차 k 가 같은 두 문항은 옮긴 것과 같은 문제다.
      // 그래서 다섯 문항의 k 를 모두 다르게 둔다.
      args: [
        [3, "<", 2, 5],
        [5, "\\le", -1, 4],
        [6, "\\le", 0, 6],
        [4, "<", 1, 5],
        [2, "<", -3, -1],
      ] as [k: number, rel: Rel, m: number, M: number][],
      make(k: number, rel: Rel, m: number, M: number) {
        const lt = strict(rel);
        const L = M - m;
        // 정수인 a: < 이면 k-1 개, ≤ 이면 k+1 개 · 정수가 아닌 a: k 개
        const whole = L !== k;
        need(
          L === k || L === (lt ? k - 1 : k + 1),
          "정수 t 의 개수가 맞지 않습니다.",
        );
        const a0 = lt ? m - 1 : m;
        const R: Region = whole
          ? [{ lo: end(a0, true), hi: end(a0, true) }]
          : [{ lo: end(m - 1, false), hi: end(m, false) }];
        const answer = regionT(R, "a");
        const zs: number[] = [];
        for (let v = m; v < M; v++) zs.push(v);
        const tR = lt ? `$a<t<a+${k}$` : `$a\\le t\\le a+${k}$`;
        const intCount = lt ? k - 1 : k + 1;
        const intT = lt
          ? k === 2
            ? "$a+1$ 하나"
            : `$a+1$부터 $a+${k - 1}$까지 $${k - 1}$개`
          : `$a$부터 $a+${k}$까지 $${k + 1}$개`;
        return {
          branch: `${whole ? "a 가 정수" : "a 가 정수가 아님"}, ${lt ? "등호 없음" : "등호 있음"}`,
          slots: [`${k}`, `${k}`, rs(rel), `${m}\\le x<${M}`],
          answer,
          steps: [
            `$[x]=t$로 놓으면 $t$는 정수이다. $t^2-(2a+${k})t+a^2+${k}a=t^2-\\{a+(a+${k})\\}t+a(a+${k})=(t-a)(t-a-${k})$이므로 부등식은 $(t-a)(t-a-${k})${rs(rel)}0$이고, $a<a+${k}$이므로 ${tR}이다.`,
            `해가 $${m}\\le x<${M}$이므로 부등식을 만족시키는 정수 $t$는 ${listT(zs)}로 $${L}$개이다.`,
            `$a$가 정수이면 ${tR}인 정수 $t$는 ${intT}이고, $a$가 정수가 아니면 ${lt ? "" : `$t=a$, $t=a+${k}$인 정수가 없어 등호와 상관없이 `}$[a]+1$부터 $[a]+${k}$까지 $${k}$개이다.`,
            whole
              ? `정수 $t$가 $${intCount}$개이므로 $a$는 정수이고, 가장 작은 정수 $t$는 ${lt ? `$a+1$이므로 $a+1=${m}$, 곧 $a=${a0}$` : `$a$이므로 $a=${a0}$`}이다.`
              : `정수 $t$가 $${k}$개이므로 $a$는 정수가 아니고, 가장 작은 정수 $t$가 $[a]+1=${m}$이므로 $[a]=${m - 1}$이다. $a$는 정수가 아니므로 $${m - 1}<a<${m}$이다.`,
            `따라서 구하는 것은 ${answer}이다.`,
          ],
        };
      },
      check([k1, k2, relS, given]) {
        need(k1 === k2, "두 계수의 수가 맞지 않습니다.");
        const k = Number(k1);
        const lt = relS.trim() === "<";
        const G = solve([given]);
        const zs: number[] = [];
        for (let v = -40; v <= 40; v++) if (inRegion(G, v)) zs.push(v);
        need(
          zs.length > 0 && writeRegion(gaussFound(G)) === writeRegion(G),
          "주어진 해가 [x]의 해의 꼴이 아닙니다.",
        );
        const want = zs.join(",");
        const good: number[] = [];
        for (let i = -200; i <= 200; i++) {
          const a = i / 4;
          const got: number[] = [];
          for (let t = -60; t <= 60; t++) {
            const v = (t - a) * (t - a - k);
            if (lt ? v < 0 : v <= 0) got.push(t);
          }
          if (got.join(",") === want) good.push(i);
        }
        need(
          good.length > 0 && good.at(-1)! - good[0] === good.length - 1,
          "a 의 범위가 이어지지 않습니다.",
        );
        const mod = (i: number) => ((i % 4) + 4) % 4;
        const [g0, g1] = [good[0], good.at(-1)!];
        need(
          mod(g0) <= 1 && (mod(g1) === 0 || mod(g1) === 3),
          "a 의 끝이 정수가 아닙니다.",
        );
        const lo =
          mod(g0) === 0
            ? { v: n(g0 / 4), in: true }
            : { v: n((g0 - 1) / 4), in: false };
        const hi =
          mod(g1) === 0
            ? { v: n(g1 / 4), in: true }
            : { v: n((g1 + 1) / 4), in: false };
        return res(writeRegion([{ lo, hi }], "a"), [n(zs[0]), n(zs.at(-1)!)]);
      },
    }),
    spec({
      key: "abs-letter-param-count-reason",
      format: "서술형",
      difficulty: "심화상",
      title: "|x|에 대한 이차부등식의 정수인 해의 개수로 정하는 상수의 범위",
      ability: "reasoning",
      plan: "|x|=t 로 놓으면 정수 x 마다 t 는 0 이상의 정수이고, t=0 이면 x 는 하나, t>0 이면 둘이다. a>p, a=p, 0≤a<p, a<0 으로 나누어 부등식을 만족시키는 정수 t 를 정하고, 정수 x 의 개수가 주어진 수가 되는 a 의 범위를 경우마다 구해 합친다.",
      why: "t 하나에 x 가 둘(t=0 이면 하나)씩 대응해 개수의 홀짝이 갈리는 판단과, a 와 p 의 크기 · a 의 부호로 나눈 경우마다 끝의 정수에서 등호를 따지는 판단이 겹친다.",
      concepts: [1, 4],
      pre: [ABS_MEAN, QSOLVE, FACTOR],
      prompt: `부등식 $(|x|-@)(|x|-a)<0$을 만족시키는 정수 $x$의 개수가 $@$일 때, 상수 $a$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
      args: [
        [3, 4],
        [5, 6],
        [2, 4],
        [3, 5],
        [4, 2],
      ] as [p: number, N: number][],
      make(p: number, N: number) {
        need(p >= 2 && N >= 2, "수가 너무 작습니다.");
        const even = N % 2 === 0;
        const k = N / 2;
        const upR: Region = even
          ? [{ lo: end(p + k, false), hi: end(p + k + 1, true) }]
          : NONE;
        const midOk = even && k <= p - 1;
        const midR: Region = midOk
          ? [{ lo: end(p - k - 1, true), hi: end(p - k, false) }]
          : NONE;
        const negOk = N === 2 * p - 1;
        const negR: Region = negOk ? single("<", 0) : NONE;
        const R = join(join(negR, midR), upR);
        need(R.length > 0, "알맞은 a 가 없습니다.");
        const answer = regionT(R, "a");
        const tsT = (lo: number, hi: number) =>
          lo === hi
            ? `$t=${lo}$ 하나`
            : `$${lo}$부터 $${hi}$까지 $${hi - lo + 1}$개`;
        const steps: (string | Marked)[] = [
          [
            `$|x|=t$로 놓으면 $t\\ge 0$이고 부등식은 $(t-${p})(t-a)<0$이다. 정수 $x$에 대하여 $t=0$이면 $x=0$ 하나, $t$가 양의 정수이면 $x=\\pm t$ 둘이므로, 해인 양의 정수 $t$가 $n$개이면 정수 $x$는 $t=0$이 해에 들 때 $2n+1$개, 아니면 $2n$개이고 이것이 $${N}$이다.`,
            `$|x|=t$로 놓았으나 $t$ 하나에 정수 $x$가 둘($t=0$이면 하나)씩 대응함을 밝히지 못했다.`,
            `정수 $x$를 차례로 넣어 보며 $x$와 $-x$가 함께 해가 되는 것을 써서 세어도 된다.`,
            // 끝까지 밀고 가면 답이 달라지는 잘못만 적는다 — t=0 을 둘로 센 잘못은 a<0 인 경우의 개수
            // 2p-1 이 N 이나 N-1 일 때만 답을 바꾼다(2026-12-24 검토).
            N === 2 * p || negOk
              ? `$t=0$일 때에도 정수 $x$가 두 개라고 보았다.`
              : `정수 $t$의 개수를 그대로 정수 $x$의 개수로 보았다.`,
          ],
          // 긴 경우 나누기는 풀이에만 한 번 적고, 채점 줄에는 그 경우의 결론만 둔다(별책 한 쪽).
          `$a>${p}$이면 $${p}<t<a$이고 $t=0$은 들지 않으므로 정수 $x$의 개수는 ${even ? "정수 $t$의 개수의 $2$배" : "짝수"}이다.`,
          [
            even
              ? `$a>${p}$일 때 $${N}=2\\times ${k}$이므로 정수 $t$는 ${tsT(p + 1, p + k)}이어야 하고, $t=${p + k}$는 해이고 $t=${p + k + 1}$은 해가 아니어야 하므로 $${p + k}<a\\le ${p + k + 1}$이다.`
              : `$a>${p}$이면 개수가 짝수인데 $${N}$은 홀수이므로 알맞은 $a$가 없다.`,
            even
              ? `$a>${p}$일 때 정수 $t$의 범위는 구했으나 $a$의 범위를 바르게 정하지 못했다.`
              : `$a>${p}$일 때 $${p}<t<a$는 구했으나 정수 $x$의 개수가 짝수임을 밝히지 못했다.`,
            even
              ? `$a$에 값을 넣어 보며 정수 $x$가 $${N}$개가 되는 $a$를 찾아도 된다.`
              : `$x$와 $-x$가 함께 해가 되므로 개수가 짝수여서 $${N}$개가 될 수 없음을 보여도 된다.`,
            even
              ? `$a=${p + k + 1}$이면 $t=${p + k + 1}$이 해에 든다고 보아 $${p + k}<a<${p + k + 1}$로 썼다.`
              : `정수 $x$의 개수를 $2n+1$로 보아 $a>${p}$인 범위에서도 $a$를 찾았다.`,
          ],
          `$a=${p}$이면 $(t-${p})^2<0$이 되어 해가 없다. $0\\le a<${p}$이면 $a<t<${p}$이고 $t=0$은 들지 않으므로 정수 $x$의 개수는 짝수이다. $a<0$이면 $a<t<${p}$를 만족시키는 $0$ 이상의 정수 $t$는 $0$부터 $${p - 1}$까지이므로 정수 $x$의 개수는 $1+2\\times ${p - 1}=${2 * p - 1}$로 늘 같다.`,
          [
            `${
              midOk
                ? `$0\\le a<${p}$일 때 정수 $t$는 ${tsT(p - k, p - 1)}이어야 하고, $t=${p - k}$는 해이고 $t=${p - k - 1}$은 해가 아니어야 하므로 $${p - k - 1}\\le a<${p - k}$이다.`
                : even
                  ? `$0\\le a<${p}$이면 정수 $x$는 많아야 $2\\times ${p - 1}=${2 * (p - 1)}$개이므로 $${N}$이 될 수 없다.`
                  : `$0\\le a<${p}$이면 개수가 짝수인데 $${N}$은 홀수이므로 알맞은 $a$가 없다.`
            } ${negOk ? `$a<0$이면 개수가 늘 $${N}$이므로 $a<0$인 $a$는 모두 알맞다.` : `$a<0$이면 개수가 $${2 * p - 1}$이어서 $${N}$이 아니다.`}`,
            `$a\\le ${p}$일 때 경우를 나누었으나 $t=0$이 해에 드는 $a<0$인 경우나 끝의 등호를 바르게 정하지 못했다.`,
            `$0\\le a<${p}$인 경우와 $a<0$인 경우를 수직선 위에서 $t$의 범위를 움직여 보며 따져도 된다.`,
            midOk
              ? `$a=${p - k - 1}$이면 $t=${p - k - 1}$이 해에 든다고 보아 $${p - k - 1}<a<${p - k}$로 썼다.`
              : `$t=0$에서도 $x$가 두 개라고 보아 $a<0$일 때 정수 $x$를 $2\\times ${p}=${2 * p}$개로 세었다.`,
          ],
          [
            R.length > 1
              ? `두 경우의 범위를 합치면 ${answer}이다.`
              : `알맞은 경우는 하나뿐이므로 구하는 범위는 ${answer}이다.`,
            `경우마다 $a$의 범위는 구했으나 합친 범위를 바르게 쓰지 못했다.`,
            `수직선 위에 경우마다의 범위를 함께 나타내어 읽어도 된다.`,
            R.length > 1
              ? `한 경우의 범위 ${regionT(upR, "a")}만 답으로 썼다.`
              : negOk
                ? `$a<0$에 $a=0$도 넣어 $a\\le 0$으로 썼다.`
                : `$a=${p + k}$도 넣어 $${p + k}\\le a\\le ${p + k + 1}$로 썼다.`,
          ],
        ];
        return {
          branch: `${negOk ? "개수가 홀수" : "개수가 짝수"}, ${R.length > 1 ? "두 경우가 됨" : "한 경우만 됨"}`,
          slots: [`${p}`, `${N}`],
          answer,
          steps,
        };
      },
      check([pS, NS]) {
        const p = Number(pS);
        const N = Number(NS);
        const good: number[] = [];
        for (let i = -160; i <= 160; i++) {
          const a = i / 4;
          let c = 0;
          for (let x = -80; x <= 80; x++)
            if ((Math.abs(x) - p) * (Math.abs(x) - a) < 0) c++;
          if (c === N) good.push(i);
        }
        need(good.length > 0, "알맞은 a 가 없습니다.");
        const mod = (i: number) => ((i % 4) + 4) % 4;
        const parts: number[][] = [];
        for (const i of good)
          if (parts.length && parts.at(-1)!.at(-1)! + 1 === i)
            parts.at(-1)!.push(i);
          else parts.push([i]);
        const R = parts.map((g) => {
          const [g0, g1] = [g[0], g.at(-1)!];
          return {
            ...(g0 !== -160 && {
              lo:
                mod(g0) === 0
                  ? { v: n(g0 / 4), in: true }
                  : { v: n((g0 - 1) / 4), in: false },
            }),
            hi:
              mod(g1) === 0
                ? { v: n(g1 / 4), in: true }
                : { v: n((g1 + 1) / 4), in: false },
          };
        });
        const endsIn = (rs2: typeof R) =>
          rs2.flatMap((iv) => [...(iv.lo ? [iv.lo.v] : []), iv.hi.v]);
        const upper = R.filter((iv) => !!iv.lo && size(iv.lo.v) >= p);
        const lower = R.filter((iv) => !iv.lo || size(iv.lo.v) < p);
        return res(
          writeRegion(R, "a"),
          [n(N)],
          upper.length ? endsIn(upper) : [n(p)],
          lower.length ? endsIn(lower) : [n(p)],
          endsIn(R),
        );
      },
    }),
    spec({
      key: "abs-vs-linear-coefficients-reason",
      format: "서술형",
      difficulty: "심화상",
      title: "해가 주어진 |x^2-a|와 bx 의 부등식의 계수",
      ability: "reasoning",
      plan: "|x^2-a|≥0 이므로 해에서 bx 가 0 이상이어야 함을 써서 b 의 부호를 정하고, 부등식을 x^2-bx-a 와 x^2+bx-a 의 두 이차부등식으로 바꾼다. a>0 이면 해의 두 끝이 서로 다른 이차방정식의 근이고, a<0 이면 |x^2-a|=x^2-a 라 두 끝이 한 이차방정식의 두 근이다. 경우마다 a, b 를 구하고 되짚어 둘 다 알맞음을 보인다.",
      why: "해의 부호로 b 의 부호를 정하는 판단과, a 의 부호로 나눈 두 경우에서 해의 두 끝이 각각 어느 이차방정식의 근인지 가리는 판단이 겹친다.",
      concepts: [4, 3],
      pre: [ABS_FORM, QSOLVE, FACTOR],
      prompt: `부등식 $|x^2-a|@bx$의 해가 $@$일 때, 두 상수 $a$, $b$의 값을 모두 구하고, 그 과정을 서술하시오.`,
      args: [
        [1, 4, "<"],
        [2, 5, "\\le"],
        [-6, -2, "<"],
        [3, 4, "<"],
        [-5, -1, "\\le"],
      ] as [al: number, be: number, rel: Rel][],
      make(al: number, be: number, rel: Rel) {
        need(al * be > 0 && al < be, "해의 두 끝의 부호가 다릅니다.");
        const posS = al > 0;
        const lt = strict(rel);
        const [a1, b1] = [al * be, posS ? be - al : al - be];
        const [a2, b2] = [-al * be, al + be];
        const answer = `$a=${a1}$, $b=${b1}$ 또는 $a=${a2}$, $b=${b2}$`;
        const given = lt ? `${al}<x<${be}` : `${al}\\le x\\le ${be}`;
        const ri = inT(rel);
        const ro = rs(turn(rel));
        const [e1, e2] = posS ? [be, al] : [al, be];
        const cb = (v: number) =>
          v === 1 ? "+b" : v === -1 ? "-b" : v > 0 ? `+${v}b` : `${v}b`;
        // 되짚음: a1, b1 일 때 x^2-b1x-a1 의 근은 e1, -e2, x^2+b1x-a1 의 근은 e2, -e1
        const r1 = monic(Math.min(e1, -e2), Math.max(e1, -e2), rel);
        const r2 = monic(Math.min(e2, -e1), Math.max(e2, -e1), turn(rel));
        const G = lt
          ? meet(single(">", al), single("<", be))
          : meet(single("\\ge", al), single("\\le", be));
        need(
          regionT(meet(r1, r2)) === regionT(G),
          "되짚은 해가 맞지 않습니다.",
        );
        const sgnT = posS ? "양수" : "음수";
        // 긴 설명은 풀이에만 한 번 적고, 채점 줄에는 그 기준의 결론만 둔다(별책 한 쪽).
        // 두 이차부등식으로 바꾸는 것은 첫 기준의 만점 글에 둔다(2026-12-24 검토). 다른 풀이(부호로 나눔 ·
        // 제곱 · 그래프)도 뒤의 기준마다 점수를 받도록 적되, 별책 한 쪽(228.7mm)에 들도록 짧게 쓴다.
        // 만점 글은 별책에 세 번 찍힌다 — 식을 세우는 문장은 그 앞의 풀이 줄에 두고 만점 글에는 결론만 둔다.
        const steps: (string | Marked)[] = [
          `$|x^2-a|${rs(rel)}bx$는 $-bx${ri}x^2-a${ri}bx$이다.`,
          [
            `부등식은 $x^2-bx-a${ri}0$과 $x^2+bx-a${ro}0$을 둘 다 만족시킨다. $|x^2-a|\\ge 0$에서 $bx${lt ? ">" : "\\ge "}0$이고 해 $${given}$의 $x$는 모두 ${sgnT}이므로 $b${posS ? ">" : "<"}0$이다${lt ? "" : `($b=0$이면 해가 구간이 아니다)`}.`,
            `$x^2-bx-a${ri}0$과 $x^2+bx-a${ro}0$으로 바꾸었으나 $b$의 부호를 밝히지 못했다.`,
            `$x^2-a$의 부호로 나누거나 그래프로 풀어도 된다. 양변을 제곱하면 $bx${lt ? "\\le" : "<"} 0$인 범위를 따로 버려야 만점이다.`,
            `$|x^2-a|${rs(rel)}bx$를 $x^2-a${rs(rel)}bx$로만 풀어 $a<0$인 경우만 구했다.`,
          ],
          `$a>0$이면 두 방정식 $x^2\\mp bx-a=0$의 근은 양수 · 음수 하나씩이고 서로 부호만 달라, 해는 두 방정식의 ${sgnT}인 근 사이이다. 곧 $x=${e1}$은 $x^2-bx-a=0$의, $x=${e2}$는 $x^2+bx-a=0$의 근이므로, 두 끝을 넣은 두 식을 빼면 $${e1 * e1 - e2 * e2}${cb(-(e1 + e2))}=0$이다.`,
          [
            // 만점 글만 떼어 읽어도 두 끝이 어느 방정식의 근인지 보이게 두 식을 적는다(2026-12-24 재검토). 두 식은 여기로
            // 옮기고 앞의 풀이 줄에는 두 식을 뺀 것만 둔다 — 두 곳에 다 적으면 별책 한 쪽(228.7mm)을 넘는다.
            `$a>0$일 때 $${e1 * e1}${cb(-e1)}-a=0$, $${e2 * e2}${cb(e2)}-a=0$에서 $b=${b1}$, $a=${a1}$이다.`,
            `$a>0$인 경우로 나누었으나 해의 두 끝이 각각 어느 방정식의 근인지 가리지 못했다.`,
            `다른 풀이에서도 $a>0$일 때 해의 두 끝을 $x^2-a=bx$, $x^2-a=-bx$에 넣어 연립하면 된다.`,
            `두 끝을 모두 $x^2-bx-a=0$의 근으로 보아 $a=${a2}$, $b=${b2}$를 얻었다.`,
          ],
          `$a<0$이면 $|x^2-a|=x^2-a$이므로 $${al}$, $${be}$는 $x^2-bx-a=0$의 두 근이다.`,
          [
            `$a<0$일 때 $b=${plusT(al, be)}=${b2}$, $-a=${paren(al)}\\times ${paren(be)}=${al * be}$에서 $a=${a2}$이다. $a=0$이면 해의 한 끝이 $0$이어서 맞지 않는다.`,
            `$a<0$인 경우로 나누었으나 $a$, $b$를 바르게 구하지 못했다.`,
            `다른 풀이에서도 해의 두 끝을 $x^2-bx-a=0$에 넣어 연립하면 된다.`,
            `$a\\le 0$인 경우를 따지지 않아 $a=${a1}$, $b=${b1}$만 구했다.`,
          ],
          `$a=${a1}$, $b=${b1}$이면 $${quad(-b1, -a1)}${rs(rel)}0$에서 ${regionT(r1)}, $${quad(b1, -a1)}${ro}0$에서 ${regionT(r2)}이다.`,
          [
            `되짚으면 $a=${a1}$, $b=${b1}$일 때 두 범위의 공통부분이 $${given}$이고, $a=${a2}$, $b=${b2}$일 때 부등식은 $${factor(al, be)}${rs(rel)}0$이므로 두 쌍 모두 알맞다.`,
            `두 쌍을 구했으나 해가 주어진 범위가 되는지 확인하지 못했다.`,
            `경우마다 해가 $${given}$과 같다는 조건으로 $a$, $b$를 구했거나 그래프로 읽었으면 되짚지 않아도 된다.`,
            `$a=${a1}$, $b=${b1}$일 때 한 부등식의 해만 보고 이 쌍을 버렸다.`,
          ],
          `따라서 ${answer}이다.`,
        ];
        return {
          branch: `${posS ? "해가 양수" : "해가 음수"}, ${lt ? "등호 없음" : "등호 있음"}`,
          slots: [rs(rel), given],
          answer,
          steps,
        };
      },
      check([relS, given]) {
        const rel = relS.trim() as Rel;
        const G = solve([given]);
        need(
          G.length === 1 && !!G[0].lo && !!G[0].hi,
          "주어진 해가 한 구간이 아닙니다.",
        );
        const [al, be] = [G[0].lo!.v, G[0].hi!.v];
        const cands: [Sum, Sum][] = [
          [times(al, be), minus(be, al)],
          [times(al, be), minus(al, be)],
          [minus(n(0), times(al, be)), plus(al, be)],
        ];
        const fit = cands.filter(([a, b]) => {
          try {
            return (
              writeRegion(solve([`|x^2-a|${rs(rel)}bx`], { a, b })) ===
              writeRegion(G)
            );
          } catch {
            return false;
          }
        });
        need(fit.length === 2, "알맞은 계수의 쌍이 둘이 아닙니다.");
        const [[A1, B1], [A2, B2]] = [...fit].sort(
          (u, w) => size(w[0]) - size(u[0]),
        );
        return res(
          `$a=${write(A1)}$, $b=${write(B1)}$ 또는 $a=${write(A2)}$, $b=${write(B2)}$`,
          [al, be],
          [A1, B1],
          [A2, B2],
          [A1, B1, A2, B2],
        );
      },
    }),
  ],
};

/** 근이 모두 단근인 일차식들의 곱 (rel) 0 의 해. 가장 오른쪽 범위에서 곱은 양수이다. */
function chart(roots: readonly number[], rel: Rel): Region {
  const rs2 = [...roots].sort((u, w) => u - w);
  const want = above(rel) ? 1 : -1;
  const cl = !strict(rel);
  let out: Region = NONE;
  for (let i = 0; i <= rs2.length; i++) {
    const s = (rs2.length - i) % 2 === 0 ? 1 : -1;
    if (s !== want) continue;
    const lo = i > 0 ? end(rs2[i - 1], cl) : undefined;
    const hi = i < rs2.length ? end(rs2[i], cl) : undefined;
    out = join(out, [{ ...(lo && { lo }), ...(hi && { hi }) }]);
  }
  return out;
}

/** 절댓값을 벗기지 않고 두 부등식으로 푸는 다른 풀이의 머리말 */
const pairT = (P: string, Q: string, both: boolean) =>
  both
    ? `$${P}$과 $${Q}$을 둘 다 만족시키는 범위로 푸는 경우에는`
    : `$${P}$, $${Q}$ 가운데 적어도 하나를 만족시키는 범위로 푸는 경우에는`;
/** 근 v 의 일차 인수. 근이 0 이면 x 하나로 쓴다. */
const facX = (v: number) => (v === 0 ? "x" : `(${expr([1, -v])})`);
/** a(x-p)(x-r) 의 글 */
const prodT = (a: number, p: number, r: number) =>
  `${a === 1 ? "" : a === -1 ? "-" : a}${facX(p)}${facX(r)}`;
/** 곱셈 기호 앞뒤의 수. 음수만 괄호로 감싼다. */
const paren = (v: number) => (v < 0 ? `(${v})` : `${v}`);
/** 문자 앞의 계수: 1 은 쓰지 않는다 */
const ka = (v: number) => (v === 1 ? "" : `${v}`);
/** 이차항의 계수 a, x축과 만나는 점 p, r 인 포물선의 계수(그림) */
const through = (a: number, p: number, r: number): [number, number, number] => [
  a,
  -a * (p + r),
  a * p * r,
];
/** 검산 쪽: x축과 x좌표가 p, r 인 점에서 만나고 y절편이 c 인 포물선 */
function parabolaOf(p: number, r: number, c: number): Sum {
  need(p * r !== 0, "y절편으로 이차항의 계수를 정할 수 없습니다.");
  return times(n(c, p * r), times(E(`x-(${p})`), E(`x-(${r})`)));
}

type Solved = {
  region: Region;
  text: string;
  kind: "all" | "none" | "cut";
  /** 푼 부등식(인수분해되면 인수분해한 꼴) */
  ineq: string;
};
/** x^2+bx+c (rel) 0 을 풀고 그 풀이의 글. 판별식이 음수이면 늘 성립하거나 해가 없다. */
function solveMonic(b: number, c: number, rel: Rel): Solved {
  const D = b * b - 4 * c;
  const q = quad(b, c);
  if (D < 0) {
    const all = above(rel);
    return {
      region: all ? [{}] : NONE,
      // 늘 성립할 때 «곧 이 부등식은 모든 실수에서 성립한다»를 되풀이하지 않는다(2026-12-24 검토).
      text: `이차방정식 $${q}=0$의 판별식은 $D=${b * b}-${4 * c}=${D}<0$이고 이차항의 계수가 양수이므로 $${q}>0$이 모든 실수 $x$에서 성립한다.${all ? "" : " 곧 이 부등식은 해가 없다."}`,
      kind: all ? "all" : "none",
      ineq: `${q}${rs(rel)}0`,
    };
  }
  const s = Math.round(Math.sqrt(D));
  need(s * s === D, "근이 정수가 아닙니다.");
  const [p, r] = [(-b - s) / 2, (-b + s) / 2];
  need(Number.isInteger(p), "근이 정수가 아닙니다.");
  const region = monic(p, r, rel);
  return {
    region,
    text: `$${factor(p, r)}${rs(rel)}0$이므로 ${regionT(region)}이다.`,
    kind: "cut",
    ineq: `${factor(p, r)}${rs(rel)}0`,
  };
}
/** 한 범위에서 푼 이차부등식의 해 가운데 그 범위에 드는 부분의 글 */
function partT(S: Solved, cond: Region, condT: string): string {
  if (S.kind !== "cut")
    return `${S.text} 따라서 ${condT}인 범위에${S.kind === "all" ? "서는 모두 성립한다" : "는 해가 없다"}.`;
  const m = meet(S.region, cond);
  return `$${S.ineq}$에서 ${regionT(S.region)}이고, 이 가운데 ${condT}인 부분은 ${m.length ? `${regionT(m)}이다` : "없다"}.`;
}
/** 범위 안에 v 가 드는가 */
function holdsIn(R: Region, v: number): boolean {
  return R.some(
    (iv) =>
      (!iv.lo || iv.lo.v < v || (iv.lo.in && iv.lo.v === v)) &&
      (!iv.hi || v < iv.hi.v || (iv.hi.in && iv.hi.v === v)),
  );
}
/** 범위를 c 만큼 옮긴다 */
function shift(R: Region, c: number): Region {
  const mv = (e?: End) => (e ? end(e.v + c, e.in) : undefined);
  return R.map((iv) => ({
    ...(iv.lo && { lo: mv(iv.lo) }),
    ...(iv.hi && { hi: mv(iv.hi) }),
  }));
}
/**
 * 이어지는 정수 [x] 의 묶음에서 x 의 범위로. 묶음이 -40 이나 40 에 닿으면 그쪽은 끝없이 이어진다.
 * mode: right — n≤x<M+1(바른 것), closed — n≤x≤M+1, same — n≤x≤M, left — n<x≤M+1.
 */
function gaussBack(
  groups: readonly (readonly number[])[],
  mode: "right" | "closed" | "same" | "left",
): Region {
  let out: Region = NONE;
  for (const g of groups) {
    const [m, M] = [g[0], g.at(-1)!];
    const lo =
      m === -40 ? undefined : end(mode === "left" ? m : m, mode !== "left");
    const hi =
      M === 40
        ? undefined
        : mode === "same"
          ? end(M, true)
          : end(M + 1, mode === "closed" || mode === "left");
    out = join(out, [{ ...(lo && { lo }), ...(hi && { hi }) }]);
  }
  return out;
}
/** 검산 쪽: t 의 해에 드는 정수 [x] 에서 x 의 범위 */
function gaussFound(tR: Found): Found {
  const zs: number[] = [];
  for (let v = -40; v <= 40; v++)
    if (tR.some((iv) => inRegion([iv], v))) zs.push(v);
  need(zs.length > 0 && zs.length < 81, "정수 [x] 의 범위가 맞지 않습니다.");
  return runs(zs).map((g) => ({
    ...(g[0] !== -40 && { lo: { v: n(g[0]), in: true } }),
    ...(g.at(-1) !== 40 && { hi: { v: n(g.at(-1)! + 1), in: false } }),
  }));
}

/** 정수의 목록을 이어지는 묶음마다 «$0$부터 $5$까지» 로 */
function spanT(z: readonly number[]): string {
  return runs(z)
    .map((g) => (g.length > 2 ? `$${g[0]}$부터 $${g.at(-1)}$까지` : listT(g)))
    .join(", ");
}
/** 두 수의 합의 식 «5-19». 음수를 괄호로 더하지 않는다. */
function plusT(a: number, b: number): string {
  return b < 0 ? `${a}-${-b}` : `${a}+${b}`;
}
/** 정수의 합의 식 «3+4+5=12». 0 은 더하지 않는다. */
function sumT(z: readonly number[]): string {
  const nz = z.filter((v) => v !== 0);
  const total = nz.reduce((t, v) => t + v, 0);
  if (nz.length <= 1) return `${total}`;
  return `${nz.map((v, i) => (i === 0 || v < 0 ? `${v}` : `+${v}`)).join("")}=${total}`;
}

export type { Found };
