/**
 * HC20204 H6 — A={x | a≤x≤ma+q}, B={x | x²+@x+@≤0} 에서 A∪B=B 가 되도록 하는 자연수 a 의 개수(심화하 단답형 · 묶음 I).
 *
 * 판단 셋: ① A∪B=B 를 A⊂B 로 읽는다. ② A 가 공집합인 경우(a>ma+q)를 따로 센다 — 공집합은 모든 집합의 부분집합이다.
 * ③ A 가 공집합이 아니면 두 끝을 모두 B 의 두 근 s, t 와 견준다. 왼쪽 끝의 조건 s≤a 가 실제로 a 를 걸러 내도록
 * s 를 공집합이 되는 경계보다 크게 잡아, 이 조건을 빠뜨리면 답이 달라진다.
 *
 * 공집합의 경우를 빠뜨림 · 왼쪽 끝을 견주지 않음 · a=ma+q 일 때도 공집합으로 봄 — 셋 다 정답과 다른 개수를 낸다(`test`).
 * (A 의 왼쪽 끝을 «a+p» 로 두면 지면 검사가 `p≤x≤m…` 를 거꾸로 된 겹부등식으로 읽는다 — 왼쪽 끝은 a 그대로 둔다.)
 *
 * 재검토 HC20204a(붙임 2 의 16): 값이 하나뿐인 경우는 «a 는 1 의 1 개» 대신 «a 는 1 뿐이므로 1 개»로 쓴다.
 */
import { int, need, res } from "../../check";
import { spec, type HighCase } from "../../spec";
import { spread } from "../../common1/grid";
import { loose, signed, span } from "./sets";

const KEY = "union-equals-b-interval";
/** [m, q, s, t] — A={x | a≤x≤ma+q}, B 의 두 근 s<t */
type Args = [m: number, q: number, s: number, t: number];
/** 공집합이 되는 경계 e(a<e 이면 A=∅) · 오른쪽 끝의 위 끝 hi. 왼쪽 끝의 아래 끝은 s */
const bounds = (m: number, q: number, s: number, t: number) => ({
  e: -q / (m - 1),
  lo: s,
  hi: (t - q) / m,
});
const cnt = (a: number, b: number) => Math.max(0, b - a + 1);
function parts(...x: Args) {
  const { e, lo, hi } = bounds(...x);
  const empty = cnt(1, e - 1);
  const full = cnt(Math.max(e, lo, 1), hi);
  return { empty, full, total: empty + full };
}
export function errorsH6(...x: Args) {
  const { e, hi } = bounds(...x);
  const { empty, full } = parts(...x);
  return {
    // 공집합의 경우를 빠뜨림
    noEmpty: full,
    // 왼쪽 끝 s≤a 를 견주지 않음
    noLower: empty + cnt(Math.max(e, 1), hi),
    // a=ma+q 일 때(a=e)도 공집합으로 봄 — a=e 는 왼쪽 끝에 걸려 버려져야 하는 값
    edge: cnt(1, e) + full,
  };
}

function check(slots: readonly string[]) {
  const [m, q, b, c] = slots.map(int) as [number, number, number, number];
  need(m > 1);
  // 다른 길: B 의 두 근을 근의 공식으로 구하고, 자연수 a 마다 A 를 만들어 A⊂B 를 직접 따진다.
  const D = b * b - 4 * c;
  need(D > 0);
  const r = Math.sqrt(D);
  const [s, t] = [(-b - r) / 2, (-b + r) / 2];
  need(Number.isInteger(s) && Number.isInteger(t));
  const ok: number[] = [];
  for (let a = 1; a <= 60; a++) {
    const [L, R] = [a, m * a + q];
    if (L > R || (s <= L && R <= t)) ok.push(a);
  }
  need(ok.length > 0 && !ok.includes(60));
  const e = -q / (m - 1);
  const emp = ok.filter((a) => a < e);
  const rest = ok.filter((a) => a >= e);
  need(rest.length > 0);
  return res(
    ok.length,
    emp.length,
    rest[0]!,
    rest[rest.length - 1]!,
    rest.length,
    ok.length,
  );
}

export const unionEqualsBInterval = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화하",
  title: "합집합의 조건과 공집합인 경우",
  ability: "reasoning",
  plan: "A∪B=B 를 A⊂B 로 읽고, A 가 공집합인 경우와 아닌 경우로 나누어, 아닌 경우에는 A 의 두 끝을 B 의 두 근과 견준다.",
  why: "A∪B=B 를 포함 관계로 바꾸고, 문자에 따라 A 가 공집합이 되는 경우를 따로 세어야 하며, 공집합이 아닐 때는 두 끝을 모두 견주어야 한다.",
  concepts: [4, 7],
  pre: ["h1-02-26-c1"],
  // 설계 6절: 묶음 I 가 다섯이라 넘는다 — 이 유형은 «A∪B=B 를 A⊂B 로 바꾸기»가 더해져 따로 센다(A2 의 «L⊂»와 같다).
  bundle: "I⊂",
  signed: true,
  prompt:
    "두 집합 $A=\\{x\\mid a\\le x\\le @a+@\\}$, $B=\\{x\\mid x^2+@x+@\\le 0\\}$에 대하여 $A\\cup B=B$가 되도록 하는 자연수 $a$의 개수를 구하시오.",
  args: [],
  more: {
    domain: "m 은 2 또는 3, q 는 −12 ~ −2, B 의 두 근 s<t 는 3 ~ 18 의 정수",
    when: "공집합이 되는 경계 e=−q/(m−1) 와 오른쪽 끝의 위 끝 (t−q)/m 가 정수이다. e≥2 라 공집합인 경우에 자연수가 있다. 왼쪽 끝의 조건 a≥s 가 e 보다 커서 실제로 a 를 걸러 낸다. 공집합이 아닌 경우에도 자연수가 있다. 세 오류의 개수가 모두 정답과 다르다.",
    branch: "m=2 / m=3",
    load: "경우 둘, 끝 둘",
    each: () => {
      const out: Args[] = [];
      for (const m of [2, 3])
        for (const q of span(-12, -2).filter(
          (y) => -y % (m - 1) === 0 && -y / (m - 1) >= 2,
        ))
          for (const s of span(3, 16).filter((y) => y > -q / (m - 1)))
            for (const t of span(s + 2, 18).filter((y) => (y - q) % m === 0))
              out.push([m, q, s, t]);
      return spread(out, KEY);
    },
    test: (...x) => {
      const { lo, hi } = bounds(...x);
      if (hi < lo) return "공집합이 아닌 경우에 자연수가 없다";
      const { total } = parts(...x);
      if (total > 12) return "개수가 많다";
      if (Object.values(errorsH6(...x)).includes(total))
        return "오류대로 풀어도 같은 개수";
      return loose(build(...x), (s) => check(s));
    },
    count: 10,
    twin: (...x) => x.join("|"),
    same: (...x) => [`Iunion:${x.join("|")}`],
    // 묶음 I 에 더하는 판단 «A 가 공집합인 경우» — 빼면 공집합이 아닌 경우만 센 개수
    drop: (...x) => `$${errorsH6(...x).noEmpty}$`,
    audit: (...x) => {
      const [m, q, s, t] = x;
      if (
        check([m, q, -(s + t), s * t].map(String)).answer !== parts(...x).total
      )
        return "자연수 a 마다 따져 센 개수가 다르다";
      return false;
    },
  },
  make: build,
  check: (slots) => check(slots),
});

/** 자연수 a 의 목록과 개수 — 하나뿐이면 «… 뿐이므로 1 개» */
const say = (xs: readonly number[], n: number) =>
  xs.length === 1
    ? `$${xs[0]}$뿐이므로 $${n}$개`
    : `$${xs.join(", ")}$의 $${n}$개`;
function build(...x: Args): HighCase {
  const [m, q, s, t] = x;
  const { e, lo, hi } = bounds(...x);
  const { empty, full, total } = parts(...x);
  const fac = (r: number) => `(x${signed(-r)})`;
  const first = span(1, e - 1);
  const second = span(Math.max(e, lo), hi);
  return {
    branch: m === 2 ? "m=2" : "m=3",
    slots: [m, q, -(s + t), s * t],
    answer: `$${total}$`,
    steps: [
      `$x^2${signed(-(s + t))}x${signed(s * t)}=${fac(s)}${fac(t)}\\le 0$이므로 $B$의 원소는 $${s}\\le x\\le ${t}$인 실수이다.`,
      "$A\\cup B=B$이므로 $A\\subset B$이다.",
      `$a>${m}a${signed(q)}$, 곧 $a<${e}$이면 $A=\\varnothing$이고, 공집합은 모든 집합의 부분집합이므로 조건을 만족시킨다. 이때 자연수 $a$는 ${say(first, empty)}이다.`,
      `$a\\ge ${e}$이면 $A$는 공집합이 아니므로 $${s}\\le a$, $${m}a${signed(q)}\\le ${t}$이어야 한다. 곧 $a\\ge ${lo}$, $a\\le ${hi}$이다. $${e}\\le a<${lo}$인 $a$는 $A$의 왼쪽 끝이 $${s}$보다 작아 버린다. 이때 자연수 $a$는 ${say(second, full)}이다.`,
      `따라서 자연수 $a$의 개수는 $${empty}+${full}=${total}$이다.`,
    ],
  };
}
