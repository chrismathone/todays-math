/**
 * 차시 전체에 대 보는 검사 셋(2026-12-24 HC10230 검토 반영 — 시험 `highInequalityItems.test.ts` 가 쓴다).
 *
 * 1. 빼도 답이 같은 조건 — 발문의 부등식(이어 쓴 부등식은 변 하나씩)을 하나씩 늘 참인 부등식으로 바꾸어
 *    검산을 다시 돌려 답이 그대로이면 알린다.
 * 2. 겹침 열쇠 — 답에 쓰이는 끝값(답의 끝값과 그 사이에 드는 발문의 부등식의 끝값)만 모아 평행이동과
 *    배수(좌우 뒤집기 포함)를 맞춘 열쇠가 같은 두 문항을 알린다.
 * 3. 등호가 든 오답 설명 — 까닭에 적힌 a 의 일차부등식을 적힌 대로 풀어, 그 보기의 범위(또는 정수 a 의
 *    개수)가 나오지 않으면 알린다.
 */
import { E, answerKey, put } from "../../check";
import type { Checked, HighLessonSpecs } from "../../spec";
import { key } from "../../../reasoning/high/equivalence";
import {
  chain,
  inside,
  integers,
  n,
  realRoots,
  size,
  solve,
  type Region,
} from "./check";

const GRAPH = {
  x: [],
  y: [],
  marks: [],
  hollow: [],
  names: [],
  sides: [],
  bars: 0,
} as never;
const REL = /(\\le |\\ge |<|>)/;
const hasRel = (t: string) => /<|>|\\le|\\ge/.test(t);
/** x 만 든 부등식(이어 쓴 것 포함)인가 */
const xOnly = (t: string) => {
  if (!hasRel(t)) return false;
  const bare = t.replace(/\\(?:le|ge|dfrac|frac|left|right|sqrt)/g, "");
  if (/[a-wyzA-Z]/.test(bare)) return false;
  try {
    chain(t);
    return true;
  } catch {
    return false;
  }
};
const ansKey = (a: Checked["answer"]) =>
  typeof a === "string"
    ? answerKey(a)
    : typeof a === "number"
      ? String(a)
      : key(a);
const bounded = (r: Region) => r.length > 0 && !!r[0].lo && !!r.at(-1)!.hi;
const endsOf = (r: Region) =>
  r.flatMap((iv) => [iv.lo, iv.hi].filter((e) => !!e).map((e) => size(e!.v)));
type Item = {
  lesson: string;
  key: string;
  no: number;
  slots: string[];
  form: number;
  answer: string;
  wrong: readonly (readonly [string | number, string])[];
  check: (slots: readonly string[], form: number) => Checked;
};
function itemsOf(l: HighLessonSpecs): Item[] {
  return l.specs.flatMap((s) =>
    s.args.map((args, i) => {
      const c = s.make(...(args as never[]));
      return {
        lesson: l.lesson,
        key: s.key,
        no: i + 1,
        slots: c.slots.map(String),
        form: c.form ?? 0,
        answer: c.answer,
        wrong: (c.wrong ?? []) as readonly (readonly [
          string | number,
          string,
        ])[],
        check: (slots: readonly string[], form: number) =>
          s.check(slots, form, [], GRAPH),
      };
    }),
  );
}

/** 1. 빼도 답이 같은 조건 */
export function uselessConditions(l: HighLessonSpecs): string[] {
  const out: string[] = [];
  for (const it of itemsOf(l)) {
    let base: string;
    try {
      base = ansKey(it.check(it.slots, it.form).answer);
    } catch {
      continue;
    }
    const ineqs = it.slots.filter(hasRel).length;
    // 늘 참이거나 해가 없는 부등식이 든 문항은 그것을 알아보는 것이 판단이라(«해가 모든 실수 · 없음») 뺀다.
    const trivial = it.slots.some((t) => {
      if (!xOnly(t)) return false;
      try {
        const r = solve([t]);
        return r.length === 0 || (r.length === 1 && !r[0].lo && !r[0].hi);
      } catch {
        return false;
      }
    });
    if (trivial) continue;
    it.slots.forEach((t, i) => {
      if (!xOnly(t)) return;
      const parts = t.split(REL);
      if (parts.length >= 5) {
        // 이어 쓴 부등식 A<B<C: 한 변씩 남겨 해(정수인 해)가 같은지 본다.
        const full = solve([t]);
        for (let j = 0; j + 2 < parts.length; j += 2) {
          const half = parts.slice(j, j + 3).join("");
          const r = solve([half]);
          const same = bounded(full)
            ? bounded(r) && integers(r).join(",") === integers(full).join(",")
            : false;
          if (same)
            out.push(
              `${it.lesson} ${it.key} #${it.no}: ${t} 에서 ${half} 만 남겨도 정수인 해가 같다`,
            );
        }
        return;
      }
      if (ineqs < 2) return;
      const slots = it.slots.map((u, j) => (j === i ? "x^2+1>0" : u));
      try {
        if (ansKey(it.check(slots, it.form).answer) === base)
          out.push(
            `${it.lesson} ${it.key} #${it.no}: 부등식 ${t} 를 빼도 답이 같다`,
          );
      } catch {
        // 빼면 검산이 서지 않는 꼴(답이 끝없이 이어지는 것 따위)은 답이 달라진 것으로 본다.
      }
    });
  }
  return out;
}

/** 수식의 수(분수 포함)를 읽는다 */
const numbersIn = (text: string) =>
  [
    ...text
      .replace(/\\dfrac\{(\d+)\}\{(\d+)\}/g, (_, p, q) => `${p}/${q}`)
      .matchAll(/-?\d+(?:\/\d+)?/g),
  ].map((m) => {
    const [p, q] = m[0].split("/");
    return q ? Number(p) / Number(q) : Number(p);
  });
/** 2. 겹침 열쇠. 끝값이 셋 이상일 때만 만든다. */
export function overlapKey(slots: readonly string[], answer: string) {
  const xs = slots.filter(xOnly);
  let ends: number[];
  if (/[xa]/.test(answer)) ends = numbersIn(answer.replace(/\$/g, " "));
  else {
    if (!xs.length) return undefined;
    let S: Region;
    try {
      S = solve(xs);
    } catch {
      return undefined;
    }
    if (!bounded(S)) return undefined;
    ends = endsOf(S);
  }
  if (!ends.length) return undefined;
  const [lo, hi] = [Math.min(...ends), Math.max(...ends)];
  const crit = new Set(ends.map((v) => +v.toFixed(9)));
  for (const t of xs) {
    try {
      for (const v of endsOf(solve([t])))
        if (v >= lo - 1e-9 && v <= hi + 1e-9) crit.add(+v.toFixed(9));
    } catch {
      // 읽지 못하는 부등식은 열쇠에 넣지 않는다.
    }
  }
  const vs = [...crit].sort((u, w) => u - w);
  if (vs.length < 3 || hi === lo) return undefined;
  const norm = vs.map((v) => ((v - lo) / (hi - lo)).toFixed(6)).join(",");
  const flip = vs
    .map((v) => ((hi - v) / (hi - lo)).toFixed(6))
    .reverse()
    .join(",");
  // 끝값이 포함되는지는 평행이동 · 배수로 바뀌지 않으므로 열쇠에 넣는다.
  const strictness = slots
    .filter(hasRel)
    .map((t) => (/\\le|\\ge/.test(t) ? "=" : "<"))
    .sort()
    .join("");
  return `${norm < flip ? norm : flip}|${strictness}`;
}
/**
 * 발문의 «(x-K)(x-a) (부등호) 0» 에서 a 와 상관없는 근 K. a 에 두 값을 넣어 둘 다에 남는 근으로 찾는다
 * (값이 크면 근호의 범위를 넘으므로 발문에 잘 안 나오는 37, 53 을 쓴다).
 */
function fixedRootOf(t: string): number | undefined {
  if (!/a/.test(t) || !hasRel(t)) return undefined;
  const [left, right] = t.split(REL).filter((_, i) => i % 2 === 0);
  if (right?.trim() !== "0") return undefined;
  try {
    const rootsAt = (a: number) =>
      realRoots(put(E(left), "a", n(a))).map((v) => +size(v).toFixed(9));
    const [r1, r2] = [rootsAt(37), rootsAt(53)];
    const K = r1.filter((v) => v !== 37 && r2.includes(v));
    return K.length === 1 && r1.length === 2 ? K[0] : undefined;
  } catch {
    return undefined;
  }
}
/**
 * 2-2. 고정된 근의 열쇠. a 의 값에 쓰이는 것은 고정된 근 K, 발문의 길이나 개수, 답뿐이므로
 * K 를 0 으로 옮기고(평행이동) 좌우를 뒤집은 것과 견준다. 첫째 부등식의 끝은 넣지 않는다 —
 * 답에 쓰이면 답이 달라져 그것으로 갈린다.
 */
export function rootKey(slots: readonly string[], answer: string) {
  const roots = slots.map(fixedRootOf).filter((k) => k !== undefined);
  if (roots.length !== 1) return undefined;
  const K = roots[0]!;
  const counts = slots
    .filter((s) => /^\s*-?\d+(?:\/\d+)?\s*$/.test(s))
    .map(Number)
    .join(",");
  // 끝값이 포함되는지는 옮기거나 뒤집어도 그대로이다.
  const strictness = slots
    .filter(hasRel)
    .map((t) => (/\\le|\\ge/.test(t) ? "=" : "<"))
    .sort()
    .join("");
  const fmt = (xs: number[]) => xs.map((v) => +v.toFixed(6)).join(",");
  const relsOf = (t: string) =>
    [...t.matchAll(/\\le|\\ge|<|>|또는/g)].map((m) => m[0]);
  /** 옮긴 것과 뒤집은 것: 수의 목록을 K 에 견주고, 뒤집으면 부호와 차례가 바뀐다 */
  const both = (vs: number[], rels: string[]) => [
    `${fmt(vs.map((v) => v - K))}|${rels.join("")}`,
    `${fmt(vs.map((v) => K - v).reverse())}|${[...rels].reverse().join("")}`,
  ];
  // 주어진 해처럼 x 의 일차 범위로 쓴 발문의 조건은 답에 쓰인다.
  const given = slots.filter((t) => xOnly(t) && !/\^2/.test(t));
  const givenBoth = given.map((t) => both(numbersIn(t), relsOf(t)));
  const pick = (head: string, d: [string, string], extra: string[][] = []) => {
    const [s, f] = [
      [d[0], ...givenBoth.map((g) => g[0]), ...extra.map((e) => e[0])].join(
        "/",
      ),
      [d[1], ...givenBoth.map((g) => g[1]), ...extra.map((e) => e[1])].join(
        "/",
      ),
    ];
    return `${head}|${strictness}|${s < f ? s : f}`;
  };
  const bare = answer.replace(/\$/g, " ");
  const vs = numbersIn(bare);
  if (!vs.length) return undefined;
  if (/a/.test(bare)) {
    // 범위의 답: 끝값과 부등호의 차례. 이차부등식의 끝은 답과 K 가 걸친 범위 안에 들 때만 쓰인다.
    const span = [Math.min(K, ...vs), Math.max(K, ...vs)];
    const inner: number[] = [];
    for (const t of slots.filter((u) => xOnly(u) && /\^2/.test(u)))
      try {
        for (const v of endsOf(solve([t])))
          if (v > span[0] + 1e-9 && v < span[1] - 1e-9) inner.push(v);
      } catch {
        // 읽지 못하는 부등식은 열쇠에 넣지 않는다.
      }
    inner.sort((u, w) => u - w);
    return pick(counts, both(vs, relsOf(bare)) as [string, string], [
      both(inner, []),
    ]);
  }
  // 수의 답(알맞은 a 의 값이나 그 합, 정수인 해의 합): 더하는 수가 m 개이면 옮길 때 답은 mK 만큼 바뀐다.
  // 정수인 해의 합은 m 이 해의 정수의 개수라 크다 — m 을 1 ~ 3 으로만 두어 HC10230 91 · 94(합한 정수 4개)를 놓쳤다.
  return Array.from({ length: 12 }, (_, i) => i + 1)
    .map((m) => {
      const d = vs[0] - m * K;
      return pick(`${counts}|m${m}`, [
        `${+d.toFixed(6)}`,
        `${+(-d).toFixed(6)}`,
      ]);
    })
    .join(" ");
}
/** 같은 유형 안에서 겹침 열쇠가 같은 두 문항 */
export function overlapPairs(l: HighLessonSpecs): string[] {
  const seen = new Map<string, string>();
  const out: string[] = [];
  const meet = (k: string, name: string) => {
    const before = seen.get(k);
    if (before) out.push(`${l.lesson} ${before} ~ ${name} (열쇠 ${k})`);
    else seen.set(k, name);
  };
  for (const it of itemsOf(l)) {
    const name = `${it.key} #${it.no}`;
    const k0 = overlapKey(it.slots, it.answer);
    if (k0) meet(`${it.key}|${k0}`, name);
    const r0 = rootKey(it.slots, it.answer);
    // 수의 답은 m 마다 열쇠를 하나씩 둔다. 같은 m 에서 같으면 겹친다.
    if (r0) for (const k of r0.split(" ")) meet(`${it.key}|근|${k}`, name);
  }
  return out;
}

/** 3. 까닭에 적힌 a 의 일차부등식을 풀어 보기와 견준다 */
export function wrongRangeFaults(l: HighLessonSpecs): string[] {
  const out: string[] = [];
  const grid = Array.from({ length: 961 }, (_, i) => n(i - 480, 12));
  for (const it of itemsOf(l)) {
    for (const [v, why] of it.wrong) {
      const chunks = [...why.matchAll(/\$([^$]+)\$/g)]
        .map((m) => m[1])
        .filter(
          (ch) =>
            hasRel(ch) &&
            !/\^|\||\\dfrac\{[^}]*a/.test(ch) &&
            /a/.test(ch) &&
            !/[b-zA-Z]/.test(ch.replace(/\\(?:le|ge|dfrac|frac)/g, "")),
        );
      // «또는»으로 이은 보기와 까닭은 합집합이라 공통부분으로 풀면 안 된다.
      if (chunks.length < 2 || /또는/.test(String(v))) continue;
      let R: Region;
      try {
        R = solve(chunks.map((ch) => ch.replace(/a/g, "x")));
      } catch {
        continue;
      }
      const choice = String(v);
      if (/a/.test(choice)) {
        let pieces: Region[];
        try {
          pieces = choice
            .split("또는")
            .map((p) => p.replace(/\$/g, "").trim())
            .map((p) => solve([p.replace(/a/g, "x")]));
        } catch {
          continue;
        }
        const bad = grid.find(
          (g) => inside(R, g) !== pieces.some((p) => inside(p, g)),
        );
        if (bad !== undefined)
          out.push(
            `${l.lesson} ${it.key} #${it.no} 보기 ${choice}: 적힌 ${chunks.join(", ")} 의 해가 a=${size(bad).toFixed(3)} 에서 보기와 다르다 :: ${why}`,
          );
      } else if (/정수 \$a\$/.test(why) && bounded(R)) {
        const count = integers(R).length;
        if (String(count) !== choice.replace(/\$/g, ""))
          out.push(
            `${l.lesson} ${it.key} #${it.no} 보기 ${choice}: 적힌 ${chunks.join(", ")} 를 만족시키는 정수 a 는 ${count}개 :: ${why}`,
          );
      }
    }
  }
  return out;
}
