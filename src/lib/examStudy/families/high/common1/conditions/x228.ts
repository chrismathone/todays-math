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
import { more, type HighExpansion, type HighSpec, type More } from "../../spec";
import { sturdy } from "../inequalities/xkit";
import { conditionLessons } from ".";
import { X228_EXTRA } from "./x228extra";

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
): unknown[][] {
  const r = stream(salt);
  const step = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5];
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
    const c = s.make(...(args as never[]));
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
  "all-real-strict-range-written": 3,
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
};

function widened(salt: number): Record<string, More<never>> {
  const table: Record<string, More<never>> = {};
  LESSON.specs.forEach((s, i) => {
    table[s.key] = more<never>({
      domain:
        "공개한 다섯 조건의 수를 하나씩 ±1~5 옮긴 것(0 · ±1과 부호는 그대로)",
      when: "공개한 유형의 만들기와 검산을 지난다(판별식 · 정수 근 · 보기의 조건은 유형이 막는다).",
      branch: "공개한 유형의 갈래",
      load: "공개한 조건과 같은 크기",
      each: () => nudged(s.args, 3000, salt + i, seated(s)) as never,
      test: TEST[s.key] ?? (() => false),
      audit: (...a: unknown[]) => broken(s, a),
      twin: (...a: unknown[]) => [sizeKey(s, a), shiftKey(s, a)],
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
