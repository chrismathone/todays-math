/**
 * HC10220 미지수가 2개인 연립이차방정식(2) — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `s20*.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)을 적고, 새 구조는 `x20extra.ts`에
 * 둔다. 열쇠는 `x19.ts`와 같다(`xkit.ts`): 발문의 두 식으로 만든 연립방정식의 열쇠(`slotKey`) — 평행이동 · 배수 ·
 * 부호 · x와 y의 맞바꿈, 묻는 값만 다른 것을 한 문항으로 본다. 상수 k가 남은 식(공통인 근 등)은 `familyKey`.
 * - 상수만 달라 판단이 같은 묶음(유형)은 늘린 것 다섯까지(두 갈래가 반씩이면 넷).
 * - 객관식 정답 자리는 `seat`로 조건마다 돌린다.
 *
 * 늘리지 않는 유형과 까닭:
 * - judge-statements-on-counts-of-factored-system: 조건이 <보기> 표의 차례(0~4)뿐이다. 표를 늘리는 것은 새 저작이다.
 */
import { remark, rewrong, seat } from "../../more";
import { more, type HighExpansion, type HighSpec, type Marked } from "../../spec";
import { grid, nonzero, span, spread } from "../grid";
import { ft, quadIn, rootsOf, times1, xy } from "./kit";
import { applied20, basics20, homo, kOf } from "./s20a";
import { deep20 } from "./s20b";
import { top20 } from "./s20c";
import { keepAll, keepSpecs, keys, lonePair, retextBy, slotKey, steady, systemKey } from "./xkit";
import { x20Extra } from "./x20extra";
import { KEEP } from "./x20keep";

type N = number;
const pick = <T>(list: readonly T[], salt: string, cap = 1500): T[] => spread(list, salt).slice(0, cap);
const seated = <T extends unknown[]>(list: readonly T[]) => list.map((a) => [...a, seat(a)] as [...T, N]);
const square = (v: N) => v >= 0 && Number.isInteger(Math.sqrt(v));
const S20 = [...basics20, ...applied20, ...deep20, ...top20];
const spec = (key: string): HighSpec => {
  const s = S20.find((x) => x.key === key);
  if (!s) throw Error(`${key} 유형이 없습니다.`);
  return s;
};
/** 풀이 함수가 받아들이는 조건만 남긴다(후보가 많아 앞에서 자를 때, 자르기 전에 거른다). */
const makes = <T extends unknown[]>(key: string, list: readonly T[]) => {
  const s = spec(key);
  return list.filter((a) => {
    try {
      s.make(...a);
      return true;
    } catch {
      return false;
    }
  });
};
/** 객관식 보기 검사(부호만 다른 짝이 정답과 그 부호를 바꾼 값뿐이면 버린다) */
const lone = (key: string) => lonePair(spec(key));
/** 변조 검사(발문의 수나 부호를 하나 바꾸어도 같은 답이면 버린다) */
const firm = (key: string) => steady(spec(key));
/** 발문의 두 식(앞의 둘)으로 만든 열쇠 */
const bySlots = (key: string) => slotKey(spec(key));
/** 상수 k가 남은 두 다항식(=0)의 열쇠 */
const byPolys = (key: string) => slotKey(spec(key), (s) => [`${s[0]}=0`, `${s[1]}=0`], true);
/** 동차식 [g0, g1, g2] 의 후보 */
const forms = (lim: N) =>
  grid(span(1, 3), span(-lim, lim), span(-lim, lim)).filter(([g0, g1, g2]) => g1 !== 0 || g2 !== 0);
const gcd = (a: N, b: N): N => (b ? gcd(b, a % b) : Math.abs(a));

export const x20: HighExpansion = {
  lesson: "HC10220",
  // 검토 12-24: 낼 조건을 고정표(`x20keep.ts`)로 묶는다 — 뺀 자리에 다른 조건이 저절로 들어오지 않는다.
  more: keepAll({
    /* ── 기본 ── */
    "positive-pair-of-homogeneous-factor": more<[N, N, N[], N, N]>({
      domain: "첫째 식 (x-ay)(x-by)=0의 a는 1~4, b는 -4~4(0 제외), 둘째 식의 동차식 계수 g0은 1~3, g1 · g2는 -3~3, 양수인 y는 1~4",
      when: "x=ay를 넣은 y²의 계수가 양수이고, 다른 경우(x=by)는 부호가 다르거나 실수인 해가 없어 양수인 해가 하나다(풀이 함수가 확인한다).",
      branch: "다른 경우의 해는 부호가 다름 / 다른 경우는 실수인 해가 없음",
      load: "둘째 식의 우변 100 이하",
      each: () =>
        pick(
          seated(
            grid(span(1, 4), nonzero(4), forms(3), span(1, 4))
              .filter(([a, b]) => a !== b)
              .map(([a, b, g, t]) => [a, b, g, t] as [N, N, N[], N]),
          ),
          "positive-pair",
        ),
      test: (a, b, g, t) => {
        const K = kOf(g, a);
        const c = K * t * t;
        return (K <= 0 && "y²의 계수") || (c > 100 && "우변이 큼") || (gcd(gcd(g[0], g[1]), g[2]) !== 1 && "공약수");
      },
      audit: lone("positive-pair-of-homogeneous-factor"),
      same: bySlots("positive-pair-of-homogeneous-factor"),
      count: 5,
    }),
    "product-xy-from-perfect-square": more<[N, N[], N, N]>({
      domain: "완전제곱식 (x-ay)²=0의 a는 ±1~4, 둘째 식의 동차식 계수 g0은 1~3, g1 · g2는 -3~3, 우변 c는 1~40",
      when: "x=ay를 넣은 y²의 값 c/K가 양의 정수다.",
      branch: "x와 y가 같은 부호 / 다른 부호",
      load: "둘째 식의 우변 40 이하",
      each: () =>
        pick(
          seated(grid(nonzero(4), forms(3), span(1, 40)).map(([a, g, c]) => [a, g, c] as [N, N[], N])),
          "perfect-square",
          4000,
        ),
      test: (a, g, c) => {
        const K = kOf(g, a);
        return (
          (!(K > 0) && "계수") ||
          (!Number.isInteger(c / K) && "y²이 정수가 아님") ||
          (gcd(gcd(g[0], g[1]), g[2]) !== 1 && "공약수")
        );
      },
      audit: lone("product-xy-from-perfect-square"),
      same: bySlots("product-xy-from-perfect-square"),
      count: 5,
    }),
    "extreme-sum-from-grouped-factors": more<[N, N, N, N]>({
      domain: "첫째 식 (x-p)(y-q)=0의 p, q는 -8~8(0 제외), 둘째 식 x²+y²=r의 r은 170 이하",
      when: "r-p², r-q²이 모두 양의 제곱수이고 p²+q²≠r(두 경우에 같은 해가 없다).",
      branch: "두 수가 같음 / 다름",
      load: "r 170 이하",
      each: () =>
        pick(
          grid(nonzero(8), nonzero(8), span(2, 170), [0, 1]).filter(
            ([p, q, r]) => r > p * p && r > q * q && square(r - p * p) && square(r - q * q) && p * p + q * q !== r,
          ),
          "extreme-sum",
        ),
      same: bySlots("extreme-sum-from-grouped-factors"),
      count: 5,
    }),
    "constant-from-common-root": more<[N, N, N]>({
      domain: "두 식 x²+bx+k, x²+dx+mk의 b, d는 -6~6, m은 ±2~4, -1",
      when: "공통인 근 α=(d-mb)/(m-1)과 k가 0이 아니다.",
      branch: "공통인 근이 정수 / 분수",
      load: "k의 절댓값 40 이하",
      each: () => pick(grid(span(-6, 6), span(-6, 6), [-3, -2, -1, 2, 3, 4]), "common-root"),
      test: (b, d, m) => {
        const al = (d - m * b) / (m - 1);
        const k = -al * al - b * al;
        return (al === 0 && "근이 0") || (k === 0 && "k가 0") || (Math.abs(k) > 40 && "k가 큼");
      },
      same: byPolys("constant-from-common-root"),
      count: 5,
    }),
    "three-pairs-from-grouped-factors": more<[N, N, N]>({
      domain: "첫째 식 (x-p)(y-q)=0의 p, q는 ±1~4, 둘째 식 x²+xy=s의 s는 ±1~20",
      when: "y=q일 때 x²+qx-s=0의 근이 유리수이고, 해가 세 쌍이다(풀이 함수가 확인한다).",
      branch: "x가 정해지는 경우의 y가 정수 / 분수",
      load: "s의 절댓값 20 이하",
      each: () => pick(grid(nonzero(4), nonzero(4), nonzero(20)), "three-pairs"),
      test: (p, q, s) => {
        try {
          rootsOf([1, q, -s]);
        } catch {
          return "근이 무리수";
        }
        return p * p + p * q === s && "같은 해";
      },
      same: bySlots("three-pairs-from-grouped-factors"),
      count: 5,
    }),
    "real-pairs-when-one-case-fails": more<[N, N, N[], N]>({
      domain: "첫째 식 (x-ay)(x-by)=0의 a, b는 ±1~5, 둘째 식의 동차식 계수 g0은 1~2, g1 · g2는 -2~2, y의 값 t는 1~3",
      when: "x=ay를 넣은 y²의 계수가 양수이고, x=by를 넣은 y²의 계수와 우변의 부호가 달라 실수인 해가 없다.",
      branch: "실수인 해의 x, y가 같은 부호 / 다른 부호",
      load: "둘째 식의 우변 60 이하",
      each: () =>
        pick(
          grid(nonzero(5), nonzero(5), forms(2).filter(([g0]) => g0 <= 2), span(1, 3))
            .filter(([a, b]) => a !== b)
            .map(([a, b, g, t]) => [a, b, g, t] as [N, N, N[], N]),
          "one-case-fails",
        ),
      test: (a, b, g, t) => {
        const [K1, K2] = [kOf(g, a), kOf(g, b)];
        const c = K1 * t * t;
        return (
          (K1 <= 0 && "계수") ||
          (c / K2 >= 0 && "다른 경우에도 해") ||
          (c > 60 && "우변이 큼") ||
          (gcd(gcd(g[0], g[1]), g[2]) !== 1 && "공약수")
        );
      },
      // 검토 12-24: 기준 1 의 흔한 오류는 그대로 하면 답이 달라지는 것(버리는 경우만 봄)으로. x²=y² 이고 둘째 식에 x², y² 이
      // 지워지면 xy 의 값이 바로 나와, 곱의 부호로 한 경우를 버리는 풀이를 기준 3 의 다른 풀이에 둔다.
      patch: (item, a, b, g, t) => {
        let out = remark(item, 1, 3, `두 경우 가운데 $x=${times1(b, "y")}$인 경우만 생각하여 실수인 해가 없다고 했다.`);
        if (a === -b && Math.abs(a) === 1 && g[0] + g[2] === 0 && g[1]) {
          const c = kOf(g, a) * t * t;
          out = remark(
            out,
            3,
            2,
            `이 경우의 $y$에 대한 이차방정식의 판별식이 음수임을 보여도 된다. 또 첫째 식에서 $x^2=y^2$이므로 둘째 식은 $${times1(g[1], "xy")}=${c}$, 곧 $xy=${ft(c / g[1])}$이고, $xy${c / g[1] > 0 ? ">" : "<"}0$이므로 $x=${times1(b, "y")}$인 경우에는 해가 없다고 보아도 된다.`,
          );
        }
        return out;
      },
      same: bySlots("real-pairs-when-one-case-fails"),
      count: 5,
    }),
    /* ── 응용 ── */
    "constants-from-roots-of-known-equation": more<[N, N, N, N]>({
      domain: "첫째 식 (x-r1)(x-r2)=0의 r1<r2는 -5~5(0 제외), 둘째 식 x²+kx+j=0의 j는 ±1~12",
      when: "두 근에서 나오는 k가 서로 다르다.",
      branch: "합이 정수 / 분수",
      load: "j의 절댓값 12 이하",
      each: () =>
        pick(
          seated(grid(nonzero(5), nonzero(5), nonzero(12)).filter(([r1, r2]) => r1 < r2)),
          "roots-of-known",
        ),
      test: (r1, r2, j) => -(r1 * r1 + j) / r1 === -(r2 * r2 + j) / r2 && "같은 k",
      audit: lone("constants-from-roots-of-known-equation"),
      same: slotKey(spec("constants-from-roots-of-known-equation"), (s) => [`${s[0]}=0`, `${s[1]}=0`], true),
      count: 5,
    }),
    "gap-of-pair-from-difference-and-sum-factors": more<[N, N, N]>({
      domain: "첫째 식 (x-y)(x+y-k)=0의 k는 ±1~12, 둘째 식 xy=m의 m은 ±1~40",
      when: "k²-4m이 양의 제곱수(x+y=k인 경우의 두 근이 정수).",
      branch: "x=y인 경우에도 실수인 해가 있음 / 없음",
      load: "m의 절댓값 40 이하",
      each: () => pick(seated(grid(nonzero(12), nonzero(40))), "gap-of-pair", 3000),
      test: (k, m) => !(k * k - 4 * m > 0 && square(k * k - 4 * m)) && "근이 정수가 아님",
      audit: lone("gap-of-pair-from-difference-and-sum-factors"),
      same: bySlots("gap-of-pair-from-difference-and-sum-factors"),
      count: 5,
    }),
    "integer-constant-from-solution-at-given-x": more<[N, N, N, N]>({
      domain: "첫째 식 (x-ay)(x-by)=0의 a, b는 ±1~5, 주는 x의 값 p는 1~10, 둘째 식 x²+ky²=c의 c는 ±1~200",
      when: "두 경우에서 나오는 k 가운데 정수가 하나뿐이다.",
      branch: "상수가 양수 / 음수",
      load: "c의 절댓값 200 이하",
      each: () =>
        pick(
          grid(nonzero(5), nonzero(5), span(1, 10), nonzero(200)).filter(([a, b]) => a < b),
          "integer-constant",
          20000,
        ),
      test: (a, b, p, c) => {
        const Nn = c - p * p;
        if (Nn === 0) return "k가 0";
        const ks = [p / a, p / b].map((y) => Nn / (y * y));
        const w = ks.filter((k) => Number.isInteger(k));
        return (w.length !== 1 && "정수인 k가 하나가 아님") || (Math.abs(w[0]) > 30 && "k가 큼");
      },
      // 정해진 k를 넣은 연립방정식의 열쇠(조건과 답을 맞바꾼 문항을 같게 본다)
      same: keys((a: N, b: N, p: N, c: N) => {
        const Nn = c - p * p;
        const k = [p / a, p / b].map((y) => Nn / (y * y)).find((v) => Number.isInteger(v))!;
        return [systemKey([`${xy(homo(a, b))}=0`, `${xy([1, 0, k, 0, 0, 0])}=${c}`])];
      }),
      count: 5,
    }),
    "rectangle-perimeter-from-square-areas": more<[N, N]>({
      domain: "가로가 세로의 a배(a는 7~9, 곧 x²=xy+a(a-1)y²), 넓이 S=at²의 t는 1~4",
      when: "세로의 길이 t가 정수다.",
      branch: "가로가 세로의 홀수 배 / 짝수 배",
      load: "넓이 150 이하",
      each: () =>
        pick(
          grid(span(7, 9), span(1, 4))
            .filter(([a, t]) => a * t * t <= 150)
            .map(([a, t]) => [a, a * t * t]),
          "square-areas",
        ),
      // 같은 a(직사각형의 모양)는 넓이가 달라도 배수로 같은 문항이다.
      same: keys((a: N) => [`sq-areas:${a}`]),
      count: 3,
    }),
    "four-pairs-from-square-of-difference": more<[N, N[], N]>({
      // 검토 12-24(53 ~ 57): y 를 x 의 식으로 나타내 x 의 이차방정식을 푸는 길, 둘째 식에서 첫째 식을 빼 x² 이 바로 나오는 길을
      // 기준 2 · 3 의 다른 풀이에 둔다.
      patch: (item, d, g, c) => {
        const [g0, g1, g2] = g;
        const v = g0 !== g2 && g1 + 2 * g2 === 0 ? (c - g2 * d * d) / (g0 - g2) : NaN;
        const r = Math.sqrt(v);
        const direct =
          v > 0 && Number.isInteger(r)
            ? ` 또 둘째 식에서 첫째 식${g2 === 1 ? "을" : `의 $${g2}$배를`} 빼면 ${g0 - g2 === 1 ? "" : `$${times1(g0 - g2, "x^2")}=${c - g2 * d * d}$, 곧 `}$x^2=${v}$이므로 $x=${r}$ 또는 $x=${-r}$이고, 이것을 $x-y=${d}$, $x-y=-${d}$에 넣어 네 해를 한꺼번에 구해도 된다(이 길이면 다음 기준도 함께 채운다).`
            : "";
        const viaX = (e: N) => {
          const raw = [g0 + g1 + g2, -g1 * e - 2 * g2 * e, g2 * e * e - c];
          const s = (raw[0] < 0 ? -1 : 1) * (gcd(gcd(raw[0], raw[1]), raw[2]) || 1);
          const q = quadIn(raw.map((v) => v / s) as [N, N, N]);
          return `근의 공식으로 $y$의 값을 구해도 된다. $y=x${e > 0 ? "-" : "+"}${Math.abs(e)}$를 둘째 식에 넣어 $x$에 대한 이차방정식 $${q}=0$을 풀어 $x$의 값을 먼저 구해도 된다.`;
        };
        return remark(remark(item, 2, 2, viaX(d) + direct), 3, 2, viaX(-d) + (direct && " 앞 기준에서 네 해를 한꺼번에 구했으면 이 기준도 채운 것으로 본다."));
      },
      domain: "첫째 식 (x-y)²=d²의 d는 1~4, 둘째 식의 동차식 계수 g0은 1~2, g1 · g2는 -2~2, 우변 c는 1~60",
      when: "x=y±d를 넣은 두 이차방정식이 모두 서로 다른 두 유리수 근을 가진다(풀이 함수가 확인한다).",
      branch: "해가 모두 정수 / 분수가 섞임",
      load: "c 60 이하",
      each: () =>
        pick(
          grid(span(1, 4), forms(2).filter(([g0]) => g0 <= 2), span(1, 60)).map(
            ([d, g, c]) => [d, g, c] as [N, N[], N],
          ),
          "four-pairs",
          20000,
        ).filter(([d, g, c]) => {
          const ok = (e: N) => {
            try {
              const r = rootsOf([g[0] + g[1] + g[2], 2 * g[0] * e + g[1] * e, g[0] * e * e - c]);
              return r[0][0] * r[1][1] !== r[1][0] * r[0][1];
            } catch {
              return false;
            }
          };
          return g[0] + g[1] + g[2] !== 0 && ok(d) && ok(-d);
        }),
      same: bySlots("four-pairs-from-square-of-difference"),
      count: 5,
    }),
    "only-one-common-root-and-constant": more<[N, N]>({
      domain: "두 식 x²+kx+cm, x²+cx+mk의 c, m은 ±1~8",
      when: "k=-m-c이고 다른 근이 겹치지 않으며, 두 식이 같아지는 경우의 근이 중근이 아니다(풀이 함수가 확인한다).",
      branch: "같아지는 경우의 근이 허근 / 실근",
      load: "cm의 절댓값 40 이하",
      each: () => pick(grid(nonzero(8), nonzero(8)), "only-one-common"),
      test: (c, m) => Math.abs(c * m) > 40 && "상수항이 큼",
      same: byPolys("only-one-common-root-and-constant"),
      count: 5,
    }),
    /* ── 심화하 ── */
    "sum-of-constants-for-real-common-root": more<[N, N, N]>({
      domain: "두 식 x²+kx+cm, x²+cx+mk의 c, m은 ±1~8",
      when: "다른 근이 겹치지 않고, 두 식이 같아지는 경우(k=c)가 중근이 아니다(풀이 함수가 확인한다).",
      branch: "같아지는 경우에도 실근이 있음 / 없음",
      load: "cm의 절댓값 40 이하",
      each: () => pick(seated(grid(nonzero(8), nonzero(8))), "real-common-root"),
      test: (c, m) => Math.abs(c * m) > 40 && "상수항이 큼",
      audit: lone("sum-of-constants-for-real-common-root"),
      // 검토 12-24(74 ③): «k 의 계수로 나누지 않음» 의 값은 같아지는 경우(k=c)를 함께 뺀 값이다. 같아지는 경우가 남는 문항에서는
      // 두 잘못을 함께 적는다(그대로면 k=c 와 더해져 다른 보기가 된다).
      patch: (item, c, m) => {
        const keep = c * c - 4 * c * m > 0;
        const v = -m * m - c * m;
        return keep
          ? rewrong(
              item,
              `$k$의 계수 $${m}$로 나누지 않아 $k=${v}$를 얻었다.`,
              `두 방정식이 같아지는 경우를 빼고, $\\alpha=${m}$인 경우에서 $k$의 계수 $${m}$로 나누지 않아 $k=${v}$를 얻었다.`,
            )
          : item;
      },
      same: byPolys("sum-of-constants-for-real-common-root"),
      count: 5,
    }),
    "extreme-product-when-both-equations-factor": more<[N, N, N, N, N]>({
      domain: "첫째 식 (x-ay)(x-by)=0의 a는 ±1~4, b는 ±1~6, 둘째 식 (x+q)(y+?)꼴의 p는 ±1~12, q는 ±1~3",
      when: "네 해가 모두 정수다(풀이 함수가 확인한다).",
      branch: "두 경우에서 같은 해가 나옴 / 네 해가 모두 다름",
      load: "p의 절댓값 12 이하",
      each: () =>
        pick(
          seated(grid(nonzero(4), nonzero(6), nonzero(12), nonzero(3)).filter(([a, b]) => a !== b)),
          "extreme-product",
          4000,
        ),
      audit: lone("extreme-product-when-both-equations-factor"),
      same: bySlots("extreme-product-when-both-equations-factor"),
      // 늘린 조건의 정답이 거의 모두 ③에 놓인다(빠뜨린 경우의 값이 정답 양쪽에 둘씩 생긴다). 공개 다섯과 함께
      // 한 번호가 셋 중 하나를 넘지 않도록 하나만 고른다(둘째는 갈래 상한 — 공개 다섯이 3:2 — 에 걸린다).
      count: 1,
    }),
    "integer-bound-for-real-solutions": more<[N, N, N, N]>({
      domain: "첫째 식 (x-ay)(x-by)=0의 a, b는 ±1~6, 둘째 식 x²-2xy+ky²=c의 c는 ±1~30, 묻는 것은 c의 부호로 정한다",
      when: "두 경우의 끝값 a²-2a, b²-2b가 다르다.",
      branch: "상수항이 양수 / 음수",
      load: "c의 절댓값 30 이하",
      each: () =>
        pick(
          grid(nonzero(6), nonzero(6), nonzero(30))
            .filter(([a, b]) => a !== b && a * a - 2 * a !== b * b - 2 * b)
            .map(([a, b, c]) => [a, b, c, c > 0 ? 0 : 1]),
          "integer-bound",
        ),
      // 답은 두 경우와 c의 부호로만 정해지므로 |c|만 다른 것은 배수로 같은 문항이다.
      same: keys((a: N, b: N, c: N) => [`ib:${Math.min(a, b)},${Math.max(a, b)}:${Math.sign(c)}`]),
      // 검토 12-24(77 ~ 81): 그 k 에서도 다른 경우의 해는 있을 수 있다 — «이 경우의 해가 없다».
      patch: (item) => retextBy(item, /이면 좌변이 \$0\$이 되어 해가 없다/g, () => "이면 좌변이 $0$이 되어 이 경우의 해가 없다"),
      count: 5,
    }),
    "two-digit-number-from-factored-relation": more<[N, N, N, N]>({
      domain: "관계 (x-t1y)(x-t2y)=0꼴의 t1<t2는 1~9, 발문의 꼴(form) 넷, 둘째 조건의 값 v는 1~162",
      when: "한 경우에서만 두 숫자가 한 자리 자연수다(풀이 함수가 확인한다).",
      branch: "버리는 경우의 숫자가 한 자리를 넘음 / 정수가 아님",
      load: "v 162 이하",
      each: () =>
        pick(
          grid(span(1, 9), span(1, 9), span(0, 3), span(1, 162)).filter(([t1, t2]) => t1 < t2),
          "two-digit",
          30000,
        ),
      same: keys((...a: [N, N, N, N]) => [
        `td:${(spec("two-digit-number-from-factored-relation").make as (...x: N[]) => { answer: string })(...a).answer}`,
      ]),
      count: 5,
    }),
    "three-solutions-with-a-shared-pair": more<[N, N, N]>({
      domain: "첫째 식 (x-p)²-y²=0의 p는 ±1~5, 둘째 식 x²+mxy+ny²=p²의 m, n은 -4~4",
      when: "두 경우에서 같은 해 (p, 0)이 나와 서로 다른 해가 세 쌍이다(풀이 함수가 확인한다).",
      branch: "해가 모두 정수 / 분수가 섞임",
      load: "계수의 절댓값 4 이하",
      each: () => pick(grid(nonzero(5), span(-4, 4), span(-4, 4)), "shared-pair"),
      // 둘째 식의 xy의 계수를 바꾸어도 같은 해가 나오는 조건을 버린다(변조 시험).
      audit: firm("three-solutions-with-a-shared-pair"),
      same: bySlots("three-solutions-with-a-shared-pair"),
      // 검토 12-24(93 · 95): 둘째 식에 xy 항이 없으면 «xy 항의 부호» 오류는 일어날 수 없다. 그때는 근의 부호 오류로 바꾸고,
      // y² 을 둘째 식에 바로 넣는 풀이를 기준 2 의 다른 풀이에 둔다.
      patch: (item, p, m) => {
        if (m !== 0) return item;
        const sq = `(x${p > 0 ? "-" : "+"}${Math.abs(p)})^2`;
        return remark(
          remark(item, 2, 3, "$x$에 대한 이차방정식을 인수분해한 뒤 근의 부호를 바꾸어 다른 $x$의 값을 얻었다."),
          2,
          2,
          `$x=${p}$이 한 근임을 확인한 뒤 근과 계수의 관계로 다른 근을 구해도 된다. 또 둘째 식에 $xy$항이 없으므로 첫째 식에서 얻은 $y^2=${sq}$을 둘째 식에 바로 넣어 $x$의 값을 구한 뒤 두 경우의 $y$의 값을 구해도 된다.`,
        );
      },
      count: 5,
    }),
    "rectangle-sides-from-diagonal-and-area": more<[N, N, N]>({
      domain: "가로 : 세로 = m : n(서로소, m>n, m은 8 이하), 넓이 S=mnt²의 t는 1~3",
      when: "세로의 길이 nt가 정수다.",
      branch: "가로가 세로의 정수 배 / 분수 배",
      load: "넓이 150 이하",
      each: () =>
        pick(
          grid(span(2, 8), span(1, 7), span(1, 3))
            .filter(([m, n, t]) => n < m && gcd(m, n) === 1 && m * n * t * t <= 150)
            .map(([m, n, t]) => [m, n, m * n * t * t]),
          "diagonal-area",
        ),
      // 같은 모양(가로 : 세로)은 넓이가 달라도 배수로 같은 문항이다.
      same: keys((m: N, n: N) => [`rs:${m},${n}`]),
      // 검토 12-24(87 ~ 91): (x+y)² 으로 놓는 오류는 비 k 가 4 보다 작으면 실수인 비가 없어 끝까지 가지 않는다 — 그때는
      // x²-y² 으로 놓는 오류로. xy 를 넣어 x²+y² 을 구한 뒤 (x+y)², (x-y)² 으로 푸는 풀이를 기준 2 의 다른 풀이에 둔다.
      patch: (item, m, n, S) => {
        const t = Math.sqrt(S / (m * n));
        const k = m * m + n * n < 4 * m * n;
        const kT = `\\dfrac{${m * m + n * n}}{${m * n}}`;
        let out = k
          ? remark(item, 1, 3, `대각선의 길이의 제곱을 $x^2-y^2$으로 놓아 $x^2-y^2=${kT}xy$로 세웠다.`)
          : item;
        const [sum, gap] = [(m + n) * t, (m - n) * t];
        out = remark(
          out,
          2,
          2,
          `$x$에 대한 이차방정식으로 보고 근의 공식을 써도 같은 두 경우를 얻는다. 또 $xy=${S}$를 첫째 식에 넣어 $x^2+y^2=${(m * m + n * n) * t * t}$을 구한 뒤 $(x+y)^2=${sum * sum}$, $(x-y)^2=${gap * gap}$에서 $x>y>0$이므로 $x+y=${sum}$, $x-y=${gap}$으로 풀어도 된다(이 길이면 다음 기준도 함께 채운다).`,
        );
        return out;
      },
      count: 5,
    }),
    /* ── 심화중 ── */
    "sum-of-integers-for-exactly-two-pairs": more<[N, N, N, N]>({
      domain: "첫째 식 (x-ay)(x-by)=0의 a, b는 ±1~5, 둘째 식 x²+xy+ky²=c의 c는 ±1~15",
      when: "두 경우의 끝값 a²+a, b²+b가 다르다.",
      branch: "상수항이 양수 / 음수",
      load: "c의 절댓값 15 이하",
      each: () =>
        pick(
          seated(
            grid(nonzero(5), nonzero(5), nonzero(15)).filter(
              ([a, b]) => a !== b && a * a + a !== b * b + b,
            ),
          ),
          "exactly-two-integers",
        ),
      audit: lone("sum-of-integers-for-exactly-two-pairs"),
      same: keys((a: N, b: N, c: N) => [`si:${Math.min(a, b)},${Math.max(a, b)}:${Math.sign(c)}`]),
      count: 5,
    }),
    "gap-of-square-from-two-surviving-cases": more<[N, N, N, N, N, N]>({
      domain: "두 정사각형의 한 변의 비 m : n(서로소, m>n, m은 7 이하), 둘째 조건의 계수 k는 2~9, 값 E는 4~400",
      when: "두 경우에서 모두 양수인 근이 하나씩 나온다(풀이 함수가 확인한다 — 받아들이는 조건만 먼저 남긴다).",
      branch: "한 변의 비가 정수 / 분수",
      load: "E 400 이하",
      each: () =>
        pick(
          makes(
            "gap-of-square-from-two-surviving-cases",
            seated(
              // k가 1이면 «한 변의 길이의 1배»로 읽힌다.
              grid(span(2, 7), span(1, 6), span(2, 9), span(4, 400), [0, 1]).filter(
                ([m, n]) => n < m && gcd(m, n) === 1,
              ),
            ),
          ),
          "gap-of-square",
        ),
      // 같은 연립방정식에서 둘레와 넓이를 묻는 것은 한 문항이다.
      audit: lone("gap-of-square-from-two-surviving-cases"),
      same: keys((m: N, n: N, k: N, E: N) => [`gs:${m},${n},${k},${E}`]),
      count: 5,
    }),
    "constant-from-maximum-of-sum": more<[N, N, N[], N]>({
      domain: "첫째 식 (x-ay)(x-by)=0의 a, b는 ±1~6, 둘째 식의 동차식 계수 g0은 1~2, g1은 -1~1, g2는 1~3, 최댓값 M은 1~8",
      when: "두 경우의 최댓값의 기준이 다르다(풀이 함수가 확인한다).",
      branch: "앞의 경우가 최댓값 / 뒤의 경우가 최댓값",
      load: "k가 분모 12 이하",
      each: () =>
        pick(
          grid(nonzero(6), nonzero(6), grid([1, 2], [-1, 0, 1], [1, 2, 3]), span(1, 8))
            .filter(([a, b]) => a !== b)
            .map(([a, b, g, M]) => [a, b, g, M] as [N, N, N[], N]),
          "maximum-of-sum",
          6000,
        ),
      test: (a, b, g) => (kOf(g, a) <= 0 || kOf(g, b) <= 0) && "계수가 양수가 아님",
      // k를 정한 연립방정식의 열쇠(최댓값과 k를 맞바꾼 문항을 같게 본다)
      same: keys((a: N, b: N, g: N[], M: N) => {
        const [Ra, Rb] = [(a + 1) ** 2 / kOf(g, a), (b + 1) ** 2 / kOf(g, b)];
        const k = (M * M) / Math.max(Ra, Rb);
        const kq = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].find((d) => Number.isInteger(Math.round(k * d * 1e9) / 1e9));
        if (!kq) throw Error("k의 분모가 큼");
        const kT = kq === 1 ? `${Math.round(k)}` : `\\frac{${Math.round(k * kq)}}{${kq}}`;
        return [systemKey([`${xy(homo(a, b))}=0`, `${xy([...g, 0, 0, 0])}=${kT}`])];
      }),
      count: 5,
    }),
    "sum-of-constants-for-exactly-three-pairs": more<[N, N, N]>({
      domain: "첫째 식 (x-p)(y-q)=0의 p, q는 ±1~4, 둘째 식 x²+ny²=k의 n은 1~3",
      when: "두 경우의 끝값 p², nq²이 다르다.",
      branch: "x가 정해진 경우의 끝값이 큼 / y가 정해진 경우의 끝값이 큼",
      load: "끝값 48 이하",
      each: () => pick(grid(nonzero(4), nonzero(4), span(1, 3)), "exactly-three"),
      test: (p, q, n) => p * p === n * q * q && "끝값이 같음",
      // x, y의 부호와 배수를 지운 열쇠
      same: keys((p: N, q: N, n: N) => {
        const g = gcd(p, q);
        return [`e3:${Math.abs(p) / g},${Math.abs(q) / g},${n}`];
      }),
      count: 5,
    }),
    "common-roots-when-leading-coefficient-is-constant": more<[N, N]>({
      domain: "두 식 kx²+bx+c, cx²+bx+k의 c는 ±1~9, b는 ±1~14",
      when: "오직 하나의 공통인 근을 갖는 k가 있다(풀이 함수가 확인한다).",
      branch: "같아지는 경우가 중근 / 같아지는 경우를 버림",
      load: "계수의 절댓값 14 이하",
      each: () => pick(grid(nonzero(9), nonzero(14)), "leading-constant"),
      same: byPolys("common-roots-when-leading-coefficient-is-constant"),
      count: 5,
    }),
    "constant-and-pair-for-exactly-one-solution": more<[N, N, N]>({
      domain: "첫째 식 (x-ay)(x-by)=0의 a, b는 ±1~5(a²<b²), 둘째 식 x²+y²+qy=k의 q는 ±1~8",
      when: "x=ay를 넣은 경우의 중근이 오직 한 쌍의 해가 된다(풀이 함수가 확인한다).",
      branch: "해가 정수 / 분수가 섞임",
      load: "q의 절댓값 8 이하",
      each: () =>
        pick(
          grid(nonzero(5), nonzero(5), nonzero(8)).filter(([a, b]) => a * a < b * b),
          "exactly-one",
        ),
      // x를 -x로(a, b의 부호), y를 -y로(q의 부호), 배수(q의 크기)를 지운 열쇠
      same: keys((a: N, b: N) => {
        const s = (u: N, v: N) => [u, v].sort((x, y) => x - y).join(",");
        return [`c1:${[s(a, b), s(-a, -b)].sort()[0]}`];
      }),
      count: 5,
    }),
    /* ── 심화상 ── */
    "product-of-constants-for-three-pairs-on-slanted-line": more<[N, N, N, N, N]>({
      domain: "첫째 식 (x-p)(x-my-b)=0의 m은 1~3, b · p는 ±1~6, 둘째 식 x²+ny²=k의 n은 1~12",
      when: "세 끝값이 정수이고 만나는 점의 k가 두 끝값보다 크다(풀이 함수가 확인한다).",
      branch: "x가 정해진 경우의 끝값이 큼 / 기울어진 경우의 끝값이 큼",
      load: "n 12 이하",
      each: () => pick(seated(grid(span(1, 3), span(1, 12), nonzero(6), nonzero(6))), "slanted-line", 6000),
      // x, y의 부호(m, b, p의 부호)와 배수(b, p)를 지운 열쇠
      audit: lone("product-of-constants-for-three-pairs-on-slanted-line"),
      same: keys((m: N, n: N, b: N, p: N) => {
        const g = gcd(b, p);
        const vs = [
          [m, b, p],
          [-m, b, p],
          [-m, -b, -p],
          [m, -b, -p],
        ].map(([u, v, w]) => `${u},${v / g},${w / g}`);
        return [`pc:${n}:${vs.sort()[0]}`];
      }),
      count: 5,
    }),
    "coefficient-product-from-squares-of-other-roots": more<[N, N]>({
      domain: "공통인 근 m은 ±1~5, 공통이 아닌 두 근의 제곱의 합 Q는 1~80",
      when: "ab=(m²-Q)/2가 정수이고 공통이 아닌 두 근이 서로 다른 정수다(풀이 함수가 확인한다).",
      branch: "공통인 근이 양수 / 음수",
      load: "Q 80 이하",
      each: () => pick(grid(nonzero(5), span(1, 80)), "other-roots"),
      same: keys((m: N, Q: N) => [`cpq:${m},${Q}`]),
      count: 5,
    }),
    "sum-of-x-plus-y-at-smallest-constant-for-three-pairs": more<[N, N, N]>({
      domain: "첫째 식 (y-cx)(y-dx)=0의 c, d는 ±1~5, 둘째 식 x²+y²+qx=k의 q는 ±1~60",
      when: "두 경우의 끝값이 다르고 답이 0이 아닌 정수(절댓값 40 이하)다. 끝값이 큰 경우가 아닌 쪽의 x+y가 0이 아니다.",
      branch: "두 기울기의 부호가 같음 / 다름",
      load: "q의 절댓값 60 이하, 답의 절댓값 40 이하",
      each: () =>
        pick(
          grid(nonzero(5), nonzero(5), nonzero(60)).filter(([c, d, q]) => {
            const [Ac, Ad] = [1 + c * c, 1 + d * d];
            if (Ac === Ad) return false;
            const [big, small, cBig, cSmall] = Ac > Ad ? [Ac, Ad, c, d] : [Ad, Ac, d, c];
            const ans = (-q * (1 + cBig) * small - 2 * q * (1 + cSmall) * big) / (2 * big * small);
            return Number.isInteger(ans) && ans !== 0 && Math.abs(ans) <= 40 && 1 + cSmall !== 0;
          }),
          "x-plus-y",
          6000,
        ),
      // 부호(x를 -x로, y를 -y로)와 배수(q)를 지운 열쇠
      same: keys((c: N, d: N) => {
        const s = (u: N, v: N) => [u, v].sort((x, y) => x - y).join(",");
        return [`sx:${[s(c, d), s(-c, -d)].sort()[0]}`];
      }),
      count: 5,
    }),
    "range-of-constant-for-exactly-two-pairs-on-shifted-line": more<[N, N, N, N]>({
      domain: "첫째 식 (x+cy)(x+dy+e)=0의 c, d는 ±1~4, e는 ±1~4, 둘째 식 x²+ny²=k의 n은 1~3",
      when: "두 일차식이 평행하지 않고, 만나는 점의 k가 끝값보다 크다(풀이 함수가 확인한다).",
      branch: "상수항이 양수인 일차식 / 음수인 일차식",
      load: "e의 절댓값 4 이하",
      each: () => pick(grid(nonzero(4), nonzero(4), nonzero(4), span(1, 3)).filter(([c, d]) => c !== d), "shifted-line"),
      // 부호(x를 -x로: c, d, e / y를 -y로: c, d)와 배수(e)를 지운 열쇠
      same: keys((c: N, d: N, e: N, n: N) => {
        const s = Math.sign(e);
        const vs = [
          [c, d, s],
          [-c, -d, s],
          [-c, -d, -s],
          [c, d, -s],
        ].map((v) => v.join(","));
        return [`rc:${n}:${vs.sort()[0]}`];
      }),
      // 검토 12-24(147 ~ 151): 답을 정하는 판단(«D 는 k 가 커질수록 커지므로» · 두 경우의 개수를 더함)이 기준 밖의 글이었다 —
      // 기준 2 · 3 에 넣는다(검산이 채점 줄마다 중간값을 맞추므로 기준을 더하지 않고 글을 옮긴다). 기준 1 의 오류는 그대로 하면
      // 답이 달라지는 «상수항 없는 경우만»으로, k 가 둘째 끝값보다 크면 «적어도 세 쌍»만 밝혀도 되는 풀이를 기준 3 에 둔다.
      patch: (item, c) => {
        const [c1, c2, dText, c3, sum, last] = item.steps as [Marked, Marked, string, Marked, string, string];
        const t = /\$k>([^$]+)\$일 때 두 쌍/.exec(dText)?.[1] ?? "";
        const mark = (m: Marked, ...four: [string, string, string, string]) =>
          (m.length > 4 ? [...four, m[4]] : four) as unknown as Marked;
        const steps: (string | Marked)[] = [
          "첫째 식을 인수분해하여 두 경우로 나누고, 경우마다 $k$의 값의 범위에 따른 해의 개수를 구한 뒤 두 경우의 개수를 더한다.",
          mark(c1, c1[0], c1[1], c1[2], `$x=${times1(-c, "y")}$인 경우만 생각하여 해가 두 쌍인 범위를 $k>0$으로 답했다.`),
          mark(c2, `${c2[0]} ${dText}`, c2[1], c2[2], c2[3]),
          mark(
            c3,
            `${c3[0]} ${sum}`,
            "두 경우의 해의 개수를 더했으나 두 경우에 함께 나오는 해를 두 번 세었다.",
            `두 경우의 해의 개수를 표로 나란히 적어 더해도 된다. 또 $k>${t}$이면 두 경우가 각각 두 쌍이고 함께 나올 수 있는 해는 하나뿐이므로, 해가 적어도 세 쌍이라고만 밝혀도 된다(함께 나오는 해와 그때의 $k$를 구하지 않아도 된다).`,
            c3[3],
          ),
          last,
        ];
        if (!t || typeof dText !== "string" || typeof sum !== "string") return item;
        return { ...item, steps };
      },
      count: 5,
    }),
    "common-roots-of-two-factored-equations-with-constant": more<[N, N, N]>({
      domain: "첫째 식 (x-k)(x-a)=0꼴의 a는 ±1~5, 둘째 식의 c는 1~5(b=c²), r은 ±1~3",
      when: "네 경우의 k가 모두 다르다(풀이 함수가 확인한다).",
      branch: "첫째 방정식의 고정된 근이 음수 / 양수",
      load: "b 25 이하",
      each: () => pick(grid(nonzero(5), span(1, 5), nonzero(3)), "two-factored"),
      same: slotKey(spec("common-roots-of-two-factored-equations-with-constant"), (s) => [String(s[0]), String(s[1])], true),
      // 검토 12-24(142 ~ 146): «k≠0» 에 까닭을 붙인다. 기준 1 의 오류 «근을 k/b 로» 는 두 방정식이 늘 k 를 함께 가져 k 를 정하는
      // 다음 단계가 없어진다 — 값이 나오는 «-b/k» 로.
      patch: (item, _a, c, r) =>
        remark(
          retextBy(item, /둘째 방정식은 \$k\\ne 0\$이고/g, () => "둘째 방정식은 이차방정식이므로 $k\\ne 0$이고"),
          1,
          3,
          `둘째 방정식을 인수분해할 때 부호를 잘못 넣어 근을 $${r}$, $-\\dfrac{${c * c}}{k}$로 구했다.`,
        ),
      count: 5,
    }),
  }, KEEP, "HC10220"),
  extra: keepSpecs(x20Extra, KEEP, "HC10220"),
  same: {},
};
