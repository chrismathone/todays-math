/**
 * HC10109 나머지와 인수정리(1) — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `p09.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)만 적고, 새 구조는 `x09extra.ts`에 둔다.
 * 늘리는 수는 유형마다 5 이하이다(총괄 2026-12-24 — 상수만 달라 풀이의 판단이 같은 묶음은 늘린 것을 다섯까지 둔다).
 * 공개 유형의 갈래는 모두 대입하는 값 · 계수의 부호나 가운데 값의 자리처럼 판단이 같은 갈래라 한 묶음으로 센다.
 * 배수 · 부호 · 평행이동으로 공개 문항이나 다른 늘린 문항과 같아지는 것은 `twin`으로 뺀다.
 *
 * 늘리지 않은 공개 유형(까닭)
 * - product-from-sum-and-difference: 답이 합의 나머지 하나로만 정해진다(그 절반의 제곱). 늘리면 수만 바꾼 같은 문항이다.
 * - both-remainders-positive: 실제 잘못에서 나오는 오답 넷을 둘 수 없다. 경계가 정수가 아니어야 «경계를 넣은 개수»가
 *   생기는데, 그러면 «양의 정수만 셈»이 한 갈래에서 정답과 같아진다.
 * - shared-linear-factor: 답이 (t-v)²(t-w)(t+v+w)로 빨리 커져 실제 잘못의 오답 넷이 정답 둘레 12 안에 모이는 조건이
 *   하나뿐이었고, 그 하나는 발문의 수 하나를 바꾸어도 답이 같았다(변조 시험).
 * - even-remainders-from-two-remainders: 홀짝 판단은 «오류»대로 해도 답이 같은 갈래가 있고, «두 나머지가 모두 짝수» 갈래는
 *   정답(범위의 수 N)이 발문에 그대로 있다.
 *
 * 늘린 판의 글에서 조립제법을 걷었다(총괄 지시 — 직접 나누기로 쓴다. 2026-12-24 총괄이 «조립제법은 HC10106부터»로
 * 바로잡았으나 바꾼 글은 맞는 풀이라 되돌리지 않는다). 부분 점수는 «덜 한 상태»로, 오류는 그대로 하면
 * 정답이 나오지 않는 잘못으로 고친다. 객관식은 오답 넷을 실제 잘못의 값으로만 두고, 수 보기는 가장 가까운 다른 보기에서
 * 12 넘게 떨어지지 않게 한다.
 */
import { aim, remark, retext, seat } from "../more";
import { P, p, sgn } from "../mp";
import { more, type HighCase, type HighExpansion, type Wrong } from "../spec";
import { grid, nonzero, span, spread } from "./grid";
import { C, L, mult, value } from "./linear";
import { x09Extra } from "./x09extra";
import { eulOf, iOf, josaBranches } from "./xkit";

/** 같은 문항으로 볼 열쇠 가운데 사전 순으로 앞의 것 */
const least = (...keys: string[]) => [...keys].sort()[0];
/** 수 목록을 작은 것부터 */
const sorted = (vs: readonly number[]) => [...vs].sort((a, b) => a - b);
const neg = (vs: readonly number[]) => sorted(vs.map((v) => -v));
/** 높은 차수부터의 계수에서 x를 -x로 바꾼 식의 계수 */
const flip = (cs: readonly number[]) => cs.map((v, i) => ((cs.length - 1 - i) % 2 ? -v : v));
/** 한글 낱말 뒤의 «과/와»(끝자리의 읽는 소리 — 0 영 · 1 일 · 3 삼 · 6 육 · 7 칠 · 8 팔에 받침) */
const gwaOf = (v: number) => ([0, 1, 3, 6, 7, 8].includes(Math.abs(v) % 10) ? "과" : "와");
/** k개를 고르는 모든 묶음(작은 것부터) */
const choose = (vs: readonly number[], k: number): number[][] =>
  k === 0 ? [[]] : vs.flatMap((v, i) => choose(vs.slice(i + 1), k - 1).map((rest) => [v, ...rest]));
/** 0이 아닌 정수의 양의 약수 */
const divisorsOf = (v: number) => span(1, Math.abs(v)).filter((d) => v % d === 0);

/**
 * 수 보기 다섯(정답과 오답 넷)이 서로 다르고, 저마다 가장 가까운 다른 보기에서 12 넘게 떨어지지 않는가
 * (풀지 않고 지울 수 있는 보기를 막는다).
 */
const close = (answer: number, wrongs: readonly number[]) => {
  const values = [answer, ...wrongs];
  if (wrongs.length !== 4 || new Set(values).size !== 5) return false;
  if (!values.every(Number.isInteger)) return false;
  return values.every((x, i) => Math.min(...values.filter((_, j) => j !== i).map((y) => Math.abs(x - y))) <= 12);
};
/** 오답 넷을 실제 잘못의 값으로 바꾸고 정답 자리를 조건마다 돌린다. */
const own = (item: HighCase, wrong: Wrong[], args: readonly unknown[]): HighCase =>
  aim({ ...item, wrong }, seat(args));

/* ── undo-a-multiplier ── */
function undoWrongs(a: number, c: number, g: string, r: number): Wrong[] {
  const G = value(p(g), r);
  const f = r ** 3 + a * r + c;
  const ra = P.v("a").times(r).tex;
  const all: [number, string][] = [
    [(f + r ** 3 + c) / r, `$f(${r})=${f}$에서 $a$가 든 항만 남길 때 이항한 수의 부호를 바꾸지 않아 $${ra}=${f + r ** 3 + c}$로 놓았다.`],
    [(G * f - r ** 3 - c) / r, `곱한 식의 값 $${G}$로 나누지 않고 $f(${r})=${G * f}$로 보았다.`],
    [(f - r ** 3 + c) / r, `$f(${r})$를 계산할 때 상수항의 부호를 반대로 써서 $${ra}=${f - r ** 3 + c}$로 놓았다.`],
    [(f - 3 * r - c) / r, `$x^3$에 $${r}$를 대입할 때 세제곱 대신 $3$을 곱하였다.`],
    [f, `$f(${r})$의 값 $${f}$를 그대로 $a$의 값으로 답했다.`],
  ];
  const seen = new Set([a]);
  const out: Wrong[] = [];
  for (const [v, why] of all) {
    if (!Number.isInteger(v) || seen.has(v)) continue;
    seen.add(v);
    out.push([v, why]);
    if (out.length === 4) break;
  }
  return out;
}

/* ── remainders-on-a-line ── */
function lineWrongs(k: number, rs: readonly number[], m: number, b: number, v: number): Wrong[] {
  const t = k * mult(rs.map((r) => v - r));
  const w = value(C(m, b), v);
  return [
    [w, "세 나머지의 규칙을 그대로 이어 답했다."],
    [t, "뺀 일차식의 값을 더하지 않았다."],
    [t - w, "일차식을 더하지 않고 뺐다."],
    [t / k + w, "삼차항의 계수를 곱하지 않았다."],
  ];
}

/** 오답 후보에서 넷을 골라 `close`를 지키는 첫 묶음(앞의 것을 먼저 남긴다). 없으면 앞의 넷. */
function fourClose(answer: number, all: readonly Wrong[]): Wrong[] {
  const seen = new Set([answer]);
  const list = all.filter(([v]) => {
    const n = Number(v);
    if (!Number.isInteger(n) || seen.has(n)) return false;
    seen.add(n);
    return true;
  });
  for (const pick of choose(span(0, list.length - 1), 4)) {
    const four = pick.map((i) => list[i]);
    if (close(answer, four.map(([v]) => Number(v)))) return four;
  }
  return list.slice(0, 4);
}

/* ── candidates-for-an-integer-factor ── */
function candidates(a: number, A: number, B: number) {
  const b = a + 1;
  const signed = (v: number) => divisorsOf(v).flatMap((d) => [d, -d]);
  const all = signed(A).map((d) => a + d);
  const good = all.filter((v) => v !== b && B % (v - b) === 0);
  const second = signed(B).map((d) => b + d);
  const union = new Set([...all, ...second]);
  const N = (v: number) => P.coef([1, -v], "n").tex;
  // 넷만 두면 «양의 약수만» 하나만 정답보다 작아 정답이 늘 ②에 놓인다. 평행이동을 잊은 잘못 둘을 더해 `aim`이
  // 정답 자리를 돌릴 수 있게 한다(a=0 · b=0이면 그 잘못은 정답과 같아 `aim`이 걸러 낸다).
  const firstSlip = signed(A).filter((v) => v !== b && B % (v - b) === 0).length;
  const secondSlip = all.filter((v) => v !== 0 && B % v === 0).length;
  const wrong: Wrong[] = [
    [good.filter((v) => v > a).length, "약수 가운데 양수인 것만 생각했다."],
    [all.length, "첫째 나머지의 조건만 썼다."],
    [second.length, "둘째 나머지의 조건만 썼다."],
    [union.size, "두 조건 가운데 하나만 맞아도 된다고 보았다."],
    [firstSlip, `첫째 조건에서 $${N(a)}$ 대신 $n$이 $${A}$의 약수라고 보았다.`],
    [secondSlip, `둘째 조건에서 $${N(b)}$ 대신 $n$이 $${B}$의 약수라고 보았다.`],
  ];
  return { out: good.length, wrong };
}
/** `own`이 실제로 보기에 올리는 오답 넷의 값 */
const shown = (out: number, wrong: Wrong[], args: readonly unknown[]) =>
  (aim({ answer: `$${out}$`, wrong } as unknown as HighCase, seat(args)).wrong ?? []).slice(0, 4).map(([v]) => Number(v));

/* ── split-four-factors ── */
function splitWrongs(rs: readonly number[], mine: readonly number[], v: number): Wrong[] {
  const rest = rs.filter((r) => !mine.includes(r));
  const at2 = (s: readonly number[]) => mult(s.map((r) => v - r));
  const out = at2(mine);
  return [
    [at2(rest), "두 이차식을 서로 바꾸어 보았다."],
    [mult(mine), "상수항의 값을 답했다."],
    [mult(mine.map((r) => -v - r)), `$f(${v})$ 대신 $f(${-v})$의 값을 구했다.`],
    [out - at2(rest), `$f(${v})$ 대신 $f(${v})-g(${v})$의 값을 구했다.`],
  ];
}
/** 차가 서로 다른 나눔이 하나뿐인가(풀이가 «조건에 맞는 것은 하나뿐»이라 쓴다) */
function oneSplit(rs: readonly number[], mine: readonly number[]) {
  const rest = rs.filter((r) => !mine.includes(r));
  const gap = Math.abs(mult(mine) - mult(rest));
  const others = [1, 2, 3]
    .map((i) => [rs[0], rs[i]])
    .filter((s) => !(s.includes(mine[0]) && s.includes(mine[1])) && !(!s.includes(mine[0]) && !s.includes(mine[1])))
    .map((s) => Math.abs(mult(s) - mult(rs) / mult(s)));
  return gap > 0 && others.every((d) => d !== gap);
}

/* ── which-remainder-is-possible ── */
const POSSIBLE = (o: number, A: number, size: number) =>
  `$${o}${sgn(-A)}=${o - A}$${iOf(o - A)} $${size}$의 배수가 아닌데 될 수 있다고 보았다.`;

export const x09: HighExpansion = {
  lesson: "HC10109",
  more: josaBranches({
    /* ── 기본 ── */
    "which-linear-factor": more<[number, number, number, number[]]>({
      domain: "인수 x-r에서 r은 ±1~3, 남은 이차식 x²+bx+c에서 b는 -4~4, c는 ±1~6, 보기는 상수항의 약수에서 나온 일차식 셋과 x+r",
      when: "남은 이차식은 정수인 근이 없다(답이 하나). 다른 보기는 상수항의 약수이지만 대입한 값이 0이 아니다.",
      branch: "대입하는 값이 양수 / 음수",
      load: "삼차식의 계수의 절댓값 30 이하",
      each: () =>
        spread(
          grid(nonzero(3), span(-4, 4), nonzero(6)).flatMap(([r, b, c]): [number, number, number, number[]][] => {
            const disc = b * b - 4 * c;
            if (disc >= 0 && Number.isInteger(Math.sqrt(disc))) return [];
            const F = C(1, -r).times(C(1, b, c));
            if ([3, 2, 1, 0].some((e) => Math.abs(F.at("x", e).n) > 30)) return [];
            const d = -r * c;
            const ks = divisorsOf(d)
              .flatMap((e) => [e, -e])
              .filter((k) => k !== r && k !== -r);
            if (ks.length < 3) return [];
            return [[r, b, c, [-r, ...ks.slice(0, 3)]]];
          }),
          "which-linear-factor",
        ),
      count: 5,
      // x를 -x로 바꾸거나 평행이동한 식은 같은 계산이다 — 남은 이차식의 판별식과 |2r+b|가 함께 같다.
      twin: (r, b, c) => `${b * b - 4 * c}|${Math.abs(2 * r + b)}`,
      // «o을 대입한 값이 0이 아닌데 인수로 보았다»는 조사가 수에 맞지 않고 왜 그 보기를 골랐는지 말하지 않는다.
      patch: (item, r, b, c, others) => {
        const F = C(1, -r).times(C(1, b, c));
        const d = F.at("x", 0).n;
        return {
          ...item,
          wrong: others.map((o): Wrong => [
            L(o),
            o === -r
              ? "대입하는 값의 부호를 반대로 보았다."
              : `$f(${o})=${value(F, o)}$이므로 $0$이 아닌데, 상수항 $${d}$의 약수에서 나온 일차식이라 인수로 보았다.`,
          ]),
        };
      },
    }),
    "which-value-is-the-remainder": more<[number, number]>({
      domain: "나누는 식 ax+b에서 a는 2~7, b는 ±1~9(a와 서로소)",
      when: "|b|≠a, b²≠a(오답의 함숫값끼리 겹치지 않는다).",
      branch: "대입하는 값이 양수 / 음수",
      load: "분수의 분모 7 이하",
      each: () =>
        spread(
          grid(span(2, 7), nonzero(9)).filter(([a, b]) => {
            const g = (x: number, y: number): number => (y ? g(y, x % y) : Math.abs(x));
            return g(a, b) === 1 && Math.abs(b) !== a && b * b !== a;
          }),
          "which-value-is-the-remainder",
        ),
      count: 5,
      // 나누는 식의 부호만 바꾼 것(b ↔ -b)은 x를 -x로 바꾼 같은 계산이다.
      twin: (a, b) => `${a}|${Math.abs(b)}`,
    }),
    "remainder-with-large-exponents": more<[number, number][]>({
      domain: "항 셋, 지수는 두 자리 · 한 자리 · 0~2, 계수는 0이 아닌 정수",
      when: "나머지가 0이 아니다.",
      branch: "상수항이 있음 / 상수항이 없음",
      load: "나머지의 절댓값 20 이하",
      each: () =>
        spread(
          grid([-3, -2, -1, 1, 2, 3, 4], [13, 20, 25, 31], [-4, -3, -2, 2, 3, 5], [4, 5, 7, 9], nonzero(6), [0, 1])
            .map(([c1, e1, c2, e2, c3, e3]): [number, number][] => [
              [c1, e1],
              [c2, e2],
              [c3, e3],
            ])
            .filter((terms) => {
              const r = terms.reduce((s, [c, e]) => s + (e % 2 ? -c : c), 0);
              return r !== 0 && Math.abs(r) <= 20;
            }),
          "remainder-with-large-exponents",
        ),
      count: 5,
      // 지수의 홀짝이 같고 계수가 같으면(차례만 바뀜) 같은 계산이다 — 대입한 값의 모임과 상수항의 유무로 견준다.
      twin: (...terms) =>
        `${sorted(terms.map(([c, e]) => (e % 2 ? -c : c))).join(",")}|${terms.some(([, e]) => !e)}`,
    }),
    "remainder-after-using-a-factor": more<[number, string, number[]]>({
      domain: "인수 x-r에서 r은 ±1~4, 곱한 식은 이차식 · 일차식 열, 더한 식은 일차식(계수 ±1~3, 상수 ±1~6) · 이차식",
      when: "나머지가 0이 아니다.",
      branch: "더한 식이 이차식 / 일차식",
      load: "나머지의 절댓값 40 이하",
      each: () =>
        spread(
          grid(
            nonzero(4),
            ["x^2+1", "2x-1", "x^2-5", "x+6", "3x+2", "x^2+3", "x-4", "2x^2-1", "x^2+x+1", "x^2-2x+3"],
            [...grid(nonzero(3), nonzero(6)), ...grid([1, -1, 2], span(-3, 3), nonzero(5))] as number[][],
          ).filter(([r, , h]) => {
            const out = value(C(...h), r);
            return out !== 0 && Math.abs(out) <= 40;
          }),
          "remainder-after-using-a-factor",
        ),
      count: 5,
      // 곱한 식은 답에 쓰이지 않는다. x를 -x로 바꾼 짝(r과 더한 식의 홀수 차수 계수의 부호)은 같은 계산이다.
      twin: (r, _g, h) => least(`${r}|${h}`, `${-r}|${flip(h)}`),
    }),
    "why-the-remainder-is-a-value": more<[number, number[]]>({
      domain: "대입하는 값 r은 ±1~3, 삼차식의 계수는 최고차 1 · 2 · -1, 나머지 -4~4, 상수항 ±1~6",
      when: "f(r)≠0이고 f(-r)≠f(r)(대입하는 값의 부호를 바꾼 오류대로 하면 답이 달라진다).",
      branch: "대입하는 값이 양수 / 음수",
      load: "나머지의 절댓값 60 이하",
      each: () =>
        spread(
          grid(nonzero(3), grid([1, 2, -1], span(-4, 4), span(-4, 4), nonzero(6)) as number[][]).filter(([r, cs]) => {
            const F = C(...cs);
            const out = value(F, r);
            return out !== 0 && Math.abs(out) <= 60 && value(F, -r) !== out;
          }),
          "why-the-remainder-is-a-value",
        ),
      count: 5,
      // x를 -x로 바꾼 짝과, 상수항만 다른 식(값에 더하는 수만 다름)은 같은 계산이다.
      twin: (r, cs) => least(`${r}|${cs.slice(0, 3)}`, `${-r}|${flip(cs).slice(0, 3)}`),
      patch: (item, r) => {
        let out = remark(item, 0, 1, "몫과 나머지로 나눗셈의 식을 썼으나 나머지가 상수인 까닭을 쓰지 않았다.");
        out = remark(out, 0, 2, "나머지의 차수가 나누는 식의 차수보다 낮으므로 나머지가 상수임을 먼저 밝혀 써도 된다.");
        out = remark(out, 0, 3, `나눗셈의 식을 $f(x)=(${L(r)})Q(x)-R$로 써서 나머지의 부호를 반대로 보았다.`);
        out = remark(out, 1, 1, `$x=${r}$${eulOf(r)} 대입하였으나 항등식이라 대입할 수 있음을 밝히지 않았다.`);
        out = remark(out, 3, 1, `주어진 식에 $x=${r}$${eulOf(r)} 대입하는 식을 세웠으나 값을 끝까지 계산하지 못하였다.`);
        out = remark(out, 3, 2, `주어진 식을 $${L(r)}$로 직접 나누어 나머지를 구해도 된다.`);
        return remark(out, 3, 3, `$x^3$에 $${r}$${eulOf(r)} 대입할 때 세제곱 대신 $3$을 곱하였다.`);
      },
    }),
    "coefficient-then-another-remainder": more<[number, number, number, number, number]>({
      domain: "a는 ±1~4, x의 계수 b는 ±2~5, 상수항 c는 ±1~5, 처음 대입하는 값 r은 ±2 · ±3 · -1, 다음 값 s는 ±1 · ±2",
      when: "r≠1(«제곱을 빠뜨림» 오류대로 해도 답이 같다), b≠-r²(부호를 바꾼 오류대로 해도 같다), 두 나머지가 다르다.",
      branch: "처음 대입하는 값이 양수 / 음수",
      load: "나머지의 절댓값 60 이하",
      each: () =>
        spread(
          grid(nonzero(4), [-5, -4, -3, -2, 2, 3, 4, 5], nonzero(5), [-3, -2, -1, 2, 3], [-2, -1, 1, 2]).filter(
            ([a, b, c, r, s]) => {
              if (s === r || b === -r * r) return false;
              const F = C(1, a, b, c);
              const [u, v] = [value(F, r), value(F, s)];
              return u !== v && Math.abs(u) <= 60 && Math.abs(v) <= 60;
            },
          ),
          "coefficient-then-another-remainder",
        ),
      count: 5,
      // x를 -x로 바꾼 짝은 (a, c, r, s)의 부호가 함께 바뀐다. 식이 같고 묻는 값 하나만 다른 것도 같은 문항이다.
      twin: (a, b, c, r, s) => [
        least(`${a}|${b}|${c}|${r}`, `${-a}|${b}|${-c}|${-r}`),
        least(`${a}|${b}|${c}|s${s}`, `${-a}|${b}|${-c}|s${-s}`),
      ],
      patch: (item, a, _b, _c, r, s) => {
        let out = remark(item, 0, 1, `나머지가 함숫값과 같음을 썼으나 대입할 값 $x=${r}$${eulOf(r)} 밝히지 않았다.`);
        out = remark(out, 1, 1, `$x=${r}$${eulOf(r)} 대입하여 $a$에 대한 식을 세웠으나 $a$의 값을 구하지 못하였다.`);
        out = remark(
          out,
          1,
          2,
          `$f(x)$에서 나머지를 뺀 식이 $${L(r)}$로 나누어떨어진다는 것에 $x=${r}$${eulOf(r)} 대입해도 된다.`,
        );
        out = remark(out, 3, 1, `$a=${a}$를 넣고 $x=${s}$${eulOf(s)} 대입하였으나 값을 끝까지 계산하지 못하였다.`);
        return remark(out, 3, 2, `구한 $f(x)$를 $${L(s)}$로 직접 나누어 나머지를 구해도 된다.`);
      },
    }),
    /* ── 응용 ── */
    "undo-a-multiplier": more<[number, number, string, number, number]>({
      domain: "a는 ±1~6, 상수항 c는 ±1~6, 곱한 식은 아홉, 대입하는 값 r은 ±1~3",
      when: "곱한 식의 값의 절댓값이 2 이상이다(1이면 «곱한 식으로 나누지 않음»이 정답과 같다). 오답 넷이 모두 정수이다.",
      branch: "대입하는 값이 양수 / 음수",
      load: "나머지의 절댓값 80 이하",
      each: () =>
        spread(
          grid(nonzero(6), nonzero(6), ["x^2+1", "x+3", "2x-1", "x^2-6", "x^2+2", "x+4", "3x-2", "x^2+x", "x-5"], nonzero(3), [0])
            .filter(([a, c, g, r]) => {
              const G = value(p(g), r);
              const f = r ** 3 + a * r + c;
              return Math.abs(G) >= 2 && Math.abs(G * f) <= 80 && G * f !== 0;
            }),
          "undo-a-multiplier",
        ),
      test: (a, c, g, r) => !close(a, undoWrongs(a, c, g, r).map(([v]) => Number(v))) && "오답이 넷이 아니거나 동떨어짐",
      count: 5,
      // x를 -x로 바꾼 짝은 c와 r의 부호가 함께 바뀐다. 곱한 식은 그 값만 답에 닿는다.
      twin: (a, c, _g, r) => least(`${a}|${c}|${r}`, `${a}|${-c}|${-r}`),
      // 공개 판의 «이항할 때 부호를 바꾸지 않았다»(값 -a)와 «일차방정식을 잘못 풀었다»(a+1)는 그 값이 나오는 잘못이 아니다.
      patch: (item, a, c, g, r) => own(item, undoWrongs(a, c, g, r), [a, c, g, r]),
    }),
    "remainder-at-the-opposite-number": more<[number, number, number, number, number]>({
      domain: "x⁴의 계수 k는 ±2 · ±3, x²의 계수 b는 ±2~5, 상수항 c는 ±1~5, 대입하는 값 r은 ±1 · ±2, 주어진 나머지는 짝수 차수 항의 값에서 ±1~8",
      when: "구하는 나머지와 주어진 나머지가 0이 아니다. 계수가 ±1이면 «1x⁴»로 찍혀 뺀다.",
      branch: "주어진 나머지의 대입하는 값이 양수 / 음수",
      load: "나머지의 절댓값 80 이하",
      each: () =>
        spread(
          grid([-3, -2, 2, 3], [-5, -4, -3, -2, 2, 3, 4, 5], nonzero(5), [-2, -1, 1, 2], nonzero(8)).flatMap(
            ([k, b, c, r, j]): [number, number, number, number, number][] => {
              const E2 = k * r ** 4 + b * r * r + c;
              const R = E2 + j;
              const out = E2 - j;
              return R && out && Math.abs(R) <= 80 && Math.abs(out) <= 80 ? [[k, b, c, r, R]] : [];
            },
          ),
          "remainder-at-the-opposite-number",
        ),
      count: 5,
      // 대입하는 값의 부호는 두 값을 맞바꿀 뿐이고, c와 R은 2c-R로만 답에 닿는다.
      twin: (k, b, c, r, R) => `${k}|${b}|${Math.abs(r)}|${2 * c - R}`,
    }),
    "factor-in-two-letters": more<[number, number, number]>({
      domain: "인수 x-ky에서 k는 ±1~3, a는 ±1~6, xy²의 계수 b는 ±2~6",
      when: "y³의 계수의 절댓값이 2 이상이다(1이면 «1y³»).",
      branch: "대입하는 식의 계수가 양수 / 음수",
      load: "y³의 계수의 절댓값 60 이하",
      each: () =>
        spread(
          grid(nonzero(3), nonzero(6), [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6]).filter(([k, a, b]) => {
            const c = -(k ** 3 + a * k * k + b * k);
            return Math.abs(c) >= 2 && Math.abs(c) <= 60;
          }),
          "factor-in-two-letters",
        ),
      count: 5,
      // y를 -y로 바꾼 짝은 k와 a의 부호가 함께 바뀐다.
      twin: (k, a, b) => least(`${k}|${a}|${b}`, `${-k}|${-a}|${b}`),
    }),
    "two-divisors-same-remainder": more<[number, number, number]>({
      domain: "x의 계수 b는 ±2~7, 상수항 c는 ±1~8, 나머지 R은 ±1~9",
      when: "c≠R이고 b²>4(c-R)(서로 다른 두 실수).",
      branch: "두 수의 합이 양수 / 음수",
      load: "계수의 절댓값 9 이하",
      each: () =>
        spread(
          grid([-7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7], nonzero(8), nonzero(9)).filter(
            ([b, c, R]) => c !== R && b * b > 4 * (c - R),
          ),
          "two-divisors-same-remainder",
        ),
      count: 5,
      // 답은 b와 c-R로만 정해진다. x를 -x로 바꾼 짝은 b의 부호만 바뀐다.
      twin: (b, c, R) => `${Math.abs(b)}|${c - R}`,
      patch: (item, b, c, R) => {
        let out = remark(item, 0, 1, "두 나머지가 $f(a)$, $f(b)$와 같음을 썼으나 $a$, $b$에 대한 식으로 정리하지 않았다.");
        // 공개 판의 대안은 나머지를 괄호로 묶어 «f(x)-(5)»가 된다. 늘린 문항은 «f(x)-5» · «f(x)+5»로 쓴다.
        out = remark(
          out,
          0,
          2,
          `$f(x)${sgn(-R)}$${iOf(R)} $x-a$와 $x-b$로 나누어떨어짐을 이용해도 된다.`,
        );
        out = remark(out, 1, 1, "두 식을 변끼리 빼었으나 좌변을 인수분해하지 못하였다.");
        // 공개 판의 대안(«이차방정식의 두 근»)은 근과 계수의 관계 — 뒤 차시의 도구다.
        out = remark(
          out,
          1,
          2,
          `두 식을 $a^2${sgn(b)}a=${R - c}$, $b^2${sgn(b)}b=${R - c}$로 정리한 뒤 변끼리 빼어도 된다.`,
        );
        out = remark(out, 3, 1, "$b$를 $a$로 나타내어 $ab$를 $a$의 식으로 고쳤으나 값을 구하지 못하였다.");
        return remark(
          out,
          3,
          3,
          `첫째 식에서 $${P.coef([1, b, 0], "a").tex}$의 값을 $${c - R}$로 보아 $ab=${R - c}$로 구하였다.`,
        );
      },
    }),
    "all-divisors-with-a-remainder": more<[number, number, number]>({
      domain: "구하는 두 값 u<v는 ±1~6, 나머지 R은 ±1~9",
      when: "x의 계수 -(u+v)의 절댓값이 2 이상(«1x» 표기), 상수항 uv+R이 0이 아니다.",
      branch: "두 값의 부호가 같음 / 다름",
      load: "계수의 절댓값 45 이하",
      each: () =>
        spread(
          grid(nonzero(6), nonzero(6), nonzero(9)).filter(
            ([u, v, R]) => u < v && Math.abs(u + v) >= 2 && u * v + R !== 0,
          ),
          "all-divisors-with-a-remainder",
        ),
      count: 5,
      // 나머지 R은 상수항을 바꿀 뿐 답(두 값과 몫)에 닿지 않는다. x를 -x로 바꾼 짝은 두 값이 (-v, -u)가 된다.
      twin: (u, v) => least(`${u}|${v}`, `${-v}|${-u}`),
      patch: (item) => {
        let out = remark(item, 0, 1, "나머지를 $f(k)$로 나타내었으나 $k$에 대한 방정식을 세우지 않았다.");
        out = remark(out, 0, 2, "$f(x)$를 $x-k$로 직접 나누어 나머지를 $k$의 식으로 나타내도 된다.");
        out = remark(out, 1, 1, "$k$에 대한 이차방정식을 세웠으나 인수분해하지 못하였다.");
        return remark(out, 2, 1, "나머지를 뺀 식을 세웠으나 인수분해하지 못하였다.");
      },
    }),
    /* ── 심화하 ── */
    "remainders-on-a-line": more<[number, number[], number, number, number, number]>({
      domain: "x³의 계수 k는 -1 · ±2 · ±3, 세 값은 -2~3에서 셋, 규칙의 일차식 mx+b에서 m은 ±1~3, b는 ±1~4, 묻는 값은 -3~4",
      when: "k≠1(«삼차항의 계수를 곱하지 않음»이 정답과 같다). 오답 넷이 서로 다르고 정답과 다르다.",
      branch: "삼차항의 계수가 양수 / 음수",
      load: "나머지의 절댓값 60 이하, 보기 사이 12 이하",
      each: () =>
        spread(
          grid([-3, -2, -1, 2, 3], choose(span(-2, 3), 3), nonzero(3), nonzero(4), span(-3, 4))
            .filter(([k, rs, m, b, v]) => {
              if (rs.includes(v)) return false;
              const t = k * mult(rs.map((r) => v - r));
              const out = t + value(C(m, b), v);
              if (Math.abs(out) > 60 || rs.some((r) => Math.abs(value(C(m, b), r)) > 20)) return false;
              return close(out, lineWrongs(k, rs, m, b, v).map(([w]) => Number(w)));
            })
            .map(([k, rs, m, b, v]): [number, number[], number, number, number, number] => [k, rs, m, b, v, 0]),
          "remainders-on-a-line",
        ),
      count: 5,
      // 평행이동한 짝과 x를 -x로 바꾼 짝은 같은 계산이다 — 묻는 값에서 세 값까지의 거리, k, 기울기, 규칙의 값으로 견준다.
      twin: (k, rs, m, b, v) => {
        const d = rs.map((r) => v - r);
        const w = value(C(m, b), v);
        return least(`${k}|${sorted(d)}|${m}|${w}`, `${-k}|${neg(d)}|${-m}|${w}`);
      },
      patch: (item, k, rs, m, b, v) => own(item, lineWrongs(k, rs, m, b, v), [k, rs, m, b, v]),
    }),
    "third-factor-from-a-remainder": more<[number, number, number, number, number]>({
      domain: "두 인수의 값 a<b, 남은 인수의 값 k, 나머지를 주는 값 s, 묻는 값 v는 -3~4",
      when: "a, b, k가 서로 다르고 s, v가 그 셋과 다르며 s≠v(정답이 주어진 나머지 그대로)이다. 두 인수의 값의 곱의 절댓값은 2 이상(«1(…)»).",
      branch: "두 인수의 값의 곱이 양수 / 음수",
      load: "나머지의 절댓값 80 이하",
      each: () =>
        spread(
          grid(choose(span(-3, 4), 2), span(-3, 4), [-3, -2, -1, 1, 2, 3, 4], span(-3, 4))
            .filter(([[a, b], k, s, v]) => {
              if ([a, b].includes(k) || [a, b, k].includes(s) || [a, b, k, s].includes(v)) return false;
              const front = (s - a) * (s - b);
              const R = front * (s - k);
              const out = (v - a) * (v - b) * (v - k);
              return Math.abs(front) >= 2 && Math.abs(R) <= 80 && Math.abs(out) <= 80;
            })
            .map(([[a, b], k, s, v]): [number, number, number, number, number] => [a, b, k, s, v]),
          "third-factor-from-a-remainder",
        ),
      count: 5,
      // 평행이동 · x를 -x로 바꾼 짝은 같은 계산이다. 세 인수의 꼴(식)이 같으면 주는 값 · 묻는 값만 다른 문항이다.
      twin: (a, b, k, s, v) => {
        const rel = (o: number) =>
          least(
            `${sorted([a - o, b - o])}|${k - o}|${s - o}|${v - o}`,
            `${neg([a - o, b - o])}|${o - k}|${o - s}|${o - v}`,
          );
        return [rel(s), `f:${least(`${sorted([a - k, b - k])}`, `${neg([a - k, b - k])}`)}`];
      },
    }),
    "natural-root-and-integer-coefficient": more<[number]>({
      domain: "상수항 c는 ±2 · ±3 · 5 · 6 · 7 · 8 · 9 · -5 · -7 · -8 · -10",
      when: "|c|≤10(풀이가 10 이하의 약수를 센다). ±1이면 값이 하나뿐이다.",
      branch: "상수항이 양수 / 음수",
      load: "약수 넷 이하",
      each: () => [2, 3, 5, 6, 7, 8, 9, -2, -3, -5, -7, -8, -10].map((c): [number] => [c]),
      // 발문의 수가 상수항 하나뿐이라, 공개한 상수항(4 · 6 · 9 · 10)의 약수나 배수인 것은 «상수배한 발문»으로 겹친다.
      // 남는 것은 셋이다.
      count: 3,
    }),
    "substitute-into-itself": more<[number, number, number]>({
      domain: "상수항 c는 ±1~7, 대입하는 값 r은 1 · -2(a²의 계수가 2), 한 답 a는 ±1~6",
      when: "r²+c가 0이 아닌 짝수(두 답이 정수이고 풀이의 «a²+a×a»가 생기지 않는다). 두 답이 서로 다르다.",
      branch: "대입하는 값이 양수 / 음수",
      load: "나머지의 절댓값 80 이하",
      each: () =>
        spread(
          grid(nonzero(7), [1, -2], nonzero(6)).filter(([c, r, a]) => {
            const m = r * r + c;
            if (!m || m % 2) return false;
            const T = a * r + m;
            const R = T * T + a * T + c;
            // 두 답의 합은 -(2r+1)m/2
            const other = (-(2 * r + 1) * m) / 2 - a;
            return other !== a && other + a !== 0 && Math.abs(R) <= 80;
          }),
          "substitute-into-itself",
        ),
      count: 5,
      // 같은 c, r, 나머지에서 다른 답 하나를 고른 것은 같은 문항이다.
      twin: (c, r, a) => {
        const T = a * r + r * r + c;
        return `${c}|${r}|${T * T + a * T + c}`;
      },
      patch: (item, c, r, a) => {
        const m = r * r + c;
        const other = (-(2 * r + 1) * m) / 2 - a;
        const as = sorted([a, other]);
        let out = remark(item, 0, 1, `나머지가 $f(f(${r}))$와 같음을 썼으나 $f(${r})$를 구하지 않았다.`);
        out = remark(out, 1, 1, `$f(${r})$의 값을 $f(x)$에 다시 대입하는 식을 세웠으나 전개하여 정리하지 못하였다.`);
        out = remark(out, 3, 1, "$a$에 대한 이차방정식을 세웠으나 풀지 못하였다.");
        // 공개 판의 오류(«하나를 까닭 없이 버렸다»)는 부분 점수(«한 근만 구함»)와 같은 답안에 걸렸다.
        return remark(
          out,
          3,
          3,
          `인수분해한 식에서 두 근의 부호를 반대로 읽어 $a=${-as[1]}$ 또는 $a=${-as[0]}$로 구하였다.`,
        );
      },
    }),
    "factor-and-equal-remainders": more<[number, number, number, number]>({
      domain: "인수의 값 r, 같은 나머지를 주는 두 값 s<t, 남은 인수의 값 h는 -3~3",
      when: "r, s, t가 서로 다르고 h≠r(같은 나머지가 0이 아니다), r≠0(«0+k»). 두 인수의 값의 곱의 절댓값은 2 이상.",
      branch: "같은 나머지가 양수 / 음수",
      load: "계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid(nonzero(3), choose(span(-3, 3), 2), span(-3, 3))
            .filter(([r, [s, t], h]) => {
              if (r === s || r === t || h === r) return false;
              const front = (r - s) * (r - t);
              const K = -front * (r - h);
              const F = C(1, -s).times(C(1, -t)).times(C(1, -h)).plus(K);
              return Math.abs(front) >= 2 && [2, 1, 0].every((e) => Math.abs(F.at("x", e).n) <= 40);
            })
            .map(([r, [s, t], h]): [number, number, number, number] => [r, s, t, h]),
          "factor-and-equal-remainders",
        ),
      count: 5,
      // 평행이동 · x를 -x로 바꾼 짝은 같은 계산이다 — 인수의 값 r에서 잰 거리로 견준다.
      twin: (r, s, t, h) =>
        least(`${sorted([s - r, t - r])}|${h - r}`, `${neg([s - r, t - r])}|${r - h}`),
      patch: (item) => {
        let out = remark(
          item,
          0,
          1,
          "나머지를 뺀 식이 두 일차식을 인수로 가짐을 썼으나 $f(x)$를 곱의 꼴로 놓지 못하였다.",
        );
        out = remark(out, 2, 1, "$f(x)$가 나누어떨어지는 조건을 $k$에 대한 식으로 나타내었으나 $k$의 값을 구하지 못하였다.");
        return remark(out, 3, 1, "구한 $k$의 값을 넣었으나 전개하여 정리하지 못하였다.");
      },
    }),
    /* ── 심화중 ── */
    "which-remainder-is-possible": more<[number, number, number, number, number[]]>({
      domain: "처음 값 a는 -3~4, 두 값의 차 d는 ±5~9, 처음 나머지 A는 ±1~9, 답은 A+md(m은 ±1 · ±2), 보기는 답을 품은 이어진 정수 다섯",
      when: "|d|≥5이면 이어진 정수 다섯 가운데 A와 차가 d의 배수인 것은 답 하나뿐이다.",
      branch: "나누는 두 식이 0이 되는 값의 차가 양수 / 음수",
      load: "답의 절댓값 40 이하",
      each: () =>
        spread(
          grid(span(-3, 4), [-9, -8, -7, -6, -5, 5, 6, 7, 8, 9], nonzero(9), [-2, -1, 1, 2], span(0, 4)).flatMap(
            ([a, d, A, m, j]): [number, number, number, number, number[]][] => {
              const out = A + m * d;
              const b = a + d;
              if (Math.abs(out) > 40 || Math.abs(b) > 12) return [];
              const others = span(out - j, out - j + 4).filter((o) => o !== out);
              return [[a, A, b, out, others]];
            },
          ),
          "which-remainder-is-possible",
        ),
      count: 5,
      // 두 값의 차와 두 나머지의 차가 같으면 같은 계산이다.
      twin: (a, A, b, out) => `${Math.abs(b - a)}|${out - A}`,
      patch: (item, a, A, b, _out, others) => ({
        ...item,
        wrong: others.map((o): Wrong => [o, POSSIBLE(o, A, Math.abs(b - a))]),
      }),
    }),
    "values-in-inverse-proportion": more<[number, number[], number]>({
      domain: "세 값은 ±1~4에서 셋, 인수의 곱에 곱한 수는 ±1~3, 묻는 값은 ±1~5",
      when: "묻는 값은 세 값이 아니고 나머지가 정수이다.",
      branch: "인수의 곱에 곱한 수가 양수 / 음수",
      load: "일정한 값의 절댓값 48 이하, 나머지의 절댓값 40 이하",
      each: () =>
        spread(
          grid(choose(nonzero(4), 3), nonzero(3), nonzero(5)).flatMap(([rs, aa, v]): [number, number[], number][] => {
            const m = aa * mult(rs);
            if (rs.includes(v) || Math.abs(m) > 48) return [];
            const t = aa * mult(rs.map((r) => v - r));
            const out = (m + t) / v;
            return Number.isInteger(out) && out !== 0 && Math.abs(out) <= 40 ? [[m, rs, v]] : [];
          }),
          "values-in-inverse-proportion",
        ),
      count: 5,
      // 묻는 값만 다른 것, x를 -x로 바꾼 짝(일정한 값과 세 값의 부호)은 같은 문항이다.
      twin: (m, rs) => least(`${m}|${rs}`, `${-m}|${neg(rs)}`),
      // 공개 판의 «…, 3과»는 끝 수의 받침을 보지 않는다.
      patch: (item, _m, rs) => {
        const names = rs.map((r) => `$${r}$`).join(", ");
        return retext(item, `${names}과`, `${names}${gwaOf(rs[rs.length - 1])}`);
      },
    }),
    "divisor-uses-its-own-value": more<[number, number, number]>({
      domain: "나머지가 주어진 값 s는 -4~4(0 · 1 아님), 나머지 R은 -20~20, 묻는 값은 ±1~4",
      when: "R≠s²(두 경우의 식이 같아진다), (R-s²)이 s와 1-s로 나누어떨어진다. 묻는 값은 s가 아니다.",
      branch: "나머지가 주어진 값이 양수 / 음수",
      load: "답의 절댓값 60 이하",
      each: () =>
        spread(
          grid([-4, -3, -2, -1, 2, 3, 4], span(-20, 20), nonzero(4)).filter(([s, R, v]) => {
            const top = R - s * s;
            if (!top || top % s || top % (1 - s) || v === s) return false;
            const [a, b] = [top / s, top / (1 - s)];
            const sum = v * v + a * v + (v * v - b * v + b);
            return Math.abs(sum) <= 60;
          }),
          "divisor-uses-its-own-value",
        ),
      count: 5,
      // 두 식이 같고 묻는 값만 다른 것은 같은 문항이다.
      twin: (s, R) => `${s}|${R}`,
    }),
    "remainders-swap-the-numbers": more<[number, number]>({
      domain: "두 수 a<b는 ±1~6",
      when: "x의 계수 -(a+b)-1의 절댓값이 2 이상(«1x»), 상수항이 0이 아니다.",
      branch: "두 수의 부호가 같음 / 다름",
      load: "상수항의 절댓값 40 이하",
      each: () =>
        spread(
          grid(nonzero(6), nonzero(6)).filter(([a, b]) => {
            const m = -(a + b) - 1;
            const c = a * b - m - 1;
            return a < b && Math.abs(m) >= 2 && c !== 0 && Math.abs(c) <= 40;
          }),
          "remainders-swap-the-numbers",
        ),
      count: 5,
      patch: (item, a, b) => {
        let out = remark(item, 0, 1, "두 나머지를 $f(a)$, $f(b)$로 썼으나 $a$, $b$에 대한 식으로 정리하지 않았다.");
        out = remark(out, 1, 1, "두 식을 변끼리 빼었으나 $a-b$로 묶지 못하였다.");
        out = remark(out, 2, 1, "$b$를 없애 $a$에 대한 이차방정식을 세웠으나 풀지 못하였다.");
        return remark(
          out,
          2,
          2,
          `두 식을 변끼리 더하여 $ab=${a * b}$를 구한 뒤 $b=${a + b}-a$를 넣어 풀어도 된다.`,
        );
      },
    }),
    "least-sum-of-remainders": more<[number, number, number]>({
      domain: "x의 계수 b는 ±2~6, 상수항 c는 ±1~8, 두 일차식이 0이 되는 값의 차 h는 ±1~4",
      when: "h+b가 짝수(최소가 되는 k가 정수).",
      branch: "두 일차식이 0이 되는 값의 차가 양수 / 음수",
      load: "계수의 절댓값 8 이하",
      each: () =>
        spread(
          grid([-6, -5, -4, -3, -2, 2, 3, 4, 5, 6], nonzero(8), nonzero(4)).filter(([b, , h]) => (h + b) % 2 === 0),
          "least-sum-of-remainders",
        ),
      count: 5,
      // x를 -x로 바꾼 짝(b, h의 부호)과, 두 일차식의 차례를 바꾼 것(h의 부호)은 같은 최솟값을 같은 계산으로 낸다.
      twin: (b, c, h) => `${Math.abs(b)}|${c}|${Math.abs(h)}`,
      patch: (item) => {
        let out = remark(item, 0, 1, "두 나머지를 $f(k)$, $f(k+h)$ 꼴로 썼으나 $f(k)$를 $k$의 식으로 정리하지 않았다.");
        out = remark(out, 0, 2, "$f(x)$를 $x-k$로 직접 나누어 나머지를 $k$의 식으로 구해도 된다.");
        out = remark(out, 2, 1, "두 나머지를 더하였으나 동류항을 정리하지 못하였다.");
        return remark(out, 3, 1, "$k^2$의 계수 $2$로 묶었으나 완전제곱식을 완성하지 못하였다.");
      },
    }),
    /* ── 심화상 ── */
    "candidates-for-an-integer-factor": more<[number, number, number, number]>({
      domain: "처음 값 a는 -2~2(다음 값 a+1), 두 나머지는 ±1~20",
      when: "가능한 n이 하나 이상이다. 오답 여섯(양의 약수만 · 첫째 조건만 · 둘째 조건만 · 하나만 맞아도 · 평행이동을 잊은 두 조건) 가운데 보기에 오르는 넷과 정답이 서로 다르다.",
      branch: "두 나머지의 곱이 양수 / 음수",
      load: "보기 사이 12 이하",
      each: () =>
        spread(
          grid(span(-2, 2), nonzero(20), nonzero(20))
            .filter(([a, A, B]) => {
              const { out, wrong } = candidates(a, A, B);
              return out >= 1 && close(out, shown(out, wrong, [a, A, B]));
            })
            .map(([a, A, B]): [number, number, number, number] => [a, A, B, 0]),
          "candidates-for-an-integer-factor",
        ),
      count: 5,
      // 정수만큼 평행이동한 짝은 같은 계산이고, x를 -x로 바꾸면 두 나머지가 맞바뀐다.
      twin: (_a, A, B) => least(`${A}|${B}`, `${B}|${A}`),
      // 공개 판의 «하나 빠뜨렸다» · «하나 더 세었다»는 그 값이 나오는 잘못을 말하지 않는다.
      patch: (item, a, A, B) => own(item, candidates(a, A, B).wrong, [a, A, B]),
    }),
    "split-four-factors": more<[number[], number[], number, number]>({
      domain: "네 값은 -4~5(0 아님)에서 넷, f(x)의 두 값은 그 가운데 둘, 묻는 값은 -3~5(0과 네 값이 아님)",
      when: "상수항의 차가 같은 다른 나눔이 없다(«조건에 맞는 것은 하나뿐»). 오답 넷이 서로 다르다.",
      branch: "상수항의 차가 양수 / 음수",
      load: "값의 절댓값 60 이하, 보기 사이 12 이하",
      each: () =>
        spread(
          grid(choose(nonzero(4).concat([5]), 4), span(0, 5), span(-3, 5)).flatMap(
            ([rs, i, v]): [number[], number[], number, number][] => {
              const mine = choose(rs, 2)[i];
              if (!v || rs.includes(v) || !oneSplit(rs, mine)) return [];
              const out = mult(mine.map((r) => v - r));
              if (Math.abs(out) > 60) return [];
              return close(out, splitWrongs(rs, mine, v).map(([x]) => Number(x))) ? [[rs, mine, v, 0]] : [];
            },
          ),
          "split-four-factors",
        ),
      count: 5,
      // 묻는 값만 다른 것, x를 -x로 바꾼 짝(네 값의 부호)은 같은 문항이다.
      twin: (rs, mine) => {
        const rest = rs.filter((r) => !mine.includes(r));
        return least(`${sorted(mine)}|${sorted(rest)}`, `${neg(mine)}|${neg(rest)}`);
      },
      // 공개 판의 «…과 …(차 …)»는 앞 수의 받침을 보지 않는다. 오답은 실제 잘못의 값 넷으로.
      patch: (item, rs, mine, v) => {
        const out = own(item, splitWrongs(rs, mine, v), [rs, mine, v]);
        return {
          ...out,
          steps: out.steps.map((l) =>
            typeof l === "string" ? l.replace(/\$(-?\d+)\$과 \$/g, (_, d: string) => `$${d}$${gwaOf(Number(d))} $`) : l,
          ),
        };
      },
    }),
    "factors-hidden-in-a-shift-rule": more<[number, number, number, number]>({
      domain: "세 인수의 첫 값 s는 -5~3(0 · -3 아님), 삼차항의 계수 c는 ±1~3, 나머지를 주는 값 · 묻는 값은 -4~6",
      when: "s가 0이나 -3이면 발문에 «(x)»가 찍힌다. 두 값은 세 인수의 값이 아니고 서로 다르다.",
      branch: "삼차항의 계수가 양수 / 음수",
      load: "나머지의 절댓값 120 이하",
      each: () =>
        spread(
          grid([-5, -4, -2, -1, 1, 2, 3], nonzero(3), span(-4, 6), span(-4, 6)).filter(([s, c, u, v]) => {
            const rs = [s, s + 1, s + 2];
            if (rs.includes(u) || rs.includes(v) || u === v) return false;
            const [R, out] = [c * mult(rs.map((r) => u - r)), c * mult(rs.map((r) => v - r))];
            return Math.abs(R) <= 120 && Math.abs(out) <= 120;
          }),
          "factors-hidden-in-a-shift-rule",
        ),
      count: 5,
      // 식이 같고(s, c) 묻는 값만 다른 것, 평행이동한 짝은 같은 문항이다.
      twin: (s, c, u, v) => [`${s}|${c}`, `${c}|${u - s}|${v - s}`],
      // 공개 판의 «x=…을 대입하면»은 수의 받침을 보지 않는다.
      patch: (item, s) => {
        const at = (v: number) => `$x=${v}$${eulOf(v)} 대입하면`;
        const first = `${at(s)} $0=-3f(${s})$이므로 $f(${s})=0$이다. ${at(s + 3)} $3f(${s + 2})=0$이므로 $f(${s + 2})=0$이다. 또 ${at(s + 1)} $f(${s})=-2f(${s + 1})$이므로 $f(${s + 1})=0$이다.`;
        return { ...item, steps: [first, ...item.steps.slice(1)] };
      },
    }),
    "coefficients-from-two-remainders": more<[number[], number, number]>({
      domain: "계수는 최고차 1~3, 나머지 0~4(차수 2 · 3), 큰 수 B는 5~10, 마지막에 대입하는 값은 ±2 · ±3 · -1",
      when: "계수의 합이 B보다 작다. 마지막 값은 1이 아니다(답이 주어진 나머지 그대로).",
      branch: "마지막에 대입하는 값이 양수 / 음수",
      load: "f(B)의 값 3000 이하",
      each: () =>
        spread(
          grid(
            [...grid([1, 2, 3], span(0, 4), span(0, 4), span(0, 4)), ...grid([1, 2, 3], span(0, 4), span(0, 4))] as number[][],
            span(5, 10),
            [-3, -2, -1, 2, 3],
          ).filter(([cs, B]) => cs.reduce((x, y) => x + y, 0) < B && value(C(...cs), B) <= 3000),
          "coefficients-from-two-remainders",
        ),
      count: 5,
      // 다항식이 같으면(큰 수나 마지막 값만 다르면) 같은 문항이다.
      twin: (cs) => `${cs}`,
      // 공개 판은 나머지가 0인 줄을 «…+0»으로 쓴다.
      patch: (item) => ({
        ...item,
        steps: item.steps.map((l) => (typeof l === "string" ? l.replace(/\+0\$/g, () => "$") : l)),
      }),
    }),
    "largest-of-three-remainders": more<[number, number, number]>({
      domain: "x²의 계수 k는 1~4, 가운데 값 c는 -3~3, 간격 d는 1~3",
      when: "kd²이 짝수(M이 정수).",
      branch: "가운데 값이 0 / 0이 아님",
      load: "M 18 이하",
      each: () =>
        spread(
          grid([1, 2, 3, 4], span(-3, 3), [1, 2, 3]).filter(([k, , d]) => (k * d * d) % 2 === 0),
          "largest-of-three-remainders",
        ),
      // M은 k와 d로만 정해지고, 가운데 값 c를 바꾼 것은 평행이동한 같은 문항이다(총괄 2026-12-24 — 배수 · 부호 ·
      // 평행이동으로 같아지는 것은 뺀다). 공개한 다섯이 (k, d)로 넷을 쓰고, 부담 조건을 지키며 남는 것이 셋이다.
      count: 3,
      twin: (k, _c, d) => `${k}|${d}`,
      patch: (item) => {
        const out = remark(item, 0, 1, "세 나머지를 함숫값으로 나타내었으나 $a$, $b$의 식으로 정리하지 않았다.");
        return remark(out, 2, 1, "세 나머지의 범위를 부등식으로 나타내었으나 더하여 $M$의 범위를 끌어내지 못하였다.");
      },
    }),
  }),
  extra: x09Extra,
};
