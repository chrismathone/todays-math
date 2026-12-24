/**
 * 기본 · 객관식(ㄱㄴㄷ) — 실수 전체의 집합에서 실수 전체의 집합으로의 함수 셋 가운데 일대일대응인 것만 고른다.
 * 결정적인 판단: 일대일대응은 «서로 다른 x 에 서로 다른 값(일대일함수)» 과 «치역 = 공역» 을 함께 따진다.
 * 거짓 진술에는 구간별로 정의된 함수를 늘 하나 이상 넣는다 — 일대일함수이지만 치역에 빈 곳이 있는 것(일대일만 보면
 * 고른다), 치역이 실수 전체이지만 두 식의 값이 겹치는 것(치역만 보면 고른다). 그 밖의 거짓은 이차 · 절댓값 · 상수함수.
 * 참 진술은 일차함수이거나, 기울기의 부호가 같은 두 일차식이 경계에서 이어진 함수이다(구간별이면 아니라고 외우면 틀린다).
 * 발문의 식은 모두 <보기>의 진술이어서, 수를 조금 바꾸어도 꼴이 그대로이면 참 · 거짓이 그대로다(`idle`).
 */
import { need, res } from "../../check";
import { spec } from "../../spec";
import { spread } from "../../common1/grid";
import { boxed } from "../../common1/kit";
import { absText, linText, polyText, valueAt } from "./kit";

const FUNC = "h2-03-01-c1";
const RANGE = "h2-03-01-c2";

/** 구간별 함수: x≥p 에서 sr·x+cr, x<p 에서 sl·x+cl */
type Piece = [sr: number, cr: number, sl: number, cl: number, p: number];
const pieceText = ([sr, cr, sl, cl, p]: Piece) =>
  `\\begin{cases} ${linText(sr, cr)} & (x\\ge ${p}) \\\\ ${linText(sl, cl)} & (x<${p}) \\end{cases}`;
/**
 * 진술의 꼴(kind): 0 일차함수 · 1 이어진 구간별 함수(여기까지 참) · 2 빈 곳이 있는 구간별 함수 · 3 값이 겹치는 구간별
 * 함수 · 4 이차함수 · 5 절댓값이 든 함수 · 6 상수함수
 */
type Choice = { kind: number; e: string; piece?: Piece; p?: number };
/** 진술 셋 */
type A = [cs: Choice[]];

/** 인쇄된 식을 읽어 일대일함수인가 · 치역이 실수 전체인가 */
export function judge(text: string): { one: boolean; onto: boolean } {
  const t = text.trim();
  const m =
    /^\\begin\{cases\}\s*(.+?)\s*&\s*\(x\\ge (-?\d+)\)\s*\\\\\s*(.+?)\s*&\s*\(x<(-?\d+)\)\s*\\end\{cases\}$/.exec(
      t,
    );
  if (m) {
    const p = Number(m[2]);
    need(p === Number(m[4]), "경계가 다르다");
    const R = (x: number) => valueAt(m[1], x);
    const L = (x: number) => valueAt(m[3], x);
    const [sr, sl] = [R(p + 1) - R(p), L(p) - L(p - 1)];
    need(
      R(p + 2) - R(p + 1) === sr && L(p - 1) - L(p - 2) === sl,
      "일차식이 아니다",
    );
    const [r0, l0] = [R(p), L(p)];
    if (sr * sl <= 0) return { one: false, onto: false };
    const up = sr > 0;
    return { one: up ? l0 <= r0 : l0 >= r0, onto: up ? l0 >= r0 : l0 <= r0 };
  }
  // 하나의 식: −6 ~ 6 의 정수에서 차분이 모두 같으면 일차식이다(꺾이는 점 · 축은 이 안의 정수에 둔다).
  const vs = Array.from({ length: 13 }, (_, i) => valueAt(t, i - 6));
  const d1 = vs.slice(1).map((v, i) => v - vs[i]);
  if (d1.every((d) => d === d1[0])) {
    const one = d1[0] !== 0;
    return { one, onto: one };
  }
  return { one: new Set(vs).size === vs.length, onto: false };
}

/** 구간별 함수의 경계에서 두 식의 값(오른쪽 r0 · 왼쪽 l0) */
const edge = ([sr, cr, sl, cl, p]: Piece) =>
  [sr * p + cr, sl * p + cl] as const;

/** 진술 셋의 꼴. 참이 하나 또는 둘이고, 거짓에 구간별 함수(2 · 3)가 하나 이상 있다. */
const PATTERNS = [
  [0, 2, 3],
  [2, 1, 4],
  [3, 5, 1],
  [1, 0, 2],
  [2, 3, 0],
  [6, 1, 3],
  [0, 3, 1],
  [4, 2, 1],
  [3, 0, 5],
  [1, 2, 0],
  [2, 6, 1],
  [5, 0, 3],
];

function* candidates(): Generator<A> {
  const pool = new Map<number, Choice[]>();
  const put = (c: Choice) => pool.set(c.kind, [...(pool.get(c.kind) ?? []), c]);
  for (const a of [2, 3, -2, -3, -1])
    for (const b of [-4, -3, -2, -1, 1, 2, 3, 4])
      put({ kind: 0, e: linText(a, b) });
  for (const kind of [1, 2, 3])
    for (const p of [-1, 1, 2])
      for (const [sr, sl] of [
        [1, 2],
        [2, 1],
        [3, 1],
        [1, 3],
        [-1, -2],
        [-2, -1],
        [-1, -3],
        [-3, -1],
      ])
        for (const cr of [-3, -2, -1, 1, 2, 3])
          for (const g of kind === 1 ? [0] : [1, 2, 3]) {
            const r0 = sr * p + cr;
            const up = sr > 0;
            // 빈 곳(2): 증가이면 l0<r0, 감소이면 l0>r0. 겹침(3): 그 반대. 이어짐(1): l0=r0.
            const l0 = kind === 1 ? r0 : (kind === 2) === up ? r0 - g : r0 + g;
            const cl = l0 - sl * p;
            if (!cl || Math.abs(cl) > 6) continue;
            const piece: Piece = [sr, cr, sl, cl, p];
            put({ kind, e: pieceText(piece), piece });
          }
  for (const a of [1, -1, 2])
    for (const p of [-2, -1, 1, 2])
      for (const q of [-3, -1, 2, 3])
        put({ kind: 4, e: polyText([a, -2 * a * p, a * p * p + q]), p });
  for (const k of [1, -1, 2])
    for (const p of [-2, -1, 1, 2])
      for (const q of [-2, 1, 3]) put({ kind: 5, e: absText(k, p, q), p });
  for (const c of [-2, 1, 3, 4]) put({ kind: 6, e: `${c}` });
  for (let i = 0; i < 600; i++) {
    const pattern = PATTERNS[i % PATTERNS.length]!;
    const cs = pattern.map(
      (k, j) => spread(pool.get(k)!, `h2-0302-kind-${i}-${j}`)[0]!,
    );
    yield [cs];
  }
}

/** 구간별 함수의 «빈 곳» · «겹침» 의 범위 글 */
function between(piece: Piece) {
  const [r0, l0] = edge(piece);
  const [lo, hi] = [Math.min(r0, l0), Math.max(r0, l0)];
  return piece[0] > 0 ? `${lo}\\le y<${hi}` : `${lo}<y\\le ${hi}`;
}
const L = ["ㄱ", "ㄴ", "ㄷ"];
/** 진술의 풀이 한 줄 */
function say(c: Choice, i: number): string {
  if (c.kind === 0)
    return `${L[i]}. $f(x)=${c.e}$는 기울기가 $0$이 아닌 일차함수이므로 서로 다른 $x$에 서로 다른 값이 대응하고 치역이 실수 전체이다. 일대일대응이다.`;
  if (c.piece) {
    const [sr, cr, sl, cl, p] = c.piece;
    const [r0, l0] = edge(c.piece);
    const up = sr > 0;
    const head = `${L[i]}. $x\\ge ${p}$에서 $f(x)=${linText(sr, cr)}$, $x<${p}$에서 $f(x)=${linText(sl, cl)}$는 기울기가 모두 ${up ? "양수" : "음수"}이다.`;
    if (c.kind === 1)
      return `${head} $x=${p}$에서 두 식의 값이 모두 $${r0}$이므로 $x$의 값이 커지면 $f(x)$의 값은 빈 곳 없이 ${up ? "커진다" : "작아진다"}. 일대일대응이다.`;
    const right = `$x\\ge ${p}$일 때 $f(x)${up ? "\\ge" : "\\le"} ${r0}$이고 $x<${p}$일 때 $f(x)${up ? "<" : ">"}${l0}$`;
    if (c.kind === 2)
      return `${head} ${right}이므로 서로 다른 $x$에 서로 다른 값이 대응하지만 $${between(c.piece)}$인 $y$는 함숫값이 아니어서 치역이 실수 전체가 아니다.`;
    return `${head} ${right}이므로 치역은 실수 전체이지만 $${between(c.piece)}$인 $y$에는 두 식에서 $x$가 하나씩 대응하여 일대일함수가 아니다.`;
  }
  if (c.kind === 6)
    return `${L[i]}. $f(x)=${c.e}$는 상수함수이므로 모든 실수 $x$에 같은 값이 대응하여 일대일함수가 아니다.`;
  const p = c.p!;
  return `${L[i]}. $f(x)=${c.e}$에서 $f(${p - 1})=f(${p + 1})=${valueAt(c.e, p + 1)}$이므로 서로 다른 두 수에 같은 함숫값이 대응하여 일대일함수가 아니다.`;
}
/** 그 진술을 잘못 판단한 까닭 */
function slip(c: Choice, i: number): string {
  switch (c.kind) {
    case 0:
      return `${L[i]}의 일차함수는 기울기가 $0$이 아니어서 일대일대응인데 이를 빠뜨렸다.`;
    case 1:
      return `${L[i]}처럼 구간별로 정의된 함수는 일대일대응이 될 수 없다고 보았다. 두 식의 값이 경계에서 이어진다.`;
    case 2:
      return `${L[i]}에서 서로 다른 $x$에 서로 다른 값이 대응하는 것만 보고 치역에 빈 곳이 있음을 보지 않았다.`;
    case 3:
      return `${L[i]}에서 치역이 실수 전체인 것만 보고 두 식의 값이 겹치는 것을 보지 않았다.`;
    default:
      return `${L[i]}에서 서로 다른 두 수에 같은 함숫값이 대응하는지 확인하지 않았다.`;
  }
}

export const kindChoice = spec<A>({
  key: "bijection-on-reals-statements",
  format: "객관식",
  difficulty: "기본",
  title: "실수 전체에서 실수 전체로의 일대일대응인 함수 고르기",
  ability: "understanding",
  plan: "진술마다 서로 다른 x 에 서로 다른 값이 대응하는지와 치역이 실수 전체인지를 함께 따진다.",
  why: "일대일함수이면서 치역이 공역과 같아야 일대일대응이다. 구간별로 정의된 함수는 두 식의 값이 경계에서 이어지는지에 따라 빈 곳이 생기거나 값이 겹친다.",
  concepts: [1, 2],
  pre: [FUNC, RANGE],
  idle: {
    slots: [0, 1, 2],
    why: "<보기>의 세 식은 저마다 꼴(일차 · 이어진 구간별 · 빈 곳이나 겹침이 있는 구간별 · 이차 · 절댓값 · 상수)로 참 · 거짓이 정해진다. 수를 조금 바꾸어도 꼴이 그대로이면 판단이 그대로다.",
  },
  bundle: "판별(식 · 그래프 · 유한)",
  prompt:
    "<보기>의 함수 가운데 실수 전체의 집합에서 실수 전체의 집합으로의 일대일대응인 것만을 있는 대로 고른 것은?\n\n<보기>\nㄱ. $f(x)=@$\nㄴ. $f(x)=@$\nㄷ. $f(x)=@$",
  args: [],
  more: {
    domain:
      "참은 일차함수 또는 기울기의 부호가 같은 두 일차식이 이어진 구간별 함수, 거짓은 빈 곳 · 겹침이 있는 구간별 함수와 이차함수 · 절댓값 · 상수함수",
    when: "참인 진술이 하나 또는 둘이고, 거짓 진술에 구간별로 정의된 함수가 하나 이상 있다. 세 식이 서로 다르다.",
    branch: "참인 진술이 하나 / 둘",
    load: "식의 계수의 절댓값 6 이하",
    each: candidates,
    test: (cs) => new Set(cs.map((c) => c.e)).size !== 3 && "같은 식",
    twin: (cs) => cs.map((c) => c.e).join("|"),
    // 진술의 꼴과 구간별 함수의 증감 방향이 같으면 수만 바꾼 같은 문항이다.
    same: (cs) => [
      `h2f2:kind:${cs.map((c) => (c.piece ? `${c.kind}${Math.sign(c.piece[0])}` : `${c.kind}`)).join("|")}`,
    ],
    count: 10,
    audit: (cs) => {
      for (const [i, c] of cs.entries()) {
        const j = judge(c.e);
        const want = c.kind <= 1;
        if (j.one && j.onto) {
          if (!want) return `${i + 1}째 진술이 참이 됨`;
        } else if (want) return `${i + 1}째 진술이 거짓이 됨`;
        if (c.kind === 2 && !(j.one && !j.onto))
          return "빈 곳이 있는 진술이 아님";
        if (c.kind === 3 && !(j.onto && !j.one)) return "겹치는 진술이 아님";
      }
      return false;
    },
  },
  make(cs) {
    const ok = cs.map((c) => c.kind <= 1);
    const { answer, wrong } = boxed(ok, [
      slip(cs[0]!, 0),
      slip(cs[1]!, 1),
      slip(cs[2]!, 2),
    ]);
    return {
      branch:
        ok.filter(Boolean).length === 1 ? "참인 진술이 하나" : "참인 진술이 둘",
      slots: cs.map((c) => c.e),
      answer,
      steps: [
        `실수 전체의 집합에서 실수 전체의 집합으로의 함수가 일대일대응이려면 서로 다른 두 실수에 서로 다른 함숫값이 대응하고, 치역이 실수 전체이어야 한다.`,
        ...cs.map(say),
        `따라서 일대일대응인 것은 ${answer}이다.`,
      ],
      wrong,
    };
  },
  check(slots) {
    // 인쇄된 세 식을 읽어 일대일함수이면서 치역이 실수 전체인 것을 고른다.
    need(slots.length === 3, "식이 셋이 아니다");
    const ok = slots.map((e) => {
      const j = judge(String(e));
      return j.one && j.onto;
    });
    const answer = L.filter((_, i) => ok[i]).join(", ");
    need(answer.length > 0, "옳은 것이 없다");
    return res(answer, []);
  },
});
