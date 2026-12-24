/**
 * HC20201 H5 — 세 원소의 집합 A={1, p, a} 로 만든 B={xy ∣ x∈A, y∈A} 의 원소의 합이 S 일 때 정수 a(심화하 단답형 ·
 * 묶음 D «같은 값은 한 원소»).
 * 곱 여섯(1, p, p², a, pa, a²)이 모두 다르면 합은 a²+(p+1)a+1+p+p² 이다. 그 식의 근이라도 곱이 겹치는 값(a=0, −1, −p,
 * p², ±√p)이거나 A 의 원소가 겹치는 값(1, p)이면 실제 합이 달라 버리고, 거꾸로 곱이 겹치는 값 가운데 실제 합이 S 인
 * 것은 식의 근이 아니어도 답이다. 흔한 잘못(겹침을 안 봄 · 겹치는 근만 버림)은 다른 합이 된다(`test`).
 */
import { eq, int, need, res } from "../../check";
import { spec } from "../../spec";
import { span, sum } from "../sets/core";
import { sumTex } from "../sets/fmt";

/** [p, S] */
type A = [number, number];
const RANGE = span(-60, 60);
/** a 에 대한 B 의 원소(작은 것부터, 같은 값은 한 번) */
export const productSet = (p: number, a: number) =>
  [...new Set([1, p, a].flatMap((x) => [1, p, a].map((y) => x * y)))].sort(
    (u, v) => u - v,
  );
/** 곱 여섯이 모두 다르다고 본 합 */
const naive = (p: number, a: number) => 1 + p + p * p + a + p * a + a * a;
/** 곱 여섯이 모두 다르다고 본 식의 정수근(작은 것부터) */
export function naiveRootsH5(p: number, s: number): number[] {
  const [b, c] = [p + 1, 1 + p + p * p - s];
  const d = b * b - 4 * c;
  const r = Math.round(Math.sqrt(Math.max(d, 0)));
  if (d < 0 || r * r !== d || (r - b) % 2) return [];
  return [...new Set([(-b - r) / 2, (-b + r) / 2])].sort((u, v) => u - v);
}
/** A 가 세 원소이고 곱이 겹치는 정수 a */
export const overlapH5 = (p: number) =>
  RANGE.filter((a) => a !== 1 && a !== p && productSet(p, a).length < 6);
/** 곱이 겹치는 까닭의 이름(같은 문항 열쇠 · 해설) */
export function kindH5(p: number, a: number): string {
  if (a === 1 || a === p) return "원소가 겹침";
  if (a === 0) return "0";
  if (a === -1) return "−1";
  if (a === -p) return "−p";
  if (a === p * p) return "p²";
  if (a * a === p) return "√p";
  return "그 밖";
}
/** 정답 · 버린 근 · 겹침에서 얻은 답 · 흔한 잘못의 합 */
export function solveH5(p: number, s: number) {
  const roots = naiveRootsH5(p, s);
  const bad = new Set([1, p, ...overlapH5(p)]);
  const kept = roots.filter((a) => !bad.has(a));
  const rejected = roots.filter((a) => bad.has(a));
  const extra = overlapH5(p).filter(
    (a) => !roots.includes(a) && sum(productSet(p, a)) === s,
  );
  const right = [...kept, ...extra].sort((u, v) => u - v);
  return {
    roots,
    kept,
    rejected,
    extra,
    right,
    // 겹침에서 답을 얻지 않는 문항이면 «식의 근만 본» 풀이가 곧 바른 풀이다 — 그때는 그 잘못을 세지 않는다
    slips: {
      "겹침을 안 보아도 같음": sum(roots),
      // A 의 원소가 겹치는 근(1, p)만 버리고 곱의 겹침은 보지 않은 풀이(심화 검토 10 — 132)
      "곱의 겹침을 안 보아도 같음": sum(
        roots.filter((a) => a !== 1 && a !== p),
      ),
      ...(extra.length ? { "식의 근만 보아도 같음": sum(kept) } : {}),
    },
  };
}
const set = (xs: readonly number[]) => `\\{${xs.join(", ")}\\}`;

export const productSetWithLetter = spec<A>({
  key: "product-set-with-letter",
  format: "단답형",
  difficulty: "심화하",
  title: "곱의 집합의 원소의 합에서 문자의 값 — 겹치는 곱",
  ability: "reasoning",
  plan: "곱 여섯이 모두 다를 때의 식을 풀고, 곱이 겹치는 a 는 따로 B 를 나열해 실제 합을 본다.",
  why: "곱이 모두 다를 때와 겹칠 때로 경우를 나누어, 식의 근 가운데 겹치는 값은 버리고 겹치는 값 가운데 합이 맞는 것은 더해야 한다.",
  concepts: [3, 6],
  pre: [],
  bundle: "D",
  signed: true,
  prompt:
    "세 원소로 이루어진 집합 $A=\\{1, @, a\\}$에 대하여 집합 $B=\\{xy\\mid x\\in A,\\ y\\in A\\}$의 모든 원소의 합이 $@$일 때, 모든 정수 $a$의 값의 합을 구하시오.",
  args: [],
  more: {
    domain: "p 는 2 · 3 · 4 · 5 · −2 · −3, S 는 −10 ~ 150",
    when: "곱이 모두 다르다고 본 식이 정수근을 갖고, 그 근 가운데 버릴 것이 있거나 곱이 겹치는 값 가운데 답이 있다. 겹침을 안 본 합 · 식의 근만 본 합이 정답과 다르다. 답의 합이 0 이 아니고 발문의 수와 같지 않다.",
    branch: "식의 근을 버림 / 겹치는 값이 답",
    load: "곱 여섯 · 겹치는 값 다섯 이하",
    each: () => {
      const out: A[] = [];
      for (const p of [2, 3, -2, 4, -3, 5])
        for (let s = -10; s <= 150; s += 1) out.push([p, s]);
      return out;
    },
    test: (p, s) => {
      const r = solveH5(p, s);
      const total = sum(r.right);
      return (
        (!r.roots.length &&
          !r.extra.length &&
          "식의 정수근이 없고 겹침도 답이 아님") ||
        (!r.rejected.length &&
          !r.extra.length &&
          "겹침이 답에 드러나지 않음") ||
        (!r.right.length && "답이 없음") ||
        (r.right.length > 3 && "답이 많음") ||
        (total === 0 && "합이 0") ||
        ([p, s, 1].includes(total) && "답이 발문의 수") ||
        Object.entries(r.slips).find(([, v]) => v === total)?.[0] ||
        false
      );
    },
    count: 10,
    // 같은 판단(버린 근의 까닭 · 답이 된 겹침의 까닭)이면 같은 문항이다
    twin: (p, s) => {
      const r = solveH5(p, s);
      const k = (xs: number[]) =>
        xs
          .map((a) => kindH5(p, a))
          .sort()
          .join(",");
      return `버림:${k(r.rejected)}|더함:${k(r.extra)}|남음:${r.kept.length}`;
    },
    same: (p, s) => [`prodset:${p}|${solveH5(p, s).right.join(",")}`],
    // 묶음 D 의 판단(같은 값은 한 원소)을 빼면 곱이 모두 다르다고 본 식의 근을 다 더한다
    drop: (p, s) => `$${sum(solveH5(p, s).roots)}$`,
  },
  make(p, s) {
    const r = solveH5(p, s);
    const [b, c] = [p + 1, 1 + p + p * p - s];
    const lin = `a^2${b ? `${b > 0 ? "+" : ""}${b === 1 ? "" : b === -1 ? "-" : b}a` : ""}${c ? (c > 0 ? `+${c}` : `${c}`) : ""}`;
    const fac = r.roots.map((v) => `(a${v > 0 ? `-${v}` : `+${-v}`})`);
    const pp = p < 0 ? `(${p})` : `${p}`;
    const why = (a: number) => {
      if (a === 1 || a === p)
        return `$a=${a}$이면 $A$의 원소가 겹쳐 세 원소가 아니다`;
      const xs = productSet(p, a);
      return `$a=${a}$이면 곱이 겹쳐 $B=${set(xs)}$, 원소의 합은 $${sumTex(xs)}=${sum(xs)}$이다`;
    };
    const overlaps = [
      ...new Set([...r.rejected.filter((a) => a !== 1 && a !== p), ...r.extra]),
    ].sort((u, v) => u - v);
    const others = overlapH5(p).filter((a) => !overlaps.includes(a));
    return {
      branch: r.rejected.length ? "식의 근을 버림" : "겹치는 값이 답",
      slots: [p, s],
      answer: `$${sum(r.right)}$`,
      steps: [
        `$x\\in A$, $y\\in A$인 곱은 $1$, $${p}$, $${pp}^2=${p * p}$, $a$, $${p}a$, $a^2$이다.`,
        `이 여섯 수가 모두 다르면 $1${p < 0 ? p : `+${p}`}+${p * p}+a${p < 0 ? p : `+${p}`}a+a^2=${s}$이므로 $${lin}=0$${
          r.roots.length
            ? `, 곧 $${fac.length === 1 ? `${fac[0]}^2` : fac.join("")}=0$에서 $a=${r.roots.join("$ 또는 $a=")}$이다.`
            : `이다. 판별식을 $D$라 하면 ${b * b - 4 * c < 0 ? `$D=${b * b - 4 * c}<0$이므로 실수인 $a$가 없다` : `$D=${b * b - 4 * c}$이 제곱수가 아니므로 정수인 $a$가 없다`}.`
        }`,
        `곱이 겹치는 정수 $a$는 $${overlapH5(p).join("$, $")}$이다. ${[...overlaps.map(why), ...r.rejected.filter((a) => a === 1 || a === p).map(why)].join(". ")}.${others.length ? ` 나머지 $${others.join("$, $")}$에서는 원소의 합이 $${s}$가 아니다.` : ""}`,
        r.rejected.length
          ? `따라서 식의 근 가운데 $a=${r.rejected.join("$, $a=")}$는 버린다${r.extra.length ? `. 또 $a=${r.extra.join("$, $a=")}$는 곱이 겹쳐도 원소의 합이 $${s}$이므로 알맞다` : ""}.`
          : r.kept.length
            ? `따라서 식의 근 $a=${r.kept.join("$, $a=")}$와 함께, 곱이 겹치는 $a=${r.extra.join("$, $a=")}$도 원소의 합이 $${s}$이므로 알맞다.`
            : `따라서 곱이 모두 다른 경우에는 답이 없고, 곱이 겹치는 $a=${r.extra.join("$, $a=")}$는 원소의 합이 $${s}$이므로 알맞다.`,
        r.right.length > 1
          ? `구하는 정수 $a$는 $${r.right.join("$, $")}$이고, 그 합은 $${sumTex(r.right)}=${sum(r.right)}$이다.`
          : `조건을 만족시키는 정수 $a$는 $${r.right[0]}$ 하나이다. 따라서 구하는 값은 $${r.right[0]}$이다.`,
      ],
    };
  },
  check(slots) {
    const [p, s] = slots.map(int);
    need(![0, 1, -1].includes(p));
    // 정수 a 마다 B 를 나열해 실제 합을 본다(곱이 모두 다르다고 보지 않는다)
    const sumOf = (a: number) => {
      const xs = [
        ...new Set([1, p, a].flatMap((x) => [1, p, a].map((y) => x * y))),
      ];
      return xs.reduce((u, v) => u + v, 0);
    };
    const ok = Array.from({ length: 121 }, (_, i) => i - 60).filter(
      (a) => a !== 1 && a !== p && sumOf(a) === s,
    );
    need(ok.length > 0);
    const total = ok.reduce((u, v) => u + v, 0);
    const all = Array.from({ length: 121 }, (_, i) => i - 60);
    const listOf = (a: number) =>
      [...new Set([1, p, a].flatMap((x) => [1, p, a].map((y) => x * y)))].sort(
        (u, v) => u - v,
      );
    const hit = all.filter((a) => a !== 1 && a !== p && listOf(a).length < 6);
    // 해설이 나열해 보이는 겹침: 곱이 모두 다르다고 본 식의 근이거나 실제 합이 S 인 값 — «합의 식=합»으로 찾는다
    const roots = all.filter((a) => 1 + p + p * p + a + p * a + a * a === s);
    const shown = hit.filter((a) => roots.includes(a) || sumOf(a) === s);
    const tex = (xs: number[]) =>
      xs
        .filter((v) => v !== 0)
        .join("+")
        .replace(/\+-/g, "-") || "0";
    return res(total, [
      ...shown.map((a) => eq(tex(listOf(a)), sumOf(a))),
      total,
    ]);
  },
});
