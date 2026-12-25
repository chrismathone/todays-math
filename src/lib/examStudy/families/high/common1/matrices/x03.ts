/**
 * HC10403 행렬의 곱셈 — 확장 판(공통수학1 3만 문항 계획 3절). 공개한 `m03a` · `m03b` · `m03c`는 고치지 않는다.
 *
 * 앞 차시 검토의 기준을 처음부터 따른다.
 * - 차시 전체 «같은 수» 열쇠(`xkit.ts`): 거듭제곱을 다루는 문항은 그 행렬 하나(`squareKey`), 곱을 다루는 문항은
 *   두 행렬(`pairKey`), 표만 쓰는 문항은 표(`tableKey`)로 센다. 실수배 · 부호 · 전치 · 성분 맞바꿈을 지우고, 묻는
 *   성분은 넣지 않는다. 그래서 같은 행렬로 다른 성분이나 다른 거듭제곱을 묻는 문항, 조건과 답을 맞바꾼 문항이 걸린다.
 * - 판단이 같은 묶음(한 유형)은 늘린 것만 세어 다섯까지. 쉬운 유형(기본)은 넷 이하로 둔다.
 * - 늘린 판의 글은 공개한 판의 풀이 함수 그대로다. 오답과 채점 줄은 공개한 판이 설명과 값을 한 자리에서 계산해
 *   만든 것(`kit.ts`의 `wrongs` · `row`)이라, 조건이 바뀌어도 설명대로 계산한 값이 보기로 나간다.
 * - 곱셈의 교환법칙 · 단위행렬 · 영행렬이 되는 곱 · 되풀이되는 거듭제곱 · 결합법칙과 분배법칙(HC10404)은 쓰지 않는다.
 *
 * 늘리지 않는 유형과 까닭:
 * - product-claims: ㄱ · ㄴ · ㄷ의 참 거짓과 흔한 오류가 크기 셋 · 곱 셋 · 자리에 함께 걸려 있어(«ㄱ의 잘못된 판단이
 *   옳은 다른 보기도 버리게 하는지»), 조건을 바꾸면 오답의 까닭이 그 조합과 맞는지 기계로 다 확인하지 못했다.
 */
import { signSafe } from "../../more";
import { more, type HighCase, type HighExpansion } from "../../spec";
import { linT, mul, wrap, type M } from "./kit";
import { co, m03a } from "./m03a";
import { m03b } from "./m03b";
import { m03c } from "./m03c";
import { x03extra } from "./x03extra";
import { x03new } from "./x03new";
import { x03new2 } from "./x03new2";
import { x03new3 } from "./x03new3";
import {
  draw,
  isMark,
  m2,
  marks,
  nonzero,
  pairKey,
  remark,
  span,
  squareKeys,
  steady,
  tableKey,
} from "./xkit34";

type Mark = Exclude<HighCase["steps"][number], string>;
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/** 해설의 채점 줄 하나를 고친 해설 */
const swap = (item: HighCase, at: number, line: HighCase["steps"][number]) => {
  const steps = [...item.steps];
  steps[at] = line;
  return { ...item, steps };
};
const markAt = (item: HighCase, k: number) => {
  const at = marks(item)[k];
  const m = item.steps[at];
  if (at === undefined || !isMark(m))
    throw Error(`채점 줄 ${k + 1}이 없습니다.`);
  return [at, m] as [number, Mark];
};

type Any = readonly unknown[];
const published = [...m03a, ...m03b, ...m03c];
const specOf = (key: string) => published.find((s) => s.key === key)!;
/**
 * 보기 다섯에서 부호만 다른 짝이 «정답과 그 부호를 바꾼 값» 하나뿐이면 그 오답을 걷고 다시 놓는다(HC10104 재검토 5).
 * 정답 자리의 목표는 마지막 조건(0~4)이다.
 */
const unsigned = (item: HighCase, ...args: unknown[]) =>
  signSafe(item, Number(args[args.length - 1]));
/** 공개한 유형의 조건값(이름 목록을 다시 쓸 때) */
const pub = (key: string) =>
  published.find((s) => s.key === key)!.args as unknown as Any[];
const names = (key: string, at: number) =>
  pub(key).map((a) => a[at] as string[]);
const big = (vs: readonly number[], lim: number) =>
  vs.some((v) => Math.abs(v) > lim);
const POS4 = [
  [0, 0],
  [0, 1],
  [1, 0],
  [1, 1],
] as [number, number][];
const UNDER = span(0, 4);
/** 정해진 값으로 채운 성분(크기만 쓰이는 유형). 0은 쓰지 않는다. */
const filled = (r: number, c: number, salt: number): number[][] =>
  Array.from({ length: r }, (_, i) =>
    Array.from({ length: c }, (_, j) => {
      const v = ((i * 5 + j * 3 + salt * 7) % 9) - 4;
      return v === 0 ? 2 : v;
    }),
  );
const steps = (a: number, b: number, d: number) =>
  Array.from({ length: Math.floor((b - a) / d) + 1 }, (_, i) => a + i * d);

type Pair = [number, number];
const pairT = (ps: readonly Pair[]) =>
  ps.map(([x, y]) => `$(${x}, ${y})$`).join(", ");
/**
 * unknown-counts-sold: 채점 기준 넷의 흔한 오류를 그대로 끝까지 이어 간 길(HC10403 재검토 1~3). 오류마다 원가 · 대소
 * 조건까지 써서 남는 순서쌍을 돌려준다. 오류는 하나의 순서쌍, 정답과 다른 개수의 합에 닿아야 한다.
 * - 개수: 셋째 상품의 개수를 곱하지 않은 등식(공개한 판의 기준 1 오류)
 * - 자리: 자연수인 순서쌍의 x, y를 바꾸어 적은 것(공개한 판의 기준 2 오류 «y만 보고 센 개수»는 순서쌍이 정해지지
 *   않아 이것으로 바꾼다)
 * - 부등호: 원가의 조건의 부등호를 거꾸로(기준 3), 대소: 개수의 대소를 거꾸로(기준 4)
 */
function soldPaths(
  k: number,
  B: M,
  x0: number,
  y0: number,
  T: number,
  op: string,
) {
  const [a, b, m3] = B.map((r) => r[0] - r[1]);
  const G = a * x0 + b * y0 + m3 * k;
  const r = G - m3 * k;
  const nat = (p: number, q: number, s: number) => {
    const out: Pair[] = [];
    for (let y = 1; q * y < s; y++)
      if ((s - q * y) % p === 0) out.push([(s - q * y) / p, y]);
    return out;
  };
  const cost = ([x, y]: readonly number[]) =>
    B[0][1] * x + B[1][1] * y + B[2][1] * k;
  const fits = (p: Pair) => (op === "이상" ? cost(p) >= T : cost(p) <= T);
  const more = x0 > y0;
  const ordered = ([x, y]: Pair) => (more ? x > y : x < y);
  const g = gcd(a, gcd(b, r));
  const [a1, b1, r1] = [a / g, b / g, r / g];
  const sols = nat(a1, b1, r1);
  const swapped = sols.map(([x, y]): Pair => [y, x]);
  return {
    sols,
    cost,
    swapped,
    noK: nat(a, b, G - m3)
      .filter(fits)
      .filter(ordered),
    // 두 상품 한 개의 이익을 서로 바꾸어 곱한 식 bx+ay=r
    swapC: nat(b, a, r).filter(fits).filter(ordered),
    gain: [a, b, r] as const,
    seat: swapped.filter(fits).filter(ordered),
    flip: sols.filter((p) => !fits(p)).filter(ordered),
    order: sols.filter(fits).filter((p) => !ordered(p)),
  };
}
const soldWhy = (
  k: number,
  B: M,
  x0: number,
  y0: number,
  T: number,
  op: string,
) => {
  const p = soldPaths(k, B, x0, y0, T, op);
  if (p.sols.some((s) => p.cost(s) === T))
    return "원가의 한계가 순서쌍의 원가와 같음";
  const first = [p.noK, p.swapC].find((e) => e.length === 1) ?? p.noK;
  for (const [name, end] of [
    ["식", first],
    ["자리", p.seat],
    ["부등호", p.flip],
    ["대소", p.order],
  ] as const) {
    // 흔한 오류를 그대로 이어 가면 순서쌍 하나, 정답과 다른 개수의 합에 닿아야 한다(HC10403 재검토 1~3).
    if (end.length !== 1) return `${name}의 오류로 남는 쌍이 ${end.length}개`;
    if (end[0][0] + end[0][1] === x0 + y0) return `${name}의 오류로도 같은 합`;
  }
  return false;
};
/** 흔한 오류대로 남은 쌍 하나와 그 개수의 합. 끝이 하나가 아니면 고르는 단계(`soldWhy`)가 버렸어야 한다. */
const soldEnd = (ps: readonly Pair[]) => {
  if (ps.length !== 1) throw Error("흔한 오류의 끝이 하나가 아닙니다.");
  const [[x, y]] = ps;
  return `$x=${x}$, $y=${y}$이므로 개수의 합을 $${x + y}$로 구했다.`;
};

export const x03: HighExpansion = {
  lesson: "HC10403",
  extra: x03extra,
  // 확장 판 x2의 새 유형. 앞에서 고른 문항이 바뀌지 않게 맨 뒤에 고른다.
  late: [...x03new, ...x03new2, ...x03new3],
  // 늘리지 않는 공개 유형의 «같은 수» 열쇠. 세 행렬의 크기만으로 진술을 따지므로 크기의 묶음을 쓴다.
  same: {
    "product-claims": (A: M, B: M, C: M) => [
      `pc:${[A, B, C]
        .map((m) => `${m.length}x${m[0].length}`)
        .sort()
        .join(",")}`,
    ],
  },
  more: {
    /* ── 기본 ── */
    "product-entry": more<[M, M, [number, number], number]>({
      domain: "두 2×2 행렬의 성분 ±1~4, 묻는 자리 넷, 정답 자리 0~4",
      when: "실제 잘못으로 센 서로 다른 오답이 넷 이상(풀이 함수가 던진다).",
      branch: "대각선 위 / 밖의 성분(판단은 같아 다섯까지)",
      load: "정답의 절댓값 30 이하",
      each: () =>
        draw(
          "x03-product-entry",
          1200,
          ...Array(8).fill(nonzero(4)),
          span(0, 3),
          UNDER,
        ).map(
          ([a, b, c, d, e, f, g, h, at, u]) =>
            [m2(a, b, c, d), m2(e, f, g, h), POS4[at], u] as [
              M,
              M,
              [number, number],
              number,
            ],
        ),
      test: (A, B, [i, j]) => big([mul(A, B)[i][j]], 30) && "수가 큼",
      same: (A, B) => [pairKey(A, B)],
      patch: unsigned,
      count: 5,
    }),
    "computable-product": more<[M, M, M, string[]]>({
      domain: "세 행렬의 크기 1×2, 2×1, 1×3, 3×1, 2×3, 3×2, 2×2, 3×3",
      when: "보기 다섯 가운데 계산할 수 있는 곱이 하나뿐이고, 나머지 넷은 공개한 판의 세 잘못 가운데 하나로 설명된다.",
      branch:
        "정답이 서로 다른 두 행렬의 곱 / 정사각행렬의 제곱(공개한 판이 앞 갈래에 넷이라 뒤 갈래로 채운다)",
      load: "크기만 읽는다",
      each: () => {
        const SIZES = [
          [1, 2],
          [2, 1],
          [1, 3],
          [3, 1],
          [2, 3],
          [3, 2],
          [2, 2],
          [3, 3],
        ];
        const out: [M, M, M, string[]][] = [];
        const I = span(0, SIZES.length - 1);
        for (const [ia, ib, ic, salt] of draw(
          "x03-computable",
          500,
          I,
          I,
          I,
          span(0, 8),
        )) {
          const [sa, sb, sc] = [SIZES[ia], SIZES[ib], SIZES[ic]];
          const size: Record<string, number[]> = { A: sa, B: sb, C: sc };
          const all = ["AB", "BA", "AC", "CA", "BC", "CB", "A^2", "B^2", "C^2"];
          const parts = (x: string) =>
            x.endsWith("^2") ? [x[0], x[0]] : [x[0], x[1]];
          const can = (x: string) => {
            const [p, q] = parts(x).map((L) => size[L]);
            return p[1] === q[0];
          };
          const said = (x: string) => {
            const [P, Q] = parts(x);
            const [p, q] = [size[P], size[Q]];
            return P === Q || p[0] === q[1] || (p[0] === q[0] && p[1] === q[1]);
          };
          const yes = all.filter(can);
          const no = all.filter((x) => !can(x) && said(x));
          if (!yes.length || no.length < 4) continue;
          const ans = yes[salt % yes.length];
          const four = [
            ...no.slice(salt % no.length),
            ...no.slice(0, salt % no.length),
          ].slice(0, 4);
          out.push([
            filled(sa[0], sa[1], salt),
            filled(sb[0], sb[1], salt + 1),
            filled(sc[0], sc[1], salt + 2),
            [ans, ...four],
          ]);
        }
        return out;
      },
      // 크기의 묶음만 읽으므로, 이름을 바꾸거나 모두 전치한 크기의 묶음은 같은 문항이다.
      same: (A, B, C) => {
        const one = (ms: M[]) =>
          ms
            .map((m) => `${m.length}x${m[0].length}`)
            .sort()
            .join(",");
        const t = (m: M) => m[0].map((_, j) => m.map((r) => r[j]));
        return [`cp:${[one([A, B, C]), one([t(A), t(B), t(C)])].sort()[0]}`];
      },
      count: 3,
    }),
    "cube-entry": more<[M, [number, number]]>({
      domain: "2×2 행렬의 성분 -3~3(0은 대각선에 하나까지), 묻는 자리 넷",
      when: "대각선 밖의 두 성분이 0이 아니다(0이면 거듭제곱이 대각선만 남는다).",
      branch: "대각선 위 / 밖의 성분(판단은 같아 다섯까지)",
      load: "정답의 절댓값 60 이하",
      each: () =>
        draw(
          "x03-cube-entry",
          1200,
          span(-3, 3),
          nonzero(3),
          nonzero(3),
          span(-3, 3),
          span(0, 3),
        ).map(
          ([a, b, c, d, at]) =>
            [m2(a, b, c, d), POS4[at]] as [M, [number, number]],
        ),
      test: (A, [i, j]) =>
        (A[0][0] === 0 && A[1][1] === 0 && "대각선이 모두 0") ||
        (big([mul(mul(A, A), A)[i][j]], 60) && "수가 큼"),
      same: (A) => squareKeys(A),
      // 공개 다섯과 합친 여덟에서 한 갈래가 넷을 넘지 않아야 하므로 셋.
      count: 3,
    }),
    "sales-table-entry": more<[string[], string[], M, M, [number, number]]>({
      domain:
        "개수 12~40, 값 2000~6000(500 간격), 재료비 600~2400(100 간격), 이름은 공개한 판의 다섯 묶음",
      when: "재료비가 값보다 작다.",
      branch: "판매액 / 재료비",
      load: "곱의 성분 30만 원 이하",
      each: () => {
        const N = steps(12, 40, 2);
        const PRICE = steps(2000, 6000, 500);
        const COST = steps(600, 2400, 100);
        return draw(
          "x03-sales",
          800,
          span(0, 4),
          N,
          N,
          N,
          N,
          PRICE,
          COST,
          PRICE,
          COST,
          span(0, 3),
        ).map(
          ([k, a, b, c, d, p1, c1, p2, c2, at]) =>
            [
              names("sales-table-entry", 0)[k],
              names("sales-table-entry", 1)[k],
              m2(a, b, c, d),
              m2(p1, c1, p2, c2),
              POS4[at],
            ] as [string[], string[], M, M, [number, number]],
        );
      },
      test: (_i, _d, A, B) =>
        (B.some((r) => r[1] >= r[0]) && "재료비가 값 이상") ||
        (B[0][0] === B[1][0] && "값이 같음") ||
        (big(mul(A, B).flat(), 300000) && "수가 큼"),
      same: (_i, _d, A, B) => [pairKey(A, B)],
      count: 3,
    }),
    "column-product-unknowns": more<
      [number, number, number, number, number, number]
    >({
      domain: "a, b, 두 성분 p, q, 열 행렬의 성분 x, y 모두 ±1~4",
      when: "풀이 함수의 채점 줄이 대안과 오류를 계산으로 견준다(오류가 정답과 같으면 던진다).",
      branch: "곱에 0인 성분이 있음 / 없음(판단은 같아 넷)",
      load: "곱의 성분의 절댓값 20 이하",
      each: () =>
        draw("x03-column-product", 1200, ...Array(6).fill(nonzero(4))) as [
          number,
          number,
          number,
          number,
          number,
          number,
        ][],
      test: (a, b, p, q, x, y) =>
        big([a * x + p * y, q * x + b * y], 20) && "수가 큼",
      same: (a, b, p, q, x, y) => [pairKey(m2(a, p, q, b), [[x], [y]])],
      count: 3,
    }),
    "middle-size": more<[M, M]>({
      domain: "A는 m×k, C는 r×s(1~3), 성분은 크기만 쓰여 정해진 값으로 채운다",
      when: "m≠k, r≠k(흔한 오류가 같은 크기를 내지 않는다).",
      branch: "B의 열이 더 많음 / B의 행이 더 많음",
      load: "크기만 읽는다",
      each: () => {
        const out: [M, M][] = [];
        for (const m of span(1, 3))
          for (const k of span(1, 3))
            for (const r of span(1, 3))
              for (const s of span(1, 3))
                if (m !== k && r !== k)
                  out.push([filled(m, k, m + r), filled(r, s, k + s)]);
        return out;
      },
      // 답을 정하는 것은 A의 열의 수와 C의 크기뿐이다. A의 행의 수만 다른 것은 같은 문항이다(HC10403x 검토 30, 32).
      same: (A, C) => [`ms:${A[0].length},${C.length},${C[0].length}`],
      count: 3,
    }),
    /* ── 응용 ── */
    "square-entry-unknown": more<[number, number, number, number, number]>({
      domain:
        "a의 값 ±1~6, b ±1~5, (1, 2) 성분 p ±1~4, (2, 1) 성분 q ±1~5, 정답 자리 0~4",
      when: "실제 잘못으로 센 정수 오답이 넷 이상(나누어떨어지지 않는 잘못은 보기로 쓰지 않는다).",
      branch: "곱해지는 성분이 양수 / 음수(판단은 같아 다섯까지)",
      load: "주어진 성분의 절댓값 40 이하",
      each: () =>
        draw(
          "x03-square-entry-unknown",
          1500,
          nonzero(6),
          nonzero(5),
          nonzero(4),
          nonzero(5),
          UNDER,
        ) as [number, number, number, number, number][],
      test: (x, b, p) => big([p * (x + b)], 40) && "수가 큼",
      same: (x, b, p, q) => squareKeys(m2(x, p, q, b)),
      // 수 보기는 작은 것부터 놓여 정답 자리가 값으로 정해진다. 정수인 실제 잘못이 넷인 조건은 정답이 ③ · ⑤에만
      // 놓여(나누어떨어지지 않는 잘못이 빠진다) 셋 이상이면 한 번호가 삼분의 일을 넘는다. 둘은 공개 다섯(3 : 2)과
      // 합친 일곱에서 한 갈래가 셋을 넘을 수 없어 하나.
      count: 1,
    }),
    "two-orders-scalar": more<[number, number, number, number, number]>({
      domain:
        "열 행렬의 성분 p, k와 행 행렬의 성분 q, a 모두 ±1~5, 정답 자리 0~4",
      when: "실제 잘못으로 센 서로 다른 오답이 넷 이상.",
      branch: "모르는 성분이 양수 / 음수(판단은 같아 다섯까지)",
      load: "BA의 성분의 절댓값 30 이하",
      each: () =>
        draw("x03-two-orders", 1500, ...Array(4).fill(nonzero(5)), UNDER) as [
          number,
          number,
          number,
          number,
          number,
        ][],
      // p가 ±1이면 주어진 (1, 2) 성분이 곧 a(또는 -a)라 구할 값이 발문에 그대로 있다(HC10403x 검토 36).
      test: (p, k, q, a) =>
        (Math.abs(p) === 1 && "곱하는 성분이 ±1") ||
        (big([q * p + k * a], 30) && "수가 큼"),
      same: (p, k, q, a) => [pairKey([[p], [k]], [[q, a]])],
      count: 5,
    }),
    "both-orders-entries": more<[M, M, [number, number], [number, number]]>({
      domain: "2×3 행렬과 3×2 행렬의 성분 -2~4, AB의 자리 넷, BA의 자리 아홉",
      when: "두 곱의 크기가 다르다(2×2와 3×3).",
      branch: "BA의 대각선 위 / 밖의 성분(판단은 같아 다섯까지)",
      load: "합의 절댓값 30 이하",
      each: () => {
        const POS9 = span(0, 2).flatMap((i) =>
          span(0, 2).map((j) => [i, j] as [number, number]),
        );
        const E = span(-2, 4);
        return draw(
          "x03-both-orders",
          1500,
          ...Array(12).fill(E),
          span(0, 3),
          span(0, 8),
        ).map(
          ([a, b, c, d, e, f, g, h, i, j, k, l, s, t]) =>
            [
              [
                [a, b, c],
                [d, e, f],
              ],
              [
                [g, h],
                [i, j],
                [k, l],
              ],
              POS4[s],
              POS9[t],
            ] as [M, M, [number, number], [number, number]],
        );
      },
      test: (A, B, [i, j], [k, l]) =>
        (A.flat().filter((v) => v === 0).length > 1 && "0이 많음") ||
        (B.flat().filter((v) => v === 0).length > 1 && "0이 많음") ||
        (big([mul(A, B)[i][j] + mul(B, A)[k][l]], 30) && "수가 큼"),
      same: (A, B) => [pairKey(A, B)],
      count: 5,
    }),
    "profit-from-tables": more<[string[], M, M, number]>({
      domain:
        "개수 10~50(5 간격), 판매가 600~5000(100 간격), 원가는 판매가보다 작다, 이름은 공개한 판의 다섯 묶음",
      when: "이익이 양수이다.",
      branch: "제1행의 가게 / 제2행의 가게",
      load: "곱의 성분 50만 원 이하",
      each: () => {
        const N = steps(10, 50, 5);
        const SALE = steps(600, 5000, 100);
        const RATE = [50, 60, 65, 70, 75, 80];
        return draw(
          "x03-profit",
          1000,
          span(0, 4),
          ...Array(6).fill(N),
          SALE,
          RATE,
          SALE,
          RATE,
          SALE,
          RATE,
          [0, 1],
        ).map(
          ([k, a, b, c, d, e, f, s1, r1, s2, r2, s3, r3, i]) =>
            [
              names("profit-from-tables", 0)[k],
              [
                [a, b, c],
                [d, e, f],
              ],
              [
                [s1, (s1 * r1) / 100],
                [s2, (s2 * r2) / 100],
                [s3, (s3 * r3) / 100],
              ],
              i,
            ] as [string[], M, M, number],
        );
      },
      test: (_n, A, B, i) => {
        const P = mul(A, B);
        return (
          (B.flat().some((v) => !Number.isInteger(v) || v % 10 !== 0) &&
            "원가가 10원 단위가 아님") ||
          (P[i][0] - P[i][1] <= 0 && "이익이 없음") ||
          (big(P.flat(), 500000) && "수가 큼")
        );
      },
      same: (_n, A, B) => [pairKey(A, B)],
      count: 5,
    }),
    "square-off-diagonal": more<[number, number, number, number]>({
      domain: "대각선 성분 p, q와 a, b 모두 ±1~4",
      when: "p+q≠0(a, b가 정해진다), p≠q.",
      branch: "ab가 양수 / 음수(판단은 같아 다섯까지)",
      load: "성분의 절댓값 30 이하",
      each: () =>
        draw("x03-square-off", 1200, ...Array(4).fill(nonzero(4))) as [
          number,
          number,
          number,
          number,
        ][],
      // p+q가 ±1이면 A^2의 (1, 2), (2, 1) 성분이 곧 ±a, ±b라 A^2을 A로 잘못 읽어도 답이 나온다(HC10403x 검토 58).
      test: (p, q, a, b) =>
        (p + q === 0 && "a, b가 정해지지 않음") ||
        (Math.abs(p + q) === 1 && "대각선 성분의 합이 ±1") ||
        (p === q && "대각선이 같음") ||
        (big([(p + q) * a, (p + q) * b, p * p + a * b], 30) && "수가 큼"),
      same: (p, q, a, b) => squareKeys(m2(p, a, b, q)),
      count: 5,
    }),
    "cheaper-store-tables": more<[string[], M, M]>({
      domain:
        "개수 10~50(5 간격), 두 가게의 값 500~3500(100 간격), 이름은 공개한 판의 다섯 묶음",
      when: "두 반이 서로 다른 가게를 고르고, 두 금액이 같은 반이 없다.",
      branch: "해님반이 가게 가 / 나",
      load: "곱의 성분 30만 원 이하",
      each: () => {
        const N = steps(10, 50, 5);
        const P = steps(500, 3500, 100);
        return draw(
          "x03-cheaper",
          2500,
          span(0, 4),
          ...Array(6).fill(N),
          ...Array(6).fill(P),
        ).map(
          ([k, a, b, c, d, e, f, p, q, r, s, t, u]) =>
            [
              names("cheaper-store-tables", 0)[k],
              [
                [a, b, c],
                [d, e, f],
              ],
              [
                [p, q],
                [r, s],
                [t, u],
              ],
            ] as [string[], M, M],
        );
      },
      test: (_n, A, B) =>
        (B.some((r) => Math.abs(r[0] - r[1]) > 600 || r[0] === r[1]) &&
          "두 가게의 값이 너무 다르거나 같음") ||
        (big(mul(A, B).flat(), 300000) && "수가 큼"),
      same: (_n, A, B) => [pairKey(A, B)],
      // 발문이 «행렬 AB를 이용하여»를 요구하므로, 물품별 금액을 따로 더한 다른 풀이도 그 합이 AB의 성분임을
      // 밝혀야 점수를 받는다(HC10403x 검토 53~57).
      patch: (item) =>
        marks(item).reduce((it, at, k) => {
          const m = it.steps[at] as Mark;
          const said = "처럼 따로 구해 더해도";
          if (!m[2].includes(said)) throw Error("다른 풀이의 글이 다릅니다.");
          return swap(
            it,
            at,
            remark(m, {
              alternative: m[2].replace(
                said,
                `처럼 따로 구해 더하고 그 두 합이 $AB$의 제$${k + 1}$행의 성분임을 밝혀도`,
              ),
            }),
          );
        }, item),
      count: 5,
    }),
    /* ── 심화하 ── */
    "fourth-power-entry": more<[number, number, number, number]>({
      domain: "A=(t, a; b, t)의 a, b ±1~4, 고르는 t ±1~4, 정답 자리 0~4",
      when: "A^3의 (1, 1) 성분의 부호로 t가 갈린다(풀이 함수가 던진다). 보기에 «정답과 그 부호를 바꾼 값»만 짝으로 남지 않는다.",
      branch: "A^3의 성분의 부호가 t의 부호와 같음 / 다름",
      load: "정답의 절댓값 500 이하",
      each: () =>
        draw(
          "x03-fourth-power",
          1500,
          nonzero(4),
          nonzero(4),
          nonzero(4),
          UNDER,
        ) as [number, number, number, number][],
      test: (a, b, t) => {
        const A = m2(t, a, b, t);
        return big([mul(mul(mul(A, A), A), A)[0][1]], 500) && "수가 큼";
      },
      same: (a, b, t) => squareKeys(m2(t, a, b, t)),
      patch: unsigned,
      // 부호 짝 하나만 남는 보기를 걷은 뒤 새 조건은 정답이 ① · ⑤에만 놓여(수 보기는 값의 차례로 놓인다) 셋이면 한
      // 번호가 둘이 되고, 둘은 공개 다섯(3 : 2)과 합친 일곱에서 한 갈래가 셋을 넘을 수 없어 하나.
      count: 1,
    }),
    "unknown-prices": more<[string[], string[], M, number, number, number]>({
      domain:
        "두 사람의 개수 1~6, 셋째 사람의 첫째 물건 개수 c 1~6, 값 x, y 300~3000(100 간격), 이름은 공개한 판의 다섯 묶음",
      when: "두 조건이 모두 n을 가르고, 셋째 사람의 개수가 앞의 두 사람의 합이나 차가 아니다(풀이 함수가 던진다).",
      branch: "가능한 n의 개수",
      load: "금액 3만 원 이하",
      each: () => {
        const C = span(1, 6);
        const V = steps(300, 3000, 100);
        return draw(
          "x03-unknown-prices",
          2500,
          span(0, 4),
          C,
          C,
          C,
          C,
          C,
          V,
          V,
        ).map(
          ([k, a, b, c, d, e, x, y]) =>
            [
              names("unknown-prices", 0)[k],
              names("unknown-prices", 1)[k],
              m2(a, b, c, d),
              e,
              x,
              y,
            ] as [string[], string[], M, number, number, number],
        );
      },
      test: (_p, _g, A, _c, x, y) =>
        (x === y && "값이 같음") ||
        (A[0][0] * A[1][1] === A[0][1] * A[1][0] && "두 등식이 비례") ||
        (big(mul(A, [[x], [y]]).flat(), 30000) && "수가 큼"),
      same: (_p, _g, A, _c, x, y) => [pairKey(A, [[x], [y]])],
      // 셋째 사람의 개수를 1 바꾸어도 가능한 m의 합이 그대로인 조건이 있었다(변조 시험). 미리 걸어 보고 버린다.
      audit: (...a) => steady(specOf("unknown-prices"), a),
      count: 5,
    }),
    "outer-product-cube": more<[number, number, number, number]>({
      domain: "X=(p; x), Y=(y, q)의 p, q, x, y 모두 ±1~4",
      when: "py+qx≠0.",
      branch: "py+qx가 양수 / 음수(판단은 같아 다섯까지)",
      load: "주어진 성분과 정답의 절댓값 400 이하",
      each: () =>
        draw("x03-outer-product", 1200, ...Array(4).fill(nonzero(4))) as [
          number,
          number,
          number,
          number,
        ][],
      test: (p, q, x, y) => {
        const s = p * y + q * x;
        const A = mul([[p], [x]], [[y, q]]);
        // s가 ±1이면 A^2=±A, A^3=A라 세제곱을 계산하지 않아도 답이 나온다(HC10403x 검토 71).
        return (
          (s === 0 && "py+qx가 0") ||
          (Math.abs(s) === 1 && "py+qx가 ±1") ||
          (big([p * q * s, p * y * s * s, mul(mul(A, A), A)[1][1]], 400) &&
            "수가 큼")
        );
      },
      same: (p, q, x, y) => squareKeys(mul([[p], [x]], [[y, q]])),
      count: 5,
    }),
    "unknown-count-calories": more<
      [
        string[],
        number,
        number,
        number,
        number,
        [number, number, number, number],
      ]
    >({
      domain:
        "주문 수 a, b 3~20, 아는 개수 p, q 3~15, 값 3000~9000(500 간격), 열량 200~800(10 간격), 이름은 공개한 판의 다섯 묶음",
      when: "믿음반이 금액을 더 내고, 사랑반의 열량이 더 많다(풀이 함수가 던진다).",
      branch: "어느 반이 첫째 음식을 더 많이 주문했는가",
      load: "금액 50만 원 이하",
      each: () => {
        const N = span(3, 20);
        const K = span(3, 15);
        const W = steps(3000, 9000, 500);
        const L = steps(200, 800, 10);
        return draw(
          "x03-calories",
          3000,
          span(0, 4),
          N,
          N,
          K,
          K,
          W,
          L,
          W,
          L,
        ).map(
          ([i, a, b, p, q, m1, k1, m2v, k2]) =>
            [
              names("unknown-count-calories", 0)[i],
              a,
              b,
              p,
              q,
              [m1, k1, m2v, k2],
            ] as [
              string[],
              number,
              number,
              number,
              number,
              [number, number, number, number],
            ],
        );
      },
      test: (_f, a, b) => a === b && "주문 수가 같음",
      same: (_f, a, b, p, q, [m1, k1, m2v, k2]) => [
        pairKey(m2(a, p, q, b), m2(m1, k1, m2v, k2)),
      ],
      // 발문이 «행렬 AB를 이용하여»를 요구하는데 AB를 보는 기준이 없었다(HC10403x 검토 87~91). AB와 그 성분의
      // 뜻을 첫 기준에 넣는다. 기준의 수(배점의 합)는 그대로이다.
      patch: (item) => {
        const [at, m] = markAt(item, 0);
        const head = item.steps[0];
        if (at !== 1 || typeof head !== "string" || !head.startsWith("$AB="))
          throw Error("AB의 줄이 앞에 없습니다.");
        const first = remark(m, {
          full: `${head} ${m[0]}`,
          partial:
            "$AB$를 구하고 그 성분의 뜻을 밝혔으나 금액의 차의 등식을 세우지 못했다.",
          alternative: `$AB$의 제$1$열의 두 성분이 두 반의 금액임을 밝힌 뒤 ${m[2]}`,
        });
        return { ...item, steps: [first, ...item.steps.slice(2)] };
      },
      count: 5,
    }),
    "square-root-integer": more<[number, number, number]>({
      domain: "(1, 1) 성분 p ±1~5, b ±2~6, a ±1~4",
      when: "버리는 b로 구한 a가 정수가 아니고, 기준 1의 오류대로 끝까지 계산하면 답과 다르다(풀이 함수가 던진다).",
      branch: "양수 b를 택함 / 음수 b를 택함",
      load: "정답의 절댓값 200 이하",
      each: () =>
        draw(
          "x03-square-root",
          800,
          nonzero(5),
          [2, 3, 4, 5, 6, -2, -3, -4, -5, -6],
          nonzero(4),
        ) as [number, number, number][],
      test: (p, b, a) =>
        (p + b === 0 && "a가 정해지지 않음") ||
        (big([a * (p * p + p * b + b * b)], 200) && "수가 큼"),
      // 답은 a의 배수이다(a(p²+pb+b²)). p, b가 같거나 함께 부호만 바뀐 것은 a만 배수로 바꾼 같은 문항이다
      // (HC10403x 검토 84, 86).
      // (1, 1) 성분과 a, 답이 같은 둘은 b만 다르고 답이 되풀이된다(HC10403 재검토 5 — b²-b가 같은 두 b). (1, 1)
      // 성분과 답으로도 센다.
      same: (p, b, a) => [
        ...squareKeys(m2(p, a, 0, b)),
        `sri:${[`${p},${b}`, `${-p},${-b}`].sort()[0]}`,
        `sriv:${Math.abs(p)},${Math.abs(a * (p * p + p * b + b * b))}`,
      ],
      // A^3의 (1, 2) 성분을 계산하는 단계에 방법 점수가 없었다(HC10403x 검토 82~86). b의 두 값과 정수 조건의 두
      // 기준을 하나로 묶고, A^3의 계산을 둘째 기준으로 둔다. 기준의 수(배점의 합)는 그대로이다.
      patch: (item, p, b, a) => {
        const [i1, r1] = markAt(item, 0);
        const [i2, r2] = markAt(item, 1);
        const cubeAt = item.steps.findIndex(
          (l) => typeof l === "string" && l.includes("A^3=A^2A"),
        );
        if (i2 !== i1 + 1 || cubeAt !== i2 + 1)
          throw Error("해설의 차례가 다릅니다.");
        const A = m2(p, a, 0, b);
        const A2 = mul(A, A);
        const v = mul(A2, A)[0][1];
        if (a * (p * p + p * b + b * b) !== v)
          throw Error("다른 풀이의 값이 다릅니다.");
        const slips: [number, string][] = [
          [
            a ** 3,
            `$A^3$의 $(1, 2)$ 성분을 $A$의 $(1, 2)$ 성분의 세제곱으로 보아 $${wrap(a)}^3=${a ** 3}$으로 구했다.`,
          ],
          [
            A2[0][0] * p,
            `$A^3=A^2A$의 $(1, 2)$ 성분을 $A^2$의 제$1$행과 $A$의 제$1$열로 계산하여 $${A2[0][0] * p}$로 구했다.`,
          ],
        ];
        const slip = slips.find(([w]) => w !== v);
        if (!slip) throw Error("흔한 오류대로 해도 답이 나옵니다.");
        // b의 두 값의 줄은 해설에 그대로 두고(서술형 해설은 다섯 줄 이상), 그 점수는 정수 조건의 기준이 함께 본다.
        const merged = remark(r2, {
          partial:
            "$b$의 두 값을 구했으나 정수 조건으로 $a$, $b$를 하나로 정하지 못했다.",
          alternative: `${r1[2]} ${r2[2]}`,
        });
        const cube = remark(r1, {
          full: `$a=${a}$, $b=${b}$에서 ${item.steps[cubeAt]}`,
          partial:
            "$A$와 $A^2$을 바르게 구했으나 $A^3=A^2A$의 $(1, 2)$ 성분의 계산이 틀렸다.",
          alternative: `$A^3=A^2A$의 $(1, 2)$ 성분을 문자로 계산한 $${co(p * p)}a+a(${linT([1, 0, p], "b")})b$에 $a=${a}$, $b=${b}$를 넣어도 $${v}$이다.`,
          error: slip[1],
        });
        return {
          ...item,
          steps: [
            ...item.steps.slice(0, i1),
            r1[0],
            merged,
            cube,
            ...item.steps.slice(cubeAt + 1),
          ],
        };
      },
      count: 5,
    }),
    /* ── 심화중 ── */
    "symmetric-square-cases": more<[number, number, [number, number], number]>({
      domain:
        "a, b ±1~5(|a|≠|b|), 묻는 식의 계수는 공개한 판과 같은 꼴(일곱 가지), 정답 자리 0~4",
      when: "부호를 거꾸로 적용한 네 값이 서로 다르고 정답과도 다르다(풀이 함수가 던진다).",
      branch: "a+b가 양수 / 음수",
      load: "A^2의 성분 50 이하",
      each: () => {
        const COEF: [number, number][] = [
          [3, 2],
          [2, 3],
          [2, 1],
          [1, -3],
          [1, 2],
          [3, -1],
          [2, -1],
        ];
        return draw(
          "x03-symmetric-square",
          1200,
          nonzero(5),
          nonzero(5),
          span(0, 6),
          UNDER,
        ).map(
          ([a, b, k, u]) =>
            [a, b, COEF[k], u] as [number, number, [number, number], number],
        );
      },
      test: (a, b) =>
        (Math.abs(a) === Math.abs(b) && "a+b나 a-b가 0") ||
        (a * a + b * b > 50 && "수가 큼"),
      // 주어지는 것은 A²뿐이라, A²가 같으면(부호를 바꾼 2ab 포함) 조건과 묻는 식만 다른 같은 문항이다.
      // 배수(a, b를 함께 k배 하면 A²은 k²배)도 같은 문항이다(HC10403x 검토 97, 99).
      same: (a, b) => {
        const [s, t] = [a * a + b * b, Math.abs(2 * a * b)];
        const g = gcd(s, t);
        return [...squareKeys(m2(a, b, b, a)), `ssc:${s / g},${t / g}`];
      },
      // 배수를 같은 것으로 세면 남는 조건으로 한 갈래가 절반을 넘지 않는 수는 셋.
      count: 3,
    }),
    "delivery-fee-store": more<[number, string[], number[], M, number, number]>(
      {
        domain:
          "개수 3~6, 값 900~2500(100 간격), 기준 18000~26000(1000 간격), 배송비 1500~3000(500 간격), 이름은 공개한 판의 다섯 묶음",
        when: "배송비가 고르는 가게를 바꾸고, 정답의 양쪽에 오답이 있다(풀이 함수가 던진다).",
        branch: "가장 많은 금액 / 가장 적은 금액",
        load: "금액 3만 원 이하",
        each: () => {
          const X = span(3, 6);
          const P = steps(900, 2500, 100);
          return draw(
            "x03-delivery",
            4000,
            [0, 1],
            span(0, 4),
            X,
            X,
            X,
            ...Array(9).fill(P),
            steps(18000, 26000, 1000),
            [1500, 2000, 2500, 3000],
          ).map(
            ([form, k, x1, x2, x3, a, b, c, d, e, f, g, h, i, N, F]) =>
              [
                form,
                names("delivery-fee-store", 1)[k],
                [x1, x2, x3],
                [
                  [a, b, c],
                  [d, e, f],
                  [g, h, i],
                ],
                N,
                F,
              ] as [number, string[], number[], M, number, number],
          );
        },
        test: (_f, _g, x, B) => {
          const raw = mul([x], B)[0];
          return (
            Math.max(...raw) - Math.min(...raw) > 4000 &&
            "가게 사이의 금액 차가 큼"
          );
        },
        same: (_f, _g, x, B) => [pairKey([x], B)],
        count: 5,
      },
    ),
    "cube-real-root": more<[number, number]>({
      domain: "A=(p, a; a, p)의 p 1~4, a ±1~5",
      when: "A^3의 (1, 2) 성분의 삼차방정식이 실근 하나를 갖는다(풀이 함수가 던진다).",
      branch: "양수 근 / 음수 근(a를 -a로 바꾼 짝은 같은 문항이라 셋)",
      load: "주어진 성분의 절댓값 400 이하",
      each: () =>
        draw("x03-cube-real-root", 200, span(1, 5), nonzero(6)) as [
          number,
          number,
        ][],
      test: (p, a) => big([a * (3 * p * p + a * a)], 400) && "수가 큼",
      // 행렬이 주어지지 않고 A^3의 한 성분만 주어진다. 같은 꼴(a, b; b, a)의 A^2 전체가 주어지는
      // symmetric-square-cases와는 주어진 것이 달라, 이 유형 안에서만 행렬로 센다.
      same: (p, a) => squareKeys(m2(p, a, a, p), "crr:"),
      count: 3,
    }),
    "size-pairs-max": more<[M, number]>({
      domain: "A의 크기 1~3 × 1~3, 성분의 개수의 합 12~40",
      when: "자연수 짝이 셋 이상(풀이 함수가 던진다).",
      branch: "최댓값이 한 번 / 두 번 나옴",
      load: "크기만 읽는다",
      each: () => {
        const out: [M, number][] = [];
        for (const r of span(1, 3))
          for (const c of span(1, 3))
            for (const N of span(12, 40))
              out.push([filled(r, c, r * 3 + c + N), N]);
        return out;
      },
      same: (A, N) => [`sp:${A.length},${A[0].length},${N}`],
      count: 3,
    }),
    "square-given-whole": more<[number, number, number]>({
      domain: "A=(a, b; 1, c)의 a, b, c ±1~5",
      when: "a+c≠0, a²≠c², 버리는 c의 값이 따로 있다(풀이 함수가 던진다).",
      branch: "양수 c를 택함 / 음수 c를 택함",
      load: "A^2의 성분 40 이하",
      each: () =>
        draw("x03-square-given-whole", 1200, ...Array(3).fill(nonzero(5))) as [
          number,
          number,
          number,
        ][],
      test: (a, b, c) =>
        big([a * a + b, b * (a + c), a + c, b + c * c], 40) && "수가 큼",
      // (2, 1) 성분이 1로 고정이라 a, c가 같으면 b만 바꾼 같은 꼴이다(HC10403x 검토 115).
      // 첫 단계(b와 a+c)가 공개 문항과 같으면 c²만 다른 문항이다(HC10403 재검토 4). b, a+c로도 센다.
      same: (a, b, c) => [
        ...squareKeys(m2(a, b, 1, c)),
        `sgw:${a},${c}`,
        `sgb:${b},${a + c}`,
      ],
      count: 5,
    }),
    "unknown-counts-sold": more<
      [string[], number, M, number, number, number, string]
    >({
      domain:
        "셋째 상품의 개수 k 2~20, 판매가 · 원가(100 간격, 원가가 작다), 두 개수 x, y 3~30, 원가 조건 «이상» · «이하», 이름은 공개한 판의 다섯 묶음",
      when: "두 조건을 함께 써야 순서쌍이 하나로 정해진다(풀이 함수가 던진다).",
      branch: "첫째 상품이 더 많이 팔림 / 둘째 상품이 더 많이 팔림",
      load: "금액 10만 원 이하",
      each: () => {
        const S = steps(800, 9000, 100);
        const R = [55, 60, 65, 70];
        const out: [string[], number, M, number, number, number, string][] = [];
        for (const [g, k, s1, r1, s2, r2, s3, r3, x, y, op, d] of draw(
          "x03-counts-sold",
          // 흔한 오류 넷의 끝이 모두 정해지는 조건이 드물어(재검토 1~3) 후보를 넓힌다. 앞의 5000개는 그대로다.
          100000,
          span(0, 4),
          span(2, 20),
          S,
          R,
          S,
          R,
          S,
          R,
          span(3, 30),
          span(3, 30),
          [0, 1],
          [-200, -100, 0, 100, 200],
        )) {
          const B = [
            [s1, (s1 * r1) / 100],
            [s2, (s2 * r2) / 100],
            [s3, (s3 * r3) / 100],
          ];
          if (B.flat().some((v) => v % 10 !== 0)) continue;
          const T = B[0][1] * x + B[1][1] * y + B[2][1] * k + d;
          out.push([
            names("unknown-counts-sold", 0)[g],
            k,
            B,
            x,
            y,
            T,
            op ? "이하" : "이상",
          ]);
        }
        return out;
      },
      test: (_g, k, B, x, y, T, op) =>
        (x === y && "개수가 같음") || soldWhy(k, B, x, y, T, op),
      same: (_g, k, B, x, y) => [pairKey([[x, y, k]], B)],
      // 해설이 쓰는 «x, y는 자연수»가 발문에 없었다(HC10403x 검토 117~121). 0을 허용하면 기준 2의 개수가 달라진다.
      prompt: `${specOf("unknown-counts-sold").prompt as string} (단, $x$, $y$는 자연수이다.)`,
      // 기준 4가 허용한 «개수의 대소를 먼저 쓰는» 풀이가 기준 3에서도 점수를 받게 한다.
      // 흔한 오류 넷은 그대로 이어 가면 순서쌍 하나, 정답과 다른 개수의 합에 닿는다(HC10403 재검토 1~3 — `soldWhy`가
      // 그런 조건만 남긴다). 오류의 글에 그 끝을 적고, 기준 2의 오류는 순서쌍이 정해지는 것으로 바꾼다.
      patch: (item, goods, k, B, x0, y0, T, op) => {
        // 공개한 조건(고를 때 갈래를 세려고 이 판으로도 만든다)은 오류의 끝이 하나가 아닐 수 있다. 공개한 문항의 글은
        // 공개한 판 그대로 나가므로 손대지 않는다.
        if (soldWhy(k, B, x0, y0, T, op)) return item;
        const p = soldPaths(k, B, x0, y0, T, op);
        const end = soldEnd;
        const [X, Y] = goods;
        const [big, small] = x0 > y0 ? [X, Y] : [Y, X];
        const iga = (w: string) =>
          (w.charCodeAt(w.length - 1) - 0xac00) % 28 ? "이" : "가";
        const rest = `원가의 조건과 ${big}${iga(big)} ${small}보다 많이 팔렸다는 조건으로 고르면`;
        let out = item;
        const [i1, m1] = markAt(out, 0);
        // 기준 1: 셋째 상품의 개수를 곱하지 않은 공개한 판의 오류가 끝까지 이어지면 그것을, 아니면 두 상품의 이익을
        // 서로 바꾸어 곱한 오류를 쓴다.
        const [ga, gb, gr] = p.gain;
        out = swap(
          out,
          i1,
          remark(m1, {
            error:
              p.noK.length === 1
                ? `${m1[3]} 이대로 이어 풀어 ${rest} ${end(p.noK)}`
                : `${X}${iga(X) === "이" ? "과" : "와"} ${Y} 한 개의 이익 $${ga}$, $${gb}$를 서로 바꾸어 곱하여 $${gb}x+${ga}y=${gr}$로 놓았다. 이대로 이어 풀어 ${rest} ${end(p.swapC)}`,
          }),
        );
        const [i2, m2_] = markAt(out, 1);
        out = swap(
          out,
          i2,
          remark(m2_, {
            error: `자연수인 순서쌍을 찾으면서 $x$와 $y$의 값을 서로 바꾸어 ${pairT(p.swapped)}로 적었다. 이 가운데 ${rest} ${end(p.seat)}`,
          }),
        );
        const [i3, m3] = markAt(out, 2);
        out = swap(
          out,
          i3,
          remark(m3, {
            alternative: `${m3[2]} 개수의 대소 조건을 먼저 써서 남긴 쌍에서만 원가의 합을 견주어 고른 풀이도 이 기준의 점수를 받는다.`,
            error: `부등호의 방향을 거꾸로 보아 원가의 합이 $${T}$ ${op === "이상" ? "이하" : "이상"}인 쌍을 골랐다. 이 가운데 ${big}${iga(big)} ${small}보다 많이 팔린 것을 고르면 ${end(p.flip)}`,
          }),
        );
        const [i4, m4] = markAt(out, 3);
        return swap(
          out,
          i4,
          remark(m4, {
            error: `개수의 대소를 거꾸로 보아 원가의 조건에 맞는 쌍 가운데 ${small}${iga(small)} ${big}보다 많이 팔린 것을 골랐다. ${end(p.order)}`,
          }),
        );
      },
      count: 5,
    }),
    /* ── 심화상 ── */
    "cubic-power-claims": more<[number, number, boolean, number, number]>({
      domain:
        "A=(a, 1; c, 0)의 c ±1~6, ㄱ의 a ±1~3, ㄷ의 정수 근 r ±1~5(k=r³+2cr), 정답 자리 1~5",
      when: "ㄷ의 정수 근이 하나이고 남은 이차식이 중근이 아니며, ㄱ · ㄴ의 흔한 오류가 참을 내지 않는다(풀이 함수가 던진다).",
      branch: "ㄴ이 옳음 / 옳지 않음",
      load: "k의 절댓값 200 이하",
      each: () =>
        draw(
          "x03-cubic-claims",
          2000,
          nonzero(6),
          nonzero(3),
          [1, 0],
          nonzero(5),
          span(1, 5),
        ).map(
          ([c, a1, t1, r, slot]) =>
            [c, a1, t1 === 1, r ** 3 + 2 * c * r, slot] as [
              number,
              number,
              boolean,
              number,
              number,
            ],
        ),
      test: (_c, _a, _t, k) =>
        (k === 0 && "k가 0") || (big([k], 200) && "수가 큼"),
      // a를 -a로 바꾸면(대각선 밖의 부호를 함께 바꾸고 전체에 -1을 곱함) ㄱ의 값과 ㄷ의 k만 부호가 바뀐다.
      // 행렬 (a, 1; c, 0)은 c 하나로 정해지고 ㄴ은 c만 쓴다. c가 같으면 행렬과 ㄴ이 공개 문항과 글자까지 같다
      // (HC10403x 검토 129~131) — c로도 센다.
      same: (c, a1, _t, k) => [
        `cpc:${c},${Math.abs(k)}`,
        `cpa:${c},${Math.abs(a1)}`,
        `cpm:${c}`,
      ],
      // 공개 다섯이 c=-3, 5, -1, 2, 3을 쓰고 ㄴ이 옳음 2 : 옳지 않음 3이다. ㄴ이 옳은 c(0<c<4)로 남는 것은 c=1
      // 하나뿐이라, 한 갈래가 절반을 넘지 않는 수는 하나(c=1). 이때 ㄷ은 a³+2a가 늘 증가하여 옳다 — ㄷ이 옳지 않은
      // 문항은 공개한 판(c=-3)에 있어 묶음으로는 ㄷ의 참 거짓이 섞인다.
      count: 1,
    }),
    "cubic-inequality-integers": more<[number, number, number, number, number]>(
      {
        domain:
          "A=(p, a; a, p)의 p 1~4, 경계 m 2~6(k=(m²+3p²)/2p가 정수), R은 m+1~m+6, 정답 자리 0~4",
        when: "삼차부등식의 경계 m과 이차부등식의 끝 R이 정수이고 R>m(풀이 함수가 던진다).",
        branch: "정수의 합 / 정수의 개수(같은 p, m, R로 둘을 묻지 않는다)",
        load: "주어진 수 300 이하",
        each: () => {
          const out: [number, number, number, number, number][] = [];
          for (const [form, p, m, dR, u] of draw(
            "x03-cubic-ineq",
            600,
            [0, 1],
            span(1, 4),
            span(2, 6),
            span(1, 6),
            UNDER,
          )) {
            const k = (m * m + 3 * p * p) / (2 * p);
            if (Number.isInteger(k)) out.push([form, p, k, m + dR, u]);
          }
          return out;
        },
        test: (_f, p, _k, R) => big([p ** 3 + 3 * p * R * R], 300) && "수가 큼",
        // 행렬 (p, a; a, p)는 p로 정해지고, a를 p배 하면 첫째 부등식은 k/p로만 정해진다. 같은 p와 배수(«14배»)이거나
        // k/p가 같은 것은 범위만 옮긴 같은 문항이다(HC10403x 검토 122, 124, 126).
        same: (_f, p, k, R) => [
          `cii:${p},${k},${R}`,
          `ciik:${p},${k}`,
          `ciir:${k / p}`,
        ],
        patch: unsigned,
        // 위 열쇠로 남는 조건이 없다. k가 정수이려면 m이 p의 배수여야 해 m/p가 정수인데(p 1~4, m 2~9), m/p가
        // 1~5인 것은 공개 다섯(m/p = 3, 2, 4, 5, 1)과 k/p가 같고, 나머지는 공개 문항과 행렬(p)이 같다. 비슷한 것으로
        // 채우지 않고 늘리지 않는다.
        count: 0,
      },
    ),
    "exact-cost-pairs": more<[string[], M, number, number]>({
      domain:
        "값 500~2000(100 간격), 열량 100~400(50 간격), 금액 상한 5000~10000(500 간격), 열량 하한 800~2500(50 간격)",
      when: "열량의 조건이 세는 수를 바꾸고 두 경계 위에 순서쌍이 있다(풀이 함수가 던진다).",
      branch: "같은 값으로 첫째 / 둘째 간식의 열량이 큼",
      load: "순서쌍 30개 이하",
      each: () => {
        const P = steps(500, 2000, 100);
        const K = steps(100, 400, 50);
        return draw(
          "x03-exact-cost",
          6000,
          span(0, 4),
          P,
          K,
          P,
          K,
          steps(5000, 10000, 500),
          steps(800, 2500, 50),
        ).map(
          ([i, p1, k1, p2, k2, C, Kc]) =>
            [names("exact-cost-pairs", 0)[i], m2(p1, k1, p2, k2), C, Kc] as [
              string[],
              M,
              number,
              number,
            ],
        );
      },
      test: (_f, B) =>
        B[0][1] * B[1][0] === B[1][1] * B[0][0] && "열량과 값의 비가 같음",
      same: (_f, B, C, K) => [
        `ecp:${tableKey(B)}`,
        `ecp2:${B[0][0]},${B[1][0]},${C}`,
        `ecp3:${B[0][1]},${B[1][1]},${K}`,
      ],
      // 공개한 판의 «y마다 x의 아래 끝은 열량의 조건에서 정해지므로»는 열량의 조건이 x≥1이면 늘 참인 y에서 거짓이다
      // (HC10403x 검토 137, 139). y마다 아래 끝이 어느 조건에서 나오는지 사실대로 적고, «없고이다»도 없앤다(136, 138, 140).
      patch: (item, _f, B, C, K) => {
        const [[p1, k1], [p2, k2]] = B;
        const yMax = Math.floor((C - p1) / p2);
        const each = Array.from({ length: yMax }, (_, i) => {
          const y = i + 1;
          const heat = Math.ceil((K - k2 * y) / k1);
          const lo = Math.max(1, heat);
          const hi = Math.floor((C - p2 * y) / p1);
          const from =
            heat > 1
              ? `열량의 조건에서 자연수 $x$는 $${heat}$ 이상`
              : `열량의 조건은 $x\\geq 1$이면 늘 성립하여 $x$는 $1$ 이상`;
          const got =
            hi < lo
              ? "없다"
              : lo === hi
                ? `$x=${lo}$의 $1$개이다`
                : `$${lo}\\leq x\\leq ${hi}$의 $${hi - lo + 1}$개이다`;
          return `$y=${y}$이면 ${from}, 금액의 조건에서 $${hi}$ 이하이므로 ${got}.`;
        });
        const at = item.steps.findIndex(
          (l) => typeof l === "string" && l.startsWith("$y$마다"),
        );
        if (at < 0) throw Error("y마다의 줄이 없습니다.");
        return swap(
          item,
          at,
          `$y$마다 $x$의 아래 끝은 열량의 조건에서 얻은 수와 $1$ 가운데 큰 쪽이고, 위 끝은 금액의 조건에서 정해진다. ${each.join(" ")}`,
        );
      },
      count: 5,
    }),
    "product-range-min": more<
      [number, number, number, number, number, number, number]
    >({
      domain: "p, q, r, s ±1~5, t는 짝수 ±2~10, 범위 lo<hi(-5~8)",
      when: "두 조건이 범위의 양 끝을 정하고, 꼭짓점이 범위 밖에 있다(풀이 함수가 던진다).",
      branch: "꼭짓점이 범위의 왼쪽 밖 / 오른쪽 밖",
      load: "정답의 절댓값 150 이하",
      each: () =>
        draw(
          "x03-range-min",
          3000,
          ...Array(4).fill(nonzero(5)),
          [-10, -8, -6, -4, -2, 2, 4, 6, 8, 10],
          span(-5, 6),
          span(1, 4),
        ).map(
          ([p, q, r, s, t, lo, w]) =>
            [p, q, r, s, t, lo, lo + w] as [
              number,
              number,
              number,
              number,
              number,
              number,
              number,
            ],
        ),
      test: (p, q, r, s, t, lo, hi) => {
        const f = (x: number) => x * x + t * x + p * s + q * r;
        return big([f(lo), f(hi)], 150) && "수가 큼";
      },
      // 다루는 것은 대각선 성분의 합인 이차식과 범위이다.
      same: (p, q, r, s, t, lo, hi) => [
        `prm:${t},${p * s + q * r},${lo},${hi}`,
      ],
      count: 5,
    }),
    "cube-entries-cubic": more<[number[], number, string]>({
      domain:
        "합이 0인 세 정수 근 ±1~6, 조건은 a 또는 b 또는 a+b에 대한 부등식 하나",
      when: "조건이 근 가운데 하나만 고른다(풀이 함수가 던진다).",
      branch:
        "세 근이 서로 다름 / 중근이 있음(중근 꼴은 근의 크기로만 갈려 r=2, 3, 4의 셋뿐이다)",
      load: "정답의 절댓값 330 이하(중근 r=4가 320)",
      each: () => {
        const out: [number[], number, string][] = [];
        for (const [r1, r2, which, lim] of draw(
          "x03-cube-entries",
          6000,
          span(-6, 6),
          span(-6, 6),
          span(0, 5),
          span(-8, 16),
        )) {
          const r3 = -(r1 + r2);
          if (Math.abs(r3) > 8 || r1 === 0 || r2 === 0 || r3 === 0) continue;
          const roots = [r1, r2, r3].sort((x, y) => y - x);
          const U = -(
            roots[0] * roots[1] +
            roots[1] * roots[2] +
            roots[0] * roots[2]
          );
          const cond = [
            `b<${lim}`,
            `b>${lim}`,
            `a>${lim}`,
            `a<${lim}`,
            `a+b<${lim}`,
            `a+b>${lim}`,
          ][which];
          const ok = [...new Set(roots)].filter((a) => {
            const b = U - a * a;
            const l = cond.startsWith("a+b")
              ? a + b
              : cond.startsWith("a")
                ? a
                : b;
            return cond.includes("<") ? l < lim : l > lim;
          });
          if (ok.length === 1) out.push([roots, ok[0], cond]);
        }
        return out;
      },
      test: (roots, a) => {
        const U = -(
          roots[0] * roots[1] +
          roots[1] * roots[2] +
          roots[0] * roots[2]
        );
        const b = U - a * a;
        return big([a ** 3 + 2 * a * b], 330) && "수가 큼";
      },
      // 세 근의 부호를 모두 바꾸면 A의 a가 -a로 바뀌어 같은 꼴이 된다.
      same: (roots) => {
        const s = (rs: number[]) => [...rs].sort((x, y) => x - y).join(",");
        return [`cec:${[s(roots), s(roots.map((r) => -r))].sort()[0]}`];
      },
      // 경계를 1 옮겨도 고르는 근이 그대로인 조건은 그 경계가 답에 닿지 않는다(변조 시험). 미리 걸어 보고 버린다.
      audit: (...a) => steady(specOf("cube-entries-cubic"), a),
      // 늘린 중근 꼴 셋이 공개-144의 배수였다(HC10403x 검토 146~148 — 근의 배수는 같은 문항이다).
      // 공개 다섯이 4 : 1(세 근이 서로 다름 : 중근)이라 서로 다른 근의 갈래에는 더 둘 자리가 없고, 중근 꼴은 모두
      // 공개-144(근 -1, -1, 2)의 배수이다. 비슷한 것으로 채우지 않고 늘리지 않는다.
      count: 0,
    }),
    "profit-price-bound": more<[string[], number[][], number[], number[]]>({
      domain:
        "개수 8~30, 첫째 · 둘째 상품의 판매가 1000~3000과 원가(판매가의 55~70%), 셋째 상품의 원가 500~3000(100 간격)",
      when: "세 조건이 모두 개수를 바꾸고 사이에 100의 배수가 둘 이상(풀이 함수가 던진다).",
      branch: "위 끝을 정하는 가게가 셋째 상품을 더 많이 / 적게 판 가게",
      load: "이익 30만 원 이하",
      each: () => {
        const N = span(8, 30);
        const S = steps(1000, 3000, 100);
        const R = [55, 60, 65, 70];
        const out: [string[], number[][], number[], number[]][] = [];
        for (const [g, a, b, c, d, e, f, h, i, j, s1, r1, s2, r2, c3] of draw(
          "x03-profit-bound",
          8000,
          span(0, 4),
          ...Array(9).fill(N),
          S,
          R,
          S,
          R,
          steps(500, 3000, 100),
        )) {
          const C = [(s1 * r1) / 100, (s2 * r2) / 100, c3];
          if (C.some((v) => v % 10 !== 0)) continue;
          out.push([
            names("profit-price-bound", 0)[g],
            [
              [a, b, c],
              [d, e, f],
              [h, i, j],
            ],
            [s1, s2],
            C,
          ]);
        }
        return out;
      },
      same: (_g, H) => [tableKey(H)],
      // 공개한 판의 풀이 함수는 이익이 가장 많아야 하는 가게가 셋째 상품을 가장 적게 판 경우만 만든다(그렇지 않으면
      // 던진다). 그래서 두 이익 조건이 언제나 같은 쪽(위 끝)의 한계이고, 느슨한 쪽은 빼도 답이 같다(HC10403x 검토
      // 149~151). 하나는 아래 끝, 하나는 위 끝이 되게 수를 바꿀 수 없어 늘리지 않는다.
      count: 0,
    }),
  },
};
