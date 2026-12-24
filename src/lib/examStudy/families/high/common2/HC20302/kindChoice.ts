/**
 * 응용 · 객관식(ㄱㄴㄷ) — 실수 전체의 집합에서 실수 전체의 집합으로의 함수 셋 가운데 일대일대응인 것만 고른다.
 * 결정적인 판단: 일대일대응은 «서로 다른 x 에 서로 다른 값(일대일함수)» 과 «치역 = 공역» 을 함께 따진다.
 * 거짓 진술에는 구간별로 정의된 함수를 늘 하나 이상 넣는다 — 일대일함수이지만 치역에 빈 곳이 있는 것(일대일만 보면
 * 고른다), 치역이 실수 전체이지만 두 식의 값이 겹치는 것(치역만 보면 고른다), 경계의 값은 같지만 두 기울기의 부호가
 * 다른 것(경계의 이어짐만 보면 고른다). 그 밖의 거짓은 이차 · 절댓값 · 상수함수.
 * 참 진술은 일차함수이거나, 기울기의 부호가 같은 두 일차식이 경계에서 이어진 함수이다(구간별이면 아니라고 외우면 틀린다).
 * 오답은 잘못 아는 학생이 그 잘못을 세 진술에 모두 적용한 결과이고, 설명은 정답과 다른 진술을 빠짐없이 적는다(`explained`).
 * 발문의 식은 모두 <보기>의 진술이어서, 수를 조금 바꾸어도 꼴이 그대로이면 참 · 거짓이 그대로다(`idle`).
 */
import { need, res } from "../../check";
import { spec } from "../../spec";
import { spread } from "../../common1/grid";
import {
  absText,
  explained,
  explainedFault,
  gcd,
  linText,
  pinned,
  polyText,
  seedOf,
  valueAt,
  type Student,
} from "./kit";

/**
 * 3b13bc954 재검토를 지난 문항의 조건(함수 셋의 식을 « ; »로 이은 글) — 글자까지 그대로 둔다(`pinned`). 50번
 * (x−2 · −x+3 · −3x−2 의 짝)은 43번과 세 함수의 짝이 같아(꼴만 같은 세 함수) 빼고, 두 함수가 다른 문항으로 바꿨다(맨 끝 줄).
 */
const KEEP = [
  "\\begin{cases} -x-1 & (x\\ge -1) \\\\ -3x-3 & (x<-1) \\end{cases} ; \\begin{cases} 2x-3 & (x\\ge 1) \\\\ x-3 & (x<1) \\end{cases} ; \\begin{cases} x+2 & (x\\ge -1) \\\\ -2x-1 & (x<-1) \\end{cases}",
  "\\begin{cases} 2x-1 & (x\\ge 2) \\\\ x-1 & (x<2) \\end{cases} ; \\begin{cases} -2x+3 & (x\\ge 2) \\\\ x-3 & (x<2) \\end{cases} ; -x+3",
  "\\begin{cases} -2x+1 & (x\\ge 2) \\\\ -x+1 & (x<2) \\end{cases} ; \\begin{cases} -x+2 & (x\\ge 2) \\\\ 3x-6 & (x<2) \\end{cases} ; \\begin{cases} -x+3 & (x\\ge -1) \\\\ -2x+2 & (x<-1) \\end{cases}",
  "\\begin{cases} -3x+1 & (x\\ge 2) \\\\ -x-2 & (x<2) \\end{cases} ; -3x-1 ; \\begin{cases} 2x-2 & (x\\ge 1) \\\\ -x+1 & (x<1) \\end{cases}",
  "\\begin{cases} 3x-2 & (x\\ge 1) \\\\ -x+2 & (x<1) \\end{cases} ; -2x-2 ; \\begin{cases} x-2 & (x\\ge 1) \\\\ 3x-2 & (x<1) \\end{cases}",
  "\\begin{cases} -x+1 & (x\\ge -1) \\\\ -2x-3 & (x<-1) \\end{cases} ; \\begin{cases} -3x+1 & (x\\ge 1) \\\\ -x-1 & (x<1) \\end{cases} ; \\begin{cases} 3x+2 & (x\\ge -1) \\\\ -x-2 & (x<-1) \\end{cases}",
  "-x+3 ; \\begin{cases} 3x+2 & (x\\ge 1) \\\\ -x+6 & (x<1) \\end{cases} ; \\begin{cases} 3x+2 & (x\\ge 1) \\\\ x+3 & (x<1) \\end{cases}",
  "\\begin{cases} -x-1 & (x\\ge 1) \\\\ -3x+1 & (x<1) \\end{cases} ; \\begin{cases} -x-1 & (x\\ge 1) \\\\ 2x-4 & (x<1) \\end{cases} ; \\begin{cases} -x-3 & (x\\ge 2) \\\\ -2x-3 & (x<2) \\end{cases}",
  // 50번을 바꾼 문항 — 정답 ③ 은 그대로(이 유형의 정답 번호 고르기를 흐트리지 않게).
  "\\begin{cases} x-2 & (x\\ge 1) \\\\ -2x+1 & (x<1) \\end{cases} ; \\begin{cases} x+2 & (x\\ge 1) \\\\ 2x+4 & (x<1) \\end{cases} ; \\begin{cases} -2x+2 & (x\\ge -1) \\\\ -x+3 & (x<-1) \\end{cases}",
];
const keyOf = (a: A) => a[0].map((c) => c.e).join(" ; ");

const FUNC = "h2-03-01-c1";
const RANGE = "h2-03-01-c2";

/** 구간별 함수: x≥p 에서 sr·x+cr, x<p 에서 sl·x+cl */
type Piece = [sr: number, cr: number, sl: number, cl: number, p: number];
const pieceText = ([sr, cr, sl, cl, p]: Piece) =>
  `\\begin{cases} ${linText(sr, cr)} & (x\\ge ${p}) \\\\ ${linText(sl, cl)} & (x<${p}) \\end{cases}`;
/**
 * 진술의 꼴(kind): 0 일차함수 · 1 이어진 구간별 함수(여기까지 참) · 2 빈 곳이 있는 구간별 함수 · 3 값이 겹치는 구간별
 * 함수 · 4 이차함수 · 5 절댓값이 든 함수 · 6 상수함수 · 7 경계의 값은 같고 기울기의 부호가 다른 구간별 함수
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

/**
 * 진술 셋의 꼴(재검토 5): 문항마다 «기울기의 부호만 보는 학생» 을 거르는 함수(2 빈 곳 · 3 겹침 — 부호는 같지만 이어지지
 * 않는다)와 «경계의 이어짐만 보는 학생» 을 거르는 함수(7 — 이어지지만 부호가 다르다)를 함께 둔다. 나머지 하나는 참
 * (0 일차함수 · 1 이어진 구간별 함수)이고, 그 자리를 문항마다 돌린다.
 */
const PATTERNS = (() => {
  const out: number[][] = [];
  const orders = [
    [0, 1, 2],
    [1, 2, 0],
    [2, 0, 1],
    [0, 2, 1],
    [1, 0, 2],
    [2, 1, 0],
  ];
  for (const order of orders)
    for (const [t, f] of [
      [1, 3],
      [0, 2],
      [1, 2],
      [0, 3],
    ]) {
      const kinds = [t!, f!, 7];
      out.push(order.map((i) => kinds[i]!));
    }
  return out;
})();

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
  // 경계의 값은 같고 기울기의 부호가 다른 것(꺾인 그래프) — 치역이 반직선이고 같은 값이 두 번 나온다.
  for (const p of [-1, 1, 2])
    for (const [sr, sl] of [
      [2, -1],
      [1, -2],
      [-2, 1],
      [-1, 2],
      [3, -1],
      [-1, 3],
      [1, -3],
      [-3, 1],
    ])
      for (const cr of [-3, -2, -1, 1, 2, 3]) {
        const cl = sr * p + cr - sl * p;
        if (!cl || Math.abs(cl) > 6) continue;
        const piece: Piece = [sr, cr, sl, cl, p];
        put({ kind: 7, e: pieceText(piece), piece });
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
  if (c.kind === 7) {
    const [sr, cr, sl, cl, p] = c.piece!;
    const [r0] = edge(c.piece!);
    // x=p+|sl| 와 x=p−|sr| 에서 값이 같다(두 쪽으로 같은 만큼 오르거나 내린다).
    const [x1, x2] = [p + Math.abs(sl), p - Math.abs(sr)];
    const v = sr * x1 + cr;
    return `${L[i]}. $x\\ge ${p}$에서 $f(x)=${linText(sr, cr)}$, $x<${p}$에서 $f(x)=${linText(sl, cl)}$는 $x=${p}$에서 두 식의 값이 모두 $${r0}$이어서 이어지지만 기울기의 부호가 다르다. $f(${x1})=f(${x2})=${v}$이므로 일대일함수가 아니다.`;
  }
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
/** 진술이 감소하는 함수인가(일차함수 · 기울기의 부호가 같은 구간별 함수) */
const falling = (c: Choice) =>
  c.piece
    ? c.piece[0] < 0 && c.piece[2] < 0
    : c.kind === 0 && valueAt(c.e, 1) < valueAt(c.e, 0);
const isPiece = (c: Choice) => !!c.piece;
const truth = (c: Choice) => c.kind <= 1;
/**
 * 잘못 아는 학생들 — 잘못 하나 또는 둘을 세 진술에 똑같이 적용한다. 넣는 잘못(일대일만 · 치역만 · 경계의 이어짐만 ·
 * 함수이면 다)과 빼는 잘못(구간별은 안 된다 · 감소하면 안 된다).
 */
function students(cs: readonly Choice[]): Student[] {
  const oneOnly = (c: Choice) => [0, 1, 2].includes(c.kind);
  const ontoOnly = (c: Choice) => [0, 1, 3].includes(c.kind);
  const joinOnly = (c: Choice) =>
    isPiece(c) ? [1, 7].includes(c.kind) : truth(c);
  const add: Record<string, [(c: Choice) => boolean, string]> = {
    one: [
      oneOnly,
      "@은 서로 다른 $x$에 서로 다른 값이 대응하는 것만 보고 치역에 빈 곳이 있음을 보지 않아 넣었다.",
    ],
    onto: [
      ontoOnly,
      "@은 치역이 실수 전체인 것만 보고 같은 함숫값이 두 번 나오는 것을 보지 않아 넣었다.",
    ],
    join: [
      joinOnly,
      "@은 경계에서 두 식의 값이 같은 것만 보고 두 기울기의 부호가 다른 것을 보지 않아 넣었다.",
    ],
    all: [
      () => true,
      "@은 $x$마다 함숫값이 하나씩 정해지기만 하면 일대일대응이라고 보아 넣었다.",
    ],
  };
  const cut: Record<string, [(c: Choice) => boolean, string]> = {
    piece: [
      isPiece,
      "@처럼 구간별로 정의된 함수는 일대일대응이 될 수 없다고 보아 뺐다.",
    ],
    fall: [falling, "@은 감소하는 함수이므로 일대일대응이 아니라고 보아 뺐다."],
  };
  const make = (adds: string[], cuts: string[]): Student => ({
    sees: (i) => {
      const c = cs[i]!;
      if (cuts.some((k) => cut[k]![0](c))) return false;
      return truth(c) || adds.some((k) => add[k]![0](c));
    },
    because: (i, took) => {
      const c = cs[i]!;
      if (took) return add[adds.find((k) => add[k]![0](c))!]![1];
      return cut[cuts.find((k) => cut[k]![0](c))!]![1];
    },
  });
  return [
    make(["one"], []),
    make(["onto"], []),
    make(["join"], []),
    make([], ["piece"]),
    make([], ["fall"]),
    make(["one", "onto"], []),
    make(["one", "join"], []),
    make(["onto", "join"], []),
    make(["one"], ["fall"]),
    make(["onto"], ["fall"]),
    make(["join"], ["fall"]),
    make(["all"], []),
  ];
}

export const kindChoice = spec<A>({
  key: "bijection-on-reals-statements",
  format: "객관식",
  difficulty: "응용",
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
      "참은 일차함수 또는 기울기의 부호가 같은 두 일차식이 이어진 구간별 함수, 거짓은 빈 곳 · 겹침이 있거나 경계의 값은 같지만 기울기의 부호가 다른 구간별 함수와 이차함수 · 절댓값 · 상수함수",
    when: "참인 진술이 하나이고, 거짓 진술에 «부호는 같지만 이어지지 않는» 구간별 함수와 «이어지지만 부호가 다른» 구간별 함수가 하나씩 있어 기울기의 부호만 · 이음매만 본 학생이 모두 틀린다. 세 식이 서로 다르고, 잘못 아는 학생의 판단으로 설명되는 오답이 넷 이상이다.",
    branch: "참인 진술이 일차함수 / 이어진 구간별 함수",
    load: "식의 계수의 절댓값 6 이하",
    each: () => pinned(candidates(), KEEP, keyOf),
    test: (cs) => {
      if (new Set(cs.map((c) => c.e)).size !== 3) return "같은 식";
      // 기울기의 부호만 보는 학생(구간별은 부호가 같으면 참) · 경계의 이어짐만 보는 학생이 모두 틀려야 한다(재검토 5).
      const pick = (f: (c: Choice) => boolean) => cs.map(f).join("");
      const right = pick(truth);
      const slopeOnly = (c: Choice) =>
        c.piece ? c.piece[0] * c.piece[2] > 0 : truth(c);
      const seamOnly = (c: Choice) =>
        c.piece ? edge(c.piece)[0] === edge(c.piece)[1] : truth(c);
      if (pick(slopeOnly) === right) return "기울기의 부호만 보아도 정답";
      if (pick(seamOnly) === right) return "이음매만 보아도 정답";
      const { answer, wrong } = explained(
        cs.map(truth),
        students(cs),
        seedOf(cs.map((c) => c.e).join("|")),
      );
      return explainedFault(answer, wrong);
    },
    twin: (cs) => cs.map((c) => c.e).join("|"),
    // 진술의 꼴과 증감 방향이 같으면 수만 바꾼 같은 문항이다. 진술의 차례 · 위아래 뒤집기(모든 방향이 함께 바뀜) ·
    // 평행이동 · 일차함수의 기울기 크기는 보지 않는다(재검토 2).
    same: (cs) => {
      const dir = (c: Choice) =>
        c.piece
          ? Math.sign(c.piece[0])
          : c.kind === 0
            ? Math.sign(valueAt(c.e, 1) - valueAt(c.e, 0))
            : 0;
      const form = (s: number) =>
        cs
          .map((c) => `${c.kind}${dir(c) * s}`)
          .sort()
          .join("|");
      // 재검토 2(둘째): 함수마다 «따로» 옮기고 뒤집어 맞춘 꼴의 차례 없는 묶음 — 한 함수는 위아래로, 다른 함수는 좌우로
      // 뒤집어 같아지는 두 문항(43 · 50)을 위의 열쇠(모두 함께 뒤집음)는 못 본다. 구간별 함수는 (오른쪽 기울기, 왼쪽
      // 기울기, 경계의 왼쪽 값 − 오른쪽 값)을 위아래 · 좌우로 뒤집은 넷 가운데 하나로, 함수 전체의 배수는 최대공약수로
      // 나누어 맞춘다. 나머지 함수는 꼴만 본다.
      const one = (c: Choice) => {
        if (!c.piece)
          return ["lin", "", "", "", "quad", "abs", "const"][c.kind]!;
        const [sr, , sl] = c.piece;
        const [r0, l0] = edge(c.piece);
        const g = l0 - r0;
        const d = gcd(gcd(Math.abs(sr), Math.abs(sl)), Math.abs(g)) || 1;
        const forms = [
          [sr, sl, g],
          [-sr, -sl, -g],
          [-sl, -sr, -g],
          [sl, sr, g],
        ].map((t) => t.map((v) => v / d).join(","));
        return `piece:${forms.sort()[0]}`;
      };
      return [
        `h2f2:kind:${[form(1), form(-1)].sort()[0]}`,
        `h2f2:kind-each:${cs.map(one).sort().join("|")}`,
      ];
    },
    count: 10,
    audit: (cs) => {
      for (const [i, c] of cs.entries()) {
        const j = judge(c.e);
        const want = truth(c);
        if (j.one && j.onto) {
          if (!want) return `${i + 1}째 진술이 참이 됨`;
        } else if (want) return `${i + 1}째 진술이 거짓이 됨`;
        if (c.kind === 2 && !(j.one && !j.onto))
          return "빈 곳이 있는 진술이 아님";
        if (c.kind === 3 && !(j.onto && !j.one)) return "겹치는 진술이 아님";
        if (c.kind === 7) {
          const [r0, l0] = edge(c.piece!);
          if (r0 !== l0 || c.piece![0] * c.piece![2] >= 0)
            return "꺾인 진술이 아님";
        }
      }
      return false;
    },
  },
  make(cs) {
    const ok = cs.map(truth);
    const { answer, wrong } = explained(
      ok,
      students(cs),
      seedOf(cs.map((c) => c.e).join("|")),
    );
    return {
      branch: cs.some((c) => c.kind === 1)
        ? "참인 진술이 이어진 구간별 함수"
        : "참인 진술이 일차함수",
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
