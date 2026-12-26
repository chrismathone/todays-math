/**
 * HC20204 H2 — A={k, v, a+p}, B={w, a+d, a²+c} 에서 A∩B={k} 일 때 가능한 모든 a 의 값의 합 서술(심화하 서술형 · 묶음 L).
 *
 * 판단: k∈B 이고 k 는 w 가 아니므로 a+d=k 또는 a²+c=k 로 경우를 나눈다. 경우마다 구한 a 를 되넣어 A∩B 가 정확히
 * {k} 인지 본다 — 후보 셋 가운데 하나는 다른 원소가 함께 겹쳐 버린다. 남은 둘을 더한다.
 *
 * 채점 줄 넷: 경우 나누기 → 일차식의 경우 → 이차식의 경우(두 근) → 버릴 값을 빼고 더하기. 줄마다 흔한 오류와 그
 * 오류대로 끝까지 푼 합을 적는다 — 모두 정답과 다르다(`test` · `audit`).
 *
 * 재검토 HC20204a(붙임 2 의 9): «되넣어 버릴 a 까지 더함»은 기준 3 의 부분 점수(되넣어 확인하지 않음)와 같은 실수라 기준 3 의
 * 흔한 오류로 옮겼다(버리는 a 는 늘 이차식의 근이다). 기준 4 에는 «값만 적고 합을 구하지 않음»을 둔다.
 */
import { eq, int, need, res } from "../../check";
import { spec, type HighCase } from "../../spec";
import { spread } from "../../common1/grid";
import { inter, loose, roster, signed, span, sum, sumTex, uniq } from "./sets";

const KEY = "intersection-two-cases";
/** [k, v, p, w, d, c] — A={k, v, a+p}, B={w, a+d, a²+c}, A∩B={k} */
type Args = [k: number, v: number, p: number, w: number, d: number, c: number];
const A_ = (x: Args, a: number) => [x[0], x[1], a + x[2]];
const B_ = (x: Args, a: number) => [x[3], a + x[4], a * a + x[5]];
const root = (x: Args) => Math.round(Math.sqrt(x[0] - x[5]));
const linear = (x: Args) => x[0] - x[4];
const cands = (x: Args) => [linear(x), -root(x), root(x)];
const repeats = (x: Args, a: number) =>
  new Set(A_(x, a)).size < 3 || new Set(B_(x, a)).size < 3;
const fits = (x: Args, a: number) => {
  const I = inter(uniq(A_(x, a)), uniq(B_(x, a)));
  return I.length === 1 && I[0] === x[0];
};
const valid = (x: Args) => cands(x).filter((a) => fits(x, a));
/** 줄마다의 흔한 오류를 끝까지 이어 간 합 */
export function errorsH2(x: Args) {
  const right = valid(x);
  const r = root(x);
  const wrongLinear = x[0] + x[4];
  return {
    // 기준 1: a²+c=k 인 경우만 세움
    one: sum(right.filter((a) => a !== linear(x))),
    // 기준 2: a+d=k 에서 이항할 때 부호를 틀려 a=k+d 로 구함(되넣어 확인은 함)
    sign:
      sum(right.filter((a) => a !== linear(x))) +
      (fits(x, wrongLinear) ? wrongLinear : 0),
    // 기준 3: 음수인 근이 답이면 «양수인 근만 구함», 아니면 «제곱근을 구하지 않고 a=k−c 로 놓음»
    half: right.includes(-r)
      ? sum(right.filter((a) => a !== -r))
      : sum(right.filter((a) => a !== r)) +
        (fits(x, x[0] - x[5]) ? x[0] - x[5] : 0),
    // 기준 4: 되넣어 버릴 값까지 더함
    all: sum(cands(x)),
  };
}
const said = (v: number) => `가능한 $a$의 값의 합 $${v}$`;

function check(slots: readonly string[]) {
  const [k, v, p, w, d, c, k2] = slots.map(int) as number[];
  need(
    k === k2 && w !== k,
    "교집합의 원소가 A 의 원소가 아니거나 w 와 같습니다.",
  );
  // 다른 길: B 의 원소를 하나씩 k 와 같게 놓아 후보를 모으고, 후보마다 두 집합을 만들어 교집합을 직접 구한다.
  const pool = new Set<number>([k! - d!]);
  const sq = k! - c!;
  need(sq > 0);
  const r = Math.round(Math.sqrt(sq));
  need(r * r === sq, "근이 정수가 아닙니다.");
  pool.add(r).add(-r);
  const ok = [...pool].filter((a) => {
    const A = new Set([k!, v!, a + p!]);
    const B = new Set([w!, a + d!, a * a + c!]);
    const I = [...A].filter((y) => B.has(y));
    return I.length === 1 && I[0] === k;
  });
  need(ok.length >= 2);
  const total = ok.reduce((s, y) => s + y, 0);
  return res(
    said(total),
    [k!],
    [eq("a", k! - d!)],
    [eq("a", -r), eq("a", r)],
    [total],
  );
}

export const intersectionTwoCases = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "심화하",
  title: "교집합이 주어질 때 경우를 나누어 문자 구하기",
  ability: "reasoning",
  plan: "k 가 B 의 어느 원소와 같은지로 경우를 나누고, 경우마다 구한 a 를 되넣어 교집합이 정확히 {k} 인지 확인한 뒤 남은 값을 더한다.",
  why: "교집합의 원소가 B 의 어느 원소와 같은지로 두 경우를 나누고, 각 경우의 a 를 되넣어 다른 원소가 함께 겹치는 값을 버려야 한다.",
  concepts: [2],
  pre: [],
  bundle: "L",
  signed: true,
  prompt:
    "두 집합 $A=\\{@, @, a+@\\}$, $B=\\{@, a+@, a^2+@\\}$에 대하여 $A\\cap B=\\{@\\}$일 때, 가능한 모든 상수 $a$의 값의 합을 구하는 과정을 서술하시오.",
  args: [],
  more: {
    domain:
      "k, v, w 는 1 ~ 9 의 서로 다른 자연수, p, d 는 −5 ~ 5(0 이 아니고 서로 다름), c 는 −8 ~ 8(0 이 아님), k−c 는 제곱수",
    when: "후보 a 셋(a+d=k 의 근 하나, a²+c=k 의 두 근)이 서로 다르고, 그 가운데 꼭 둘이 A∩B={k} 를 만족시킨다. 버리는 하나는 다른 원소가 함께 겹친다. 답이 되는 a 에서 같은 원소를 두 번 쓰지 않는다. 줄마다의 오류를 끝까지 이어 간 합이 모두 정답과 다르다.",
    // 일차식의 값을 버리면 남는 두 근의 합이 늘 0 이라 묻지 않는다 — 버리는 값은 늘 이차식의 한 근이다.
    branch: "버리는 a 가 음수인 근 / 양수인 근",
    load: "후보 셋, 경우 둘",
    each: () => {
      const out: Args[] = [];
      for (const k of span(1, 9))
        for (const v of span(1, 9).filter((y) => y !== k))
          for (const w of span(1, 9).filter((y) => y !== k && y !== v))
            for (const p of span(-5, 5).filter((y) => y !== 0))
              for (const d of span(-5, 5).filter((y) => y !== 0 && y !== p))
                for (const c of span(-8, 8).filter(
                  (y) => y !== 0 && y < k && Number.isInteger(Math.sqrt(k - y)),
                ))
                  out.push([k, v, p, w, d, c]);
      return spread(out, KEY).slice(0, 30000);
    },
    test: (...x) => {
      const cs = cands(x);
      if (new Set(cs).size !== 3) return "후보가 셋이 아니다";
      const right = valid(x);
      if (right.length !== 2) return "답이 되는 a 가 둘이 아니다";
      if (right.some((a) => repeats(x, a))) return "같은 원소를 두 번 쓴다";
      const bad = cs.find((a) => !right.includes(a))!;
      if (repeats(x, bad)) return "버리는 값이 같은 원소를 두 번 써서 버려진다";
      const total = sum(right);
      if (total === 0 || right.includes(0)) return "합이나 a 가 0 이다";
      if (Object.values(errorsH2(x)).includes(total))
        return "오류대로 풀어도 같은 합";
      return loose(build(...x), (s) => check(s));
    },
    count: 10,
    twin: (...x) => x.join(","),
    same: (...x) => [`Lcase:${x.join(",")}`],
    // 묶음 L 에 더하는 판단 «B 의 어느 원소와 같은지로 경우를 나눔» — 빼면 이차식의 경우만 센 합
    drop: (...x) => `$${errorsH2(x).one}$`,
    audit: (...x) => {
      const right = sum(valid(x));
      for (const [name, v] of Object.entries(errorsH2(x)))
        if (v === right) return `오류 «${name}»의 합이 정답과 같다`;
      // 다른 길(B 의 원소를 하나씩 k 와 같게 놓는 검산)의 합이 같다.
      try {
        if (check([...x, x[0]].map(String)).answer !== said(right))
          return "다른 길로 센 합이 다르다";
      } catch {
        return "다른 길로 셀 수 없다";
      }
      return false;
    },
  },
  make: build,
  check: (slots) => check(slots),
});

function build(...x: Args): HighCase {
  const [k, , , w, d, c] = x;
  const r = root(x);
  const lin = linear(x);
  const right = valid(x);
  const total = sum(right);
  const e = errorsH2(x);
  const say = (a: number) => {
    const A = uniq(A_(x, a));
    const B = uniq(B_(x, a));
    const I = inter(A, B);
    return `$a=${a}$이면 $A=${roster(A)}$, $B=${roster(B)}$이고 $A\\cap B=${roster(I)}$이므로 ${
      fits(x, a) ? "조건에 맞는다" : "조건에 맞지 않는다"
    }`;
  };
  return {
    branch: right.includes(r)
      ? "버리는 a 가 음수인 근"
      : "버리는 a 가 양수인 근",
    slots: [...x, k],
    answer: said(total),
    steps: [
      [
        `$A\\cap B=\\{${k}\\}$이므로 $${k}\\in B$이다. $${k}$는 $${w}$가 아니므로 $a${signed(d)}=${k}$ 또는 $a^2${signed(c)}=${k}$이다.`,
        `$a${signed(d)}=${k}$, $a^2${signed(c)}=${k}$의 두 식을 세웠으나 $${k}$가 $${w}$와 다르다는 것을 밝히지 않았다.`,
        `$B$의 원소를 하나씩 $${k}$와 견주어 경우를 나누어도 이 기준의 점수를 준다.`,
        `$a^2${signed(c)}=${k}$인 경우만 세웠다(이어 풀면 ${said(e.one)}).`,
        undefined,
        { evidence: `두 경우 $a${signed(d)}=${k}$, $a^2${signed(c)}=${k}$` },
      ],
      [
        `$a${signed(d)}=${k}$이면 $a=${lin}$이다. ${say(lin)}.`,
        `$a=${lin}$을 구했으나 되넣어 $A\\cap B$를 확인하지 않았다.`,
        "후보를 넣어 두 집합의 원소를 하나씩 견주어 확인해도 된다.",
        `이항할 때 부호를 틀려 $a=${k + d}$로 구했다(이어 풀면 ${said(e.sign)}).`,
        undefined,
        { evidence: `$a=${lin}$과 그때의 $A\\cap B$` },
      ],
      [
        `$a^2${signed(c)}=${k}$이면 $a^2=${r * r}$이므로 $a=${-r}$ 또는 $a=${r}$이다. ${[-r, r].map(say).join(". ")}.`,
        `$a=${-r}$, $a=${r}$를 구했으나 되넣어 $A\\cap B$를 확인하지 않았다.`,
        `$a^2-${r * r}=0$을 $(a+${r})(a-${r})=0$으로 인수분해해 풀어도 된다.`,
        `${
          right.includes(-r)
            ? `$a=${r}$만 구하고 $a=${-r}$를 빠뜨렸거나(이어 풀면 ${said(e.half)})`
            : `제곱근을 구하지 않고 $a=${r * r}$로 놓았거나(이어 풀면 ${said(e.half)})`
        }, 되넣어 버려야 할 $a$까지 남겼다(이어 풀면 ${said(e.all)}).`,
        undefined,
        { evidence: `두 근 $a=${-r}$, $a=${r}$와 그때의 $A\\cap B$` },
      ],
      [
        `가능한 $a$는 $${right.join(", ")}$이므로 그 합은 $${sumTex(right)}=${total}$이다.`,
        "가능한 값을 모았으나 더하는 계산이 틀렸다.",
        "더하는 차례를 바꾸어 더해도 된다.",
        "가능한 $a$의 값만 적고 합을 구하지 않았다.",
        undefined,
        {
          points: 1,
          evidence: `가능한 $a$ $${right.join(", ")}$와 그 합 $${total}$`,
        },
      ],
      `따라서 가능한 모든 $a$의 값의 합은 $${total}$이다.`,
    ],
    answerError: "버려야 할 값까지 더하거나 가능한 값 하나를 빠뜨렸다.",
  };
}
