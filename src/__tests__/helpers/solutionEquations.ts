/**
 * 해설 속 등식을 모두 뽑아 양변을 셈해 견준다(총괄 fix-mid5a — 사다리꼴 해설의 △AMD 가 절반이었는데
 * 정답만 따로 푸는 시험은 못 잡았다).
 *
 * - `$…$` 안을 쉼표로 나누고 `=` 로 이어진 이웃끼리 값을 견준다. 부등호가 든 조각은 건너뛴다.
 * - 문자는 둘로 가른다. 해설이 «x=값»으로 정한 문자는 그 값(근이 둘이면 둘 다)을 넣는다.
 *   정하지 않은 문자는 «식의 변형»이라 보고 네 값에서 모두 같아야 참이다(항등식).
 * - 읽지 못하는 조각(점 이름 · 각 · 윗줄 …)은 `unreadable` 로 따로 센다 — 견주지 않은 것을 «참»으로 세지 않는다.
 */
import { latexValue } from "./latexValue";

type Env = Record<string, number>;

const FREE = [1.37, 2.71, 0.53, 3.19];

/** 지면용 꾸밈을 걷어 값만 남긴다 */
function clean(t: string): string {
  return t
    .replace(/\\(?:,|;|!|quad|qquad)/g, " ")
    .replace(/\\mathrm\{(?:cm|m|mm|km|g|kg|L|mL|원|개)\}(?:\^\{?\d\}?)?/g, "")
    .replace(/\\(?:text|textrm)\{[^}]*\}/g, "")
    .replace(/\\cdot/g, "\\times ")
    .replace(/\\frac/g, "\\dfrac")
    .replace(/\\tfrac/g, "\\dfrac")
    .replace(/\\left|\\right/g, "")
    .replace(/\(\s*\)/g, "")
    .replace(/\^\{\\circ\}/g, "^\\circ")
    .replace(/(\\(?:sin|cos|tan)\s*\d+)\^\\circ/g, "$1@")
    .replace(/\^\\circ/g, "")
    .replace(/@/g, "^\\circ")
    .trim();
}

/** 같은 양을 재는 단위끼리 — 가장 작은 단위로 몇인가 */
const UNITS: Record<string, number>[] = [
  { mm: 1, cm: 10, m: 1000, km: 1000000 },
  { g: 1, kg: 1000 },
  { mL: 1, L: 1000 },
];

/**
 * «1 km = 100000 cm» 처럼 양변의 단위가 다른 환산은 단위를 떼면 거짓으로 보인다.
 * 양변이 «수와 단위»뿐일 때만 작은 단위의 값으로 바꿔 견준다.
 */
function convertUnits(seg: string): string {
  const side = "([\\d.]+)(?:\\\\,|\\s)*\\\\mathrm\\{([a-zA-Z]+)\\}";
  const m = seg.match(new RegExp(`^\\s*${side}\\s*=\\s*${side}\\s*$`));
  if (!m || m[2] === m[4]) return seg;
  const table = UNITS.find((u) => m[2]! in u && m[4]! in u);
  if (!table) return seg;
  return `${m[1]}\\times ${table[m[2]!]}=${m[3]}\\times ${table[m[4]!]}`;
}

/** 비 `a:b` 는 a÷b 로 — 그 밖은 `latexValue` */
function valueOf(t: string, env: Env): number {
  const r = splitTop(t, ":");
  if (r.length === 2) return latexValue(r[0]!, env) / latexValue(r[1]!, env);
  return latexValue(t, env);
}

/** 중괄호 · 괄호 밖의 글자 `sep` 로 나눈다 */
function splitTop(t: string, sep: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = "";
  for (let i = 0; i < t.length; i += 1) {
    const ch = t[i]!;
    if (ch === "{" || ch === "(" || ch === "[") depth += 1;
    if (ch === "}" || ch === ")" || ch === "]") depth -= 1;
    if (depth === 0 && ch === sep && t[i - 1] !== "\\") {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out;
}

const lettersOf = (t: string) =>
  new Set(
    (t.replace(/\\[a-zA-Z]+/g, " ").match(/[a-z]/g) ?? []).filter(Boolean),
  );

const close = (a: number, b: number) =>
  Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));

function* combos(vars: string[], cand: Map<string, number[]>): Generator<Env> {
  if (vars.length === 0) {
    yield {};
    return;
  }
  const [v, ...rest] = vars;
  for (const x of cand.get(v!)!)
    for (const e of combos(rest, cand)) yield { ...e, [v!]: x };
}

export type EquationReport = {
  /** 견준 등식(이웃 한 쌍)의 수 */
  checked: number;
  /** 거짓 — 「왼쪽 = 오른쪽」 */
  false: string[];
  /** 읽지 못해 견주지 않은 조각 */
  unreadable: string[];
};

/**
 * `answer` 에 든 문자는 «식으로 나타내는» 답의 문자라 아무 값에서나 참이어야 한다(항등식).
 * 해설이 값을 정하지 않았고 답에도 없는 문자가 든 쌍은 «조건»(방정식 · 정의)이라 견주지 않는다 — `conditions` 로 센다.
 */
function equationsOf(text: string, unreadable: string[]): string[][] {
  const pieces: string[][] = [];
  for (const m of text.matchAll(/\$([^$]+)\$/g)) {
    const seg = clean(convertUnits(m[1]!));
    if (/\\le|\\ge|<|>|\\neq|\\ne\b|\\approx/.test(seg)) continue;
    for (const piece of splitTop(seg, ",")) {
      const parts = splitTop(piece, "=").map((p) => p.trim());
      // 앞 수식에서 이어지는 «=…» — 남은 쌍만 견준다
      if (parts[0] === "") parts.shift();
      if (parts.length < 2) continue;
      if (parts.some((p) => p === "")) {
        unreadable.push(piece);
        continue;
      }
      pieces.push(parts);
    }
  }
  return pieces;
}

/**
 * `content` 의 «√4.3=a» 처럼 발문이 값을 정한 문자도 그 값을 넣는다.
 */
export function checkSolutionEquations(
  solution: string,
  answer = "",
  content = "",
): EquationReport & { conditions: number } {
  const freeOk = lettersOf(
    [...answer.matchAll(/\$([^$]+)\$/g)].map((m) => clean(m[1]!)).join(" "),
  );
  let conditions = 0;
  const unreadable: string[] = [];
  const pieces = equationsOf(solution, unreadable);
  const given = equationsOf(content, []);
  // 발문 · 해설이 정한 값 — «v=값» · «값=v» 의 값(다른 문자는 이미 정한 값으로)
  const cand = new Map<string, number[]>();
  for (let pass = 0; pass < 3; pass += 1)
    for (const parts of [...given, ...pieces]) {
      const heads = parts.filter((p) => /^[a-z]$/.test(p));
      if (heads.length !== 1) continue;
      const head = heads[0]!;
      for (const p of parts.filter((q) => q !== head)) {
        const vs = [...lettersOf(p)];
        if (vs.some((v) => v === head || !cand.has(v))) continue;
        for (const env of combos(vs, cand)) {
          let val: number;
          try {
            val = valueOf(p, env);
          } catch {
            continue;
          }
          if (!Number.isFinite(val)) continue;
          const list = cand.get(head) ?? [];
          if (!list.some((x) => close(x, val))) list.push(val);
          cand.set(head, list);
        }
      }
    }
  let checked = 0;
  const bad: string[] = [];
  for (const parts of pieces)
    for (let i = 0; i + 1 < parts.length; i += 1) {
      const [l, r] = [parts[i]!, parts[i + 1]!];
      const vars = [...new Set([...lettersOf(l), ...lettersOf(r)])];
      const fixed = vars.filter((v) => cand.has(v));
      const free = vars.filter((v) => !cand.has(v));
      // 정의 · 방정식 · 함수 기호 · 어림값은 등식의 변형이 아니다
      const lone = (s: string) => /^[a-z]$|^[a-z]\([^)]*\)$/.test(s);
      const trig = /\\(?:sin|cos|tan)/.test(l + r) && /\d\.\d/.test(l + r);
      if (
        free.some((v) => !freeOk.has(v)) ||
        (free.length > 0 && (l === "0" || r === "0" || lone(l) || lone(r))) ||
        /(?:^|[^a-z])[fgh]\(/.test((l + r).replace(/\\[a-zA-Z]+/g, " ")) ||
        trig
      ) {
        conditions += 1;
        continue;
      }
      let ok = false;
      let read = true;
      try {
        for (const env of combos(fixed, cand)) {
          const all = FREE.every((x, k) => {
            const e: Env = { ...env };
            free.forEach((v, j) => (e[v] = FREE[(k + j) % FREE.length]! + j));
            return close(valueOf(l, e), valueOf(r, e));
          });
          if (all) {
            ok = true;
            break;
          }
        }
      } catch {
        read = false;
      }
      if (!read) {
        unreadable.push(`${l}=${r}`);
        continue;
      }
      checked += 1;
      if (!ok) bad.push(`${l} = ${r}`);
    }
  return { checked, false: bad, unreadable, conditions };
}
