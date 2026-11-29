import { intBetween, pick } from "../elementary/rng";
import type { Rng } from "../elementary/types";
import { CHOICE_MARKS } from "../problem/choiceCountRule";
import {
  attempt,
  defType,
  intNonzero,
  shuffle,
  signed,
  type Body,
} from "./m1Shared";
import {
  addQ,
  subQ,
  mulQ,
  divQ,
  evaluatePoly,
  renderPoly,
  solveLinear,
} from "./textbookAlgebra";
import { q, texQ, type Rational } from "./textbookArithmetic";
import { eulReul } from "./m2Josa";
import type { TypeEntry } from "./types";

const nz = (rng: Rng, limit = 6) => intNonzero(rng, -limit, limit);
const lin = (k: number, c: number, v = "x") => renderPoly([q(c), q(k)], v);
const group = (s: string) => `\\left(${s}\\right)`;
const quotient = (s: string, d: number) =>
  d === 1 ? s : `\\dfrac{${s}}{${d}}`;
const factor = (n: number, s: string) =>
  (n === 1 ? "" : n === -1 ? "-" : String(n)) + s;
const join = (lhs: string, rhs: string) =>
  lhs + (rhs.startsWith("-") ? "" : "+") + rhs;
function decimalLine(k: number, c: number): string {
  if (!k) return String(c / 10);
  const term = factor(k / 10, "x");
  return c ? join(term, String(c / 10)) : term;
}
const math = (s: string) => `$${s}$`;
const pair = (a: Rational, b: Rational) => `$a=${texQ(a)}$, $b=${texQ(b)}$`;
const sign = (rng: Rng) => pick(rng, [-1, 1]);

function identityParameters(rng: Rng): Body {
  const mode = intBetween(rng, 0, 10);
  const k = nz(rng),
    c = nz(rng),
    h = nz(rng),
    m = sign(rng) * intBetween(rng, 2, 4);
  const s = sign(rng),
    t = sign(rng),
    d = intBetween(rng, 2, 4);
  let a = q(k),
    b = q(c),
    eq: string,
    comparison: string;
  switch (mode) {
    case 0:
      eq = lin(k, c) + "=" + join(factor(s, "ax"), factor(t, "b"));
      a = q(k * s);
      b = q(c * t);
      comparison = `${factor(s, "a")}=${k},\\quad ${factor(t, "b")}=${c}`;
      break;
    case 1:
      eq = factor(s, "ax") + signed(c) + "=" + join(lin(k, 0), factor(t, "b"));
      a = q(s * k);
      b = q(t * c);
      comparison = `${factor(s, "a")}=${k},\\quad ${factor(t, "b")}=${c}`;
      break;
    case 2:
      eq = `${c}${s < 0 ? "-" : "+"}ax=${join(lin(k, 0), factor(t, "b"))}`;
      a = q(s * k);
      b = q(t * c);
      comparison = `${factor(s, "a")}=${k},\\quad ${factor(t, "b")}=${c}`;
      break;
    case 3:
      eq = "a" + group(lin(m, h)) + "+b=" + lin(m * k, c);
      b = q(c - k * h);
      comparison = `${factor(m, "a")}=${m * k},\\quad ${join(factor(h, "a"), "b")}=${c}`;
      break;
    case 4:
      eq =
        quotient(lin(k, c), d) +
        "=" +
        join("ax", factor(t, quotient("b", Math.abs(m))));
      a = q(k, d);
      b = q(c * Math.abs(m) * t, d);
      comparison = `a=${texQ(a)},\\quad ${factor(t, quotient("b", Math.abs(m)))}=${texQ(q(c, d))}`;
      break;
    case 5:
      eq =
        quotient(lin(k, c), d) +
        "=" +
        quotient("ax" + signed(h), Math.abs(m)) +
        "+b";
      a = q(k * Math.abs(m), d);
      b = subQ(q(c, d), q(h, Math.abs(m)));
      comparison = `${quotient("a", Math.abs(m))}=${texQ(q(k, d))},\\quad ${join(texQ(q(h, Math.abs(m))), "b")}=${texQ(q(c, d))}`;
      break;
    case 6:
      eq = "ax=" + factor(m, group("x-b")) + signed(m * h);
      a = q(m);
      b = q(h);
      comparison = `a=${m},\\quad ${factor(-m, "b")}${signed(m * h)}=0`;
      break;
    case 7:
      eq =
        group("a" + signed(h)) + "x" + signed(c) + "=" + join(lin(k, 0), "b");
      a = q(k - h);
      comparison = `a${signed(h)}=${k},\\quad b=${c}`;
      break;
    case 8:
      eq = `${lin(k, 0)}+a+b=bx${signed(c)}`;
      b = q(k);
      a = q(c - k);
      comparison = `b=${k},\\quad a+b=${c}`;
      break;
    case 10:
      eq =
        join(join(String(c), "ax"), lin(h, 0)) +
        "=" +
        factor(m, group(lin(1, k))) +
        "+b";
      a = q(m - h);
      b = q(c - m * k);
      comparison = `a${signed(h)}=${m},\\quad ${join(String(m * k), "b")}=${c}`;
      break;
    default: {
      eq = factor(m, group(lin(k, c))) + "=a" + group(lin(-k, -c));
      a = q(-m);
      const answer = math(texQ(a));
      return {
        content: `다음 등식이 $x$에 대한 항등식이 되도록 하는 상수 $a$의 값을 구하시오.\n$${eq}$`,
        answer,
        solution: `두 괄호 안의 식은 부호가 반대이다. 오른쪽을 왼쪽과 같은 괄호로 묶으면 계수는 $-a$이므로 $-a=${m}$이다. 따라서 $a=${texQ(a)}$이다.`,
        facts: { mode, k, c, m },
      };
    }
  }
  const goal = pick(rng, ["pair", "pair", "a+b", "a-b", "ab"]);
  const ask =
    goal === "pair" ? "상수 $a$, $b$의 값을 각각" : `$${goal}$의 값을`;
  const result =
    goal === "a+b" ? addQ(a, b) : goal === "a-b" ? subQ(a, b) : mulQ(a, b);
  return {
    content: `다음 등식이 $x$에 대한 항등식일 때, ${ask} 구하시오.\n$${eq}$`,
    answer: goal === "pair" ? pair(a, b) : math(texQ(result)),
    solution:
      `양변의 $x$의 계수와 상수항을 각각 비교하면 $${comparison}$이다.\n따라서 ${pair(a, b)}이다.` +
      (goal === "pair" ? "" : ` 구하는 값은 $${goal}=${texQ(result)}$이다.`),
    facts: { mode, k, c, h, m, s, t, d },
  };
}

type ParameterEquation = {
  tex: string;
  atParameter: (a: Rational) => readonly [Rational, Rational];
  atRoot: (x: Rational) => readonly [Rational, Rational];
};
// After moving everything to the left, the two slices of each bivariate
// expression are affine: one in x for fixed a, one in a for fixed x.
function parameterEquation(rng: Rng, shape: number): ParameterEquation {
  const u = nz(rng),
    v = nz(rng),
    k = nz(rng),
    h = nz(rng),
    c = nz(rng),
    t = nz(rng);
  const d = intBetween(rng, 2, 5),
    e = pick(rng, [1, 2, 3, 4]);
  let tex: string, ax: Rational, x: Rational, a: Rational, constant: Rational;
  switch (shape) {
    case 0:
      tex =
        quotient(join(lin(u, 0), "a"), d) +
        "=" +
        quotient(join(lin(v, 0), lin(k, c, "a")), e);
      ax = q(0);
      x = subQ(q(u, d), q(v, e));
      a = subQ(q(1, d), q(k, e));
      constant = q(-c, e);
      break;
    case 1:
      tex =
        quotient("a" + group(lin(u, h)), d) +
        "=" +
        quotient(join(lin(v, c), factor(k, "a")), e);
      ax = q(u, d);
      x = q(-v, e);
      a = subQ(q(h, d), q(k, e));
      constant = q(-c, e);
      break;
    case 2:
      tex =
        join(lin(u, 0), factor(t, "a")) +
        "=" +
        factor(k, group(join("a", lin(v, 0)))) +
        signed(c);
      ax = q(0);
      x = q(u - k * v);
      a = q(t - k);
      constant = q(-c);
      break;
    case 6: {
      const repeated = join("a", lin(u, 0));
      tex =
        String(h) +
        "-" +
        quotient(repeated, d) +
        "=" +
        (e === 1 ? repeated : quotient(repeated, e));
      a = subQ(q(-1, d), q(1, e));
      x = mulQ(q(u), a);
      ax = q(0);
      constant = q(h);
      break;
    }
    case 7:
      tex =
        quotient(join(lin(u, 0), "a"), d) +
        "=" +
        join(quotient(lin(v, h), e), factor(k, "a"));
      ax = q(0);
      x = subQ(q(u, d), q(v, e));
      a = subQ(q(1, d), q(k));
      constant = q(-h, e);
      break;
    case 8:
      tex =
        quotient("a" + group(lin(u, h)), d) +
        "-" +
        (e === 1
          ? group(join(String(c), factor(k, "ax")))
          : quotient(join(String(c), factor(k, "ax")), e)) +
        "=" +
        t;
      ax = subQ(q(u, d), q(k, e));
      x = q(0);
      a = q(h, d);
      constant = subQ(q(-c, e), q(t));
      break;
    case 4:
      tex = lin(u, h) + "=" + join("ax", String(c));
      ax = q(-1);
      x = q(u);
      a = q(0);
      constant = q(h - c);
      break;
    case 5:
      tex = lin(u, h) + "=" + factor(k, group(join("a", lin(v, 0))));
      ax = q(0);
      x = q(u - k * v);
      a = q(-k);
      constant = q(h);
      break;
    default:
      tex =
        quotient("ax", d) + "=" + join(quotient(lin(k, c, "a"), e), lin(v, 0));
      ax = q(1, d);
      x = q(-v);
      a = q(-k, e);
      constant = q(-c, e);
  }
  return {
    tex,
    atParameter: (val) => [
      evaluatePoly([constant, a], val),
      evaluatePoly([x, ax], val),
    ],
    atRoot: (val) => [
      evaluatePoly([constant, x], val),
      evaluatePoly([a, ax], val),
    ],
  };
}

function inverseParameter(rng: Rng): Body {
  const mode = intBetween(rng, 0, 5),
    shape = intBetween(rng, 0, 8);
  return attempt(400, () => {
    const firstRoot = nz(rng),
      scale = mode === 2 ? intBetween(rng, 2, 3) : 1;
    const x = q(firstRoot * scale);
    const equation = parameterEquation(rng, shape);
    const sliced = equation.atRoot(x);
    if (!sliced[1].n) return null;
    const a = solveLinear(sliced, [q(0)]);
    if (!a.n || Math.abs(a.n) > 40 || a.d > 10 || !equation.atParameter(a)[1].n)
      return null;
    const u = nz(rng),
      v = nz(rng),
      k = nz(rng),
      h = nz(rng),
      d = pick(rng, [2, 4, 5]);
    if (u === v * d) return null;
    const baseShape = intBetween(rng, 0, 3);
    const rhs = q(u * firstRoot + k - d * v * firstRoot, d);
    let base =
      baseShape === 0
        ? quotient(lin(u, k), d) + "=" + renderPoly([rhs, q(v)])
        : factor(d, group(lin(u, k))) +
          "=" +
          lin(d * u + v, d * k - v * firstRoot);
    if (baseShape === 2) {
      if (u + 1 === v) return null;
      base =
        join(quotient(lin(u, k), d), String(1 / d) + group(lin(1, h))) +
        "=" +
        quotient(lin(v, (u + 1 - v) * firstRoot + k + h), d);
    } else if (baseShape === 3) {
      if (u === v) return null;
      base =
        join(
          String(u / 10) + group(lin(1, k)),
          String(-v / 10) + group(lin(1, h)),
        ) +
        "=" +
        String(((u - v) * firstRoot + u * k - v * h) / 10);
    }
    const standard = "상수 $a$의 값을 구하시오.";
    const given = `다음 방정식의 해는 $x=${texQ(x)}$이다. `;
    const common = "두 방정식의 해가 같다. ";
    const equations: string[] = [];
    let stem = given + standard,
      answer = math(texQ(a)),
      lead = "";
    let conclusion = `따라서 $a=${texQ(a)}$이다.`;
    if (mode === 1 || mode === 2 || mode === 3) {
      stem =
        mode === 2
          ? `둘째 방정식의 해는 첫째 방정식의 해의 $${scale}$배이다. ${standard}`
          : common + standard;
      equations.push(base);
      lead = `첫째 방정식의 양변을 정리하면 $x=${firstRoot}$이다. `;
      if (mode === 2) lead += `따라서 둘째 방정식의 해는 $x=${texQ(x)}$이다. `;
      if (mode === 3) {
        stem = common + "공통인 해를 $b$라 할 때, $b-a$의 값을 구하시오.";
        const result = subQ(x, a);
        answer = math(texQ(result));
        conclusion += ` $b=${texQ(x)}$이므로 $b-a=${texQ(result)}$이다.`;
      }
    }
    equations.push(equation.tex);
    if (mode === 4 || mode === 5) {
      let next: string, result: Rational;
      if (mode === 4) {
        const decimals = rng() < 0.5;
        next =
          (decimals ? String(v / 10) + "x" : lin(v, 0)) +
          "-a=" +
          String(decimals ? h / 10 : h);
        result = solveLinear(
          [q(-a.n, a.d), q(v, decimals ? 10 : 1)],
          [q(h, decimals ? 10 : 1)],
        );
        stem = `첫째 방정식의 해는 $x=${texQ(x)}$이다. 이때 둘째 방정식의 해를 구하시오.`;
        answer = math("x=" + texQ(result));
        conclusion += ` 이 값을 둘째 방정식에 넣어 풀면 $x=${texQ(result)}$이다.`;
      } else {
        const b = nz(rng),
          s = q(u, 10),
          t = q(v, 10);
        if (u === v) return null;
        const w = (u - v) * b + k;
        if (!w) return null;
        const decimal = (n: number) => String(n / 10);
        next =
          decimal(u) +
          "x" +
          (k < 0 ? "" : "+") +
          decimal(k) +
          "=" +
          join(decimal(v) + "x", decimal(w));
        result = solveLinear([q(k, 10), s], [q(w, 10), t]);
        stem = `첫째 방정식의 해는 $x=${texQ(x)}$이고 둘째 방정식의 해는 $x=b$이다. 상수 $a$, $b$의 값을 각각 구하시오.`;
        answer = pair(a, result);
        conclusion += ` 둘째 방정식의 양변에 $10$을 곱하여 정리하면 $b=${texQ(result)}$이다.`;
      }
      if (Math.abs(result.n) > 100 || result.d > 25) return null;
      equations.push(next);
    }
    return {
      content: [stem, ...equations.map(math)].join("\n"),
      answer,
      solution:
        lead +
        `$a$가 들어 있는 방정식에 $x=${texQ(x)}$${eulReul(x.n)} 대입하여 정리하면 $${renderPoly(sliced, "a")}=0$이다.\n${conclusion}`,
      facts: { mode, shape, firstRoot, scale, an: a.n, ad: a.d },
    };
  });
}

type Judgement = { text: string; yes: boolean; why: string };
type ResponseForm = "select" | "count" | "mark";
function judgments(
  stem: string,
  items: Judgement[],
  form: ResponseForm,
  facts: Body["facts"],
): Body {
  const label = (i: number) =>
    form === "select" ? CHOICE_MARKS[i]! : `(${i + 1})`;
  const marked = items.flatMap((v, i) => (v.yes ? [label(i)] : []));
  const answer =
    form === "select"
      ? marked.join(", ")
      : form === "count"
        ? `$${marked.length}$개`
        : items.map((v, i) => `${label(i)} ${v.yes ? "○" : "×"}`).join("\n");
  return {
    content: [stem, ...items.map((v, i) => `${label(i)} ${v.text}`)].join("\n"),
    answer,
    solution: items.map((v, i) => `${label(i)} ${v.why}`).join("\n"),
    facts,
  };
}

function identityChoice(rng: Rng, kind: number, yes: boolean): Judgement {
  const u = nz(rng),
    v = nz(rng),
    m = sign(rng) * intBetween(rng, 2, 5),
    h = nz(rng);
  let tex: string, why: string;
  if (kind === 0) {
    const rhs = lin(u + m, yes ? v : v + h);
    tex = join(lin(u, v), lin(m, 0)) + "=" + rhs;
    why = `좌변을 정리하면 $${lin(u + m, v)}$이다.`;
  } else if (kind === 1) {
    tex = factor(m, group(lin(u, v))) + "=" + lin(m * u + (yes ? 0 : h), m * v);
    why = `분배법칙으로 전개한 좌변은 $${lin(m * u, m * v)}$이다.`;
  } else if (kind === 2) {
    tex =
      join("y^{2}", lin(u, v)) +
      "=" +
      join("y^{2}", factor(-1, group(lin(-u, yes ? -v : v))));
    why = `양변에서 $y^{2}$을 빼면 좌변은 $${lin(u, v)}$, 우변은 $${lin(u, yes ? v : -v)}$이다.`;
  } else {
    tex = rng() < 0.5 ? lin(u, v) : lin(u, v) + "<" + h;
    return { text: math(tex), yes: false, why: "등호가 없어 항등식이 아니다." };
  }
  return {
    text: math(tex),
    yes,
    why: why + (yes ? " 양변이 항상 같다." : " 양변이 항상 같지는 않다."),
  };
}

function linearChoice(rng: Rng, kind: number, yes: boolean): Judgement {
  const u = nz(rng),
    m = nz(rng),
    v = nz(rng),
    h = nz(rng);
  const quadratic = factor(m, "x^{2}");
  let eq: string, why: string;
  if (yes) {
    const right = lin(u + m, h);
    eq =
      kind % 2 === 0 && rng() < 0.7
        ? join(quadratic, lin(u, v)) + "=" + join(quadratic, right)
        : lin(u, v) + "=" + right;
    why = `모든 항을 좌변에 모아 정리하면 $${lin(-m, v - h)}=0$이다.`;
  } else if (kind === 0) {
    eq = join(quadratic, lin(u, v)) + "=" + lin(m, h);
    why = "이차항이 남는다.";
  } else if (kind === 1) {
    eq = lin(u, v) + "=" + lin(u, v + h);
    why = "양변에서 같은 일차항을 빼면 상수항만 남는다.";
  } else {
    eq =
      kind === 2
        ? join(quadratic, lin(u, v)) + "=" + join(quadratic, lin(u, v + h))
        : lin(u, v);
    why =
      kind === 2
        ? "이차항과 일차항이 모두 소거된다."
        : "등호가 없어 방정식이 아니다.";
  }
  return { text: math(eq), yes, why };
}

function equalityChoice(rng: Rng, kind: number, yes: boolean): Judgement {
  const u = nz(rng),
    v = nz(rng),
    h = nz(rng);
  const variable = kind % 2 || rng() < 0.5;
  const left = variable ? lin(u, v) : String(u) + signed(v);
  const tex = yes
    ? left + "=" + (variable ? lin(h, 0) : String(u + v))
    : kind % 2
      ? left + "<" + h
      : lin(u, v);
  return {
    text: math(tex),
    yes,
    why: yes ? "등호로 두 식을 연결했다." : "등호가 없다.",
  };
}
function classify(rng: Rng): Body {
  const mode = intBetween(rng, 0, 2);
  const form: ResponseForm =
    mode === 2 ? pick(rng, ["select", "mark"]) : pick(rng, ["count", "select"]);
  const target = ["항등식", "일차방정식", "등식"][mode]!;
  const count = form === "select" ? 2 : intBetween(rng, 2, 4);
  const total = form === "select" ? 5 : intBetween(rng, 5, 6);
  const stem =
    form === "select"
      ? `다음 중 ${target}인 것을 모두 고르시오.`
      : form === "count"
        ? `다음 중 ${target}인 것의 개수를 구하시오.`
        : `각 항목에서 ${target}이면 ○, 그렇지 않으면 ×를 쓰시오.`;
  return attempt(100, () => {
    const items = Array.from({ length: total }, (_, i) => {
      const yes = i < count;
      const kind = yes ? i % 3 : (i - count + intBetween(rng, 0, 2)) % 4;
      if (mode === 0) return identityChoice(rng, kind, yes);
      if (mode === 1) return linearChoice(rng, kind, yes);
      return equalityChoice(rng, kind, yes);
    });
    if (new Set(items.map((v) => v.text)).size !== total) return null;
    return judgments(stem, shuffle(rng, items), form, { mode, count });
  });
}

function candidate(rng: Rng): Body {
  const mode = intBetween(rng, 0, 4),
    common = mode === 0,
    mark = mode === 3;
  if (mode === 4) {
    const roots = shuffle(
      rng,
      [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6],
    ).slice(0, 4);
    const items = [roots[0]!, ...roots].map((root, i) => {
      const k = nz(rng),
        c = nz(rng),
        v = k + nz(rng),
        h = c + (k - v) * root;
      const divisor = pick(rng, [2, 4, 5]);
      const lhs =
        i % 3 === 0
          ? quotient(lin(k, c), divisor)
          : i % 3 === 1
            ? decimalLine(k, c)
            : factor(divisor, group(lin(k, c)));
      const rhs =
        i % 3 === 0
          ? renderPoly([q(h, divisor), q(v, divisor)])
          : i % 3 === 1
            ? decimalLine(v, h)
            : lin(v * divisor, h * divisor);
      return {
        text: math(lhs + "=" + rhs),
        yes: root === roots[0],
        why: `양변을 정리하면 $x=${root}$이다.`,
      };
    });
    return judgments(
      "다음 중 해가 서로 같은 두 방정식을 모두 고르시오.",
      shuffle(rng, items),
      "select",
      { mode, count: 2 },
    );
  }
  const count = mode === 2 ? 2 : mark ? intBetween(rng, 1, 3) : 1;
  const total = mark ? intBetween(rng, 4, 5) : 5,
    commonX = q(nz(rng));
  const lead = common
    ? `$x=${texQ(commonX)}$${eulReul(commonX.n)} 해로 갖는 방정식을`
    : "대괄호 안의 수가 방정식의 해인 것을";
  const stem = mark
    ? "각 방정식 옆의 대괄호 안에 해가 주어졌으면 ○, 그렇지 않으면 ×를 쓰시오."
    : lead + (count === 2 ? " 모두 고르시오." : " 고르시오.");
  return attempt(150, () => {
    const items = Array.from({ length: total }, (_, i) => {
      const a = nz(rng),
        b = nz(rng);
      const test = common ? commonX : q(nz(rng), pick(rng, [1, 1, 2, 3]));
      const yes = i < count;
      const l = pick(rng, [1, 2, 3]);
      const r = a * l + nz(rng);
      const root = yes ? test : addQ(test, q(nz(rng, 3)));
      const constant = evaluatePoly([q(l * b), q(l * a - r)], root);
      const rhs = renderPoly([constant, q(r)]);
      const lhs =
        i % 2 && l !== 1 ? factor(l, group(lin(a, b))) : lin(a * l, l * b);
      const left = evaluatePoly([q(l * b), q(l * a)], test),
        right = evaluatePoly([constant, q(r)], test);
      return {
        text: math(lhs + "=" + rhs) + (common ? "" : ` [$${texQ(test)}$]`),
        yes,
        why: `$x=${texQ(test)}$에서 좌변은 $${texQ(left)}$, 우변은 $${texQ(right)}$이다.`,
      };
    });
    if (new Set(items.map((v) => v.text)).size !== total) return null;
    return judgments(stem, shuffle(rng, items), mark ? "mark" : "select", {
      mode,
      count,
      total,
    });
  });
}

// A premise p·a + c = t·b is equivalent to p·a = t·b − c.
// Scaling both sides and adding the same constant yields a true claim;
// changing just one constant or one coefficient breaks it for some b.
function equalityTransform(rng: Rng): Body {
  return attempt(100, () => {
    const mode = intBetween(rng, 0, 2),
      total = mode === 0 ? 5 : intBetween(rng, 3, 5);
    const count = mode === 0 ? 2 : intBetween(rng, 1, total - 1);
    let p = mode === 1 ? 1 : nz(rng),
      t = mode === 1 ? 1 : nz(rng),
      c = 0;
    const premise = () => lin(p, c, "a") + "=" + lin(t, 0, "b");
    const base = premise();
    const items = Array.from({ length: total }, (_, i) => {
      if (mode === 2) {
        p = nz(rng);
        t = nz(rng);
        c = nz(rng);
      }
      const relation = premise(),
        k = nz(rng),
        h = nz(rng),
        yes = i < count;
      const delta = yes ? 0 : nz(rng);
      let claim: string;
      if (i % 2 === 0) {
        const d = intBetween(rng, 2, 5);
        claim =
          renderPoly([q(h), q(p * k, d)], "a") +
          "=" +
          renderPoly([addQ(q(h + delta), q(-c * k, d)), q(t * k, d)], "b");
      } else {
        claim = lin(p * k, h, "a") + "=" + lin(t * k + delta, h - c * k, "b");
      }
      return {
        text: (mode === 2 ? math(relation) + "이면 " : "") + math(claim),
        yes,
        why: yes
          ? `$${relation}$의 양변에 같은 수를 곱한 뒤 같은 수를 더하면 성립한다.`
          : `$${relation}$에서 $b=1$로 두고 $a=${texQ(q(t - c, p))}$${eulReul(q(t - c, p).n)} 대입하면 양변이 다르다.`,
      };
    });
    if (new Set(items.map((v) => v.text)).size !== total) return null;
    const stem =
      mode === 0
        ? `$${base}$일 때 반드시 성립하는 등식을 모두 고르시오.`
        : (mode === 1 ? `$${base}$일 때, ` : "") +
          "각 항목에서 항상 성립하면 ○, 그렇지 않으면 ×를 쓰시오.";
    return judgments(
      stem,
      shuffle(rng, items),
      mode === 0 ? "select" : "mark",
      {
        mode,
        count,
      },
    );
  });
}

function rootCondition(rng: Rng): Body {
  const mode = intBetween(rng, 0, 1),
    k = intBetween(rng, 2, 6),
    m = intBetween(rng, 2, 5);
  const end = intBetween(rng, 3, 9),
    slack = intBetween(rng, 1, k);
  if (mode === 0) {
    // a=m(C-kx) is positive exactly for x=1,...,end.
    const C = k * end + slack;
    const eq = factor(m, group(String(C) + "-" + lin(k, 0))) + "=a";
    return {
      content: `다음 방정식의 해와 $a$가 모두 자연수가 되도록 하는 $a$의 개수를 구하시오.\n$${eq}$`,
      answer: `$${end}$개`,
      solution: `$a$가 양수이려면 $${C}-${k}x>0$이어야 한다. 이 범위의 자연수 $x$는 $1$부터 $${end}$까지이다. 각 값에서 서로 다른 자연수 $a$를 얻으므로 구하는 개수는 $${end}$개이다.`,
      facts: { mode, k, m, C },
    };
  }
  const C = m * end;
  const eq = quotient(join(lin(k + m, 0), "a"), m) + "-" + end + "=x";
  const choices = shuffle(rng, [
    C - intBetween(rng, 1, 5),
    C,
    C + 1,
    C + intBetween(rng, 2, 4),
    C + intBetween(rng, 5, 7),
  ]);
  const chosen = choices.findIndex((a) => a < C);
  return {
    content: [
      `다음 방정식의 해가 양수가 되게 하는 $a$의 값을 고르시오.`,
      math(eq),
      ...choices.map((a, i) => CHOICE_MARKS[i] + " " + math(String(a))),
    ].join("\n"),
    answer: CHOICE_MARKS[chosen]!,
    solution: `양변에 $${m}$${eulReul(m)} 곱하여 정리하면 $${k}x=${C}-a$이다. $x>0$이려면 $a<${C}$이므로 보기에 있는 수 중에서는 $${choices[chosen]}$만 가능하다.`,
    facts: { mode, k, m, C },
  };
}
function proportionalOrDecimalEquation(rng: Rng): Body {
  const mode = intBetween(rng, 0, 2);
  return attempt(300, (): Body | null => {
    const u = nz(rng),
      v = nz(rng),
      h = nz(rng),
      c = nz(rng),
      m = intBetween(rng, 2, 5),
      n = intBetween(rng, 2, 5);
    if (mode === 2) {
      if (m * v === u) return null;
      const target = nz(rng),
        offset = (m * v - u) * target + m * c;
      if (!offset || Math.abs(offset) > 50) return null;
      const eq =
        decimalLine(u, offset) + "=" + factor(m, group(decimalLine(v, c)));
      const x = solveLinear(
        [q(offset, 10), q(u, 10)],
        [q(m * c, 10), q(m * v, 10)],
      );
      return {
        content: `다음 일차방정식의 해를 구하시오.\n$${eq}$`,
        answer: math("x=" + texQ(x)),
        solution: `양변에 $10$을 곱하고 괄호를 풀면 $${lin(u, offset)}=${lin(m * v, m * c)}$이다. 정리하면 $x=${texQ(x)}$이다.`,
        facts: { mode, u, v, c, m, target },
      };
    }
    let eq: string, left: Rational[], right: Rational[];
    if (mode === 0) {
      if (m === n) return null;
      eq = group(lin(u, h)) + ":" + group(lin(v, c)) + "=" + m + ":" + n;
      left = [q(n * h), q(n * u)];
      right = [q(m * c), q(m * v)];
    } else {
      eq =
        group(lin(u, h)) +
        ":" +
        m +
        "=" +
        quotient(lin(v, c), n) +
        ":" +
        pick(rng, ["0.5", "0.25"]);
      const end = eq.endsWith(":0.5") ? 2 : 4;
      left = [q(h, end), q(u, end)];
      right = [q(m * c, n), q(m * v, n)];
    }
    if (subQ(left[1]!, right[1]!).n === 0) return null;
    const x = solveLinear(left, right);
    if (
      !x.n ||
      x.d === 1 ||
      x.d > 18 ||
      Math.abs(x.n) > 25 ||
      (!mode && !evaluatePoly([q(c), q(v)], x).n)
    )
      return null;
    const stem =
      mode === 0
        ? "다음 비례식을 만족시키는 $x$의 값을 구하시오."
        : "다음 비례식의 해를 기약분수 $\\dfrac{a}{b}$로 나타낼 때, $b-a$의 값을 구하시오. (단, $b>0$)";
    const extra = mode === 0 ? "" : ` 따라서 $b-a=${x.d - x.n}$이다.`;
    return {
      content: stem + "\n" + math(eq),
      answer: mode === 0 ? math("x=" + texQ(x)) : math(String(x.d - x.n)),
      solution:
        `외항의 곱과 내항의 곱이 같으므로 $${renderPoly(left)}=${renderPoly(right)}$이다. 정리하면 $x=${texQ(x)}$이다.` +
        extra,
      facts: { mode, u, v, h, c, m, n },
    };
  });
}

function installments(rng: Rng): Body {
  const rate = pick(rng, [10, 15, 20, 25, 30]),
    months = intBetween(rng, 2, 6),
    credit = intBetween(rng, 3, 18) * 500;
  const beforeDiscount = months * intBetween(rng, 4, 24) * 1000,
    price = beforeDiscount + credit;
  const discounted = (beforeDiscount * (100 - rate)) / 100,
    payment = discounted / months;
  const item = pick(rng, [
    "책상 조명",
    "운동화",
    "보조 배터리",
    "이어폰",
    "배낭",
  ]);
  return {
    content: `가격이 $${price}$원인 ${item} 구입에 적립금 $${credit}$원을 사용한다. 남은 금액에서 $${rate}\\%$를 할인받고, 결제 금액을 $${months}$개월에 걸쳐 같은 금액씩 낸다. 매달 낼 금액을 구하시오.`,
    answer: `$${payment}$원`,
    solution: `적립금을 사용한 뒤 남은 금액은 $${price}-${credit}=${beforeDiscount}$원이다.\n할인 후 결제 금액은 $${beforeDiscount}\\times\\dfrac{${100 - rate}}{100}=${discounted}$원이므로 매달 $${discounted}\\div${months}=${payment}$원씩 낸다.`,
    facts: { mode: 0, price, credit, rate, months },
  };
}

function firstIncorrectStep(rng: Rng): Body {
  const mode = intBetween(rng, 1, 3);
  return attempt(100, () => {
    const u = nz(rng),
      v = nz(rng),
      b = nz(rng),
      r = nz(rng);
    const slope = u - v,
      c = b + slope * r;
    if (!slope || !c) return null;
    // Only one arrow is invalid. Later lines must follow the erroneous
    // equation consistently so the question identifies a unique first error.
    const shownC = mode === 1 ? q(c, 10) : q(c);
    const moved = mode === 2 ? addQ(shownC, q(b)) : subQ(shownC, q(b));
    const shownRoot = divQ(moved, q(mode === 3 ? -slope : slope));
    const eq = decimalLine(u, b) + "=" + decimalLine(v, c);
    const steps = [
      lin(u, b) + "=" + renderPoly([shownC, q(v)]),
      lin(slope, 0) + "=" + texQ(moved),
      "x=" + texQ(shownRoot),
    ];
    const explanations = [
      "",
      "양변에 같은 수를 곱할 때에는 상수항에도 그 수를 곱해야 한다.",
      "상수항을 우변으로 옮길 때에는 부호를 바꿔야 한다.",
      "양변을 일차항의 계수로 나눌 때에는 그 부호도 함께 써야 한다.",
    ];
    return {
      content: [
        `다음 방정식의 풀이에서 처음 잘못된 단계의 번호와 원래 방정식의 해를 구하시오.`,
        math(eq),
        ...steps.map((s, i) => `(${i + 1}) $${s}$`),
      ].join("\n"),
      answer: `(${mode}), $x=${r}$`,
      solution: `(${mode})에서 잘못 계산했다. ${explanations[mode]}\n원래 식의 양변에 $10$을 곱하면 $${lin(u, b)}=${lin(v, c)}$이다. 따라서 $${lin(slope, 0)}=${c - b}$이므로 $x=${r}$이다.`,
      facts: { mode, u, v, b, c, r },
    };
  });
}

const section = "방정식과 그 해";
const application = "일차방정식의 활용(해의 응용)";
const families = [
  ["Q01", "항등식의 계수와 상수항 비교", section, "응용", identityParameters],
  [
    "Q02",
    "해의 관계를 이용한 일차방정식의 상수",
    application,
    "응용",
    inverseParameter,
  ],
  ["Q03", "등식·항등식·일차방정식 판별", section, "기본", classify],
  ["Q04", "대입과 풀이로 방정식의 해 판별", section, "기본", candidate],
  [
    "Q05",
    "등식에서 유도한 식의 참과 거짓",
    "등식의 성질",
    "응용",
    equalityTransform,
  ],
  ["Q06", "해의 범위와 자연수 조건", application, "응용", rootCondition],
  [
    "Q07",
    "비례식과 소수 계수 일차방정식의 풀이",
    "일차방정식의 풀이",
    "응용",
    proportionalOrDecimalEquation,
  ],
  [
    "Q08",
    "적립금과 할인 적용 후의 분할 납부액",
    "일차방정식의 활용(증가와 감소, 원가와 정가)",
    "응용",
    installments,
  ],
  [
    "Q09",
    "일차방정식 풀이의 첫 오류와 바른 해",
    "일차방정식의 풀이",
    "응용",
    firstIncorrectStep,
  ],
] as const;
export const M1_TEXTBOOK_EQUATION: TypeEntry[] = families.map(
  ([id, title, unit, tier, gen]) =>
    defType(
      "textbook-20261125",
      "교과서 문자와 식",
      id,
      title,
      unit,
      tier,
      gen,
    ),
);
