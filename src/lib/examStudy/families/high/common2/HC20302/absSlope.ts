/**
 * 응용 · 객관식(통합 — HC10207 절댓값 · HC10223 연립일차부등식) — 절댓값이 든 일차식
 * f(x)=A(a)|x−p|+X(a)x+c 가 실수 전체에서 실수 전체로의 일대일대응이 되도록 하는 a 의 값의 범위.
 * 결정적인 판단: x=p 의 양쪽에서 f 는 기울기 X+A · X−A 인 두 직선이고 x=p 에서 이어진다. 일대일대응이려면 두 기울기의
 * 부호가 같아야 하고(0 이면 안 된다), «모두 양수» · «모두 음수» 의 두 경우를 푼다.
 * 갈래(재검토 4 — 함수의 배수 · a 의 평행이동과 배수로 같은 것은 한 판단으로 친다):
 *  - 대칭 · 안쪽: A=ma, X=b → |a|<|b|/m        - 대칭 · 바깥: A=k, X=ma → |a|>k/m
 *  - 옮긴 안쪽: A=a+s, X=b → 가운데가 −s        - 두 계수에 함께 · 바깥 2: 기울기의 a 의 계수의 비 1/3 · 1/5
 *  - 두 계수에 함께 · 안쪽: |X 의 a 계수|<|A 의 a 계수|   - 두 계수에 함께 · 바깥: 반대
 *  - 한쪽 기울기가 상수: |X 의 a 계수|=|A 의 a 계수| → 범위가 한쪽으로 열린다
 * 오답은 모두 같은 두 기울기에서 잘못 푼 범위다: 끝값을 넣음 · 부호가 다를 조건 · 곱이 0 이하 · 한 경우만 · 한 기울기만 · a 를 양수로만.
 */
import { need, res } from "../../check";
import { spec } from "../../spec";
import { fracText, pinned, steady } from "./kit";

const FUNC = "h2-03-01-c1";
const ABS = "h1-02-07-c1";
const SYSTEM = "h1-02-23-c4";

/** 갈래, 절댓값의 계수 αa+β, x 의 계수 γa+δ, 꺾인 점 p, 상수 c */
type A = [
  kind: number,
  al: number,
  be: number,
  ga: number,
  de: number,
  p: number,
  c: number,
];
const KINDS = [
  "대칭 · 안쪽",
  "대칭 · 바깥",
  "옮긴 안쪽",
  "두 계수에 함께 · 바깥(비가 다름)",
  "두 계수에 함께 · 안쪽",
  "두 계수에 함께 · 바깥",
  "한쪽 기울기가 상수",
] as const;
/** a 의 일차식 ua+w 의 글(괄호 없이): 2a-3, -a+1, 4, a */
function lin(u: number, w: number) {
  if (!u) return `${w}`;
  const ua = u === 1 ? "a" : u === -1 ? "-a" : `${u}a`;
  return w ? `${ua}${w > 0 ? "+" : "-"}${Math.abs(w)}` : ua;
}
/** 절댓값 앞의 계수 — 두 항이면 괄호 */
const absCoef = (u: number, w: number) =>
  u && w ? `(${lin(u, w)})` : u === 1 && !w ? "a" : lin(u, w);
const absPart = (p: number) => `|x${p > 0 ? "-" : "+"}${Math.abs(p)}|`;
/** x 의 항(앞에 부호) */
function xTerm(u: number, w: number) {
  if (u && w) return `+(${lin(u, w)})x`;
  const t = lin(u, w);
  const body =
    t === "1"
      ? "x"
      : t === "-1"
        ? "-x"
        : t === "a"
          ? "ax"
          : t === "-a"
            ? "-ax"
            : `${t}x`;
  return body.startsWith("-") ? body : `+${body}`;
}
const tailC = (c: number) => (c > 0 ? `+${c}` : `${c}`);
function parts(...[, al, be, ga, de, p, c]: A): string[] {
  return [absCoef(al, be), absPart(p), xTerm(ga, de), tailC(c)];
}
/** 두 기울기 [x≥p 에서, x<p 에서] = [X+A, X−A] 의 (a 의 계수, 상수) */
const slopes = (al: number, be: number, ga: number, de: number) =>
  [
    [ga + al, de + be],
    [ga - al, de - be],
  ] as const;

/** a 에 대한 조건을 범위의 글로 — 경계(기울기가 0 이 되는 a)로 나눈 조각마다 판정해 만든다. 글로 못 쓰면 null */
type Cond = (a: number) => boolean;
function rangeText(
  cond: Cond,
  bounds: readonly [number, number][],
): string | null {
  const pts = [
    ...new Map(bounds.map(([n, d]) => [n / d, fracText(n, d)])).entries(),
  ].sort((x, y) => x[0] - y[0]);
  if (!pts.length) return null;
  const [v, t] = [pts.map((x) => x[0]), pts.map((x) => x[1])];
  const left = cond(v[0]! - 1);
  const right = cond(v[v.length - 1]! + 1);
  const at = v.map((x) => cond(x));
  const mid = v.length === 2 ? cond((v[0]! + v[1]!) / 2) : null;
  const lt = (inc: boolean) => (inc ? "\\le " : "<");
  const gt = (inc: boolean) => (inc ? "\\ge " : ">");
  if (v.length === 1) {
    if (left && !right) return `a${lt(at[0]!)}${t[0]}`;
    if (!left && right) return `a${gt(at[0]!)}${t[0]}`;
    return null;
  }
  // 조각의 판정 [왼쪽, 첫 경계, 가운데, 둘째 경계, 오른쪽] 이 글로 쓸 수 있는 꼴일 때만 쓴다.
  const [a0, a1] = [at[0]!, at[1]!];
  if (!left && mid && !right) return `${t[0]}${lt(a0)}a${lt(a1)}${t[1]}`;
  if (left && !mid && right)
    return `a${lt(a0)}${t[0]}$ 또는 $a${gt(a1)}${t[1]}`;
  if (left && a0 && mid && !right) return `a${lt(a1)}${t[1]}`;
  if (!left && mid && a1 && right) return `a${gt(a0)}${t[0]}`;
  if (left && !mid && !a1 && !right) return `a${lt(a0)}${t[0]}`;
  if (!left && !a0 && !mid && right) return `a${gt(a1)}${t[1]}`;
  return null;
}
/** 정답과 오답의 범위(글 · 판정 · 까닭) */
function ranges(al: number, be: number, ga: number, de: number) {
  const [[u1, w1], [u2, w2]] = slopes(al, be, ga, de);
  const L1 = (a: number) => u1 * a + w1;
  const L2 = (a: number) => u2 * a + w2;
  const bounds = (
    [
      [u1, w1],
      [u2, w2],
    ] as const
  )
    .filter(([u]) => u)
    .map(([u, w]) => [-w, u] as [number, number]);
  const make = (cond: Cond) => ({ text: rangeText(cond, bounds), has: cond });
  const right = make((a) => L1(a) * L2(a) > 0);
  const wrong: [ReturnType<typeof make>, string][] = [
    [
      make((a) => L1(a) * L2(a) >= 0),
      "기울기가 $0$이 되는 끝값까지 넣었다. 그때는 한 범위에서 함숫값이 하나뿐이다.",
    ],
    [
      make((a) => L1(a) * L2(a) < 0),
      "두 기울기의 부호가 서로 다를 조건을 풀었다.",
    ],
    [
      make((a) => L1(a) * L2(a) <= 0),
      "두 기울기의 곱이 $0$ 이하일 조건을 풀었다.",
    ],
    [
      make((a) => L1(a) > 0 && L2(a) > 0),
      "두 기울기가 모두 양수인 경우만 풀고 모두 음수인 경우를 빠뜨렸다.",
    ],
    [
      make((a) => L1(a) < 0 && L2(a) < 0),
      "두 기울기가 모두 음수인 경우만 풀고 모두 양수인 경우를 빠뜨렸다.",
    ],
    [
      make((a) => L1(a) > 0),
      "꺾인 점 오른쪽의 기울기가 양수일 조건만 보고 왼쪽 기울기를 보지 않았다.",
    ],
    [
      make((a) => L2(a) > 0),
      "꺾인 점 왼쪽의 기울기가 양수일 조건만 보고 오른쪽 기울기를 보지 않았다.",
    ],
    [
      make((a) => a > 0 && L1(a) * L2(a) > 0),
      "$a$를 양수로만 보아 $a\\le 0$인 경우를 빠뜨렸다.",
    ],
  ];
  return { right, wrong, L1, L2 };
}
/** 판정을 a=−12 ~ 12 의 0.125 간격으로 견준다 — 경계는 분모가 4 이하인 분수뿐이다. */
const grid = Array.from({ length: 193 }, (_, i) => -12 + i / 8);
const sameSet = (f: Cond, g: Cond) => grid.every((a) => f(a) === g(a));
/** 정답과 다른 오답 넷(글이 있고 서로 다른 것, 앞의 것이 먼저) */
function picks(al: number, be: number, ga: number, de: number) {
  const { right, wrong } = ranges(al, be, ga, de);
  const out: [string, string][] = [];
  const seen: Cond[] = [right.has];
  for (const [w, why] of wrong) {
    if (!w.text || seen.some((s) => sameSet(s, w.has))) continue;
    seen.push(w.has);
    out.push([w.text, why]);
  }
  return out.slice(0, 4);
}
/** 보기의 글을 읽어 a 의 판정으로 — check 가 쓴다 */
function readRange(text: string): Cond {
  const num = (s: string) => {
    const m = /^(-?)\\frac\{(\d+)\}\{(\d+)\}$/.exec(s);
    if (m) return (m[1] ? -1 : 1) * (Number(m[2]) / Number(m[3]));
    if (/^-?\d+$/.test(s)) return Number(s);
    throw Error(`수를 읽지 못했다: ${s}`);
  };
  const t = text
    .trim()
    .replace(/^\$|\$$/g, "")
    .trim();
  let m: RegExpExecArray | null;
  if (!t.includes("또는") && (m = /^(.+?)(<|\\le )a(<|\\le )(.+)$/.exec(t))) {
    const [lo, hi] = [num(m[1]!.trim()), num(m[4]!.trim())];
    const [l, h] = [m[2] === "<", m[3] === "<"];
    return (a) => (l ? a > lo : a >= lo) && (h ? a < hi : a <= hi);
  }
  if ((m = /^a(<|\\le )(.+?)\$ 또는 \$a(>|\\ge )(.+)$/.exec(t))) {
    const [lo, hi] = [num(m[2]!.trim()), num(m[4]!.trim())];
    const [l, h] = [m[1] === "<", m[3] === ">"];
    return (a) => (l ? a < lo : a <= lo) || (h ? a > hi : a >= hi);
  }
  if ((m = /^a(<|>|\\le |\\ge )(.+)$/.exec(t))) {
    const v = num(m[2]!.trim());
    const op = m[1]!;
    return op === "<"
      ? (a) => a < v
      : op === ">"
        ? (a) => a > v
        : op === "\\le "
          ? (a) => a <= v
          : (a) => a >= v;
  }
  throw Error(`범위를 읽지 못했다: ${t}`);
}
/** a 의 일차식 글(괄호를 벗김)의 (계수, 상수) */
function readLin(s: string): [number, number] {
  const body = s.replace(/^\((.*)\)$/, "$1");
  const list = [...body.matchAll(/([+-]?)(\d*)(a?)/g)].filter(
    (t) => t[0] !== "",
  );
  need(
    list.map((t) => t[0]).join("") === body && list.length > 0,
    `식을 읽지 못했다: ${s}`,
  );
  let [u, w] = [0, 0];
  for (const [, sg, d, a] of list) {
    need(!!d || !!a, `식을 읽지 못했다: ${s}`);
    const v = (sg === "-" ? -1 : 1) * (d ? Number(d) : 1);
    if (a) u += v;
    else w += v;
  }
  return [u, w];
}
/** 인쇄된 칸에서 두 기울기의 판정 */
function readSlopes(
  slots: readonly string[],
): [(a: number) => number, (a: number) => number] {
  // 칸을 이어 붙인 식 전체를 읽는다 — 다시 읽을 때 칸의 경계가 «+» 의 앞뒤로 갈릴 수 있다.
  // 절댓값 안(꺾인 점)과 상수항은 기울기를 바꾸지 않는다.
  const t = slots.map((s) => String(s).trim()).join("");
  const m =
    /^(\([^)]*\)|[^|]*)\|x[+-]\d+\|([+-])(\([^)]*\)|[^x]*)x[+-]\d+$/.exec(t);
  need(!!m, `식을 읽지 못했다: ${t}`);
  const [al, be] = readLin(m![1]!);
  const sg = m![2] === "-" ? -1 : 1;
  const inner = m![3] === "" ? "1" : m![3]!;
  const [g0, d0] = readLin(inner);
  const [ga, de] = [sg * g0, sg * d0];
  return [(a) => (ga + al) * a + de + be, (a) => (ga - al) * a + de - be];
}
/** 칸에서 다시 구한 정답의 글 */
function solveText(slots: readonly string[]) {
  const [f1, f2] = readSlopes(slots);
  // 기울기의 계수 · 상수를 되읽어 경계를 만든다.
  const u1 = f1(1) - f1(0);
  const u2 = f2(1) - f2(0);
  const bounds = (
    [
      [u1, f1(0)],
      [u2, f2(0)],
    ] as const
  )
    .filter(([u]) => u)
    .map(([u, w]) => [-w, u] as [number, number]);
  const text = rangeText((a) => f1(a) * f2(a) > 0, bounds);
  need(!!text, "범위를 글로 쓰지 못했다");
  return text!;
}

/** 갈래마다의 후보 */
function candidates(): A[] {
  const out: A[] = [];
  const ps = [1, -1, 2, -2, 3, -3];
  const cs = [-4, -3, -2, -1, 1, 2, 3, 4];
  const push = (
    kind: number,
    al: number,
    be: number,
    ga: number,
    de: number,
  ) => {
    for (const p of ps)
      for (const c of cs) out.push([kind, al, be, ga, de, p, c]);
  };
  // 옛 두 갈래는 옛 차례(꺾인 점 · 상수로 섞던 차례)를 따른다.
  for (const m of [1, 2])
    for (const b of [1, 2, 3, 4, 5, -1, -2, -3, -4, -5])
      if (!(m === 2 && b % 2 === 0)) push(0, m, 0, 0, b);
  for (const m of [1, 2])
    for (const k of [2, 3, 4, 5])
      if (!(m === 2 && k % 2 === 0)) push(1, 0, k, m, 0);
  for (const s of [-1, 2, 1, -2, 3])
    for (const b of [3, -2, 4, -3, 5]) push(2, 1, s, 0, b);
  // 재검토 4(둘째): «옮긴 바깥»(k|x−p|+(a+s)x+c)은 a → a−s 로 «대칭 바깥» 과 같은 문항이 되었다 — 두 계수에 a 가 함께
  // 들고 두 기울기의 a 의 계수의 비가 «두 계수에 함께 · 바깥» 갈래(1/2)와 다른 꼴(1/3 · 1/5)로 바꾼다.
  for (const [al, be, ga, de] of [
    [1, 2, 2, -1],
    [2, 1, 3, -2],
    [1, 3, 2, 4],
    [1, -2, 2, 3],
  ])
    push(3, al!, be!, ga!, de!);
  for (const [al, be, ga, de] of [
    [2, 1, 1, 3],
    [3, -2, 1, 4],
    [2, -3, -1, 2],
    [3, 1, 2, -3],
  ])
    push(4, al!, be!, ga!, de!);
  for (const [al, be, ga, de] of [
    [1, 2, 2, -1],
    [1, -3, 3, 2],
    [2, 1, 3, -2],
    [1, 3, 2, 4],
  ])
    push(5, al!, be!, ga!, de!);
  for (const [al, be, ga, de] of [
    [1, 2, 1, -3],
    [1, -2, -1, 3],
    [2, 1, 2, -3],
  ])
    push(6, al!, be!, ga!, de!);
  // 꺾인 점 · 상수로 섞는다(옛 거름 차례와 같은 셈).
  return out.sort(
    (x, y) =>
      ((x[5] * 7 + x[6] * 3 + x[4]) % 5) - ((y[5] * 7 + y[6] * 3 + y[4]) % 5),
  );
}

export const absSlope = spec<A>({
  key: "absolute-linear-bijection-range",
  format: "객관식",
  difficulty: "응용",
  title: "절댓값이 든 일차식이 일대일대응이 되는 a 의 값의 범위",
  ability: "reasoning",
  plan: "x=p 를 기준으로 절댓값을 풀어 두 직선의 기울기를 a 로 나타내고, 두 기울기가 모두 양수 · 모두 음수인 경우의 연립부등식을 푼다.",
  why: "절댓값이 든 일차식의 그래프는 꺾인 점에서 이어진 두 직선이다. 일대일대응이려면 꺾인 점 양쪽의 기울기의 부호가 같아야 한다.",
  concepts: [2, 5],
  pre: [FUNC, ABS, SYSTEM],
  bundle: "조각마다 단조 + 이음매",
  idle: {
    slots: [1, 3],
    why: "꺾인 점과 상수항은 그래프를 옮길 뿐 두 기울기를 바꾸지 않는다 — 이것이 묻는 판단(기울기의 부호만 본다)이다. 꺾인 점이나 상수항을 기울기에 넣은 풀이는 오답이 되도록 기울기의 계수와 겹치지 않게 고른다.",
  },
  prompt:
    "함수 $f(x)=@@@@$가 실수 전체의 집합에서 실수 전체의 집합으로의 일대일대응이 되도록 하는 상수 $a$의 값의 범위는?",
  args: [],
  more: {
    domain:
      "절댓값의 계수 αa+β · x 의 계수 γa+δ(계수 −3 ~ 5). 꺾인 점 −3 ~ 3(0 아님), 상수 −4 ~ 4(0 아님) — 둘 다 기울기의 계수와 크기가 다르다",
    when: "두 기울기가 0 이 되는 a 가 서로 다르고, 정답과 다른 오답이 넷 있다. 배수 · a 의 평행이동으로 같은 판단은 하나만 둔다.",
    branch: "답이 유계인 한 구간 / 두 범위 / 한쪽으로 열린 범위",
    load: "경계의 절댓값 6 이하",
    // 3b13bc954 재검토를 지난 다섯 문항은 글자까지 그대로 둔다(`pinned`). 40번(옮긴 바깥)은 두 계수에 a 가 함께 든
    // (2a+1)|x−1|+(3a−2)x−4 로 바꿨다(재검토 4 — 넷째 줄). 이 유형의 보기는 수가 아니어서 정답의 자리가 조건의 차례로
    // 정해지므로(`answerAt`), 바꾼 문항을 40번의 자리에 두어 나머지 문항의 차례를 그대로 둔다.
    each: () =>
      pinned(candidates(), [
        "[0,1,0,0,1,-2,-2]",
        "[1,0,2,1,0,-1,-4]",
        "[2,1,-1,0,4,-1,-2]",
        "[3,2,1,3,-2,1,-4]",
        "[4,3,1,2,-3,-1,-1]",
        "[5,1,-3,3,2,1,-4]",
      ]),
    test: (_kind, al, be, ga, de, p, c) => {
      const [[u1, w1], [u2, w2]] = slopes(al, be, ga, de);
      const coefNums = [al, be, ga, de].map(Math.abs).filter((v) => v > 1);
      const { right } = ranges(al, be, ga, de);
      const bnds = [u1 ? -w1 / u1 : null, u2 ? -w2 / u2 : null].filter(
        (v): v is number => v !== null,
      );
      const s = parts(_kind, al, be, ga, de, p, c);
      return (
        (!right.text && "범위를 글로 못 씀") ||
        (new Set(bnds).size !== bnds.length && "두 경계가 같음") ||
        (bnds.some((v) => Math.abs(v) > 6) && "경계가 큼") ||
        (picks(al, be, ga, de).length < 4 && "서로 다른 오답이 넷 미만") ||
        // 꺾인 점이나 상수항의 크기가 기울기의 계수와 같으면, 그 수를 기울기로 잘못 읽어도 같은 범위가 나온다.
        ([Math.abs(p), Math.abs(c)].some(
          (v) => coefNums.includes(v) || bnds.map(Math.abs).includes(v),
        ) &&
          "꺾인 점 · 상수항이 기울기의 계수와 같음") ||
        // 계수 자리(idle 이 아닌 0 · 2)의 수 하나를 바꾸어도 범위가 같으면 그 수는 답을 정하지 않는다.
        (steady([s[0]!, s[2]!], ([a0, x0]) =>
          solveText([a0!, s[1]!, x0!, s[3]!]),
        ) &&
          "계수 하나를 바꾸어도 답이 같음")
      );
    },
    twin: (...a) => a.join("|"),
    // 함수의 배수 · a 의 평행이동과 배수 · x → −x 로 같은 판단은 한 문항(재검토 4) — 갈래 하나에 하나만 둔다.
    same: (kind) => [`h2f2:abs-slope:${kind}`],
    count: 10,
    // 이 유형이 묶음에 더하는 판단 — 두 기울기의 부호가 같음 — 을 거꾸로 세운 범위
    drop: (_kind, al, be, ga, de) =>
      `$${ranges(al, be, ga, de).wrong[1]![0].text}$`,
    audit: (kind, al, be, ga, de, p, c) => {
      // 인쇄될 식을 다시 읽어, 그 두 기울기로 판정한 범위가 정답의 글과 같고 오답 넷이 모두 다른지 본다.
      const s = parts(kind, al, be, ga, de, p, c);
      const [f1, f2] = readSlopes(s);
      const { right } = ranges(al, be, ga, de);
      if (solveText(s) !== right.text) return "다시 푼 범위가 다름";
      if (!sameSet(right.has, (a) => f1(a) * f2(a) > 0))
        return "정답 범위가 어긋남";
      for (const [w] of picks(al, be, ga, de))
        if (sameSet(readRange(w), right.has)) return `오답 ${w} 이 정답과 같음`;
      return false;
    },
  },
  make(kind, al, be, ga, de, p, c) {
    const { right } = ranges(al, be, ga, de);
    const [[u1, w1], [u2, w2]] = slopes(al, be, ga, de);
    const [s1, s2] = [lin(u1, w1), lin(u2, w2)];
    const ineq = (u: number, w: number, positive: boolean) => {
      if (!u) return null;
      const bound = fracText(-w, u);
      return `a${u > 0 === positive ? ">" : "<"}${bound}`;
    };
    const s1v = (a: number) => u1 * a + w1;
    const s2v = (a: number) => u2 * a + w2;
    const caseText = (positive: boolean) => {
      const word = positive ? "양수" : "음수";
      const op = positive ? ">" : "<";
      const head = `두 기울기가 모두 ${word}이면 $${s1}${op}0$, $${s2}${op}0$`;
      // 상수인 기울기가 그 부호가 아니면 바로 없다.
      const fixed = (
        [
          [u1, w1],
          [u2, w2],
        ] as const
      ).find(([u, w]) => !u && (positive ? !(w > 0) : !(w < 0)));
      if (fixed)
        return `${head}인데 기울기 $${fixed[1]}$이 ${word}가 아니므로 이런 $a$는 없다.`;
      const conds = [ineq(u1, w1, positive), ineq(u2, w2, positive)].filter(
        (t): t is string => !!t,
      );
      const set = (a: number) =>
        positive ? s1v(a) > 0 && s2v(a) > 0 : s1v(a) < 0 && s2v(a) < 0;
      const said = conds.map((x) => `$${x}$`).join(", ");
      if (grid.every((a) => !set(a)))
        return `${head}에서 ${said}이고, 이를 함께 만족시키는 $a$는 없다.`;
      const t = rangeText(
        set,
        (
          [
            [u1, w1],
            [u2, w2],
          ] as const
        )
          .filter(([u]) => u)
          .map(([u, w]) => [-w, u] as [number, number]),
      );
      return conds.length > 1
        ? `${head}에서 ${said}이므로 $${t}$이다.`
        : `${head}에서 $${t}$이다.`;
    };
    const pp = `x${p > 0 ? "-" : "+"}${Math.abs(p)}`;
    const kindRange = right.text!.includes("또는")
      ? "두 범위"
      : /^a[<>\\]/.test(right.text!)
        ? "한쪽으로 열린 범위"
        : "유계인 한 구간";
    return {
      branch: `답이 ${kindRange}`,
      slots: parts(kind, al, be, ga, de, p, c),
      answer: `$${right.text}$`,
      steps: [
        `$x\\ge ${p}$일 때 $${absPart(p)}=${pp}$이고, $x<${p}$일 때 $${absPart(p)}=-(${pp})$이다. 따라서 $y=f(x)$의 그래프는 $x=${p}$에서 이어진 두 직선이고, 기울기는 $x\\ge ${p}$에서 $${s1}$, $x<${p}$에서 $${s2}$이다.`,
        `일대일대응이려면 두 기울기의 부호가 같아야 한다. 한쪽이 $0$이면 그 범위에서 함숫값이 하나뿐이고, 부호가 다르면 같은 함숫값이 두 번 나온다.`,
        caseText(true),
        caseText(false),
        `따라서 구하는 범위는 $${right.text}$이다.`,
      ],
      wrong: picks(al, be, ga, de).map(([w, why]) => [`$${w}$`, why] as const),
    };
  },
  check(slots, _form, choices) {
    // 인쇄된 식에서 두 기울기를 a 로 읽고, 부호가 같은 a 의 모임과 같은 보기를 고른다.
    const [f1, f2] = readSlopes(slots.map(String));
    const truth = (a: number) => f1(a) * f2(a) > 0;
    const ok = choices.filter((c) => sameSet(readRange(c), truth));
    need(ok.length === 1, `맞는 보기가 ${ok.length}개`);
    return res(ok[0]!, []);
  },
});
