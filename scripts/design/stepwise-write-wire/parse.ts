import { eq, gt, nt, xt, type Term } from "../../../src/lib/stepwise/equation";

type Span = {
  term: Term;
  start: number;
  bodyStart: number;
  end: number;
};

// PC 자판으로 친 줄: 한글 상태의 x 키는 «ㅌ», Shift 와 함께면 «X» 로 들어온다.
// 글자 수가 같은 바꿈만 한다 — W2 의 항 자리가 원래 글의 자리를 그대로 쓴다.
const normalize = (text: string) =>
  text.replaceAll("−", "-").replace(/[ㅌX]/g, "x");
const MAX_LENGTH = 96;
const MAX_TERMS = 12;

// Keep coefficient arithmetic in the engine's exact integer range.
function safeTerms(terms: Term[], multiplier = 1): number {
  let total = 0;
  for (const term of terms) {
    const magnitude = Math.abs(
      term.k === "x" ? term.c.n : term.k === "n" ? term.v.n : term.m.n,
    );
    const scaled = multiplier * magnitude;
    if (scaled > 1_000_000) throw new SyntaxError();
    total += term.k === "g" ? safeTerms([...term.t], scaled) : scaled;
    if (total > 1_000_000) throw new SyntaxError();
  }
  return total;
}

class Reader {
  private pos = 0;
  private count = 0;

  constructor(private readonly text: string) {
    if (text.length > MAX_LENGTH) throw new SyntaxError();
  }

  peek() {
    while (/\s/.test(this.text[this.pos] ?? "")) this.pos++;
    return this.text[this.pos];
  }

  take(token: string) {
    if (this.peek() !== token) return false;
    this.pos++;
    return true;
  }

  side(depth = 0): Span[] {
    if (depth > 3) throw new SyntaxError();
    const spans: Span[] = [];
    do {
      this.peek();
      const start = this.pos;
      const sign = this.take("-") ? -1 : (this.take("+"), 1);
      this.peek();
      const bodyStart = this.pos;
      const digits = this.text.slice(this.pos).match(/^\d{1,4}/)?.[0];
      if (digits) this.pos += digits.length;
      const afterDigits = this.pos;
      const coefficient = sign * (digits ? Number(digits) : 1);
      let term: Term;
      if (this.take("x")) {
        term = xt(coefficient);
      } else if (this.take("(")) {
        const inner = this.side(depth + 1).map((span) => span.term);
        if (!this.take(")")) throw new SyntaxError();
        term = gt(coefficient, inner);
      } else if (digits) {
        term = nt(coefficient);
        this.pos = afterDigits;
      } else {
        throw new SyntaxError();
      }
      if (++this.count > MAX_TERMS) throw new SyntaxError();
      spans.push({ term, start, bodyStart, end: this.pos });
    } while (this.peek() === "+" || this.peek() === "-");
    return spans;
  }
}

export function readEquation(text: string) {
  try {
    const reader = new Reader(normalize(text));
    const left = reader.side();
    if (!reader.take("=")) throw new SyntaxError();
    const right = reader.side();
    if (reader.peek() !== undefined) throw new SyntaxError();
    const equation = eq(
      left.map(({ term }) => term),
      right.map(({ term }) => term),
    );
    safeTerms([...equation.l, ...equation.r]);
    return { equation, sides: [left, right] };
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    return null;
  }
}

export function readTerms(text: string) {
  try {
    const reader = new Reader(normalize(text));
    const terms = reader.side().map(({ term }) => term);
    if (reader.peek() !== undefined) throw new SyntaxError();
    safeTerms(terms);
    return terms;
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    return null;
  }
}

export function readNumber(text: string) {
  const number = normalize(text).trim();
  return /^[+-]?\d{1,4}$/.test(number) ? Number(number) : null;
}
