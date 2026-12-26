/**
 * HC20202 H4 — 세 원소의 집합 A = {p, q, a} 로 만든 B = {x + y ∣ x ∈ A, y ∈ A} 의 원소의 개수가 5 일 때 가능한 모든
 * 자연수 a 의 값의 합(심화하 객관식 · 묶음 D «같은 값은 한 원소»).
 *
 * B 의 합은 2p, 2q, p+q(a 가 들지 않음)와 2a, p+a, q+a(a 가 듦) 여섯이다. a 가 든 합끼리는 서로 다르고, a 가 p, q 가 아니므로
 * 2a ≠ 2p, 2q, p+a ≠ p+q, 2p … 를 따지면 같아질 수 있는 짝은 셋뿐이다: 2a = p+q, p+a = 2q, q+a = 2p.
 * 후보 (p+q)/2 · 2q−p · 2p−q 가운데 자연수인 것만 남는다(둘이 함께 같아지는 a 는 없다 — 시험이 센다).
 * 오답은 저마다 흔한 잘못(x = y 인 합 2a 를 빠뜨림 · 한 경우를 빠뜨림 · 자연수 조건을 안 봄 · a = p, q 까지 넣음)대로
 * 끝까지 더한 값이다. 서로 배수인 (p, q) 는 같은 문항이다.
 *
 * 재검토 HC20202a(막는 흠 4 · 겹침 3 · 결정 5 · 14 · 16 · 붙임 1 150 ①): 오답은 잘못 구한 a 의 «집합»으로 끝까지 센다 —
 * 잘못 구한 값이 이미 있는 값과 같으면 한 번만 더한다(옛 146 ⑤ 는 그렇게 세면 정답이었다). 합이 0 인 오답은 풀지 않고
 * 지워져 쓰지 않는다. 원소에 같은 수를 더하거나 곱하면 같은 문항이다 — 두 원소의 차를 1 로 맞추면 후보의 자리는 늘
 * −1, 1/2, 2 이고, 갈리는 것은 «2a = p+q 의 a 가 자연수인가 · q+a = 2p 의 a 가 자연수인가» 둘뿐이라 그것이 열쇠다.
 * 옛 146 · 149 · 150 · 152 만 남겼다.
 */
import { int, need, res } from "../../check";
import { lastSound, spec, type Wrong } from "../../spec";
import { sumTex } from "../sets/fmt";

/** [p, q] — p < q */
type A = [number, number];
const total = (xs: readonly number[]) => xs.reduce((s, x) => s + x, 0);
export function casesH4(p: number, q: number) {
  const cands = [
    { a: (p + q) / 2, eq: `2a=${p}+${q}`, kind: "double" },
    { a: 2 * q - p, eq: `${p}+a=2\\times ${q}`, kind: "p" },
    { a: 2 * p - q, eq: `${q}+a=2\\times ${p}`, kind: "q" },
  ];
  const natural = (a: number) => Number.isInteger(a) && a > 0;
  const valid = cands
    .filter((c) => natural(c.a))
    .map((c) => c.a)
    .sort((x, y) => x - y);
  const S = total(valid);
  // 자연수가 아닌 정수 후보(분수는 «자연수가 아니다»를 볼 것도 없이 버린다)
  const nonNat = cands.filter((c) => Number.isInteger(c.a) && !natural(c.a));
  /** 잘못 구한 a 의 집합으로 끝까지 센 합(같은 값은 한 번) */
  const sumOf = (drop: readonly number[], add: readonly number[]) =>
    total([...new Set([...valid.filter((a) => !drop.includes(a)), ...add])]);
  const ga = (n: number) => (lastSound(String(n)) ? "이" : "가");
  const wrongs: [number, string][] = [
    [
      sumOf([(p + q) / 2], []),
      `$x=y$인 합 $2a$를 빠뜨려 $2a=${p}+${q}$인 경우를 생각하지 않았다`,
    ],
    ...nonNat.map((c): [number, string] => [
      sumOf([], [c.a]),
      `$${c.eq}$에서 나온 $a=${c.a}$${ga(c.a)} 자연수가 아님을 보지 않고 넣었다`,
    ]),
    [sumOf([2 * p - q], []), `$${q}+a=2\\times ${p}$인 경우를 빠뜨렸다`],
    [sumOf([2 * q - p], []), `$${p}+a=2\\times ${q}$인 경우를 빠뜨렸다`],
    [
      sumOf([], [p, q]),
      `$2a=2\\times ${p}$, $2a=2\\times ${q}$에서 나온 $a=${p}$, $a=${q}$까지 넣었다`,
    ],
    [
      sumOf([(p + q) / 2], [p + q]),
      `$2a=${p}+${q}$를 $a=${p + q}$로 잘못 풀었다`,
    ],
    [
      sumOf([2 * q - p], [2 * q + p]),
      `$${p}+a=2\\times ${q}$에서 $${p}$을 이항할 때 부호를 틀려 $a=${2 * q + p}$로 보았다`,
    ],
    [
      sumOf([2 * p - q], [2 * p + q]),
      `$${q}+a=2\\times ${p}$에서 $${q}$를 이항할 때 부호를 틀려 $a=${2 * p + q}$로 보았다`,
    ],
  ];
  return {
    cands,
    natural,
    valid,
    answer: S,
    // 합이 0 이면(자연수의 합일 수 없다) 풀지 않고 지워진다
    wrongs: wrongs.filter(([v]) => Number.isInteger(v) && v > 0),
  };
}
/** 서로 다른 오답 넷 — 정답보다 작은 오답의 수(= 정답의 자리)가 target 이 되게, 같으면 앞에 적은 잘못을 */
function pickWrongs(c: ReturnType<typeof casesH4>, target: number): Wrong[] {
  const seen = new Set([c.answer]);
  const pool: { v: number; why: string; i: number }[] = [];
  c.wrongs.forEach(([v, why], i) => {
    if (seen.has(v)) return;
    seen.add(v);
    pool.push({ v, why, i });
  });
  if (pool.length < 4) return pool.map((x): Wrong => [`$${x.v}$`, x.why]);
  let best: { pick: typeof pool; score: number } | null = null;
  const n = pool.length;
  for (let a = 0; a < n; a += 1)
    for (let b = a + 1; b < n; b += 1)
      for (let d = b + 1; d < n; d += 1)
        for (let e = d + 1; e < n; e += 1) {
          const pick = [pool[a]!, pool[b]!, pool[d]!, pool[e]!];
          const rank = pick.filter((x) => x.v < c.answer).length;
          const score =
            Math.abs(rank - target) * 100 + pick.reduce((s, x) => s + x.i, 0);
          if (!best || score < best.score) best = { pick, score };
        }
  return best!.pick.map((x): Wrong => [`$${x.v}$`, x.why]);
}
const targetOf = (p: number, q: number) => (p + 3 * q) % 5;
const nOf = (p: number, q: number, a: number) =>
  new Set([2 * p, 2 * q, 2 * a, p + q, p + a, q + a]).size;

export const sumsetCountLetter = spec<A>({
  key: "sumset-count-letter",
  format: "객관식",
  difficulty: "심화하",
  title: "원소의 합으로 만든 집합의 원소의 개수가 주어질 때 문자의 값",
  ability: "problem_solving",
  plan: "a 가 든 합이 a 가 들지 않은 합과 같아지는 경우를 모두 세우고, 후보 가운데 자연수인 것을 되넣어 확인한다.",
  why: "x = y 인 합까지 여섯 합을 빠짐없이 적고, 같아질 수 있는 짝 셋으로 경우를 나누어 자연수 조건으로 걸러야 한다.",
  concepts: [3],
  pre: [],
  bundle: "D",
  prompt:
    "두 집합 $A=\\{@, @, a\\}$, $B=\\{x+y\\mid x\\in A,\\ y\\in A\\}$에 대하여 $A$의 원소가 세 개이고 $n(B)=5$일 때, 가능한 모든 자연수 $a$의 값의 합은?",
  args: [],
  more: {
    domain: "p < q 는 1 ~ 15",
    when: "버리는 후보(자연수가 아님)가 있거나 남는 값이 셋이고, 서로 다른 오답이 넷이다.",
    branch: "후보가 모두 자연수 / 자연수가 아닌 후보가 있다",
    load: "후보 셋",
    // 옛 146 · 149 · 150 · 152 — 열쇠의 네 갈래가 하나씩이다
    each: (): A[] => [
      [1, 3],
      [3, 5],
      [1, 4],
      [4, 5],
    ],
    test: (p, q) => {
      const c = casesH4(p, q);
      return (
        (c.valid.length === 0 && "남는 값이 없음") ||
        (pickWrongs(c, 0).length < 4 && "오답이 넷보다 적음") ||
        (c.valid.some((a) => nOf(p, q, a) !== 5) && "n(B) 가 5 가 아닌 후보") ||
        ([p, q].includes(c.answer) && "답이 발문에 있음")
      );
    },
    count: 10,
    // 같은 수를 더하거나 곱한 (p, q) 는 같은 문항이다 — 자연수로 남는 후보가 열쇠
    twin: (p, q) => `${(p + q) % 2 === 0},${2 * p > q}`,
    drop: () => "$0$",
    audit: (p, q) => {
      const c = casesH4(p, q);
      // 이 감사는 자연수 a 를 하나씩 대어 n(B) 를 센다
      let n = 0;
      for (let a = 1; a <= 60; a += 1)
        if (a !== p && a !== q && nOf(p, q, a) === 5) n += a;
      if (n !== c.answer) return "하나씩 센 합과 다르다";
      return (
        pickWrongs(c, targetOf(p, q)).some(([v]) => v === `$${c.answer}$`) &&
        "오답이 정답과 같다"
      );
    },
  },
  make(p, q) {
    const c = casesH4(p, q);
    const back = c.cands.map((x) =>
      c.natural(x.a)
        ? `$${x.eq}$이면 $a=${x.a}$`
        : `$${x.eq}$이면 $a=${Number.isInteger(x.a) ? x.a : `\\dfrac{${p + q}}{2}`}$이고 자연수가 아니므로 버린다`,
    );
    return {
      branch:
        c.valid.length === 3
          ? "후보가 모두 자연수"
          : "자연수가 아닌 후보가 있다",
      slots: [p, q],
      answer: `$${c.answer}$`,
      steps: [
        `$B$의 원소가 될 수 있는 합은 $2\\times ${p}=${2 * p}$, $2\\times ${q}=${2 * q}$, $${p}+${q}=${p + q}$, $2a$, $${p}+a$, $${q}+a$의 여섯이다.`,
        `앞의 셋은 서로 다르고, $a$가 든 셋도 서로 다르다. $a\\ne ${p}$, $a\\ne ${q}$이므로 $n(B)=5$이려면 $2a=${p}+${q}$, $${p}+a=2\\times ${q}$, $${q}+a=2\\times ${p}$ 가운데 꼭 하나만 성립해야 한다.`,
        `${back.join(". ")}.`,
        `남은 값마다 되넣으면 같아지는 짝이 하나뿐이어서 $n(B)=5$이다.`,
        `따라서 가능한 $a$는 $${c.valid.join("$, $")}$이고, 그 합은 $${c.valid.length > 1 ? `${sumTex(c.valid)}=` : ""}${c.answer}$이다.`,
      ],
      wrong: pickWrongs(c, targetOf(p, q)),
    };
  },
  check(slots) {
    need(slots.length === 2);
    const [p, q] = slots.map(int) as [number, number];
    need(p > 0 && q > 0 && p !== q);
    const ok: number[] = [];
    for (let a = 1; a <= 80; a += 1)
      if (a !== p && a !== q && nOf(p, q, a) === 5) ok.push(a);
    need(ok.length >= 1);
    return res(
      ok.reduce((x, y) => x + y, 0),
      2 * p,
      2 * q,
      p + q,
      ...ok,
    );
  },
});
