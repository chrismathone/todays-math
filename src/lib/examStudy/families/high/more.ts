/**
 * 확장 판의 조건 고르기 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 유형의 `args`와 판 번호는 얼린다. 같은 풀이 함수에 `more`가 고른 조건을 주어 `<키>~2` 유형을 따로 만든다.
 * 고르는 법은 난수를 쓰지 않는다. `each`의 차례대로 세어 갈래마다 줄을 세우고, 지금까지 가장 적게 뽑힌 갈래에서
 * 앞의 것부터 뽑는다. 그래서 언제 만들어도 같은 문항이 나온다.
 *
 * 거르는 것
 * - `test`: 유형이 적은 성립 조건과 계산 부담
 * - 풀이 함수가 던지는 조건(나누어떨어지지 않음 등)
 * - 객관식: 이웃한 수로 채운 오답(`near`)이 보기에 들어가면 버린다. 틀린 보기는 실제 잘못된 풀이의 값만 쓴다.
 * - 이미 있는 발문과 같은 것, 모든 수를 같은 배로 늘인 것(부호를 모두 바꾼 것 포함)
 * - 같은 정답이 유형(원래 판 + 확장 판)의 3분의 1을 넘는 것, 한 갈래가 절반을 넘는 것
 * - 제품의 검산(`verify`)을 지나지 못하는 것
 */
import { normalizeTaskText } from "../../identity";
import { E, answerKey } from "./check";
import { choiceFigureKey, figureKey } from "./figureKey";
import {
  FILLED,
  fitJosa,
  template,
  type HighCase,
  type HighSpec,
  type More,
  type Wrong,
} from "./spec";

/** 띄어쓰기와 표기 차이만 지운 발문 */
export function stemKey(stem: string): string {
  return normalizeTaskText(stem)
    .replace(/\\[td]?frac(?![a-zA-Z])/g, "\\dfrac")
    .replace(/\\(?:left|right|displaystyle)(?![a-zA-Z])/g, "")
    .replace(/([\^_])\{([a-zA-Z0-9])\}/g, "$1$2")
    .replace(/\s+/g, "");
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
/**
 * 수를 모두 같은 정수배로 늘이거나 부호를 모두 바꾼 발문을 찾는 열쇠. 지수는 수로 보지 않는다.
 * `shape`와 `ratio`가 같고 두 `unit` 가운데 하나가 다른 하나의 배수이면 겹친다.
 * `x^2+3x+1`, `2x^2+6x+2`, `-x^2-3x-1`은 겹치고, 수가 하나뿐인 `18`과 `20`은 겹치지 않는다.
 */
export function scaledKey(stem: string): { key: string; unit: number } {
  const nums: number[] = [];
  // 식 안에서 지운 계수 1을 되살린다: `x^2+2x-3`과 `2x^2+4x-6`이 같은 꼴이 되게.
  // 홀로 쓴 `$x$`나 `x=1`처럼 식의 항이 아닌 자리는 건드리지 않는다.
  const shape = stemKey(stem)
    .replace(
      /(^|[=+\-(])(?=[a-z](?:\^|[+\-)]))/g,
      (_, lead: string) => `${lead}1`,
    )
    .replace(
      /(\^\{?)?([+-]?)(\d+)/g,
      (all, hat: string | undefined, sign: string, d: string) => {
        if (hat) return all;
        nums.push(Number(`${sign}${d}`));
        return "#";
      },
    );
  const g = nums.reduce((a, v) => gcd(a, Math.abs(v)), 0) || 1;
  const first = nums.find((v) => v !== 0) ?? 1;
  const unit = Math.sign(first) * g;
  return { key: `${shape}|${nums.map((v) => v / unit).join(",")}`, unit: g };
}

/**
 * 사실상 같은 발문을 찾는 열쇠(HC10102 검토 되풀이 12). 수식마다 문자가 든 두 항 이상의 다항식을 전개하여
 * 계수의 비로 바꾸고(전체를 상수배한 식, 두 인수 사이에서 상수배를 옮긴 식, 인수의 순서), x를 -x로 · y를 -y로
 * 바꾼 네 가지 가운데 가장 작은 것을 쓴다. 수 하나나 단항식은 그대로 두어 다른 수의 조건끼리는 겹치지 않는다.
 * `(4x+6)(4x^2-6x+9)`와 `(2x+3)(8x^2-12x+18)`, `4(x^3-1)`과 `8(x^3+1)`은 겹친다.
 */
export function shapeKey(stem: string): string {
  const text = stem.replace(/\$[^$]*\$/g, "$").replace(/\s+/g, "");
  const chunks = [...stem.matchAll(/\$([^$]*)\$/g)].map((m) =>
    m[1].split(/(=|\\le|\\ge|<|>|,)/).map((side) => {
      try {
        const s = E(side);
        const letters = [...s.keys()].some((k) => k.split("|")[1]);
        // 전체를 상수배한 것을 같다고 보는 것은 괄호로 묶인 식(인수의 곱)뿐이다. 펼친 다항식의 계수는 그 자체가
        // 조건이어서(6개를 더한 «28x²+28x+28») 그대로 견준다.
        if (!(s.size > 1 && letters)) return side.replace(/\s+/g, "");
        return side.includes("(") ? s : { s };
      } catch {
        return side.replace(/\s+/g, "");
      }
    }),
  );
  const flip = (sx: number, sy: number) =>
    chunks
      .map((sides) =>
        sides
          .map((side) => {
            if (typeof side === "string") return side;
            const raw = "s" in side;
            const sum = "s" in side ? side.s : side;
            const terms = [...sum.entries()].map(([k, c]) => {
              const letters = k.split("|")[1];
              const odd = (l: string) =>
                [...letters].filter((v) => v === l).length % 2;
              const sign = (odd("x") ? sx : 1) * (odd("y") ? sy : 1);
              return [k, (sign * Number(c.n)) / Number(c.d)] as const;
            });
            terms.sort((a, b) => (a[0] < b[0] ? -1 : 1));
            const first = raw ? 1 : terms[0][1];
            return terms
              .map(([k, v]) => `${k}:${+(v / first).toFixed(9)}`)
              .join(";");
          })
          .join(""),
      )
      .join("§");
  return `${text}|${[flip(1, 1), flip(-1, 1), flip(1, -1), flip(-1, -1)].sort()[0]}`;
}

/** 지금까지 만든 모든 발문. 고른 차례대로 늘어난다. */
export class Taken {
  private readonly exact = new Set<string>();
  private readonly shapes = new Set<string>();
  private readonly scaled = new Map<string, number[]>();
  has(look: Pick<Look, "exact" | "scaled" | "shape">): boolean {
    if (this.exact.has(look.exact) || this.shapes.has(look.shape)) return true;
    const units = this.scaled.get(look.scaled.key) ?? [];
    const u = look.scaled.unit;
    return units.some((v) => v % u === 0 || u % v === 0);
  }
  /** 고르기를 시험해 볼 때 쓰는 사본(`expansion-dump.ts --probe`) */
  clone(): Taken {
    const t = new Taken();
    for (const v of this.exact) t.exact.add(v);
    for (const v of this.shapes) t.shapes.add(v);
    for (const [k, v] of this.scaled) t.scaled.set(k, [...v]);
    return t;
  }
  add(look: Pick<Look, "exact" | "scaled" | "shape">) {
    this.exact.add(look.exact);
    this.shapes.add(look.shape);
    const list = this.scaled.get(look.scaled.key) ?? [];
    list.push(look.scaled.unit);
    this.scaled.set(look.scaled.key, list);
  }
}

/** 오답 목록 끝의 «정답에서 1, 2, 3씩 떨어진 값»으로 채운 칸의 수 */
function fillers(wrong: readonly Wrong[], answer: string): number {
  const v = Number(/^\$(-?\d+)\$$/.exec(answer)?.[1] ?? NaN);
  if (!Number.isFinite(v)) return 0;
  for (const steps of [
    [1, -1, 2, -2, 3, -3],
    [1, -1, 2, -2, 3],
  ]) {
    const tail = wrong.slice(-steps.length);
    if (
      tail.length === steps.length &&
      tail.every(([w], i) => Number(w) === v + steps[i])
    )
      return steps.length;
  }
  return 0;
}
/** 채운 값 없이 서로 다른 오답 넷이 남는가. `family.ts`의 `pickWrong`과 같은 열쇠로 견준다. */
/**
 * 정답이 수 하나인데 그 수가 발문에 그대로 있으면 풀지 않고 고를 수 있다(앞 묶음 검토의 흠 6).
 * 지수 자리(`^2`)의 수는 세지 않는다.
 */
export function echoes(answer: string, stem: string): boolean {
  const m = /^\$(-?\d+)\$$/.exec(answer.trim());
  if (!m) return false;
  // 부호는 보지 않는다: 발문의 «x-3»에서 3을 읽고 답 −3을 고를 수 있다.
  const nums = stem
    .replace(/\^\{?\d+\}?/g, " ")
    .match(/(?<![\d.])\d+(?![\d.])/g);
  return (nums ?? []).some((t) => Number(t) === Math.abs(Number(m[1])));
}

export function realWrong(item: HighCase): boolean {
  const answer = fitJosa(item.answer);
  const wrong = item.wrong ?? [];
  const own = wrong.length - fillers(wrong, answer);
  // `family.ts`의 `pickWrong`처럼 앞에서부터 서로 다른 넷을 고른다. 고른 넷이 모두 채운 값이 아니고
  // 까닭이 있는 설명이어야 한다(재검토 2-5 · 6: «잘못 계산했다»만으로는 그 값이 나오는지 알 수 없다).
  const seen = new Set([answerKey(answer)]);
  let picked = 0;
  for (const [i, [value, because]] of wrong.entries()) {
    const text = fitJosa(
      typeof value === "number" || !/[$가-힣ㄱ-ㅎ]/.test(value)
        ? `$${value}$`
        : value,
    );
    const k = answerKey(text);
    if (seen.has(k)) continue;
    seen.add(k);
    if (i >= own || FILLED.has(wrong[i]) || vague(because)) return false;
    if (++picked === 4) return true;
  }
  return false;
}
/**
 * 어떤 잘못인지 말하지 않는 오답 설명. 그 보기의 값이 그 잘못에서 나오는지 확인할 수 없다.
 * «…을 잘못 계산했다», «계산이 틀렸다», «잘못 셌다», «빠뜨리거나 더 셌다»가 설명의 전부인 것.
 */
export const vague = (because: string): boolean =>
  /^[^.]*(잘못 (계산했|셌|구했)다|계산이 틀렸다|빠뜨리거나 더 셌다)\.?$/.test(
    because.trim(),
  );

/** 인쇄되면 안 되는 기계 표기. 수식 안만 본다(이차함수 차시의 시험과 같은 규칙). */
const MACHINE: readonly (readonly [name: string, at: RegExp])[] = [
  // 합성함수 · 거듭 합성 · 역함수의 표기 뒤 (x)만 통과시킨다(HC20305 — 총괄 허락): «\circ 함수이름(^{-1})» 뒤에
  // 닫는 괄호가 하나 이상(^{-1} 이 붙어도 된다) 이어진 바로 뒤, 그리고 함수 이름 f · g · h 에 지수(n · 자연수 ·
  // n+1 · n−1 · −1)가 붙은 바로 뒤. 3(x) · (a+b)(x) · x^{2}(x) 는 그대로 잡는다.
  [
    "문자 하나에 괄호",
    /(?<![a-zA-Z])(?<!\\circ\s*[fgh](?:\^\{-1\})?\)+(?:\^\{-1\})?)(?<!(?<![a-zA-Z\\])[fgh]\^(?:\{(?:-1|n|n[+-]1|[1-9]\d*)\}|[1-9]|n))\([a-zA-Z]\)/,
  ],
  ["0에서 뺌", /(?<![\d.])0-[a-zA-Z(\\]/],
  ["0의 제곱", /(?<![\d.])0\^2/],
  ["0을 더함", /[+-]0(?![\d.])/],
  // «+-», «--», 띄어 쓴 «+ -»(HC10101 재검토 8 — 공개-117 · 119의 «kA+-6B»는 총괄이 따로 고친다).
  ["겹친 부호", /[+-]\s*[+-]/],
  ["계수 1", /(?<![\d.^_{,])1(?=[a-zA-Z(])/],
  ["괄호 없는 음수의 곱", /\\times -/],
  // 순열 · 조합의 수 «{}_{n}\mathrm{P}_{r}»의 «{}»는 앞 첨자의 자리여서 막지 않는다(HC10302 — 리드 승인).
  ["빈 묶음", /\(\)|\{\}(?!_)/],
  ["소수점", /\d\.\d/],
];
/** 기계 표기와, 해설 · 채점 기준의 물음표 */
export function machine(text: string, solution = false): string[] {
  const out = [...text.matchAll(/\$([^$\n]+)\$/g)].flatMap(([, math]) =>
    MACHINE.filter(([, at]) => at.test(math)).map(([k]) => `${k}: ${math}`),
  );
  if (solution && /[?？]/.test(text)) out.push("해설의 물음표");
  return out;
}

/** `more.twin`의 열쇠들. 없으면 빈 목록. */
export function twinKeys(s: HighSpec, args: readonly unknown[]): string[] {
  const t = (
    s.more?.twin as
      ((...a: unknown[]) => string | readonly string[]) | undefined
  )?.(...args);
  return t === undefined ? [] : typeof t === "string" ? [t] : [...t];
}

/* ── 확장 판의 글 손질(`More.patch`에서 쓴다) ── */

/**
 * 오답 설명을 바꾼다. `to`가 함수이면 그 오답의 값을 받아 설명이나 [값, 설명]을 돌려준다(설명이 값에 이르지
 * 않을 때 값을 설명대로 다시 계산한다). 같은 설명이 없으면 그대로 둔다.
 */
export function rewrong(
  item: HighCase,
  from: string,
  to: string | ((value: Wrong[0]) => string | Wrong),
): HighCase {
  return {
    ...item,
    wrong: (item.wrong ?? []).map((w): Wrong => {
      if (w[1] !== from) return w;
      const next = typeof to === "string" ? to : to(w[0]);
      return typeof next === "string" ? [w[0], next] : next;
    }),
  };
}

/** 서술형 채점 줄 `at`(steps의 차례)의 한 칸을 바꾼다. 0 만점 · 1 부분 · 2 대안 · 3 오류. */
export function remark(
  item: HighCase,
  at: number,
  part: 0 | 1 | 2 | 3,
  text: string,
): HighCase {
  const line = item.steps[at];
  if (typeof line === "string") throw Error(`${at}번 줄은 채점 줄이 아닙니다.`);
  const next = [...line] as [string, string, string, string];
  next[part] = text;
  return { ...item, steps: item.steps.map((l, i) => (i === at ? next : l)) };
}
/** 서술형 채점 줄 `at`이 기대는 앞 채점 줄(0부터)을 정한다. 앞 값을 쓰지 않는 기준은 `[]`. */
export function reafter(
  item: HighCase,
  at: number,
  after: readonly number[],
): HighCase {
  const line = item.steps[at];
  if (typeof line === "string") throw Error(`${at}번 줄은 채점 줄이 아닙니다.`);
  const next = [line[0], line[1], line[2], line[3], after] as const;
  return { ...item, steps: item.steps.map((l, i) => (i === at ? next : l)) };
}
/** `More.same`의 열쇠들. 없으면 빈 목록. */
export function sameKeys(
  s: HighSpec,
  args: readonly unknown[],
): readonly string[] {
  const f = s.more?.same as
    ((...a: unknown[]) => readonly string[]) | undefined;
  return f ? f(...args) : [];
}
/** 채점 줄이 아닌 줄 `at`을 바꾼다. */
export function reline(item: HighCase, at: number, text: string): HighCase {
  if (typeof item.steps[at] !== "string")
    throw Error(`${at}번 줄은 채점 줄입니다.`);
  return { ...item, steps: item.steps.map((l, i) => (i === at ? text : l)) };
}
/** 해설과 채점 기준의 모든 글에서 바꾼다. 바꿀 것이 없으면 그대로 둔다. */
export function retext(
  item: HighCase,
  from: string | RegExp,
  to: string,
): HighCase {
  const f = (t: string) =>
    typeof from === "string" ? t.split(from).join(to) : t.replace(from, to);
  return {
    ...item,
    steps: item.steps.map((l) =>
      typeof l === "string"
        ? f(l)
        : ([
            ...l.slice(0, 4).map((t) => f(t as string)),
            ...l.slice(4),
          ] as unknown as typeof l),
    ),
  };
}
const numOf = (v: unknown): number | null => {
  const t = String(v).replace(/\$/g, "").trim();
  return /^-?\d+$/.test(t) ? Number(t) : null;
};
/**
 * 수 보기의 정답 자리를 정한다. 보기는 작은 수부터 놓이므로(`family.ts`의 `arrange`) 정답보다 작은 오답의 수가
 * 정답의 자리다. 앞에서부터 서로 다른 오답 넷을 고를 때 작은 것이 `below`개가 되게 오답의 차례를 바꾼다.
 * 그렇게 고를 수 없으면 가장 가까운 개수로 고른다. 오답의 값과 까닭은 바꾸지 않는다.
 */
export function aim(item: HighCase, below: number): HighCase {
  // `roots`인 문항은 무리수 보기도 값으로 견준다(`family.ts`의 `rootValue`와 같은 읽기).
  const read = (v: unknown) => {
    const t = String(v).replace(/\$/g, "").trim();
    const m = /^(-?)(\d*)\\sqrt\{(\d+)\}$/.exec(t);
    return item.roots && m
      ? (m[1] ? -1 : 1) * (m[2] ? Number(m[2]) : 1) * Math.sqrt(Number(m[3]))
      : numOf(v);
  };
  const right = read(item.answer);
  const list = item.wrong ?? [];
  if (right === null) return item;
  const seen = new Set<number>([right]);
  const lo: Wrong[] = [];
  const hi: Wrong[] = [];
  for (const w of list) {
    const v = read(w[0]);
    // 까닭을 말하지 않는 채운 값은 보기로 앞세우지 않는다(재검토 2-5 · 6).
    if (v === null || seen.has(v) || vague(w[1])) continue;
    seen.add(v);
    (v < right ? lo : hi).push(w);
  }
  const k = Math.max(4 - hi.length, Math.min(below, lo.length));
  if (k < 0 || k > lo.length) return item;
  const head = [...lo.slice(0, k), ...hi.slice(0, 4 - k)];
  return {
    ...item,
    wrong: [...head, ...list.filter((w) => !head.includes(w))],
  };
}
/**
 * `aim`의 목표를 고친다: 목표가 ①이 아닌데 `aim`이 정답을 ④에 놓게 되고 정답보다 작은 실제 잘못이 넷 이상이면
 * ⑤로 올린다. 정답보다 작은 잘못이 넷인 문항이 드물어 ⑤가 모자란 차시(HC10104
 * d77aaeef4 재검토 7 — 정답 번호 ⑤가 둘)에서 쓴다. 다른 자리는 그대로 둔다. 읽기는 `aim`과 같다(채운 값 · 같은
 * 값은 세지 않는다).
 */
export function rise(item: HighCase, below: number): number {
  const read = (v: unknown) => {
    const t = String(v).replace(/\$/g, "").trim();
    const m = /^(-?)(\d*)\\sqrt\{(\d+)\}$/.exec(t);
    return item.roots && m
      ? (m[1] ? -1 : 1) * (m[2] ? Number(m[2]) : 1) * Math.sqrt(Number(m[3]))
      : numOf(v);
  };
  const right = read(item.answer);
  if (right === null) return below;
  const seen = new Set<number>([right]);
  let lo = 0;
  let hi = 0;
  for (const w of item.wrong ?? []) {
    const v = read(w[0]);
    if (v === null || seen.has(v) || vague(w[1])) continue;
    seen.add(v);
    if (v < right) lo++;
    else hi++;
  }
  const k = Math.max(4 - hi, Math.min(below, lo));
  // 목표가 ①이면 올리지 않는다(정답보다 큰 잘못이 하나뿐인 유형이 ⑤에만 몰리지 않게).
  return k === 3 && lo >= 4 && below >= 1 ? 4 : below;
}
/**
 * `aim`과 같되, 보기 다섯 가운데 부호만 다른 짝이 «정답과 그 부호를 바꾼 값» 하나뿐이면 그 오답을 걷고 다시
 * 놓는다(HC10104 d77aaeef4 재검토 5 — 짝이 하나뿐이면 풀지 않고 그 둘 가운데서 고른다). 짝이 둘 이상이면 둔다.
 */
export function signSafe(item: HighCase, below: number): HighCase {
  const out = aim(item, below);
  const v = [
    out.answer,
    ...(out.wrong ?? [])
      .filter((w) => !vague(w[1]))
      .slice(0, 4)
      .map((w) => w[0]),
  ].map(numOf);
  const a = v[0];
  if (a === null || a === 0) return out;
  const pairs = v.filter((x) => x !== null && x > 0 && v.includes(-x)).length;
  if (!v.includes(-a) || pairs >= 2) return out;
  return aim(
    { ...item, wrong: (item.wrong ?? []).filter((w) => numOf(w[0]) !== -a) },
    below,
  );
}
/** 조건마다 정해지는 0~4의 수. `aim`의 목표로 쓴다. */
export function seat(args: readonly unknown[]): number {
  let h = 0;
  for (const c of JSON.stringify(args)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % 5;
}

/**
 * ㄱㄴㄷ 문항의 오답을 참인 묶음이 아닌 여섯 묶음 모두로 다시 짓는다. 각 오답의 설명은 그 묶음이 어느 진술을
 * 거꾸로 읽었는지를 적는다(오답 설명이 그 보기의 값에 이른다). 처음 자리는 조건의 해시로 돌려 정답 번호가
 * 한곳에 몰리지 않게 한다.
 */
export function rebox(
  item: HighCase,
  ok: readonly boolean[],
  args: readonly unknown[],
): HighCase {
  const names = ["ㄱ", "ㄴ", "ㄷ"];
  const sets = [[0], [1], [2], [0, 1], [0, 2], [1, 2], [0, 1, 2]];
  const say = (s: number[]) => s.map((i) => names[i]).join(", ");
  const truth = say([0, 1, 2].filter((i) => ok[i]));
  const others = sets.filter((s) => say(s) !== truth);
  const why = (s: number[]) => {
    const yes = [0, 1, 2].filter((i) => s.includes(i) && !ok[i]);
    const no = [0, 1, 2].filter((i) => !s.includes(i) && ok[i]);
    const part = [
      yes.length ? `${say(yes)}이 옳지 않은데 옳다고 보았` : "",
      no.length ? `${say(no)}이 옳은데 옳지 않다고 보았` : "",
    ].filter(Boolean);
    return `${part.join("고, ")}다.`;
  };
  let h = 0;
  for (const c of JSON.stringify(args)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const start = h % others.length;
  const order = others.map((_, i) => others[(start + i) % others.length]);
  return { ...item, wrong: order.map((s) => [say(s), why(s)] as Wrong) };
}

/**
 * 발문의 수 하나를 1 키우거나 부호 하나를 바꾸어도 «읽는 값»이 그대로인 조건이 있는가. 그런 수는 답에 닿지
 * 않아 문항의 조건이 되지 못한다. read 가 던지면 그 바꿈은 읽을 수 없는 발문이므로 세지 않는다.
 */
export function idle(
  slots: readonly string[],
  read: (slots: string[]) => string,
): boolean {
  const base = read([...slots]);
  return slots.some((slot, i) => {
    const numbers = [...slot.matchAll(/(?<![\d.^])\d+/g)].map(
      (m) =>
        slot.slice(0, m.index) +
        String(Number(m[0]) + 1) +
        slot.slice(m.index + m[0].length),
    );
    const signs = [...slot.matchAll(/(?<=[\w)}])[+-]/g)].map(
      (m) =>
        slot.slice(0, m.index) +
        (m[0] === "+" ? "-" : "+") +
        slot.slice(m.index + 1),
    );
    return [...numbers, ...signs].some((next) => {
      try {
        return read(slots.map((v, j) => (i === j ? next : v))) === base;
      } catch {
        return false;
      }
    });
  });
}

/** 확장 판 유형의 키. 원래 유형의 키 뒤에 판 번호를 붙인다. */
export const EXPANSION_SUFFIX = "~2";

/**
 * 공개한 유형으로 확장 판의 저작 형식을 만든다. 풀이 함수는 같다. `m.wrong`이 있으면 이웃한 수로 채운 오답을
 * 걷어내고 그 자리에 실제 잘못된 풀이의 오답을 붙인다.
 */
export function widen(s: HighSpec, m: More<never>): HighSpec {
  const guard = m.guard;
  const recheck = m.recheck;
  const fix = amend(m);
  return {
    ...s,
    key: `${s.key}${EXPANSION_SUFFIX}`,
    more: m as unknown as More,
    // 확장 판의 발문 틀 · 난이도 근거(공개한 판은 그대로 — HC10304 · HC10403 검토, 81ceebf88 · 0da39d001).
    ...(m.prompt && { prompt: m.prompt }),
    ...(m.why && { why: m.why }),
    ...((guard || recheck) && {
      check: ((slots: string[], ...rest: unknown[]) => {
        if (guard && !guard(slots))
          throw Error(`${s.key}${EXPANSION_SUFFIX} 성립 조건을 어긴 발문`);
        if (recheck) return recheck(slots);
        return (s.check as (...a: unknown[]) => ReturnType<HighSpec["check"]>)(
          slots,
          ...rest,
        );
      }) as HighSpec["check"],
    }),
    ...{
      make: (...args: unknown[]) => fix(s.make(...args), ...args),
    },
  };
}

/**
 * 확장 판의 글 고침을 풀이 함수가 만든 문항에 쓴다: `m.wrong`이 있으면 이웃한 수로 채운 오답을 걷고 실제 잘못의
 * 오답을 붙이며, 채운 오답을 걷은 뒤 `m.patch`를 부른다. 공개한 판의 고침(`fixes.ts`)도 같은 차례로 쓴다.
 */
export function amend(
  m: More<never>,
): (item: HighCase, ...args: unknown[]) => HighCase {
  const extra = m.wrong as ((...a: unknown[]) => readonly Wrong[]) | undefined;
  const patch = m.patch as
    ((item: HighCase, ...a: unknown[]) => HighCase) | undefined;
  return (made, ...args) => {
    let item = made;
    if (extra) {
      const w = item.wrong ?? [];
      const own = w.slice(0, w.length - fillers(w, fitJosa(item.answer)));
      item = { ...item, wrong: [...own, ...extra(...args)] };
    }
    // 이웃한 수로 채운 오답은 확장 판의 보기에 쓰지 않는다(HC10101~10103 검토 — 설명대로 해도 그 값이 나오지 않는다).
    if (item.wrong)
      item = { ...item, wrong: item.wrong.filter((w) => !FILLED.has(w)) };
    return patch ? patch(item, ...args) : item;
  };
}

export type Look = {
  item: HighCase;
  stem: string;
  answer: string;
  exact: string;
  scaled: { key: string; unit: number };
  shape: string;
};
/** 조건 하나로 문항을 가볍게 만들어 본다. 풀이 함수가 던지면 `undefined`. */
export function lookAt(
  s: HighSpec,
  args: readonly unknown[],
): Look | undefined {
  const forms = (typeof s.prompt === "string" ? [s.prompt] : s.prompt).map(
    (p) => template(p, s.signed),
  );
  try {
    const item = s.make(...args);
    const stem = forms[item.form ?? 0].print(item.slots);
    // 그림이 있으면 그림의 내용을 세 열쇠에 붙인다(`figureKey.ts`) — 발문이 «그림과 같이»뿐이어도 그림이 다르면 다른
    // 문항이다. 그림이 없으면 발문의 열쇠 그대로.
    const fig = item.figure ? figureKey(item.figure) : "";
    // 보기마다 그림인 문항은 보기 그림(정답의 것과 나머지 모음)도 붙인다 — 보기 글이 모두 «[그림]»이다.
    const choices = item.choiceFigures?.map(choiceFigureKey);
    const tail =
      (fig && `§그림${fig}`) +
      (choices
        ? `§보기그림${choices[0]}|${[...choices.slice(1)].sort().join("|")}`
        : "");
    const scaled = scaledKey(stem);
    return {
      item,
      stem,
      // 보기마다 그림인 문항의 정답은 이름이 아니라 정답 그림으로 센다.
      answer: choices ? choices[0] : answerKey(fitJosa(item.answer)),
      exact: stemKey(stem) + tail,
      scaled: tail ? { ...scaled, key: scaled.key + tail } : scaled,
      shape: shapeKey(stem) + tail,
    };
  } catch {
    return undefined;
  }
}

/**
 * `s.more`로 조건을 고른다. `prior`는 같은 구조로 이미 만든 조건(공개한 `args`)이고, 같은 정답과 갈래의 수를 셀 때
 * 함께 센다. `full`은 제품의 검산까지 지나는지 본다.
 */
/** 객관식 정답 번호를 고르게 할 때 한 번에 견주는 후보 수 */
const POOL = 6;
/**
 * 제품의 검산을 지난 조건의 판정. `mark`는 객관식 정답 번호(그 밖은 빈 글), `twin`은 객관식이면 정답과 보기 다섯의
 * 열쇠다(보기와 정답이 모두 같은 두 문항을 한 문항으로 본다).
 */
export type Verdict = false | { mark: string; twin: string };
export function pickMore(
  s: HighSpec,
  prior: readonly (readonly unknown[])[],
  taken: Taken,
  full: (args: readonly unknown[]) => Verdict,
  places?: Map<string, number>,
  /**
   * 공개한 조건의 판정. 공개한 문항은 확장 판의 `patch`를 지나지 않고 그대로 나가므로, 보기의 열쇠는 원래 유형으로
   * 만든 것과 견주어야 한다. 없으면 `full`.
   */
  published?: (args: readonly unknown[]) => Verdict,
  /**
   * 차시 전체에서 이미 쓴 «같은 수» 열쇠(`More.same`). 공개한 문항의 열쇠로 시작해 고를 때마다 늘어난다.
   * 다른 유형이라도 열쇠가 같은 조건은 고르지 않는다.
   */
  lessonSame?: Set<string>,
  /** `more.count`를 상한으로 본다(공통수학2 부터). 없으면 모자랄 때 던진다(공통수학1 의 두 판). */
  upTo?: boolean,
): unknown[][] {
  const more = s.more;
  if (!more) throw Error(`${s.key} 확장 조건이 없습니다.`);
  const memo = new Map<object, Verdict>();
  const judge = (c: { args: unknown[] }) => {
    if (!memo.has(c)) memo.set(c, full(c.args));
    return memo.get(c)!;
  };
  const own = (args: readonly unknown[]) => twinKeys(s, args);
  const branches = new Map<string, number>();
  const answers = new Map<string, number>();
  const twins = new Set<string>();
  const mine = new Map<string, number>();
  const add = (m: Map<string, number>, k: string) =>
    m.set(k, (m.get(k) ?? 0) + 1);
  for (const args of prior) {
    const l = lookAt(s, args);
    if (!l) throw Error(`${s.key} 공개한 조건을 다시 만들 수 없습니다.`);
    add(branches, l.item.branch);
    add(answers, l.answer);
    for (const t of own(args)) twins.add(`t:${t}`);
    const v = (published ?? full)(args);
    if (v && v.twin) twins.add(`c:${v.twin}`);
  }
  const total = prior.length + more.count;
  const lanes = new Map<string, { args: unknown[]; look: Look }[]>();
  for (const b of branches.keys()) lanes.set(b, []);
  for (const args of more.each()) {
    const list = [...(args as readonly unknown[])];
    if (more.test?.(...(list as never[]))) continue;
    if (more.audit?.(...(list as never[]))) continue;
    // «같은 수» 열쇠가 «!»로 시작하면 그 수가 실수가 아니다(두 수 · 세 수가 없는 조건). 고르지 않는다.
    if (sameKeys(s, list).some((k) => k.startsWith("!"))) continue;
    const look = lookAt(s, list);
    if (!look || taken.has(look)) continue;
    if (echoes(fitJosa(look.item.answer), look.stem)) continue;
    if (s.format === "객관식" && !realWrong(look.item)) continue;
    const lane = lanes.get(look.item.branch) ?? [];
    lane.push({ args: list, look });
    lanes.set(look.item.branch, lane);
  }
  const out: unknown[][] = [];
  // 합이 셋보다 적으면 상한이 0이 되어 아무것도 못 고른다(그런 유형은 늘 «모자랍니다»로 멈췄다). 적어도 하나는
  // 고르게 둔다 — 합이 셋 이상인 유형은 그대로다(HC10104 둘째 회차 검토: 갈래 둘에 하나씩 두 문항).
  const cap = Math.max(1, Math.floor(total / 3));
  const half = Math.floor(total / 2);
  while (out.length < more.count) {
    // 가장 적게 뽑힌 갈래부터. 같으면 먼저 나온 갈래부터.
    const order = [...lanes.keys()].sort(
      (a, b) => (branches.get(a) ?? 0) - (branches.get(b) ?? 0),
    );
    let picked = false;
    for (const b of order) {
      if ((branches.get(b) ?? 0) >= (more.caps?.[b] ?? half)) continue;
      const lane = lanes.get(b)!;
      // 앞에서부터 쓸 수 있는 후보를 POOL개까지 모으고, 객관식이면 정답 번호가 가장 적게 쓰인 것을 고른다
      // (앞 묶음 검토의 흠 10 — 정답 번호 쏠림). 버린 후보는 다시 보지 않는다.
      const pool: {
        c: (typeof lane)[number];
        mark: string;
        twin: string;
        t: readonly string[];
      }[] = [];
      for (let i = 0; i < lane.length && pool.length < (places ? POOL : 1);) {
        const c = lane[i];
        const t = own(c.args);
        const verdict =
          taken.has(c.look) ||
          (answers.get(c.look.answer) ?? 0) >= cap ||
          t.some((k) => twins.has(`t:${k}`)) ||
          (lessonSame && sameKeys(s, c.args).some((k) => lessonSame.has(k)))
            ? false
            : judge(c);
        if (
          verdict === false ||
          (verdict.twin && twins.has(`c:${verdict.twin}`))
        ) {
          lane.splice(i, 1);
          continue;
        }
        // 고를 때만 쓰는 정답 번호(`More.pickMark` — 5f3de374b)가 있으면 그것으로 센다.
        const mark = more.pickMark?.(...(c.args as never[])) ?? verdict.mark;
        pool.push({ c, mark, twin: verdict.twin, t });
        i++;
      }
      if (!pool.length) continue;
      // 이 유형 안에서 덜 쓰인 정답 번호를 먼저, 같으면 차시 전체에서 덜 쓰인 번호를.
      const score = (y: (typeof pool)[number]) =>
        (mine.get(y.mark) ?? 0) * 1000 + (places?.get(y.mark) ?? 0);
      const best = pool.reduce((x, y) => (score(y) < score(x) ? y : x));
      lane.splice(lane.indexOf(best.c), 1);
      taken.add(best.c.look);
      if (lessonSame)
        for (const k of sameKeys(s, best.c.args)) lessonSame.add(k);
      add(branches, b);
      add(answers, best.c.look.answer);
      for (const k of best.t) twins.add(`t:${k}`);
      if (best.twin) twins.add(`c:${best.twin}`);
      if (best.mark) add(mine, best.mark);
      if (places && best.mark) add(places, best.mark);
      out.push(best.c.args);
      picked = true;
      if (picked) break;
    }
    if (!picked) {
      // 한 판으로 만드는 과목(공통수학2 부터)은 `count`가 상한이다 — 모자라면 고른 데까지 낸다(빈 유형만 막는다).
      if (upTo && out.length) break;
      throw Error(
        `${s.key} 확장 조건이 모자랍니다. ${out.length}/${more.count} ${JSON.stringify(Object.fromEntries(branches))}`,
      );
    }
  }
  // 뺀 문항의 정답 번호(`More.keepMarks` — 5f3de374b)를 차시 전체의 수에 더한다.
  if (places) for (const m of more.keepMarks ?? []) add(places, m);
  // 고정표(`More.pinned`): 고른 것이 표와 같은지 보고 표의 차례로 낸다(검토를 지난 문항을 다시 뽑지 않는다 — 1caef2a98).
  if (more.pinned) {
    const key = (a: readonly unknown[]) => JSON.stringify(a);
    const got = new Set(out.map(key));
    if (
      got.size !== more.pinned.length ||
      more.pinned.some((a) => !got.has(key(a)))
    )
      throw Error(`${s.key} 고른 조건이 고정표와 다릅니다.`);
    return more.pinned.map((a) => [...a]);
  }
  return out;
}
