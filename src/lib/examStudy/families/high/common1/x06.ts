/**
 * HC10106 다항식의 나눗셈(2) 조립제법 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `p06.ts`는 고치지 않는다. HC10104 · HC10105 검토의 기준을 처음부터 따른다.
 * - 차시 전체 «같은 수» 열쇠: 나눗셈은 `same.ts`의 `division`(x를 -x · x+t · a-x로 바꾼 것, 상수배, 몫과 나누는 식의
 *   맞바꿈을 지운다). 일차식의 거듭제곱으로 고쳐 쓰는 유형은 고친 식의 계수만 열쇠로 쓴다(나누는 수 k는 평행이동이다).
 * - 판단이 같은 묶음(유형)은 늘린 것 다섯까지.
 * - 늘린 객관식의 오답은 그 설명대로 풀어 나오는 값만 쓴다. 차수가 달라 풀지 않고 지울 보기, «정답과 그 부호를 바꾼
 *   값» 하나뿐인 부호 짝은 쓰지 않는다.
 * - 채점 기준의 대안에 뒤 차시의 도구(나머지정리 · 항등식의 계수 비교 · 인수정리)를 쓰지 않는다. 오류는 정답에
 *   이르지 않는 잘못으로 쓴다(«…을 쓰지 않았다»만으로는 답이 맞을 수 있다).
 *
 * 늘리지 않는 유형과 까닭:
 * - why-the-table-works: 발문이 «전개한 식의 계수를 견주어» 설명하라고 한다. 계수 비교는 항등식(HC10107)의 도구이다.
 */
import { E, divisors, eq, put, res } from "../check";
import { aim, remark, retext, rewrong, seat, signSafe } from "../more";
import { P, p, sgn } from "../mp";
import { more, type HighCase, type HighExpansion, type Wrong } from "../spec";
import { grid, nonzero, span, spread } from "./grid";
import { division, remainders } from "./same";

const X = P.v("x");
const C = (cs: readonly number[]) => P.coef(cs);
/** 조립제법의 아래 줄 */
const low = (cs: readonly number[], k: number) =>
  cs.reduce<number[]>((r, c, i) => [...r, i ? c + k * r[i - 1] : c], []);
/** 아래 줄과 나누는 수로 되찾은 첫 줄 */
const top = (l: readonly number[], k: number) => l.map((v, i) => (i ? v - k * l[i - 1] : v));
const Q = (l: readonly number[]) => C(l.slice(0, -1));
const last = (l: readonly number[]) => l[l.length - 1];
const big = (list: readonly number[], lim: number) => list.some((v) => Math.abs(v) > lim);
/** 조건 후보를 정해진 차례로 섞어 앞의 일부만 쓴다(`x05.ts`와 같은 까닭). */
const pick = <T>(list: readonly T[], salt: string): T[] => spread(list, salt).slice(0, 3000);
/** x-k로 나눈 나눗셈의 열쇠 */
const byLinear = (k: number, q: readonly number[], r: number) => division(X.minus(k), C(q), P.num(r));
/** 같은 값 · 정답과 같은 값을 뺀 오답 */
const distinct = (answer: string, list: readonly Wrong[]): Wrong[] => {
  const seen = new Set([answer]);
  return list.filter(([v]) => !seen.has(String(v)) && Boolean(seen.add(String(v))));
};
/** 일차식 (x-k)의 거듭제곱으로 고친 식의 열쇠. k는 평행이동이라 넣지 않는다. */
const recentered = (cs: readonly number[]) => `rc:${cs.join(",")}`;
/** x-k로 거듭 나눈 나머지(낮은 차수부터)와 마지막 몫 */
const recenter = (cs: readonly number[], k: number) => {
  const out: number[] = [];
  let row = [...cs];
  while (row.length > 1) {
    const l = low(row, k);
    out.push(last(l));
    row = l.slice(0, -1);
  }
  return [...out, row[0]].reverse();
};
/**
 * (x-k)에 대한 식 a(x-k)³+b(x-k)²+c(x-k)+d를 전개한 계수와, 그 식을 x-h로 세 번 조립제법한 아래 줄 · 세 나머지와
 * 마지막 몫 · 그 합(sum-of-recentered-coefficients 의 늘린 판 해설과 검산).
 */
const resum = (k: number, d: number, c: number, b: number, a: number, h: number) => {
  const T = X.minus(k);
  const F = T.pow(3).times(a).plus(T.pow(2).times(b)).plus(T.times(c)).plus(d);
  const cs = [3, 2, 1, 0].map((e) => F.at("x", e).n);
  const rows: number[][] = [];
  let row = cs;
  for (let i = 0; i < 3; i++) {
    const l = low(row, h);
    rows.push(l);
    row = l.slice(0, -1);
  }
  const parts = [last(rows[0]), last(rows[1]), last(rows[2]), row[0]];
  return { cs, rows, parts, sum: parts.reduce((s, v) => s + v, 0) };
};
const LEAD = [1, 2, 3];
const sq = (N: number) => span(1, N).filter((m) => N % (m * m) === 0);

export const x06: HighExpansion = {
  lesson: "HC10106",
  more: {
    /* ── 기본 ── */
    "read-the-table": more<[number, number, number, number, number]>({
      domain: "왼쪽의 수 k는 ±1~4, 아래 줄은 l0(1~3), l1 · l2(±1~6), 나머지 ±1~9",
      when: "첫 줄의 수가 모두 0이 아니다(빠진 항이 있는 표는 forgotten-zero가 다룬다).",
      branch: "왼쪽에 쓰는 수가 양수 / 음수",
      load: "첫 줄 · 둘째 줄의 수의 절댓값 20 이하",
      each: () => pick(grid(nonzero(4), LEAD, nonzero(6), nonzero(6), nonzero(9)), "read-the-table"),
      test: (k, ...l) => {
        const cs = top(l, k);
        return (cs.some((c) => c === 0) && "빠진 항") || (big([...cs, ...l.map((v) => k * v)], 20) && "수가 큼");
      },
      same: (k, l0, l1, l2, r) => [byLinear(k, [l0, l1, l2], r)],
      // 공개한 판의 «아래 줄의 네 수를 모두 몫의 계수로 읽었다»는 삼차식이라 풀지 않고 지운다. 한 곳만 틀린 보기만
      // 두면 정답이 가운데에 놓이므로, 몫과 나머지를 함께 잘못 읽은 보기를 하나 넣는다.
      patch: (item: HighCase, k: number, ...l: number[]) => {
        const cs = top(l, k);
        const m = [l[0] * k, l[1] * k, l[2] * k];
        const r = last(l);
        const say = (q: P, v: number) => `몫은 $${q.tex}$, 나머지는 $${v}$`;
        return {
          ...item,
          wrong: distinct(item.answer, [
            [say(Q(cs), cs[3]), "첫 줄을 아래 줄로 잘못 보고 첫 줄의 수로 몫과 나머지를 읽었다."],
            [say(C(m), r), "둘째 줄의 수를 몫의 계수로 읽었다."],
            [say(Q(l), m[2]), "나머지를 둘째 줄의 마지막 수로 읽었다."],
            [say(Q(l), -r), "나머지의 부호를 바꾸었다."],
            [say(Q(cs), r), "첫 줄의 앞의 세 수를 몫의 계수로 읽었다."],
          ]),
        };
      },
      count: 5,
    }),
    "quotient-with-missing-terms": more<[number, number, number, number, number, number]>({
      domain: "왼쪽의 수 k는 ±1~3, 사차식의 계수는 최고차항 1 · 2, 가운데 셋은 -4~4(0이 하나 이상), 상수항 ±1~7",
      when: "가운데 세 계수 가운데 0이 있어야 «빠진 항»이 뜻이 있다. k가 1이면 «왼쪽의 수를 곱하지 않은» 잘못이 정답과 같다.",
      branch: "빠진 항이 둘 / 하나",
      load: "아래 줄의 수의 절댓값 30 이하",
      each: () =>
        pick(
          grid([2, 3, -1, -2, -3], [1, 2], span(-4, 4), span(-4, 4), span(-4, 4), nonzero(7)),
          "quotient-with-missing-terms",
        ),
      test: (k, ...cs) =>
        (!cs.slice(1, 4).includes(0) && "빠진 항 없음") ||
        (cs.slice(1, 4).every((c) => c === 0) && "가운데가 모두 0") ||
        (big(low(cs, k), 30) && "수가 큼"),
      // 검토(0b519847c): 묻는 것이 몫뿐이라 상수항만 다른 두 식(x⁴-3x²-2 · x⁴-3x²+5를 x-2로)은 같은 문항이다. 나머지를
      // 뺀 열쇠(`qo:`)를 더한다.
      same: (k, ...cs) => {
        const l = low(cs, k);
        return [byLinear(k, l.slice(0, -1), last(l)), `qo:${byLinear(k, l.slice(0, -1), 0)}`];
      },
      // 공개한 판의 «0을 쓰지 않았다» · «나머지까지 몫으로 읽었다»는 몫의 차수가 달라 풀지 않고 지운다. 차수가 같은
      // 실제 잘못으로 바꾼다.
      patch: (item: HighCase, k: number, ...cs: number[]) => {
        const l = low(cs, k);
        const packed = low(cs.filter((c) => c), k);
        const head = Q(l).tex;
        const list: Wrong[] = [
          [Q(low(cs, -k)).tex, "왼쪽에 쓰는 수의 부호를 반대로 하였다."],
          [Q(cs).tex, "첫 줄의 앞의 네 수를 몫의 계수로 읽었다."],
          [Q(low(cs, 1)).tex, "왼쪽의 수를 곱하지 않고 앞 열의 아래 줄의 수를 그대로 더하였다."],
          [C(packed).tex, "빠진 항의 자리에 $0$을 쓰지 않았고, 아래 줄의 수를 모두 몫의 계수로 읽었다."],
          [C([...l.slice(0, 3), l[3] + l[4]]).tex, "나머지를 몫의 상수항에 더하였다."],
        ];
        return { ...item, wrong: distinct(head, list.filter(([v]) => p(String(v)).deg() === 3)) };
      },
      count: 5,
    }),
    "remainder-of-quartic": more<[number, number, number, number, number, number]>({
      domain: "왼쪽의 수 k는 ±1~3, 사차식의 계수는 최고차항 1~3, 나머지 넷은 ±1~4",
      when: "빠진 항이 없다(빠진 항은 quotient-with-missing-terms가 다룬다).",
      branch: "왼쪽에 쓰는 수가 양수 / 음수",
      load: "아래 줄의 수의 절댓값 60 이하",
      each: () =>
        pick(grid(nonzero(3), LEAD, nonzero(4), nonzero(4), nonzero(4), nonzero(4)), "remainder-of-quartic"),
      test: (k, ...cs) => big(low(cs, k), 60) && "수가 큼",
      same: (k, ...cs) => {
        const l = low(cs, k);
        return [byLinear(k, l.slice(0, -1), last(l))];
      },
      count: 5,
    }),
    "top-entry-of-the-table": more<[number, number, number, number, number]>({
      domain: "왼쪽의 수 k는 ±1~5, 아래 줄은 l0(1~3), l1 · l2(±1~5), 나머지 ±1~9",
      when: "첫 줄의 수가 모두 0이 아니다. 구하는 칸의 수가 아래 줄의 수와 같으면(둘째 줄이 0) 묻는 뜻이 없다.",
      branch: "왼쪽에 쓰는 수가 양수 / 음수",
      load: "첫 줄 · 둘째 줄의 수의 절댓값 25 이하",
      each: () => pick(grid(nonzero(5), LEAD, nonzero(5), nonzero(5), nonzero(9)), "top-entry-of-the-table"),
      test: (k, ...l) => {
        const cs = top(l, k);
        return (cs.some((c) => c === 0) && "빠진 항") || (big([...cs, ...l.map((v) => k * v)], 25) && "수가 큼");
      },
      same: (k, l0, l1, l2, r) => [byLinear(k, [l0, l1, l2], r)],
      count: 5,
    }),
    "larger-remainder": more<[number, number, number, number, number, number]>({
      domain: "두 일차식 x-u, x-v(u, v는 ±1~3, 서로 다름), 삼차식의 계수는 최고차항 1~3, 나머지는 -6~6",
      when: "두 나머지가 달라야 더 큰 것이 정해진다. 왼쪽의 수의 부호를 바꾼 잘못의 나머지는 바른 나머지와 달라야 한다.",
      branch: "앞의 나머지가 더 큼 / 뒤의 나머지가 더 큼",
      load: "아래 줄의 수의 절댓값 40 이하",
      each: () =>
        pick(
          grid(nonzero(3), nonzero(3), LEAD, span(-6, 6), span(-6, 6), nonzero(6)).filter(([u, v]) => u !== v),
          "larger-remainder",
        ),
      test: (u, v, ...cs) => {
        const [a, b] = [low(cs, u), low(cs, v)];
        const [ra, rb] = [last(a), last(b)];
        return (
          (ra === rb && "나머지가 같음") ||
          ((last(low(cs, -u)) === ra || last(low(cs, -v)) === rb) && "부호를 바꾼 나머지가 같음") ||
          (last(low(a, v)) === rb && "앞의 아래 줄로 나누어도 같음") ||
          (big([...a, ...b], 40) && "수가 큼")
        );
      },
      same: (u, v, ...cs) => {
        const [a, b] = [low(cs, u), low(cs, v)];
        return [byLinear(u, a.slice(0, -1), last(a)), byLinear(v, b.slice(0, -1), last(b))];
      },
      // 둘째 기준의 대안 «두 표를 하나로 이어 첫 줄을 한 번만 써도 된다»는 다른 풀이가 아니다.
      patch: (item: HighCase, _u: number, v: number) =>
        remark(item, 2, 2, `$${X.minus(v).tex}$로 직접 나누어 나머지를 구해도 된다.`),
      count: 5,
    }),
    "forgotten-zero": more<[number, number, number]>({
      domain: "왼쪽의 수 k는 ±1~5, x³+ax+b의 a · b는 ±1~9",
      when: "x²의 항이 없는 삼차식이다.",
      branch: "왼쪽에 쓰는 수가 양수 / 음수",
      load: "아래 줄의 수의 절댓값 40 이하",
      each: () => pick(grid(nonzero(5), nonzero(9), nonzero(9)), "forgotten-zero"),
      test: (k, a, b) => big(low([1, 0, a, b], k), 40) && "수가 큼",
      same: (k, a, b) => {
        const l = low([1, 0, a, b], k);
        return [byLinear(k, l.slice(0, -1), last(l))];
      },
      count: 5,
    }),
    /* ── 응용 ── */
    "table-for-scaled-divisor": more<[number, number, number, number, number, number]>({
      domain: "나누는 식 ax-b(a는 2, 3, b는 ±1~4, 서로소), 몫은 q2(1~3) · q1 · q0(±1~4), 나머지 ±1~9",
      when: "a가 1이 아니어야 표에서 읽은 몫을 고쳐야 한다.",
      branch: "왼쪽의 분수가 양수 / 음수",
      load: "첫 줄의 수의 절댓값 30 이하",
      each: () =>
        pick(
          grid([2, 3], nonzero(4), LEAD, nonzero(4), nonzero(4), nonzero(9)).filter(([a, b]) => b % a !== 0),
          "table-for-scaled-divisor",
        ),
      test: (a, b, q2, q1, q0, r) => {
        const f = X.times(a).minus(b).times(C([q2, q1, q0])).plus(r);
        return big([3, 2, 1, 0].map((e) => f.at("x", e).n), 30) && "수가 큼";
      },
      same: (a, b, q2, q1, q0, r) => [division(X.times(a).minus(b), C([q2, q1, q0]), P.num(r))],
      // 공개한 판의 다섯째 오답 «묶어 낸 수의 부호를 반대로 했다»는 최고차항의 계수가 음수라 풀지 않고 지운다.
      // 검토(0b519847c): 해설의 «둘째 식»이 무엇인지 앞에 이름이 없다. 식을 직접 적는다.
      patch: (item: HighCase, a: number, _b: number, q2: number, q1: number, q0: number) => ({
        ...retext(
          item,
          /, 둘째 식을 \$([^$]*)\$로 묶으면/,
          `, $${C([a * q2, a * q1, a * q0]).tex}=$1$이므로`,
        ),
        wrong: (item.wrong ?? []).filter(([, w]) => w !== "묶어 낸 수의 부호를 반대로 했다."),
      }),
      count: 5,
    }),
    "dividend-from-two-rows": more<[number, number, number, number, number]>({
      domain: "k는 ±1~4, 아래 줄은 l0(1~3), l1 · l2(±1~6), 나머지 ±1~9",
      when: "첫 줄의 수가 모두 0이 아니다.",
      branch: "왼쪽에 쓰는 수가 양수 / 음수",
      load: "첫 줄의 수의 절댓값 20 이하",
      each: () => pick(grid(nonzero(4), LEAD, nonzero(6), nonzero(6), nonzero(9)), "dividend-from-two-rows"),
      test: (k, ...l) => {
        const cs = top(l, k);
        return (cs.some((c) => c === 0) && "빠진 항") || (big([...cs, ...l.map((v) => k * v)], 20) && "수가 큼");
      },
      same: (k, l0, l1, l2, r) => {
        const cs = top([l0, l1, l2, r], k);
        const o = low(cs, -k);
        return [byLinear(k, [l0, l1, l2], r), byLinear(-k, o.slice(0, -1), last(o))];
      },
      // 공개한 판의 넷째 오답 «첫 줄의 수를 구할 때 둘째 줄의 수를 더했다»는 그렇게 되찾은 식을 x+k로 나누면 아래 줄이
      // 처음의 표와 같아져 언제나 첫째 오답(처음의 나머지)과 같은 값이다. 실제로 다른 값이 나오는 잘못으로 바꾼다.
      // «처음의 나머지의 부호만 바꾼» 값은 정답과 부호만 다른 짝을 만들 수 있어 맨 뒤에 둔다.
      patch: (item: HighCase, k: number, ...l: number[]) => {
        const cs = top(l, k);
        return {
          ...item,
          wrong: distinct(item.answer.replace(/\$/g, ""), [
            [String(last(l)), "처음의 표에 있는 나머지를 그대로 썼다."],
            [String(cs[3]), "$f(x)$의 상수항을 나머지로 썼다."],
            // 검토(0b519847c): k의 부호만 틀리면 표의 둘째 줄로 되찾은 f(x)는 그대로라 이 값이 나오지 않는다. 둘째 줄도
            // 틀린 k로 다시 계산해야 이 값이다 — 설명을 끝까지 계산한 그대로 쓴다.
            [
              String(last(low(top(l, -k), k))),
              "$k$의 부호를 반대로 정하고, 둘째 줄의 수도 그 $k$로 다시 계산하여 첫 줄을 되찾았다.",
            ],
            [String(last(low(l, -k))), "첫 줄을 되찾지 않고 아래 줄의 수를 첫 줄에 써서 조립제법을 하였다."],
            [String(-last(l)), "처음의 나머지의 부호만 바꾸었다."],
          ]),
        };
      },
      count: 5,
    }),
    "quotient-from-remainder": more<[number, number, number, number]>({
      domain: "k는 ±1~3, x³+ax²+bx+c의 a는 ±1~6, b는 ±1~6, c는 ±1~9",
      when: "나머지의 식은 a에 대한 일차식이고 a의 계수 k²이 0이 아니라 a가 하나로 정해진다.",
      branch: "왼쪽에 쓰는 수가 양수 / 음수",
      load: "아래 줄의 수의 절댓값 30 이하",
      each: () => pick(grid(nonzero(3), nonzero(6), nonzero(6), nonzero(9)), "quotient-from-remainder"),
      test: (k, a, b, c) => {
        const l = low([1, a, b, c], k);
        return (big(l, 30) && "수가 큼") || (last(l) === 0 && "나누어떨어짐");
      },
      same: (k, a, b, c) => {
        const l = low([1, a, b, c], k);
        return [byLinear(k, l.slice(0, -1), last(l))];
      },
      count: 5,
    }),
    "remainder-of-the-quotient": more<[number, number, number, number, number, number]>({
      domain: "u, v는 ±1~3, 삼차식의 계수는 최고차항 1 · 2, 나머지는 -6~6",
      when: "몫은 이차식이고 다시 일차식으로 나눈다.",
      branch: "먼저 쓰는 수가 양수 / 음수",
      load: "아래 줄의 수의 절댓값 30 이하",
      each: () =>
        pick(grid(nonzero(3), nonzero(3), [1, 2], span(-6, 6), span(-6, 6), nonzero(6)), "remainder-of-the-quotient"),
      test: (u, v, ...cs) => {
        const a = low(cs, u);
        return big([...a, ...low(a.slice(0, 3), v)], 30) && "수가 큼";
      },
      // 검토(0b519847c)의 같은 흠: 답은 몫을 다시 나눈 나머지라 처음의 식의 상수항이 쓰이지 않는다. 처음의 나머지를 뺀
      // 열쇠(`qo:`)를 더한다.
      same: (u, v, ...cs) => {
        const a = low(cs, u);
        const b = low(a.slice(0, 3), v);
        return [
          byLinear(u, a.slice(0, -1), last(a)),
          byLinear(v, b.slice(0, -1), last(b)),
          `qo:${byLinear(u, a.slice(0, -1), 0)}`,
        ];
      },
      count: 5,
    }),
    "synthetic-for-scaled-divisor": more<[number, number, number, number, number, number]>({
      domain: "나누는 식 ax-b(a는 2, 3, b는 ±1~4, 서로소), 몫은 q2(1~3) · q1 · q0(±1~4), 나머지 ±1~9",
      when: "a가 1이 아니어야 아래 줄의 식을 그대로 쓸 수 없다. 나머지가 a의 배수가 아니어야 «나머지도 a로 나눈» 잘못이 드러난다.",
      branch: "왼쪽의 분수가 양수 / 음수",
      load: "첫 줄의 수의 절댓값 30 이하",
      each: () =>
        pick(
          grid([2, 3], nonzero(4), LEAD, nonzero(4), nonzero(4), nonzero(9)).filter(([a, b]) => b % a !== 0),
          "synthetic-for-scaled-divisor",
        ),
      test: (a, b, q2, q1, q0, r) => {
        const f = X.times(a).minus(b).times(C([q2, q1, q0])).plus(r);
        return (big([3, 2, 1, 0].map((e) => f.at("x", e).n), 30) && "수가 큼") || (r % a === 0 && "나머지가 a의 배수");
      },
      same: (a, b, q2, q1, q0, r) => [division(X.times(a).minus(b), C([q2, q1, q0]), P.num(r))],
      // 검토(0b519847c): 발문이 «조립제법을 이용하여»라 직접 나눈 풀이는 만점 풀이가 아니다. 조립제법 안의 다른 길(처음의
      // 식을 a로 나누어 첫 줄에 쓰기)을 대안으로 둔다. 해설의 «둘째 식» · «앞의 식»은 식을 직접 적는다.
      patch: (item: HighCase, a: number, _b: number, q2: number, q1: number, q0: number) => {
        const left = /\\left\(x[^$]*?\\right\)/.exec(String(item.steps[0]))?.[0] ?? "";
        const [obj, dir] = a === 3 ? ["을", "으로"] : ["를", "로"];
        return remark(
          retext(
            item,
            /둘째 식에서 \$\d\$[을를] 묶어 앞의 식에 곱하면/,
            `$${C([a * q2, a * q1, a * q0]).tex}=${a}(${C([q2, q1, q0]).tex})$이므로 $${a}$${obj} $${left}$에 곱하면`,
          ),
          1,
          2,
          `처음의 식을 $${a}$${dir} 나눈 식의 계수를 첫 줄에 쓰고 조립제법을 하여, 아래 줄에서 몫을 바로 읽고 마지막 수에 $${a}$${obj} 곱하여 나머지를 구해도 된다.`,
        );
      },
      count: 5,
    }),
    /* ── 심화하 ── */
    "recover-the-blanks": more<[number, number, number, number, number]>({
      domain: "k는 ±1~4, 아래 줄은 l0(1~4), l1 · l2(±1~5), 첫 줄의 상수항 ±1~9",
      when: "둘째 줄의 첫 수가 k와 아래 줄의 첫 수의 곱이라 k가 정해진다.",
      branch: "왼쪽에 쓰는 수가 양수 / 음수",
      load: "a, b, c의 절댓값 20 이하",
      each: () => pick(grid(nonzero(4), [1, 2, 3, 4], nonzero(5), nonzero(5), nonzero(9)), "recover-the-blanks"),
      test: (k, l0, l1, l2, t3) => {
        const [a, b, c] = [l1 - k * l0, l2 - k * l1, t3 + k * l2];
        return (big([a, b, c], 20) && "수가 큼") || ((a === 0 || b === 0 || c === 0) && "빈칸이 0");
      },
      same: (k, l0, l1, l2, t3) => [byLinear(k, [l0, l1, l2], t3 + k * l2)],
      // 검토(0b519847c): 공개한 판의 «마지막 열의 수를 더하지 않았다»는 마지막 열에서 둘째 줄의 수를 더하지 않은 것으로도
      // 읽혀 값이 갈린다. 보기의 값은 c를 빼고 a+b만 구한 값이다.
      patch: (item: HighCase) => rewrong(item, "마지막 열의 수를 더하지 않았다.", "$c$를 더하지 않고 $a+b$만 구했다."),
      count: 5,
    }),
    "unknowns-on-both-sides": more<[number, number, number, number]>({
      domain: "x²의 계수 t는 ±1~5, k는 ±1~4, 몫의 상수항 b는 ±1~6, 상수항 c는 ±1~9",
      when: "몫의 일차항의 계수 t+k가 0이 아니다(0이면 발문의 꼴이 달라진다).",
      branch: "왼쪽에 쓰는 수가 양수 / 음수",
      load: "a와 나머지의 절댓값 30 이하",
      each: () => pick(grid(nonzero(5), nonzero(4), nonzero(6), nonzero(9)), "unknowns-on-both-sides"),
      test: (t, k, b, c) => {
        const u = t + k;
        const a = b - k * u;
        return (u === 0 && "몫의 일차항이 없음") || (a === 0 && "a가 0") || (big([a, c + k * b], 30) && "수가 큼");
      },
      same: (t, k, b, c) => [byLinear(k, [1, t + k, b], c + k * b)],
      // 공개한 판의 «이항하면서 부호를 잘못 옮겼다»(-a)는 k를 구할 때 부호를 잘못 옮기면 b와 a가 모두 부호가 바뀌어
      // 나오는 값이다. 그 잘못을 그대로 쓴다. 정답과 그 부호를 바꾼 값만 짝이 되므로 맨 뒤에 둔다.
      // 정답 자리는 조건마다 정한 곳에 가깝게 오답의 차례를 고른다(`signSafe` — 정답과 그 부호를 바꾼 값만 짝이 되면 뺀다).
      patch: (item: HighCase, t: number, k: number, b: number, c: number) => {
        const u = t + k;
        const a = b - k * u;
        const r = c + k * b;
        const list: [number, string][] = [
          [b + k * u, "첫 줄의 수를 구할 때 둘째 줄의 수를 빼지 않고 더했다."],
          [b, "아래 줄의 수를 첫 줄의 수로 읽었다."],
          [b - u, "몫의 일차항의 계수에 $k$를 곱하지 않았다."],
          [b - k * t, "$x$의 계수의 열에서 몫의 일차항의 계수 대신 나누어지는 식의 $x^2$의 계수를 $k$에 곱하였다."],
          ...((r + c) % k === 0
            ? [[(r + c) / k - k * u, `$${c}+bk=${r}$에서 $${c}$를 옮길 때 부호를 바꾸지 않았다.`] as [number, string]]
            : []),
          [-a, `$${t}+k=${u}$에서 이항하면서 부호를 잘못 옮겨 $k=${-k}$로 보았다.`],
        ];
        return signSafe(
          { ...item, wrong: distinct(String(a), list.map(([v, w]) => [String(v), w] as Wrong)) },
          seat([t, k, b, c]),
        );
      },
      count: 5,
    }),
    "remainder-by-square": more<[number, number, number, number, number]>({
      domain: "k는 ±1~3, 삼차식의 계수는 최고차항 1 · 2, 나머지는 ±1~6",
      when: "(x-k)²으로 나눈 나머지는 일차식이다. 그 일차식의 일차항이 0이 아니어야 두 번 나눈 뜻이 있다.",
      branch: "왼쪽에 쓰는 수가 양수 / 음수",
      load: "아래 줄의 수의 절댓값 40 이하",
      each: () => pick(grid(nonzero(3), [1, 2], nonzero(6), nonzero(6), nonzero(6)), "remainder-by-square"),
      test: (k, ...cs) => {
        const a = low(cs, k);
        const b = low(a.slice(0, 3), k);
        return (last(b) === 0 && "나머지가 상수") || (big([...a, ...b], 40) && "수가 큼");
      },
      same: (k, ...cs) => {
        const D = X.minus(k).pow(2);
        const [q, r] = C(cs).div(D);
        return [division(D, q, r)];
      },
      count: 5,
    }),
    "value-near-hundred": more<[number, number, number, number]>({
      domain: "k는 ±1~3, (x-k)에 대한 식의 계수 b · c · d는 ±1~6",
      when: "x-k=100이 되는 x를 대입한다.",
      branch: "왼쪽에 쓰는 수가 양수 / 음수",
      load: "주어진 식의 계수의 절댓값 60 이하",
      each: () => pick(grid(nonzero(3), nonzero(6), nonzero(6), nonzero(6)), "value-near-hundred"),
      test: (k, b, c, d) => {
        const T = X.minus(k);
        const f = T.pow(3).plus(T.pow(2).times(b)).plus(T.times(c)).plus(d);
        return big([3, 2, 1, 0].map((e) => f.at("x", e).n), 60) && "수가 큼";
      },
      // 검토(0b519847c): t의 식에서 상수항만 다른 짝(공개한 t³+t²-4t+5와 늘린 t³+t²-4t+2)은 같은 문항이다. 상수항을
      // 뺀 열쇠를 더한다.
      same: (_k, b, c, d) => [recentered([1, b, c, d]), `vn:${b},${c}`],
      count: 5,
    }),
    "constant-middle-row": more<[number, number, number]>({
      domain: "x³의 계수 q는 1~3, k는 ±2~5, 나머지 ±1~9",
      when: "k=1이면 둘째 줄의 수와 아래 줄의 수가 같아 «둘째 줄의 수를 옮겨 적은» 잘못이 정답이 된다.",
      branch: "왼쪽에 쓰는 수가 양수 / 음수",
      load: "f(x)의 계수의 절댓값 20 이하",
      each: () => pick(grid(LEAD, [2, 3, 4, 5, -1, -2, -3, -4, -5], nonzero(9)), "constant-middle-row"),
      test: (q, k, r) => big([q - q * k, r - q * k], 20) && "수가 큼",
      // 검토(0b519847c): x³의 계수와 둘째 줄의 수가 같고 나머지만 다르면 f(x)의 상수항만 다르다(공개한 판과 늘린 판이
      // 겹쳤다). 나머지를 뺀 열쇠를 더한다.
      same: (q, k, r) => [byLinear(k, [q, q, q], r), `cm:${q}|${q * k}`],
      // 둘째 기준의 오류 «세 수가 같은 까닭을 쓰지 않았다»는 답이 맞을 수 있다. 실제로 답이 틀리는 잘못으로 쓴다.
      // 첫 기준의 오류 «둘째 줄의 수를 그대로 k로 보았다»는 x³의 계수가 1이면 둘째 줄의 수가 곧 k라 답이 맞는다.
      // 둘째 검토: «k의 부호를 반대로»만 쓰면 둘째 기준이 허용한 «세 수가 같으면 k로 나눈 세 수도 같다»로 가서
      // 정답이 나온다. 틀린 k로 둘째 줄을 나누는 데까지 써서 어느 길로도 답이 틀리게 한다(다섯 문항 모두 — 총괄 결정 4).
      patch: (item: HighCase, q: number, k: number) =>
        remark(
          remark(item, 1, 3, "$k$의 부호를 반대로 정하고, 그 수로 둘째 줄의 수를 나누어 아래 줄을 구하였다."),
          2,
          3,
          `둘째 줄의 수 $${q * k}$를 아래 줄의 수로 그대로 옮겨 적었다.`,
        ),
      count: 5,
    }),
    "wrong-number-on-the-left": more<[number, number, number, number, number]>({
      domain: "바른 수 k는 ±1~4(잘못 쓴 수는 -k), 잘못 얻은 아래 줄은 l0(1~3), l1 · l2(±1~6), 마지막 수 ±1~9",
      when: "잘못 쓴 수가 바른 수와 다르다(k가 0이 아니다).",
      branch: "왼쪽에 쓰는 수가 양수 / 음수",
      load: "되찾은 첫 줄과 바른 아래 줄의 수의 절댓값 30 이하",
      each: () => pick(grid(nonzero(4), LEAD, nonzero(6), nonzero(6), nonzero(9)), "wrong-number-on-the-left"),
      test: (k, ...l) => {
        const cs = top(l, -k);
        return (cs.some((c) => c === 0) && "빠진 항") || (big([...cs, ...low(cs, k)], 30) && "수가 큼");
      },
      same: (k, ...l) => {
        const o = low(top(l, -k), k);
        return [byLinear(-k, l.slice(0, -1), last(l)), byLinear(k, o.slice(0, -1), last(o))];
      },
      // 검토(0b519847c): 삼차식을 되찾지 않고 잘못 쓴 표가 나타내는 식을 바른 일차식으로 묶어 고치는 맞는 풀이가 첫째
      // 기준에서 까닭 없이 점수를 잃는다. 두 기준의 대안에 그 길을 더한다.
      patch: (item: HighCase) =>
        retext(
          retext(
            item,
            /([을를]) 전개하여 구해도 된다\./,
            "$1 전개하여 구해도 되고, 삼차식을 되찾지 않고 잘못 쓴 표가 나타내는 이 식을 바른 일차식으로 묶어 고쳐도 된다.",
          ),
          /되찾은 식을 \$[^$]*\$(?:으로|로) 직접 나누어도 된다\./,
          "되찾은 식을 바른 일차식으로 직접 나누어도 되고, 묶어 고친 풀이는 남은 식을 바른 일차식으로 다시 나누어 몫에 더하면 된다.",
        ),
      count: 5,
    }),
    /* ── 심화중 ── */
    "least-coefficient-by-divisors": more<[number, number]>({
      domain: "몫의 일차항의 계수 t는 2~8, 상수항 N은 6~40(양의 약수가 넷 이상)",
      when: "k=-m(m은 N의 양의 약수)마다 b=N/m+tm이 정해진다.",
      branch: "최솟값이 되는 약수가 둘 / 하나",
      load: "b의 절댓값 400 이하",
      // t=1이면 «k=-1만» · «c=1만» 조사한 값이 같아지고 «t를 곱하지 않은» 값이 정답이 되어 쓰지 않는다.
      each: () => pick(grid(span(2, 8), span(6, 40)).filter(([, N]) => divisors(N).length >= 4), "least-coefficient-by-divisors"),
      test: (t, N) => big([1 + t * N], 400) && "수가 큼",
      same: (t, N) => [`lc:${t}|${N}`],
      // 공개한 판의 «두 수의 덧셈을 잘못했다» · «덧셈을 잘못했다» · «나눗셈을 잘못했다»는 그 값에 이르는 잘못이 아니다.
      // 실제로 그렇게 풀어 본 값으로 바꾼다.
      patch: (item: HighCase, t: number, N: number) => {
        const ms = divisors(N);
        const b = (s: number, sign: number) => ms.map((m) => sign * (N / m) + s * t * m);
        const all = b(1, 1);
        const r = Math.min(...all);
        const second = Math.min(...all.filter((v) => v > r));
        // 정답이 늘 가장 작은 값의 둘째 자리에 오지 않게, 조건마다 정한 자리에 가깝게 오답의 차례를 고른다.
        return aim(
          {
            ...item,
            wrong: distinct(String(r), [
              [String(N + t), "$k=-1$인 경우만 조사했다."],
              [String(1 + t * N), "$c=1$인 경우만 조사했다."],
              [String(Math.min(...b(-1, 1))), `$b+${t}k=c$에서 $b$를 구할 때 부호를 잘못 옮겨 $b=c+${t}k$로 놓았다.`],
              [String(Math.min(...b(-1, -1))), "$k$를 양의 정수로 보고 $m=k$로 놓았다."],
              ...(all.filter((v) => v === r).length === 1
                ? [[String(second), "$b$가 가장 작아지는 약수 $m$을 빠뜨리고 조사했다."] as Wrong]
                : []),
              [String(Math.min(...ms.map((m) => N / m + m))), `$b=c+${t}m$에서 $${t}$를 곱하지 않고 $b=c+m$으로 놓았다.`],
              [String(t + 1), "$b$ 대신 $a$의 최솟값을 구하였다."],
            ]),
          },
          // 정답보다 큰 실제 잘못은 둘 또는 셋이라 정답은 ③ ~ ⑤에 놓인다.
          2 + (seat([t, N]) % 3),
        );
      },
      count: 5,
    }),
    "rebuild-from-two-divisions": more<[number, number, number, number, string, number]>({
      domain: "x-k의 k, x-h의 h는 ±1~3(서로 다름), 나머지 r은 ±1~5, s는 ±1~4, 마지막 몫은 x±c 또는 2x±(홀수), 새로 나누는 x-w의 w는 ±1~4",
      when: "w가 k와 같으면 답이 발문의 나머지 그대로이고, h와 같아도 계산이 줄어든다.",
      branch: "마지막 몫의 일차항의 계수가 1 / 1이 아님",
      load: "f(x)의 계수의 절댓값 30 이하",
      each: () =>
        pick(
          grid(
            nonzero(3),
            nonzero(5),
            nonzero(3),
            nonzero(4),
            [...nonzero(5).map((c) => X.plus(c).tex), ...[1, 3, -1, -3].map((c) => X.times(2).plus(c).tex)],
            nonzero(4),
          ).filter(([k, , h, , , w]) => k !== h && w !== k && w !== h),
          "rebuild-from-two-divisions",
        ),
      test: (k, r, h, s, t) => {
        const f = X.minus(k).times(X.minus(h).times(p(t)).plus(s)).plus(r);
        return big([3, 2, 1, 0].map((e) => f.at("x", e).n), 30) && "수가 큼";
      },
      same: (k, r, h, s, t) => {
        const q = X.minus(h).times(p(t)).plus(s);
        return [division(X.minus(k), q, P.num(r))];
      },
      count: 5,
    }),
    "swap-the-two-divisors": more<[number, number, number, number, number, number]>({
      domain: "ax-b(a는 1~4, b는 ±1~4), cx-d(c는 1~3, d는 ±1~4), 나머지 r은 ±1~7, s는 ±1~3",
      when: "sa가 c의 배수여야 순서를 바꾼 몫의 나머지가 정수이다. 두 일차식이 서로 상수배가 아니다.",
      branch: "먼저 나누게 되는 식의 일차항의 계수가 1 / 1이 아님",
      load: "답의 절댓값 40 이하",
      each: () =>
        pick(
          grid([1, 2, 3, 4], nonzero(4), nonzero(7), [1, 2, 3], nonzero(4), nonzero(3)).filter(
            ([a, b, , c, d, s]) => (s * a) % c === 0 && a * d !== b * c,
          ),
          "swap-the-two-divisors",
        ),
      test: (a, b, r, c, d, s) => {
        const [A, B] = [X.times(a).minus(b), X.times(c).minus(d)];
        const m = (s * a) / c;
        const R = A.times(s).plus(r).minus(B.times(m)).at("x", 0).n;
        return (big([m + R], 40) && "수가 큼") || (A.tex.startsWith("x") === false && a === 1 && "꼴");
      },
      same: (a, b, r, c, d, s) => {
        const [A, B] = [X.times(a).minus(b), X.times(c).minus(d)];
        return [remainders(A.times(B), A.times(s).plus(r))];
      },
      count: 5,
    }),
    "quotient-divides-exactly": more<[number, number, number, number]>({
      domain: "k는 ±1~3, 몫 (x-h)(x-m)의 h는 ±1~3, m은 ±1~4, 나머지 ±1~10",
      when: "k와 h가 달라야 두 조건이 따로 식을 준다. a, b가 0이 아니어야 ab가 뜻이 있다.",
      branch: "왼쪽에 쓰는 수가 양수 / 음수",
      load: "a, b와 처음의 식의 상수항의 절댓값 30 이하",
      each: () => pick(grid(nonzero(3), nonzero(3), nonzero(4), nonzero(10)), "quotient-divides-exactly"),
      test: (k, h, m, r) => {
        const [u, w] = [-(h + m), h * m];
        const [a, b, c] = [u - k, w - k * u, r - k * w];
        return (k === h && "두 일차식이 같음") || (a * b === 0 && "ab가 0") || (c === 0 && "상수항이 0") || (big([a, b, c], 30) && "수가 큼");
      },
      // 검토(0b519847c): 세 일차식의 묶음이 같으면 나누는 차례와 나머지만 달라도 a, b와 답이 같다. 세 수의 간격(평행이동 ·
      // 부호를 바꾼 것)을 열쇠로 더한다.
      same: (k, h, m, r) => {
        const [x, y, z] = [k, h, m].sort((s, t) => s - t);
        const g = [y - x, z - y];
        return [byLinear(k, [1, -(h + m), h * m], r), `qd:${[g.join(","), [...g].reverse().join(",")].sort()[0]}`];
      },
      count: 5,
    }),
    "least-value-by-recentering": more<[number, number, number]>({
      domain: "k는 ±1~3, (x-k)²의 계수 m은 1~6, 상수 v는 ±1~9",
      when: "m이 양수여야 t=0에서 두 거듭제곱이 함께 가장 작다.",
      branch: "왼쪽에 쓰는 수가 양수 / 음수",
      load: "주어진 식의 계수의 절댓값 60 이하",
      each: () => pick(grid(nonzero(3), span(1, 6), nonzero(9)), "least-value-by-recentering"),
      test: (k, m, v) => {
        const T = X.minus(k);
        const f = T.pow(4).plus(T.pow(2).times(m)).plus(v);
        return big([4, 3, 2, 1, 0].map((e) => f.at("x", e).n), 60) && "수가 큼";
      },
      // 검토(0b519847c): 상수 v는 최솟값에만 더해지고, 평행이동(k)과 함께 바꾸어도 판단이 같다(공개한 t⁴+3t²+… ·
      // t⁴+t²+…와 늘린 판이 겹쳤다). t²의 계수 m만 열쇠로 쓴다. 공개한 판이 1 · 2 · 3 · 5를 써서 둘이 남는다.
      same: (_k, m) => [`lv:${m}`],
      // 첫 기준의 오류 «빠진 항이 있는지 살피지 않았다»는 빠진 항이 없는 식이라 일어나지 않는다. 넷째 기준의 오류
      // «함께 0이 되는지 확인하지 않았다»는 답이 맞을 수 있다. 답이 틀리는 잘못으로 바꾼다.
      // 검토(0b519847c): 발문이 «조립제법을 거듭 이용하여»라 (x-k)⁴의 전개식을 빼는 길 · x=t+k를 대입해 전개하는 길은
      // 만점 풀이가 아니다. 조립제법 안의 다른 길로 바꾼다.
      patch: (item: HighCase, k: number) =>
        remark(
          remark(
            remark(
              remark(item, 0, 3, "왼쪽에 쓰는 수의 부호를 반대로 하였다."),
              3,
              3,
              "$t=0$이 아니라 $x=0$일 때 식의 값이 가장 작다고 보았다.",
            ),
            0,
            2,
            "표를 이어 쓰지 않고 조립제법의 표를 네 번 따로 그려도 된다.",
          ),
          2,
          2,
          `$${X.minus(k).tex}$로 나눌 때마다 나누어지는 식을 몫과 나머지로 다시 쓰고, 그 몫에 다음 나눗셈의 식을 거듭 대입하여 정리해도 된다.`,
        ),
      // 남는 m은 4 · 6 둘인데, 공개한 판이 «양수» 갈래에 셋이라 갈래의 상한(절반)으로 «음수» 갈래의 하나만 고를 수 있다.
      count: 1,
    }),
    "tables-with-the-same-last-row": more<[number, number, number, number, number, number]>({
      domain: "f(x)를 나누는 x-a의 a는 ±1~3, g(x)의 x²의 계수 u는 ±1~5, f(x)의 계수는 최고차항 1 · 2, 나머지는 -5~5",
      when: "k=(아래 줄의 둘째 수-u)/(아래 줄의 첫 수)가 0이 아닌 정수이고 a와 달라야 한다.",
      branch: "왼쪽에 쓰는 수가 양수 / 음수",
      load: "p, q의 절댓값 30 이하",
      each: () =>
        pick(grid(nonzero(3), nonzero(5), [1, 2], span(-5, 5), span(-5, 5), nonzero(5)), "tables-with-the-same-last-row"),
      test: (a, u, ...cs) => {
        const l = low(cs, a);
        const k = (l[1] - u) / l[0];
        if (!Number.isInteger(k) || k === 0) return "k가 정수가 아님";
        if (k === a) return "왼쪽의 수가 같음";
        if (u === cs[1]) return "x²의 계수가 같음";
        return big([...top(l, k), ...l], 30) && "수가 큼";
      },
      same: (a, u, ...cs) => {
        const l = low(cs, a);
        const k = (l[1] - u) / l[0];
        return [byLinear(a, l.slice(0, -1), last(l)), byLinear(k, l.slice(0, -1), last(l))];
      },
      // 둘째 기준의 대안 «전개하여 x²의 계수를 견주어도 된다»는 항등식의 계수 비교(HC10107)이다. 빠진 항이 없는 f(x)
      // 에서 첫 기준의 오류 «빠진 항의 계수를 쓰지 않았다»는 일어나지 않는다.
      patch: (item: HighCase, _a: number, u: number, ...cs: number[]) => {
        const next = remark(
          item,
          2,
          2,
          `$g(x)$의 표에서 $x^2$의 열의 둘째 줄의 수가 아래 줄의 둘째 수에서 $${u}$를 뺀 것임을 먼저 구하고, 이를 아래 줄의 첫 수로 나누어 $k$를 구해도 된다.`,
        );
        return cs.includes(0) ? next : remark(next, 0, 3, "왼쪽에 쓰는 수의 부호를 반대로 하였다.");
      },
      count: 5,
    }),
    /* ── 심화상 ── */
    "exact-twice-by-the-same-divisor": more<[number]>({
      domain: "상수항 N은 8~600, 제곱인 약수(1 제외)가 하나 이상",
      when: "k²이 N의 약수인 정수 k마다 조건을 만족한다.",
      branch: "상수항이 제곱수 / 제곱수가 아님",
      load: "N 600 이하",
      each: () => pick(span(8, 600).filter((N) => sq(N).length >= 2).map((N) => [N] as [number]), "exact-twice-by-the-same-divisor"),
      // 검토(0b519847c): 352와 공개한 16은 제곱인 약수가 1, 4, 16으로 같아 k의 목록과 답이 같다. 제곱인 약수의 묶음을
      // 열쇠로 쓴다.
      same: (N) => [`et:${N}`, `es:${sq(N).join(",")}`],
      // 공개한 판의 «가능한 정수 하나를 빠뜨렸다» · «제곱인 약수를 거듭 세었다» · «약수의 제곱근을 잘못 구했다» ·
      // «제곱하여 약수가 되지 않는 수까지 세었다»는 그 값에 이르는 잘못이 아니다. 실제로 그렇게 센 값으로 바꾼다.
      patch: (item: HighCase, N: number) => {
        const r = 2 * sq(N).length;
        const d = divisors(N).length;
        // 검토(0b519847c): 공개한 해설은 (x-k)²(x+m)을 전개해 계수를 견준다(항등식, HC10107). 두 조립제법의 표로 쓴다.
        const steps = [...item.steps];
        steps[0] =
          `$x-k$로 나눈 몫을 $x^2+ux+t$, 그 몫을 다시 $x-k$로 나눈 몫을 $x+m$이라 할 때, 왼쪽에 $k$를, 첫 줄에 $1$, $a$, $b$, $${N}$을 쓴 조립제법의 아래 줄은 $1$, $a+k$, $b+k(a+k)$, $${N}+kt$이므로 $u=a+k$이고, 나누어떨어지므로 $${N}+kt=0$이다. ` +
          `몫의 계수 $1$, $u$, $t$로 다시 조립제법을 하면 아래 줄은 $1$, $u+k$, $t+k(u+k)$이므로 $m=u+k$이고, 나누어떨어지므로 $t+km=0$이다.`;
        steps[1] = String(steps[1]).replace(
          /^\$a=m-2k\$에서 \$m=a\+2k\$이므로 \$m\$도 정수이고, 상수항에서 /,
          `$m=u+k=a+2k$이므로 $m$도 정수이고, $t=-km$을 $${N}+kt=0$에 넣으면 `,
        );
        return {
          ...item,
          steps,
          wrong: distinct(item.answer.replace(/\$/g, ""), [
            [String(r / 2), "음의 정수를 빠뜨렸다."],
            [String(2 * d), "한 번만 나누어떨어지는 조건으로 보아 상수항의 약수인 정수를 모두 세었다."],
            [String(r - 2), "$k$가 $1$ 또는 $-1$인 경우를 빠뜨렸다."],
            [String(d), "한 번만 나누어떨어지는 조건으로 보고 양의 약수만 세었다."],
            [String(r + 1), "$k=0$인 경우까지 세었다."],
          ]),
        };
      },
      // 발문의 수가 상수항 하나라, 한 상수항이 다른 상수항의 배수이면 같은 발문으로 본다(배수 열쇠). 공개한 12 · 16 ·
      // 36 · 50 · 144의 배수와 약수를 피하려고 범위를 600까지 넓혔다. 제곱수인 상수항은 보기 다섯이 공개한 36(또는 16)과
      // 같아지거나(196 · 225 · 81 …) 답 4가 삼분의 일에 닿아 하나만 더한다. 갈래의 상한(절반)과 같은 답의 상한(삼분의
      // 일)이 모두 문항 수로 정해져, 둘 이상은 고를 수 없고 하나(«제곱수가 아님»)이다.
      count: 1,
    }),
    "integer-value-by-two-divisions": more<[number, number, number, number]>({
      domain: "A는 1~6, B는 2~48, k는 1~3, s는 1~3",
      when: "m=n-k는 자연수이고 Am+B가 m²의 배수일 때만 정수이다. 답은 A, B로만 정해진다.",
      branch: "버리는 후보가 있음 / 후보가 모두 맞음",
      load: "분자의 계수의 절댓값 40 이하",
      each: () => pick(grid(span(1, 6), span(2, 48), span(1, 3), span(1, 3)), "integer-value-by-two-divisions"),
      test: (A, B, k, s) => {
        const N = P.v("n");
        const D = N.minus(k);
        const f = D.pow(2).times(N.plus(s)).plus(D.times(A)).plus(B);
        const good = divisors(B).filter((m) => (A * m + B) % (m * m) === 0);
        return (good.length < 2 && "답이 작음") || (big([3, 2, 1, 0].map((e) => f.at("n", e).n), 40) && "수가 큼");
      },
      same: (A, B) => [`iv2:${A}|${B}`],
      // 공개한 판의 «후보 하나를 잘못 남겼다» 같은 설명은 그 값에 이르는 잘못이 아니다. 실제로 그렇게 센 값으로 바꾼다.
      patch: (item: HighCase, A: number, B: number) => {
        const all = divisors(B);
        const good = all.filter((m) => (A * m + B) % (m * m) === 0);
        const neg = all.filter((m) => (B - A * m) % (m * m) === 0);
        const r = good.length;
        return {
          ...item,
          wrong: distinct(item.answer.replace(/\$/g, ""), [
            [String(all.length), `후보를 거꾸로 확인하지 않고 $${B}$의 약수를 모두 세었다.`],
            [String(r - 1), "$m=1$인 경우를 빠뜨렸다."],
            [String(sq(B).length), `$${A === 1 ? "" : A}m$을 빠뜨리고 $${B}$가 $m^2$의 배수인지만 보았다.`],
            [String(r + neg.length), "$m$이 자연수라는 조건을 보지 않고 음의 약수까지 확인하여 세었다."],
          ]),
        };
      },
      // 공개한 다섯 가운데 넷이 «버리는 후보가 있음»이라 갈래의 상한(절반)으로 그 갈래는 더할 수 없다. «후보가 모두
      // 맞음»은 «거꾸로 확인하지 않은» 잘못이 정답과 같아 실제 잘못의 보기 넷을 짓지 못한다. 늘리지 않는다(보고에 적는다).
      // 위의 오답 고침은 공개한 판의 «후보 하나를 잘못 남겼다» 같은 설명의 흠을 적어 둔 것이다.
      count: 0,
    }),
    "sum-of-recentered-coefficients": more<[number, number, number, number, number, number]>({
      domain: "처음 나누는 x-k의 k는 ±1~3, 나머지 d · c · b는 ±1~5, 마지막 몫 a는 1 · 2, 새로 나누는 x-h의 h는 ±1~3",
      when: "h는 k와 다르다. 대입하는 x=h+1에서 x-k가 0 · 1이면 계산이 없다.",
      branch: "대입한 일차식의 값이 양수 / 음수",
      load: "답의 절댓값 200 이하",
      each: () =>
        pick(
          grid(nonzero(3), nonzero(5), nonzero(5), nonzero(5), [1, 2], nonzero(3)).filter(([k, , , , , h]) => k !== h),
          "sum-of-recentered-coefficients",
        ),
      test: (k, d, c, b, a, h) => {
        const t = h + 1 - k;
        return ((t === 0 || t === 1) && "계산이 없음") || (big([a * t ** 3 + b * t * t + c * t + d], 200) && "수가 큼");
      },
      same: (k, d, c, b, a, h) => [recentered([a, b, c, d]), `sr:${a},${b},${c},${d}|${h + 1 - k}`],
      // 검토(0b519847c): 공개한 해설은 등식에 x=h+1을 넣어 계수의 합을 얻는다 — 수치대입(HC10107)이다. f(x)를 전개하고
      // x-h로 조립제법을 세 번 하여 네 수를 실제로 구해 더한다. 검산도 그 네 수를 해설에서 찾는다(`recheck`).
      patch: (item: HighCase, k: number, d: number, c: number, b: number, a: number, h: number) => {
        const { cs, rows, parts, sum } = resum(k, d, c, b, a, h);
        const bottom = (l: readonly number[]) => l.map((v) => `$${v}$`).join(", ");
        const plus = parts.map((v, i) => (i && v < 0 ? `(${v})` : String(v))).join("+");
        const steps = [...item.steps];
        steps[0] = String(steps[0]).replace(/\$이다\.$/, `$이고, 전개하면 $f(x)=${C(cs).tex}$이다.`);
        steps[1] =
          `왼쪽에 $${h}$를, 첫 줄에 ${bottom(cs)}를 쓰고 조립제법을 하면 아래 줄은 ${bottom(rows[0])}이므로 첫째 나머지는 $${parts[0]}$이다. ` +
          `몫의 계수로 되풀이하면 아래 줄은 ${bottom(rows[1])}이므로 둘째 나머지는 $${parts[1]}$이고, 다시 되풀이하면 아래 줄은 ${bottom(rows[2])}이므로 셋째 나머지는 $${parts[2]}$, 마지막 몫은 $${parts[3]}$이다.`;
        steps[2] = `따라서 구하는 합은 $${plus}=${sum}$이다.`;
        return { ...item, steps };
      },
      recheck: (slots) => {
        const k = -p(String(slots[0])).at("x", 0).n;
        const h = -p(String(slots[5])).at("x", 0).n;
        const [d, c, b, a] = slots.slice(1, 5).map(Number);
        const { parts, sum } = resum(k, d, c, b, a, h);
        return { answer: sum, facts: [[...parts, sum]] };
      },
      count: 5,
    }),
    "sum-of-quotient-coefficients": more<[number, number, number, number]>({
      domain: "차수 m은 8~20, 가운데 항 ax^k의 a는 ±2~5, k는 2~m-2, 상수항 ±1~9",
      when: "답은 m, a, k로만 정해진다(상수항은 나머지에만 쓰인다).",
      branch: "뒤쪽의 계수가 음수 / 양수",
      load: "차수 20 이하",
      each: () =>
        pick(
          grid(span(8, 20), [2, 3, 4, 5, -2, -3, -4, -5], span(2, 18), nonzero(9)).filter(([m, , k]) => k <= m - 2),
          "sum-of-quotient-coefficients",
        ),
      test: (m, a, k) => (m + a * k === 0 && "답이 0") || false,
      same: (m, a, k) => [`sq:${m},${a},${k}`],
      count: 5,
    }),
    "same-remainder-for-three-divisors": more<[number, number, number, number]>({
      domain: "세 일차식 x-u, x-v, x-w(u, v, w는 -3~3에서 서로 다름, 0 제외), 나머지 ±1~9",
      when: "세 수가 서로 달라야 a, b, c가 하나로 정해진다.",
      branch: "이차항이 없어짐 / 이차항의 계수가 양수 / 음수",
      load: "a, b, c의 절댓값 40 이하",
      each: () =>
        pick(
          grid(nonzero(3), nonzero(3), nonzero(3), nonzero(9)).filter(([u, v, w]) => u < v && v !== w && u !== w),
          "same-remainder-for-three-divisors",
        ),
      test: (u, v, w, r) => big([u + v + w, u * v + v * w + w * u, r - u * v * w], 40) && "수가 큼",
      // 검토(0b519847c): 나누는 식 셋이 같고(평행이동 · 부호를 모두 바꾼 것 포함) 나머지만 다르면 a, b가 같고 c만
      // 나머지만큼 옮겨진다. 나머지를 열쇠에서 뺀다.
      same: (u, v, w) => {
        const [x, y, z] = [u, v, w].sort((s, t) => s - t);
        const g = [y - x, z - y];
        return [`s3:${[g.join(","), [...g].reverse().join(",")].sort()[0]}`];
      },
      // 둘째 기준의 대안 «나머지를 뺀 식이 세 일차식의 곱»은 인수정리(HC10107)이다. 셋째 기준의 오류 «조건을 확인하지
      // 않았다»는 답이 맞을 수 있다.
      // 검토(0b519847c): 첫째 식과 셋째 식의 차는 다른 식을 준다 — 같은 것은 a, b의 값이다. 셋째 기준의 만점은 c를
      // 구한 것까지로 하고(발문은 검산을 묻지 않는다), 세 나머지의 확인은 채점하지 않는 해설 줄로 옮긴다.
      patch: (item: HighCase) => {
        const line = item.steps[3];
        if (typeof line === "string") throw Error("same-remainder-for-three-divisors~2: 셋째 기준이 없습니다.");
        const [full, check] = String(line[0]).split(" 이때 ");
        const next = remark(
          remark(
            remark(
              remark(item, 2, 2, "$c$를 없앨 때 첫째 식과 셋째 식의 차를 써도 같은 $a$, $b$의 값을 얻는다."),
              3,
              2,
              "구한 두 값을 둘째나 셋째 나머지의 식에 대입하여 $c$를 구해도 된다.",
            ),
            3,
            3,
            "$c$에 대한 식에서 이항할 때 부호를 바꾸지 않았다.",
          ),
          3,
          0,
          full,
        );
        const steps = [...next.steps];
        if (check) steps.splice(4, 0, `확인하면 ${check}`);
        return { ...next, steps };
      },
      // 공개한 판의 검산은 셋째 채점 줄에서 세 일차식의 곱(확인)까지 찾는다. 확인을 채점하지 않는 줄로 옮겼으므로 셋째
      // 줄에서는 c의 값만 찾는다.
      recheck: ([A, B, D, r]) => {
        const f = E("x^3+ax^2+bx+c");
        const ks = [A, B, D].map((g) => -p(String(g)).at("x", 0).n);
        const [u, v, w] = ks;
        const R = Number(r);
        const [a, b, c] = [-(u + v + w), u * v + v * w + w * u, R - u * v * w];
        return res(
          `$a=${a}$, $b=${b}$, $c=${c}$`,
          ks.map((k) => put(f, "x", k)),
          [eq("a", a), eq("b", b)],
          [eq("c", c)],
        );
      },
      // 나머지를 열쇠에서 빼니 나누는 세 식의 간격이 서로 다른 조건이 넷뿐이다 — 판단이 같은 것으로 채우지 않는다.
      count: 4,
    }),
    "only-one-recentered-form": more<[number, number, number, number, number]>({
      domain: "k는 ±1~3, 삼차식의 계수는 최고차항 1~3, 나머지는 ±1~6",
      when: "d가 처음의 식의 상수항과, c가 첫째 몫의 상수항과 달라야 두 오류가 답을 틀리게 한다.",
      branch: "왼쪽에 쓰는 수가 양수 / 음수",
      load: "a, b, c, d의 절댓값 40 이하",
      each: () => pick(grid(nonzero(3), LEAD, nonzero(6), nonzero(6), nonzero(6)), "only-one-recentered-form"),
      test: (k, ...cs) => {
        const [a, b, c, d] = recenter(cs, k);
        const one = low(cs, k);
        return (
          (d === cs[3] && "d가 상수항과 같음") ||
          (c === one[2] && "c가 몫의 상수항과 같음") ||
          (big([a, b, c, d], 40) && "수가 큼")
        );
      },
      same: (k, ...cs) => [recentered(recenter(cs, k))],
      // 셋째 기준의 대안 «x=k를 대입하여 d를 구한다»는 나머지정리(HC10107), 넷째 기준의 대안 «전개하여 계수를
      // 견준다»는 항등식(HC10107)이다. 첫째 · 둘째 기준의 오류는 답이 맞을 수 있는 «쓰지 않았다»이다.
      // 검토(0b519847c): 첫째 기준의 대안 «두 식의 차의 최고차항을 살펴도 된다»는 발문의 «나눗셈의 몫과 나머지를
      // 이용하여»를 지키지 않고 계수를 견주는 길(HC10107)에 가깝다. 나눗셈의 하나뿐임을 쓰는 다른 말로 바꾼다.
      patch: (item: HighCase, k: number) =>
        remark(
          remark(
            remark(
              remark(
                remark(item, 0, 3, "$d$를 처음의 식의 상수항으로 보았다."),
                0,
                2,
                `앞의 세 항이 $${X.minus(k).tex}$로 나누어떨어지는 식임을 먼저 밝히고, 나눗셈의 나머지가 하나뿐이므로 $d$가 정해진다고 써도 된다.`,
              ),
              1,
              3,
              "$c$를 첫째 몫의 상수항으로 보았다.",
            ),
            2,
            2,
            `처음의 식을 $${X.minus(k).tex}$로 직접 나누어 나머지를 구해도 된다.`,
          ),
          3,
          2,
          `처음의 식에 $x=t${sgn(k)}$를 대입하여 $t$에 대한 식으로 정리해도 된다.`,
        ),
      count: 5,
    }),
  },
  /** 늘리지 않는 공개한 유형의 «같은 수» 열쇠 */
  same: {
    "why-the-table-works": (k: number, ...cs: number[]) => {
      const l = low(cs, k);
      return [byLinear(k, l.slice(0, -1), last(l))];
    },
  },
  extra: [],
};
