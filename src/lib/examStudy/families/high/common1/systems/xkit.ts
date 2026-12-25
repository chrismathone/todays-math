/**
 * 연립이차방정식 차시(HC10219~HC10221) 확장 판(`x19.ts` · `x20.ts` · `x21.ts`)이 함께 쓰는 «같은 연립방정식» 열쇠와
 * 오답 · 채점의 손질 도구. 공용 틀(`more.ts` · `same.ts`)은 고치지 않고 여기에 둔다.
 *
 * 열쇠의 뜻(HC10104 · HC10105 검토의 «같은 수»를 연립방정식으로 옮긴 것)
 * - 수만 든 연립방정식: 모든 해(허수 포함)의 무게중심을 원점으로 옮기고(평행이동, x를 a-x로 바꾼 것 포함), 옮긴 해의
 *   좌표가 서로소인 정수가 되게 x, y를 같은 수로 나눈 뒤(배수), x와 y를 맞바꾸고 x를 -x로 · y를 -y로 바꾼 여덟 가지
 *   가운데 가장 작은 글을 쓴다. 두 식은 저마다 상수배를 지우고 차례를 지운다. 같은 연립방정식에서 묻는 값만 다른
 *   문항, 조건과 답을 맞바꾼 문항(상수를 주고 해를 묻는 것과 해를 주고 상수를 묻는 것)은 같은 열쇠가 된다.
 * - 상수 k가 남은 연립방정식(실수인 해의 개수를 k의 범위에 따라 묻는 것 등): 옮기지 않고 x와 y의 맞바꿈 · 부호,
 *   k의 부호, 두 식의 상수배만 지운다.
 * - 활용(길이 · 속력): 답이 되는 두 수의 비를 `same.ts`의 `pair`로 쓴다.
 */
import {
  E,
  Q,
  matches,
  minus,
  pieceOf,
  plus,
  put,
  q,
  rat,
  times,
  type Sum,
} from "../../check";
import { template, type Checked, type HighCase } from "../../spec";
import { reduce } from "../equations/check";
import { solveSystem, side } from "./check";

const big = (v: bigint) => (v < BigInt(0) ? -v : v);
const gcdB = (a: bigint, b: bigint): bigint => (b ? gcdB(b, a % b) : big(a));
const lcmB = (a: bigint, b: bigint) => (a / gcdB(a, b)) * b;

/** 식의 항마다의 계수(근호가 없는 유리수 계수만). 근호가 있으면 던진다. */
function terms(f: Sum): [string, Q][] {
  const out: [string, Q][] = [];
  for (const [k, c] of reduce(f)) {
    if (c.n === BigInt(0)) continue;
    const [root, letters] = k.split("|");
    if (root !== "1") throw Error("근호가 든 계수");
    out.push([letters, c]);
  }
  return out.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
}
/** 상수배를 지운 식의 글: 서로소인 정수 계수, 가장 앞 항의 계수는 양수 */
function primitive(f: Sum): string {
  const list = terms(f);
  if (!list.length) return "0";
  const den = list.reduce((l, [, c]) => lcmB(l, c.d), BigInt(1));
  const num = list.reduce((g, [, c]) => gcdB(g, (c.n * den) / c.d), BigInt(0));
  const sign = list[0][1].n < BigInt(0) ? BigInt(-1) : BigInt(1);
  return list
    .map(([k, c]) => `${k}:${(sign * c.n * den) / c.d / num}`)
    .join(";");
}
const X = E("x");
const Y = E("y");
const U = E("u");
const V = E("v");
/** x, y를 맞바꾸고 부호를 바꾼 식(맞바꿈이 먼저). k를 주면 k의 부호도 바꾼다. */
function move(f: Sum, swap: boolean, sx: number, sy: number, sk = 1): Sum {
  let g = put(put(f, "x", U), "y", V);
  const [a, b] = swap ? [Y, X] : [X, Y];
  g = put(put(g, "u", times(a, rat(q(sx)))), "v", times(b, rat(q(sy))));
  return sk === 1 ? g : put(g, "k", times(E("k"), rat(q(-1))));
}
const EIGHT = [false, true].flatMap((swap) =>
  [1, -1].flatMap((sx) => [1, -1].map((sy) => [swap, sx, sy] as const)),
);
/** 두 식의 차례와 상수배를 지운 글 가운데 여덟(k가 있으면 열여섯) 가지에서 가장 작은 것 */
function smallest(fs: readonly Sum[], withK: boolean): string {
  const ks = withK ? [1, -1] : [1];
  return EIGHT.flatMap(([swap, sx, sy]) =>
    ks.map((sk) =>
      fs
        .map((f) => primitive(move(f, swap, sx, sy, sk)))
        .sort()
        .join("&"),
    ),
  ).sort()[0];
}
/** 값의 항마다의 계수(근호 · 허수 부분 포함) */
const parts = (z: Sum): Q[] =>
  [...reduce(z).values()].filter((c) => c.n !== BigInt(0));
/** 유리수이면 그 값 */
function rational(z: Sum): Q | undefined {
  const r = reduce(z);
  if (![...r.keys()].every((k) => k === "1|")) return undefined;
  return r.get("1|") ?? q(0);
}

/**
 * 수만 든 연립방정식(등식 두 개의 글)의 열쇠. 해를 구할 수 없거나(해가 끝없이 많음 등) 무게중심이 유리수가 아니면
 * 옮기지 않은 열쇠를 쓴다.
 */
const memo = new Map<string, string>();
export function systemKey(eqs: readonly string[]): string {
  const id = eqs.join("&");
  let out = memo.get(id);
  if (out === undefined) memo.set(id, (out = keyOfSystem(eqs)));
  return out;
}
function keyOfSystem(eqs: readonly string[]): string {
  const fs = eqs.map(side);
  try {
    const sols = solveSystem(fs[0], fs[1]);
    if (!sols.length) return `s0:${smallest(fs, false)}`;
    const k = rat(q(1, sols.length));
    let cx = rational(
      times(
        sols.reduce((s, p) => plus(s, p[0]), rat(q(0))),
        k,
      ),
    );
    let cy = rational(
      times(
        sols.reduce((s, p) => plus(s, p[1]), rat(q(0))),
        k,
      ),
    );
    if (!cx || !cy) throw Error("무게중심이 유리수가 아님");
    // 해가 한 쌍뿐이면 옮기지 않고 그 해의 좌표로 배수를 지운다(옮기면 배수를 지울 수가 없다).
    if (sols.length === 1) [cx, cy] = [q(0), q(0)];
    // 옮긴 해의 좌표의 모든 계수(근호 · 허수 부분 포함)가 서로소인 정수가 되게 나눈다.
    const cs = sols.flatMap(([x, y]) => [
      ...parts(minus(x, rat(cx))),
      ...parts(minus(y, rat(cy))),
    ]);
    const den = cs.reduce((l, c) => lcmB(l, c.d), BigInt(1));
    const num = cs.reduce((g, c) => gcdB(g, (c.n * den) / c.d), BigInt(0));
    const lam = num ? new Q(num, den) : q(1);
    const shifted = fs.map((f) =>
      put(
        put(
          put(put(f, "x", U), "y", V),
          "u",
          plus(times(X, rat(lam)), rat(cx)),
        ),
        "v",
        plus(times(Y, rat(lam)), rat(cy)),
      ),
    );
    return `s${sols.length}:${smallest(shifted, false)}`;
  } catch {
    return `s?:${smallest(fs, false)}`;
  }
}
/**
 * 검토 뒤 남긴 조건을 고정한다(HC10219~10221 독립 검토 12-24 — 겹치는 문항은 새로 채우지 않고 뺀다). `each` 와 `count`
 * 를 바꾸어, 뺀 자리에 다른 조건이 저절로 들어오지 않게 한다. 남긴 조건은 그 전 판이 고른 그대로 적는다.
 */
/** 해설과 채점 기준의 모든 글에서 `re` 에 맞는 곳을 `fn` 으로 바꾼다(`retext` 의 함수 판). */
export function retextBy(
  item: HighCase,
  re: RegExp,
  fn: (all: string, ...groups: string[]) => string,
): HighCase {
  const f = (t: string) =>
    t.replace(re, (all: string, ...g: unknown[]) =>
      fn(all, ...(g.filter((v) => typeof v === "string") as string[])),
    );
  return {
    ...item,
    steps: item.steps.map((l) =>
      typeof l === "string"
        ? f(l)
        : ([
            ...l.slice(0, 4).map((t) => f(t as string)),
            ...l.slice(4),
          ] as unknown as typeof l),
    ),
  };
}

/**
 * 검토 뒤 낼 조건을 고정한다(HC10219~10221 독립 검토 12-24 — 겹치는 문항은 새로 채우지 않고 뺀다). 유형마다 `each` 를
 * 고정표(`x19keep.ts` 등)의 조건으로, `count` 를 그 수로 바꾸어, 뺀 자리에 다른 조건이 저절로 들어오지 않게 하고 한 유형을
 * 고친 것이 뒤에 고르는 유형의 조건을 밀어내지 않게 한다. 표에 없는 유형은 던진다.
 */
type Keep = Record<string, readonly (readonly unknown[])[]>;
const rowsOf = (keep: Keep, key: string, lesson: string) => {
  const rows = keep[`${key}~2`] ?? keep[key];
  // 빈 목록은 «늘리지 않음»이다(count 0 — 고르는 단계가 건너뛴다). 표에 열쇠가 없으면 던진다.
  if (!rows) throw Error(`${lesson} ${key}: 고정표에 조건이 없습니다.`);
  return rows;
};
export function keepAll<M extends Record<string, unknown>>(
  more: M,
  keep: Keep,
  lesson: string,
): M {
  return Object.fromEntries(
    Object.entries(more).map(([k, m]) => {
      const rows = rowsOf(keep, k, lesson);
      return [k, { ...(m as object), each: () => rows, count: rows.length }];
    }),
  ) as M;
}
export function keepSpecs<S extends { key: string; more?: unknown }>(
  specs: readonly S[],
  keep: Keep,
  lesson: string,
): S[] {
  return specs.flatMap((s) => {
    if (!s.more) return [s];
    const rows = rowsOf(keep, s.key, lesson);
    // 새 구조의 표가 비면(검토 뒤 모두 뺌) 그 유형을 내지 않는다 — 공개 문항이 없어 빈 유형이 된다.
    return rows.length
      ? [
          {
            ...s,
            more: {
              ...(s.more as object),
              each: () => rows,
              count: rows.length,
            },
          },
        ]
      : [];
  });
}

/** 상수 k가 남은 연립방정식의 열쇠(옮기지 않는다). k 말고 다른 문자도 상수로 본다. */
export const familyKey = (eqs: readonly string[]): string =>
  `f:${smallest(eqs.map(side), true)}`;

/**
 * `More.same`으로 쓸 함수를 만든다. 열쇠를 만들다 던지는 조건(풀이 함수가 거절하는 조건)은 «!»로 시작하는 열쇠를
 * 돌려 고르는 단계가 버리게 한다.
 */
export const keys =
  <A extends unknown[]>(f: (...a: A) => readonly string[]) =>
  (...a: A): readonly string[] => {
    try {
      return f(...a);
    } catch (e) {
      return [`!${(e as Error).message}`];
    }
  };

/** 변조 시험(`scripts/qa/high-items/mutations.ts`)의 바꾼 글: 수 하나에 1을 더한 것, 부호 하나를 뒤집은 것 */
function changed(slot: string): string[] {
  const numbers = [...slot.matchAll(/(?<![\d.^])\d+/g)].map(
    (m) =>
      slot.slice(0, m.index) +
      String(Number(m[0]) + 1) +
      slot.slice(m.index + m[0].length),
  );
  const signs = [...slot.matchAll(/(?<=[\w)}])[+-]/g)].map(
    (m) =>
      slot.slice(0, m.index) +
      (m[0] === "+" ? "-" : "+") +
      slot.slice(m.index + 1),
  );
  return [...numbers, ...signs];
}
type Drafted = {
  slots: readonly unknown[];
  form?: number;
  answer: string;
  steps: readonly (string | readonly string[])[];
};
/**
 * 고르는 단계에서 쓰는 변조 검사(`More.audit`). 발문의 수나 부호를 하나 바꾸어도 검산이 같은 답과 해설의 중간값을
 * 내면 «그 조건이 답에 닿지 않는다»이므로 그 조건을 버린다. 확장 시험의 변조 시험이 늦게 잡던 것(상수의 두 값이
 * 부호만 다름, 답이 계수 하나와 상관없음)을 미리 거른다. 객관식은 보기 없이 검산한다.
 */
export function steady(spec: {
  make: unknown;
  check: unknown;
  prompt: string | readonly string[];
}) {
  // `.map(template)` 은 번호를 둘째 인자(signed)로 넘겼다 — 형 검사만 맞추고 동작은 그대로 둔다(둘째 틀부터 signed).
  const forms = (
    typeof spec.prompt === "string" ? [spec.prompt] : spec.prompt
  ).map((p, i) => template(p, i > 0));
  const make = spec.make as (...a: unknown[]) => Drafted;
  const check = spec.check as (
    slots: readonly string[],
    form: number,
    choices: readonly string[],
  ) => Checked;
  return (...args: unknown[]): string | false => {
    let item: Drafted;
    try {
      item = make(...args);
    } catch {
      return false;
    }
    const form = item.form ?? 0;
    const slots = item.slots.map(String);
    const solution = item.steps
      .map((s) => (typeof s === "string" ? s : s[0]))
      .join("\n");
    for (let i = 0; i < slots.length; i++)
      for (const next of changed(slots[i])) {
        let read: string[] | undefined;
        try {
          read = forms[form].read(
            forms[form].print(slots.map((v, j) => (i === j ? next : v))),
          );
        } catch {
          continue;
        }
        if (!read) continue;
        try {
          const r = check(read, form, []);
          if (
            matches(item.answer, r.answer) &&
            r.facts.flat().every((x) => pieceOf(solution, x))
          )
            return `변조를 통과시킴: ${slots[i]} → ${next}`;
        } catch {
          continue;
        }
      }
    return false;
  };
}

/**
 * 객관식 보기 다섯이 모두 정수일 때, 부호만 다른 보기의 짝이 «정답과 그 부호를 바꾼 값» 하나뿐이면 버린다(`More.audit`
 * — 확장 시험 «HC10104 d77aaeef4 재검토 5»와 같은 규칙. 짝이 그것뿐이면 정답이 드러난다).
 */
export function lonePair(spec: { make: unknown }) {
  const make = spec.make as (...a: unknown[]) => {
    answer: string;
    wrong?: readonly (readonly [unknown, string])[];
  };
  return (...args: unknown[]): string | false => {
    let item;
    try {
      item = make(...args);
    } catch {
      return false;
    }
    const vals = [item.answer, ...(item.wrong ?? []).map(([w]) => String(w))]
      .map((t) => t.replaceAll("$", "").trim())
      .map((t) => (/^-?\d+$/.test(t) ? Number(t) : NaN));
    if (vals.length !== 5 || vals.some((v) => Number.isNaN(v))) return false;
    const a = vals[0];
    const pairs = vals.filter((v) => v > 0 && vals.includes(-v)).length;
    return (
      a !== 0 &&
      vals.includes(-a) &&
      pairs < 2 &&
      "부호만 다른 짝이 정답과 그 부호를 바꾼 값뿐"
    );
  };
}

type Made = { slots: readonly unknown[] };
/**
 * 공개한 유형의 풀이 함수가 낸 발문의 식(slots)으로 열쇠를 만든다(HC10220 · HC10221). `eqs`는 slots에서 등식 둘을
 * 고르고(기본은 앞의 둘), `family`이면 상수가 남은 식으로 보아 `familyKey`를 쓴다. 풀이 함수가 거절하면 «!» 열쇠.
 */
export function slotKey(
  spec: { make: unknown },
  eqs: (slots: readonly unknown[]) => readonly string[] = (s) => [
    String(s[0]),
    String(s[1]),
  ],
  family = false,
) {
  const make = spec.make as (...a: unknown[]) => Made;
  return keys((...args: unknown[]) => {
    const e = eqs(make(...args).slots);
    return [family ? familyKey(e) : systemKey(e)];
  });
}
