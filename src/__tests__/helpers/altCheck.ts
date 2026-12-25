/**
 * 서술형 채점 «다른 풀이»를 그 풀이대로 다시 해 본다 — 글자만 읽는다(만든 코드의 변수는 쓰지 않는다).
 *   ① 근 — «E 의 두 근 r, s» · «그래프가 x축과 a, b 에서 만나는» · «그래프와 직선 L 이 a, b 에서 만나는»은
 *      그 수를 넣어 식이 0(두 식이 같음)인지 본다.
 *   ② 거리 — «x 와 c 사이의 거리가 r 보다 큰(이하인) 점을 찾아 S»는 |x − c| 와 r 을 견주어 S 와 같은 집합인지 본다.
 *   ③ 결론 — 다른 풀이가 끝에 적은 범위가 같은 채점 줄의 만점 줄이 적은 범위와 같은 집합인지 1/8 걸음으로 훑는다.
 * 읽지 못하는 식은 건너뛴다(해 본 수 `did` 에 넣지 않는다).
 */
import { latexValue } from "./latexValue";

export const ANY_ALT = "같은 뜻을 나타내는 다른 수학적 표현";

const REL = /\\le(?:q)?(?!ft)|\\ge(?:q)?|<|>|=/g;
const hasRel = (t: string) => {
  REL.lastIndex = 0;
  const r = REL.test(t);
  REL.lastIndex = 0;
  return r;
};

/** `a\le x<b` 같은 사슬이 참인가 */
function chain(tex: string, env: Record<string, number>): boolean {
  const rels = [...tex.matchAll(REL)];
  if (!rels.length) throw new Error(`관계 없음: ${tex}`);
  const parts: string[] = [];
  let at = 0;
  for (const m of rels) {
    parts.push(tex.slice(at, m.index));
    at = m.index! + m[0].length;
  }
  parts.push(tex.slice(at));
  const v = parts.map((p) => latexValue(p, env));
  return rels.every((m, i) => {
    const l = v[i]!;
    const r = v[i + 1]!;
    const eq = Math.abs(l - r) <= 1e-9 * Math.max(1, Math.abs(l));
    const op = m[0];
    if (op === "=") return eq;
    if (op === "<") return !eq && l < r;
    if (op === ">") return !eq && l > r;
    if (op.startsWith("\\le")) return eq || l < r;
    return eq || l > r;
  });
}

/** 한 글자 변수의 범위 «$…$ 또는 $…$» */
export type Range = { v: string; holds: (x: number) => boolean; tex: string };
function rangeOf(chunks: string[]): Range | null {
  const vs = new Set<string>();
  for (const c of chunks) {
    if (!hasRel(c) || /=/.test(c.replace(/\\[lg]eq?/g, ""))) return null;
    const letters = c.replace(/\\[a-zA-Z]+/g, "").match(/[a-zA-Z]/g) ?? [];
    if (new Set(letters).size !== 1) return null;
    vs.add(letters[0]!);
  }
  if (vs.size !== 1) return null;
  const v = [...vs][0]!;
  try {
    for (const c of chunks) chain(c, { [v]: 0.123 });
  } catch {
    return null;
  }
  return {
    v,
    tex: chunks.join(" 또는 "),
    holds: (x) => chunks.some((c) => chain(c, { [v]: x })),
  };
}

/** 글의 끝에 가까운 «$…$( 또는 $…$)» 범위 */
export function lastRange(text: string): Range | null {
  const re = /\$([^$]+)\$(?:\s*또는\s*\$([^$]+)\$)?/g;
  let best: Range | null = null;
  for (const m of text.matchAll(re)) {
    const r = rangeOf([m[1]!, ...(m[2] ? [m[2]] : [])]);
    if (r) best = r;
  }
  return best;
}

const GRID = Array.from({ length: 1601 }, (_, i) => -100 + i / 8);
export function sameSet(a: Range, b: Range): string | null {
  if (a.v !== b.v) return `변수가 다름 ${a.tex} / ${b.tex}`;
  for (const x of GRID)
    if (a.holds(x) !== b.holds(x)) return `${x} 에서 갈림: ${a.tex} / ${b.tex}`;
  return null;
}

const safe = <T>(f: () => T): T | undefined => {
  try {
    return f();
  } catch {
    return undefined;
  }
};
const val = (t: string) => latexValue(t.replace(/^[a-z]\s*=\s*/, ""));
/** `y=F` · `F=0` · `F` → x 의 함수(다른 문자가 있으면 undefined) */
const fn = (t: string) => {
  const body = t.replace(/^y\s*=\s*/, "").replace(/=\s*0$/, "");
  if (safe(() => latexValue(body, { x: 0.37 })) === undefined) return undefined;
  return (x: number) => latexValue(body, { x });
};

/** 다른 풀이 하나를 해 본다 — 해 본 것의 수와 틀린 것 */
export function tryAlt(
  alt: string,
  expected: string,
): { did: number; bad: string[] } {
  const bad: string[] = [];
  let did = 0;
  // ① 근
  for (const m of alt.matchAll(
    /\$([^$]+)\$(?:의 두 근|의 그래프가 \$x\$축과) \$([^$]+)\$, \$([^$]+)\$/g,
  )) {
    const F = fn(m[1]!);
    if (!F) continue;
    for (const r of [m[2]!, m[3]!]) {
      const x = safe(() => val(r));
      if (x === undefined) continue;
      did += 1;
      if (Math.abs(F(x)) > 1e-7) bad.push(`근 아님 ${r}: ${m[1]}`);
    }
  }
  for (const m of alt.matchAll(
    /\$([^$]+)\$의 그래프와 직선 \$([^$]+)\$(?:이|가) \$([^$]+)\$, \$([^$]+)\$에서 만나/g,
  )) {
    const F = fn(m[1]!);
    const L = fn(m[2]!);
    if (!F || !L) continue;
    for (const r of [m[3]!, m[4]!]) {
      const x = safe(() => val(r));
      if (x === undefined) continue;
      did += 1;
      if (Math.abs(F(x) - L(x)) > 1e-7)
        bad.push(`만나지 않음 ${r}: ${m[1]} / ${m[2]}`);
    }
  }
  // ② 거리
  const d =
    /\$x\$와 \$([^$]+)\$ 사이의 거리가 \$([^$]+)\$(보다 큰|보다 작은|이하인|이상인) 점을 찾아 (.*)$/.exec(
      alt,
    );
  const c = d ? safe(() => val(d[1]!)) : undefined;
  const r = d ? safe(() => val(d[2]!)) : undefined;
  if (d && c !== undefined && r !== undefined) {
    const op = d[3]!;
    const want: Range = {
      v: "x",
      tex: `|x-${c}| ${op} ${r}`,
      holds: (x) => {
        const t = Math.abs(x - c);
        return op === "보다 큰"
          ? t > r
          : op === "보다 작은"
            ? t < r
            : op === "이하인"
              ? t <= r
              : t >= r;
      },
    };
    did += 1;
    const got = lastRange(d[4]!);
    const e = got ? sameSet(got, want) : "범위를 못 읽음";
    if (e) bad.push(`거리: ${e}`);
  }
  // ③ 결론이 만점 줄과 같은가
  const a = lastRange(alt);
  const b = lastRange(expected);
  if (a && b && a.v === b.v) {
    did += 1;
    const e = sameSet(a, b);
    if (e) bad.push(`결론: ${e}`);
  }
  return { did, bad };
}
