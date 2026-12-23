import type { ArcadeRng } from "./rng";

/**
 * 식으로 답하는 유형(다항식 · 근호 · π · 부등식 · 근)의 보기 넷 — 정답의 두 자리를 따로 바꿔
 * {정답, 하나만 바꿈, 다른 하나만 바꿈, 둘 다 바꿈}으로 낸다.
 * 하나씩만 바꾼 보기 셋을 내면 «나머지와 가장 많이 닮은 것»이 늘 정답이라, 풀지 않고도 고를 수 있다.
 * 바꾸는 자리는 학생이 실제로 틀리는 곳(부호 · 부등호의 방향 · 계수 · 지수 · 근호 안)이다.
 *
 * 보기끼리 값이 같으면 정답이 둘이 된다 — 식을 읽어 값을 견주고(`latexSignature`), 못 읽으면 보기를 내지 않는다.
 */

/* ── 식의 값 ─────────────────────────────────────────────── */

const X = 1.3719;
const Y = 2.2843;

/** 연산대장 답에 나오는 꼴만 읽는 작은 계산기. 모르는 글자가 있으면 던진다. */
function valueOf(latex: string): number {
  const s = latex
    .replace(/\\left|\\right/g, "")
    .replace(/\\quad|\\,|\s+/g, "")
    .replace(/[−–]/g, "-");
  let at = 0;
  const fail = (): never => {
    throw new Error(`읽지 못하는 식: ${latex}`);
  };
  const eat = (token: string) => {
    if (!s.startsWith(token, at)) return false;
    at += token.length;
    return true;
  };
  const group = () => {
    if (!eat("{")) fail();
    const value = sum();
    if (!eat("}")) fail();
    return value;
  };
  const atom = (): number | null => {
    const number = /^\d+(?:\.\d+)?/.exec(s.slice(at))?.[0];
    if (number) {
      at += number.length;
      return Number(number);
    }
    if (eat("x")) return X;
    if (eat("y")) return Y;
    if (eat("\\pi")) return Math.PI;
    if (eat("\\frac")) return group() / group();
    if (eat("\\sqrt")) return Math.sqrt(group());
    if (eat("(")) {
      const value = sum();
      if (!eat(")")) fail();
      return value;
    }
    return null;
  };
  const powered = (): number | null => {
    const base = atom();
    if (base === null || !eat("^")) return base;
    if (s[at] === "{") return base ** group();
    const digit = Number(s[at++]);
    return Number.isInteger(digit) ? base ** digit : fail();
  };
  const product = (): number => {
    let value = powered() ?? fail();
    for (;;) {
      const times = eat("\\times") || eat("\\cdot");
      const next = powered();
      if (next === null) return times ? fail() : value;
      value *= next;
    }
  };
  const sum = (): number => {
    let sign = eat("-") ? -1 : 1;
    let value = sign * product();
    for (;;) {
      if (eat("+")) sign = 1;
      else if (eat("-")) sign = -1;
      else return value;
      value += sign * product();
    }
  };
  const value = sum();
  return at === s.length ? value : fail();
}

/** 답 끝의 단위 — `\,\mathrm{cm}^{2}`. 단위의 숫자는 바꾸지 않는다. */
export function splitUnit(latex: string): { body: string; unit: string } {
  const at = latex.search(/(?:\\,)?\\(?:mathrm|text)\{|\^\{\\circ\}/);
  return at < 0
    ? { body: latex, unit: "" }
    : { body: latex.slice(0, at), unit: latex.slice(at) };
}

const RELATION = /^([^=<>\\]*?)\s*(=|\\ge|\\le|\\gt|\\lt)\s*(.+)$/;
const key = (value: number) => value.toPrecision(9);

/** 두 답이 같은 뜻인지 견주는 글. 근의 차례 · 인수의 차례는 뜻을 바꾸지 않는다. 못 읽으면 null. */
export function latexSignature(latex: string): string | null {
  const { body, unit } = splitUnit(latex);
  try {
    const parts = body.split(/,\s*\\quad\s*/);
    const heads: string[] = [];
    const values = parts.map((part) => {
      const relation = RELATION.exec(part);
      if (relation) heads.push(`${relation[1]!.trim()}${relation[2]}`);
      const value = key(valueOf(relation ? relation[3]! : part));
      if (value === "NaN") throw new Error("값이 없는 식");
      return value;
    });
    // «x=1, y=0» 은 자리마다 이름이 있고 «x=1, 2» 는 근의 모임이다
    const roots = heads.length < 2;
    if (roots && new Set(values).size < values.length) return null;
    return JSON.stringify([heads, roots ? [...values].sort() : values, unit]);
  } catch {
    return null;
  }
}

/* ── 바꾸는 자리 ─────────────────────────────────────────── */

type Edit = { at: number; end: number; put: string }[];

const squareFree = (n: number) => {
  for (let i = 2; i * i <= n; i++) if (n % (i * i) === 0) return false;
  return n > 1;
};
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

type Role = "plain" | "root" | "power" | "under";
function numbersOf(body: string) {
  return [...body.matchAll(/\d+/g)].map((match) => {
    const at = match.index;
    const before = body.slice(0, at);
    const role: Role = before.endsWith("\\sqrt{")
      ? "root"
      : before.endsWith("^{") || before.endsWith("^")
        ? "power"
        : before.endsWith("}{")
          ? "under"
          : "plain";
    return { at, end: at + match[0].length, value: Number(match[0]), role };
  });
}

function swapsFor(value: number, role: Role): number[] {
  if (role === "power") return value > 2 ? [value + 1, value - 1] : [value + 1];
  if (role === "root")
    return [value + 1, value - 1, value + 2, value + 3, value + 4]
      .filter(squareFree)
      .slice(0, 2);
  if (role === "under")
    return value % 2 === 0 && value > 2
      ? [value / 2, value * 2]
      : [value * 2, value + 1];
  if (value === 0) return [];
  return value % 2 === 0
    ? [value / 2, value * 2, value + 1]
    : [value * 2, value + 1, value + 2];
}

const OPPOSITE: Record<string, string> = {
  "\\ge": "\\le",
  "\\le": "\\ge",
  "\\gt": "\\lt",
  "\\lt": "\\gt",
};
const STRICT: Record<string, string> = {
  "\\ge": "\\gt",
  "\\gt": "\\ge",
  "\\le": "\\lt",
  "\\lt": "\\le",
};

/** 앞의 것일수록 흔한 실수 — 부등호 · 부호가 먼저, 수가 다음. */
function editsOf(body: string): { signs: Edit[]; numbers: Edit[] } {
  const signs: Edit[] = [];
  const relation = /\\(?:ge|le|gt|lt)(?![a-z])/.exec(body);
  if (relation) {
    const span = { at: relation.index, end: relation.index + 3 };
    signs.push([{ ...span, put: OPPOSITE[relation[0]]! }]);
    if (!/[1-9]/.test(body))
      signs.push([{ ...span, put: STRICT[relation[0]]! }]);
  }

  const list = /,\s*\\quad/.test(body);
  const roots = list && !/,\s*\\quad\s*y=/.test(body);
  const marks: Edit = [];
  // 항의 부호: 줄 머리 · 등호 뒤 · 근의 머리에는 «−» 를 붙이거나 떼고, 사이의 + − 는 맞바꾼다
  const starts = [
    0,
    ...[...body.matchAll(/=|\\(?:ge|le|gt|lt)|,\s*\\quad/g)].map(
      (match) => match.index + match[0].length,
    ),
  ];
  for (const start of starts) {
    const from = start + /^\s*/.exec(body.slice(start))![0].length;
    const rest = body.slice(from);
    if (!rest || /^[xy]\s*(?:=|\\(?:ge|le|gt|lt))/.test(rest)) continue;
    if (/^0(?!\d)/.test(rest)) continue;
    marks.push(
      rest.startsWith("-")
        ? { at: from, end: from + 1, put: "" }
        : { at: from, end: from, put: "-" },
    );
  }
  for (const match of body.matchAll(/[+-]/g)) {
    if (marks.some((mark) => mark.at === match.index)) continue;
    marks.push({
      at: match.index,
      end: match.index + 1,
      put: match[0] === "+" ? "-" : "+",
    });
  }
  const formula = /\\frac\{(-?\d+) ?- ?(?:\d+)?\\sqrt/.test(body);
  if (roots && !formula) {
    if (marks.length > 1) signs.push(marks);
  } else if (roots) {
    // (p ± √q)/r 의 흔한 실수는 −b 의 부호 — 두 근에서 같이 바꾼다
    signs.push(
      [...body.matchAll(/\\frac\{(-?)(?=\d+ ?[+-] ?(?:\d+)?\\sqrt)/g)].map(
        (match) => {
          const at = match.index + "\\frac{".length;
          return { at, end: at + match[1]!.length, put: match[1] ? "" : "-" };
        },
      ),
    );
  } else {
    // 인수분해 꼴에서 맨 앞에 «−» 를 새로 붙이는 것은 흔한 실수가 아니다
    signs.push(
      ...marks
        .filter((mark) => !(mark.end === mark.at && body.includes("(")))
        .map((mark) => [mark]),
    );
  }

  const numbers: Edit[] = [];
  const found = numbersOf(body);
  const seen = new Set<string>();
  for (const number of found) {
    const id = `${number.role}:${number.value}`;
    if (roots && seen.has(id)) continue;
    seen.add(id);
    const same = roots
      ? found.filter((n) => n.role === number.role && n.value === number.value)
      : [number];
    for (const value of swapsFor(number.value, number.role))
      numbers.push(
        same.map(({ at, end }) => ({ at, end, put: String(value) })),
      );
  }
  return { signs, numbers };
}

const overlaps = (a: Edit, b: Edit) =>
  a.some((x) =>
    b.some((y) =>
      x.at === x.end || y.at === y.end
        ? x.at === y.at && x.end === y.end
        : x.at < y.end && y.at < x.end,
    ),
  );

function apply(body: string, edit: Edit): string {
  let out = body;
  // 같은 자리면 바꾸기를 끼워 넣기보다 먼저 — 거꾸로 하면 끼운 «−» 를 바꾸고 옛 수가 남는다(6x → 126x)
  for (const { at, end, put } of [...edit].sort(
    (a, b) => b.at - a.at || b.end - a.end,
  ))
    out = out.slice(0, at) + put + out.slice(end);
  return out;
}

/** 교과서에 쓰지 않는 모양 — 약분 안 된 분수 · 계수 1 · 제곱인수가 남은 근호. */
function tidy(body: string): boolean {
  if (/(?<![\d.])1(?=[xy(]|\\sqrt|\\pi)/.test(body)) return false;
  for (const match of body.matchAll(
    /\\frac\{-?(\d+)(?:\\pi|\\sqrt\{\d+\})?\}\{(\d+)\}/g,
  ))
    if (match[2] === "1" || gcd(Number(match[1]), Number(match[2])) !== 1)
      return false;
  if (/\}\{1\}/.test(body)) return false;
  for (const match of body.matchAll(/\\sqrt\{(\d+)\}/g))
    if (!squareFree(Number(match[1]))) return false;
  return true;
}

/** 수 하나를 {그대로, +a, +b, +a+b}로 — 정답이 크기 차례의 어느 자리에나 온다. */
function latticeOf(body: string, rng: ArcadeRng): string[][] {
  return rng.shuffle(numbersOf(body)).flatMap(({ at, end, value, role }) => {
    if (role === "power") return [];
    const put = (n: number) => body.slice(0, at) + n + body.slice(end);
    // 두 배 · 절반(지름과 반지름을 헷갈린 값)을 먼저, 안 되면 가까운 수
    const far =
      role === "root" ? [] : [value, ...(value % 2 ? [] : [-value / 2])];
    const steps = Array.from({ length: 12 }, (_, i) => [i + 1, -i - 1]).flat();
    return [...rng.shuffle(far), ...rng.shuffle(steps)].flatMap((a) =>
      rng
        .shuffle(steps)
        .filter((b) => Math.abs(b) !== Math.abs(a))
        .map((b) => [value + a, value + b, value + a + b])
        .filter((all) => all.every((n) => n > 0))
        .map((all) => all.map(put)),
    );
  });
}

/**
 * 정답을 넣은 보기 넷. `positive` — 답이 음수일 수 없는 물음(길이 · 넓이 …)이라 음수 보기를 내지 않는다.
 * 그런 보기는 풀지 않고도 지운다. `others` 는 같은 유형의 다른 문항 답 — 바꿀 자리가 모자란 답(«0»)에서만 쓴다.
 * 서로 값이 다른 넷을 못 만들면 null.
 */
export function answerChoices(
  latex: string,
  others: readonly string[],
  rng: ArcadeRng,
  positive = false,
): { choices: string[]; answerIndex: number } | null {
  const mine = latexSignature(latex);
  if (mine === null) return null;
  const { body, unit } = splitUnit(latex);
  const { signs, numbers } = editsOf(body);
  const near = [...rng.shuffle(signs), ...rng.shuffle(numbers)];
  const shuffled = (wrong: string[]) => {
    const choices = rng.shuffle([latex, ...wrong]);
    return { choices, answerIndex: choices.indexOf(latex) };
  };
  const distinct = (all: string[]) => {
    const values = all.map(latexSignature);
    if (values.includes(null) || new Set(values).size < all.length)
      return false;
    return (
      !positive ||
      all.every(
        (each) => !each.startsWith("-") && valueOf(splitUnit(each).body) > 0,
      )
    );
  };
  for (let i = 0; i < near.length; i++)
    for (let j = i + 1; j < near.length; j++) {
      const [a, b] = [near[i]!, near[j]!];
      if (overlaps(a, b)) continue;
      const bodies = [
        apply(body, a),
        apply(body, b),
        apply(body, [...a, ...b]),
      ];
      if (!bodies.every(tidy)) continue;
      const wrong = bodies.map((each) => each + unit);
      if (distinct([latex, ...wrong])) return shuffled(wrong);
    }
  if (positive)
    for (const bodies of latticeOf(body, rng)) {
      const wrong = bodies.map((each) => each + unit);
      if (bodies.every(tidy) && distinct([latex, ...wrong]))
        return shuffled(wrong);
    }
  const wrong: string[] = [];
  for (const other of rng.shuffle(others)) {
    if (wrong.length === 3) break;
    if (distinct([latex, ...wrong, other])) wrong.push(other);
  }
  return wrong.length === 3 ? shuffled(wrong) : null;
}
