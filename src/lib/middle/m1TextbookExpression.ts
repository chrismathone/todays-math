import { intBetween, pick } from "../elementary/rng";
import type { Rng } from "../elementary/types";
import {
  attempt,
  defType,
  intNonzero,
  pickDistinct,
  shuffle,
  signed,
  type Body,
} from "./m1Shared";
import {
  addQ,
  divQ,
  evaluatePoly,
  mulQ,
  renderPoly,
  subQ,
} from "./textbookAlgebra";
import { q, texQ, type Rational } from "./textbookArithmetic";
import type { TypeEntry } from "./types";

const book = "textbook-20261125",
  minor = "교과서 문자와 식";
const substitutionSection = "문자의 사용과 식의 값",
  polynomialSection = "일차식의 뜻Ⅰ";
const marks = ["①", "②", "③", "④", "⑤"];
const frac = (a: string, b: string) => `\\dfrac{${a}}{${b}}`;
const brackets = (s: string) => `\\left(${s}\\right)`;
const power = (v: string, e: number) =>
  e === 0 ? "" : e === 1 ? v : `${v}^{${e}}`;
const math = (s: string) => `$${s}$`;
const numbered = (rows: string[]) =>
  rows.length === 1
    ? rows[0]!
    : rows.map((s, i) => `(${i + 1}) ${s}`).join("\n");
const joinTerms = (terms: string[]) =>
  terms.map((s, i) => (i && !s.startsWith("-") ? "+" + s : s)).join("");
const times = (items: string[]) => items.join("\\times ");
const divided = (a: string, b: string) => a + "\\div " + b;
const scaled = (c: Rational, body: string) =>
  !body
    ? texQ(c)
    : (Math.abs(c.n) === c.d ? (c.n < 0 ? "-" : "") : texQ(c)) + body;
function coefficient(rng: Rng): Rational {
  return q(intNonzero(rng, -6, 6), pick(rng, [1, 1, 1, 2, 3, 4]));
}
function inputValue(rng: Rng): Rational {
  if (rng() < 0.55) return q(intNonzero(rng, -4, 4));
  const d = intBetween(rng, 2, 4);
  const n = pick(
    rng,
    Array.from({ length: 2 * d - 1 }, (_, i) => i + 1).filter(
      (v) => v % d !== 0,
    ),
  );
  return q(pick(rng, [-n, n]), d);
}

/** Signed exponents place the corresponding powers in the numerator/denominator. */
type Term = { c: Rational; x: number; y: number };
const term = (c: Rational, x = 0, y = 0): Term => ({ c, x, y });
function termText(t: Term): string {
  const top = power("x", Math.max(t.x, 0)) + power("y", Math.max(t.y, 0));
  const bottom = power("x", Math.max(-t.x, 0)) + power("y", Math.max(-t.y, 0));
  if (!bottom) return scaled(t.c, top);
  const n = Math.abs(t.c.n);
  return (
    (t.c.n < 0 ? "-" : "") +
    frac((n === 1 && top ? "" : n) + top, (t.c.d === 1 ? "" : t.c.d) + bottom)
  );
}
function valueAtPower(v: Rational, e: number): Rational {
  const vector = Array.from({ length: Math.abs(e) }, () => q(0)).concat(q(1));
  const result = evaluatePoly(vector, v);
  return e < 0 ? divQ(q(1), result) : result;
}
function expression(
  rng: Rng,
  x: Rational,
  y: Rational,
  two: boolean,
  shape: number,
) {
  const c = coefficient(rng),
    k = q(intNonzero(rng, -6, 6)),
    one = q(1);
  const e = intBetween(rng, 2, 3),
    f = intBetween(rng, 1, 3);
  if (!two && shape >= 8) {
    // Compare a minus inside the base with a minus in the coefficient.
    const exponent = shape <= 10 ? 2 : 3;
    const negativeBase = shape === 9 || shape === 12;
    const factor = shape === 10 ? q(-intBetween(rng, 1, 3)) : one;
    const base = negativeBase ? q(-x.n, x.d) : x;
    return {
      s: scaled(factor, power(negativeBase ? brackets("-x") : "x", exponent)),
      value: mulQ(factor, valueAtPower(base, exponent)),
    };
  }
  if (!two && shape === 4) {
    const a = intNonzero(rng, -4, 4),
      b = pick(
        rng,
        [-5, -2, 1, 3, 5].filter((n) => n !== a),
      );
    const s = scaled(
      c,
      brackets(renderPoly([q(a), one])) + brackets(renderPoly([q(b), one])),
    );
    return { s, value: mulQ(c, mulQ(addQ(x, q(a)), addQ(x, q(b)))) };
  }
  if (!two && shape === 5) {
    return {
      s: power(brackets("-x"), e),
      value: valueAtPower(q(-x.n, x.d), e),
    };
  }
  const mono = (t: Term) =>
    mulQ(t.c, mulQ(valueAtPower(x, t.x), valueAtPower(y, t.y)));
  const shapes = two
    ? [
        [term(c, 1, 1)],
        [term(c, intBetween(rng, 1, 3), -intBetween(rng, 1, 2))],
        [term(c, -intBetween(rng, 1, 3)), term(pick(rng, [one, k]), 0, f)],
        [term(pick(rng, [one, q(-1)]), e), term(k, 0, f)],
        [term(c, 1), term(k, 0, 1)],
        [term(c, e, f)],
        [term(one, 1, -1), term(c, -1, 1)],
        [term(c, e), term(k, 1, 1)],
        [term(c, intBetween(rng, 1, 2)), term(k, 0, -intBetween(rng, 1, 2))],
      ]
    : [
        [term(c, 1), term(k)],
        [term(c, 1)],
        [term(c, e), term(k)],
        [term(c, e)],
        [],
        [],
        [term(c, -intBetween(rng, 1, 2))],
        [term(c, e), term(k, 1)],
      ];
  const terms = shapes[shape]!;
  return {
    s: joinTerms(terms.map(termText)),
    value: terms.reduce((sum, t) => addQ(sum, mono(t)), q(0)),
  };
}
function substitutions(rng: Rng): Body {
  const two = rng() < 0.5;
  const count = pick(rng, [1, 1, 1, 2, 3, 4]);
  const pool = Array.from({ length: two ? 9 : 8 }, (_, i) => i);
  const powerSet = !two && count >= 3 && rng() < 0.35;
  const shapes = pickDistinct(
    rng,
    powerSet ? [8, 9, 10, 11, 12, 6] : pool,
    count,
  );
  // The same inputs apply to the whole set. A quotient can force a large
  // denominator for every coefficient at those inputs, so redraw the set.
  const { x, y, items } = attempt(400, () => {
    const x = inputValue(rng),
      y = two ? inputValue(rng) : q(1);
    const items = shapes.map((shape) => expression(rng, x, y, two, shape));
    const small = items.every(
      ({ value: v }) =>
        Math.abs(v.n) <= 300 && v.d <= 108 && Math.abs(v.n) <= 125 * v.d,
    );
    return small ? { x, y, items } : null;
  });
  const given = [
    math("x=" + texQ(x)),
    ...(two ? [math("y=" + texQ(y))] : []),
  ].join(", ");
  const substituted = (s: string) =>
    s
      .replace(/([0-9}xy)])(?=[xy]|\\left\()/g, "$1\\times ")
      .replace(/[xy]/g, (symbol) => {
        const v = symbol === "x" ? x : y;
        return v.n < 0 || v.d !== 1 ? brackets(texQ(v)) : texQ(v);
      });
  const worked = items.map(({ s, value }) => {
    const numeric = substituted(s);
    const result = texQ(value);
    return math(`${numeric === result ? s : numeric}=${result}`);
  });
  return {
    content: `${given}일 때 다음 식의 값을 구하시오.\n${numbered(items.map((item) => math(item.s)))}`,
    answer: numbered(items.map((item) => math(texQ(item.value)))),
    solution: `각 문자 자리에 주어진 값을 넣어 계산한다.\n${numbered(worked)}`,
    facts: {
      two: Number(two),
      count,
      xn: x.n,
      xd: x.d,
      yn: y.n,
      yd: y.d,
      ...Object.fromEntries(shapes.map((s, i) => ["shape" + i, s])),
    },
  };
}

const description = {
  count: "항의 개수",
  degree: "다항식의 차수",
  x: "$x$의 계수",
  y: "$y$의 계수",
  x2: "$x^{2}$의 계수",
  constant: "상수항",
};
function attributes(rng: Rng): Body {
  const mode = intBetween(rng, 0, 3);
  const two = rng() < 0.35 && mode !== 1;
  const degree = two ? 1 : mode >= 2 ? 2 : intBetween(rng, 1, 3);
  const asQuotient = !two && rng() < 0.25 && mode < 2;
  const divisor = asQuotient ? intBetween(rng, 2, 6) : 1;
  const draw = () =>
    asQuotient ? q(intNonzero(rng, -8, 8)) : coefficient(rng);
  const a = draw(),
    b = draw(),
    c = draw();
  const terms: Term[] = [];
  if (two) terms.push(term(a, 1), term(b, 0, 1));
  else {
    terms.push(term(a, degree));
    if (degree > 1 && (mode >= 2 || rng() < 0.55)) terms.push(term(b, 1));
  }
  if (mode !== 1 || rng() < 0.65) terms.push(term(c));
  const ordered = shuffle(rng, terms);
  const rendered = ordered.map(termText);
  const scaledTerms = ordered.map((t) => ({ ...t, c: divQ(t.c, q(divisor)) }));
  const normalized = scaledTerms.map(termText);
  // An overall numerical divisor has to be distributed when listing the terms.
  const shown = asQuotient
    ? frac(joinTerms(rendered), String(divisor))
    : joinTerms(rendered);
  const lead = `다항식 ${math(shown)}`;
  const attr = {
    count: q(terms.length),
    degree: q(degree),
    x: scaledTerms.find((t) => t.x === 1)?.c ?? q(0),
    x2: scaledTerms.find((t) => t.x === 2)?.c ?? q(0),
    y: scaledTerms.find((t) => t.y === 1)?.c ?? q(0),
    constant: scaledTerms.find((t) => !t.x && !t.y)?.c ?? q(0),
  };
  const facts = {
    mode,
    two: Number(two),
    degree,
    divisor,
    count: terms.length,
  };
  const note = `항을 부호와 함께 쓰면 ${normalized.map(math).join(", ")}이다.`;
  if (mode === 0)
    return {
      content: lead + "에서 다음을 구하시오.\n(1) 모든 항\n(2) 상수항",
      answer: numbered([
        normalized.map(math).join(", "),
        math(texQ(attr.constant)),
      ]),
      solution:
        note + " 문자가 없는 항은 " + math(texQ(attr.constant)) + "이다.",
      facts,
    };
  if (mode === 1)
    return {
      content: lead + "의 차수를 구하시오.",
      answer: math(String(degree)),
      solution:
        note + " 문자의 지수 중 가장 큰 수는 " + math(String(degree)) + "이다.",
      facts,
    };
  const names: (keyof typeof attr)[] = two
    ? ["constant", "x", "y"]
    : ["x2", "x", "constant", "degree"];
  if (mode === 2)
    return {
      content:
        lead +
        "에서 다음을 구하시오.\n" +
        numbered([
          ...(two ? ["모든 항"] : []),
          ...names.map((k) => description[k]),
        ]),
      answer: numbered([
        ...(two ? [normalized.map(math).join(", ")] : []),
        ...names.map((k) => math(texQ(attr[k]))),
      ]),
      solution:
        note +
        " " +
        names
          .map(
            (k) => description[k] + "의 값은 " + math(texQ(attr[k])) + "이다.",
          )
          .join(" "),
      facts,
    };
  const chosen = two
    ? (["x", "y"] as const)
    : pick(rng, [
        ["count", "x", "constant"],
        ["degree", "x", "constant"],
        ["degree", "x2", "constant"],
        ["x2", "x", "constant"],
        ["x", "constant"],
      ] as const);
  const vars = ["a", "b", "c"];
  const weights = chosen.map(() => pick(rng, [-2, -1, 1, 1, 2]));
  const product = rng() < 0.35;
  const target = product
    ? vars.slice(0, chosen.length).join("")
    : joinTerms(weights.map((w, i) => scaled(q(w), vars[i]!)));
  const answer = chosen.reduce(
    (v, k, i) =>
      product ? mulQ(v, attr[k]) : addQ(v, mulQ(q(weights[i]!), attr[k])),
    q(product ? 1 : 0),
  );
  const givens = chosen
    .map((k, i) => `${math(vars[i]!)}는 ${description[k]}`)
    .join(", ");
  return {
    content: `${lead}에서 ${givens}이다. ${math(target)}의 값을 구하시오.`,
    answer: math(texQ(answer)),
    solution:
      note +
      " " +
      chosen.map((k, i) => math(vars[i] + "=" + texQ(attr[k]))).join(", ") +
      "이므로 " +
      math(target + "=" + texQ(answer)) +
      "이다.",
    facts,
  };
}

/** Each pair gives the same expression in explicit and conventional notation.
 * For a chain of divisions the denominator accumulates factors from the left. */
function notationPair(rng: Rng, shape: number) {
  const k = intBetween(rng, 2, 8),
    d = intBetween(rng, 2, 7);
  const a = pick(rng, [k, -k]);
  const factor = (s: string) => (s.startsWith("-") ? brackets(s) : s);
  const n = factor(String(a)),
    e = intBetween(rng, 2, 3);
  const pair = (raw: string, compact: string) => ({ raw, compact });
  switch (shape) {
    case 0:
      return pair(times(["x", n]), scaled(q(a), "x"));
    case 1: {
      const vs = pickDistinct(rng, ["x", "y", "z"], intBetween(rng, 2, 3));
      return pair(times([...vs, n]), scaled(q(a), vs.sort().join("")));
    }
    case 2: {
      const vs = [
        ...Array<string>(e).fill("x"),
        ...Array<string>(intBetween(rng, 1, 3)).fill("y"),
      ];
      const coefficient = rng() < 0.5 ? a : 1;
      const symbols = power("x", e) + power("y", vs.length - e);
      return pair(
        times(shuffle(rng, coefficient === 1 ? vs : [...vs, n])),
        scaled(q(coefficient), symbols),
      );
    }
    case 3: {
      const b = intNonzero(rng, -6, 6);
      const group = brackets(renderPoly([q(b), q(k)]));
      const c = q(pick(rng, [1, -1]), d);
      return pair(
        times([brackets(times([String(k), "x"]) + signed(b)), factor(texQ(c))]),
        scaled(c, group),
      );
    }
    case 4:
      return pair(divided("x", n), (a < 0 ? "-" : "") + frac("x", String(k)));
    case 5:
      return pair(
        divided(times([n, "x"]), "y"),
        (a < 0 ? "-" : "") + frac(k + "x", "y"),
      );
    case 6: {
      const z = pick(rng, ["z", String(d)]);
      const top = z !== "z" && rng() < 0.5 ? String(k * d + 1) : "x";
      return pair(
        divided(divided(top, "y"), z),
        frac(top, z === "z" ? "yz" : z + "y"),
      );
    }
    case 7: {
      const group = brackets("x" + signed(d));
      return pair(divided(times([group, "y"]), "z"), frac("y" + group, "z"));
    }
    case 8:
      return pair(times([divided("x", "y"), "z"]), frac("xz", "y"));
    case 9:
      return pair(divided("x", brackets(divided("y", "z"))), frac("xz", "y"));
    case 10:
      return pair(
        times(["x", n]) + "-" + divided(String(d), "y"),
        scaled(q(a), "x") + "-" + frac(String(d), "y"),
      );
    case 11: {
      const group = times([String(k), "x"]) + "+" + times([String(d), "y"]);
      const divisor = pick(rng, [
        "z",
        String(
          pick(
            rng,
            [2, 3, 5, 7].filter((p) => k % p !== 0 || d % p !== 0),
          ),
        ),
      ]);
      return pair(
        divided(brackets(group), divisor),
        frac(k + "x+" + d + "y", divisor),
      );
    }
    default: {
      const group = brackets("y" + signed(d));
      return pair(
        times(["x", group, n, group]),
        scaled(q(a), "x" + power(group, 2)),
      );
    }
  }
}
function notation(rng: Rng): Body {
  if (rng() < 0.12) {
    const k = intBetween(rng, 2, 8),
      n = intBetween(rng, 2, 3);
    const factors = shuffle(rng, ["x", "y", ...Array<string>(n - 1).fill("x")]);
    const product = times(factors);
    const quotient = divided(times(shuffle(rng, ["x", String(k), "x"])), "y");
    const pairs = shuffle(rng, [
      { raw: product, compact: power("x", n) + "y", wrong: n + "xy" },
      {
        raw: quotient,
        compact: frac(k + power("x", 2), "y"),
        wrong: frac(2 * k + "x", "y"),
      },
    ]);
    const yes = intBetween(rng, 0, 1);
    return {
      content:
        "다음 등식에서 기호를 올바르게 생략했으면 ○, 잘못 생략했으면 ×를 쓰시오.\n" +
        numbered(
          pairs.map((p, i) =>
            math(p.raw + "=" + (yes === i ? p.compact : p.wrong)),
          ),
        ),
      answer: numbered(pairs.map((_, i) => (yes === i ? "○" : "×"))),
      solution:
        "반복한 인수의 개수는 지수에 나타낸다.\n" +
        numbered(pairs.map((p) => math(p.raw + "=" + p.compact))),
      facts: { judge: 1, count: 2 },
    };
  }
  const restore = rng() < 0.24,
    count = pick(rng, [1, 1, 1, 2, 3, 4]);
  const redundant = restore ? pick(rng, [8, 9]) : -1;
  const shapes = pickDistinct(
    rng,
    Array.from({ length: 13 }, (_, i) => i).filter((s) => s !== redundant),
    count,
  );
  const pairs = shapes.map((s) => notationPair(rng, s));
  const instruction = restore
    ? "식에 숨어 있는 곱셈과 나눗셈을 기호로 드러내어 쓰시오."
    : "다음 식에서 곱셈과 나눗셈 기호를 생략하여 쓰시오.";
  return {
    content:
      instruction +
      "\n" +
      numbered(pairs.map((p) => math(restore ? p.compact : p.raw))),
    answer: numbered(pairs.map((p) => math(restore ? p.raw : p.compact))),
    solution:
      "곱은 계수를 문자 앞에 쓰고 같은 인수는 거듭제곱으로 묶는다. 나누는 식은 분모에 쓴다.\n" +
      numbered(
        pairs.map((p) =>
          math(restore ? p.compact + "=" + p.raw : p.raw + "=" + p.compact),
        ),
      ),
    facts: {
      restore: Number(restore),
      count,
      ...Object.fromEntries(shapes.map((s, i) => ["shape" + i, s])),
    },
  };
}

function classify(rng: Rng): Body {
  const mode = intBetween(rng, 0, 2),
    select = mode !== 2 && rng() < 0.5;
  const a = intNonzero(rng, -8, 8),
    b = intBetween(rng, 2, 9),
    c = coefficient(rng);
  const t = pick(rng, ["x", "y"]);
  const linear = renderPoly([q(b), q(a)]);
  const monomial = scaled(c, power("x", intBetween(rng, 2, 3)));
  const actual =
    mode === 0
      ? [
          linear,
          scaled(q(1, b), "x"),
          frac(renderPoly([q(a), q(1)]), String(b)),
        ]
      : mode === 1
        ? [monomial, String(b), scaled(c, "xy")]
        : [scaled(c, t), scaled(q(b), t), scaled(q(-b), t)];
  const others =
    mode === 0
      ? [
          frac(String(b), "x"),
          renderPoly([q(b), q(0), q(a)]),
          String(a),
          brackets("x" + signed(b)) + "-x",
          `0\\times x${signed(b)}`,
        ]
      : mode === 1
        ? [
            linear,
            renderPoly([q(a), q(0), q(b)]),
            "x-" + b + "y",
            frac("x+" + b, String(b)),
          ]
        : [
            scaled(c, t === "x" ? "y" : "x"),
            scaled(c, power(t, 2)),
            String(a),
            scaled(q(b), "xy"),
          ];
  const eligible = [...new Set(actual)],
    ineligible = [...new Set(others)];
  const count = select ? 2 : intBetween(rng, 1, Math.min(3, eligible.length));
  const yes = pickDistinct(rng, eligible, count);
  const options = shuffle(rng, [
    ...yes,
    ...pickDistinct(rng, ineligible, 5 - count),
  ]);
  const title =
    mode === 0
      ? "일차식"
      : mode === 1
        ? "단항식"
        : math(scaled(q(-1, b), t)) + "와 동류항인 식";
  const ask = select
    ? `${title}을 모두 고르시오. (정답 2개)`
    : `${title}의 개수를 구하시오.`;
  const correct = options.flatMap((s, i) =>
    yes.includes(s) ? [marks[i]!] : [],
  );
  const reason = [
    "식을 정리했을 때 차수가 $1$인 다항식을 찾는다.",
    "항이 하나인 다항식을 찾는다.",
    "문자와 그 문자의 지수가 모두 같은 항을 찾는다.",
  ][mode]!;
  return {
    content:
      "다음 식 중에서 " +
      ask +
      "\n" +
      (select
        ? options.map((s, i) => marks[i] + " " + math(s)).join("\n")
        : options.map(math).join(", ")),
    answer: select ? correct.join(", ") : math(String(count)) + "개",
    solution:
      reason +
      " 조건을 만족하는 식은 " +
      options
        .filter((s) => yes.includes(s))
        .map(math)
        .join(", ") +
      "이다.",
    facts: { mode, select: Number(select), count },
  };
}

function truths(rng: Rng): Body {
  const degree = pick(rng, [1, 2]),
    a = coefficient(rng),
    b = coefficient(rng),
    c = q(intNonzero(rng, -8, 8)),
    x = q(intNonzero(rng, -4, 4));
  const vector = degree === 1 ? [c, a] : [c, a, b];
  const polynomial = renderPoly(vector);
  const fields = [
    { name: "상수항은", v: c },
    { name: "다항식의 차수는", v: q(degree) },
    degree === 2 && rng() < 0.5
      ? { name: "$x^{2}$의 계수는", v: b }
      : { name: "$x$의 계수는", v: a },
    degree === 1
      ? {
          name: `${math("x=" + texQ(x))}일 때 식의 값은`,
          v: evaluatePoly(vector, x),
        }
      : { name: "항의 개수는", v: q(3) },
  ];
  const select = degree === 2 && rng() < 0.55;
  if (select)
    fields.push({
      name: `${math("x=" + texQ(x))}일 때 식의 값은`,
      v: evaluatePoly(vector, x),
    });
  const rows = shuffle(rng, fields);
  const correct = new Set(
    pickDistinct(
      rng,
      rows.map((_, i) => i),
      2,
    ),
  );
  const claims = rows.map((row, i) =>
    correct.has(i) ? row.v : addQ(row.v, q(intBetween(rng, 1, 3))),
  );
  const sentences = rows.map(
    (r, i) => r.name + " " + math(texQ(claims[i]!)) + "이다.",
  );
  const instruction = select
    ? "옳은 설명을 모두 고르시오. (정답 2개)"
    : "다음 설명이 옳으면 ○, 옳지 않으면 ×를 쓰시오.";
  return {
    content:
      `다항식 ${math(polynomial)}에 대하여 ${instruction}\n` +
      (select
        ? sentences.map((s, i) => marks[i] + " " + s).join("\n")
        : numbered(sentences)),
    answer: select
      ? rows.flatMap((_, i) => (correct.has(i) ? [marks[i]!] : [])).join(", ")
      : numbered(rows.map((_, i) => (correct.has(i) ? "○" : "×"))),
    solution: numbered(
      rows.map((r) => r.name + " " + math(texQ(r.v)) + "이다."),
    ),
    facts: { degree, select: Number(select), x: x.n },
  };
}
function compareValues(rng: Rng): Body {
  const order = rng() < 0.4,
    two = rng() < 0.5;
  const count = order ? intBetween(rng, 4, 5) : 5;
  const x = order ? inputValue(rng) : q(intNonzero(rng, -3, 3)),
    y = two ? (order ? inputValue(rng) : q(intNonzero(rng, -3, 3))) : q(1);
  const goal = q(intBetween(rng, -7, 9)),
    odd = intBetween(rng, 0, 4);
  const powers: readonly [number, number][] = two
    ? [
        [1, 0],
        [0, 1],
        [1, 1],
        [2, 0],
        [0, 2],
        [1, -1],
        [-1, 1],
      ]
    : [
        [1, 0],
        [2, 0],
        [3, 0],
        [-1, 0],
        [-2, 0],
      ];
  const seen = new Set<string>();
  const items = pickDistinct(rng, powers, count).map(([i, j], index) =>
    attempt(400, () => {
      const v = mulQ(valueAtPower(x, i), valueAtPower(y, j));
      const factor = mulQ(q(intNonzero(rng, -3, 3)), q(order ? 1 : v.d));
      const base = mulQ(v, factor);
      const shift = order
        ? q(intBetween(rng, -5, 5))
        : subQ(
            index === odd ? addQ(goal, q(intNonzero(rng, -4, 4))) : goal,
            base,
          );
      const result = addQ(base, shift),
        answer = texQ(result);
      if (order && seen.has(answer)) return null;
      seen.add(answer);
      const tex =
        termText(term(factor, i, j)) +
        (shift.n === 0 ? "" : (shift.n > 0 ? "+" : "") + texQ(shift));
      return { tex, result };
    }),
  );
  const labels = order ? ["ㄱ", "ㄴ", "ㄷ", "ㄹ", "ㅁ"] : marks;
  const ranking = items
    .map((v, i) => ({ ...v, i }))
    .sort((a, b) => b.result.n * a.result.d - a.result.n * b.result.d);
  const given = [
    math("x=" + texQ(x)),
    ...(two ? [math("y=" + texQ(y))] : []),
  ].join(", ");
  const ask = order
    ? "식의 값이 큰 것부터 차례대로 기호를 쓰시오."
    : "식의 값이 나머지 넷과 다른 식을 고르시오.";
  return {
    content:
      given +
      "일 때 " +
      ask +
      "\n" +
      items
        .map((v, i) => labels[i] + (order ? ". " : " ") + math(v.tex))
        .join("\n"),
    answer: order ? ranking.map((v) => labels[v.i]).join(", ") : marks[odd]!,
    solution:
      "문자에 주어진 수를 대입하면 각 식의 값은 차례로 " +
      items.map((v) => math(texQ(v.result))).join(", ") +
      "이다. " +
      (order
        ? "이 값들을 큰 것부터 나열하면 " +
          ranking.map((v) => labels[v.i]).join(", ") +
          "이다."
        : "값이 다른 식은 " + marks[odd] + "이다."),
    facts: { two: Number(two), order: Number(order), count },
  };
}
export const M1_TEXTBOOK_EXPRESSION: TypeEntry[] = [
  defType(
    book,
    minor,
    "E01",
    "유리수를 대입하여 여러 식의 값 구하기",
    substitutionSection,
    "기본",
    substitutions,
  ),
  defType(
    book,
    minor,
    "E02",
    "다항식의 항과 계수 조사하기",
    polynomialSection,
    "기본",
    attributes,
  ),
  defType(
    book,
    minor,
    "E03",
    "곱과 몫의 기호 생략·복원과 동치 판별",
    substitutionSection,
    "기본",
    notation,
  ),
  defType(
    book,
    minor,
    "E04",
    "항의 모양과 차수로 식 분류하기",
    polynomialSection,
    "기본",
    classify,
  ),
  defType(
    book,
    minor,
    "E05",
    "다항식의 성질에 관한 설명 판별하기",
    polynomialSection,
    "기본",
    truths,
  ),
  defType(
    book,
    minor,
    "E06",
    "여러 식에 대입한 값 비교하기",
    substitutionSection,
    "응용",
    compareValues,
  ),
];
