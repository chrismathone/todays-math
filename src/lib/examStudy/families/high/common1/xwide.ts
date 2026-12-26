/**
 * 공개한 서른 유형을 늘리는 판(x1)의 공통 도구 — HC10228 확장 판(`conditions/x228.ts`)의 고르는 법을 차시마다
 * 다시 쓰지 않게 모은 것(2026-12-26 HC10230 · HC10229 · HC10217 늘린 판).
 *
 * - 조건은 공개한 다섯 조건의 수를 하나씩 조금 옮겨 만든다(`nudged`). 옮긴 조건이 유형의 `make` · `check` 를 지나고
 *   변조 시험(`sturdy`)을 미리 지나야 고른다.
 * - 같은 유형 안의 겹침 열쇠(`twin`)는 답의 크기와 갈래, 그리고 발문의 문자 · x 를 옮기고 뒤집은 식의 열쇠다 —
 *   배수 · 부호 · 평행이동 · 좌우 뒤집기 · 이름만 다른 것을 한 문항으로 본다.
 * - 차시 전체의 «같은 수» 열쇠(`same`)는 발문의 «식 (부등호) 0» · «식 = 0» 과 주어진 해의 열쇠다.
 * - 옮긴 수에서만 생기는 흠(글이 깨짐 · 정답과 그 부호를 바꾼 값만 짝인 보기 · 손질한 보기의 겹침)은 고르지 않는다.
 *
 * x228 은 고치지 않는다(얼린 판의 조건이 그 파일의 차례로 정해진다).
 */
import { E, put, q, type Sum } from "../check";
import { lookAt } from "../more";
import {
  more,
  type HighCase,
  type HighLessonSpecs,
  type HighSpec,
  type More,
} from "../spec";
import { setKeys, stemKeys } from "./conditions/x228keys";
import { sturdy } from "./inequalities/xkit";

/** 정해진 차례의 난수(0 이상 1 미만) */
function stream(salt: number) {
  let h = (salt * 2654435761) >>> 0;
  return () => {
    h = (Math.imul(h ^ (h >>> 15), 2246822519) + 3266489917) >>> 0;
    return h / 4294967296;
  };
}
/**
 * 공개한 조건의 수를 하나씩 옮긴 후보. 절댓값이 2 이상인 정수마다 반쯤의 확률로 ±1 ~ reach 를 더한다(부호와
 * «절댓값 2 이상»은 지킨다 — 0 · ±1 은 이차항의 부호 · 문자의 유무 · 고르는 표지로 쓰인다). 정답 자리(마지막 칸의
 * 0 ~ 4)는 0 ~ 4 에서 고른다.
 */
export function nudged(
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
/** 발문 칸에 든 x 말고 한 글자 문자(k · a · m · p · t) */
const letterOf = (text: string) => {
  const found = new Set(
    text
      .replace(/\\[a-zA-Z]+/g, "")
      .match(/(?<![a-zA-Z])[akmpt](?![a-zA-Z])/g) ?? [],
  );
  return found.size === 1 ? [...found][0] : undefined;
};
/**
 * 문자를 옮기거나(문자→문자+t, |t|≤15) x 를 옮기고 뒤집은(x→±x+u, |u|≤4) 같은 문항의 열쇠. 발문 칸의 식마다
 * 옮긴 것 가운데 가장 작은 글을 쓴다. 식이 아닌 칸은 글 그대로.
 */
function shiftKey(s: HighSpec, args: readonly unknown[]): string {
  const c = s.make(...(args as never[]));
  const parts = c.slots.map((slot) => {
    const text = String(slot);
    if (!/[a-z]/.test(text)) return text;
    try {
      const f = E(text);
      const l = letterOf(text);
      let best: string | undefined;
      for (let t = l ? -15 : 0; t <= (l ? 15 : 0); t++) {
        const g = l ? put(f, l, E(`${l}${signed(t)}`)) : f;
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
/** 옮긴 조건에서 글이 깨지거나, 객관식 보기에서 «정답과 그 부호를 바꾼 값»만 짝인가 */
export function brokenItem(s: HighSpec, c: HighCase): string | false {
  try {
    const text = JSON.stringify([c.slots, c.answer, c.steps, c.wrong ?? []]);
    if (/NaN|undefined|Infinity|\[object/.test(text)) return "글이 깨짐";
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
function broken(
  s: HighSpec,
  args: readonly unknown[],
  patch?: (item: HighCase, ...a: never[]) => HighCase,
): string | false {
  let c: HighCase;
  try {
    c = s.make(...(args as never[]));
  } catch {
    return false;
  }
  const first = brokenItem(s, c);
  if (first || !patch) return first;
  try {
    const item = patch(c, ...(args as never[]));
    const vals = [
      item.answer.replaceAll("$", ""),
      ...(item.wrong ?? []).map((w) => String(w[0]).replaceAll("$", "")),
    ];
    if (new Set(vals).size !== vals.length) return "손질한 보기가 겹침";
    return brokenItem(s, item);
  } catch {
    return "손질에서 던짐";
  }
}
/** 마지막 칸이 정답 자리(0~4)인 객관식인가 */
const seated = (s: HighSpec) =>
  s.format === "객관식" &&
  s.args.every((a) => {
    const v = a[a.length - 1];
    return typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 4;
  });
const mix = (a: unknown[][], b: unknown[][]) =>
  a.flatMap((v, i) => (i < b.length ? [v, b[i]] : [v]));

const EQ = /\$([^$]*?)=0\$/g;
/**
 * «식 = 0» 꼴의 열쇠. 문자가 없는 x 의 다항식만 본다 — x 를 옮기고 뒤집은 것(x→±x+u, |u|≤6)과 배수를 지운다.
 * 삼차방정식은 근을 모두 같은 수만큼 옮긴 것 · 부호를 바꾼 것이 같은 짜임이다.
 */
export function equationKeys(stem: string): string[] {
  const out: string[] = [];
  for (const m of stem.matchAll(EQ)) {
    const text = m[1];
    if (/[a-wyz]/.test(text.replace(/\\[a-zA-Z]+/g, ""))) continue;
    if (!/x/.test(text)) continue;
    try {
      const f = E(text);
      let best: string | undefined;
      for (let u = -6; u <= 6; u++)
        for (const sx of ["", "-"]) {
          const key = canon(put(f, "x", E(`${sx}x${signed(u)}`)));
          if (best === undefined || key < best) best = key;
        }
      out.push(`방정식|${best}`);
    } catch {
      // 읽을 수 없는 식은 열쇠를 만들지 않는다.
    }
  }
  return out;
}

export type WideOptions = {
  salt: number;
  /** 유형마다 늘릴 수(없으면 `fallback`). 0 이면 늘리지 않는다. */
  count?: Readonly<Record<string, number>>;
  fallback?: number;
  /** 옮긴 조건에서만 생기는 흠을 막는 유형별 조건 */
  test?: Readonly<Record<string, (...a: never[]) => string | false>>;
  /** 늘린 판에서만 쓰는 글 · 채점 고침 */
  patch?: Readonly<Record<string, (item: HighCase, ...a: never[]) => HighCase>>;
  /** 식의 열쇠로 못 읽는 유형의 «같은 문항» 열쇠 */
  special?: Readonly<Record<string, (...a: never[]) => string[]>>;
  /** 크게 옮긴 후보(±1~12)를 섞는 유형 */
  wide?: ReadonlySet<string>;
  /** 옮긴 뒤 조건의 차례를 바로잡는 유형 */
  order?: Readonly<Record<string, (a: unknown[]) => unknown[]>>;
  /** 주어진 해의 열쇠(`setKeys`)를 함께 쓰는 유형 */
  bySet?: ReadonlySet<string>;
};

/** 차시 전체에서 견주는 «같은 문항» 열쇠(공개한 문항 포함) */
export function wideSame(
  o: WideOptions,
): (s: HighSpec, args: readonly unknown[]) => string[] {
  const memo = new Map<string, string[]>();
  return (s, args) => {
    const k = `${s.key}|${JSON.stringify(args)}`;
    const known = memo.get(k);
    if (known) return known;
    const look = lookAt(s, args);
    const keys: string[] = [];
    if (look) {
      keys.push(...stemKeys(look.stem, s.key), ...equationKeys(look.stem));
      if (o.bySet?.has(s.key)) keys.push(...setKeys(look.stem, s.key));
      const f = o.special?.[s.key];
      if (f) keys.push(...f(...(args as never[])));
    }
    memo.set(k, keys);
    return keys;
  };
}

/**
 * 늘린 판의 글을 고친다 — 해설 줄 · 채점 줄의 네 칸 · 오답 설명에 같은 바꾸기를 건다(`patch` 에서 쓴다).
 * 바꾸기가 맞지 않는 글은 그대로 남는다.
 */
export function retext(item: HighCase, f: (t: string) => string): HighCase {
  return {
    ...item,
    steps: item.steps.map((l) =>
      typeof l === "string"
        ? f(l)
        : ([
            f(l[0]),
            f(l[1]),
            f(l[2]),
            f(l[3]),
            ...l.slice(4),
          ] as unknown as typeof l),
    ),
    ...(item.wrong
      ? { wrong: item.wrong.map(([v, why]) => [v, f(why)] as const) }
      : {}),
  };
}

/**
 * 칸(난이도 · 형식)마다 고르게 늘릴 수 — 칸의 첫 유형은 `hi`, 나머지는 `lo`.
 * 공개한 판은 칸마다 두 유형 × 다섯이라, 4 · 3 이면 칸마다 일곱씩(서른 유형이면 105) 늘어 차시가 250 남짓이 된다.
 */
export function cellCounts(
  lesson: HighLessonSpecs,
  hi: number,
  lo: number,
): Record<string, number> {
  const seen = new Set<string>();
  const out: Record<string, number> = {};
  for (const s of lesson.specs) {
    const cell = `${s.difficulty}|${s.format}`;
    out[s.key] = seen.has(cell) ? lo : hi;
    seen.add(cell);
  }
  return out;
}

/** `cellCounts` 를 유형마다 고를 수 있는 수(`expansion-dump.ts --probe`)로 자른다 */
export function capped(
  base: Readonly<Record<string, number>>,
  cap: Readonly<Record<string, number>>,
): Record<string, number> {
  for (const k of Object.keys(cap))
    if (!(k in base)) throw new Error(`없는 유형의 상한: ${k}`);
  const out: Record<string, number> = {};
  for (const [k, n] of Object.entries(base)) out[k] = Math.min(n, cap[k] ?? n);
  return out;
}

/** 공개한 서른 유형의 `more` 표 — 변조 시험을 미리 단다(`sturdy`). */
export function wideTable(
  lesson: HighLessonSpecs,
  o: WideOptions,
): Record<string, More<never>> {
  const same = wideSame(o);
  const table: Record<string, More<never>> = {};
  lesson.specs.forEach((s, i) => {
    const fix = o.order?.[s.key] ?? ((a: unknown[]) => a);
    const patch = o.patch?.[s.key];
    table[s.key] = more<never>({
      domain:
        "공개한 다섯 조건의 수를 하나씩 ±1~5 옮긴 것(0 · ±1과 부호는 그대로). 다른 구조가 모자란 유형은 ±1~12 옮긴 것을 섞는다.",
      when: "공개한 유형의 만들기와 검산을 지난다(성립 조건 · 보기의 조건은 유형이 막는다).",
      branch: "공개한 유형의 갈래",
      load: "공개한 조건과 같은 크기",
      each: () =>
        (o.wide?.has(s.key)
          ? mix(
              nudged(s.args, 3000, o.salt + i, seated(s)),
              nudged(s.args, 3000, o.salt + i + 500, seated(s), 12),
            )
          : nudged(s.args, 3000, o.salt + i, seated(s))
        ).map(fix) as never,
      test: o.test?.[s.key] ?? (() => false),
      audit: (...a: unknown[]) => broken(s, a, patch),
      twin: (...a: unknown[]) => [sizeKey(s, a), shiftKey(s, a)],
      same: (...a: unknown[]) => same(s, a),
      ...(patch ? { patch } : {}),
      count: o.count?.[s.key] ?? o.fallback ?? 5,
    } as never) as More<never>;
  });
  return sturdy(lesson, table);
}
