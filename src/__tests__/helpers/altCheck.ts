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
export type Range = {
  v: string;
  holds: (x: number) => boolean;
  tex: string;
  /** «또는»으로 이은 범위의 두 조각 */
  parts?: Range[];
};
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
  /** 문항의 발문 · 해설 · 다른 채점 줄 — 문자의 값을 찾는 데만 쓴다 */
  context = "",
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
  // ③ 다른 풀이가 적은 셈 — `A=B(=C…)` 를 다시 셈한다. 문항이 한 값으로 정한 문자(`k=5` · `\alpha=-5`)는 넣고,
  //    모든 변이 x 를 품으면 항등식으로 보아 여러 x 에서 견준다. 한 변에 x 가 없는 방정식은 건너뛴다.
  const bind = bindings(`${context}\n${expected}\n${alt}`);
  const ctxBind = bindings(`${context}\n${expected}`);
  for (const m of alt.matchAll(/\$([^$]+)\$/g)) {
    const t = put(m[1]!, bind);
    if (!t.includes("=") || /\\[lg]e|<|>|\\pm|\\cdots|i(?![a-z])/.test(t))
      continue;
    const parts = t.split("=");
    if (parts.length < 2) continue;
    const free = new Set(
      (t.replace(/\\[a-zA-Z]+/g, "").match(/[a-zA-Z]/g) ?? []).filter(
        (c) => !(c in bind.single),
      ),
    );
    // 문자가 남은 변은 빼고 셈할 수 있는 변끼리 견준다(`\alpha^2+\beta^2=2^2+7=11`)
    const hasFree = (p: string) =>
      (p.replace(/\\[a-zA-Z]+/g, "").match(/[a-zA-Z]/g) ?? []).some(
        (c) => !(c in bind.single),
      ) || /\\(alpha|beta|gamma)/.test(p);
    const plain = parts
      .filter((p) => !hasFree(p))
      .map((p) => safe(() => latexValue(p, bind.single)))
      .filter((p): p is number => p !== undefined);
    if (plain.length >= 2 && (free.size > 0 || plain.length === parts.length)) {
      did += 1;
      const v0 = plain[0]!;
      if (
        plain.some((p) => Math.abs(p - v0) > 1e-7 * Math.max(1, Math.abs(v0)))
      )
        bad.push(`셈이 틀림: ${m[1]}`);
      continue;
    }
    // `$a=12$` — 문항(발문 · 해설 · 만점 줄)이 한 값으로 정한 문자를 다른 값으로 적었나
    const one = /^\s*(\\alpha|\\beta|\\gamma|[a-wzA-Z])\s*=\s*([^=]+)$/.exec(
      m[1]!,
    );
    if (one) {
      const known = ctxBind.single[one[1]!] ?? ctxBind.greek[one[1]!];
      const v = safe(() => latexValue(one[2]!));
      if (known !== undefined && v !== undefined) {
        did += 1;
        if (Math.abs(known - v) > 1e-7 * Math.max(1, Math.abs(known)))
          bad.push(`값이 다름: ${m[1]} (문항은 ${known})`);
        continue;
      }
    }
    if (free.size === 0) {
      const vs = parts.map((p) => safe(() => latexValue(p, bind.single)));
      if (vs.some((p) => p === undefined)) continue;
      did += 1;
      const v0 = vs[0]!;
      if (vs.some((p) => Math.abs(p! - v0) > 1e-7 * Math.max(1, Math.abs(v0))))
        bad.push(`셈이 틀림: ${m[1]}`);
    } else if (
      free.size === 1 &&
      free.has("x") &&
      parts.every((p) => /x/.test(p.replace(/\\[a-zA-Z]+/g, "")))
    ) {
      const at = [-2.5, -1, 0.5, 1.75, 3.2];
      const rows = at.map((x) =>
        parts.map((p) => safe(() => latexValue(p, { ...bind.single, x }))),
      );
      if (rows.some((r) => r.some((v) => v === undefined))) continue;
      did += 1;
      if (
        rows.some((r) =>
          r.some(
            (v) => Math.abs(v! - r[0]!) > 1e-6 * Math.max(1, Math.abs(r[0]!)),
          ),
        )
      )
        bad.push(`항등식이 아님: ${m[1]}`);
    }
  }
  // «$A$를 전개하면 $B$» · «$P$를 $D$로 나누면 몫이 $Q$»
  for (const m of alt.matchAll(/\$([^$]+)\$[을를] 전개하면 \$([^$]+)\$/g)) {
    const A = put(m[1]!, bind);
    const B = put(m[2]!, bind).split("=")[0]!;
    const ok = identity(A, B, bind.single);
    if (ok === undefined) continue;
    did += 1;
    if (!ok) bad.push(`전개가 틀림: ${m[1]} → ${m[2]}`);
  }
  for (const m of alt.matchAll(
    /\$([^$]+)\$[을를] \$([^$]+)\$(?:으로|로) 나누면 몫이 \$([^$]+)\$/g,
  )) {
    const ok = identity(
      put(m[1]!, bind),
      `(${put(m[2]!, bind)})(${put(m[3]!, bind)})`,
      bind.single,
    );
    if (ok === undefined) continue;
    did += 1;
    if (!ok) bad.push(`나눗셈이 틀림: ${m[1]} ÷ ${m[2]} = ${m[3]}`);
  }
  // ④ 결론 — 다른 풀이의 범위가 만점 줄의 범위(하나 또는 모두의 공통부분)와 같은 집합인가.
  //    맞는 짝을 못 찾으면 «틀림»이 아니라 해 보지 못한 것으로 둔다(중간 범위를 적은 다른 풀이가 많다).
  //    다른 풀이가 적은 범위는 하나하나가 만점 줄 · 해설이 적은 어떤 범위(또는 만점 줄 범위의 공통부분)와 같아야
  //    한다 — 다른 풀이도 같은 중간 범위를 지난다. 하나라도 짝이 없으면 틀림이다.
  const as = ranges(alt);
  const bs = ranges(expected);
  const known = [...bs, ...ranges(context)];
  if (as.length && known.length) {
    for (const v of new Set(as.map((r) => r.v))) {
      const A = as.filter((r) => r.v === v);
      const B = bs.filter((r) => r.v === v);
      const K = known.filter((r) => r.v === v);
      if (!K.length) continue;
      // 짝이 될 수 있는 것: 적힌 범위 · 그 조각(«또는»의 한쪽) · 여집합(«두 근 사이» ↔ «두 근 바깥»)
      const pieces = K.flatMap((r) => r.parts ?? []);
      const base = [...K, ...pieces, ...ranges(context, true)].filter(
        (r) => r.v === v,
      );
      const cands = [
        ...base,
        ...base.map(not),
        ...(B.length > 1 ? [meet(B)] : []),
      ];
      const direct = (a: Range) => cands.some((b) => !sameSet(a, b));
      // 아는 범위를 다른 풀이가 함께 적은 범위(짝이 있는 것)로 잘라 낸 것도 짝이 있다 — «첫째 부등식의 해 가운데
      // $x<0$인 쪽 $-7<x<0$» (HC10230 given-solution 기준 2 의 다른 풀이).
      const fits = (a: Range) =>
        direct(a) ||
        A.some(
          (c) =>
            c !== a && direct(c) && base.some((b) => !sameSet(a, meet([b, c]))),
        );
      const lone = A.filter((a) => !fits(a));
      did += 1;
      if (lone.length && !(A.length > 1 && fits(meet(A))))
        bad.push(`범위의 짝이 없음: ${lone.map((a) => a.tex).join(" · ")}`);
    }
  }
  return { did, bad };
}

type Bind = { single: Record<string, number>; greek: Record<string, number> };
/** 글에서 한 값으로만 정해진 문자 — `$k=5$` · `$\alpha=-5$`(두 값 이상이 적힌 문자는 뺀다) */
function bindings(text: string): Bind {
  const seen = new Map<string, Set<number>>();
  for (const m of text.matchAll(
    /(?:\$|,\s*|\\quad\s*)(\\[a-z]+|[a-zA-Z])\s*=\s*([^$=,]+?)(?=\$|,)/g,
  )) {
    const name = m[1]!;
    if (name === "x" || name === "y" || name === "D") continue;
    if (name.startsWith("\\") && !/^\\(alpha|beta|gamma)$/.test(name)) continue;
    const rhs = m[2]!.trim();
    if (
      /[a-zA-Z]/.test(rhs.replace(/\\(dfrac|frac|sqrt|left|right|times)/g, ""))
    )
      continue;
    const v = safe(() => latexValue(rhs));
    if (v === undefined) continue;
    seen.set(
      name,
      (seen.get(name) ?? new Set()).add(Math.round(v * 1e9) / 1e9),
    );
  }
  const out: Bind = { single: {}, greek: {} };
  for (const [k, vs] of seen) {
    if (vs.size !== 1) continue;
    const v = [...vs][0]!;
    if (k.startsWith("\\")) out.greek[k] = v;
    else out.single[k] = v;
  }
  return out;
}
/** 그리스 문자는 값으로 바꿔 쓴다(읽는 함수가 한 글자 문자만 안다) */
const put = (t: string, b: Bind) =>
  t.replace(/\\(alpha|beta|gamma)(?![a-z])/g, (g) =>
    g in b.greek ? `(${b.greek[g]})` : g,
  );
/** 두 식이 x 의 항등식인가(읽을 수 없으면 undefined) */
function identity(
  A: string,
  B: string,
  env: Record<string, number>,
): boolean | undefined {
  const at = [-2.5, -1, 0.5, 1.75, 3.2];
  const a = at.map((x) => safe(() => latexValue(A, { ...env, x })));
  const b = at.map((x) => safe(() => latexValue(B, { ...env, x })));
  if ([...a, ...b].some((v) => v === undefined)) return undefined;
  return a.every(
    (v, i) => Math.abs(v! - b[i]!) <= 1e-6 * Math.max(1, Math.abs(v!)),
  );
}

/** 글에 적힌 범위 모두. `points` 면 `$k=0$` 같은 한 점도 범위로 읽는다 */
function ranges(text: string, points = false): Range[] {
  const re = /\$([^$]+)\$(?:\s*또는\s*\$([^$]+)\$)?/g;
  const out: Range[] = [];
  for (const m of text.matchAll(re)) {
    if (points && !m[2]) {
      const p = /^\s*([a-z])\s*=\s*([^=]+)$/.exec(m[1]!);
      const v = p && p[1] !== "x" ? safe(() => latexValue(p[2]!)) : undefined;
      if (p && v !== undefined)
        out.push({
          v: p[1]!,
          tex: m[1]!,
          holds: (x) => Math.abs(x - v) < 1e-9,
        });
      continue;
    }
    const r = rangeOf([m[1]!, ...(m[2] ? [m[2]] : [])]);
    if (!r) continue;
    if (m[2]) r.parts = [rangeOf([m[1]!])!, rangeOf([m[2]])!].filter(Boolean);
    out.push(r);
  }
  return out;
}
const not = (r: Range): Range => ({
  v: r.v,
  tex: `¬(${r.tex})`,
  holds: (x) => !r.holds(x),
});
/** 공통부분 */
const meet = (rs: Range[]): Range => ({
  v: rs[0]!.v,
  tex: rs.map((r) => r.tex).join(" ∧ "),
  holds: (x) => rs.every((r) => r.holds(x)),
});
