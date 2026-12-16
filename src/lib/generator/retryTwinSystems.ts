import { rat, type Rat } from "@/lib/stepwise/rational";

import {
  compactTwinMath,
  gcd,
  ratKey,
  readTwinScalar,
  singleTwinAnswer,
  type VerifiedTwinTask,
} from "./retryTwinMath";

type Line = [x: number, y: number, constant: number];
type ReadLine = { line: Line; form: string };

const SYSTEM_FRAME =
  /^(?:다음)?연립(?:일차)?방정식@의해를(?:(대입법|가감법)으로)?구하시오$/u;
const SCALAR_FRAME = /^연립방정식@의해@,@에대하여@의값을구하시오$/u;
const CHAIN_FRAME = /^방정식@의해를구하시오$/u;

const INTEGER = String.raw`[+-]?\d{1,4}`;
const TERM = String.raw`(?:\d{1,4}(?:\.\d{1,3}|\.\\overline\{\d{1,2}\})?)?`;
const STANDARD = new RegExp(
  String.raw`^([+-])?(${TERM})x([+-])(${TERM})y=(${INTEGER}(?:\.\d{1,3})?)$`,
);

function coefficient(sign: string | undefined, magnitude: string): Rat {
  const signed = sign === "-" ? -1 : 1;
  const repeat = /^(\d+)\.\\overline\{(\d+)\}$/.exec(magnitude);
  if (repeat) {
    const denominator = 10 ** repeat[2].length - 1;
    return rat(
      signed * (Number(repeat[1]) * denominator + Number(repeat[2])),
      denominator,
    );
  }
  const places = magnitude.split(".")[1]?.length ?? 0;
  return rat(signed * Number(magnitude.replace(".", "") || "1"), 10 ** places);
}

function integerLine(entries: [Rat, Rat, Rat]): Line | null {
  const common = entries.reduce((lcm, { d }) => (lcm / gcd(lcm, d)) * d, 1);
  const result = entries.map(({ n, d }) => n * (common / d)) as Line;
  return result.every((n) => Number.isInteger(n) && Math.abs(n) <= 1_000_000)
    ? result
    : null;
}

function readLine(source: string): ReadLine | null {
  const standard = STANDARD.exec(source);
  if (standard) {
    const [, xSign, xText, ySign, yText, right] = standard;
    const x = coefficient(xSign, xText);
    const y = coefficient(ySign, yText);
    if (!x.n || !y.n) return null;
    const c = coefficient(right[0], right.replace(/^[+-]/, ""));
    const line = integerLine([x, y, c]);
    if (!line) return null;
    const form =
      source.includes("\\overline") && (x.d !== 1 || y.d !== 1)
        ? "repeating"
        : x.d !== 1 || y.d !== 1 || c.d !== 1
          ? "decimal"
          : "integer";
    return { line, form };
  }
  const isolated = /^y=([+-]?)(\d{0,4})x([+-]\d{1,4})?$/.exec(source);
  if (isolated) {
    const [, sign, magnitude, constant] = isolated;
    const x = coefficient(sign, magnitude).n;
    if (!x || (constant !== undefined && !Number(constant))) return null;
    return {
      line: [-x, 1, Number(constant ?? 0)],
      form: constant ? "affine" : "proportional",
    };
  }
  const group =
    /^([+-]?)(\d{0,4})x([+-])(\d{0,4})\(x([+-])(\d{0,4})y\)=([+-]?\d{1,4})$/.exec(
      source,
    );
  if (group) {
    const [, pSign, pText, kSign, kText, rSign, rText, right] = group;
    const p = coefficient(pSign, pText).n;
    const k = coefficient(kSign, kText).n;
    const r = coefficient(rSign, rText).n;
    if (!p || !k || !r || p + k === 0) return null;
    return {
      line: [p + k, k * r, Number(right)],
      form: k === 1 ? "integer" : k === -1 ? "negated-group" : "scaled-group",
    };
  }
  const fraction =
    /^([+-]?)\\frac\{x\}\{([1-9]\d?)\}([+-])\\frac\{y\}\{([1-9]\d?)\}=([+-]?\d{1,4})$/.exec(
      source,
    );
  if (!fraction) return null;
  const [, sign, xDen, ySign, yDen, right] = fraction;
  if (Number(xDen) < 2 || Number(yDen) < 2) return null;
  return {
    line: [
      Number(yDen) * (sign === "-" ? -1 : 1),
      Number(xDen) * (ySign === "-" ? -1 : 1),
      Number(right) * Number(xDen) * Number(yDen),
    ],
    form: "fraction",
  };
}

function lineIdentity([a, b, c]: Line) {
  const pivot = a || b;
  return [
    ratKey(rat(a, pivot)),
    ratKey(rat(b, pivot)),
    ratKey(rat(c, pivot)),
  ].join(",");
}

function pairAnswer(text: string): string | null {
  if (/\d\s+\d/.test(text)) return null;
  const compact = compactTwinMath(text);
  const single = singleTwinAnswer(compact);
  const values =
    /^\$(x|y)=([^$]+)\$,\$(x|y)=([^$]+)\$$/.exec(compact) ??
    /^(x|y)=([^$,]+),(x|y)=([^$,]+)$/.exec(single ?? "");
  if (!values || values[1] === values[3]) return null;
  const first = readTwinScalar(values[2]);
  const second = readTwinScalar(values[4]);
  if (!first || !second) return null;
  return (values[1] === "x" ? [first, second] : [second, first])
    .map(ratKey)
    .join(",");
}

function scalarKey(text: string): string | null {
  const answer = singleTwinAnswer(text);
  const value = answer === null ? null : readTwinScalar(answer);
  return value && ratKey(value);
}

function eliminationScales(first: number, second: number): number {
  const common = gcd(first, second);
  return (
    Number(Math.abs(first) !== common) + Number(Math.abs(second) !== common)
  );
}

export function systemTwinTask(
  frame: string,
  parts: readonly string[],
): VerifiedTwinTask | null {
  const request = SYSTEM_FRAME.exec(frame);
  const chain = parts.length === 1 && CHAIN_FRAME.test(frame);
  const target =
    SCALAR_FRAME.test(frame) &&
    parts.length === 4 &&
    parts[1] === "x" &&
    parts[2] === "y" &&
    (parts[3] === "x" || parts[3] === "y")
      ? parts[3]
      : null;
  if (!request && !target && !chain) return null;
  const math = compactTwinMath(parts[0]).replace(/\\[dt]frac\b/g, "\\frac");
  let first: ReadLine | null;
  let second: ReadLine | null;
  if (chain) {
    const equations = math.split("=");
    if (equations.length !== 3 || !/^[+-]?\d{1,4}$/.test(equations[2]))
      return null;
    first = readLine(equations[0] + "=" + equations[2]);
    second = readLine(equations[1] + "=" + equations[2]);
    if (first?.form !== "integer" || second?.form !== "integer") return null;
  } else {
    const cases = /^\\begin\{cases\}(.+?)\\\\(.+)\\end\{cases\}$/.exec(math);
    if (!cases || (request && parts.length !== 1)) return null;
    first = readLine(cases[1]);
    second = readLine(cases[2]);
  }
  if (!first || !second) return null;
  const [a, b, c] = first.line;
  const [d, e, f] = second.line;
  const determinant = a * e - b * d;
  if (!determinant) return null;
  const x = rat(c * e - b * f, determinant);
  const y = rat(a * f - c * d, determinant);
  const forms = [first.form, second.form].sort().join(",");
  let method = "eliminate";
  let topology = forms;
  if (request?.[1] === "대입법") {
    if (forms !== "affine,integer" && forms !== "integer,proportional")
      return null;
    method = "substitute";
  } else if (request?.[1] === "가감법" || target || chain) {
    if (forms !== "integer,integer") return null;
    method = chain ? "split-chain-eliminate" : "eliminate";
    // Count how many rows must be scaled along the better elimination path.
    topology = String(
      Math.min(eliminationScales(a, d), eliminationScales(b, e)),
    );
  } else if (forms === "decimal,decimal" || forms === "fraction,fraction") {
    method = "clear-denominators-eliminate";
  } else if (forms === "repeating,repeating") {
    method = "convert-repeating-eliminate";
  } else if (
    forms === "integer,negated-group" ||
    forms === "integer,scaled-group"
  ) {
    method = "distribute-eliminate";
  } else if (forms === "integer,integer") {
    topology = String(
      Math.min(eliminationScales(a, d), eliminationScales(b, e)),
    );
  } else return null;

  const lines = [lineIdentity(first.line), lineIdentity(second.line)]
    .sort()
    .join(";");
  const swapped = [lineIdentity([b, a, c]), lineIdentity([e, d, f])]
    .sort()
    .join(";");

  return {
    method: `system:${method}:${target ?? "pair"}`,
    topology,
    identity: JSON.stringify([
      target ?? "pair",
      target || lines < swapped ? lines : swapped,
    ]),
    answer: target
      ? ratKey(target === "x" ? x : y)
      : [ratKey(x), ratKey(y)].join(","),
    readAnswer: target ? scalarKey : pairAnswer,
  };
}
