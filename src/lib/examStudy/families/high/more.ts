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
import { answerKey } from "./check";
import {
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
    .replace(/(^|[=+\-(])(?=[a-z](?:\^|[+\-)]))/g, (_, lead: string) => `${lead}1`)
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

/** 지금까지 만든 모든 발문. 고른 차례대로 늘어난다. */
export class Taken {
  private readonly exact = new Set<string>();
  private readonly scaled = new Map<string, number[]>();
  has(look: Pick<Look, "exact" | "scaled">): boolean {
    if (this.exact.has(look.exact)) return true;
    const units = this.scaled.get(look.scaled.key) ?? [];
    const u = look.scaled.unit;
    return units.some((v) => v % u === 0 || u % v === 0);
  }
  add(look: Pick<Look, "exact" | "scaled">) {
    this.exact.add(look.exact);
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
  const nums = stem.replace(/\^\{?\d+\}?/g, " ").match(/(?<![\d.])\d+(?![\d.])/g);
  return (nums ?? []).some((t) => Number(t) === Math.abs(Number(m[1])));
}

export function realWrong(item: HighCase): boolean {
  const answer = fitJosa(item.answer);
  const wrong = item.wrong ?? [];
  const own = wrong.slice(0, wrong.length - fillers(wrong, answer));
  const seen = new Set([answerKey(answer)]);
  for (const [value] of own) {
    const text = fitJosa(
      typeof value === "number" || !/[$가-힣ㄱ-ㅎ]/.test(value)
        ? `$${value}$`
        : value,
    );
    seen.add(answerKey(text));
    if (seen.size === 5) return true;
  }
  return false;
}

/** 인쇄되면 안 되는 기계 표기. 수식 안만 본다(이차함수 차시의 시험과 같은 규칙). */
const MACHINE: readonly (readonly [name: string, at: RegExp])[] = [
  ["문자 하나에 괄호", /(?<![a-zA-Z])\([a-zA-Z]\)/],
  ["0에서 뺌", /(?<![\d.])0-[a-zA-Z(\\]/],
  ["0의 제곱", /(?<![\d.])0\^2/],
  ["0을 더함", /[+-]0(?![\d.])/],
  ["겹친 부호", /[+-][+-]/],
  ["계수 1", /(?<![\d.^_{,])1(?=[a-zA-Z(])/],
  ["괄호 없는 음수의 곱", /\\times -/],
  ["빈 묶음", /\(\)|\{\}/],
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

/** 확장 판 유형의 키. 원래 유형의 키 뒤에 판 번호를 붙인다. */
export const EXPANSION_SUFFIX = "~2";

/**
 * 공개한 유형으로 확장 판의 저작 형식을 만든다. 풀이 함수는 같다. `m.wrong`이 있으면 이웃한 수로 채운 오답을
 * 걷어내고 그 자리에 실제 잘못된 풀이의 오답을 붙인다.
 */
export function widen(s: HighSpec, m: More<never>): HighSpec {
  const extra = m.wrong as ((...a: unknown[]) => readonly Wrong[]) | undefined;
  return {
    ...s,
    key: `${s.key}${EXPANSION_SUFFIX}`,
    more: m as unknown as More,
    ...(extra && {
      make: (...args: unknown[]) => {
        const item = s.make(...args);
        const w = item.wrong ?? [];
        const own = w.slice(0, w.length - fillers(w, fitJosa(item.answer)));
        return { ...item, wrong: [...own, ...extra(...args)] };
      },
    }),
  };
}

export type Look = {
  item: HighCase;
  stem: string;
  answer: string;
  exact: string;
  scaled: { key: string; unit: number };
};
/** 조건 하나로 문항을 가볍게 만들어 본다. 풀이 함수가 던지면 `undefined`. */
export function lookAt(s: HighSpec, args: readonly unknown[]): Look | undefined {
  const forms = (typeof s.prompt === "string" ? [s.prompt] : s.prompt).map(
    template,
  );
  try {
    const item = s.make(...args);
    const stem = forms[item.form ?? 0].print(item.slots);
    return {
      item,
      stem,
      answer: answerKey(fitJosa(item.answer)),
      exact: stemKey(stem),
      scaled: scaledKey(stem),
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
export function pickMore(
  s: HighSpec,
  prior: readonly (readonly unknown[])[],
  taken: Taken,
  full: (args: readonly unknown[]) => boolean | string,
  places?: Map<string, number>,
): unknown[][] {
  const more = s.more;
  if (!more) throw Error(`${s.key} 확장 조건이 없습니다.`);
  const memo = new Map<object, boolean | string>();
  const judge = (c: { args: unknown[] }) => {
    if (!memo.has(c)) memo.set(c, full(c.args));
    return memo.get(c)!;
  };
  const branches = new Map<string, number>();
  const answers = new Map<string, number>();
  const add = (m: Map<string, number>, k: string) =>
    m.set(k, (m.get(k) ?? 0) + 1);
  for (const args of prior) {
    const l = lookAt(s, args);
    if (!l) throw Error(`${s.key} 공개한 조건을 다시 만들 수 없습니다.`);
    add(branches, l.item.branch);
    add(answers, l.answer);
  }
  const total = prior.length + more.count;
  const lanes = new Map<string, { args: unknown[]; look: Look }[]>();
  for (const b of branches.keys()) lanes.set(b, []);
  for (const args of more.each()) {
    const list = [...(args as readonly unknown[])];
    if (more.test?.(...(list as never[]))) continue;
    const look = lookAt(s, list);
    if (!look || taken.has(look)) continue;
    if (echoes(fitJosa(look.item.answer), look.stem)) continue;
    if (s.format === "객관식" && !realWrong(look.item)) continue;
    const lane = lanes.get(look.item.branch) ?? [];
    lane.push({ args: list, look });
    lanes.set(look.item.branch, lane);
  }
  const out: unknown[][] = [];
  const cap = Math.floor(total / 3);
  const half = Math.floor(total / 2);
  while (out.length < more.count) {
    // 가장 적게 뽑힌 갈래부터. 같으면 먼저 나온 갈래부터.
    const order = [...lanes.keys()].sort(
      (a, b) => (branches.get(a) ?? 0) - (branches.get(b) ?? 0),
    );
    let picked = false;
    for (const b of order) {
      if ((branches.get(b) ?? 0) >= half) continue;
      const lane = lanes.get(b)!;
      // 앞에서부터 쓸 수 있는 후보를 POOL개까지 모으고, 객관식이면 정답 번호가 가장 적게 쓰인 것을 고른다
      // (앞 묶음 검토의 흠 10 — 정답 번호 쏠림). 버린 후보는 다시 보지 않는다.
      const pool: { c: (typeof lane)[number]; mark: string }[] = [];
      for (let i = 0; i < lane.length && pool.length < (places ? POOL : 1); ) {
        const c = lane[i];
        const verdict =
          taken.has(c.look) || (answers.get(c.look.answer) ?? 0) >= cap
            ? false
            : judge(c);
        if (verdict === false) {
          lane.splice(i, 1);
          continue;
        }
        pool.push({ c, mark: verdict === true ? "" : verdict });
        i++;
      }
      if (!pool.length) continue;
      const best = pool.reduce((x, y) =>
        (places?.get(y.mark) ?? 0) < (places?.get(x.mark) ?? 0) ? y : x,
      );
      lane.splice(lane.indexOf(best.c), 1);
      taken.add(best.c.look);
      add(branches, b);
      add(answers, best.c.look.answer);
      if (places && best.mark) add(places, best.mark);
      out.push(best.c.args);
      picked = true;
      if (picked) break;
    }
    if (!picked)
      throw Error(
        `${s.key} 확장 조건이 모자랍니다. ${out.length}/${more.count} ${JSON.stringify(Object.fromEntries(branches))}`,
      );
  }
  return out;
}
