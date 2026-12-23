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
import { mul, type M } from "./kit";
import { m03a } from "./m03a";
import { m03b } from "./m03b";
import { m03c } from "./m03c";
import { x03extra } from "./x03extra";
import { draw, m2, nonzero, pairKey, span, squareKey, steady, tableKey } from "./xkit";

type Any = readonly unknown[];
const published = [...m03a, ...m03b, ...m03c];
const specOf = (key: string) => published.find((s) => s.key === key)!;
/**
 * 보기 다섯에서 부호만 다른 짝이 «정답과 그 부호를 바꾼 값» 하나뿐이면 그 오답을 걷고 다시 놓는다(HC10104 재검토 5).
 * 정답 자리의 목표는 마지막 조건(0~4)이다.
 */
const unsigned = (item: HighCase, ...args: unknown[]) => signSafe(item, Number(args[args.length - 1]));
/** 공개한 유형의 조건값(이름 목록을 다시 쓸 때) */
const pub = (key: string) => published.find((s) => s.key === key)!.args as unknown as Any[];
const names = (key: string, at: number) => pub(key).map((a) => a[at] as string[]);
const big = (vs: readonly number[], lim: number) => vs.some((v) => Math.abs(v) > lim);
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

export const x03: HighExpansion = {
  lesson: "HC10403",
  extra: x03extra,
  // 늘리지 않는 공개 유형의 «같은 수» 열쇠. 세 행렬의 크기만으로 진술을 따지므로 크기의 묶음을 쓴다.
  same: {
    "product-claims": (A: M, B: M, C: M) => [
      `pc:${[A, B, C].map((m) => `${m.length}x${m[0].length}`).sort().join(",")}`,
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
        draw("x03-product-entry", 1200, ...Array(8).fill(nonzero(4)), span(0, 3), UNDER).map(
          ([a, b, c, d, e, f, g, h, at, u]) =>
            [m2(a, b, c, d), m2(e, f, g, h), POS4[at], u] as [M, M, [number, number], number],
        ),
      test: (A, B, [i, j]) => big([mul(A, B)[i][j]], 30) && "수가 큼",
      same: (A, B) => [pairKey(A, B)],
      patch: unsigned,
      count: 5,
    }),
    "computable-product": more<[M, M, M, string[]]>({
      domain: "세 행렬의 크기 1×2, 2×1, 1×3, 3×1, 2×3, 3×2, 2×2, 3×3",
      when: "보기 다섯 가운데 계산할 수 있는 곱이 하나뿐이고, 나머지 넷은 공개한 판의 세 잘못 가운데 하나로 설명된다.",
      branch: "정답이 서로 다른 두 행렬의 곱 / 정사각행렬의 제곱(공개한 판이 앞 갈래에 넷이라 뒤 갈래로 채운다)",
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
        for (const [ia, ib, ic, salt] of draw("x03-computable", 500, I, I, I, span(0, 8))) {
          const [sa, sb, sc] = [SIZES[ia], SIZES[ib], SIZES[ic]];
          const size: Record<string, number[]> = { A: sa, B: sb, C: sc };
          const all = ["AB", "BA", "AC", "CA", "BC", "CB", "A^2", "B^2", "C^2"];
          const parts = (x: string) => (x.endsWith("^2") ? [x[0], x[0]] : [x[0], x[1]]);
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
          const four = [...no.slice(salt % no.length), ...no.slice(0, salt % no.length)].slice(0, 4);
          out.push([filled(sa[0], sa[1], salt), filled(sb[0], sb[1], salt + 1), filled(sc[0], sc[1], salt + 2), [ans, ...four]]);
        }
        return out;
      },
      // 크기의 묶음만 읽으므로, 이름을 바꾸거나 모두 전치한 크기의 묶음은 같은 문항이다.
      same: (A, B, C) => {
        const one = (ms: M[]) => ms.map((m) => `${m.length}x${m[0].length}`).sort().join(",");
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
        draw("x03-cube-entry", 1200, span(-3, 3), nonzero(3), nonzero(3), span(-3, 3), span(0, 3)).map(
          ([a, b, c, d, at]) => [m2(a, b, c, d), POS4[at]] as [M, [number, number]],
        ),
      test: (A, [i, j]) =>
        (A[0][0] === 0 && A[1][1] === 0 && "대각선이 모두 0") ||
        (big([mul(mul(A, A), A)[i][j]], 60) && "수가 큼"),
      same: (A) => [squareKey(A)],
      // 공개 다섯과 합친 여덟에서 한 갈래가 넷을 넘지 않아야 하므로 셋.
      count: 3,
    }),
    "sales-table-entry": more<[string[], string[], M, M, [number, number]]>({
      domain: "개수 12~40, 값 2000~6000(500 간격), 재료비 600~2400(100 간격), 이름은 공개한 판의 다섯 묶음",
      when: "재료비가 값보다 작다.",
      branch: "판매액 / 재료비",
      load: "곱의 성분 30만 원 이하",
      each: () => {
        const N = steps(12, 40, 2);
        const PRICE = steps(2000, 6000, 500);
        const COST = steps(600, 2400, 100);
        return draw("x03-sales", 800, span(0, 4), N, N, N, N, PRICE, COST, PRICE, COST, span(0, 3)).map(
          ([k, a, b, c, d, p1, c1, p2, c2, at]) =>
            [names("sales-table-entry", 0)[k], names("sales-table-entry", 1)[k], m2(a, b, c, d), m2(p1, c1, p2, c2), POS4[at]] as [
              string[],
              string[],
              M,
              M,
              [number, number],
            ],
        );
      },
      test: (_i, _d, A, B) =>
        (B.some((r) => r[1] >= r[0]) && "재료비가 값 이상") || (B[0][0] === B[1][0] && "값이 같음") || (big(mul(A, B).flat(), 300000) && "수가 큼"),
      same: (_i, _d, A, B) => [pairKey(A, B)],
      count: 3,
    }),
    "column-product-unknowns": more<[number, number, number, number, number, number]>({
      domain: "a, b, 두 성분 p, q, 열 행렬의 성분 x, y 모두 ±1~4",
      when: "풀이 함수의 채점 줄이 대안과 오류를 계산으로 견준다(오류가 정답과 같으면 던진다).",
      branch: "곱에 0인 성분이 있음 / 없음(판단은 같아 넷)",
      load: "곱의 성분의 절댓값 20 이하",
      each: () => draw("x03-column-product", 1200, ...Array(6).fill(nonzero(4))) as [number, number, number, number, number, number][],
      test: (a, b, p, q, x, y) => big([a * x + p * y, q * x + b * y], 20) && "수가 큼",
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
                if (m !== k && r !== k) out.push([filled(m, k, m + r), filled(r, s, k + s)]);
        return out;
      },
      same: (A, C) => [`ms:${A.length},${A[0].length},${C.length},${C[0].length}`],
      count: 3,
    }),
    /* ── 응용 ── */
    "square-entry-unknown": more<[number, number, number, number, number]>({
      domain: "a의 값 ±1~6, b ±1~5, (1, 2) 성분 p ±1~4, (2, 1) 성분 q ±1~5, 정답 자리 0~4",
      when: "실제 잘못으로 센 정수 오답이 넷 이상(나누어떨어지지 않는 잘못은 보기로 쓰지 않는다).",
      branch: "곱해지는 성분이 양수 / 음수(판단은 같아 다섯까지)",
      load: "주어진 성분의 절댓값 40 이하",
      each: () =>
        draw("x03-square-entry-unknown", 1500, nonzero(6), nonzero(5), nonzero(4), nonzero(5), UNDER) as [
          number,
          number,
          number,
          number,
          number,
        ][],
      test: (x, b, p) => big([p * (x + b)], 40) && "수가 큼",
      same: (x, b, p, q) => [squareKey(m2(x, p, q, b))],
      // 수 보기는 작은 것부터 놓여 정답 자리가 값으로 정해진다. 정수인 실제 잘못이 넷인 조건은 정답이 ③ · ⑤에만
      // 놓여(나누어떨어지지 않는 잘못이 빠진다) 셋 이상이면 한 번호가 삼분의 일을 넘는다. 둘은 공개 다섯(3 : 2)과
      // 합친 일곱에서 한 갈래가 셋을 넘을 수 없어 하나.
      count: 1,
    }),
    "two-orders-scalar": more<[number, number, number, number, number]>({
      domain: "열 행렬의 성분 p, k와 행 행렬의 성분 q, a 모두 ±1~5, 정답 자리 0~4",
      when: "실제 잘못으로 센 서로 다른 오답이 넷 이상.",
      branch: "모르는 성분이 양수 / 음수(판단은 같아 다섯까지)",
      load: "BA의 성분의 절댓값 30 이하",
      each: () => draw("x03-two-orders", 1500, ...Array(4).fill(nonzero(5)), UNDER) as [number, number, number, number, number][],
      test: (p, k, q, a) => big([q * p + k * a], 30) && "수가 큼",
      same: (p, k, q, a) => [pairKey([[p], [k]], [[q, a]])],
      count: 5,
    }),
    "both-orders-entries": more<[M, M, [number, number], [number, number]]>({
      domain: "2×3 행렬과 3×2 행렬의 성분 -2~4, AB의 자리 넷, BA의 자리 아홉",
      when: "두 곱의 크기가 다르다(2×2와 3×3).",
      branch: "BA의 대각선 위 / 밖의 성분(판단은 같아 다섯까지)",
      load: "합의 절댓값 30 이하",
      each: () => {
        const POS9 = span(0, 2).flatMap((i) => span(0, 2).map((j) => [i, j] as [number, number]));
        const E = span(-2, 4);
        return draw("x03-both-orders", 1500, ...Array(12).fill(E), span(0, 3), span(0, 8)).map(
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
      domain: "개수 10~50(5 간격), 판매가 600~5000(100 간격), 원가는 판매가보다 작다, 이름은 공개한 판의 다섯 묶음",
      when: "이익이 양수이다.",
      branch: "제1행의 가게 / 제2행의 가게",
      load: "곱의 성분 50만 원 이하",
      each: () => {
        const N = steps(10, 50, 5);
        const SALE = steps(600, 5000, 100);
        const RATE = [50, 60, 65, 70, 75, 80];
        return draw("x03-profit", 1000, span(0, 4), ...Array(6).fill(N), SALE, RATE, SALE, RATE, SALE, RATE, [0, 1]).map(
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
          (B.flat().some((v) => !Number.isInteger(v) || v % 10 !== 0) && "원가가 10원 단위가 아님") ||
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
      each: () => draw("x03-square-off", 1200, ...Array(4).fill(nonzero(4))) as [number, number, number, number][],
      test: (p, q, a, b) =>
        (p + q === 0 && "a, b가 정해지지 않음") || (p === q && "대각선이 같음") || (big([(p + q) * a, (p + q) * b, p * p + a * b], 30) && "수가 큼"),
      same: (p, q, a, b) => [squareKey(m2(p, a, b, q))],
      count: 5,
    }),
    "cheaper-store-tables": more<[string[], M, M]>({
      domain: "개수 10~50(5 간격), 두 가게의 값 500~3500(100 간격), 이름은 공개한 판의 다섯 묶음",
      when: "두 반이 서로 다른 가게를 고르고, 두 금액이 같은 반이 없다.",
      branch: "해님반이 가게 가 / 나",
      load: "곱의 성분 30만 원 이하",
      each: () => {
        const N = steps(10, 50, 5);
        const P = steps(500, 3500, 100);
        return draw("x03-cheaper", 2500, span(0, 4), ...Array(6).fill(N), ...Array(6).fill(P)).map(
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
        (B.some((r) => Math.abs(r[0] - r[1]) > 600 || r[0] === r[1]) && "두 가게의 값이 너무 다르거나 같음") ||
        (big(mul(A, B).flat(), 300000) && "수가 큼"),
      same: (_n, A, B) => [pairKey(A, B)],
      count: 5,
    }),
    /* ── 심화하 ── */
    "fourth-power-entry": more<[number, number, number, number]>({
      domain: "A=(t, a; b, t)의 a, b ±1~4, 고르는 t ±1~4, 정답 자리 0~4",
      when: "A^3의 (1, 1) 성분의 부호로 t가 갈린다(풀이 함수가 던진다). 보기에 «정답과 그 부호를 바꾼 값»만 짝으로 남지 않는다.",
      branch: "A^3의 성분의 부호가 t의 부호와 같음 / 다름",
      load: "정답의 절댓값 500 이하",
      each: () => draw("x03-fourth-power", 1500, nonzero(4), nonzero(4), nonzero(4), UNDER) as [number, number, number, number][],
      test: (a, b, t) => {
        const A = m2(t, a, b, t);
        return big([mul(mul(mul(A, A), A), A)[0][1]], 500) && "수가 큼";
      },
      same: (a, b, t) => [squareKey(m2(t, a, b, t))],
      patch: unsigned,
      // 부호 짝 하나만 남는 보기를 걷은 뒤 새 조건은 정답이 ① · ⑤에만 놓여(수 보기는 값의 차례로 놓인다) 셋이면 한
      // 번호가 둘이 되고, 둘은 공개 다섯(3 : 2)과 합친 일곱에서 한 갈래가 셋을 넘을 수 없어 하나.
      count: 1,
    }),
    "unknown-prices": more<[string[], string[], M, number, number, number]>({
      domain: "두 사람의 개수 1~6, 셋째 사람의 첫째 물건 개수 c 1~6, 값 x, y 300~3000(100 간격), 이름은 공개한 판의 다섯 묶음",
      when: "두 조건이 모두 n을 가르고, 셋째 사람의 개수가 앞의 두 사람의 합이나 차가 아니다(풀이 함수가 던진다).",
      branch: "가능한 n의 개수",
      load: "금액 3만 원 이하",
      each: () => {
        const C = span(1, 6);
        const V = steps(300, 3000, 100);
        return draw("x03-unknown-prices", 2500, span(0, 4), C, C, C, C, C, V, V).map(
          ([k, a, b, c, d, e, x, y]) =>
            [names("unknown-prices", 0)[k], names("unknown-prices", 1)[k], m2(a, b, c, d), e, x, y] as [
              string[],
              string[],
              M,
              number,
              number,
              number,
            ],
        );
      },
      test: (_p, _g, A, _c, x, y) =>
        (x === y && "값이 같음") || (A[0][0] * A[1][1] === A[0][1] * A[1][0] && "두 등식이 비례") || (big(mul(A, [[x], [y]]).flat(), 30000) && "수가 큼"),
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
      each: () => draw("x03-outer-product", 1200, ...Array(4).fill(nonzero(4))) as [number, number, number, number][],
      test: (p, q, x, y) => {
        const s = p * y + q * x;
        const A = mul([[p], [x]], [[y, q]]);
        return (s === 0 && "py+qx가 0") || (big([p * q * s, p * y * s * s, mul(mul(A, A), A)[1][1]], 400) && "수가 큼");
      },
      same: (p, q, x, y) => [squareKey(mul([[p], [x]], [[y, q]]))],
      count: 5,
    }),
    "unknown-count-calories": more<[string[], number, number, number, number, [number, number, number, number]]>({
      domain: "주문 수 a, b 3~20, 아는 개수 p, q 3~15, 값 3000~9000(500 간격), 열량 200~800(10 간격), 이름은 공개한 판의 다섯 묶음",
      when: "믿음반이 금액을 더 내고, 사랑반의 열량이 더 많다(풀이 함수가 던진다).",
      branch: "어느 반이 첫째 음식을 더 많이 주문했는가",
      load: "금액 50만 원 이하",
      each: () => {
        const N = span(3, 20);
        const K = span(3, 15);
        const W = steps(3000, 9000, 500);
        const L = steps(200, 800, 10);
        return draw("x03-calories", 3000, span(0, 4), N, N, K, K, W, L, W, L).map(
          ([i, a, b, p, q, m1, k1, m2v, k2]) =>
            [names("unknown-count-calories", 0)[i], a, b, p, q, [m1, k1, m2v, k2]] as [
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
      same: (_f, a, b, p, q, [m1, k1, m2v, k2]) => [pairKey(m2(a, p, q, b), m2(m1, k1, m2v, k2))],
      count: 5,
    }),
    "square-root-integer": more<[number, number, number]>({
      domain: "(1, 1) 성분 p ±1~5, b ±2~6, a ±1~4",
      when: "버리는 b로 구한 a가 정수가 아니고, 기준 1의 오류대로 끝까지 계산하면 답과 다르다(풀이 함수가 던진다).",
      branch: "양수 b를 택함 / 음수 b를 택함",
      load: "정답의 절댓값 200 이하",
      each: () => draw("x03-square-root", 800, nonzero(5), [2, 3, 4, 5, 6, -2, -3, -4, -5, -6], nonzero(4)) as [number, number, number][],
      test: (p, b, a) => (p + b === 0 && "a가 정해지지 않음") || (big([a * (p * p + p * b + b * b)], 200) && "수가 큼"),
      same: (p, b, a) => [squareKey(m2(p, a, 0, b))],
      count: 5,
    }),
    /* ── 심화중 ── */
    "symmetric-square-cases": more<[number, number, [number, number], number]>({
      domain: "a, b ±1~5(|a|≠|b|), 묻는 식의 계수는 공개한 판과 같은 꼴(일곱 가지), 정답 자리 0~4",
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
        return draw("x03-symmetric-square", 1200, nonzero(5), nonzero(5), span(0, 6), UNDER).map(
          ([a, b, k, u]) => [a, b, COEF[k], u] as [number, number, [number, number], number],
        );
      },
      test: (a, b) => (Math.abs(a) === Math.abs(b) && "a+b나 a-b가 0") || (a * a + b * b > 50 && "수가 큼"),
      // 주어지는 것은 A²뿐이라, A²가 같으면(부호를 바꾼 2ab 포함) 조건과 묻는 식만 다른 같은 문항이다.
      same: (a, b) => [squareKey(m2(a, b, b, a)), `ssc:${a * a + b * b},${Math.abs(2 * a * b)}`],
      count: 5,
    }),
    "delivery-fee-store": more<[number, string[], number[], M, number, number]>({
      domain: "개수 3~6, 값 900~2500(100 간격), 기준 18000~26000(1000 간격), 배송비 1500~3000(500 간격), 이름은 공개한 판의 다섯 묶음",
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
            [form, names("delivery-fee-store", 1)[k], [x1, x2, x3], [[a, b, c], [d, e, f], [g, h, i]], N, F] as [
              number,
              string[],
              number[],
              M,
              number,
              number,
            ],
        );
      },
      test: (_f, _g, x, B) => {
        const raw = mul([x], B)[0];
        return Math.max(...raw) - Math.min(...raw) > 4000 && "가게 사이의 금액 차가 큼";
      },
      same: (_f, _g, x, B) => [pairKey([x], B)],
      count: 5,
    }),
    "cube-real-root": more<[number, number]>({
      domain: "A=(p, a; a, p)의 p 1~4, a ±1~5",
      when: "A^3의 (1, 2) 성분의 삼차방정식이 실근 하나를 갖는다(풀이 함수가 던진다).",
      branch: "양수 근 / 음수 근(a를 -a로 바꾼 짝은 같은 문항이라 셋)",
      load: "주어진 성분의 절댓값 400 이하",
      each: () => draw("x03-cube-real-root", 200, span(1, 5), nonzero(6)) as [number, number][],
      test: (p, a) => big([a * (3 * p * p + a * a)], 400) && "수가 큼",
      // 행렬이 주어지지 않고 A^3의 한 성분만 주어진다. 같은 꼴(a, b; b, a)의 A^2 전체가 주어지는
      // symmetric-square-cases와는 주어진 것이 달라, 이 유형 안에서만 행렬로 센다.
      same: (p, a) => [`crr:${squareKey(m2(p, a, a, p))}`],
      count: 3,
    }),
    "size-pairs-max": more<[M, number]>({
      domain: "A의 크기 1~3 × 1~3, 성분의 개수의 합 12~40",
      when: "자연수 짝이 셋 이상(풀이 함수가 던진다).",
      branch: "최댓값이 한 번 / 두 번 나옴",
      load: "크기만 읽는다",
      each: () => {
        const out: [M, number][] = [];
        for (const r of span(1, 3)) for (const c of span(1, 3)) for (const N of span(12, 40)) out.push([filled(r, c, r * 3 + c + N), N]);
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
      each: () => draw("x03-square-given-whole", 1200, ...Array(3).fill(nonzero(5))) as [number, number, number][],
      test: (a, b, c) => big([a * a + b, b * (a + c), a + c, b + c * c], 40) && "수가 큼",
      same: (a, b, c) => [squareKey(m2(a, b, 1, c))],
      count: 5,
    }),
    "unknown-counts-sold": more<[string[], number, M, number, number, number, string]>({
      domain: "셋째 상품의 개수 k 2~20, 판매가 · 원가(100 간격, 원가가 작다), 두 개수 x, y 3~30, 원가 조건 «이상» · «이하», 이름은 공개한 판의 다섯 묶음",
      when: "두 조건을 함께 써야 순서쌍이 하나로 정해진다(풀이 함수가 던진다).",
      branch: "첫째 상품이 더 많이 팔림 / 둘째 상품이 더 많이 팔림",
      load: "금액 10만 원 이하",
      each: () => {
        const S = steps(800, 9000, 100);
        const R = [55, 60, 65, 70];
        const out: [string[], number, M, number, number, number, string][] = [];
        for (const [g, k, s1, r1, s2, r2, s3, r3, x, y, op, d] of draw(
          "x03-counts-sold",
          5000,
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
          out.push([names("unknown-counts-sold", 0)[g], k, B, x, y, T, op ? "이하" : "이상"]);
        }
        return out;
      },
      test: (_g, _k, _B, x, y) => x === y && "개수가 같음",
      same: (_g, k, B, x, y) => [pairKey([[x, y, k]], B)],
      count: 5,
    }),
    /* ── 심화상 ── */
    "cubic-power-claims": more<[number, number, boolean, number, number]>({
      domain: "A=(a, 1; c, 0)의 c ±1~6, ㄱ의 a ±1~3, ㄷ의 정수 근 r ±1~5(k=r³+2cr), 정답 자리 1~5",
      when: "ㄷ의 정수 근이 하나이고 남은 이차식이 중근이 아니며, ㄱ · ㄴ의 흔한 오류가 참을 내지 않는다(풀이 함수가 던진다).",
      branch: "ㄴ이 옳음 / 옳지 않음",
      load: "k의 절댓값 200 이하",
      each: () =>
        draw("x03-cubic-claims", 2000, nonzero(6), nonzero(3), [1, 0], nonzero(5), span(1, 5)).map(
          ([c, a1, t1, r, slot]) => [c, a1, t1 === 1, r ** 3 + 2 * c * r, slot] as [number, number, boolean, number, number],
        ),
      test: (_c, _a, _t, k) => (k === 0 && "k가 0") || (big([k], 200) && "수가 큼"),
      // a를 -a로 바꾸면(대각선 밖의 부호를 함께 바꾸고 전체에 -1을 곱함) ㄱ의 값과 ㄷ의 k만 부호가 바뀐다.
      same: (c, a1, _t, k) => [`cpc:${c},${Math.abs(k)}`, `cpa:${c},${Math.abs(a1)}`],
      count: 5,
    }),
    "cubic-inequality-integers": more<[number, number, number, number, number]>({
      domain: "A=(p, a; a, p)의 p 1~4, 경계 m 2~6(k=(m²+3p²)/2p가 정수), R은 m+1~m+6, 정답 자리 0~4",
      when: "삼차부등식의 경계 m과 이차부등식의 끝 R이 정수이고 R>m(풀이 함수가 던진다).",
      branch: "정수의 합 / 정수의 개수(같은 p, m, R로 둘을 묻지 않는다)",
      load: "주어진 수 300 이하",
      each: () => {
        const out: [number, number, number, number, number][] = [];
        for (const [form, p, m, dR, u] of draw("x03-cubic-ineq", 600, [0, 1], span(1, 4), span(2, 6), span(1, 6), UNDER)) {
          const k = (m * m + 3 * p * p) / (2 * p);
          if (Number.isInteger(k)) out.push([form, p, k, m + dR, u]);
        }
        return out;
      },
      test: (_f, p, _k, R) => big([p ** 3 + 3 * p * R * R], 300) && "수가 큼",
      same: (_f, p, k, R) => [`cii:${p},${k},${R}`],
      patch: unsigned,
      count: 5,
    }),
    "exact-cost-pairs": more<[string[], M, number, number]>({
      domain: "값 500~2000(100 간격), 열량 100~400(50 간격), 금액 상한 5000~10000(500 간격), 열량 하한 800~2500(50 간격)",
      when: "열량의 조건이 세는 수를 바꾸고 두 경계 위에 순서쌍이 있다(풀이 함수가 던진다).",
      branch: "같은 값으로 첫째 / 둘째 간식의 열량이 큼",
      load: "순서쌍 30개 이하",
      each: () => {
        const P = steps(500, 2000, 100);
        const K = steps(100, 400, 50);
        return draw("x03-exact-cost", 6000, span(0, 4), P, K, P, K, steps(5000, 10000, 500), steps(800, 2500, 50)).map(
          ([i, p1, k1, p2, k2, C, Kc]) => [names("exact-cost-pairs", 0)[i], m2(p1, k1, p2, k2), C, Kc] as [string[], M, number, number],
        );
      },
      test: (_f, B) => B[0][1] * B[1][0] === B[1][1] * B[0][0] && "열량과 값의 비가 같음",
      same: (_f, B, C, K) => [`ecp:${tableKey(B)}`, `ecp2:${B[0][0]},${B[1][0]},${C}`, `ecp3:${B[0][1]},${B[1][1]},${K}`],
      count: 5,
    }),
    "product-range-min": more<[number, number, number, number, number, number, number]>({
      domain: "p, q, r, s ±1~5, t는 짝수 ±2~10, 범위 lo<hi(-5~8)",
      when: "두 조건이 범위의 양 끝을 정하고, 꼭짓점이 범위 밖에 있다(풀이 함수가 던진다).",
      branch: "꼭짓점이 범위의 왼쪽 밖 / 오른쪽 밖",
      load: "정답의 절댓값 150 이하",
      each: () =>
        draw("x03-range-min", 3000, ...Array(4).fill(nonzero(5)), [-10, -8, -6, -4, -2, 2, 4, 6, 8, 10], span(-5, 6), span(1, 4)).map(
          ([p, q, r, s, t, lo, w]) => [p, q, r, s, t, lo, lo + w] as [number, number, number, number, number, number, number],
        ),
      test: (p, q, r, s, t, lo, hi) => {
        const f = (x: number) => x * x + t * x + p * s + q * r;
        return big([f(lo), f(hi)], 150) && "수가 큼";
      },
      // 다루는 것은 대각선 성분의 합인 이차식과 범위이다.
      same: (p, q, r, s, t, lo, hi) => [`prm:${t},${p * s + q * r},${lo},${hi}`],
      count: 5,
    }),
    "cube-entries-cubic": more<[number[], number, string]>({
      domain: "합이 0인 세 정수 근 ±1~6, 조건은 a 또는 b 또는 a+b에 대한 부등식 하나",
      when: "조건이 근 가운데 하나만 고른다(풀이 함수가 던진다).",
      branch: "세 근이 서로 다름 / 중근이 있음(중근 꼴은 근의 크기로만 갈려 r=2, 3, 4의 셋뿐이다)",
      load: "정답의 절댓값 330 이하(중근 r=4가 320)",
      each: () => {
        const out: [number[], number, string][] = [];
        for (const [r1, r2, which, lim] of draw("x03-cube-entries", 6000, span(-6, 6), span(-6, 6), span(0, 5), span(-8, 16))) {
          const r3 = -(r1 + r2);
          if (Math.abs(r3) > 8 || r1 === 0 || r2 === 0 || r3 === 0) continue;
          const roots = [r1, r2, r3].sort((x, y) => y - x);
          const U = -(roots[0] * roots[1] + roots[1] * roots[2] + roots[0] * roots[2]);
          const cond = [`b<${lim}`, `b>${lim}`, `a>${lim}`, `a<${lim}`, `a+b<${lim}`, `a+b>${lim}`][which];
          const ok = [...new Set(roots)].filter((a) => {
            const b = U - a * a;
            const l = cond.startsWith("a+b") ? a + b : cond.startsWith("a") ? a : b;
            return cond.includes("<") ? l < lim : l > lim;
          });
          if (ok.length === 1) out.push([roots, ok[0], cond]);
        }
        return out;
      },
      test: (roots, a) => {
        const U = -(roots[0] * roots[1] + roots[1] * roots[2] + roots[0] * roots[2]);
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
      // 공개 다섯이 4 : 1이고 중근 꼴이 셋뿐이라, 한 갈래가 절반을 넘지 않는 수는 셋.
      count: 3,
    }),
    "profit-price-bound": more<[string[], number[][], number[], number[]]>({
      domain: "개수 8~30, 첫째 · 둘째 상품의 판매가 1000~3000과 원가(판매가의 55~70%), 셋째 상품의 원가 500~3000(100 간격)",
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
          out.push([names("profit-price-bound", 0)[g], [[a, b, c], [d, e, f], [h, i, j]], [s1, s2], C]);
        }
        return out;
      },
      same: (_g, H) => [tableKey(H)],
      count: 3,
    }),
  },
};
