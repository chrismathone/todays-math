/**
 * HC20204 H1 — 두 이차방정식의 해의 집합 A, B 에서 A∩B={r} 일 때 A∪B 의 모든 원소의 합(심화하 단답형 · 묶음 Q).
 *
 * 판단 셋: ① r∈A 로 A 의 미정계수를 구한다. ② r∈B 로 B 의 미정계수를 구한다. ③ 두 방정식의 나머지 근을 구해
 * 합집합을 만들 때 공통인 근 r 은 한 번만 더한다(나머지 근 둘은 서로 다르고 r 과도 달라 A∩B 가 정확히 {r} 이다).
 * 꼴 0 은 A 의 x 의 계수와 B 의 상수항을, 꼴 1 은 A 의 상수항과 B 의 x 의 계수를 모른다.
 *
 * 흔한 잘못마다 답이 바뀐다(`test`): 근과 계수의 관계로 두 합을 더해 r 을 두 번 셈 · r∈A 만 쓰고 B 의 근의 합을 x 의
 * 계수의 부호 그대로 읽음 · 나머지 근 하나를 빠뜨림.
 *
 * 재검토 HC20204a(결정 2): 두 집합의 조건에 «x 는 실수»를 넣었다(허수인 근을 원소로 보지 않게).
 */
import { eq, int, need, res } from "../../check";
import { spec, type HighCase } from "../../spec";
import { spread } from "../../common1/grid";
import { loose, signed, span, sumTex, uniq } from "./sets";

const KEY = "quadratic-sets-intersection";
/** [꼴, r, s, t] — A 의 근 r, s · B 의 근 r, t */
type Args = [form: number, r: number, s: number, t: number];
const term = (c: number, x = "x") =>
  c === 0 ? "" : c === 1 ? `+${x}` : c === -1 ? `-${x}` : `${signed(c)}${x}`;
const quadTex = (b: string | number, c: string | number) =>
  `x^2${typeof b === "number" ? term(b) : `+${b}x`}${typeof c === "number" ? (c ? signed(c) : "") : `+${c}`}`;

function check(slots: readonly string[], form: number) {
  const [g1, g2, r] = slots.map(int) as [number, number, number];
  need(r !== 0);
  // 다른 길: r 을 두 방정식에 넣어 미정계수를 구하고, 근의 공식으로 나머지 근을 구한다.
  const solve = (b: number, c: number) => {
    const disc = b * b - 4 * c;
    need(disc >= 0);
    const s = Math.round(Math.sqrt(disc));
    need(s * s === disc, "근이 정수가 아닙니다.");
    return uniq([(-b - s) / 2, (-b + s) / 2]);
  };
  // 꼴 0: A 는 x²+ax+g1=0, B 는 x²+g2x+b=0 · 꼴 1: A 는 x²+g1x+a=0, B 는 x²+bx+g2=0
  let A: number[], B: number[], a: number, b: number;
  if (form === 0) {
    need((r * r + g1) % r === 0);
    a = -(r * r + g1) / r;
    b = -(r * r + g2 * r);
    A = solve(a, g1);
    B = solve(g2, b);
  } else {
    a = -(r * r + g1 * r);
    need((r * r + g2) % r === 0);
    b = -(r * r + g2) / r;
    A = solve(g1, a);
    B = solve(b, g2);
  }
  const I = A.filter((x) => B.includes(x));
  need(I.length === 1 && I[0] === r, "교집합이 주어진 것과 다릅니다.");
  const U = uniq([...A, ...B]);
  const total = U.reduce((x, y) => x + y, 0);
  return res(total, [eq("a", a), eq("b", b), total]);
}

export const quadraticSetsIntersection = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "두 이차방정식의 해의 집합의 교집합이 주어질 때 합집합",
  ability: "problem_solving",
  plan: "공통인 근 r 을 두 방정식에 각각 넣어 미정계수를 구하고, 나머지 근을 구해 합집합을 만든 뒤 r 은 한 번만 더한다.",
  why: "교집합의 원소가 두 방정식의 근이라는 조건을 각각 읽어 미정계수 둘을 구하고, 합집합에서 공통인 근을 한 번만 세어야 한다.",
  concepts: [8],
  pre: ["h1-02-09-c1"],
  bundle: "Q",
  signed: true,
  prompt: [
    "두 집합 $A=\\{x\\mid x^2+ax+@=0,\\ x\\text{는 실수}\\}$, $B=\\{x\\mid x^2+@x+b=0,\\ x\\text{는 실수}\\}$에 대하여 $A\\cap B=\\{@\\}$일 때, 집합 $A\\cup B$의 모든 원소의 합을 구하시오. (단, $a$, $b$는 상수이다.)",
    "두 집합 $A=\\{x\\mid x^2+@x+a=0,\\ x\\text{는 실수}\\}$, $B=\\{x\\mid x^2+bx+@=0,\\ x\\text{는 실수}\\}$에 대하여 $A\\cap B=\\{@\\}$일 때, 집합 $A\\cup B$의 모든 원소의 합을 구하시오. (단, $a$, $b$는 상수이다.)",
  ],
  args: [],
  more: {
    domain: "r, s, t 는 −6 ~ 8 의 0 이 아닌 정수, s ≠ t 이고 둘 다 r 이 아니다",
    when: "발문에 적는 계수가 0 · ±1 이 아니다. 근과 계수의 관계로 두 합을 더한 값(r 을 두 번 셈)과 나머지 근 하나를 빠뜨린 값이 정답과 다르다.",
    branch:
      "모르는 것이 A 의 x 의 계수와 B 의 상수항 / A 의 상수항과 B 의 x 의 계수",
    load: "이차방정식 둘, 미정계수 둘",
    each: () => {
      const out: Args[] = [];
      const pool = span(-6, 8).filter((x) => x !== 0);
      for (const form of [0, 1])
        for (const r of pool)
          for (const s of pool)
            for (const t of pool)
              if (s !== t && s !== r && t !== r) out.push([form, r, s, t]);
      return spread(out, KEY);
    },
    test: (form, r, s, t) => {
      // 발문에 적는 계수: 꼴 0 은 rs 와 −(r+t), 꼴 1 은 −(r+s) 와 rt
      const shown = form === 0 ? [r * s, -(r + t)] : [-(r + s), r * t];
      const hidden = form === 0 ? [-(r + s), r * t] : [r * s, -(r + t)];
      if (shown.some((c) => c === 0 || Math.abs(c) === 1))
        return "발문의 계수가 0 · ±1";
      if (hidden.some((c) => c === 0)) return "미정계수가 0";
      if (Math.abs(r * s) > 40 || Math.abs(r * t) > 40) return "계수가 크다";
      const total = r + s + t;
      if (2 * r + s + t === total) return "r 을 두 번 세어도 같다";
      if (r + s === total || r + t === total)
        return "나머지 근 하나를 빠뜨려도 같다";
      return loose(build(form, r, s, t), (sl, f) => check(sl, f));
    },
    count: 10,
    twin: (form, r, s, t) => `${form}|${r}|${s}|${t}`,
    // 부호를 함께 바꾼 것(근을 모두 −1 배)은 같은 문항이다.
    same: (form, r, s, t) => {
      const sg = r < 0 ? -1 : 1;
      return [`Qcap:${form}|${r * sg}|${s * sg}|${t * sg}`];
    },
    // 묶음 Q 에 더하는 판단 «공통인 근은 한 번만» — 빼면 두 근의 합을 더한 값
    drop: (form, r, s, t) => `$${2 * r + s + t}$`,
  },
  make: build,
  check: (slots, form) => check(slots, form),
});

function build(form: number, r: number, s: number, t: number): HighCase {
  const a = form === 0 ? -(r + s) : r * s;
  const b = form === 0 ? r * t : -(r + t);
  const [qa, qb] =
    form === 0
      ? [quadTex("a", r * s), quadTex(-(r + t), "b")]
      : [quadTex(-(r + s), "a"), quadTex("b", r * t)];
  const [fa, fb] =
    form === 0
      ? [quadTex(a, r * s), quadTex(-(r + t), b)]
      : [quadTex(-(r + s), a), quadTex(b, r * t)];
  const U = uniq([r, s, t]);
  const total = r + s + t;
  const sq = r * r;
  const pair = (u: number) => [r, u].sort((x, y) => x - y).join(", ");
  return {
    branch:
      form === 0
        ? "모르는 것이 A 의 x 의 계수와 B 의 상수항"
        : "모르는 것이 A 의 상수항과 B 의 x 의 계수",
    form,
    slots: form === 0 ? [r * s, -(r + t), r] : [-(r + s), r * t, r],
    answer: `$${total}$`,
    steps: [
      `$A\\cap B=\\{${r}\\}$이므로 $${r}$는 두 방정식의 근이다.`,
      form === 0
        ? `$${qa}=0$에 $x=${r}$를 넣으면 $${sq}${term(r, "a")}${signed(r * s)}=0$이므로 $a=${a}$이다. 곧 $${fa}=0$에서 $(x${signed(-r)})(x${signed(-s)})=0$이고 $A=\\{${pair(s)}\\}$이다.`
        : `$${qa}=0$에 $x=${r}$를 넣으면 $${sq}${signed(-(r + s) * r)}+a=0$이므로 $a=${a}$이다. 곧 $${fa}=0$에서 $(x${signed(-r)})(x${signed(-s)})=0$이고 $A=\\{${pair(s)}\\}$이다.`,
      form === 0
        ? `$${qb}=0$에 $x=${r}$를 넣으면 $${sq}${signed(-(r + t) * r)}+b=0$이므로 $b=${b}$이다. 곧 $${fb}=0$에서 $(x${signed(-r)})(x${signed(-t)})=0$이고 $B=\\{${pair(t)}\\}$이다.`
        : `$${qb}=0$에 $x=${r}$를 넣으면 $${sq}${term(r, "b")}${signed(r * t)}=0$이므로 $b=${b}$이다. 곧 $${fb}=0$에서 $(x${signed(-r)})(x${signed(-t)})=0$이고 $B=\\{${pair(t)}\\}$이다.`,
      `$A\\cup B=\\{${U.sort((x, y) => x - y).join(", ")}\\}$이고, 두 집합에 모두 속하는 $${r}$는 한 번만 더한다.`,
      `따라서 구하는 합은 $${sumTex(U)}=${total}$이다.`,
    ],
  };
}
