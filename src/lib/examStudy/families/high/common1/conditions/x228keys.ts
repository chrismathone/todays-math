/**
 * HC10228 확장 판의 «같은 문항» 열쇠(2026-12-24 독립 검토 — 공통 결정 가).
 *
 * 발문의 이차식 하나에 문자 하나(k 또는 a)가 든 유형은 아래를 모두 같은 문항으로 본다.
 * - 식 전체의 배수(음수를 곱하면 부등호의 방향을 바꾼다), 등호만 다른 것
 * - x의 부호를 바꾸거나 옮긴 것(x→±x+u, |u|≤12)
 * - 문자의 일차 치환(k→αk+β — k→k+2, k→−k, k→3k 꼴)
 * - 조건이 같고 묻는 값만 다른 것: «모든 실수 x에서 성립», «해가 없다», «해를 가진다»를 한 꼴(모든 x에서 성립)로
 *   옮겨 견준다(뒤의 둘은 부등호를 뒤집는다).
 * 열쇠는 옮긴 것마다 하나씩 여럿을 돌려주고, 두 문항의 열쇠가 하나라도 겹치면 같은 문항이다(`More.same`).
 */
import { E, q, type Q, type Sum } from "../../check";

/** x^i k^j 의 계수. 열쇠는 "i,j" */
type Poly = Map<string, Q>;
const ZERO = q(0);

function poly(s: Sum, letter: string): Poly | null {
  const out: Poly = new Map();
  for (const [key, c] of s) {
    const [root, letters] = key.split("|");
    if (root !== "1") return null;
    let i = 0;
    let j = 0;
    for (const l of letters) {
      if (l === "x") i++;
      else if (l === letter) j++;
      else return null;
    }
    const k = `${i},${j}`;
    out.set(k, (out.get(k) ?? ZERO).add(c));
  }
  return out;
}
const parts = (k: string) => k.split(",").map(Number) as [number, number];
const choose = (n: number, r: number) => {
  let v = 1;
  for (let t = 1; t <= r; t++) v = (v * (n - r + t)) / t;
  return v;
};
const pow = (a: Q, e: number) => {
  let v = q(1);
  for (let t = 0; t < e; t++) v = v.mul(a);
  return v;
};
/** 변수 하나(0이면 x, 1이면 문자)에 a·t+b 를 넣는다. */
function sub(p: Poly, at: 0 | 1, a: Q, b: Q): Poly {
  const out: Poly = new Map();
  for (const [k, c] of p) {
    const e = parts(k);
    const n = e[at];
    for (let r = 0; r <= n; r++) {
      const w = c
        .mul(q(choose(n, r)))
        .mul(pow(a, r))
        .mul(pow(b, n - r));
      if (w.eq(ZERO)) continue;
      const f = [...e] as [number, number];
      f[at] = r;
      const key = f.join(",");
      out.set(key, (out.get(key) ?? ZERO).add(w));
    }
  }
  for (const [k, c] of out) if (c.eq(ZERO)) out.delete(k);
  return out;
}
/** 큰 차수부터의 차례 */
const order = (p: Poly) =>
  [...p.keys()].sort((a, b) => {
    const [ai, aj] = parts(a);
    const [bi, bj] = parts(b);
    return bi - ai || bj - aj;
  });
/** 첫 계수로 나눈 글. 첫 계수가 음수이면 방향을 뒤집는다. */
function scaled(p: Poly, dir: string): string {
  const keys = order(p);
  if (!keys.length) return "0";
  const lead = p.get(keys[0])!;
  const d = lead.cmp(ZERO) < 0 ? flip(dir) : dir;
  return `${d}|${keys.map((k) => `${k}:${p.get(k)!.div(lead)}`).join(" ")}`;
}
const flip = (dir: string) => (dir === "+" ? "-" : dir === "-" ? "+" : dir);
const ALPHAS: readonly Q[] = [
  q(1),
  q(-1),
  q(2),
  q(-2),
  q(3),
  q(-3),
  q(1, 2),
  q(-1, 2),
  q(1, 3),
  q(-1, 3),
  q(3, 2),
  q(-3, 2),
  q(2, 3),
  q(-2, 3),
];
/** 문자의 일차 치환을 지운 열쇠들(x는 이미 옮긴 것) */
function letterFree(p: Poly, dir: string): string[] {
  let d = 0;
  for (const k of p.keys()) d = Math.max(d, parts(k)[1]);
  if (d === 0) return [`c|${scaled(p, dir)}`];
  // 문자의 차수가 가장 큰 x의 거듭제곱(큰 것부터)에서 문자의 한 차수 아래 항을 없앤다(가운데로 옮김).
  const top = order(p).find((k) => parts(k)[1] === d)!;
  const i = parts(top)[0];
  const lead = p.get(top)!;
  const next = p.get(`${i},${d - 1}`) ?? ZERO;
  const centered = sub(p, 1, q(1), next.neg().div(lead.mul(q(d))));
  if (d === 1) {
    // 문자의 계수(x에 대한 식)를 1로 맞추고(α), 남은 식(문자가 없는 항)을 첫 계수로 나눈다(전체의 배수).
    const pv: Poly = new Map();
    const qv: Poly = new Map();
    for (const [k, c] of centered) {
      const [a, b] = parts(k);
      (b === 1 ? pv : qv).set(`${a},0`, c);
    }
    const pl = pv.get(order(pv)[0])!;
    const pText = order(pv)
      .map((k) => `${k}:${pv.get(k)!.div(pl)}`)
      .join(" ");
    if (!qv.size) return [`l|*|${pText}|0`];
    return [`l|${pText}|${scaled(qv, dir)}`];
  }
  return ALPHAS.map((a) => `g|${scaled(sub(centered, 1, a, ZERO), dir)}`);
}
/** 식 하나의 열쇠들: x를 옮기고 뒤집은 것마다 */
export function polyKeys(text: string, letter: string, dir: string): string[] {
  let s: Sum;
  try {
    s = E(text);
  } catch {
    return [];
  }
  const p = poly(s, letter);
  if (!p) return [];
  if (![...p.keys()].some((k) => parts(k)[1] > 0)) return [];
  if (![...p.keys()].some((k) => parts(k)[0] > 0)) return [];
  const out = new Set<string>();
  for (const sx of [q(1), q(-1)])
    for (let u = -12; u <= 12; u++)
      for (const k of letterFree(sub(p, 0, sx, q(u)), dir)) out.add(k);
  return [...out];
}

const REL = /\$([^$]*?)(\\ge|\\le|<|>) ?0\$/g;
/**
 * 발문에서 «이차식 (부등호) 0» 꼴마다 열쇠를 만든다. 문자가 하나(k 또는 a)인 식만 본다. 꼴(«모든 x에서 성립» ·
 * «해가 오직 하나» · 그 밖은 유형마다)을 열쇠의 앞에 붙인다.
 */
export function stemKeys(stem: string, type: string): string[] {
  const out: string[] = [];
  for (const m of stem.matchAll(REL)) {
    const text = m[1];
    // 함수의 기호(f(x))는 식이 아니다.
    if (/[a-z]\(/.test(text.replace(/\\[a-z]+/g, ""))) continue;
    const letters = new Set(
      text.replace(/\\[a-z]+/g, "").match(/[a-z]/g) ?? [],
    );
    letters.delete("x");
    if (letters.size !== 1) continue;
    const letter = [...letters][0];
    if (!["a", "k", "m"].includes(letter)) continue;
    const rest = stem.slice((m.index ?? 0) + m[0].length);
    const up = m[2] === ">" || m[2] === "\\ge";
    let dir = up ? "+" : "-";
    let kind: string;
    if (/^[^.?]*해가 없/.test(rest) || /^[^.?]*해를 가지/.test(rest)) {
      kind = "모든x";
      dir = flip(dir);
    } else if (/^[^.?]*해가 오직 하나/.test(rest)) kind = "하나";
    else if (/모든 실수 \$x\$|항상 성립/.test(stem)) kind = "모든x";
    else if (/모든 실수 \$[a-z]\$/.test(stem)) kind = "모든문자";
    else kind = type;
    for (const k of polyKeys(text, letter, dir)) out.push(`식|${kind}|${k}`);
  }
  return out;
}

const RATIONAL = /(-?)\\dfrac\{(\d+)\}\{(\d+)\}|(-?\d+)/;
const read = (t: string): Q | null => {
  const m = RATIONAL.exec(t.trim());
  if (!m) return null;
  return m[4] !== undefined
    ? q(Number(m[4]))
    : q((m[1] ? -1 : 1) * Number(m[2]), Number(m[3]));
};
/**
 * «해가 …일 때» 꼴의 주어진 해의 열쇠: 두 끝과 안쪽 · 바깥쪽. x의 부호를 바꾼 것도 같다(유형마다 따로 센다).
 * 식의 배수만 다른 것(상수항 −2와 −4)도 해가 같으므로 함께 걸린다.
 */
export function setKeys(stem: string, type: string): string[] {
  const m = /해가 (\$[^$]*\$(?: 또는 \$[^$]*\$)?)/.exec(stem);
  if (!m) return [];
  const t = m[1].replace(/\$/g, "");
  const ends = t
    .split(/\\le|\\ge|<|>|또는|x/)
    .map((v) => v.trim())
    .filter(Boolean)
    .map(read);
  if (ends.some((v) => v === null) || ends.length !== 2) return [];
  const [a, b] = ends as Q[];
  const outside = /또는/.test(t);
  const list = (u: Q, v: Q) =>
    [u, v]
      .sort((x, y) => x.cmp(y))
      .map(String)
      .join(",");
  const plain = list(a, b);
  const neg = list(a.neg(), b.neg());
  return [`해|${type}|${outside ? "밖" : "안"}|${plain < neg ? plain : neg}`];
}
