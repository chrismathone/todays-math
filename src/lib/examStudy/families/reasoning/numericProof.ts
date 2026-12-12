import { Q, exactSqrt, q } from "../advanced/remainingExact";

/** Check printed numeric links separately from the family's answer solver.
 * Do not turn a symbolic identity, units or a rounded estimate into an
 * equality by deleting unsupported TeX. Each side must parse in full. */
const relation = /(\\(?:leq?|geq?|neq?)(?![a-zA-Z])|[=<>≤≥≠])/g;
const limit = BigInt("1" + "0".repeat(90));
const unsupported = Symbol("outside exact numeric notation");
const zeroDivisor = Symbol("zero divisor");

function value(side: string): Q | undefined {
  const s = side
    .replace(/\\(?:left|right)(?![a-zA-Z])/g, "")
    .replace(/\\[,!;: ]/g, " ")
    .replace(/\^(?:\{\\circ\}|\\circ(?![a-zA-Z]))/g, "")
    .replace(/\\(?:dfrac|tfrac)(?![a-zA-Z])/g, "\\frac")
    .replace(/\\(?:times|cdot)(?![a-zA-Z])|×/g, "*")
    .replace(/\\div(?![a-zA-Z])|÷/g, "/")
    .replaceAll("−", "-")
    .trim();
  if (
    !s ||
    s.length > 512 ||
    /[^\d. \t\n\-\+*/^{}()[\]\\|a-z]/.test(s) ||
    /[a-z\\]/.test(s.replace(/\\(?:frac|sqrt)(?![a-z])/g, ""))
  )
    return;
  let cursor = 0;
  const peek = () => {
    while (/\s/.test(s.charAt(cursor))) cursor++;
    return s.charAt(cursor);
  };
  const take = (t: string) => {
    peek();
    if (!s.startsWith(t, cursor)) return false;
    cursor += t.length;
    return true;
  };
  const checked = (v: Q) => {
    if (v.n > limit || v.n < -limit || v.d > limit) throw unsupported;
    return v;
  };
  const divided = (a: Q, b: Q) => {
    if (b.n === BigInt(0)) throw zeroDivisor;
    return checked(a.div(b));
  };
  function group(end: string): Q {
    const v = sum();
    if (!take(end)) throw unsupported;
    return v;
  }
  function arg(): Q {
    if (take("{")) return group("}");
    // An unbraced TeX argument is one token (e.g. \frac12 or 3^2).
    if (/\d/.test(peek())) return q(Number(s[cursor++]));
    throw unsupported;
  }
  function frac() {
    const n = arg();
    return divided(n, arg());
  }
  function atom(): Q {
    if (take("(")) return group(")");
    if (take("[")) return group("]");
    if (take("{")) return group("}");
    if (take("|")) {
      const x = group("|");
      return x.n < BigInt(0) ? x.neg() : x;
    }
    if (take("\\frac")) return frac();
    if (take("\\sqrt")) {
      const radicand = arg();
      try {
        return exactSqrt(radicand);
      } catch {
        throw unsupported;
      }
    }
    const match = /^\d+(?:\.\d+)?/.exec(s.slice(cursor));
    if (!match || match[0].length > 40) throw unsupported;
    const token = match[0];
    cursor += token.length;
    const decimals = token.split(".")[1]?.length ?? 0;
    const v = new Q(token.replace(".", ""), BigInt("1" + "0".repeat(decimals)));
    // A whole number immediately followed by a proper fraction is a
    // mixed numeral. Multiplication must be explicit in this notation.
    if (take("\\frac")) {
      const rest = frac();
      if (decimals || rest.n <= BigInt(0) || rest.n >= rest.d || peek() === "^")
        throw unsupported;
      return v.add(rest);
    }
    return v;
  }
  function signed(): Q {
    if (take("-")) return signed().neg();
    if (take("+")) return signed();
    const base = atom();
    if (!take("^")) return base;
    const e = arg();
    if (
      e.d !== BigInt(1) ||
      e.n < BigInt(0) ||
      e.n > BigInt(16) ||
      (e.n === BigInt(0) && base.n === BigInt(0))
    )
      throw unsupported;
    let out = q(1);
    for (let k = 0; k < Number(e.n); k++) out = checked(out.mul(base));
    return out;
  }
  function product(): Q {
    let out = signed();
    while (true) {
      if (take("*") || peek() === "(") out = checked(out.mul(signed()));
      else if (take("/")) out = divided(out, signed());
      else return out;
    }
  }
  function sum(): Q {
    let out = product();
    while (true) {
      if (take("+")) out = checked(out.add(product()));
      else if (take("-")) out = checked(out.sub(product()));
      else return out;
    }
  }
  try {
    const out = sum();
    if (!peek()) return out;
  } catch (e) {
    if (e === zeroDivisor) throw Error("수식에서 0으로 나누었습니다. " + side);
    if (e !== unsupported) throw e;
  }
}

/** Count only comparisons with two exactly evaluated rational sides.
 * A conditional symbolic equation can still have a checkable numeric tail. */
export function checkNumericProof(formula: string): number {
  // A single result annotation gives the unit of a bare calculation.
  // Keep conversions (both sides carry units) outside scalar checking.
  const trailingUnit =
    /\\,\s*\\mathrm\{(?:[cmk]?m|mm|[mk]?g|m?L|km\/h)\}(?:\^(?:[23]|\{[23]\}))?$/;
  const bare = formula.replace(trailingUnit, "");
  const links = (bare.includes("\\mathrm") ? formula : bare).split(relation);
  if (links.length === 1) return 0;
  let left = value(links[0]),
    count = 0;
  for (let i = 1; i < links.length; i += 2) {
    const right = value(links[i + 1]),
      op = links[i];
    if (left && right) {
      const cmp = left.cmp(right);
      const valid =
        op === "="
          ? cmp === 0
          : op === "<"
            ? cmp < 0
            : op === ">"
              ? cmp > 0
              : op === "≤" || op.startsWith("\\le")
                ? cmp <= 0
                : op === "≥" || op.startsWith("\\ge")
                  ? cmp >= 0
                  : cmp !== 0;
      if (!valid)
        throw Error(
          `풀이의 수식 불일치 $${links.slice(i - 1, i + 2).join("")}$ (${left.toString()}, ${right.toString()})`,
        );
      count++;
    }
    left = right;
  }
  return count;
}
