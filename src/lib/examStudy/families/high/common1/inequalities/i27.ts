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
  plus,
  put,
  res,
  same,
  times,
  type Sum,
} from "../../check";
import { spec, type HighLessonSpecs, type Marked } from "../../spec";
import { write } from "../equations/check";
import {
  inside as inRegion,
  integers,
  realRoots,
  sign,
  solve,
  writeRegion,
  type Region as Found,
} from "./check";
import { coeffs, endsOf, factT, qT, signed, sumOf } from "./i26";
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
  ],
};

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
