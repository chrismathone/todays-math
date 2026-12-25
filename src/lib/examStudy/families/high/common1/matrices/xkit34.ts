/**
 * 행렬 확장 판(HC10403 · HC10404)이 함께 쓰는 도구. 공용 틀(`more.ts`)은 고치지 않고 여기에 더한다.
 *
 * 0da39d001 에서는 `xkit.ts` 였다. 같은 이름의 파일에 HC10401 · HC10402 의 도구(`xkit.ts`)가 먼저 공개돼 있어
 * 이름만 바꾸어 옮겼다(글은 그대로 — 2026-12-25 마지막 공개 묶음).
 *
 * - «같은 수» 열쇠: 이 차시들의 문항이 다루는 것은 행렬 하나(거듭제곱)나 행렬 둘(곱)이다. 실수배(부호 포함),
 *   전치(행과 열을 맞바꿈), 성분을 맞바꿈(같은 차례로 행과 열을 함께 맞바꿈), 대각선 밖 성분의 부호를 함께 바꿈
 *   (x→-x에 해당)을 합친 모든 꼴 가운데 가장 작은 글을 쓴다. 묻는 성분이나 묻는 값은 열쇠에 넣지 않으므로
 *   «묻는 값만 다른 문항», «조건과 답을 맞바꾼 문항»이 같은 열쇠가 된다.
 * - 후보의 차례: 난수를 쓰지 않고 지문(sha256)으로 정한다(`grid.ts`의 `spread`와 같은 생각).
 */
import { sha256 } from "../../../../identity";
import { vague } from "../../more";
import type { HighCase, HighSpec, Wrong } from "../../spec";
import { ROWS, type M } from "./kit";

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));

/* ── 후보 ─────────────────────────────────────────────────────────────── */

export const span = (a: number, b: number) =>
  Array.from({ length: b - a + 1 }, (_, i) => a + i);
export const nonzero = (k: number) => span(-k, k).filter((v) => v !== 0);
/**
 * 축마다의 값에서 하나씩 고른 후보 n개. k번째 후보는 `salt`와 k의 지문으로 정하므로 언제나 같다.
 * 같은 후보가 두 번 나오면 한 번만 둔다.
 */
export function draw(
  salt: string,
  n: number,
  ...axes: readonly (readonly number[])[]
): number[][] {
  const out: number[][] = [];
  const seen = new Set<string>();
  for (let k = 0; out.length < n && k < n * 4; k++) {
    const h = sha256([salt, k]);
    const pick = axes.map((axis, i) => {
      const v = parseInt(h.slice((i * 6) % 56, ((i * 6) % 56) + 8), 16);
      return axis[(v + i * 7919) % axis.length];
    });
    const key = JSON.stringify(pick);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(pick);
  }
  return out;
}
/** 2×2 행렬 */
export const m2 = (a: number, b: number, c: number, d: number): number[][] => [
  [a, b],
  [c, d],
];

/* ── «같은 수» 열쇠 ─────────────────────────────────────────────────────── */

const T = (m: M): number[][] => m[0].map((_, j) => m.map((r) => r[j]));
const PERMS: Record<number, number[][]> = {
  1: [[0]],
  2: [
    [0, 1],
    [1, 0],
  ],
  3: [
    [0, 1, 2],
    [0, 2, 1],
    [1, 0, 2],
    [1, 2, 0],
    [2, 0, 1],
    [2, 1, 0],
  ],
};
/** 실수배를 지운 행렬의 글: 성분의 최대공약수로 나누고 처음 0이 아닌 성분을 양수로 */
export function scaled(m: M): string {
  const flat = m.flat();
  const g = flat.reduce((a, v) => gcd(a, v), 0) || 1;
  const first = flat.find((v) => v !== 0) ?? 1;
  const u = Math.sign(first) * g;
  return `${m.length}x${m[0].length}:${flat.map((v) => v / u + 0).join(",")}`;
}
const rows = (m: M, p: readonly number[]) => p.map((i) => [...m[i]]);
const cols = (m: M, q: readonly number[]) => m.map((r) => q.map((j) => r[j]));
const least = (list: readonly string[]) => [...list].sort()[0];

/**
 * 거듭제곱을 다루는 정사각행렬 하나의 열쇠. 같은 차례로 행과 열을 맞바꾼 것(PAP), 전치, 대각선 밖 성분의 부호를
 * 함께 바꾼 것(DAD, D는 대각선에 ±1), 실수배를 같은 것으로 본다. 이런 꼴끼리는 거듭제곱도 같은 꼴로 옮겨진다.
 */
export function squareKey(m: M): string {
  const n = m.length;
  if (n !== m[0].length) throw Error("정사각행렬이 아닙니다.");
  const signs =
    n === 2
      ? [
          [1, 1],
          [1, -1],
        ]
      : [
          [1, 1, 1],
          [1, -1, 1],
          [1, 1, -1],
          [1, -1, -1],
        ];
  const out: string[] = [];
  for (const p of PERMS[n])
    for (const t of [m, T(m)])
      for (const d of signs) {
        const q = cols(rows(t, p), p).map((r, i) =>
          r.map((v, j) => v * d[i] * d[j]),
        );
        out.push(scaled(q));
      }
  return `S:${least(out)}`;
}
/**
 * 2×2 행렬의 «대각선 밖 배수» 열쇠(HC10403 · 10404 재검토 4). 대각선 두 성분과 대각선 밖 두 성분의 곱, 대각선 밖에서
 * 0이 아닌 성분의 수만 남긴다 — (a, b; c, d)와 (a, tb; c/t, d)는 거듭제곱의 대각선 성분이 같고 대각선 밖 성분은 t배,
 * 1/t배가 되어, 묻는 성분이 대각선 밖이면 답이 배수, 대각선 위면 답이 같다. 전치, 같은 차례의 맞바꿈(a↔d), 전체의
 * 부호를 지운다. 실수배는 지우지 않는다(대각선이 같은 꼴 (d, b; 0, d)가 모두 하나로 묶이지 않게). `squareKey`와 함께 쓴다.
 * 3×3 행렬은 `squareKey`와 같다.
 */
export function diagKey(m: M): string {
  if (m.length !== 2) return squareKey(m);
  const [[a, b], [c, d]] = m;
  const nz = (b !== 0 ? 1 : 0) + (c !== 0 ? 1 : 0);
  const out = [
    [a, d],
    [d, a],
    [-a, -d],
    [-d, -a],
  ].map(([x, y]) => `${x + 0},${y + 0},${b * c + 0},${nz}`);
  return `Q:${least(out)}`;
}
/** 거듭제곱을 다루는 2×2 행렬 하나의 두 열쇠(`squareKey`, `diagKey`). 앞에 붙이는 글이 있으면 둘 다에 붙인다. */
export const squareKeys = (m: M, tag = ""): string[] => [
  `${tag}${squareKey(m)}`,
  `${tag}${diagKey(m)}`,
];
/**
 * 곱 AB를 다루는 두 행렬의 열쇠. A의 행끼리, B의 열끼리, A의 열과 B의 행을 함께 맞바꾼 것, 전치하여 순서를
 * 바꾼 것(BᵀAᵀ), 두 행렬 각각의 실수배를 같은 것으로 본다. 곱의 성분이 자리만 바뀌거나 같은 배가 되는 꼴이다.
 */
export function pairKey(a: M, b: M): string {
  const one = (x: M, y: M) => {
    const out: string[] = [];
    for (const p of PERMS[x.length])
      for (const q of PERMS[x[0].length])
        for (const r of PERMS[y[0].length]) {
          const xx = cols(rows(x, p), q);
          const yy = cols(rows(y, q), r);
          out.push(`${scaled(xx)}|${scaled(yy)}`);
        }
    return least(out);
  };
  return `P:${least([one(a, b), one(T(b), T(a))])}`;
}
/** 행렬 하나를 표로만 쓰는 문항의 열쇠(행끼리 · 열끼리 맞바꿈, 전치, 실수배) */
export function tableKey(m: M): string {
  const out: string[] = [];
  for (const t of [m, T(m)])
    for (const p of PERMS[t.length])
      for (const q of PERMS[t[0].length]) out.push(scaled(cols(rows(t, p), q)));
  return `G:${least(out)}`;
}

/* ── 오답의 검산 ───────────────────────────────────────────────────────── */

/**
 * 객관식의 보기로 나가는 오답 넷이 모두 `expect`(설명 → 그 잘못대로 다시 계산한 값)와 맞는지 본다. 맞지 않거나
 * 설명을 계산으로 확인하지 못했거나 오류의 값이 정답과 같으면 그 까닭.
 */
export function mismatch(
  item: HighCase,
  expect: (because: string) => number | string | undefined,
): string | false {
  const ws = (item.wrong ?? []).filter((w) => !vague(w[1])).slice(0, 4);
  if (ws.length < 4) return "서로 다른 오답이 넷이 아님";
  const read = (v: Wrong[0] | string) =>
    String(v).replace(/\$/g, "").replace(/\s+/g, "");
  for (const [v, why] of ws) {
    const want = expect(why);
    if (want === undefined) return `설명을 계산으로 확인하지 못한 오답: ${why}`;
    if (read(String(want)) !== read(v))
      return `«${why}»대로 하면 ${want}인데 보기는 ${v}`;
    if (read(String(want)) === read(item.answer))
      return `«${why}»의 값이 정답과 같음`;
  }
  return false;
}
/**
 * 발문의 수 하나를 1 키우거나 부호 하나를 바꾼 조건(`scripts/qa/high-items/mutations.ts`의 `changed`와 같은 규칙).
 * 변조 시험이 거는 바꿈을 고를 때 미리 걸어 본다.
 */
export function changed(slot: string): string[] {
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
/**
 * 공개한 유형의 조건 하나에서, 발문의 수나 부호를 하나 바꾸어도 검산의 답이 그대로인 바꿈이 있으면 그 까닭.
 * 저작이 «답에 닿지 않는다»고 밝힌 자리(`idle`)는 보지 않는다. 그런 조건은 그 수가 답에 쓰이지 않는다.
 */
export function steady(s: HighSpec, args: readonly unknown[]): string | false {
  let item: HighCase;
  try {
    item = s.make(...args);
  } catch {
    return false;
  }
  const slots = item.slots.map(String);
  const form = item.form ?? 0;
  // 객관식은 정답과 앞의 오답 넷을 보기로 넘긴다(차례는 바꾸지 않으므로 같은 보기를 고르면 같은 번호다).
  const choices =
    s.format === "객관식"
      ? [item.answer, ...(item.wrong ?? []).slice(0, 4).map((w) => w[0])].map(
          String,
        )
      : [];
  // 행렬 차시의 유형은 그림이 없어 그림에서 읽는 값이 비어 있다.
  const read = (list: string[]) =>
    String(
      s.check(list, form, choices, {} as Parameters<HighSpec["check"]>[3])
        .answer,
    ).replace(/\s/g, "");
  let base: string;
  try {
    base = read(slots);
  } catch {
    return false;
  }
  for (const [i, slot] of slots.entries()) {
    if (s.idle?.slots.includes(i)) continue;
    for (const next of changed(slot)) {
      try {
        if (read(slots.map((v, j) => (i === j ? next : v))) === base)
          return `${slot} → ${next}에도 답이 같음`;
      } catch {
        /* 읽을 수 없는 발문은 검산이 거절한 것이다. */
      }
    }
  }
  return false;
}
/* ── 채점 줄 손질(늘린 판의 `patch`) ─────────────────────────────────────── */

type Line = HighCase["steps"][number];
type Mark = Exclude<Line, string>;
const isMark = (l: Line): l is Mark => typeof l !== "string";
/**
 * 공개한 판의 채점 줄의 글만 바꾼다. 값(다른 풀이 · 오류의 값)은 공개한 판의 `row`가 이미 계산으로 견주었으므로,
 * 글을 바꿀 때도 그 뜻(다른 풀이는 정답, 오류는 정답이 아님)이 그대로인 바꿈만 쓴다. 바꾼 줄도 `ROWS`에 둔다.
 */
export function remark(
  m: Mark,
  change: Partial<Record<"full" | "partial" | "alternative" | "error", string>>,
): Mark {
  const out = [
    change.full ?? m[0],
    change.partial ?? m[1],
    change.alternative ?? m[2],
    change.error ?? m[3],
    ...m.slice(4),
  ] as unknown as Mark;
  if (out[0] === out[1]) throw Error("부분 점수가 만점과 같습니다.");
  ROWS.add(out);
  return out;
}
/** 해설의 채점 줄(서술형의 배열인 줄)의 차례 */
export const marks = (item: HighCase) =>
  item.steps.flatMap((l, i) => (isMark(l) ? [i] : []));
export { isMark };

/** 정답 번호가 한쪽으로 몰리지 않게 조건마다 정한 0~4 */
export const seatOf = (args: readonly unknown[]): number => {
  let h = 0;
  for (const c of JSON.stringify(args)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % 5;
};
