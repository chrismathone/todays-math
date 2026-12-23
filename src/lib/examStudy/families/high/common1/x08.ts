/**
 * HC10108 다항식의 나눗셈과 항등식 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `p08.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)만 적고, 새 구조는 `x08extra.ts`에 둔다.
 * 갈래가 둘인 유형은 공개한 다섯 문항이 3 : 2로 갈려 있어 «한 갈래 절반 이하»를 지키며 더할 수 있는 수가 9이다.
 *
 * 늘리지 않은 공개 유형(까닭)
 * - divides-its-own-value-at-a-square: 조건이 대입하는 값 하나뿐이다. 늘리면 식이 같고 묻는 값만 다른 문항이 된다.
 * - remainder-of-even-or-odd-polynomial: «부호를 바꾸어도 같은 식» 갈래는 정답(나머지)이 발문에 준 f(k)의 값
 *   그대로다. 다른 갈래만 늘리면 «한 갈래 절반 이하» 상한에 걸려 하나밖에 더할 수 없다.
 *
 * 객관식의 오답은 `audit`이 설명대로 다시 계산한 값과 견준다. 검산 쪽 도구(`check.ts`)로 따로 계산한다.
 */
import {
  E,
  coef,
  divide,
  int,
  minus,
  plus,
  poly,
  power,
  put,
  same,
  scale,
  times,
  x as X0,
  type Sum,
} from "../check";
import { aim, rebox, seat } from "../more";
import { P, p, sgn } from "../mp";
import { more, type HighCase, type HighExpansion, type Wrong } from "../spec";
import { grid, nonzero, span, spread } from "./grid";
import { tail } from "./kit";
import { p08 } from "./p08";
import { x08Extra } from "./x08extra";

const X = P.v("x");
const C = (...cs: number[]) => P.coef(cs);
const value = (f: P, v: number) => f.put("x", v).n;
/** 저작한 오답 앞의 n개만 남기고 정답 자리를 조건마다 돌린다(이웃한 수로 채운 오답을 걷는다). */
const own = (n: number) => (item: HighCase, ...args: unknown[]) =>
  aim({ ...item, wrong: (item.wrong ?? []).slice(0, n) }, seat(args));
/** 이름이 같은 오답을 뺀다. */
const drop = (item: HighCase, because: string): HighCase => ({
  ...item,
  wrong: (item.wrong ?? []).filter(([, b]) => b !== because),
});
const strip = (v: string | number) =>
  String(v)
    .replace(/\$/g, "")
    .replace(/^f\(x\)=/, "");
/** 오답 목록에서 앞의 서로 다른 넷 */
const firstFour = (item: HighCase): Wrong[] => {
  const seen = new Set([strip(item.answer)]);
  const out: Wrong[] = [];
  for (const w of item.wrong ?? []) {
    const k = strip(w[0]);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(w);
    if (out.length === 4) break;
  }
  return out;
};
/**
 * 오답의 값이 설명대로 계산한 값과 같은지. 다르면 그 까닭. 보기로 쓰일 수 있는 모든 오답을 본다. 식으로 된 오답은
 * 글이 정답과 다른데 식으로는 같으면(옳은 보기가 둘) 그것도 까닭으로 돌려준다.
 */
const mismatch = (item: HighCase, expect: Readonly<Record<string, Sum | number>>) => {
  const four = firstFour(item);
  if (four.length < 4) return "서로 다른 오답이 넷이 아님";
  const answer = strip(item.answer);
  // 수 보기는 가장 가까운 다른 보기에서 12 넘게 떨어지지 않는다(풀지 않고 지울 수 있는 보기).
  if (/^-?\d+$/.test(answer)) {
    const values = [answer, ...four.map(([v]) => strip(v))].map(Number);
    for (const [i, x] of values.entries()) {
      const gap = Math.min(...values.filter((_, j) => j !== i).map((y) => Math.abs(x - y)));
      if (gap > 12) return `동떨어진 보기 ${x}`;
    }
  }
  for (const [v, why] of item.wrong ?? []) {
    if (!(why in expect)) return `설명을 계산으로 확인하지 못한 오답: ${why}`;
    const want = expect[why];
    const text = strip(v);
    if (typeof want === "number") {
      if (Number(text) !== want) return `«${why}»대로 하면 ${want}인데 보기는 ${v}`;
      continue;
    }
    if (!same(E(text), want)) return `«${why}»대로 한 식과 보기 ${v}가 다름`;
    if (text !== answer && same(E(text), E(answer))) return `정답과 같은 식인 보기 ${v}`;
  }
  return false;
};
/** 공개한 유형의 풀이 함수를 감사에서 부른다(늘린 판의 글과 같은 함수). */
function x08Spec(key: string, ...args: unknown[]): HighCase {
  const s = p08.specs.find((v) => v.key === key);
  if (!s) throw Error(key);
  return (s.make as (...a: unknown[]) => HighCase)(...args);
}
/** 차수가 2 이하인 x의 식을 검산 쪽 식으로 */
const S = (cs: readonly number[]) => poly(cs);

/* ── 조건의 재료 ── */
const QUADS = ["x^2+1", "x^2-2", "x^2+3", "x^2+x+1", "x^2-x+2", "x^2+2x-3", "x^2-3x+1", "x^2+4x+2", "x^2-2x-1"];
const LINES = ["x+3", "2x-1", "-x+4", "3x+2", "x-5", "-2x+3", "4x+1", "-3x-2"];

/* ── 오답을 고쳐 쓰는 함수(늘린 판에서만) ── */
const SHIFT_VAGUE = "상수항을 잘못 정리했다.";
const QER_VAGUE = "전개한 식의 계수를 잘못 모았다.";
const FACTOR_VAGUE = "상수항을 잘못 계산했다.";
const LOOP_VAGUE = "되풀이되는 묶음의 수를 잘못 나누었다.";
const LOOP_SIGN = "부호가 반대인 나머지도 함께 세었다.";
const LOOP_ALL = "모든 자연수에서 나누어떨어진다고 보았다.";
/** 늘린 판에서 더하는 오답: 나누어떨어지지 않는 n을 셌다(정답보다 큰 쪽의 실제 잘못 — 정답 자리를 ①까지 넓힌다) */
const LOOP_NOT = "나누어떨어지지 않는 $n$의 개수를 세었다.";

/** x^n을 x²+mx+1로 나눈 나머지(나누는 식은 P로) */
const restOf = (m: number, e: number) => X.pow(e).div(C(1, m, 1))[1];
/** n이 1부터 N까지일 때 x^n의 나머지가 r 또는 -r인 n의 개수 */
function bothSigns(m: number, j: number, N: number) {
  const r = restOf(m, j);
  let hit = 0;
  for (let e = 1; e <= N; e++) {
    const s = restOf(m, e);
    if (s.eq(r) || s.eq(r.times(-1))) hit++;
  }
  return hit;
}
const loopCount = (T: number, j: number, N: number) => Math.floor((N - j) / T) + 1;
/**
 * «묶음의 수를 잘못 나누었다»(어떤 잘못인지 말하지 않는다)를 걷고, «부호가 반대인 나머지»는 그 값이 맞을 때만 둔다.
 * «모든 자연수에서 나누어떨어진다»(범위 N 그대로)는 다른 보기에서 동떨어져 풀지 않고 지울 수 있으므로 걷는다.
 */
function loopWrongs(item: HighCase, m: number, T: number, j: number, N: number, front: number): HighCase {
  const count = loopCount(T, j, N);
  const ok = bothSigns(m, j, N) === 2 * count;
  const wrong: Wrong[] = [
    ...(item.wrong ?? []).filter(([, b]) => b !== LOOP_VAGUE && b !== LOOP_ALL && (b !== LOOP_SIGN || ok)),
    [N - count, LOOP_NOT],
  ];
  return aim({ ...item, wrong }, seat([m, T, j, N, front]));
}
/**
 * square-leaves-a-multiple-of-itself: 곱한 수 t의 부호를 반대로 보고 풀면 네 식이 0, -t, -t/2±(|t|/2k)x가 되어
 * 최댓값은 max(-t, -t/2+|a v|)이다. t가 음수이면 정답보다 큰 실제 잘못이 되어 정답 자리가 ③까지 내려온다.
 */
function squareSlip(k: number, t: number, v: number): Wrong[] {
  const side = Math.abs((Math.abs(t) / (2 * k)) * v);
  return [
    [
      Math.max(-t, -t / 2 + side),
      `나머지가 $${t}f(x)$와 같다는 조건에서 $${t}$의 부호를 반대로 보아 $${-t}f(x)$와 비교하였다.`,
    ],
  ];
}
/** square-divided-by-a-shifted-polynomial: 첫째 · 셋째 오답의 설명을 그 값이 나오는 잘못으로, 채운 값 대신 실제 잘못 하나 */
function shiftedSquare(item: HighCase, k: number, a: number, b: number, v: number): HighCase {
  const w = (h: P) => value(h, v);
  const wrong: Wrong[] = [
    [w(C(1, a + k, b)), `$f(x)$ 대신 나누는 식 $f(x)${tail(X.times(k))}$에 $x=${v}$를 대입하였다.`],
    [w(C(1, a, -b)), "상수항을 비교할 때 부호를 잘못 보았다."],
    [w(C(1, -a, b)), "$a$의 부호를 반대로 구했다."],
    [w(C(1, -k * k * (a + k) - k, -k * k * b)), `나머지의 두 계수에 곱해지는 수를 빠뜨려 나머지를 $(a${sgn(k)})x+b$로 보았다.`],
  ];
  return aim({ ...item, wrong }, seat([k, a, b, v]));
}

export const x08: HighExpansion = {
  lesson: "HC10108",
  more: {
    /* ── 기본 ── */
    "choose-the-identity": more<[string, string, string]>({
      domain: "나누는 식은 일차식 · 이차식 아홉, 몫은 일차식 · 이차식 여섯, 나머지는 상수 넷 · 일차식 넷",
      when: "나머지의 차수가 나누는 식보다 작고, 몫과 나머지가 서로 다르다. 나누는 식과 몫을 맞바꾼 것은 같은 항등식이다.",
      branch: "나머지가 일차식 / 상수",
      load: "식을 그대로 옮겨 쓴다",
      each: () =>
        spread(
          grid(
            ["x-1", "x+2", "x-3", "2x+1", "x^2+1", "x^2-2", "x^2+x+1", "x^2-2x+3", "x^2+3x-1"],
            ["x+1", "x-2", "x^2+3", "2x-1", "x^2-x+2", "3x+2"],
            ["2", "-3", "5", "-1", "x+3", "2x-1", "-x+4", "3x-2"],
          ).filter(([b, q, r]) => p(r).deg() < p(b).deg() && !p(q).eq(p(r)) && !p(b).eq(p(q))),
          "choose-the-identity",
        ),
      count: 9,
      twin: (b, q, r) => `${[b, q].sort().join("|")}|${r}`,
      audit(b, q, r) {
        const [B, Q, R] = [E(b), E(q), E(r)];
        return mismatch(x08Spec("choose-the-identity", b, q, r), {
          "나머지를 더하지 않고 뺐다.": minus(times(B, Q), R),
          "몫과 나머지의 자리를 바꾸었다.": plus(times(B, R), Q),
          "나누는 식과 나머지의 자리를 바꾸었다.": plus(times(Q, R), B),
          "나머지에도 나누는 식을 곱했다.": times(B, plus(Q, R)),
        });
      },
    }),
    "claims-about-a-division": more<[string, string, string]>({
      domain: "진술 열(A~J) 가운데 서로 다른 셋",
      when: "옳은 것이 하나 또는 둘이다. 같은 셋의 차례만 바꾼 것은 같은 문항이다. 부호를 바꾸어도 참거짓이 그대로인 G는 쓰지 않는다.",
      branch: "옳은 것이 둘 / 옳은 것이 하나",
      load: "진술 셋",
      each: function* () {
        const keys = "ABCDEFGHIJ".split("");
        const truth: Record<string, boolean> = { A: true, B: true, C: false, D: false, E: true, F: true, G: false, H: false, I: true, J: false };
        const sets = spread(
          grid(span(0, 9), span(0, 9), span(0, 9)).filter(([i, j, k]) => i < j && j < k),
          "claims-about-a-division",
        );
        for (const [n, [i, j, k]] of sets.entries()) {
          const picked = [keys[i], keys[j], keys[k]];
          // G(«f(x)+g(x)를 g(x)로 나눈 몫은 Q(x)»)는 +를 -로 바꾸어도 거짓이라 발문 변조를 못 가린다.
          if (picked.includes("G")) continue;
          const ok = picked.filter((c) => truth[c]).length;
          if (ok === 0 || ok === 3) continue;
          // 셋의 차례를 조건마다 돌린다(옳은 것이 늘 ㄱ에 오지 않게).
          const turn = [0, 1, 2].map((t) => picked[(t + n) % 3]);
          yield [turn[0], turn[1], turn[2]] as [string, string, string];
        }
      },
      count: 9,
      twin: (...keys) => [...keys].sort().join(""),
      // 오답 설명이 그 묶음이 거꾸로 읽은 진술을 모두 적게 한다(`rebox`).
      patch: (item, ...keys) => {
        const truth = "ABEFI";
        return rebox(item, keys.map((k) => truth.includes(k)), keys);
      },
    }),
    "value-of-the-quotient": more<[string, string, number, number]>({
      domain: "나누는 식은 일차식 · 이차식 여덟, 나머지는 상수 · 일차식, 대입하는 값은 -3~3, 몫의 값은 ±1~6",
      when: "대입한 나누는 식의 값의 절댓값이 2 이상이고(«1Q»를 쓰지 않는다), 대입한 나머지의 값이 0이 아니다. 나머지가 일차식이면 0을 대입하지 않는다.",
      branch: "나머지가 일차식 / 상수",
      load: "f의 값의 절댓값 60 이하",
      each: () =>
        spread(
          grid(
            ["x+1", "x-2", "x+3", "2x-1", "x^2+1", "x^2-3", "x^2+x+1", "x^2-2x+2"],
            ["4", "-3", "2x", "x-4", "-2x+1", "3x+5"],
            span(-3, 3),
            nonzero(6),
          ).filter(([b, r, v, q]) => {
            const [B, R] = [p(b), p(r)];
            const all = value(B, v) * q + value(R, v);
            // x=0을 넣으면 나머지의 일차항이 답에 닿지 않아 그 계수를 바꾼 발문도 같은 답이 된다.
            if (v === 0 && R.deg() === 1) return false;
            return R.deg() < B.deg() && Math.abs(value(B, v)) >= 2 && value(R, v) !== 0 && Math.abs(all) <= 60;
          }),
          "value-of-the-quotient",
        ),
      count: 9,
    }),
    "constant-remainder": more<[number, number, number, number]>({
      domain: "나누는 식 x²+mx+k에서 m은 ±1~4, k는 ±1~5, 몫 x+h에서 h는 ±1~4, 나머지 c는 ±1~6",
      when: "발문의 상수항 kh+c가 0이 아니다.",
      branch: "나머지가 양수 / 음수",
      load: "답의 절댓값 40 이하",
      each: () =>
        spread(
          grid(nonzero(4), nonzero(5), nonzero(4), nonzero(6)).filter(([, k, h, c]) => k * h + c !== 0),
          "constant-remainder",
        ),
      count: 9,
    }),
    "division-by-comparing-coefficients": more<[number, number, number, number, number, number]>({
      domain: "나누는 식 x²+mx+k에서 m은 0, ±1~3, k는 ±1~4, 몫 ax+b에서 a는 ±1~3, b는 ±1~4, 나머지 cx+d에서 c, d는 ±1~5",
      when: "몫과 나머지의 계수가 모두 0이 아니다.",
      branch: "나누는 식에 일차항이 있음 / 없음",
      load: "나누어지는 식의 계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid([0, 1, -1, 2, -2, 3, -3], nonzero(4), nonzero(3), nonzero(4), nonzero(5), nonzero(5)).filter(
            ([m, k, a, b, c, d]) => {
              const F = C(1, m, k).times(C(a, b)).plus(C(c, d));
              return [3, 2, 1, 0].every((e) => Math.abs(F.at("x", e).n) <= 40);
            },
          ),
          "division-by-comparing-coefficients",
        ),
      count: 9,
    }),
    "what-to-add-to-divide-exactly": more<[string, number, number]>({
      domain: "나누는 식은 이차식 아홉, 나머지 ux+v에서 u, v는 ±1~7",
      when: "나머지가 일차식이다(u가 0이 아니다).",
      branch: "나머지의 일차항의 계수가 양수 / 음수",
      load: "식을 그대로 옮겨 쓴다",
      each: () => spread(grid(QUADS, nonzero(7), nonzero(7)), "what-to-add-to-divide-exactly"),
      count: 9,
    }),
    /* ── 응용 ── */
    "shift-the-division": more<[number, number, number, number, number]>({
      domain: "나누는 식 x²+mx+k에서 m은 -3~3, k는 ±1~5, 나머지 ax+b에서 a는 ±1~3, b는 ±1~5, 대입하는 식 x+h에서 h는 ±1~3",
      when: "오답 다섯 가운데 정답과 다른 넷이 서로 다르다.",
      branch: "더한 수가 양수 / 음수",
      load: "계수의 절댓값 20 이하",
      each: () =>
        spread(
          grid(span(-3, 3), nonzero(5), nonzero(3), nonzero(5), nonzero(3)).filter(([m, k, , , h]) =>
            [1, 0].every((e) => Math.abs(C(1, m, k).put("x", X.plus(h)).at("x", e).n) <= 20),
          ),
          "shift-the-division",
        ),
      count: 9,
      // «상수항을 잘못 정리했다»는 어떤 잘못인지 말하지 않는다.
      patch: (item) => drop(item, SHIFT_VAGUE),
      audit(m, k, a, b, h) {
        const R = E(`(${a})x+(${b})`);
        const item = drop(x08Spec("shift-the-division", m, k, a, b, h), SHIFT_VAGUE);
        return mismatch(item, {
          "처음 나머지가 그대로라고 보았다.": R,
          "대입하는 수의 부호를 반대로 하였다.": put(R, "x", E(`x-(${h})`)),
          "나머지에 수를 더하면 된다고 보았다.": plus(R, E(`${h}`)),
          "처음 나머지의 상수항을 빠뜨렸다.": scale(E(`x+(${h})`), a),
          "일차항의 부호를 잘못 썼다.": minus(put(R, "x", E(`x+(${h})`)), scale(X0, 2 * a)),
        });
      },
    }),
    "quotient-equals-remainder": more<[number, number, number, number]>({
      domain: "나누는 식 x²+mx+k에서 m은 -3~3, k는 -5~5(-1, 0 제외), 몫의 상수항 h는 ±1~5",
      when: "발문의 상수항 (k+1)h가 0이 아니다. 실제 오답 넷이 정답과 서로 다르다.",
      branch: "몫의 상수항이 양수 / 음수",
      load: "답의 절댓값 40 이하",
      each: () =>
        spread(
          grid(span(-3, 3), nonzero(5).filter((k) => k !== -1), nonzero(5), [0]),
          "quotient-equals-remainder",
        ),
      count: 9,
      // «전개한 식의 계수를 잘못 모았다»는 어떤 잘못인지 말하지 않는다. 실제 잘못 넷만 두고 정답 자리를 돌린다.
      patch: (item, ...args) => aim(drop(item, QER_VAGUE), seat(args)),
      audit(m, k, h, under) {
        const B = E(`x^2+(${m})x+(${k})`);
        const right = times(plus(B, E("1")), E(`x+(${h})`));
        const [a, b] = [2, 1].map((e) => int(coef(right, "x", e)));
        const noLinear = plus(times(B, E(`x+(${h})`)), E(`${h}`));
        const item = drop(x08Spec("quotient-equals-remainder", m, k, h, under), QER_VAGUE);
        return mismatch(item, {
          "나머지의 일차항을 더하지 않았다.": int(coef(noLinear, "x", 2)) + int(coef(noLinear, "x", 1)),
          "일차항의 계수의 부호를 잘못 보았다.": a - b,
          "몫의 상수항까지 더했다.": a + b + h,
          "두 상수의 곱을 구했다.": a * b,
        });
      },
    }),
    "remainder-from-a-multiple": more<[string, string]>({
      domain: "나누는 식은 이차식 아홉, 더한 식은 일차식 여덟 · 이차식 여섯",
      when: "구하는 나머지가 0이 아니다.",
      branch: "더한 식이 이차식 / 일차식",
      load: "나머지의 계수의 절댓값 30 이하",
      each: () =>
        spread(
          grid(QUADS, [...LINES, "x^2+3x+5", "2x^2-x+1", "-x^2+2x-4", "x^2-4x+2", "3x^2+x-2", "-2x^2+5x+3"]).filter(
            ([b, g]) => {
              const r = p(g).times(-1).div(p(b))[1];
              return !r.zero && [1, 0].every((e) => Math.abs(r.at("x", e).n) <= 30);
            },
          ),
          "remainder-from-a-multiple",
        ),
      count: 9,
    }),
    "remainder-from-given-values": more<[number, number, number, number, number]>({
      domain: "나누는 식 (x-u)²에서 u는 ±1~3, 둘째 값 w는 -3~4(u와 다름), 몫의 값 q는 ±1~5, 나머지 ax+b에서 a, b는 ±1~5",
      when: "w가 u와 다르다.",
      branch: "두 계수의 부호가 같음 / 다름",
      load: "f(w)의 절댓값 80 이하",
      each: () =>
        spread(
          grid(nonzero(3), span(-3, 4), nonzero(5), nonzero(5), nonzero(5)).filter(
            ([u, w, q, a, b]) => w !== u && Math.abs((w - u) ** 2 * q + a * w + b) <= 80,
          ),
          "remainder-from-given-values",
        ),
      count: 9,
    }),
    "difference-of-values-divides": more<[string, number]>({
      domain: "상수항이 없는 삼차식(최고차항의 계수 ±1, ±2, 다른 계수 -5~5), 대입하는 값 k는 ±1~3",
      when: "f(k)에서 c를 뗀 값과 몫의 두 계수가 0이 아니다.",
      branch: "대입하는 값이 양수 / 음수",
      load: "몫의 계수의 절댓값 30 이하",
      each: () =>
        spread(
          grid([1, -1, 2, -2], span(-5, 5), span(-5, 5), nonzero(3))
            .map(([l, s, t, k]) => [C(l, s, t, 0).tex, k] as [string, number])
            .filter(([f, k]) => {
              const F = p(f);
              const s = value(F, k);
              const [q] = F.minus(s).div(X.minus(k));
              return s !== 0 && [1, 0].every((e) => q.at("x", e).n !== 0 && Math.abs(q.at("x", e).n) <= 30);
            }),
          "difference-of-values-divides",
        ),
      count: 9,
    }),
    "dividend-from-one-value": more<[string, string, number, number]>({
      domain: "나누는 식은 이차식 아홉, 나머지는 일차식 여덟, 대입하는 값은 ±1~3, 몫의 상수항 a는 ±1~5",
      when: "대입한 나누는 식의 값의 절댓값이 2 이상이고(«1(…)»을 쓰지 않는다), 대입한 나머지의 값과 v+a가 0이 아니다.",
      branch: "몫의 상수항이 양수 / 음수",
      load: "f의 값의 절댓값 80 이하",
      each: () =>
        spread(
          grid(QUADS, LINES, nonzero(3), nonzero(5)).filter(([b, r, v, a]) => {
            const [B, R] = [p(b), p(r)];
            const f = value(B, v) * (v + a) + value(R, v);
            return Math.abs(value(B, v)) >= 2 && value(R, v) !== 0 && v + a !== 0 && Math.abs(f) <= 80;
          }),
          "dividend-from-one-value",
        ),
      count: 9,
    }),
    /* ── 심화하 ── */
    "divisor-that-contains-a-factor": more<[string, string, number, number, number, number]>({
      domain: "두 이차식은 아홉 가운데 서로 다른 둘, 몫 ux+w에서 u는 ±1~2, w는 ±1~3, 나머지 ax+d에서 a, d는 ±1~4",
      when: "실제 오답 다섯 가운데 정답과 다른 넷이 서로 다르다.",
      branch: "나누는 이차식에 일차항이 있음 / 없음",
      load: "나머지로 준 삼차식의 계수의 절댓값 30 이하",
      each: () =>
        spread(
          grid(QUADS, QUADS, nonzero(2), nonzero(3), nonzero(4), nonzero(4)).filter(([b, c, u, w, a, d]) => {
            if (b === c) return false;
            const R = p(b).times(C(u, w)).plus(C(a, d));
            return [2, 1, 0].every((e) => Math.abs(R.at("x", e).n) <= 30);
          }),
          "divisor-that-contains-a-factor",
        ),
      count: 9,
      // «상수항을 잘못 계산했다»는 어떤 잘못인지 말하지 않는다.
      patch: (item) => drop(item, FACTOR_VAGUE),
      audit(b, c, u, w, a, d) {
        const r = E(`(${a})x+(${d})`);
        const q = E(`(${u})x+(${w})`);
        const R = plus(times(E(b), q), r);
        const item = drop(x08Spec("divisor-that-contains-a-factor", b, c, u, w, a, d), FACTOR_VAGUE);
        return mismatch(item, {
          "높은 차수의 항을 지우고 남은 식을 답했다.": plus(times(coef(R, "x", 1), X0), coef(R, "x", 0)),
          "나눗셈의 몫을 답했다.": q,
          "나머지의 부호를 반대로 썼다.": scale(r, -1),
          "몫과 나머지를 더했다.": plus(q, r),
          "상수항의 부호를 잘못 썼다.": E(`(${a})x-(${d})`),
        });
      },
    }),
    "remainder-free-of-a-parameter": more<[number, number, number, number]>({
      domain: "나누는 식 x²+mx+k에서 m, k는 ±1~4, 나누어지는 식의 계수 s, t는 ±1~7",
      when: "실제 오답 넷이 정답과 서로 다르다.",
      branch: "나누는 식의 상수항이 양수 / 음수",
      load: "답의 절댓값 40 이하",
      each: () => spread(grid(nonzero(4), nonzero(4), nonzero(7), nonzero(7)), "remainder-free-of-a-parameter"),
      count: 9,
      // 이웃한 수로 채운 오답을 걷고 정답 자리를 조건마다 돌린다.
      patch: (item, ...args) => own(4)(item, ...args),
      audit(m, k, s, t) {
        const [, r] = divide(E(`x^3+(${s})x+(${t})`), E(`x^2+(${m})x+(${k})`));
        const cd = int(coef(r, "x", 1)) + int(coef(r, "x", 0));
        const item = own(4)(x08Spec("remainder-free-of-a-parameter", m, k, s, t), m, k, s, t);
        return mismatch(item, {
          "$a$와 $b$의 합만 구했다.": m + k,
          "$c$와 $d$의 합만 구했다.": cd,
          "두 상수의 합을 더하지 않고 뺐다.": cd - m - k,
          "나누지 않은 식의 계수를 그대로 더했다.": m + k + s + t,
        });
      },
    }),
    "quartic-without-odd-terms": more<[number, number, number]>({
      domain: "나누는 식 x²+mx+k에서 m은 ±1~5, k는 ±1~6, 묻는 값은 ±1~3",
      when: "x를 -x로 바꾼 짝(m, v의 부호를 함께 바꾼 것)은 답이 같은 같은 문항이다.",
      branch: "나누는 식의 일차항의 계수가 양수 / 음수",
      load: "답의 절댓값 60 이하",
      each: () =>
        spread(
          grid(nonzero(5), nonzero(6), nonzero(3)).filter(
            ([m, k, v]) => Math.abs(2 * k - m * m + value(C(1, -m, k), v)) <= 60,
          ),
          "quartic-without-odd-terms",
        ),
      count: 9,
      twin: (m, k, v) => `${Math.abs(m)}|${k}|${m * v}`,
    }),
    "product-with-the-reflected-polynomial": more<[number, number, number]>({
      domain: "나누는 식 x²-m에서 m은 ±1~7, 나머지 ax+b에서 a는 ±2~4, b는 ±1~6",
      when: "a가 ±1이면 해설에 «-1(…)»이 남으므로 두지 않는다. a의 부호만 바꾼 것은 f(x)와 f(-x)를 맞바꾼 같은 문항이다.",
      branch: "나누는 식의 상수항이 양수 / 음수",
      load: "답의 절댓값 150 이하",
      each: () =>
        spread(
          grid(nonzero(7), [2, -2, 3, -3, 4, -4], nonzero(6)).filter(([m, a, b]) => Math.abs(b * b - a * a * m) <= 150),
          "product-with-the-reflected-polynomial",
        ),
      count: 9,
      twin: (m, a, b) => `${m}|${Math.abs(a)}|${b}`,
    }),
    "multiplier-that-acts-like-a-number": more<[string, number, number, number, string]>({
      domain: "나누는 식은 이차식 아홉, 곱하는 식의 몫 cx+d는 1 또는 일차식 여섯, 곱하는 식의 나머지 k는 ±2~5, 나머지는 일차식 여덟",
      when: "k가 ±1이면 해설에 «1(…)»이 남으므로 두지 않는다.",
      branch: "곱하는 식의 나머지가 양수 / 음수",
      load: "곱하는 식의 계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid(
            QUADS,
            [
              [0, 1],
              [1, 1],
              [1, -2],
              [1, 3],
              [2, -1],
              [-1, 2],
              [2, 1],
            ] as const,
            [2, -2, 3, -3, 4, -4, 5, -5],
            LINES,
          )
            .map(([b, [c, d], k, r]) => [b, c, d, k, r] as [string, number, number, number, string])
            .filter(([b, c, d, k]) => {
              const M = p(b).times(C(c, d)).plus(k);
              return [3, 2, 1, 0].every((e) => Math.abs(M.at("x", e).n) <= 40);
            }),
          "multiplier-that-acts-like-a-number",
        ),
      count: 9,
    }),
    /* ── 심화중 ── */
    "count-exponents-that-divide": more<[number, number, number, number, number]>({
      domain: "나누는 식 x²+mx+1에서 m은 1, 0, -1(되풀이 3, 4, 6), 나머지를 맞출 지수 j는 1~되풀이, 범위 N은 20~60",
      when: "나누는 식과 j가 같으면 범위만 다른 같은 문항이므로 (m, j)마다 하나만 둔다.",
      branch: "나머지가 3개씩 / 4개씩 / 6개씩 되풀이됨",
      load: "범위 60 이하",
      each: () =>
        spread(
          [
            [1, 3],
            [0, 4],
            [-1, 6],
          ].flatMap(([m, T]) => grid(span(1, T), span(20, 60)).map(([j, N]) => [m, T, j, N, 0] as [number, number, number, number, number])),
          "count-exponents-that-divide",
        ),
      count: 8,
      twin: (m, _T, j) => `${m}|${j}`,
      patch: (item, m, T, j, N, front) => loopWrongs(item, m, T, j, N, front),
      audit(m, T, j, N, front) {
        // 검산 쪽 도구로 x^n의 나머지를 차례로 구해 센다.
        const B = E(`x^2+(${m})x+1`);
        const rests: Sum[] = [];
        let r: Sum = E("1");
        for (let e = 1; e <= N + 2 * T; e++) {
          r = divide(times(r, X0), B)[1];
          rests.push(r);
        }
        const hits = (upto: number, ok: (s: Sum) => boolean) => rests.slice(0, upto).filter(ok).length;
        const target = rests[j - 1];
        const count = hits(N, (s) => same(s, target));
        const item = loopWrongs(x08Spec("count-exponents-that-divide", m, T, j, N, front), m, T, j, N, front);
        return mismatch(item, {
          "처음 값이나 마지막 값을 빠뜨렸다.": count - 1,
          "처음 값과 마지막 값을 모두 빠뜨렸다.": count - 2,
          "범위를 벗어난 값을 하나 더 세었다.": count + 1,
          "범위를 벗어난 값까지 세었다.": count + 2,
          [LOOP_SIGN]: hits(N, (s) => same(s, target) || same(s, scale(target, -1))),
          [LOOP_NOT]: hits(N, (s) => !same(s, target)),
        });
      },
    }),
    "square-divided-by-a-shifted-polynomial": more<[number, number, number, number]>({
      domain: "f(x)=x²+ax+b에서 a, b는 ±1~5, 더한 일차항의 계수 k는 ±1~3, 묻는 값 v는 ±1~3",
      when: "실제 오답 넷이 정답과 서로 다르다.",
      branch: "더한 일차항의 계수가 양수 / 음수",
      load: "나머지의 계수의 절댓값 80 이하",
      each: () =>
        spread(
          grid(nonzero(3), nonzero(5), nonzero(5), nonzero(3)).filter(
            ([k, a, b]) => Math.abs(k * k * (a + k)) <= 80 && Math.abs(k * k * b) <= 80 && a + k !== 0,
          ),
          "square-divided-by-a-shifted-polynomial",
        ),
      count: 9,
      // 공개한 판의 «나누는 식의 일차항의 계수를 답했다»는 그 값(나누는 식에 대입한 값)과 맞지 않는다. 그 값이 나오는
      // 잘못으로 적고, 이웃한 수로 채운 오답 대신 «-k²을 빠뜨린 비교»를 넣는다.
      patch: (item, k, a, b, v) => shiftedSquare(item, k, a, b, v),
      audit(k, a, b, v) {
        const at = (s: Sum) => int(put(s, "x", v));
        // 나머지 -k²(a+k)x-k²b를 (a+k)x+b와 바로 견준 식
        const [r1, r0] = [-k * k * (a + k), -k * k * b];
        const item = shiftedSquare(x08Spec("square-divided-by-a-shifted-polynomial", k, a, b, v), k, a, b, v);
        return mismatch(item, {
          [`$f(x)$ 대신 나누는 식 $f(x)${tail(X.times(k))}$에 $x=${v}$를 대입하였다.`]: at(E(`x^2+(${a + k})x+(${b})`)),
          "상수항을 비교할 때 부호를 잘못 보았다.": at(E(`x^2+(${a})x-(${b})`)),
          "$a$의 부호를 반대로 구했다.": at(E(`x^2-(${a})x+(${b})`)),
          [`나머지의 두 계수에 곱해지는 수를 빠뜨려 나머지를 $(a${sgn(k)})x+b$로 보았다.`]: at(E(`x^2+(${r1 - k})x+(${r0})`)),
        });
      },
    }),
    "sum-of-squares-from-sum-and-product": more<[number, string, string]>({
      domain: "나누는 식 x²+m에서 m은 ±1~5, 두 일차식의 계수는 ±1~3, 상수항은 ±1~4",
      when: "두 식의 합의 일차항의 계수의 절댓값이 2 이상이다(«1(…)»을 쓰지 않는다). 발문에 드는 것은 합과 곱의 나머지뿐이므로 그 둘이 같은 조건은 같은 문항이다.",
      branch: "나누는 식의 상수항이 양수 / 음수",
      load: "나머지의 계수의 절댓값 40 이하",
      each: () => {
        const lines = grid(nonzero(3), nonzero(4)).map(([c, d]) => C(c, d).tex);
        return spread(
          grid(nonzero(5), lines, lines).filter(([m, u, v]) => {
            if (u >= v) return false;
            const B = C(1, 0, m);
            const s = p(u).plus(p(v));
            if (s.deg() < 1 || Math.abs(s.at("x", 1).n) < 2) return false;
            const t = p(u).times(p(v)).div(B)[1];
            const out = s.pow(2).div(B)[1].minus(t.times(2));
            return !out.zero && [1, 0].every((e) => Math.abs(out.at("x", e).n) <= 40);
          }),
          "sum-of-squares-from-sum-and-product",
        );
      },
      count: 9,
      twin: (m, u, v) => {
        const B = C(1, 0, m);
        return `${m}|${p(u).plus(p(v)).tex}|${p(u).times(p(v)).div(B)[1].tex}`;
      },
    }),
    "quotient-is-the-square-of-the-remainder": more<[number, number, number]>({
      domain: "나머지 x+a에서 a는 ±1~5, 나누는 식 x²+m에서 m은 ±1~5, 묻는 값 v는 ±1~3",
      when: "v+a와 v²+m이 0이 아니다. 답에 쓰이는 값은 v²+m과 |v+a|뿐이다.",
      branch: "나머지의 상수항이 양수 / 음수",
      load: "답의 절댓값 150 이하",
      each: () =>
        spread(
          grid(nonzero(5), nonzero(5), nonzero(3)).filter(([a, m, v]) => {
            const [bv, rv] = [v * v + m, v + a];
            return rv !== 0 && bv !== 0 && Math.abs(bv * rv * rv) + Math.abs(rv) <= 150;
          }),
          "quotient-is-the-square-of-the-remainder",
        ),
      count: 9,
      twin: (a, m, v) => `${v * v + m}|${Math.abs(v + a)}`,
    }),
    "cubic-divisible-by-some-square": more<[number, number]>({
      domain: "두 근 후보 i<j는 ±1~8, i+j는 0이 아닌 짝수",
      when: "두 경우의 c가 다르고 몫의 상수항 m이 0이 아니다. x를 -x로, 식 전체의 부호를 바꾼 짝((i, j)와 (-j, -i))은 같은 문항이다.",
      branch: "두 경우의 부호가 같음 / 다름",
      load: "c의 절댓값 300 이하",
      each: () =>
        spread(
          grid(nonzero(8), nonzero(8)).filter(([i, j]) => {
            if (i >= j || (i + j) % 2 || i + j === 0) return false;
            const s = (-3 * (i + j)) / 2;
            const cs = [i, j].map((k) => [s + 2 * k, k * k * (s + 2 * k)]);
            return cs.every(([m, c]) => m !== 0 && Math.abs(c) <= 300) && cs[0][1] !== cs[1][1];
          }),
          "cubic-divisible-by-some-square",
        ),
      count: 9,
      twin: (i, j) => [`${i}|${j}`, `${-j}|${-i}`].sort()[0],
    }),
    "same-remainder-for-two-quadratics": more<[number, number, number, string]>({
      domain: "x⁴의 계수 c는 ±1, ±2, 3, 두 이차식 x²+m, x²+k에서 m, k는 ±1~5(서로 다름), 나머지는 일차식 여덟",
      when: "두 이차식을 맞바꾼 것은 같은 문항이다.",
      branch: "두 상수항의 부호가 같음 / 다름",
      load: "답의 계수의 절댓값 60 이하",
      each: () =>
        spread(
          grid([1, -1, 2, -2, 3], nonzero(5), nonzero(5), LINES).filter(
            ([c, m, k]) => m !== k && Math.abs(c * m * k) <= 60 && Math.abs(c * (m + k)) <= 60,
          ),
          "same-remainder-for-two-quadratics",
        ),
      count: 9,
      twin: (c, m, k, r) => `${c}|${Math.min(m, k)}|${Math.max(m, k)}|${r}`,
    }),
    /* ── 심화상 ── */
    "square-leaves-a-multiple-of-itself": more<[number, number, number]>({
      domain: "나누는 식 x²-k²에서 k는 1~4, 곱한 수 t=±2ka에서 a는 1~3, 묻는 값 v는 ±1~6",
      when: "최댓값이 일차식에서 나오고(일차항이 없는 두 경우보다 크다) 실제 오답 넷이 정답과 서로 다르다. v의 부호만 바꾼 것은 같은 문항이다.",
      branch: "곱한 수가 양수 / 음수",
      load: "답의 절댓값 40 이하",
      each: () =>
        spread(
          grid(span(1, 4), span(1, 3), [1, -1], nonzero(6))
            .map(([k, a, s, v]) => [k, 2 * k * a * s, v] as [number, number, number])
            .filter(([k, t, v]) => {
              const a = Math.abs(t) / (2 * k);
              const r = t / 2 + Math.abs(a * v);
              return r > Math.max(0, t) && r <= 40;
            }),
          "square-leaves-a-multiple-of-itself",
        ),
      count: 9,
      twin: (k, t, v) => `${k}|${t}|${Math.abs(v)}`,
      // 이웃한 수로 채운 오답을 걷고 정답 자리를 조건마다 돌린다. 오답 넷이 거의 모두 정답(최댓값)보다 작아 정답이
      // ④ · ⑤에만 놓이므로, 정답보다 큰 실제 잘못 하나(a²을 구할 때 k²으로 나누지 않고 곱함)를 더한다.
      patch: (item, k, t, v) =>
        aim({ ...item, wrong: [...(item.wrong ?? []).slice(0, 4), ...squareSlip(k, t, v)] }, seat([k, t, v])),
      audit(k, t, v) {
        // 검산 쪽 도구로 네 식을 실제로 나누어 보고 f(v)를 구한다.
        const a = Math.abs(t) / (2 * k);
        const B = E(`x^2-${k * k}`);
        const found = [poly([0]), poly([t]), poly([a, t / 2]), poly([-a, t / 2])];
        for (const f of found) if (!same(divide(power(f, 2), B)[1], scale(f, t))) return "조건을 만족시키지 않는 식";
        const vs = found.map((f) => int(put(f, "x", v)));
        const raw = x08Spec("square-leaves-a-multiple-of-itself", k, t, v);
        const item = aim({ ...raw, wrong: [...(raw.wrong ?? []).slice(0, 4), ...squareSlip(k, t, v)] }, seat([k, t, v]));
        // t의 부호를 반대로 본 조건을 검산 쪽 도구로 실제로 풀어(네 식을 나누어 보고) 최댓값을 구한다.
        const back = [poly([0]), poly([-t]), poly([a, -t / 2]), poly([-a, -t / 2])];
        for (const f of back) if (!same(divide(power(f, 2), B)[1], scale(f, -t))) return "부호를 바꾼 조건의 식이 틀림";
        const slipWhy = { [squareSlip(k, t, v)[0][1]]: Math.max(...back.map((f) => int(put(f, "x", v)))) };
        return mismatch(item, {
          ...slipWhy,
          "부호가 반대인 식의 값을 답했다.": Math.min(vs[2], vs[3]),
          "일차항이 없는 경우만 살폈다.": Math.max(vs[0], vs[1]),
          "일차항의 값을 더하지 않았다.": t / 2,
          "상수항을 더하지 않았다.": Math.abs(a * v),
        });
      },
    }),
    "remainder-written-in-the-divisor": more<[number, number, number, number, number]>({
      domain: "제외한 수 u는 ±1~3, 나머지의 k의 계수 c는 ±2, ±3, 일차항의 상수 m은 ±1~4, 상수항 b는 ±1~5, 묻는 값 v는 ±1~3",
      when: "c가 ±1이면 발문에 «1k»가 남으므로 두지 않는다. f(u)의 상수 mu+b가 0이 아니다.",
      branch: "제외한 수가 양수 / 음수",
      load: "답의 절댓값 60 이하",
      each: () =>
        spread(
          grid(nonzero(3), [2, -2, 3, -3], nonzero(4), nonzero(5), nonzero(3)).filter(([u, c, m, b, v]) => {
            const a = -c * u;
            return m * u + b !== 0 && Math.abs(value(C(c, m + a, b), v)) <= 60;
          }),
          "remainder-written-in-the-divisor",
        ),
      count: 9,
      patch: (item, ...args) => own(4)(item, ...args),
      audit(u, c, m, b, v) {
        // 검산 쪽 도구로 a를 다시 구한다: f(u)=(cu+a)k+(mu+b)가 k에 관계없으므로 cu+a=0.
        const R = E(`((${c})k+(${m}))x+ak+(${b})`);
        const aa = -int(coef(put(put(R, "x", u), "a", 0), "k", 1));
        const at = (s: string) => int(put(E(s), "x", v));
        const item = own(4)(x08Spec("remainder-written-in-the-divisor", u, c, m, b, v), u, c, m, b, v);
        return mismatch(item, {
          "$a$를 $0$으로 보았다.": at(`(${c})x^2+(${m})x+(${b})`),
          "$a$의 부호를 반대로 구했다.": at(`(${c})x^2+(${m - aa})x+(${b})`),
          "$k$에 대한 이차항을 빠뜨렸다.": at(`(${m + aa})x+(${b})`),
          "상수항을 더하지 않았다.": at(`(${c})x^2+(${m + aa})x`),
        });
      },
    }),
    "least-degree-with-two-remainders": more<[number, number, number, number, string, number]>({
      domain: "두 이차식 x²+m, x²+k에서 m, k는 ±1~5(서로 다름), 몫 ax+b에서 a는 ±1~3, b는 ±1~3, 나머지는 일차식 여덟, 묻는 값은 ±1~3",
      when: "몫이 일차식이다(a가 0이 아니다).",
      branch: "첫째 식의 상수항이 더 큼 / 둘째 식의 상수항이 더 큼",
      load: "답의 절댓값 80 이하",
      each: () =>
        spread(
          grid(nonzero(5), nonzero(5), nonzero(3), nonzero(3), LINES, nonzero(3)).filter(([m, k, a, b, r, v]) => {
            if (m === k) return false;
            const F = C(1, 0, m).times(C(a, b)).plus(p(r));
            const S2 = C(a, b).times(m - k).plus(p(r));
            return Math.abs(value(F, v)) <= 80 && [1, 0].every((e) => Math.abs(S2.at("x", e).n) <= 30);
          }),
          "least-degree-with-two-remainders",
        ),
      count: 9,
    }),
    "difference-is-a-multiple": more<[number, number, number, number]>({
      domain: "나누는 식 x²+mx+k에서 m은 ±1~5, k는 ±1~4, 삼차항의 계수 a는 ±1~3, f(0)=d는 ±1~5",
      when: "x²의 계수 3a(m-1)/2가 정수다.",
      branch: "삼차항의 계수가 양수 / 음수",
      load: "계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid(nonzero(5), nonzero(4), nonzero(3), nonzero(5)).filter(([m, k, a]) => {
            if ((a * (m - 1)) % 2) return false;
            const b = (3 * a * (m - 1)) / 2;
            const c = 3 * a * k - a - b;
            return Math.abs(b) <= 40 && Math.abs(c) <= 40;
          }),
          "difference-is-a-multiple",
        ),
      count: 9,
    }),
    "when-two-remainders-can-coexist": more<[number, number, number, number, number, number]>({
      domain: "공통인 근 u와 다른 두 근 v, w는 ±1~3(서로 다름), 첫째 나머지 ax+b에서 a는 ±1~4, b는 ±1~5, 둘째 나머지의 일차항의 계수 c는 ±1~4(a와 다름)",
      when: "가장 작은 차수의 식의 이차항의 계수 (c-a)/(w-v)가 정수다.",
      branch: "가장 작은 차수의 식의 이차항의 계수가 양수 / 음수",
      load: "식의 계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid(nonzero(3), nonzero(3), nonzero(3), nonzero(4), nonzero(5), nonzero(4)).filter(([u, v, w, a, , c]) => {
            if (u === v || u === w || v === w || c === a || (c - a) % (w - v)) return false;
            const s = (c - a) / (w - v);
            return Math.abs(s * (u + v)) <= 40 && Math.abs(s * u * v) <= 40;
          }),
          "when-two-remainders-can-coexist",
        ),
      count: 9,
    }),
  },
  extra: x08Extra,
};
