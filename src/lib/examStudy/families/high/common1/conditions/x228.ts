/**
 * HC10228 이차부등식의 해의 조건 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 서른 유형을 늘린다(`more`, 유형마다 다섯까지). 조건은 공개한 다섯 조건의 수를 하나씩 조금 옮겨 만든다
 * (`nudged`). 옮긴 조건이 그 유형의 `make` · `check`를 지나고(판별식 · 근이 정수인지 · 보기가 서로 다른지는
 * 유형이 스스로 막는다), 변조 시험을 미리 지나야(`sturdy`) 고른다.
 *
 * 겹침 열쇠(`twin`)는 답의 절댓값과 갈래이다. 이차부등식의 해의 조건은 x를 옮기거나(x→x+t, x→a-x) 양변에 같은
 * 수를 곱해도 k의 범위 · 계수가 그대로이므로 답이 같다. 답의 크기가 같은 조건을 한 유형에서 한 번만 쓰면 옮긴 것 ·
 * 뒤집은 것 · 배수가 함께 지워진다(답의 부호만 다른 것도 지운다).
 *
 * 다음 차시의 도구(HC10229 제한된 범위, HC10230 연립이차부등식, HC10231 · HC10232 근의 위치)는 공개한 유형이
 * 쓰지 않으므로 늘린 판에도 들지 않는다.
 */
import { E, put, q, type Sum } from "../../check";
import { lookAt, remark, retext } from "../../more";
import {
  more,
  type HighCase,
  type HighExpansion,
  type HighSpec,
  type More,
  type Wrong,
} from "../../spec";
import { sturdy } from "../inequalities/xkit";
import { conditionLessons } from ".";
import { X228_EXTRA } from "./x228extra";
import { setKeys, stemKeys } from "./x228keys";

const LESSON = conditionLessons.find((l) => l.lesson === "HC10228")!;

/** 정해진 차례의 난수(0 이상 1 미만) */
function stream(salt: number) {
  let h = (salt * 2654435761) >>> 0;
  return () => {
    h = (Math.imul(h ^ (h >>> 15), 2246822519) + 3266489917) >>> 0;
    return h / 4294967296;
  };
}
/**
 * 공개한 조건의 수를 하나씩 옮긴 후보. 절댓값이 2 이상인 수마다 반쯤의 확률로 ±1~5를 더한다. 참 · 거짓과 글은 그대로 둔다.
 * 정답 자리(마지막 칸의 0~4)는 0~4에서 고른다.
 */
function nudged(
  args: readonly (readonly unknown[])[],
  count: number,
  salt: number,
  seat: boolean,
  reach = 5,
): unknown[][] {
  const r = stream(salt);
  const step = Array.from({ length: 2 * reach }, (_, i) =>
    i < reach ? i - reach : i - reach + 1,
  );
  // 0 · ±1은 옮기지 않는다(이차항 계수의 부호 · 문자의 유무 · 고르는 표지로 쓰이는 수다). 옮긴 수도 부호를
  // 지키고 절댓값이 2 이상이다(계수 −1을 적은 오답 설명 · «이차»가 그대로 맞는다).
  const move = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(move);
    if (
      typeof v !== "number" ||
      !Number.isInteger(v) ||
      Math.abs(v) < 2 ||
      r() >= 0.5
    )
      return v;
    const w = v + step[Math.floor(r() * step.length)];
    return Math.sign(w) === Math.sign(v) && Math.abs(w) >= 2 ? w : v;
  };
  const out: unknown[][] = [];
  const seen = new Set<string>();
  for (let i = 0; out.length < count && i < count * 4; i++) {
    const base = args[i % args.length];
    const next = base.map(move);
    if (seat) next[next.length - 1] = Math.floor(r() * 5);
    const k = JSON.stringify(next);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(next);
  }
  return out;
}
/** 답의 크기와 갈래(부호 · 옮김 · 배수를 지운다) */
function sizeKey(s: HighSpec, args: readonly unknown[]): string {
  const c = s.make(...(args as never[]));
  return `${c.branch}|${c.answer.replaceAll("-", "")}`;
}
const signed = (v: number) => (v < 0 ? `-${-v}` : `+${v}`);
/** 식의 열쇠: 항을 차례로 적고 첫 계수로 나눈다(전체의 상수배 · 부호를 지운다). */
function canon(s: Sum): string {
  const list = [...s]
    .filter(([, c]) => !c.eq(q(0)))
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  if (!list.length) return "0";
  const lead = list[0][1];
  return list.map(([k, c]) => `${k}:${c.div(lead).toString()}`).join(",");
}
/**
 * k를 옮기거나(k→k+t, |t|≤15) x를 옮기고 뒤집은(x→±x+u, |u|≤4) 같은 문항의 열쇠. 발문의 k가 든 식마다 옮긴 것 가운데 가장 작은 글을 쓴다.
 * k의 범위나 값을 묻는 유형은 k를 옮기면 답도 함께 옮겨질 뿐이어서 답의 크기 열쇠(`sizeKey`)로는 걸리지 않는다
 * (letter-leading-all-real-range-written 의 공개 주석: «k 를 평행이동해도 남는 것은 …»).
 */
function shiftKey(s: HighSpec, args: readonly unknown[]): string {
  const c = s.make(...(args as never[]));
  const parts = c.slots.map((slot) => {
    const text = String(slot);
    if (!/k/.test(text)) return text;
    try {
      const f = E(text);
      let best: string | undefined;
      for (let t = -15; t <= 15; t++) {
        const g = put(f, "k", E(`k${signed(t)}`));
        for (let u = -4; u <= 4; u++)
          for (const sx of ["", "-"]) {
            const key = canon(put(g, "x", E(`${sx}x${signed(u)}`)));
            if (best === undefined || key < best) best = key;
          }
      }
      return best!;
    } catch {
      return text;
    }
  });
  return `옮김|${c.form ?? 0}|${parts.join("|")}`;
}
/**
 * 옮긴 조건에서 글이 깨지는가(`NaN` · `undefined` · `Infinity`). 공개한 유형의 글 도구는 공개한 수에 맞춰져 있어,
 * 옮긴 수에서 분모를 못 찾으면 «\dfrac{NaN}{undefined}»를 쓴다(single-solution-then-function-value 의 비 49/25).
 */
function broken(s: HighSpec, args: readonly unknown[]): string | false {
  try {
    return brokenItem(s, s.make(...(args as never[])));
  } catch {
    return false;
  }
}
function brokenItem(s: HighSpec, c: HighCase): string | false {
  try {
    const text = JSON.stringify([c.slots, c.answer, c.steps, c.wrong ?? []]);
    if (/NaN|undefined|Infinity/.test(text)) return "글이 깨짐";
    // 객관식에서 부호만 다른 보기의 짝이 «정답과 그 부호를 바꾼 값» 하나뿐이면 정답이 드러난다(공용 시험의 HC10104 재검토 5).
    // 공용 시험은 정수 보기만 보지만, 분수 보기가 섞여도 같은 흠이므로 분수까지 읽는다.
    const num = (v: unknown) => {
      const t = String(v).replaceAll("$", "").trim();
      if (/^-?\d+$/.test(t)) return Number(t);
      const f = /^(-?)\\dfrac\{(\d+)\}\{(\d+)\}$/.exec(t);
      return f ? (f[1] ? -1 : 1) * (Number(f[2]) / Number(f[3])) : NaN;
    };
    const wrongs = (c.wrong ?? [])
      .map((w) => num(w[0]))
      .filter((v) => !Number.isNaN(v));
    const a = num(c.answer);
    if (s.format === "객관식" && !Number.isNaN(a) && a !== 0) {
      const vals = [a, ...wrongs];
      const pairs = vals.filter((v) => v > 0 && vals.includes(-v)).length;
      if (vals.includes(-a) && pairs < 2)
        return "정답과 그 부호를 바꾼 값만 짝";
    }
    return false;
  } catch {
    return false;
  }
}
/** 마지막 칸이 정답 자리(0~4)인 객관식인가 */
const seated = (s: HighSpec) =>
  s.format === "객관식" &&
  s.args.every((a) => {
    const v = a[a.length - 1];
    return typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 4;
  });

/**
 * 다섯을 다 고를 수 없는 유형의 수(덤프 `--probe`로 찾은 것). 0이면 늘리지 않는다. 까닭은 옮긴 조건 대부분이 유형의
 * 조건(판별식 · 정수 근 · 보기)에서 걸리거나, 남은 것의 답의 크기가 공개한 문항과 같아서(겹침 열쇠) 고를 것이 없다.
 */
const COUNT: Record<string, number> = {
  // 2026-12-24 검토 뒤 «같은 문항» 열쇠(문자의 일차 치환 · 옮김 · 배수 · 묻는 값)를 지나는 조건의 수.
  // all-real-strict · letter-leading-all-real 은 k→αk+β 와 x를 옮긴 것을 지우면 남는 구조가 공개한 문항의 것뿐이다
  // (letter-leading-all-real 은 (k-p)(x+1)^2+c 꼴로 c의 부호만 남는다).
  "all-real-strict-range-written": 0,
  "letter-leading-all-real-range-written": 0,
  // all-real-range-end-sum: 남는 조건은 셋이지만, 바꾼 오답(판별식의 ac 부호 · 근의 부호)이 정답보다 큰 값 둘 · 작은 값 둘로
  // 정해져 정답이 늘 ③이다. 공개한 판과 합쳐 ③이 삼분의 일을 넘지 않게 하나만 둔다(둘이면 갈래마다 하나씩이어야 하는데 한 갈래에 남는 조건이 없다).
  "all-real-range-end-sum": 1,
  "minimum-of-linear-expression-under-all-real": 3,
  "letter-leading-single-solution-value": 3,
  "single-solution-three-cases-written": 3,
  "single-solution-with-sign-of-k": 0,
  // «일차항의 계수의 부호를 바꾸었다» 오답이 늘 정답의 부호를 바꾼 값이라, 부호 짝 거름을 지나는 조건이 한 갈래에 둘뿐이다.
  "above-line-slope-sum-from-solution-set": 0,
  "graph-above-another-parabola-count": 0,
  "judge-discriminant-range-statements": 0,
  "judge-reflected-and-shifted-solution-sets": 0,
  "double-root-solution-then-new-integer-count": 0,
  "product-of-coefficients-maximum-written": 0,
  // 2026-12-24 검토: 42~46과 52~56은 판단이 같다(계수가 0인 경우를 빼고 부호를 정해 D≤0을 푼다). 합해 다섯.
  "no-solution-letter-leading-range-written": 1,
  "no-solution-letter-leading-extreme-value": 2,
};

/**
 * 옮긴 조건에서만 생기는 흠을 막는 유형별 조건. 공개한 다섯 조건에는 없던 경우다.
 * - reciprocal-solution-set: 두 근이 0에 대하여 대칭이면 «역수의 부호를 바꾼» 오답이 정답과 같아 빠지고, 그 자리에
 *   «처음 부등식의 해를 옮겨 적었다»는 설명과 맞지 않는 보기(두 근의 바깥)가 들어온다.
 */
const TEST: Record<string, (...a: never[]) => string | false> = {
  "reciprocal-solution-set": ((p: number, q: number) =>
    p === -q && "두 근이 0에 대하여 대칭") as never,
  // 자연수 쌍 갈래(form 4 = PAIRS.length, 식 ax^2+8x+b)의 오답 «a=1이면 16개로 세었다»는 a=2의 8개가 N 이하일 때만
  // 설명대로의 값에 이른다(N<8 이면 a=2 도 넘쳐 개수가 음수까지 된다).
  "integer-pairs-for-all-real": ((form: number, N: number) =>
    form === 4 && N < 8 && "오답 설명이 값에 이르지 않음") as never,
  // 38(2026-12-24 검토): 꼭짓점 조건의 끝 −p−v 가 p와 같으면 «음수인 경우까지 넣은» 오류의 답이 정답과 같다.
  "letter-leading-all-real-range-written": ((
    _form: number,
    p: number,
    v: number,
  ) => v === -2 * p && "두 경계가 같음") as never,
  // 112: k의 두 끝이 0에 대하여 대칭이면 «(k-q)(k-p)로 놓았다» · «일차항을 p+q로 견주었다»가 맞는 식과 같다.
  "coefficients-from-k-range-written": ((
    _form: number,
    _h: number,
    p: number,
    q: number,
  ) => p + q === 0 && "두 끝이 0에 대하여 대칭") as never,
  // 13 · 16(2026-12-24 재검토): a=±1 이면 상수항이 두 근의 곱(의 부호만 바꾼 것)이라 a를 놓지 않고 바로 인수분해해도
  // 답이 나온다. 기준 2가 보는 «a를 구하는 판단»이 가려진다(공개한 다섯은 모두 |a|≥2).
  "coefficients-from-outside-solution-written": ((
    c: number,
    p: number,
    q: number,
  ) => Math.abs(c) === Math.abs(p * q) && "a가 ±1") as never,
};

/** 주어진 해가 문항을 정하는 유형(주어진 해의 열쇠 `setKeys`를 함께 쓴다) */
const BY_SET = new Set([
  "reciprocal-solution-set",
  "coefficients-from-outside-solution-written",
  "reciprocal-coefficients-integer-sum",
  "solution-set-then-all-real-integer-bound",
]);
/** 식의 열쇠로 못 읽는 유형의 «같은 문항» 열쇠 */
const SPECIAL: Record<string, (...a: never[]) => string[]> = {
  // f(x)=m(x-p)^2 에서 주어진 두 점의 p로부터의 거리(x를 옮기고 뒤집은 것 · f의 배수 · 부호 · 묻는 점을 지운다).
  "single-solution-then-function-value": ((
    _form: number,
    p: number,
    _m: number,
    u1: number,
    u2: number,
  ) => {
    const pair = (a: number, b: number) =>
      [a, b].sort((x, y) => x - y).join(",");
    const plain = pair(u1 - p, u2 - p);
    const neg = pair(p - u1, p - u2);
    return [`함숫값|${plain < neg ? plain : neg}`];
  }) as never,
  // b ≥ a²(form 1은 a를 2a로 바꾸어 같은 꼴)에서 cb·b+ca·a 의 a의 계수와 b의 계수의 비(상수항 · 배수 · a의 부호를 지운다).
  "minimum-of-linear-expression-under-all-real": ((
    form: number,
    cb: number,
    ca: number,
  ) => {
    const r = Math.abs(ca) / Math.abs(cb) / (form ? 2 : 1);
    return [`최솟값|${r}`];
  }) as never,
  // 2026-12-24 재검토 23 = 24 · 25 = 공개-37. f(x)≥0 이 p≤x≤q 일 때만 성립하고(두 꼴 모두) 넣는 식이 mx+c 이면,
  // f 의 변수를 옮기거나 뒤집은 것(h(u)=f(±u+t))과 맞바꾸어 같은 문항이 된다. 남는 것은 x의 해 (p-c)/m ~ (q-c)/m 이고,
  // x를 정수만큼 옮기거나 뒤집어도 같은 문항으로 본다 — |m|, 범위의 폭 q-p, 끝의 소수 부분.
  // f 의 조건이 같고 넣는 식만 다른 것도 같은 문항이다(조건이 같고 묻는 것만 다름).
  "solution-set-then-linear-substitution-sum": ((
    _form: number,
    p: number,
    q: number,
    m: number,
    c: number,
  ) => {
    const [lo, hi] = [(p - c) / m, (q - c) / m].sort((x, y) => x - y);
    const frac = (v: number) => {
      const f = Math.round((v - Math.floor(v)) * 1e6) / 1e6;
      return f === 1 ? 0 : f;
    };
    const end = Math.min(frac(lo), frac(-hi));
    return [`대입|${Math.abs(m)}|${q - p}|${end}`, `대입조건|${p}|${q}`];
  }) as never,
  // 2026-12-24 재검토 91 = 공개-143: k를 옮기면(k→k+t) 범위의 두 끝이 함께 옮겨지고, 등호는 꼴만 바꾼다.
  // 남는 것은 두 끝의 차 하나다.
  "coefficients-from-k-range-written": ((
    _form: number,
    _h: number,
    p: number,
    q: number,
  ) => [`k범위의차|${Math.abs(q - p)}`]) as never,
};
/** 차시 전체에서 견주는 «같은 문항» 열쇠(공개한 문항 포함) */
export function sameOf(s: HighSpec, args: readonly unknown[]): string[] {
  const look = lookAt(s, args);
  if (!look) return [];
  const keys = stemKeys(look.stem, s.key);
  if (BY_SET.has(s.key)) keys.push(...setKeys(look.stem, s.key));
  const f = SPECIAL[s.key];
  if (f) keys.push(...f(...(args as never[])));
  return keys;
}
const memo = new Map<string, string[]>();
const sameMemo = (s: HighSpec, args: readonly unknown[]) => {
  const k = `${s.key}|${JSON.stringify(args)}`;
  if (!memo.has(k)) memo.set(k, sameOf(s, args));
  return memo.get(k)!;
};

/**
 * «같은 문항» 열쇠(`sameOf`)를 더한 뒤 공개한 조건 가까이(±1~5)에서는 다른 구조가 모자란 유형. 크게 옮긴 후보(±1~12)를
 * 번갈아 섞는다(변조 시험은 앞의 후보부터 보므로 뒤에 붙이면 닿지 않는다).
 */
export const WIDE = new Set([
  "all-real-range-end-sum",
  "all-real-strict-range-written",
  "letter-leading-excluded-integer-count",
  "letter-leading-all-real-range-written",
  "no-solution-letter-leading-range-written",
  "no-solution-letter-leading-extreme-value",
  "minimum-of-linear-expression-under-all-real",
  "two-zero-leading-cases-range-written",
  "single-solution-three-cases-written",
  "single-solution-then-function-value",
]);
const mix = (a: unknown[][], b: unknown[][]) =>
  a.flatMap((v, i) => (i < b.length ? [v, b[i]] : [v]));
/** 87: 옮긴 두 끝의 차례가 뒤바뀌면(4<x<3) 작은 것부터 쓴다. */
const ORDER: Record<string, (a: unknown[]) => unknown[]> = {
  "solution-set-then-all-real-integer-bound": ([form, p, q]) =>
    (p as number) > (q as number) ? [form, q, p] : [form, p, q],
};

/* ── 2026-12-24 독립 검토의 글 · 채점 고침(확장 판에서만) ── */

/** 오답 설명을 글의 꼴로 찾아 바꾼다(값은 그대로). */
const reword = (item: HighCase, from: RegExp, to: string): HighCase => ({
  ...item,
  wrong: (item.wrong ?? []).map((w): Wrong =>
    from.test(w[1]) ? [w[0], w[1].replace(from, to)] : w,
  ),
});
/** 채점 줄 `at`의 칸 `part` 뒤에 글을 붙인다. */
const append = (
  item: HighCase,
  at: number,
  part: 0 | 1 | 2 | 3,
  text: string,
) => {
  const line = item.steps[at];
  if (typeof line === "string") throw Error(`${at}번 줄은 채점 줄이 아닙니다.`);
  return remark(item, at, part, `${line[part]} ${text}`);
};
const part = (item: HighCase, at: number, p: 0 | 1 | 2 | 3) => {
  const line = item.steps[at];
  if (typeof line === "string") throw Error(`${at}번 줄은 채점 줄이 아닙니다.`);
  return line[p];
};
const texQ = (n: number, d: number) => {
  const g = (a: number, b: number): number => (b ? g(b, a % b) : Math.abs(a));
  const k = g(n, d) * Math.sign(d);
  const [a, b] = [n / k, d / k];
  return b === 1 ? `${a}` : `${a < 0 ? "-" : ""}\\dfrac{${Math.abs(a)}}{${b}}`;
};
type Co = readonly [number, number, number];
/**
 * 1~5: «최댓값(최솟값)만 구하고 두 배 하였다»는 학생이 그렇게 할 까닭이 없다. 실제로 하는 실수 둘로 바꾼다 —
 * 판별식에서 ac의 부호를 바꾸어 더한 것, 두 근 가운데 큰 근의 부호만 바꾸어 읽은 것. 바꾼 값이 다른 보기 · 정답과
 * 같으면 그 조건은 고르지 않는다(`audit`).
 */
function endSumWrongs(item: HighCase, s: number, B: Co, C: Co): HighCase {
  const h2 = (B[0] / 2) ** 2;
  const a2 = h2 * B[1] ** 2;
  const a1 = h2 * 2 * B[1] * B[2];
  const c1 = s * C[0] * C[1];
  const c0 = s * C[0] * C[2];
  const disc = (a1 - c1) ** 2 - 4 * a2 * (h2 * B[2] ** 2 - c0);
  const r = Math.sqrt(disc);
  const [r1, r2] = [(-(a1 - c1) - r) / (2 * a2), (-(a1 - c1) + r) / (2 * a2)];
  // b'^2 + ac 로 세운 식의 두 근의 합(두 근이 실수일 때만)
  const flipDisc = (a1 + c1) ** 2 - 4 * a2 * (h2 * B[2] ** 2 + c0);
  const whole = Number.isInteger(r1) && Number.isInteger(r2);
  // 바꿀 실수의 후보(값 · 수의 크기 · 설명). 바꾸기 전 값과 같은 쪽(정답보다 큰지 작은지)의 것을 고른다 —
  // 고를 때 센 정답 번호가 그대로 남는다.
  const options: [string, number, string][] = [
    ...(whole
      ? ([
          [
            `${r1 - r2}`,
            r1 - r2,
            "인수분해한 식의 두 근 가운데 큰 근의 부호를 바꾸어 읽고 두 근을 더하였다.",
          ],
          [
            `${r2 - r1}`,
            r2 - r1,
            "인수분해한 식의 두 근 가운데 작은 근의 부호를 바꾸어 읽고 두 근을 더하였다.",
          ],
        ] as [string, number, string][])
      : []),
    ...(flipDisc >= 0
      ? ([
          [
            texQ(-(a1 + c1) * 4, a2 * 4),
            -(a1 + c1) / a2,
            "판별식 $\\dfrac{D}{4}=b'^2-ac$에서 $ac$를 빼지 않고 더하여 $k$에 대한 이차부등식을 세웠다.",
          ],
        ] as [string, number, string][])
      : []),
  ];
  const ans = r1 + r2;
  const num = (t: unknown) => {
    const s = String(t).replaceAll("$", "");
    const f = /^(-?)\\dfrac\{(\d+)\}\{(\d+)\}$/.exec(s);
    return f ? (f[1] ? -1 : 1) * (Number(f[2]) / Number(f[3])) : Number(s);
  };
  const used = new Set((item.wrong ?? []).map((w) => num(w[0])));
  used.add(ans);
  return {
    ...item,
    wrong: (item.wrong ?? []).map((w): Wrong => {
      if (!/두 배 하였다\.$/.test(w[1])) return w;
      const side = Math.sign(num(w[0]) - ans);
      const pickOne = options.find(
        ([, v]) => Math.sign(v - ans) === side && !used.has(v),
      );
      if (!pickOne) return w;
      used.add(pickOne[1]);
      return [pickOne[0], pickOne[2]];
    }),
  };
}
/** 9(2026-12-24 재검토): 두 끝이 같은 정수 하나를 «-4부터 -4까지 1개»로 쓰지 않는다. */
const onlyOne = (item: HighCase) =>
  retext(item, /\$(-?\d+)\$부터 \$\1\$까지 \$1\$개/g, "$$$1$$뿐이므로 $$1$$개");
const PATCH: Record<string, (item: HighCase, ...a: never[]) => HighCase> = {
  "no-solution-integer-count": ((item: HighCase) => onlyOne(item)) as never,
  "all-real-range-end-sum": ((item: HighCase, s: number, B: Co, C: Co) =>
    endSumWrongs(item, s, B, C)) as never,
  // 16~18 기준 1 · 3: 발문은 등호를 빼는 까닭을 따로 묻지 않는다.
  "all-real-strict-range-written": ((item: HighCase) =>
    append(
      append(
        item,
        1,
        2,
        "접할 때 성립하지 않는 까닭을 따로 적지 않아도 판별식의 조건을 $D<0$으로 바르게 놓았으면 이 기준을 채운 것으로 본다.",
      ),
      3,
      2,
      "판별식의 조건을 $D<0$으로 바르게 세우고 두 끝을 뺀 범위를 구했으면, 두 끝에서 성립하지 않음을 따로 적지 않아도 이 기준을 채운 것으로 본다.",
    )) as never,
  // 19~23 기준 2 · 3: 두 근을 넣은 두 식을 연립하거나 두 근의 곱 · 합으로 구한 풀이도 받는다.
  "coefficients-from-outside-solution-written": ((item: HighCase, c: number) =>
    append(
      append(
        item,
        2,
        2,
        `두 근을 넣은 두 식을 연립하여 $a$를 구하거나, 두 근의 곱이 $${c < 0 ? `-\\dfrac{${-c}}{a}` : `\\dfrac{${c}}{a}`}$와 같음을 써서 구해도 된다.`,
      ),
      3,
      2,
      "두 근을 넣은 두 식을 연립하여 구하거나, 두 근의 합이 $-\\dfrac{b}{a}$와 같음을 써서 구해도 된다.",
    )) as never,
  "letter-leading-all-real-range-written": ((
    item: HighCase,
    _form: number,
    p: number,
    v: number,
  ) => {
    let out = item;
    // 37~41 기준 3: 판별식으로 간 풀이(기준 2의 대안)도 k>p와 함께 정하면 받는다.
    const disc = /=([^=$]+?)(\\le |<)0\$으로 세워도 된다\.$/.exec(
      part(item, 2, 2),
    );
    if (disc)
      out = append(
        out,
        3,
        2,
        `판별식으로 세웠으면 $${disc[1]}${disc[2]}0$을 풀어 얻은 범위를 $k>${p}$와 함께 정해도 된다.`,
      );
    // 39 · 41 기준 1: k=p를 넣는 학생이 실제로 한 일
    if (2 * p + v < 0 || (item.form === 1 && 2 * p + v === 0))
      out = remark(
        out,
        0,
        3,
        `이차항의 계수가 $0$인 경우를 따로 살피지 않고 판별식의 조건만 세워, 판별식이 $0$이 되는 $k=${p}$까지 넣었다.`,
      );
    // 40: 꼭짓점의 y좌표가 k 그대로일 때 «k≥0에서 k≥0이고»
    const full = part(out, 3, 0);
    const same = /^\$([^$]+)\$에서 \$\1\$이고, /.exec(full);
    if (same)
      out = remark(
        out,
        3,
        0,
        full.replace(same[0], `꼭짓점의 $y$좌표의 조건 $${same[1]}$을 `),
      );
    return out;
  }) as never,
  // 42~46 기준 1: k=0을 넣는 학생이 실제로 한 일
  "no-solution-letter-leading-range-written": ((item: HighCase) =>
    remark(
      item,
      1,
      3,
      "$k=0$일 때의 일차부등식을 풀어 보지 않고, 이차항이 없어지면 해가 없다고 보아 $k=0$을 넣었다.",
    )) as never,
  // 별책 높이(2026-12-25, 228.6mm): «곧 …» 으로 앞 문장을 가리키는 문장을 앞 문장에 잇는다(까닭 · 결론은 그대로).
  // «…므로 …므로»가 되지 않게 «하고» · «하여»로 잇는다.
  "has-solution-letter-leading-range-written": ((item: HighCase) =>
    [
      [/성립하므로 해가 있다\. 곧 /g, "성립하여 해가 있으므로 "],
      [/없다\. 곧 (\$k=0\$은)/g, "없으므로 $1"],
      [/성립한다\. 곧 해가 있다\./g, "성립하여 해가 있다."],
      [/야 한다\. 곧 (\$[^$]*>0\$에서)/g, "야 하고, $1"],
      [/야 한다\. 곧 (\$k[^$]+\$이다\.)/g, "야 하고, 이를 풀면 $1"],
      // 같은 뜻을 짧게: «판별식 D/4 = … 가 늘 양수이므로» → «D/4 = … > 0 이므로»(늘 양수인 까닭은 k의 부호로 이미 밝힘)
      [
        /판별식 \$(\\dfrac\{D\}\{4\}=[^$]+)\$가 늘 양수이므로/g,
        "$$$1>0$$이므로",
      ],
      [/이면 부등식은 일차부등식 /g, "이면 일차부등식 "],
      [/인 \$x\$에서 성립하여 해가 있으므로/g, "에서 성립하여 해가 있으므로"],
      [
        /위로 볼록하므로, 해가 있으려면 그래프가 \$x\$축과/g,
        "위로 볼록하므로 해가 있으려면 $$x$$축과",
      ],
      [
        /\$x\$의 값이 한없이 커지면 함숫값이 한없이/g,
        "$$x$$가 한없이 커지면 함숫값도 한없이",
      ],
    ].reduce(
      (it, [re, to]) => retext(it, re as RegExp, to as string),
      item,
    )) as never,
  // 62~66 기준 3: 완전제곱식으로 간 풀이(기준 1의 대안)도 받는다.
  "all-k-holds-x-range-written": ((item: HighCase) =>
    append(
      item,
      3,
      2,
      "완전제곱식으로 고쳐 최솟값의 조건을 등호까지 바르게 세워 풀었을 때도 이 기준을 채운 것으로 본다.",
    )) as never,
  // 57: 두 식은 한 줄에 나란히 있다.
  "single-solution-then-function-value": ((item: HighCase) =>
    retext(
      item,
      "아래 식을 위 식으로 나누면",
      "둘째 식을 첫째 식으로 나누면",
    )) as never,
  // 30 ④: 범위의 왼쪽 끝은 정수가 아닐 수 있다.
  "solution-set-then-linear-substitution-sum": ((item: HighCase) =>
    reword(
      item,
      /^범위의 왼쪽 끝 (\$x=-?\d+\$)를 빠뜨리고 더하였다\.$/,
      "범위에 드는 가장 작은 정수 $1를 빠뜨리고 더하였다.",
    )) as never,
  // 75 ③: 나누지 않으면 4a²<4b 이다. 4b만 나눈 것이다.
  "integer-pairs-for-all-real": ((item: HighCase) =>
    reword(
      item,
      /^\$D=(.+?)\$를 \$4\$로 나누지 않고 \$(.+?)\$로 놓았다\.$/,
      "판별식 $D=$1$를 $4$로 나눌 때 $4b$만 $4$로 나누어 $b$로 고치고 $a^2$의 항은 그대로 두어 $$$2$로 놓았다.",
    )) as never,
};
/** 손질한 글에서만 생기는 흠(바꾼 오답이 정답 · 다른 보기와 같음) */
function patchedBroken(s: HighSpec, args: readonly unknown[]): string | false {
  const f = PATCH[s.key];
  if (!f) return false;
  try {
    const item = f(s.make(...(args as never[])), ...(args as never[]));
    const vals = [
      item.answer.replaceAll("$", ""),
      ...(item.wrong ?? []).map((w) => String(w[0]).replaceAll("$", "")),
    ];
    if (new Set(vals).size !== vals.length) return "손질한 보기가 겹침";
    if ((item.wrong ?? []).some((w) => /두 배 하였다/.test(w[1])))
      return "두 배 오답이 남음";
    return brokenItem(s, item);
  } catch {
    return false;
  }
}

function widened(salt: number): Record<string, More<never>> {
  const table: Record<string, More<never>> = {};
  LESSON.specs.forEach((s, i) => {
    const fix = ORDER[s.key] ?? ((a: unknown[]) => a);
    table[s.key] = more<never>({
      domain:
        "공개한 다섯 조건의 수를 하나씩 ±1~5 옮긴 것(0 · ±1과 부호는 그대로). 다른 구조가 모자란 유형은 ±1~12 옮긴 것을 섞는다.",
      when: "공개한 유형의 만들기와 검산을 지난다(판별식 · 정수 근 · 보기의 조건은 유형이 막는다).",
      branch: "공개한 유형의 갈래",
      load: "공개한 조건과 같은 크기",
      each: () =>
        (WIDE.has(s.key)
          ? mix(
              nudged(s.args, 3000, salt + i, seated(s)),
              nudged(s.args, 3000, salt + i + 500, seated(s), 12),
            )
          : nudged(s.args, 3000, salt + i, seated(s))
        ).map(fix) as never,
      test: TEST[s.key] ?? (() => false),
      audit: (...a: unknown[]) => broken(s, a) || patchedBroken(s, a),
      twin: (...a: unknown[]) => [sizeKey(s, a), shiftKey(s, a)],
      same: (...a: unknown[]) => sameMemo(s, a),
      ...(PATCH[s.key] ? { patch: PATCH[s.key] } : {}),
      count: COUNT[s.key] ?? 5,
    } as never) as More<never>;
  });
  return table;
}

export const x228: HighExpansion = {
  lesson: "HC10228",
  same: {},
  extra: X228_EXTRA,
  // 고르기 전에 변조 시험을 미리 돌린다(수 하나를 바꾸어도 답 · 중간값이 같은 조건을 버린다).
  more: sturdy(LESSON, widened(2280)),
};
