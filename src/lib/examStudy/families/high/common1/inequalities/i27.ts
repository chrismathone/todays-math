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
import { coeffs, endsOf, factT, plotX, qT, signed, sumOf } from "./i26";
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

/* ── 저작 쪽 도구 ─────────────────────────────────────────────────────────── */

/** 부등호를 반대 방향으로 (등호는 그대로) */
const turn = (r: Rel): Rel =>
  r === "<" ? ">" : r === ">" ? "<" : r === "\\le" ? "\\ge" : "\\le";
const above = (r: Rel) => r === ">" || r === "\\ge";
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
      prompt: `부등식 $@$의 해는?`,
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
          slots: [text],
          answer,
          steps,
          wrong: texts(answer, list),
        };
      },
      check([t]) {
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
      prompt: `부등식 $@$의 해는?`,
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
          slots: [text],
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
      check([t]) {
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
      plan: "|x^2-a|≤b 를 -b≤x^2-a≤b 로 고쳐 x^2 의 범위를 구하고, 아래 끝이 0 이하이면 그쪽은 늘 성립함을 본 뒤 |x| 의 범위로 바꾸어 정수를 센다.",
      why: "x^2 의 범위를 |x| 의 범위로 바꾸고 정수를 세는 계산이다.",
      concepts: [3, 1],
      pre: [ABS_FORM, ABS_MEAN],
      prompt: `부등식 $@$를 만족시키는 정수 $x$의 개수를 구하시오.`,
      args: [
        [10, 6, "\\le"],
        [5, 4, "<"],
        [3, 6, "\\le"],
        [8, 8, "\\le"],
        [15, 11, "\\le"],
      ] as [a: number, b: number, rel: Rel][],
      make(a: number, b: number, rel: Rel) {
        const text = `|x^2-${a}|${rs(rel)}${b}`;
        const [lo, hi] = [a - b, a + b];
        const r = inT(rel);
        const ge = strict(rel) ? ">" : "\\ge ";
        need(lo !== 0 || !strict(rel), "x^2>0 은 다른 판단입니다.");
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
          return s * s === v ? "" : ` $${s}<\\sqrt{${v}}<${s + 1}$이므로`;
        };
        const at = (v: number): End => ({
          v: Math.sqrt(v),
          t: rt(v),
          in: !strict(rel),
        });
        const xR = absBack([
          lo > 0
            ? { lo: at(lo), hi: at(hi) }
            : { lo: end(0, true), hi: at(hi) },
        ]);
        const second =
          lo > 0
            ? `$x^2${ge}${lo}$에서 $|x|${ge}${rt(lo)}$이고, $x^2${r}${hi}$에서 $|x|${r}${rt(hi)}$이므로 $${rt(lo)}${r}|x|${r}${rt(hi)}$, 곧 ${regionT(xR)}이다.`
            : `$x^2\\ge ${lo}$는 모든 실수 $x$에서 성립하므로 $x^2${r}${hi}$, 곧 $|x|${r}${rt(hi)}$만 따지면 된다. 따라서 ${regionT(xR)}이다.`;
        return {
          branch: lo > 0 ? "x^2 의 아래 끝이 양수" : "x^2 의 아래 끝이 늘 성립",
          slots: [text],
          answer: `$${z.length}$`,
          steps: [
            `$${text}$에서 $-${b}${r}x^2-${a}${r}${b}$이므로 $${lo}${r}x^2${r}${hi}$이다.`,
            second,
            `${est(hi)} 이를 만족시키는 정수 $x$는 ${listT(z)}이고, 그 개수는 $${countT(z)}$이다.`.trim(),
          ],
        };
      },
      check([t]) {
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
      prompt: `부등식 $@$를 만족시키는 $x$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
      args: [
        [-3, 1, -7, "\\le"],
        [3, 3, -19, "\\le"],
        [-4, 2, -13, "<"],
        [5, -1, -19, "\\le"],
        [-5, 3, -21, "<"],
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
        const R = join(left, right);
        const answer = regionT(R);
        const e = inT(rel);
        const steps: (string | Marked)[] = [
          `절댓값 안의 식 $${inner}$가 $0$이 되는 $x=${c}$를 기준으로 범위를 나눈다.`,
          [
            `$x\\ge ${c}$일 때 $|${inner}|=${inner}$이므로 부등식은 $${qR}${rs(rel)}0$이고, $${factor(r1, r2)}${rs(rel)}0$에서 $${r1}${e}x${e}${r2}$이다. 이 가운데 $x\\ge ${c}$인 부분은 ${regionT(right)}이다.`,
            `$x\\ge ${c}$일 때의 이차부등식을 세웠으나 $x\\ge ${c}$와 겹치는 부분을 잡지 못했다.`,
            `근의 공식으로 $${qR}=0$의 두 근 $${r1}$, $${r2}$를 구해 범위를 정해도 된다.`,
            `$x\\ge ${c}$와 겹치는지 따지지 않고 $${r1}${e}x${e}${r2}$를 그대로 이 범위의 해로 썼다.`,
          ],
          [
            `$x<${c}$일 때 $|${inner}|=-(${inner})$이므로 부등식은 $${qL}${rs(rel)}0$이고, $${factor(l1, l2)}${rs(rel)}0$에서 $${l1}${e}x${e}${l2}$이다. 이 가운데 $x<${c}$인 부분은 ${regionT(left)}이다.`,
            `$x<${c}$일 때 절댓값을 벗겼으나 이차부등식의 해나 $x<${c}$와 겹치는 부분을 바르게 구하지 못했다.`,
            `근의 공식으로 $${qL}=0$의 두 근 $${l1}$, $${l2}$를 구해 범위를 정해도 된다.`,
            `$x<${c}$에서도 $|${inner}|$를 $${inner}$로 두어 $${qR}${rs(rel)}0$을 다시 풀었다.`,
          ],
          [
            `두 범위에서 구한 해를 합치면 ${answer}이다.`,
            `두 범위의 해는 구했으나 합친 범위를 바르게 쓰지 못했다.`,
            `두 범위의 해를 수직선 위에 함께 나타내어 이어지는 범위를 읽어도 된다.`,
            `$x\\ge ${c}$일 때의 해 ${regionT(right)}만 답으로 썼다.`,
          ],
          `따라서 구하는 범위는 ${answer}이다.`,
        ];
        return {
          branch: `${a > 0 ? "절댓값 앞이 양수" : "절댓값 앞이 음수"}, ${strict(rel) ? "등호 없음" : "등호 있음"}`,
          slots: [text],
          answer,
          steps,
        };
      },
      check([t]) {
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
      prompt: `부등식 $@$를 만족시키는 $x$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
      args: [
        [-2, 5, 5, "\\le"],
        [-1, 7, 6, "<"],
        [-5, 1, 4, "\\le"],
        [-3, 4, 5, "<"],
        // 끝값 0, 6 과 안쪽 2, 4 는 셋째 문항(-5, -3, -1, 1)을 옮기고 늘인 것이라 안쪽 끝을 바꾸었다.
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
            `$${f}${rs(rel)}${k}$를 정리했으나 인수분해하여 범위를 정하지 못했다.`,
            `근의 공식으로 $${fk}=0$의 두 근 $${a}$, $${d}$를 구해도 된다.`,
            `부등호의 방향을 반대로 읽어 ${regionT(monic(a, d, turn(rel)))}로 보았다.`,
          ],
          [
            `$${f}${rs(ge)}-${k}$에서 $${fpk}${rs(ge)}0$, $${factor(b, c)}${rs(ge)}0$이므로 ${regionT(lower)}이다.`,
            `$${f}${rs(ge)}-${k}$를 세웠으나 범위를 바르게 정하지 못했다.`,
            `근의 공식으로 $${fpk}=0$의 두 근 $${b}$, $${c}$를 구해도 된다.`,
            `$-${k}$를 이항할 때 부호를 바꾸지 않아 $${fk}${rs(ge)}0$을 풀어 ${regionT(monic(a, d, ge))}로 보았다.`,
          ],
          [
            `두 범위를 둘 다 만족시키는 $x$의 범위는 ${answer}이다.`,
            `두 범위는 구했으나 둘 다 만족시키는 부분을 바르게 잡지 못했다.`,
            `수직선 위에 두 범위를 함께 나타내어 겹치는 부분을 읽어도 된다.`,
            `두 범위를 합쳐 ${regionT(join(upper, lower))}로 답했다.`,
          ],
          `따라서 구하는 범위는 ${answer}이다.`,
        ];
        return {
          branch: strict(rel) ? "등호 없음" : "등호 있음",
          slots: [text],
          answer,
          steps,
        };
      },
      check([t]) {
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
      prompt: `부등식 $@$의 해는?`,
      args: [
        [2, 3, "<"],
        [4, -5, ">"],
        [5, 6, "<"],
        [-2, 3, "\\ge"],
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
          slots: [text],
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
      check([t]) {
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
      args: [
        [[-2, 1], [3, 1], "<"],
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
        const intsT = groups
          .map((g) =>
            g[0] === -40
              ? `$t\\le ${g.at(-1)}$`
              : g.at(-1) === 40
                ? `$t\\ge ${g[0]}$`
                : g.length === 1
                  ? `$t=${g[0]}$`
                  : `$${g[0]}\\le t\\le ${g.at(-1)}$`,
          )
          .join(" 또는 ");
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
        // 끝값을 내는 계산: 근은 인수분해한 식이 경계로 내고, 근이 아닌 끝은 «n+1» 로 적는다.
        const roots = [fv(P), fv(Q)];
        const reach = (R: Region) =>
          R.flatMap(({ lo, hi }) => [
            ...(lo && !roots.includes(lo.v) ? [`$x\\ge ${lo.v - 1}+1$`] : []),
            ...(hi && !roots.includes(hi.v) ? [`$x<${hi.v - 1}+1$`] : []),
          ]).join(", ");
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
            const how = reach(W);
            return [
              [
                regionT(W),
                `등호를 거꾸로 보아 $${ft}${rs(toggle(rel))}0$을 풀고 끝의 정수 $t$를 바꾸어${how ? ` ${how}로` : ""} 잡았다.`,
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
            `$${ft}${rs(rel)}0$이므로 ${regionT(tR, "t")}이다. 이 범위의 정수 $t$는 ${intsT}인 정수이다.`,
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
      prompt: `부등식 $@$를 만족시키는 정수 $x$의 개수를 구하시오.`,
      args: [
        [2, -2, 3, "<"],
        [-1, 1, 4, "\\le"],
        [3, 2, 5, "<"],
        [1, -1, 4, "\\le"],
        [-2, 0, 3, "\\le"],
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
          slots: [text],
          answer: `$${z.length}$`,
          steps: [
            `$${sq}$이고 $(${inner})^2=|${inner}|^2$이므로 $|${inner}|=t$로 놓으면 $t\\ge 0$이고, 주어진 부등식은 $${quad(B, C, "t")}${rs(rel)}0$이다.`,
            `$${factor(p, q, "t")}${rs(rel)}0$이므로 ${regionT(tR, "t")}이다.${p < 0 ? ` 그런데 $t\\ge 0$이므로 ${regionT(tPos, "t")}이다.` : ""}`,
            `곧 ${absRegionT(tPos, `|${inner}|`)}이므로 ${regionT(xR)}이다.`,
            `이 범위의 정수 $x$는 ${listT(z)}이고, 그 개수는 $${countT(z)}$이다.`,
          ],
        };
      },
      check([t]) {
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
      prompt: `부등식 $@$를 만족시키는 $x$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
      args: [
        [-2, 2, 3, 0, "<"],
        [-1, 3, 1, 1, "<"],
        [-2, 3, 2, 4, "\\le"],
        [-1, 1, 1, 5, "<"],
        [0, 3, 1, 5, "\\le"],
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
        const steps: (string | Marked)[] = [
          `절댓값 안의 식 $${fg}=${factor(p, r)}$의 부호에 따라 범위를 나눈다. $${fg}\\ge 0$인 범위는 ${regionT(P)}이고, $${fg}<0$인 범위는 ${regionT(N)}이다.`,
          [
            `$${fg}\\ge 0$일 때 부등식은 $${fg}${rs(rel)}${g}$, 곧 $${fmg}${rs(rel)}0$이다. ${A1.text} 이 가운데 $${fg}\\ge 0$인 범위와 겹치는 부분은 ${regionT(R1)}이다.`,
            `$${fg}\\ge 0$일 때의 이차부등식은 세웠으나 그 해나 $${fg}\\ge 0$인 범위와 겹치는 부분을 바르게 구하지 못했다.`,
            `$${ng}${e}${fg}${e}${g}$로 바꾸어 푸는 경우에는 $${fg}${rs(rel)}${g}$, 곧 $${fmg}${rs(rel)}0$을 풀어 그 해를 구하면 이 기준의 점수를 준다.`,
            regionT(A1.region) !== answer
              ? `$${fg}\\ge 0$인 범위와 겹치는지 따지지 않고 ${regionT(A1.region)}를 그대로 이 범위의 해로 썼다.`
              : `$${fg}\\ge 0$인 범위를 $x\\ge ${r}$로만 보아 이 범위의 해를 ${regionT(meet(A1.region, single("\\ge", r)))}로 썼다.`,
          ],
          [
            `$${fg}<0$일 때 부등식은 $-(${fg})${rs(rel)}${g}$, 곧 $${fpg}${rs(tl)}0$이다. ${A2.text} 이 가운데 $${fg}<0$인 범위와 겹치는 부분은 ${regionT(R2)}이다.`,
            `$${fg}<0$일 때 절댓값을 벗겼으나 그 이차부등식의 해나 범위와 겹치는 부분을 바르게 구하지 못했다.`,
            `$${ng}${e}${fg}${e}${g}$로 바꾸어 푸는 경우에는 $${fg}${rs(tl)}${ng}$, 곧 $${fpg}${rs(tl)}0$을 풀어 그 해를 구하면 이 기준의 점수를 준다.`,
            `$${fg}<0$일 때에도 절댓값을 그대로 벗겨 $${fmg}${rs(rel)}0$을 다시 풀었다.`,
          ],
          [
            `두 범위에서 구한 해를 합치면 ${answer}이다.`,
            `두 범위의 해는 구했으나 합친 범위를 바르게 쓰지 못했다.`,
            `$${ng}${e}${fg}${e}${g}$로 바꾼 경우에는 두 이차부등식의 해를 둘 다 만족시키는 범위로 ${answer}을 얻으면 된다.`,
            `$${fg}<0$인 범위의 해를 빠뜨리고 ${regionT(R1)}만 답으로 썼다.`,
          ],
          `따라서 구하는 범위는 ${answer}이다.`,
        ];
        const kindOf = (s: Solved) =>
          s.kind === "all" ? "한쪽 식이 늘 성립" : "두 식 모두 인수분해";
        return {
          branch: `${A1.kind === "all" || A2.kind === "all" ? kindOf({ ...A1, kind: "all" }) : kindOf(A1)}, ${R.some((iv) => iv.lo && iv.hi && iv.lo.v === iv.hi.v) ? "한 점이 따로 듦" : strict(rel) ? "등호 없음" : "등호 있음"}`,
          slots: [text],
          answer,
          steps,
        };
      },
      check([t]) {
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
      prompt: `부등식 $@$를 만족시키는 $x$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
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
        const steps: (string | Marked)[] = [
          [
            `$${lhs}=x(${inner})$이므로 $|${lhs}|=|x||${inner}|$이고, 주어진 부등식은 $|x||${inner}|${rs(rel)}${bT}|x|$이다.`,
            `좌변을 $x(${inner})$로 인수분해했으나 절댓값을 $|x||${inner}|$로 나누어 쓰지 못했다.`,
            `양변을 제곱하여 $x^2(${inner})^2${rs(rel)}${b * b}x^2$로 놓고 $x^2$으로 묶어 같은 두 경우로 나누어도 된다.`,
            `$|${lhs}|$를 $${lhs}$로 보아 절댓값을 그냥 벗겼다.`,
          ],
          [
            zeroOK
              ? `$x=0$이면 양변이 모두 $0$이므로 부등식이 성립한다. 따라서 $x=0$은 해이다.`
              : `$x=0$이면 양변이 모두 $0$이어서 좌변이 우변보다 작지 않으므로 부등식이 성립하지 않는다. 따라서 $x=0$은 해가 아니다.`,
            `$x=0$일 때를 따로 보았으나 그때 부등식이 성립하는지를 바르게 정하지 못했다.`,
            `$x=0$을 주어진 부등식에 넣어 양변을 견주어도 된다.`,
            zeroOK
              ? `양변을 $|x|$로 나누면서 $x=0$인 경우를 빠뜨렸다.`
              : `$x=0$에서도 $|${inner}|<${b}$가 성립하므로 $x=0$도 해라고 보았다.`,
          ],
          [
            `$x\\ne 0$이면 $|x|>0$이므로 양변을 $|x|$로 나누면 $|${inner}|${rs(rel)}${b}$, 곧 $${a - b}${e}x${e}${a + b}$이다.${zeroOK ? "" : ` 이 가운데 $x\\ne 0$인 부분은 ${regionT(R)}이다.`}`,
            `양변을 $|x|$로 나누었으나 $|${inner}|${rs(rel)}${b}$를 바르게 풀지 못했다.`,
            `$|${inner}|${rs(rel)}${b}$를 $-${b}${e}${inner}${e}${b}$로 고쳐 풀어도 된다.`,
            `$|${inner}|${rs(rel)}${b}$를 $${inner}${rs(rel)}${b}$로만 풀어 $x${e}${a + b}$로 보았다.`,
          ],
          [
            `두 경우를 합치면 ${answer}이다.`,
            `두 경우의 해는 구했으나 합친 범위를 바르게 쓰지 못했다.`,
            `수직선 위에 두 경우의 해를 함께 나타내어 읽어도 된다.`,
            zeroOK
              ? `$x=0$을 빠뜨리고 ${regionT(S)}로 답했다.`
              : `$x=0$을 빼지 않고 ${regionT(S)}로 답했다.`,
          ],
          `따라서 구하는 범위는 ${answer}이다.`,
        ];
        return {
          branch: `${zeroOK ? "x=0 이 더해짐" : "x=0 이 빠짐"}, ${a > 0 ? "a 가 양수" : "a 가 음수"}`,
          slots: [text],
          answer,
          steps,
        };
      },
      check([t]) {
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
      title: "그래프로 정한 f(x)에 대하여 |f(x)|<f(x)+k 꼴 부등식의 해",
      ability: "reasoning",
      plan: "그림의 두 x절편과 y절편으로 f(x)를 정하고 f(x)≥0 일 때와 f(x)<0 일 때로 나눈다. f(x)≥0 이면 부등식은 0<k 가 되어 늘 성립하고, f(x)<0 이면 -f(x)<f(x)+k, 곧 f(x)>-k/2 를 풀어 f(x)<0 인 범위와 겹치는 부분을 구한 뒤 두 경우를 합친다.",
      why: "그래프에서 f(x)의 식을 정하는 판단과, f(x)의 부호로 나눈 두 경우 가운데 한쪽은 늘 성립함을 알아보고 다른 쪽의 해를 f(x)<0 인 범위와 겹치는 판단이 겹친다.",
      concepts: [5, 2],
      pre: [X_CUT, ABS_SPLIT, QSOLVE],
      figure: { only: "그래프가 x축과 만나는 두 점의 x좌표와 y절편" },
      prompt: `이차함수 $y=f(x)$의 그래프가 그림과 같이 $x$축과 두 점에서 만날 때, 부등식 $|f(x)|<f(x)+@$의 해는?`,
      args: [
        // 발문에 보이는 것은 k 하나이므로 k 가 문항마다 다르다(10, 16, 24, 12, 8).
        [1, 1, 7, 2, 6],
        [1, -3, 3, -1, 1],
        [-1, 1, 5, -1, 7],
        [2, -1, 3, 0, 2],
        [-1, -1, 2, -2, 3],
      ] as [a: number, p: number, r: number, s1: number, s2: number][],
      make(a: number, p: number, r: number, s1: number, s2: number) {
        const k = 2 * a * (s1 * s2 - p * r);
        need(
          k > 0 && s1 + s2 === p + r && p * r !== 0,
          "그래프와 상수가 맞지 않습니다.",
        );
        const half = k / 2;
        const c0 = a * p * r;
        const fE = expr([a, -a * (p + r), c0]);
        const fF = prodT(a, p, r);
        const gE = expr([a, -a * (p + r), c0 + half]);
        const gF = prodT(a, s1, s2);
        const pos = signed(a, F(p), F(r), "\\ge");
        const neg = signed(a, F(p), F(r), "<");
        const S = signed(a, F(s1), F(s2), ">");
        const part = meet(S, neg);
        const R = join(pos, part);
        const answer = regionT(R);
        need(answer === regionT(S), "두 경우를 합친 해가 맞지 않습니다.");
        // f(x)+k>0 (2로 나누기를 빠뜨림)의 해. 근이 유리수가 아니면 쓰지 않는다.
        const hc = c0 + k;
        const D = a * a * (p + r) ** 2 - 4 * a * hc;
        const sD = Math.round(Math.sqrt(Math.max(D, 0)));
        const H: Region | undefined =
          D < 0
            ? a > 0
              ? [{}]
              : NONE
            : sD * sD === D
              ? signed(
                  a,
                  F(a * (p + r) - sD, 2 * a),
                  F(a * (p + r) + sD, 2 * a),
                  ">",
                )
              : undefined;
        const list: [string, string][] = [
          [
            regionT(part),
            `$f(x)\\ge 0$인 범위를 빠뜨리고 $${gF}>0$과 $${fF}<0$을 둘 다 만족시키는 범위만 답으로 썼다.`,
          ],
          [
            regionT(join(pos, meet(signed(a, F(s1), F(s2), "<"), neg))),
            `$f(x)<0$일 때 $-2f(x)<${k}$의 양변을 $-2$로 나누면서 부등호의 방향을 바꾸지 않아 $${gF}<0$을 풀고, 이것을 $${fF}\\ge 0$의 해와 합쳤다.`,
          ],
          [
            regionT(signed(a, F(s1), F(s2), "\\ge")),
            `$f(x)=-${half}$인 점에서도 부등식이 성립한다고 보아 $${gF}\\ge 0$을 풀어 끝점을 포함했다.`,
          ],
          [
            regionT(pos),
            `$f(x)<0$인 범위를 빠뜨리고 $${fF}\\ge 0$의 해만 답으로 썼다.`,
          ],
          ...(H
            ? [
                [
                  regionT(join(pos, meet(H, neg))),
                  `$-2f(x)<${k}$에서 $2$로 나누는 것을 빠뜨려 $f(x)>-${k}$로 풀었다.`,
                ] as [string, string],
              ]
            : []),
          [
            "모든 실수",
            `$|f(x)|=f(x)$로 보아 $f(x)<0$인 경우를 빠뜨리고, $f(x)<f(x)+${k}$가 늘 성립한다고 보았다.`,
          ],
        ];
        return {
          branch: `${a > 0 ? "아래로 볼록" : "위로 볼록"}, ${Math.abs(a) === 1 ? "이차항의 계수가 ±1" : "이차항의 계수가 ±1 이 아님"}`,
          slots: [`${k}`],
          answer,
          figure: plotX({
            curves: [{ c: through(a, p, r), name: "y=f(x)" }],
            x: [p, r],
            y: [c0],
          }),
          steps: [
            `그림에서 $f(x)=a${facX(p)}${facX(r)}$로 놓으면 $f(0)=a\\times ${paren(-p)}\\times ${paren(-r)}=${c0}$이므로 $a=${a}$이고, $f(x)=${fF}=${fE}$이다.`,
            `$f(x)\\ge 0$, 곧 ${regionT(pos)}일 때 $|f(x)|=f(x)$이므로 부등식은 $f(x)<f(x)+${k}$, 곧 $0<${k}$이다. 이것은 늘 성립하므로 이 범위의 $x$는 모두 해이다.`,
            `$f(x)<0$, 곧 ${regionT(neg)}일 때 $|f(x)|=-f(x)$이므로 부등식은 $-f(x)<f(x)+${k}$, 곧 $f(x)>-${half}$이다. $${gE}>0$에서 $${gF}>0$이므로 ${regionT(S)}이고, 이 가운데 $f(x)<0$인 범위와 겹치는 부분은 ${regionT(part)}이다.`,
            `두 경우를 합치면 구하는 해는 ${answer}이다.`,
          ],
          wrong: texts(answer, list),
        };
      },
      check([kT], _form, _choices, g) {
        const [p, r] = g.x;
        const f = parabolaOf(p, r, only(g.y));
        const ft = write(f);
        const R = solve([`|${ft}|<${ft}+${kT}`]);
        return withGraph(
          res(writeRegion(R), realRoots(plus(f, n(Number(kT), 2)))),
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
        const cond = (j: number, must: boolean) =>
          `$t=${j}$은 부등식을 ${must ? "만족시켜야" : "만족시키지 않아야"} 한다는 조건을 빠뜨렸다.`;
        const twoT = lt
          ? `$(t${pS})^2<0$을 만족시키는 정수 $t$가 없다`
          : `부등식을 만족시키는 정수는 $t=${p}$뿐이다`;
        const sideT = up
          ? `$a<${p}$이면 부등식을 만족시키는 정수 $t$는 ${lt ? `$a<t<${p}$` : `$a\\le t\\le ${p}$`}인 정수로 모두 $${p}$ 이하이고, $a=${p}$이면 ${twoT}. 두 경우 모두 $${p}$보다 큰 정수 $${M}$이 해에 들지 않는다. 따라서 $a>${p}$이고, 부등식을 만족시키는 정수 $t$는 $${p}${tRel}t${tRel}a$인 정수이다.`
          : `$a>${p}$이면 부등식을 만족시키는 정수 $t$는 ${lt ? `$${p}<t<a$` : `$${p}\\le t\\le a$`}인 정수로 모두 $${p}$ 이상이고, $a=${p}$이면 ${twoT}. 두 경우 모두 $${p}$보다 작은 정수 $${m}$이 해에 들지 않는다. 따라서 $a<${p}$이고, 부등식을 만족시키는 정수 $t$는 $a${tRel}t${tRel}${p}$인 정수이다.`;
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
          [regionT(box(end(L, inL)), "a"), cond(jH, !up)],
          [regionT(box(undefined, end(H, !inL)), "a"), cond(jL, up)],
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
          `a+b=${a}+${paren(b)}=${a + b}`,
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
            `근과 계수의 관계에서 $${e1}+${paren(e4)}=${e1 + e4}=-a$이고 $${paren(e1)}\\times ${paren(e4)}=${e1 * e4}=${d}-b$이므로 $a=${a}$, $b=${b}$이다.`,
            `이때 $${e2}+${paren(e3)}=${e2 + e3}=-a$, $${paren(e2)}\\times ${paren(e3)}=${e2 * e3}=${d}+b$이므로 다른 두 끝도 맞는다.`,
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
      difficulty: "심화하",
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
      ],
      args: [
        [-5, 4, "<", 1],
        [-2, -8, "\\le", 0],
        [-6, 5, "\\le", 2],
        [1, -12, "<", 0],
        [-7, 10, "<", 1],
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
        const [i, j] = [
          [0, 1],
          [1, 3],
          [0, 2],
        ][form];
        const value = es[i] * es[j];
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
            `따라서 ${es.map((v, k) => `$${names[k]}=${v}$`).join(", ")}이므로 $${names[i]}${names[j]}=${paren(es[i])}\\times ${paren(es[j])}=${value}$이다.`,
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
        const [i, j] = [
          [0, 1],
          [1, 3],
          [0, 2],
        ][form];
        return res(
          n(es[i] * es[j]),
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
      prompt: `부등식 $@$를 만족시키는 $x$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
      args: [
        [1, 4, 0, 6, "\\le"],
        [1, -4, -12, 18, "<"],
        [1, -3, -10, 17, "\\ge"],
        [-1, 6, 0, -4, "\\le"],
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
        const quadC: Marked = [
          `$${A}${cmpQ}0$일 때 $|${A}|=${absQ}$이므로 좌변은 $x^2+(${A})=${qSum}$이고, 부등식은 $${quadP}${rs(rel)}0$이다. $${qF}${rs(rel)}0$이므로 ${regionT(Qreg)}이고, 이 가운데 $${A}${cmpQ}0$인 범위와 겹치는 부분은 ${regionT(quadPart)}이다.`,
          `$${A}${cmpQ}0$일 때의 이차부등식은 세웠으나 그 해나 $${A}${cmpQ}0$인 범위와 겹치는 부분을 바르게 구하지 못했다.`,
          `${altHead} $${quadP}${rs(rel)}0$을 풀어 그 해를 구하면 이 기준의 점수를 준다.`,
          `$${A}${cmpQ}0$인 범위와 겹치는지 따지지 않고 ${regionT(Qreg)}를 그대로 이 범위의 해로 썼다.`,
        ];
        const linC: Marked = [
          `$${A}${cmpL}0$일 때 $|${A}|=${absL}$이므로 좌변은 $x^2-(${A})=${lin}$이고, 부등식은 $${lin}${rs(rel)}${m}$이다. 따라서 ${regionT(Lreg)}이고, 이 가운데 $${A}${cmpL}0$인 범위와 겹치는 부분은 ${regionT(linPart)}이다.`,
          `$${A}${cmpL}0$일 때 절댓값을 벗겼으나 그 일차부등식의 해나 범위와 겹치는 부분을 바르게 구하지 못했다.`,
          `${altHead} $${lin}${rs(rel)}${m}$을 풀어 그 해를 구하면 이 기준의 점수를 준다.`,
          `$${A}${cmpL}0$일 때에도 $|${A}|=${absQ}$로 보아 $${quadP}${rs(rel)}0$을 다시 풀었다.`,
        ];
        const steps: (string | Marked)[] = [
          `절댓값 안의 식 $${A}=${factor(u, v)}$의 부호에 따라 범위를 나눈다. $${A}\\ge 0$인 범위는 ${regionT(Pos)}이고, $${A}<0$인 범위는 ${regionT(Neg)}이다.`,
          ...(s > 0 ? [quadC, linC] : [linC, quadC]),
          [
            `두 범위에서 구한 해를 합치면 ${answer}이다.`,
            `두 범위의 해는 구했으나 합친 범위를 바르게 쓰지 못했다.`,
            `두 부등식을 ${both ? "둘 다 만족시키는" : "가운데 적어도 하나를 만족시키는"} 범위로 푼 경우에는 그렇게 얻은 범위 ${answer}을 답으로 쓰면 된다.`,
            `$${A}${cmpL}0$인 범위의 해를 빠뜨리고 ${regionT(quadPart)}만 답으로 썼다.`,
          ],
          `따라서 구하는 범위는 ${answer}이다.`,
        ];
        return {
          branch: `${s > 0 ? "x^2 에 절댓값을 더함" : "x^2 에서 절댓값을 뺌"}, ${above(rel) ? "큰 쪽" : "작은 쪽"}`,
          slots: [`x^2${s > 0 ? "+" : "-"}|${A}|${rs(rel)}${m}`],
          answer,
          steps,
        };
      },
      check([t]) {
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
      prompt: `부등식 $@$를 만족시키는 $x$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
      args: [
        [-2, 2, 5, 6, "<"],
        [1, 3, 0, -7, "\\ge"],
        [-4, 2, 5, -2, ">"],
        [2, 3, -1, -18, "<"],
        [-1, 2, -1, -8, "\\le"],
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
            `${altHead} $${q1}${rs(rel)}0$을 풀어 그 해를 구하면 이 기준의 점수를 준다.`,
            `$x\\ge ${c}$인 범위와 겹치는지 따지지 않고 ${regionT(S1.region)}를 그대로 이 범위의 해로 썼다.`,
          ],
          [
            `$x<${c}$일 때 $|${lin}|=-(${lin})$이므로 부등식은 $${g}${rs(rel)}-${kT}(${lin})$, 곧 $${q2}${rs(rel)}0$이다. ${S2.text} 이 가운데 $x<${c}$인 부분은 ${regionT(P2)}이다.`,
            `$x<${c}$일 때 절댓값을 벗겼으나 그 이차부등식의 해나 범위와 겹치는 부분을 바르게 구하지 못했다.`,
            `${altHead} $${q2}${rs(rel)}0$을 풀어 그 해를 구하면 이 기준의 점수를 준다.`,
            `$x<${c}$일 때에도 $|${lin}|=${lin}$으로 보아 $${q1}${rs(rel)}0$을 다시 풀었다.`,
          ],
          [
            `두 범위에서 구한 해를 합치면 ${answer}이다.`,
            `두 범위의 해는 구했으나 합친 범위를 바르게 쓰지 못했다.`,
            `두 부등식을 ${both ? "둘 다 만족시키는" : "가운데 적어도 하나를 만족시키는"} 범위로 푼 경우에는 그렇게 얻은 범위 ${answer}을 답으로 쓰면 된다.`,
            `$x<${c}$인 범위의 해를 빠뜨리고 ${regionT(P1)}만 답으로 썼다.`,
          ],
          `따라서 구하는 범위는 ${answer}이다.`,
        ];
        return {
          branch: `${above(rel) ? "큰 쪽" : "작은 쪽"}, ${strict(rel) ? "등호 없음" : "등호 있음"}`,
          slots: [`${g}${rs(rel)}${kT}\\sqrt{${sq}}`],
          answer,
          steps,
        };
      },
      check([t]) {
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
      difficulty: "심화중",
      title: "이차식의 절댓값과 일차식의 절댓값을 견주는 부등식",
      ability: "reasoning",
      plan: "양변이 모두 0 이상이므로 양변을 제곱해도 부등호는 그대로이다. f^2-g^2=(f-g)(f+g) 로 인수분해하고, 두 인수의 부호가 같은 경우(또는 다른 경우)를 둘로 나누어 각 경우마다 두 이차부등식을 둘 다 만족시키는 범위를 구한 뒤 합친다.",
      why: "양변이 0 이상임을 확인하고 제곱하는 판단과, 곱의 부호를 두 인수의 부호가 같은지 다른지로 나누어 두 경우를 합치는 판단이 겹친다.",
      concepts: [3, 2],
      pre: [ABS_MEAN, ABS_FORM, FACTOR],
      prompt: `부등식 $@$의 해는?`,
      // f+g 가 늘 양수이면 절댓값을 그냥 벗긴 풀이가 답을 내므로, 두 인수 모두 근이 둘이다.
      args: [
        [[-2, 3], [-5, 0], ">"],
        [[-1, 4], [-6, 1], "<"],
        [[-3, 5], [-1, 1], "<"],
        [[1, 6], [-2, 3], "\\ge"],
        [[-4, 2], [0, 4], "\\le"],
      ] as [a: [number, number], b: [number, number], rel: Rel][],
      make([a1, a2]: [number, number], b: [number, number], rel: Rel) {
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
        const fm = quad(-sa, pa);
        const fp = quad(-sb, pb);
        const roots = [a1, a2, ...b].sort((u, w) => u - w);
        need(new Set(roots).size === roots.length, "근이 겹칩니다.");
        const R = chart(roots, rel);
        const answer = regionT(R);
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
        const list: [string, string][] = [
          [
            regionT(minusR),
            `양변의 절댓값을 그냥 벗겨 $${f}${rs(rel)}${g}$, 곧 $${fmF}${rs(rel)}0$만 풀어 두 인수 가운데 하나만 따졌다.`,
          ],
          [
            regionT(chart(roots, turn(rel))),
            `$(${fm})(${fp})${rs(rel)}0$에서 부등호의 방향을 거꾸로 읽어 $(${fm})(${fp})${rs(turn(rel))}0$인 범위를 모았다.`,
          ],
          [
            regionT(meet(minusR, plusR)),
            above(rel)
              ? `두 인수가 모두 양수인 경우만 보아 $${fmF}${rs(rel)}0$과 $${fpF}${rs(rel)}0$을 둘 다 만족시키는 범위만 모으고, 두 인수가 모두 음수인 경우를 빠뜨렸다.`
              : `곱이 음수이려면 두 인수가 모두 음수여야 한다고 잘못 보아 $${fmF}${rs(rel)}0$과 $${fpF}${rs(rel)}0$을 둘 다 만족시키는 범위를 모으고, 두 인수의 부호가 달라야 함을 빠뜨렸다.`,
          ],
          [
            regionT(chart(roots, toggle(rel))),
            strict(rel)
              ? `부등호에 등호가 없는데 곱이 $0$이 되는 점을 해에 포함했다.`
              : `부등호에 등호가 있는데 곱이 $0$이 되는 점을 해에서 뺐다.`,
          ],
          [
            regionT(join(minusR, plusR)),
            `두 인수 가운데 하나라도 부등식 $${fmF}${rs(rel)}0$, $${fpF}${rs(rel)}0$을 만족시키는 범위를 모두 모았다.`,
          ],
        ];
        return {
          branch: `${above(rel) ? "곱이 양수" : "곱이 음수"}, ${strict(rel) ? "등호 없음" : "등호 있음"}`,
          slots: [`|${f}|${rs(rel)}|${g}|`],
          answer,
          steps: [
            `양변이 모두 $0$ 이상이므로 양변을 제곱해도 부등호의 방향은 그대로이다. 곧 주어진 부등식은 $(${f})^2-(${g})^2${rs(rel)}0$과 같다.`,
            `$(${f})^2-(${g})^2=\\{(${f})-(${g})\\}\\{(${f})+(${g})\\}=(${fm})(${fp})$이고, $${fm}=${fmF}$, $${fp}=${fpF}$이다.`,
            ...signText,
            `따라서 두 경우를 합친 ${answer}이 구하는 해이다.`,
          ],
          wrong: texts(answer, list),
        };
      },
      check([t]) {
        const rel = relOfText(t);
        const [L, Rt] = t.split(REL);
        const f = E(L.replace(/\|/g, ""));
        const g = E(Rt.replace(/\|/g, ""));
        const R = solve([t]);
        void rel;
        return res(writeRegion(R), [
          ...realRoots(minus(f, g)),
          ...realRoots(plus(f, g)),
        ]);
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
      args: [
        [1, -2, 3],
        [2, -2, 4],
        [2, 0, 3],
        [-1, 1, 3],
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
            `근과 계수의 관계에서 두 근의 합은 $${al}+${paren(be)}=${al + be}=${s > 0 ? "-a" : "a"}$이므로 $a=${a}$이고, 두 근의 곱은 $${paren(al)}\\times ${paren(be)}=${al * be}=${prodT2}$이므로 $b=${b}$이다.`,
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
            `따라서 $a+b=${a}+${paren(b)}=${a + b}$이다.`,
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
      difficulty: "심화중",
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
      args: [
        [2, 4, 6],
        [4, 1, 3],
        [1, 3, 6],
        [-2, 3, 5],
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
      prompt: `부등식 $@$를 만족시키는 $x$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
      args: [
        [[-1, 4], [-4, 1], "\\ge"],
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
        const steps: (string | Marked)[] = [
          [
            `$${g}\\ge 0$이면 절댓값의 뜻에 따라 $|${f}|${rs(rel)}${g}$는 $${f}${rs(rel)}${g}$ 또는 $${f}${rs(lo)}-(${g})$와 같다. $${g}<0$, 곧 ${regionT(neg)}이면 $|${f}|\\ge 0>${g}$이므로 주어진 부등식은 늘 성립하고, $${f}${rs(rel)}${g}$가 아닐 때에도 $${f}${rs(toggle(lo))}${g}<0<-(${g})$이므로 $${f}${rs(lo)}-(${g})$가 되어 «$${f}${rs(rel)}${g}$ 또는 $${f}${rs(lo)}-(${g})$»도 늘 성립한다. 따라서 모든 실수 $x$에서 주어진 부등식은 $${f}${rs(rel)}${g}$ 또는 $${f}${rs(lo)}-(${g})$와 같다.`,
            `$${f}${rs(rel)}${g}$ 또는 $${f}${rs(lo)}-(${g})$로 바꾸었으나 $${g}<0$인 범위에서도 그렇게 바꿀 수 있는 까닭을 밝히지 못했다.`,
            `절댓값 안의 식의 부호에 따라 $${f}\\ge 0$인 범위와 $${f}<0$인 범위로 나누어 풀어도 된다.`,
            `$${g}\\ge 0$이어야 한다고 보아 $x$가 $${x0T}$ 이상인 범위에서만 풀었다.`,
          ],
          [
            `$${f}${rs(rel)}${g}$에서 $${fm}${rs(rel)}0$, 곧 $${factor(a1, a2)}${rs(rel)}0$이므로 ${regionT(A)}이다.`,
            `$${fm}${rs(rel)}0$은 세웠으나 그 해를 바르게 구하지 못했다.`,
            `$${f}\\ge 0$인 범위에서 $${f}${rs(rel)}${g}$를 푸는 경우에는 $${fm}${rs(rel)}0$의 해를 구하면 이 기준의 점수를 준다.`,
            `$${factor(a1, a2)}${rs(rel)}0$의 해를 두 근 사이로 보아 ${regionT(monic(a1, a2, turn(rel)))}로 썼다.`,
          ],
          [
            `$${f}${rs(lo)}-(${g})$에서 $${fp}${rs(lo)}0$, 곧 $${factor(b1, b2)}${rs(lo)}0$이므로 ${regionT(B)}이다.`,
            `$${fp}${rs(lo)}0$은 세웠으나 그 해를 바르게 구하지 못했다.`,
            `$${f}<0$인 범위에서 $-(${f})${rs(rel)}${g}$를 푸는 경우에는 $${fp}${rs(lo)}0$의 해를 구하면 이 기준의 점수를 준다.`,
            `$${f}${rs(lo)}-(${g})$를 $${f}${rs(lo)}${g}$로 써서 $${fm}${rs(lo)}0$을 풀었다.`,
          ],
          [
            `두 해를 합치면 ${answer}이다.`,
            `두 부등식의 해는 구했으나 합친 범위를 바르게 쓰지 못했다.`,
            `절댓값 안의 식의 부호로 나눈 경우에는 각 범위와 겹치는 부분을 구해 합쳐 ${answer}을 얻으면 된다.`,
            meet(A, B).length
              ? `두 해를 «또는»으로 합치지 않고 공통부분 ${regionT(meet(A, B))}만 답으로 썼다.`
              : `두 해를 «또는»으로 합치지 않고 공통부분만 남겨 해가 없다고 썼다.`,
          ],
          `따라서 구하는 범위는 ${answer}이다.`,
        ];
        return {
          branch: `${k > 0 ? "일차식의 기울기가 양수" : "일차식의 기울기가 음수"}, ${strict(rel) ? "등호 없음" : "등호 있음"}`,
          slots: [`|${f}|${rs(rel)}${g}`],
          answer,
          steps,
        };
      },
      check([t]) {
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
      title: "[x]에 대한 이차부등식의 해의 길이로 정하는 상수의 범위",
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
      text: `이차방정식 $${q}=0$의 판별식은 $D=${b * b}-${4 * c}=${D}<0$이고 이차항의 계수가 양수이므로 $${q}>0$이 모든 실수 $x$에서 성립한다. 곧 이 부등식은 ${all ? "모든 실수 $x$에서 성립한다" : "해가 없다"}.`,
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

void ordered;
void sumOf;
void squareT;
export type { Found };
