/**
 * 셈 문항의 검산 — 해설에 적힌 식을 읽어 계산한다. 정답 값과 해설이 말하는 오답 값에 맞는 식이 있는지 보고, 식에 쓴 수가 나오는
 * 대본 문장을 찾아 준다(l1 시범에서 «57달러는 할인을 적용한 값»처럼 틀린 까닭과, 수량 · 수수료 문장이 빠진 근거가 나왔다).
 */

interface Quantity {
  value: number;
  /** 대본에서 찾을 수 — 4시 30분이면 [4, 30] */
  parts: number[];
  clock: boolean;
  raw: string;
}
type Token = Quantity | "+" | "-" | "*" | "/" | "(" | ")" | "=";
export interface Equation {
  text: string;
  value: number;
  ok: boolean;
  /** 식에 쓴 수(마지막 답은 뺀다) */
  operands: Quantity[];
}

const NUMBER = String.raw`\d+(?:,\d{3})*(?:\.\d+)?`;
const CLOCK = /(\d{1,2}):(\d{2})[가-힣]*/y;
const HOURS = /(\d+)\s?시(간)?(?:\s?(\d+)\s?분|\s?(반))?[가-힣]*/y;
const MINUTES = /(\d+)\s?분(?!의)[가-힣]*/y;
const PLAIN = new RegExp(`[$€£]?(${NUMBER})\\s?(%|[가-힣]*)[가-힣]*`, "y");
const SIGNS: Record<string, Token> = {
  "+": "+",
  "-": "-",
  "−": "-",
  "–": "-",
  "×": "*",
  x: "*",
  "*": "*",
  "÷": "/",
  "/": "/",
  "(": "(",
  ")": ")",
  "=": "=",
};

function quantityAt(text: string, at: number): Quantity | null {
  const match = (pattern: RegExp) => {
    pattern.lastIndex = at;
    return pattern.exec(text);
  };
  const clock = match(CLOCK);
  if (clock) {
    const [h, m] = [Number(clock[1]), Number(clock[2])];
    return { value: h * 60 + m, parts: [h, m], clock: true, raw: clock[0] };
  }
  const hours = match(HOURS);
  if (hours) {
    const h = Number(hours[1]);
    const m = hours[4] ? 30 : Number(hours[3] ?? 0);
    return {
      value: h * 60 + m,
      parts: m ? [h, m] : [h],
      clock: !hours[2],
      raw: hours[0],
    };
  }
  const minutes = match(MINUTES);
  if (minutes) {
    const value = Number(minutes[1]);
    return { value, parts: [value], clock: false, raw: minutes[0] };
  }
  const plain = match(PLAIN);
  if (!plain) return null;
  const value = Number(plain[1].replace(/,/g, ""));
  return {
    value: plain[2] === "%" ? value / 100 : value,
    parts: [value],
    clock: false,
    raw: plain[0],
  };
}
const isQuantity = (token: Token | undefined): token is Quantity =>
  typeof token === "object";

interface Run {
  tokens: Token[];
  text: string;
  /** 앞 토막이 «17명 +» 처럼 기호로 끝났다 — «+ 담임 선생님 1명 = 18장» 의 뒤쪽이라 식으로 읽으면 안 된다 */
  partial: boolean;
}
/** 글을 식이 될 수 있는 토막으로 — 다른 글자가 끼거나 수가 연달아 오면 끊는다. */
function runs(text: string): Run[] {
  const found: Run[] = [];
  let tokens: Token[] = [];
  let from = 0;
  const cut = (at: number) => {
    if (tokens.length) {
      const before = found.at(-1)?.tokens.at(-1);
      found.push({
        tokens,
        text: text.slice(from, at).trim(),
        partial: ["+", "-", "*", "/"].some((sign) => sign === before),
      });
    }
    tokens = [];
    from = at;
  };
  for (let at = 0; at < text.length;) {
    if (/\s/.test(text[at])) {
      at += 1;
      continue;
    }
    const quantity = quantityAt(text, at);
    const token = quantity ?? SIGNS[text[at]];
    if (!token) {
      cut(at);
      at += 1;
      from = at;
      continue;
    }
    const last = tokens.at(-1);
    if ((quantity || token === "(") && (isQuantity(last) || last === ")"))
      cut(at);
    if (!tokens.length) from = at;
    tokens.push(token);
    at += quantity ? quantity.raw.length : 1;
  }
  cut(text.length);
  return found;
}

/** 한쪽 값. 식이 안 되면 null. 문장의 괄호가 딸려 온 짝 없는 끝 괄호는 뗀다. */
function evaluate(side: readonly Token[]): number | null {
  const tokens = [...side];
  const count = (sign: Token) => tokens.filter((one) => one === sign).length;
  while (count("(") > count(")") && tokens[0] === "(") tokens.shift();
  while (count(")") > count("(") && tokens.at(-1) === ")") tokens.pop();
  let at = 0;
  const factor = (): number => {
    const token = tokens[at++];
    if (isQuantity(token)) return token.value;
    if (token !== "(") return NaN;
    const value = sum();
    return tokens[at++] === ")" ? value : NaN;
  };
  const product = (): number => {
    let value = factor();
    while (tokens[at] === "*" || tokens[at] === "/")
      value = tokens[at++] === "*" ? value * factor() : value / factor();
    return value;
  };
  function sum(): number {
    let value = product();
    while (tokens[at] === "+" || tokens[at] === "-")
      value = tokens[at++] === "+" ? value + product() : value - product();
    return value;
  }
  const value = sum();
  return at === tokens.length && Number.isFinite(value) ? value : null;
}
const close = (a: number, b: number) => Math.abs(a - b) < 1e-6;

/** 글 속의 «… = …» 식들. 양쪽 다 읽히는 것만 낸다. 시각은 열두 시간을 넘겨도 같은 값으로 본다. */
export function equationsIn(text: string): Equation[] {
  return runs(text.replace(/[«»"'“”‘’]/g, " ")).flatMap((run) => {
    if (run.partial) return [];
    const sides: Token[][] = [[]];
    for (const token of run.tokens)
      if (token === "=") sides.push([]);
      else sides.at(-1)!.push(token);
    const values = sides.map(evaluate);
    if (sides.length < 2 || values.some((value) => value === null)) return [];
    // «쿠키 1개 = 2달러» 는 셈이 아니다
    if (sides.every((side) => side.length === 1)) return [];
    const clock = run.tokens.some((one) => isQuantity(one) && one.clock);
    const value = values.at(-1)!;
    return [
      {
        text: run.text.replace(/\s+[가-힣]+$/, ""),
        value,
        ok: values.every(
          (one) =>
            close(one!, value) || (clock && close((one! - value) % 720, 0)),
        ),
        operands: sides
          .slice(0, -1)
          .filter((side) => side.length > 1)
          .flatMap((side) => side.filter(isQuantity)),
      },
    ];
  });
}
/** 글 속의 수 — 해설이 말하는 보기 값을 찾는 데 쓴다. */
const quantitiesIn = (text: string) =>
  runs(text).flatMap(({ tokens }) => tokens.filter(isQuantity));

const ONES =
  "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(
    " ",
  );
const TENS = "twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
/** 영어 문장의 수(숫자 · 낱말). */
export function numbersInEnglish(text: string): number[] {
  const found: number[] = [];
  let open: number | null = null;
  const flush = () => {
    if (open !== null) found.push(open);
    open = null;
  };
  for (const word of text.toLowerCase().match(/\d[\d,]*(?:\.\d+)?|[a-z]+/g) ??
    []) {
    const one = ONES.indexOf(word);
    const ten = TENS.indexOf(word);
    if (/^\d/.test(word)) {
      flush();
      found.push(Number(word.replace(/,/g, "")));
    } else if (word === "hundred" || word === "thousand")
      open = (open ?? 1) * (word === "hundred" ? 100 : 1000);
    else if (ten >= 0) {
      if (open === null || open % 100) flush();
      open = (open ?? 0) + (ten + 2) * 10;
    } else if (one >= 0) {
      // 스물 «다섯», 이백 «열» 은 잇고, 네 시 «서른»은 끊는다
      const joins =
        open !== null &&
        open > 0 &&
        (open % 100 === 0 || (one < 10 && open % 10 === 0 && open % 100 >= 20));
      if (!joins) flush();
      open = (open ?? 0) + one;
    } else if (!(word === "and" && open !== null && open % 100 === 0)) flush();
  }
  flush();
  return found;
}

/** 해설의 셈에서 막을 것 — 고쳐 쓰라고 되먹일 말로 낸다. */
export function arithmeticIssues(item: {
  lines: readonly { text: string }[];
  choices: readonly string[];
  answer: number;
  explanation: string;
}): string[] {
  const equations = equationsIn(item.explanation);
  const issues = equations
    .filter(({ ok }) => !ok)
    .map(({ text }) => `해설의 식 «${text}» 이 맞지 않습니다.`);
  const solved = (value: number) =>
    equations.some((one) => one.ok && close(one.value, value));
  const values = item.choices.map((choice) => {
    const found = quantitiesIn(choice);
    return found.length === 1 ? found[0].value : null;
  });
  const right = values[item.answer - 1];
  if (right !== null && right !== undefined && !solved(right))
    issues.push(
      `해설에 정답 «${item.choices[item.answer - 1]}» 이 나오는 식이 없습니다 — «4 × 6 - 3 = 21» 처럼 숫자와 기호로 적습니다.`,
    );
  const spoken = new Set(
    item.lines.flatMap(({ text }) => numbersInEnglish(text)),
  );
  const told = quantitiesIn(item.explanation);
  values.forEach((value, at) => {
    if (value === null || at === item.answer - 1 || solved(value)) return;
    const mention = told.find((one) => close(one.value, value));
    // 대본에 나온 수와 같으면 오답이 아니라 대본을 말한 것일 수 있다
    if (mention && !mention.parts.every((part) => spoken.has(part)))
      issues.push(
        `해설이 오답 «${item.choices[at]}» 을 말하는데 그 값이 나오는 맞는 식이 없습니다 — 식을 적거나 그 보기를 말하지 않습니다.`,
      );
  });
  return issues;
}

/**
 * 정답의 식에 쓴 수가 근거에 없으면 그 수가 나오는 대본 문장의 자리. 한 문장에만 나올 때만 — 둘이면 어느 쪽인지 고르지 않는다.
 * 1 은 «the black one» 처럼 수가 아닐 때가 많아 찾지 않는다.
 */
export function missingEvidence(item: {
  lines: readonly { text: string }[];
  explanation: string;
  answerText: string;
  evidence: ReadonlySet<number>;
}): number[] {
  const equations = equationsIn(item.explanation).filter(({ ok }) => ok);
  const [answer] = quantitiesIn(item.answerText);
  if (!answer) return [];
  const spoken = item.lines.map(({ text }) => numbersInEnglish(text));
  const seen = new Set<number>();
  const found = new Set<number>();
  const visit = (value: number) => {
    if (seen.has(value)) return;
    seen.add(value);
    for (const equation of equations)
      if (close(equation.value, value))
        for (const operand of equation.operands) {
          const parts = operand.parts.filter((part) => part !== 1);
          const at = spoken.flatMap((numbers, line) =>
            parts.length && parts.every((part) => numbers.includes(part))
              ? [line]
              : [],
          );
          if (at.length === 1 && !item.evidence.has(at[0])) found.add(at[0]);
          visit(operand.value);
        }
  };
  visit(answer.value);
  return [...found];
}
