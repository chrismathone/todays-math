/**
 * 저작 쪽 다항식 계산과 지면 표기. 여러 문자와 유리수 계수를 다룬다.
 *
 * 검산(`check.ts`)은 이 파일을 가져오지 않는다. 인쇄된 글을 `equivalence.ts`의 다른 구현으로 다시 읽는다.
 */
import { add, frac, less, mul, num, type Frac } from "../reasoning/high/tex";

export { frac, num, type Frac };
type Mono = Readonly<Record<string, number>>;
type Term = { mono: Mono; c: Frac };
const keyOf = (m: Mono) =>
  Object.keys(m)
    .filter((l) => m[l])
    .sort()
    .map((l) => `${l}${m[l]}`)
    .join("");

/** 정렬: x, y, z의 차수를 먼저, 그다음 나머지 문자를 가나다순으로 본다. */
const PRINT_FIRST = ["x", "y", "z", "t"];
const isMain = (l: string) => PRINT_FIRST.includes(l);

export class P {
  private readonly terms: ReadonlyMap<string, Term>;
  private constructor(list: Iterable<Term>) {
    const map = new Map<string, Term>();
    for (const { mono, c } of list) {
      const k = keyOf(mono);
      const old = map.get(k);
      map.set(k, { mono, c: old ? add(old.c, c) : c });
    }
    for (const [k, t] of map) if (!t.c.n) map.delete(k);
    this.terms = map;
  }
  static num(n: number | Frac): P {
    return new P([{ mono: {}, c: typeof n === "number" ? frac(n) : n }]);
  }
  static v(letter: string): P {
    return new P([{ mono: { [letter]: 1 }, c: frac(1) }]);
  }
  /** 전개된 꼴만 읽는다. 예: `2x^2-3xy+1` */
  static of(text: string): P {
    const out: Term[] = [];
    const re = /([+-]?)(\d*)((?:[a-zA-Z](?:\^\d)?)*)/y;
    let at = 0;
    while (at < text.length) {
      re.lastIndex = at;
      const m = re.exec(text);
      if (!m || !m[0] || (!m[2] && !m[3])) throw Error(`다항식 표기 ${text}`);
      const mono: Record<string, number> = {};
      for (const [, l, e] of m[3].matchAll(/([a-zA-Z])(?:\^(\d))?/g))
        mono[l] = (mono[l] ?? 0) + Number(e ?? 1);
      out.push({ mono, c: frac((m[1] === "-" ? -1 : 1) * Number(m[2] || 1)) });
      at = re.lastIndex;
    }
    return new P(out);
  }
  /** 높은 차수부터의 계수 */
  static coef(cs: readonly number[], letter = "x"): P {
    return new P(
      cs.map((c, i) => ({
        mono: { [letter]: cs.length - 1 - i },
        c: frac(c),
      })),
    );
  }
  plus(o: P | number): P {
    return new P([...this.terms.values(), ...lift(o).terms.values()]);
  }
  minus(o: P | number): P {
    return this.plus(lift(o).times(-1));
  }
  times(o: P | number): P {
    const b = lift(o);
    return new P(
      [...this.terms.values()].flatMap((s) =>
        [...b.terms.values()].map((t) => {
          const mono: Record<string, number> = { ...s.mono };
          for (const [l, e] of Object.entries(t.mono))
            mono[l] = (mono[l] ?? 0) + e;
          return { mono, c: mul(s.c, t.c) };
        }),
      ),
    );
  }
  over(n: number): P {
    return this.times(P.num(frac(1, n)));
  }
  pow(n: number): P {
    let out = P.num(1);
    for (let i = 0; i < n; i++) out = out.times(this);
    return out;
  }
  /** 문자에 식을 대입한다. */
  put(letter: string, value: P | number): P {
    let out = P.num(0);
    for (const { mono, c } of this.terms.values()) {
      const { [letter]: e = 0, ...rest } = mono;
      out = out.plus(new P([{ mono: rest, c }]).times(lift(value).pow(e)));
    }
    return out;
  }
  /** 한 문자의 어떤 차수의 계수(나머지 문자의 식) */
  at(letter: string, e: number): P {
    return new P(
      [...this.terms.values()].flatMap(({ mono, c }) => {
        const { [letter]: k = 0, ...rest } = mono;
        return k === e ? [{ mono: rest, c }] : [];
      }),
    );
  }
  deg(letter = "x"): number {
    return Math.max(
      0,
      ...[...this.terms.values()].map((t) => t.mono[letter] ?? 0),
    );
  }
  get zero(): boolean {
    return !this.terms.size;
  }
  /** 상수인 식의 값 */
  get frac(): Frac {
    if ([...this.terms.keys()].some((k) => k)) throw Error("상수가 아닙니다.");
    return this.terms.get("")?.c ?? frac(0);
  }
  get n(): number {
    const { n, d } = this.frac;
    if (d !== 1) throw Error("정수가 아닙니다.");
    return n;
  }
  /** 한 문자 x의 식으로 나눈 몫과 나머지. 나누는 식의 최고차항은 상수 계수여야 한다. */
  div(o: P, letter = "x"): [P, P] {
    const d = o.deg(letter);
    const lead = o.at(letter, d).frac;
    const x = P.v(letter);
    let quotient = P.num(0);
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    let rest: P = this;
    while (!rest.zero && rest.deg(letter) >= d) {
      const e = rest.deg(letter);
      const t = rest
        .at(letter, e)
        .times(P.num(frac(lead.d, lead.n)))
        .times(x.pow(e - d));
      quotient = quotient.plus(t);
      rest = rest.minus(t.times(o));
      if (d === 0 && rest.zero) break;
    }
    return [quotient, rest];
  }
  /** `$` 없이 쓴 식 */
  get tex(): string {
    return this.print();
  }
  /** 먼저 정리할 문자를 정해 내림차순으로 쓴다. */
  print(first: readonly string[] = PRINT_FIRST): string {
    if (!this.terms.size) return "0";
    const letters = [
      ...first,
      ...[
        ...new Set(
          [...this.terms.values()].flatMap((t) => Object.keys(t.mono)),
        ),
      ]
        .filter((l) => !first.includes(l))
        .sort(),
    ];
    const sorted = [...this.terms.values()].sort((a, b) => {
      for (const l of letters) {
        const d = (b.mono[l] ?? 0) - (a.mono[l] ?? 0);
        if (d) return d;
      }
      return 0;
    });
    return sorted
      .map(({ mono, c }, i) => {
        const body = Object.keys(mono)
          .filter((l) => mono[l])
          .sort((a, b) =>
            isMain(a) !== isMain(b) ? (isMain(a) ? 1 : -1) : a < b ? -1 : 1,
          )
          .map((l) => (mono[l] > 1 ? `${l}^${mono[l]}` : l))
          .join("");
        const minus = less(c, frac(0));
        const size = minus ? mul(c, frac(-1)) : c;
        const head = body && size.n === size.d ? "" : num(size);
        return `${minus ? "-" : i ? "+" : ""}${head}${body}`;
      })
      .join("");
  }
  /** 곱에 쓸 때 항이 여럿이면 괄호로 묶는다. */
  get par(): string {
    return this.terms.size > 1 ? `(${this.tex})` : this.tex;
  }
  eq(o: P | number): boolean {
    return this.minus(o).zero;
  }
}
const lift = (v: P | number) => (typeof v === "number" ? P.num(v) : v);
export const p = (text: string | number) =>
  typeof text === "number" ? P.num(text) : P.of(text);

/** 앞에 붙이는 부호 있는 수: `+3`, `-3`. 0은 빈 글이다. */
export const sgn = (n: number) => (n === 0 ? "" : n > 0 ? `+${n}` : `${n}`);
/** 식에 이어 붙이는 식 */
export const join = (a: string, b: string) =>
  b === "0" ? a : a === "0" ? b : b.startsWith("-") ? a + b : `${a}+${b}`;
/** 음수이면 괄호로 묶은 수 */
export const wrap = (n: number) => (n < 0 ? `(${n})` : `${n}`);
/** `(x-r)` 또는 r이 0이면 `x` */
export const lin = (r: number, letter = "x") =>
  r === 0 ? letter : `(${letter}${sgn(-r)})`;
