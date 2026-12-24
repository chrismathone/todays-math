/**
 * 방정식 차시(HC10201~) 확장 판이 함께 쓰는 도구. 검산 쪽 도구(`check.ts`)와 저작 쪽 표기 도구를 섞지 않는다:
 * `audit`은 인쇄된 글(발문의 칸)이나 조건값에서 다시 계산하고, 오답 설명의 글을 열쇠로 견준다.
 */
import { aim, seat } from "../../more";
import type { HighCase, HighSpec, Wrong } from "../../spec";

/**
 * 서술형 채점 줄의 부분 점수를 바꾼다(검토 공통 결정: 부분 점수는 덜 한 상태로 적어 만점과 갈리게 한다). 앞의 글과
 * 글자까지 같은 부분 점수만 바꾸고, 없으면 그대로 둔다.
 */
export function lessDone(
  item: HighCase,
  pairs: readonly (readonly [from: string, to: string])[],
): HighCase {
  const to = new Map(pairs);
  return {
    ...item,
    steps: item.steps.map((l) => {
      if (typeof l === "string" || !to.has(l[1])) return l;
      const next = [...l] as [string, string, string, string];
      next[1] = to.get(l[1])!;
      return next as unknown as typeof l;
    }),
  };
}

/** 오답의 값을 수로 읽는다. 수가 아니면 글 그대로. */
const valueOf = (v: Wrong[0]) => String(v).replace(/\$/g, "").trim();

/** 오답 목록에서 앞의 서로 다른 넷 */
export function firstFour(item: HighCase): Wrong[] {
  const seen = new Set([valueOf(item.answer)]);
  const out: Wrong[] = [];
  for (const w of item.wrong ?? []) {
    const k = valueOf(w[0]);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(w);
    if (out.length === 4) break;
  }
  return out;
}
/**
 * 오답의 값이 설명대로 계산한 값과 같은지. 다르면 그 까닭. 보기로 쓰일 수 있는 모든 오답을 본다(정답 자리를 돌리면
 * 뒤의 오답도 보기가 된다).
 */
export function mismatch(
  item: HighCase,
  expect: Readonly<Record<string, number | string>>,
): string | false {
  if (firstFour(item).length < 4) return "서로 다른 오답이 넷이 아님";
  for (const [v, why] of item.wrong ?? []) {
    if (!(why in expect)) return `설명을 계산으로 확인하지 못한 오답: ${why}`;
    const want = expect[why];
    const same =
      typeof want === "number"
        ? Number(valueOf(v)) === want
        : valueOf(v) === want;
    if (!same) return `«${why}»대로 하면 ${want}인데 보기는 ${v}`;
  }
  return false;
}
/** 공개한 유형의 풀이 함수로 문항을 만든다(늘린 판의 글과 같은 함수). */
export function baseOf(specs: readonly HighSpec[]) {
  return (key: string, ...args: unknown[]): HighCase => {
    const s = specs.find((v) => v.key === key);
    if (!s) throw Error(key);
    return (s.make as (...a: unknown[]) => HighCase)(...args);
  };
}
/** 저작한 오답 앞의 n개만 남기고(이웃한 수로 채운 오답을 걷는다) 정답 자리를 조건마다 돌린다. */
export const keep =
  (n: number) =>
  (item: HighCase, ...args: unknown[]) =>
    aim({ ...item, wrong: (item.wrong ?? []).slice(0, n) }, seat(args));
/** 오답을 통째로 바꾸고 정답 자리를 조건마다 돌린다. */
export const rewrite = (
  item: HighCase,
  wrong: readonly Wrong[],
  args: readonly unknown[],
) => aim({ ...item, wrong: [...wrong] }, seat(args));
/**
 * 조건의 해시가 정한 정답 자리(`seat`)에 정답을 놓을 수 있는지. `aim`은 그 자리에 놓을 수 없으면 가장 가까운 끝으로
 * 붙어, 오답이 정답의 한쪽에 몰린 유형은 정답 번호도 한곳에 몰린다(HC10201 grid ②③ 다섯씩, count-neither ④ 여섯).
 * 놓을 수 있는 조건만 남기면 정답 자리는 해시를 따라 고르게 퍼진다. `test`에서 쓴다.
 */
export function fits(
  answer: number,
  wrong: readonly Wrong[],
  args: readonly unknown[],
): boolean {
  const seen = new Set<number>([answer]);
  let [lo, hi] = [0, 0];
  for (const [v] of wrong) {
    const x = Number(valueOf(v));
    if (!Number.isFinite(x) || seen.has(x)) continue;
    seen.add(x);
    if (x < answer) lo++;
    else hi++;
  }
  const at = seat(args);
  return at >= Math.max(0, 4 - hi) && at <= Math.min(4, lo);
}
/** `fits`를 지난 조건의 정답을 해시가 정한 자리에 놓는다. */
export const evenly = (item: HighCase, args: readonly unknown[]): HighCase =>
  aim(item, seat(args));
/**
 * 조건을 해시가 정한 정답 자리(`seat`)마다 돌아가며 늘어놓는다. `pickMore`는 갈래마다 앞에서부터 여섯 후보만 보고 덜 쓰인
 * 정답 번호를 고르므로, 앞쪽 후보가 한 자리에 몰리면 그 자리가 삼분의 일을 넘는다(HC10201 grid-neither-count).
 */
export function bySeat<T extends readonly unknown[]>(list: readonly T[]): T[] {
  const groups = new Map<number, T[]>();
  for (const a of list) {
    const k = seat(a);
    const g = groups.get(k);
    if (g) g.push(a);
    else groups.set(k, [a]);
  }
  const lanes = [...groups.entries()]
    .sort(([a], [b]) => a - b)
    .map(([, g]) => g);
  const out: T[] = [];
  for (let i = 0; out.length < list.length; i++)
    for (const g of lanes) if (i < g.length) out.push(g[i]);
  return out;
}
/**
 * 정답을 놓을 수 있는 자리(0~4)의 목록. 정답과 다른 오답 가운데 정답보다 작은 것이 정답 앞에, 큰 것이 뒤에 선다.
 * 오답이 정답의 한쪽에 몰린 유형(개수를 세는 문항 따위)은 `fits`를 지나는 조건이 드물어, 놓을 수 있는 자리 가운데서
 * 해시로 고른다(HC10202).
 */
export function seatsFor(answer: number, wrong: readonly Wrong[]): number[] {
  const seen = new Set<number>([answer]);
  let [lo, hi] = [0, 0];
  for (const [v] of wrong) {
    const x = Number(valueOf(v));
    if (!Number.isFinite(x) || seen.has(x)) continue;
    seen.add(x);
    if (x < answer) lo++;
    else hi++;
  }
  const out: number[] = [];
  for (let at = Math.max(0, 4 - hi); at <= Math.min(4, lo); at++) out.push(at);
  return out;
}
/** 놓을 수 있는 자리 가운데 조건의 해시로 하나를 골라 정답을 놓는다. 놓을 자리가 없으면 그대로. */
export function aimAmong(
  item: HighCase,
  answer: number,
  args: readonly unknown[],
): HighCase {
  const at = seatsFor(answer, item.wrong ?? []);
  return at.length ? aim(item, at[seat(args) % at.length]) : item;
}
/**
 * ㄱㄴㄷ 문항의 오답을 참인 묶음이 아닌 여섯 묶음으로 다시 짓되, 거꾸로 읽은 진술마다 «왜 그렇게 보았는가»를 적는다
 * (`rebox`는 «옳지 않은데 옳다고 보았다»만 적는다 — HC10201 고침 요청 86~94). `why(i, saidTrue)`는 진술 i를
 * 옳다고(saidTrue) 또는 옳지 않다고 잘못 본 까닭이다. 처음 자리는 조건의 해시로 돌린다.
 */
export function reboxWhy(
  item: HighCase,
  ok: readonly boolean[],
  why: (i: number, saidTrue: boolean) => string,
  args: readonly unknown[],
): HighCase {
  const names = ["ㄱ", "ㄴ", "ㄷ"];
  const sets = [[0], [1], [2], [0, 1], [0, 2], [1, 2], [0, 1, 2]];
  const say = (s: number[]) => s.map((i) => names[i]).join(", ");
  const truth = say([0, 1, 2].filter((i) => ok[i]));
  const others = sets.filter((s) => say(s) !== truth);
  const reason = (s: number[]) =>
    [0, 1, 2]
      .filter((i) => s.includes(i) !== ok[i])
      .map((i) => `${names[i]}: ${why(i, s.includes(i))}`)
      .join(" ");
  const start = seat(args) % others.length;
  const order = others.map((_, i) => others[(start + i) % others.length]);
  return { ...item, wrong: order.map((s) => [say(s), reason(s)] as Wrong) };
}
/** `evenly`처럼 쓰되, 정답이 수이면 놓을 수 있는 자리 가운데서 고른다(`aimAmong`). */
export function spreadOut(item: HighCase, args: readonly unknown[]): HighCase {
  const a = Number(valueOf(item.answer));
  return Number.isFinite(a) ? aimAmong(item, a, args) : aim(item, seat(args));
}
/** `keep`처럼 오답 앞의 n개만 남기고, 정답 자리는 `spreadOut`으로 돌린다. */
export const keepAmong =
  (n: number) =>
  (item: HighCase, ...args: unknown[]) =>
    spreadOut({ ...item, wrong: (item.wrong ?? []).slice(0, n) }, args);
/**
 * 두 후보 목록을 정해진 차례로 짝짓는다(모든 짝을 만들면 너무 많을 때). 두 목록을 각각 섞은 차례에서 i번째끼리,
 * 짧은 쪽은 걸음을 달리하여 되풀이한다. 난수를 쓰지 않으므로 언제나 같은 짝이 나온다.
 */
export function pairUp<A, B>(a: readonly A[], b: readonly B[]): [A, B][] {
  const n = Math.max(a.length, b.length);
  let step = 7;
  while (gcd(step, b.length) !== 1) step++;
  return Array.from(
    { length: n },
    (_, i) => [a[i % a.length], b[(i * step + 3) % b.length]] as [A, B],
  );
}
/** 정수의 최대공약수 */
export const gcd = (a: number, b: number): number =>
  b ? gcd(b, a % b) : Math.abs(a);
/** 여러 꼴 가운데 사전순으로 가장 앞의 것 */
export const least = (...keys: string[]) => [...keys].sort()[0];
/**
 * 복소수 a+bi를 «실수배 · 부호 · i배(실수부분과 허수부분의 맞바꿈)»를 잊은 꼴로: 두 부분을 최대공약수로 나누고
 * ±1, ±i를 곱해 실수부분이 양수, 허수부분이 0 이상이 되게 돌린다.
 */
function turned([a, b]: readonly [number, number]): [number, number] {
  if (!a && !b) return [0, 0];
  const g = gcd(Math.abs(a), Math.abs(b));
  let [p, q] = [a / g, b / g];
  while (!(p > 0 && q >= 0)) [p, q] = [-q, p];
  return [p, q];
}
/**
 * 여러 수가 함께 나오는 문항의 열쇠(검토 공통 결정): 모든 수에 함께 실수배 · 부호 · i배(맞바꿈) · 켤레를 건 것은 같은
 * 문항이다. `same`과 달리 수끼리의 관계(같은 방향인지 등)는 지킨다.
 */
export function together(
  zs: readonly (readonly [number, number])[],
  ...rest: readonly unknown[]
): string {
  // 모든 수에 함께 같은 변환(z, -z, iz, -iz와 그 켤레)을 걸고, 모든 부분의 최대공약수로 나눈다.
  const g = zs.flat().reduce((t, v) => gcd(t, Math.abs(v)), 0) || 1;
  const keys: string[] = [];
  for (const bar of [false, true])
    for (let r = 0; r < 4; r++)
      keys.push(
        JSON.stringify([
          zs.map(([a, b]) => {
            let [p, q] = [a / g, (bar ? -b : b) / g];
            for (let k = 0; k < r; k++) [p, q] = [-q, p];
            return [p, q];
          }),
          rest,
        ]),
      );
  return least(...keys);
}
/**
 * 같은 문항의 열쇠(검토 공통 결정): 수마다 실수배 · 부호 · i배를 잊고, 켤레는 모든 수에 함께 걸어 둘 가운데 앞의 것을
 * 고른다. 실수인 매개변수는 `rest`에 그대로 넣는다(부호를 잊어도 되면 부르는 쪽이 절댓값을 넣는다). 수마다 따로 바꾸어도
 * 계산이 같은 문항(분수의 분자와 분모, 일차방정식의 계수처럼 따로 주어진 수)에만 쓴다.
 */
export function same(
  zs: readonly (readonly [number, number])[],
  ...rest: readonly unknown[]
): string {
  const one = zs.map(turned);
  const bar = one.map(([p, q]) => (q ? [q, p] : [p, q]));
  return least(JSON.stringify([one, rest]), JSON.stringify([bar, rest]));
}
/** 수 뒤의 목적격 조사 */
export const eul = (k: number) =>
  [0, 1, 3, 6, 7, 8].includes(Math.abs(k) % 10) ? "을" : "를";
/** 수 뒤의 주격 조사 */
export const iga = (k: number) =>
  [0, 1, 3, 6, 7, 8].includes(Math.abs(k) % 10) ? "이" : "가";
/** 일차식 px+qy+c의 글. 계수 1은 쓰지 않는다. */
export function lin2(p: number, q: number, c = 0, u = "x", v = "y"): string {
  const term = (k: number, l: string, first: boolean) => {
    if (!k) return "";
    const size = Math.abs(k) === 1 ? "" : `${Math.abs(k)}`;
    return `${k < 0 ? "-" : first ? "" : "+"}${size}${l}`;
  };
  const head = term(p, u, true);
  const mid = term(q, v, !head);
  const tail = c ? `${c < 0 ? "-" : head || mid ? "+" : ""}${Math.abs(c)}` : "";
  return `${head}${mid}${tail}` || "0";
}
