/**
 * HC20204 M3 — A={s, a+p}, B={w, a², b}, C={t, b+q} 에서 A∩B={s}, B∩C={t} 일 때 a+b(심화중 객관식 · 묶음 L).
 *
 * 판단: s, t 는 모두 B 에 속하고 w 는 둘 다 아니므로 a², b 가 s, t 를 하나씩 맡는다. 두 경우(a²=s · b=t / a²=t · b=s)에서
 * a 가 둘씩 나와 후보가 넷이다. 후보마다 세 집합을 만들어 두 교집합을 함께 확인한다 — a+p 는 A∩B 에, b+q 는 B∩C 에
 * 걸려 있어 한 조건만 보면 버릴 후보를 남긴다. 꼭 하나가 남도록 고른다.
 * (A, C 에 문자가 없는 원소를 하나 더 두면 그 수는 B 에 들 수 없어 답을 바꾸지 못한다 — 쓰이지 않는 조건이라 두지 않는다.)
 *
 * 오답은 버려야 할 세 후보의 a+b(그 후보가 어느 교집합을 깨는지 적는다)와, a²=k 를 a=k 로 푼 값 · a² 을 2a 로 본 값
 * 가운데 후보의 값과 겹치지 않는 것. (제곱수가 16 까지면 √s+t 와 −√t+s 같은 값이 겹쳐 4 와 16 의 짝만 남는다 — 25 까지 둔다.)
 */
import { int, need, res } from "../../check";
import { aim, seat } from "../../more";
import { spec, type HighCase, type Wrong } from "../../spec";
import { spread } from "../../common1/grid";
import { inter, loose, roster, span, uniq } from "./sets";

const KEY = "three-sets-letters";
/** [s, t, w, p, q] — A={s, a+p}, B={w, a², b}, C={t, b+q} */
type Args = [s: number, t: number, w: number, p: number, q: number];
const SQUARES = [1, 4, 9, 16, 25];
type Cand = { a: number; b: number; A: number[]; B: number[]; C: number[] };
const setsAt = (x: Args, a: number, b: number): Cand => {
  const [s, t, w, p, q] = x;
  return { a, b, A: [s, a + p], B: [w, a * a, b], C: [t, b + q] };
};
const candidates = (x: Args): Cand[] => {
  const [s, t] = x;
  const rs = Math.sqrt(s);
  const rt = Math.sqrt(t);
  return [
    setsAt(x, -rs, t),
    setsAt(x, rs, t),
    setsAt(x, -rt, s),
    setsAt(x, rt, s),
  ];
};
const distinctEls = (c: Cand) =>
  [c.A, c.B, c.C].every((S) => new Set(S).size === S.length);
/** 후보가 어긋나면 [더 들어간 원소, 깨지는 교집합] */
const fault = (x: Args, c: Cand): [number, "AB" | "BC"] | null => {
  const [s, t] = x;
  const ab = inter(uniq(c.A), uniq(c.B)).filter((y) => y !== s);
  if (ab.length) return [ab[0]!, "AB"];
  const bc = inter(uniq(c.B), uniq(c.C)).filter((y) => y !== t);
  if (bc.length) return [bc[0]!, "BC"];
  return null;
};
const valid = (x: Args) => candidates(x).filter((c) => fault(x, c) === null);
/** 후보가 아닌 흔한 잘못 둘 — a²=k 를 a=k 로 · a² 을 2a 로 보아 a=k/2 로(정수일 때만) */
const extras = (x: Args, right: Cand): Wrong[] => {
  const [s, t] = x;
  const k = right.a * right.a === s ? s : t;
  const out: Wrong[] = [
    [k + right.b, `$a^2=${k}$에서 제곱근을 구하지 않고 $a=${k}$로 놓았다.`],
  ];
  if (k % 2 === 0)
    out.push([
      k / 2 + right.b,
      `$a^2$을 $2a$로 보아 $2a=${k}$, 곧 $a=${k / 2}$로 풀었다.`,
    ]);
  return out;
};
const pairOk = (x: Args) => {
  const cs = candidates(x);
  if (!cs.every(distinctEls)) return false;
  const ok = valid(x);
  if (ok.length !== 1) return false;
  const sums = cs.map((c) => c.a + c.b);
  if (new Set(sums).size !== 4) return false;
  return extras(x, ok[0]!).some(([v]) => !sums.includes(v as number));
};

function check(slots: readonly string[]) {
  const [s1, p, w, t1, q, s, t] = slots.map(int) as number[];
  // 다른 길: −6 ≤ a ≤ 6, −40 ≤ b ≤ 40 의 정수 짝을 모두 넣어 세 집합을 만들고 두 교집합을 그대로 따진다.
  const found: [number, number][] = [];
  for (let a = -6; a <= 6; a++)
    for (let b = -40; b <= 40; b++) {
      const A = [s1!, a + p!];
      const B = [w!, a * a, b];
      const C = [t1!, b + q!];
      if (![A, B, C].every((S) => new Set(S).size === S.length)) continue;
      const ab = A.filter((y) => B.includes(y));
      const bc = B.filter((y) => C.includes(y));
      if (ab.length === 1 && ab[0] === s && bc.length === 1 && bc[0] === t)
        found.push([a, b]);
    }
  need(found.length === 1, "a, b 가 하나로 정해지지 않습니다.");
  const [a, b] = found[0]!;
  return res(a + b, a, b);
}

export const threeSetsLetters = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "심화중",
  title: "세 집합의 교집합으로 두 문자 정하기",
  ability: "reasoning",
  plan: "두 교집합의 원소가 모두 B 에 들어야 하므로 a², b 를 두 원소에 짝짓는 두 경우로 나누고, 후보마다 두 교집합을 함께 확인한다.",
  why: "두 교집합의 조건을 함께 써서 경우를 나누고, a 와 b 가 서로 다른 교집합에 걸려 있으므로 후보마다 두 조건을 모두 확인해야 한다.",
  concepts: [2, 5, 6],
  pre: [],
  bundle: "L",
  signed: true,
  prompt:
    "세 집합 $A=\\{@, a+@\\}$, $B=\\{@, a^2, b\\}$, $C=\\{@, b+@\\}$에 대하여 $A\\cap B=\\{@\\}$, $B\\cap C=\\{@\\}$일 때, $a+b$의 값은? (단, $a$, $b$는 실수이다.)",
  args: [],
  more: {
    domain:
      "s, t 는 1, 4, 9, 16, 25 가운데 서로 다른 두 수, w 는 −10 ~ 20 의 0 이 아닌 정수로 s, t 가 아님, p, q 는 −12 ~ 12(0 이 아님)",
    when: "후보 넷의 세 집합이 모두 서로 다른 원소를 가지고, 두 교집합을 모두 만족시키는 후보가 꼭 하나이다. 버리는 후보 가운데 A∩B 를 깨는 것과 B∩C 를 깨는 것이 모두 있다. 후보 넷의 a+b 가 서로 다르고, 흔한 잘못 둘 가운데 후보와 다른 값이 있다.",
    branch: "a²=s, b=t / a²=t, b=s",
    load: "후보 넷, 교집합 둘",
    each: () => {
      const out: Args[] = [];
      for (const s of SQUARES)
        for (const t of SQUARES.filter((y) => y !== s))
          for (const w of span(-10, 20).filter(
            (y) => y !== 0 && y !== s && y !== t,
          ))
            for (const p of span(-12, 12).filter((y) => y !== 0))
              for (const q of span(-12, 12).filter((y) => y !== 0)) {
                const x: Args = [s, t, w, p, q];
                if (pairOk(x)) out.push(x);
              }
      return spread(out, KEY).slice(0, 3000);
    },
    test: (...x) => {
      if (!pairOk(x)) return "후보가 하나로 남지 않는다";
      // 버리는 후보 셋 가운데 두 교집합을 각각 깨는 것이 모두 있어야 «두 조건을 함께 본다»가 산다.
      const kinds = new Set(
        candidates(x)
          .map((c) => fault(x, c)?.[1])
          .filter(Boolean),
      );
      if (kinds.size < 2) return "한 교집합만 보아도 후보가 하나로 남는다";
      return loose(build(...x), (s) => check(s));
    },
    count: 10,
    twin: (...x) => x.join(","),
    same: (...x) => [`L3:${x.join(",")}`],
    // 묶음 L 에 더하는 판단 «두 교집합을 함께 확인» — A∩B 만 보면 남는 후보의 a+b
    drop: (...x) => {
      const left = candidates(x).find((c) => fault(x, c)?.[1] === "BC");
      return `$${left!.a + left!.b}$`;
    },
    audit: (...x) => {
      const right = valid(x)[0]!;
      if (check(build(...x).slots!.map(String)).answer !== right.a + right.b)
        return "짝을 모두 넣어 본 값이 다르다";
      return false;
    },
  },
  make: build,
  check: (slots) => check(slots),
});

function build(...x: Args): HighCase {
  const [s, t, w, p, q] = x;
  const cs = candidates(x);
  const right = cs.find((c) => fault(x, c) === null)!;
  const sq = (c: Cand) => c.a * c.a === s;
  const where = (f: [number, "AB" | "BC"]) =>
    f[1] === "AB" ? "$A$, $B$" : "$B$, $C$";
  const say = (c: Cand) => {
    const f = fault(x, c);
    const st = (xs: number[]) => roster([...xs].sort((m, n) => m - n));
    const head = `$a=${c.a}$, $b=${c.b}$이면 $A=${st(c.A)}$, $B=${st(c.B)}$, $C=${st(c.C)}$`;
    if (!f) return `${head}이므로 두 조건에 맞는다`;
    return `${head}이므로 $${f[0]}$도 ${where(f)}에 함께 속해 맞지 않는다`;
  };
  const wrong: Wrong[] = cs
    .filter((c) => c !== right)
    .map((c) => {
      const f = fault(x, c)!;
      return [
        c.a + c.b,
        `$a=${c.a}$, $b=${c.b}$일 때 $${f[0]}$도 ${where(f)}에 함께 속하는 것을 확인하지 않았다.`,
      ] as Wrong;
    });
  const sums = cs.map((c) => c.a + c.b);
  for (const e of extras(x, right))
    if (!sums.includes(e[0] as number)) wrong.push(e);
  return aim(
    {
      branch: sq(right) ? "a²=s, b=t" : "a²=t, b=s",
      slots: [s, p, w, t, q, s, t],
      answer: `$${right.a + right.b}$`,
      steps: [
        `$A\\cap B=\\{${s}\\}$이므로 $${s}\\in B$이고, $B\\cap C=\\{${t}\\}$이므로 $${t}\\in B$이다. $B$의 원소 $${w}$는 $${s}$도 $${t}$도 아니므로 $a^2$, $b$가 $${s}$, $${t}$를 하나씩 맡는다.`,
        `$a^2=${s}$, $b=${t}$인 경우: ${[cs[0]!, cs[1]!].map(say).join(". ")}.`,
        `$a^2=${t}$, $b=${s}$인 경우: ${[cs[2]!, cs[3]!].map(say).join(". ")}.`,
        `따라서 $a=${right.a}$, $b=${right.b}$이고 $a+b=${right.a + right.b}$이다.`,
      ],
      wrong,
    },
    seat(x),
  );
}
