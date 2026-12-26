/**
 * HC20206 H5 — 조건식을 법칙으로 정리해 포함관계를 얻고, 구간의 끝의 등호를 따져 정수 k 의 개수 구하기(심화하 단답형 · 묶음 D).
 *
 * 판단 둘: ① 조건식을 정리해 B⊂A 인지 A⊂B 인지 읽는다(관계 고르기의 조건식). ② 두 구간의 끝을 견주되, 끝이 같을 때 포함되는지는
 * 두 부등호(≤ · <)로 정해진다 — 들어가야 할 쪽이 끝을 품고 담는 쪽이 끝을 빼면 같을 수 없다. 포함의 방향을 거꾸로 읽은 풀이와
 * 끝의 등호를 따지지 않은 풀이(`drop`)는 다른 개수가 된다.
 *
 * 같은 문항: 평행이동 · 좌우 뒤집기로 같아지는 배치 — 열쇠는 관계 · A 의 길이 · B 의 길이 · 끝의 부등호(뒤집기를 정규화).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { chainEnd, chainSteps, holds, parse, shapeKey, span, tex } from "./alg";
import { BA_EXTRA } from "./hidden-relation-letter";
import { ROWS, onlyRel, slipKeeps } from "./hidden-relation-pick";

/**
 * [조건식의 차례, α, A 의 길이, B 의 c, 부등호 묶음(비트 0 A 왼쪽 · 1 A 오른쪽 · 2 B 왼쪽 · 3 B 오른쪽 — 1 이면 <), m]
 * — B 의 오른쪽 끝은 mk+c. m=1 이면 정수 k(B 의 길이 c), m=2 이면 자연수 k(B 의 길이 k+c 가 k 에 따라 바뀐다 — fix206a 8).
 */
type Args = [
  row: number,
  lo: number,
  len: number,
  w: number,
  flags: number,
  m: number,
];
/** 정리하면 포함관계가 되고, 정리하다 잘못 하나를 써도 같은 관계가 되지는 않는 조건식(fix206a 4) */
const IROWS = [...ROWS, ...BA_EXTRA].filter((r) => {
  const rel = onlyRel(r[0][0], parse(r[1]));
  return (rel === "AB" || rel === "BA") && !slipKeeps(r);
});
const relOf = (row: number) =>
  onlyRel(IROWS[row]![0][0], parse(IROWS[row]![1])) as "AB" | "BA";
const SIGN = ["\\le ", "<"] as const;
const open = (flags: number, bit: number) => ((flags >> bit) & 1) === 1;
type Iv = { l: number; r: number; lo: boolean; ro: boolean };
const inIv = (x: number, v: Iv) =>
  (v.lo ? x > v.l : x >= v.l) && (v.ro ? x < v.r : x <= v.r);
/** 작은 구간 s 가 큰 구간 b 에 들어가는가 — 끝이 같을 때는 s 가 끝을 빼거나 b 가 끝을 품어야 한다 */
const within = (s: Iv, b: Iv, strict = true) =>
  (s.l > b.l || (s.l === b.l && (!strict || s.lo || !b.lo))) &&
  (s.r < b.r || (s.r === b.r && (!strict || s.ro || !b.ro)));
const ivs = (
  lo: number,
  len: number,
  w: number,
  flags: number,
  k: number,
  m = 1,
) => ({
  A: { l: lo, r: lo + len, lo: open(flags, 0), ro: open(flags, 1) },
  B: { l: k, r: m * k + w, lo: open(flags, 2), ro: open(flags, 3) },
});
/** k 를 보는 범위 — m=2 는 자연수 k(k ≥ 1 이면 B 가 비지 않는다) */
const RANGE = (lo: number, len: number, w: number, m = 1) =>
  m === 1 ? span(lo - w - 2, lo + len + 2) : span(1, Math.max(1, lo + len + 2));
/** 끝이 같을 때의 판단 — 0 바르게 · 1 늘 같아도 됨 · 2 늘 같을 수 없음 */
const within3 = (s: Iv, b: Iv, how: number) =>
  how === 2 ? s.l > b.l && s.r < b.r : within(s, b, how === 0);
function countOf(
  rel: "AB" | "BA",
  lo: number,
  len: number,
  w: number,
  flags: number,
  strict: boolean | 2 = true,
  m = 1,
) {
  const how = strict === 2 ? 2 : strict ? 0 : 1;
  return RANGE(lo, len, w, m).filter((k) => {
    const { A, B } = ivs(lo, len, w, flags, k, m);
    return rel === "BA" ? within3(B, A, how) : within3(A, B, how);
  });
}
/**
 * 판단의 열쇠 — 끝마다 «같아도 되는가»(들어가는 쪽이 끝을 빼거나 담는 쪽이 끝을 품음)만 남기고, 좌우 뒤집기를 정규화한다.
 * 부등호가 달라도 끝마다 같은 판단이면 같은 문항이다.
 */
function eqKey(rel: "AB" | "BA", flags: number) {
  const o = (b: number) => open(flags, b);
  const can = (inner: boolean, outer: boolean) => (inner || !outer ? 1 : 0);
  const [l, r] =
    rel === "BA"
      ? [can(o(2), o(0)), can(o(3), o(1))]
      : [can(o(0), o(2)), can(o(1), o(3))];
  return `${Math.min(l, r)}${Math.max(l, r)}`;
}

export const intervalInclusionByLaw = spec<Args>({
  key: "interval-inclusion-by-law",
  format: "단답형",
  difficulty: "심화하",
  title: "조건식을 정리한 포함관계와 구간의 끝의 등호로 정수 k 의 개수 구하기",
  ability: "problem_solving",
  plan: "조건식을 법칙으로 정리해 B⊂A 인지 A⊂B 인지 얻는다. 들어가는 구간의 두 끝이 담는 구간의 두 끝 안쪽에 있어야 하고, 끝이 같을 때는 두 부등호로 같아도 되는지 따져 k 의 범위를 정한다.",
  why: "조건 해석이 둘이다 — 조건식을 정리해야 포함의 방향이 드러나고, 구간의 끝이 같을 때 포함되는지를 두 부등호로 따져야 k 의 범위의 등호가 정해진다.",
  concepts: [2, 3, 4, 8],
  pre: [],
  bundle: "D",
  // 틀 = (m − 1) × 16 + 부등호 묶음
  prompt: [1, 2].flatMap((m) =>
    span(0, 15).map(
      (f) =>
        `실수 전체의 집합 $U$의 두 부분집합 $A=\\{x\\mid @${SIGN[(f >> 0) & 1]}x${SIGN[(f >> 1) & 1]}@\\}$, $B=\\{x\\mid k${SIGN[(f >> 2) & 1]}x${SIGN[(f >> 3) & 1]}${m === 1 ? "k+@" : `${m}k`}\\}$에 대하여 $@=@$를 만족시키는 ${m === 1 ? "정수" : "자연수"} $k$의 개수를 구하시오.`,
    ),
  ),
  args: [],
  more: {
    domain:
      "정리하면 포함관계가 되는 조건식(잘못 하나로 같은 관계가 되는 것은 뺀다) × A 의 왼쪽 끝 −3 ~ 3 · 길이 3 ~ 9 × B 의 오른쪽 끝 k+c(정수 k) · 2k+c(자연수 k) × 끝의 부등호 열여섯",
    when: "개수가 1 ~ 9 이고, 포함의 방향을 거꾸로 읽은 풀이, 끝마다 늘 같아도 된다고 본 풀이, 끝마다 늘 같을 수 없다고 본 풀이의 개수가 정답과 다르다.",
    branch: "B 의 길이가 정해짐 / B 의 길이가 k 에 따라 바뀜",
    load: "k 는 A 의 끝에서 B 의 길이만큼 떨어진 범위만 본다",
    each: () => {
      const out: Args[] = [];
      let s = 0;
      for (const len of [3, 4, 5, 6, 7, 8, 9])
        for (const w of [1, 2, 3, 5, 7, 8, 10, 11])
          for (const flags of [1, 2, 4, 8, 5, 10, 6, 9, 3, 12]) {
            const row = (s * 13 + (s >> 3)) % IROWS.length;
            out.push([row, -3 + (s % 7), len, w, flags, 1]);
            // m=2 는 c 가 없다 — w 자리에 0
            out.push([(row + 1) % IROWS.length, 1 + (s % 6), len, 0, flags, 2]);
            s += 1;
          }
      return out;
    },
    test: (row, lo, len, w, flags, m) => {
      if (!IROWS[row]) return "조건식이 없다";
      const rel = relOf(row);
      const n = countOf(rel, lo, len, w, flags, true, m).length;
      if (n < 1 || n > 9) return "개수가 범위 밖";
      if (
        countOf(rel === "AB" ? "BA" : "AB", lo, len, w, flags, true, m)
          .length === n
      )
        return "거꾸로 읽어도 같은 개수";
      if (countOf(rel, lo, len, w, flags, false, m).length === n)
        return "끝의 등호를 따지지 않아도 같은 개수";
      // 인쇄된 수(A 의 두 끝 · c)를 하나 1 늘리면 개수가 바뀐다 — m=2 는 홀짝으로 같은 개수가 될 수 있다
      if (
        [
          [lo + 1, len - 1, w],
          [lo, len + 1, w],
          ...(m === 1 ? [[lo, len, w + 1]] : []),
        ].some(
          ([a, b, c]) =>
            b! > 0 && countOf(rel, a!, b!, c!, flags, true, m).length === n,
        )
      )
        return "인쇄된 수 하나를 늘려도 같은 개수";
      // fix206a 8: 두 끝을 모두 «같을 수 없음»으로 본 풀이(등호를 모두 뺀 것)가 정답이면 등호를 살피지 않아도 맞는다
      return (
        countOf(rel, lo, len, w, flags, 2, m).length === n &&
        "끝마다 같을 수 없다고 보아도 같은 개수"
      );
    },
    count: 10,
    twin: (row, lo, len, w, flags, m) =>
      `iil:${relOf(row)}:${m}:${m === 1 ? len : `${lo}:${len}`}:${w}:${eqKey(relOf(row), flags)}`,
    same: (row, lo, len, w, flags, m) => [
      `iil:${shapeKey(IROWS[row]![0][0])}=${IROWS[row]![1]}:${m}:${m === 1 ? len : `${lo}:${len}`}:${w}:${eqKey(relOf(row), flags)}`,
    ],
    drop: (row, lo, len, w, flags, m) =>
      countOf(relOf(row), lo, len, w, flags, false, m).length,
  },
  make(row, lo, len, w, flags, m) {
    const [c, rhs, mean] = IROWS[row]!;
    const rel = relOf(row);
    const hi = lo + len;
    const ks = countOf(rel, lo, len, w, flags, true, m);
    const mk = m === 1 ? "k" : `${m}k`;
    const kind = m === 1 ? "정수" : "자연수";
    const [first, last] = [ks[0]!, ks[ks.length - 1]!];
    const [aLo, aRo, bLo, bRo] = [0, 1, 2, 3].map((b) => open(flags, b));
    // 끝이 같을 때 포함되는가 — 들어가는 쪽이 끝을 품고 담는 쪽이 끝을 빼면 안 된다
    const ok = (inner: boolean, outer: boolean) => inner || !outer;
    const signL =
      rel === "BA"
        ? ok(bLo, aLo)
          ? "\\ge "
          : ">"
        : ok(aLo, bLo)
          ? "\\le "
          : "<";
    const signR =
      rel === "BA"
        ? ok(bRo, aRo)
          ? "\\le "
          : "<"
        : ok(aRo, bRo)
          ? "\\ge "
          : ">";
    const eqWhy = (
      end: string,
      inner: string,
      outer: string,
      innerOpen: boolean,
      outerOpen: boolean,
    ) =>
      innerOpen
        ? `${end}이 같아도 그 끝은 ${inner}에 들지 않으므로 등호가 성립해도 된다.`
        : !outerOpen
          ? `${end}이 같을 때 그 끝은 ${outer}에도 들므로 등호가 성립해도 된다.`
          : `${end}이 같으면 그 끝이 ${inner}에는 들고 ${outer}에는 들지 않으므로 같을 수 없다.`;
    const endR =
      m === 1
        ? `$${mk}+${w}${signR}${hi}$, $${mk}${signR}${hi - w}$`
        : `$${mk}${signR}${hi}$`;
    const lines =
      rel === "BA"
        ? [
            `$B\\subset A$이려면 $B$의 왼쪽 끝이 $A$의 왼쪽 끝보다 왼쪽에 있지 않아야 한다. ${eqWhy("왼쪽 끝", "$B$", "$A$", bLo, aLo)} 곧 $k${signL}${lo}$이다.`,
            `또 $B$의 오른쪽 끝이 $A$의 오른쪽 끝보다 오른쪽에 있지 않아야 한다. ${eqWhy("오른쪽 끝", "$B$", "$A$", bRo, aRo)} 곧 ${endR}이다.`,
          ]
        : [
            `$A\\subset B$이려면 $B$의 왼쪽 끝이 $A$의 왼쪽 끝보다 오른쪽에 있지 않아야 한다. ${eqWhy("왼쪽 끝", "$A$", "$B$", aLo, bLo)} 곧 $k${signL}${lo}$이다.`,
            `또 $B$의 오른쪽 끝이 $A$의 오른쪽 끝보다 왼쪽에 있지 않아야 한다. ${eqWhy("오른쪽 끝", "$A$", "$B$", aRo, bRo)} 곧 ${endR}이다.`,
          ];
    return {
      branch: m === 1 ? "B 의 길이가 정해짐" : "B 의 길이가 k 에 따라 바뀜",
      form: (m - 1) * 16 + flags,
      slots: m === 1 ? [lo, hi, w, tex(c[0]), rhs] : [lo, hi, tex(c[0]), rhs],
      answer: `$${ks.length}$`,
      steps: [
        ...chainSteps(c),
        `그러므로 조건은 $${tex(chainEnd(c))}=${rhs}$이다. ${mean}. 곧 $${rel === "BA" ? "B\\subset A" : "A\\subset B"}$이다.`,
        ...lines,
        ks.length === 1
          ? `따라서 ${kind} $k$는 $${first}$ 하나이고, 그 개수는 $1$이다.`
          : `따라서 ${kind} $k$는 $${first}$부터 $${last}$까지이고, 그 개수는 $${ks.length}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [M, F] = [Math.floor(form / 16) + 1, form % 16];
    // m=2 의 틀에는 c 가 없다
    const [lo, hi, w, l, r] =
      M === 1 ? slots : [slots[0], slots[1], "0", slots[2], slots[3]];
    const [LO, HI, W] = [lo, hi, w].map((v) => int(v!)) as [
      number,
      number,
      number,
    ];
    need(
      HI > LO && W >= (M === 1 ? 1 : 0) && form >= 0 && form < 32,
      "수가 범위 밖입니다.",
    );
    const [L, R] = [parse(String(l)), parse(String(r))];
    // 다른 길: k 마다(m=2 는 자연수), 끝이 모두 정수이므로 반정수 간격의 점에서 원소마다 칸을 정해 조건식의 양변을 견준다.
    const pts = span(2 * (LO - W - 3), 2 * (2 * HI + W + 8)).map((t) => t / 2);
    const ks = (
      M === 1 ? span(LO - W - 2, HI + 2) : span(1, Math.max(1, HI + 2))
    ).filter((k) => {
      const { A, B } = ivs(LO, HI - LO, W, F, k, M);
      return pts.every((x) => {
        const cell = (inIv(x, A) ? 1 : 0) | (inIv(x, B) ? 2 : 0);
        return holds(L, cell) === holds(R, cell);
      });
    });
    need(ks.length > 0);
    return res(ks.length, [ks.length]);
  },
});
