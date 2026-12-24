/**
 * HC10227 절댓값(가우스) 기호를 포함한 이차부등식.
 *
 * 중심은 절댓값이다. |x|를 한 문자로 놓거나, 절댓값 안의 식의 부호로 범위를 나누거나, |이차식|을 상수 · 일차식과
 * 견주어 이차부등식으로 바꾼다. [x](x보다 크지 않은 최대의 정수)는 발문에서 뜻을 밝히고, [x]를 한 문자로 보아
 * 이차부등식을 푼 뒤 정수의 범위를 x의 범위로 바꾸는 데까지만 쓴다. x와 [x]가 섞인 식, x-[x]는 쓰지 않는다.
 * 해의 조건 · 모든 실수에서 성립(HC10228), 제한된 범위(HC10229), 연립이차부등식의 절차(HC10230)는 핵심에 두지 않는다.
 */
import { E, minus, n, need, plus, res, same, type Sum } from "../../check";
import { spec, type HighLessonSpecs, type Marked } from "../../spec";
import { write } from "../equations/check";
import {
  integers,
  realRoots,
  sign,
  solve,
  writeRegion,
  type Region as Found,
} from "./check";
import { endsOf, factT, sumOf } from "./i26";
import {
  F,
  NONE,
  end,
  expr,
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
        [0, 6, 4, "\\le"],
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
  ],
};

void plus;
void n;
void same;
void sign;
void integers;
void ints;
void ordered;
void sumOf;
void innerOf;
void opened;
void relOfText;
void listT;
void countT;
void squareT;
void inT;
void FACTOR;
void ABS_SPLIT;
void QDISC;
export type { Found };
