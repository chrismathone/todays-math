/**
 * 고등 답의 동치 판정. 지면 표기를 정확한 값으로 읽어 견준다. 소수 근사로 «같다»를 정하지 않는다.
 *
 * 다항식과 분수와 근호는 (유리수)×(제곱인수 없는 근호)×(문자)의 합으로, 범위는 경계점마다의
 * 포함 여부로, 행렬 모음은 성분의 집합으로 바꾼다. 읽지 못하는 표기는 «다르다»가 아니라 오류이다.
 */
import { Q, q } from "./exact";

/** 열쇠는 "근호 안의 수|문자들" */
export type Sum = ReadonlyMap<string, Q>;
const zero = q(0);
function sum(entries: Iterable<readonly [string, Q]>): Sum {
  const out = new Map<string, Q>();
  for (const [key, value] of entries)
    out.set(key, (out.get(key) ?? zero).add(value));
  return new Map([...out].filter(([, v]) => !v.eq(zero)));
}
export const constant = (v: Q): Sum => sum([["1|", v]]);
export const plus = (a: Sum, b: Sum, sign = 1) =>
  sum([...a, ...[...b].map(([k, v]) => [k, v.mul(q(sign))] as const)]);
function common(a: number, b: number): number {
  return b ? common(b, a % b) : a;
}
export function times(a: Sum, b: Sum): Sum {
  return sum(
    [...a].flatMap(([k, v]) =>
      [...b].map(([m, w]) => {
        const [r, x] = k.split("|");
        const [s, y] = m.split("|");
        const g = common(Number(r), Number(s));
        const letters = [...x, ...y].sort().join("");
        return [
          `${(Number(r) / g) * (Number(s) / g)}|${letters}`,
          v.mul(w).mul(q(g)),
        ] as const;
      }),
    ),
  );
}
function root(n: number): Sum {
  if (!Number.isSafeInteger(n) || n < 0 || n > 1e6)
    throw Error("근호 범위 오류");
  if (n === 0) return constant(zero);
  let [inside, outside] = [n, 1];
  for (let p = 2; p * p <= inside; p++)
    while (inside % (p * p) === 0) {
      inside /= p * p;
      outside *= p;
    }
  return sum([[`${inside}|`, q(outside)]]);
}
function inverse(value: Sum): Sum {
  const terms = [...value];
  if (!terms.length || terms.some(([k]) => !k.endsWith("|")))
    throw Error("나눗셈을 읽을 수 없습니다.");
  if (terms.length === 1) {
    const [key, v] = terms[0];
    const r = Number(key.slice(0, -1));
    return sum([[key, q(1).div(v.mul(q(r)))]]);
  }
  if (terms.length > 2) throw Error("분모를 유리화할 수 없습니다.");
  const conjugate = sum([terms[0], [terms[1][0], terms[1][1].neg()]]);
  return times(conjugate, inverse(times(value, conjugate)));
}

export function parse(tex: string): Sum {
  const text = tex
    .replace(/\\left|\\right|\\,|\\!|\s/g, "")
    .replace(/\\([{}])/g, (_, b: string) => (b === "{" ? "(" : ")"))
    .replace(/\\[dt]frac/g, "\\frac")
    .replace(/\\times|\\cdot/g, "*");
  let at = 0;
  const eat = (token: string) => {
    if (!text.startsWith(token, at)) return false;
    at += token.length;
    return true;
  };
  const need = (token: string) => {
    if (!eat(token)) throw Error(`수식을 읽을 수 없습니다. ${tex}`);
  };
  const group = () => {
    need("{");
    const inner = expression();
    need("}");
    return inner;
  };
  function atom(): Sum | undefined {
    const digits = /^\d+/.exec(text.slice(at));
    if (digits) {
      at += digits[0].length;
      return constant(q(Number(digits[0])));
    }
    if (eat("\\frac")) {
      const top = group();
      return times(top, inverse(group()));
    }
    if (eat("\\sqrt")) {
      const inner = [...group()];
      if (!inner.length) return constant(zero);
      if (
        inner.length > 1 ||
        inner[0][0] !== "1|" ||
        inner[0][1].d !== BigInt(1)
      )
        throw Error("근호 안의 수를 읽을 수 없습니다.");
      return root(Number(inner[0][1].n));
    }
    if (eat("(")) {
      const inner = expression();
      need(")");
      return inner;
    }
    const letter = /^[a-zA-Z]/.exec(text.slice(at));
    if (!letter) return undefined;
    at++;
    return sum([[`1|${letter[0]}`, q(1)]]);
  }
  function factor(): Sum | undefined {
    const base = atom();
    if (!base || !eat("^")) return base;
    const m = /^(?:(\d)(?!\d)|\{(\d{1,2})\})/.exec(text.slice(at));
    if (!m) throw Error("지수를 읽을 수 없습니다.");
    at += m[0].length;
    let out = constant(q(1));
    for (let i = Number(m[1] ?? m[2]); i > 0; i--) out = times(out, base);
    return out;
  }
  function term(): Sum {
    let out = factor();
    if (!out) throw Error(`수식을 읽을 수 없습니다. ${tex}`);
    for (;;) {
      const starred = eat("*");
      const next = factor();
      if (!next) {
        if (starred) throw Error("곱을 읽을 수 없습니다.");
        return out;
      }
      out = times(out, next);
    }
  }
  function expression(): Sum {
    let sign = eat("-") ? -1 : (eat("+"), 1);
    let out = plus(new Map(), term(), sign);
    while ((sign = eat("+") ? 1 : eat("-") ? -1 : 0))
      out = plus(out, term(), sign);
    return out;
  }
  const out = expression();
  if (at !== text.length) throw Error(`수식을 읽을 수 없습니다. ${tex}`);
  return out;
}
export const key = (value: Sum) =>
  [...value]
    .map(([k, v]) => `${k}:${v.n}/${v.d}`)
    .sort()
    .join(";");
const strip = (text: string) => text.replaceAll("$", "").trim();

/** 전개, 인수분해, 약분, 유리화만 다른 두 식은 같다. */
export const sameExpression = (a: string, b: string) =>
  key(parse(strip(a))) === key(parse(strip(b)));

function size(value: Sum): number {
  let out = 0;
  for (const [k, v] of value) {
    if (!k.endsWith("|")) throw Error("경계는 수여야 합니다.");
    out += (Number(v.n) / Number(v.d)) * Math.sqrt(Number(k.slice(0, -1)));
  }
  return out;
}

type Rule = { edge: Sum; keep: (order: number) => boolean };
const flip: Record<string, string> = {
  "<": ">",
  ">": "<",
  le: "ge",
  ge: "le",
  "=": "=",
  ne: "ne",
};
const keeps: Record<string, Rule["keep"]> = {
  "<": (o) => o < 0,
  ">": (o) => o > 0,
  le: (o) => o <= 0,
  ge: (o) => o >= 0,
  "=": (o) => o === 0,
  ne: (o) => o !== 0,
};
function rules(text: string, symbol: string): Rule[] {
  const parts = strip(text)
    .replace(/\\leq?(?![a-z])/g, " le ")
    .replace(/\\geq?(?![a-z])/g, " ge ")
    .replace(/\\neq?(?![a-z])/g, " ne ")
    .replace(/([<>=])/g, " $1 ")
    .split(/ (le|ge|ne|<|>|=) /)
    .map((s) => s.trim());
  const middle = parts.indexOf(symbol);
  if (middle < 0 || middle % 2 || parts.length < 3 || parts.length > 5)
    throw Error(`범위를 읽을 수 없습니다. ${text}`);
  if (parts.length === 5 && middle !== 2) throw Error("범위의 꼴이 다릅니다.");
  const out: Rule[] = [];
  if (middle >= 2)
    out.push({
      edge: parse(parts[middle - 2]),
      keep: keeps[flip[parts[middle - 1]]],
    });
  if (parts[middle + 1])
    out.push({
      edge: parse(parts[middle + 2]),
      keep: keeps[parts[middle + 1]],
    });
  return out;
}
/** 경계점과 그 사이가 포함되는지로 바꾼다. 필요 없는 경계는 지운다. */
function region(text: string, symbol: string): string {
  const whole = text.trim();
  if (whole === "모든 실수") return "|1";
  if (whole === "없다") return "|0";
  const union = whole
    .split(/\s*또는\s*/)
    .map((piece) => piece.split(/\s*이고\s*/).flatMap((s) => rules(s, symbol)));
  const edges = new Map(
    union.flat().map(({ edge }) => [key(edge), size(edge)] as const),
  );
  const sorted = [...edges].sort((a, b) => a[1] - b[1]);
  sorted.forEach(([, v], i) => {
    if (i && v - sorted[i - 1][1] < 1e-9)
      throw Error("경계의 차례를 정할 수 없습니다.");
  });
  const rank = new Map(sorted.map(([k], i) => [k, 2 * i + 1]));
  // 짝수 자리는 열린 구간, 홀수 자리는 경계점이다.
  const inside = Array.from({ length: 2 * sorted.length + 1 }, (_, place) =>
    union.some((piece) =>
      piece.every(({ edge, keep }) => keep(place - rank.get(key(edge))!)),
    ),
  );
  let out = "";
  sorted.forEach(([k], i) => {
    const [before, point, after] = inside.slice(2 * i, 2 * i + 3);
    if (before !== point || point !== after)
      out += `${Number(before)}(${k})${Number(point)}`;
  });
  return `${out}|${Number(inside[inside.length - 1])}`;
}
/** 순서, 겹쳐 쓴 구간, 부등호 방향, 빠진 점을 정리하여 두 범위를 견준다. */
export const sameRange = (a: string, b: string, symbol: string) =>
  region(a, symbol) === region(b, symbol);

function matrixKey(text: string): string {
  const one = strip(text);
  const cells = /^\\begin\{pmatrix\}(.*)\\end\{pmatrix\}$/.exec(one);
  if (cells)
    return cells[1]
      .split("\\\\")
      .map((row) =>
        row
          .split("&")
          .map((c) => key(parse(c)))
          .join(","),
      )
      .join("/");
  if (one === "O") return ",/,";
  const scalar = /^(.*)E$/.exec(one);
  if (!scalar) throw Error(`행렬을 읽을 수 없습니다. ${text}`);
  const raw = scalar[1];
  const value = key(parse(raw === "" ? "1" : raw === "-" ? "-1" : raw));
  return `${value},/,${value}`;
}
/** 쓴 차례와 겹쳐 쓴 것은 보지 않는다. 하나라도 빠지거나 더해지면 다르다. */
export function sameMatrices(a: readonly string[], b: readonly string[]) {
  const set = (list: readonly string[]) =>
    [...new Set(list.map(matrixKey))].sort().join(" ; ");
  return set(a) === set(b);
}
