/**
 * 심화중 · 서술형 — 설계 26 «정의역 · 공역이 같은 함수의 함숫값 조건 결합»: X={1, …, n} 에서 X 로의 함수 f 가
 * (가) 모든 x 에 대하여 f(x) ≥ (하한) 이고 (나) 함숫값의 합이 S 일 때 f 의 개수.
 * 결정적인 판단(둘 이상): 원소 k 마다 f(k) 에서 하한(1 보다 작으면 1)을 뺀 값 a_k 를 두면 (가)와 공역(f(k) ≤ n)에서
 * 0 ≤ a_k ≤ (n − 하한) 이고, (나)에서 a_k 의 합이 T(2 또는 3)가 된다. T 를 나누는 꼴(2 · 1+1, 3 · 2+1 · 1+1+1)로 경우를 나누고
 * 경우마다 공역의 상한이 막는 원소를 빼고 센다 — 상한이 한 경우를 통째로 막기도 한다(f(x) ≥ 2 에서 a_k=3).
 * 흔한 오해(끝까지 풀어 다른 답 — test 가 문항마다 본다): 공역의 상한을 빠뜨림(상한 없이 셈) · 마지막 경우(모두 1)를 빠뜨림 ·
 * 경우의 수를 더하지 않고 곱함.
 * 순열 · 조합의 식은 쓰지 않는다 — 경우마다 원소(또는 원소의 짝)를 늘어놓아 센다.
 */
import { eq, n as num, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { readList, steady } from "./kit";

const VALUE = "m2-04-01-c3";

/** 원소의 수 n, 하한의 꼴(0 x · 1 x−1 · 2 상수 2 · 3 x−2), 하한을 뺀 값의 합 T */
type A = [n: number, low: number, T: number];
const LOWS = ["x", "x-1", "2", "x-2"] as const;
const BRANCHES = ["하한이 x", "하한이 x−1", "하한이 상수", "하한이 x−2"];
const lowAt = (low: string, x: number) => {
  const m = /^x(?:([+-])(\d+))?$/.exec(low);
  if (m) return x + (m[1] === "-" ? -1 : 1) * Number(m[2] ?? 0);
  need(/^\d+$/.test(low), `하한을 읽지 못했다: ${low}`);
  return Number(low);
};
const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
/** 원소마다의 하한(1 보다 작으면 1)과 a_k 의 상한 */
function bounds(n: number, low: string) {
  const xs = range(n);
  const base = xs.map((x) => Math.max(1, lowAt(low, x)));
  return { xs, base, cap: base.map((b) => n - b) };
}
/** T 를 나누는 꼴 — 큰 조각부터(2 · 1+1, 3 · 2+1 · 1+1+1) */
const PARTS: Record<number, number[][]> = {
  2: [[2], [1, 1]],
  3: [[3], [2, 1], [1, 1, 1]],
};
/** 꼴마다 a_k 를 정하는 방법(원소에 조각을 놓는 것) — 상한 caps 를 넘지 않게. 상한을 안 보면 caps 를 Infinity 로 */
function placements(caps: readonly number[], part: readonly number[]) {
  const out: number[][] = [];
  const go = (i: number, used: number[], at: number[]) => {
    if (i === part.length) return out.push(at);
    for (let k = 0; k < caps.length; k++) {
      if (used.includes(k) || caps[k]! < part[i]!) continue;
      // 같은 크기의 조각은 원소 번호가 커지는 차례로만(같은 a 를 두 번 세지 않게)
      if (i && part[i] === part[i - 1] && k < at[i - 1]!) continue;
      go(i + 1, [...used, k], [...at, k]);
    }
  };
  go(0, [], []);
  return out;
}
function solve(n: number, low: string, T: number) {
  const { xs, base, cap } = bounds(n, low);
  const parts = PARTS[T]!;
  const cases = parts.map((p) => placements(cap, p));
  const counts = cases.map((c) => c.length);
  const total = counts.reduce((s, c) => s + c, 0);
  const free = parts.map(
    (p) =>
      placements(
        cap.map(() => Infinity),
        p,
      ).length,
  );
  const nonzero = counts.filter(Boolean);
  return {
    xs,
    base,
    cap,
    parts,
    cases,
    counts,
    total,
    sum: base.reduce((s, b) => s + b, 0) + T,
    wrongs: [
      free.reduce((s, c) => s + c, 0),
      total - counts[counts.length - 1]!,
      nonzero.reduce((s, c) => s * c, 1),
    ],
  };
}
const sumText = (n: number) =>
  range(n)
    .map((k) => `f(${k})`)
    .join("+");
const aSum = (n: number) =>
  range(n)
    .map((k) => `a_${k}`)
    .join("+");
const slotsOf = (n: number, low: number, T: number) => [
  range(n).join(", "),
  LOWS[low]!,
  sumText(n),
  String(solve(n, LOWS[low]!, T).sum),
];
/**
 * 인쇄된 칸을 그대로 읽어 X 에서 X 로의 함수를 모두 늘어놓고 센다(문항을 만든 식을 쓰지 않는다) — 경우마다의 수도
 * «f(k) 에서 하한을 뺀 값»의 꼴로 다시 묶어 센다.
 */
function count([xt, lt, st, vt]: readonly string[]) {
  const xs = readList(String(xt));
  const n = xs.length;
  need(
    xs.every((x, i) => x === i + 1),
    "X 가 1 부터 n 까지가 아니다",
  );
  const terms = [...String(st).matchAll(/f\((\d+)\)/g)].map((m) =>
    Number(m[1]),
  );
  need(
    String(st).replace(/f\(\d+\)|\+/g, "") === "" &&
      terms.every((t) => xs.includes(t)),
    "(나)의 합을 읽지 못했다",
  );
  const S = Number(vt);
  const low = String(lt).trim();
  const base = xs.map((x) => Math.max(1, lowAt(low, x)));
  const cand = xs.map((x, i) => xs.filter((y) => y >= base[i]!));
  need(
    cand.every((c) => c.length),
    "(가)를 만족시키는 값이 없는 원소",
  );
  const byPattern = new Map<string, number>();
  let total = 0;
  const walk = (i: number, f: number[]) => {
    if (i === n) {
      if (terms.reduce((s, t) => s + f[t - 1]!, 0) !== S) return;
      total++;
      const key = f
        .map((y, k) => y - base[k]!)
        .filter(Boolean)
        .sort((u, v) => v - u)
        .join("+");
      byPattern.set(key, (byPattern.get(key) ?? 0) + 1);
      return;
    }
    for (const y of cand[i]!) walk(i + 1, [...f, y]);
  };
  walk(0, []);
  return { total, byPattern, n, S, baseSum: base.reduce((s, b) => s + b, 0) };
}
const solveSlots = (slots: readonly string[]) => String(count(slots).total);
const setText = (ks: readonly number[]) => `\\{${ks.join(", ")}\\}`;

export const condSum = spec<A>({
  key: "function-count-from-lower-bound-and-value-sum",
  format: "서술형",
  difficulty: "심화중",
  title: "함숫값의 하한과 합의 조건을 함께 만족시키는 함수의 개수",
  ability: "reasoning",
  plan: "f(k) 에서 (가)의 하한을 뺀 값 a_k 를 두어 공역에서 a_k 의 상한을 정하고, (나)를 a_k 의 합으로 바꾼 뒤 합을 나누는 꼴로 경우를 나누어 센다.",
  why: "(가)는 함숫값의 아래쪽만 정하고 위쪽은 공역이 정한다. 두 조건을 함께 만족시키는 대응은 하한을 넘는 값을 어느 원소에 얼마씩 나누어 주는가로 정해지므로, 나누는 꼴로 경우를 나누고 공역의 상한을 넘는 것을 뺀다.",
  concepts: [1, 3],
  pre: [VALUE],
  prompt:
    "집합 $X=\\{@\\}$에 대하여 $X$에서 $X$로의 함수 $f$가 다음 조건을 만족시킬 때, 함수 $f$의 개수를 구하고, 그 과정을 서술하시오.\n\n(가) $X$의 모든 원소 $x$에 대하여 $f(x)\\ge @$이다.\n(나) $@=@$",
  args: [],
  more: {
    domain:
      "n 은 4 · 5, 하한은 x · x−1 · 2 · x−2, 하한을 뺀 값의 합 T 는 2 · 3",
    when: "공역의 상한이 어떤 원소를 막아 상한을 빠뜨리면 답이 달라지고, 비지 않은 경우가 둘 이상이다. 마지막 경우를 빠뜨리거나 경우의 수를 곱하면 다른 답이다. 답이 발문에 보이지 않고, 발문의 수를 하나 바꾸면 답이 바뀐다.",
    branch: BRANCHES.join(" / "),
    load: "함수의 개수 40 이하",
    each: () => {
      const out: A[] = [];
      for (const T of [2, 3])
        for (const n of [4, 5])
          for (let low = 0; low < LOWS.length; low++) out.push([n, low, T]);
      return out;
    },
    test: (n, low, T) => {
      const r = solve(n, LOWS[low]!, T);
      const slots = slotsOf(n, low, T);
      return (
        (r.total > 40 && "개수가 큼") ||
        (r.counts.filter(Boolean).length < 2 && "비지 않은 경우가 하나") ||
        (r.wrongs.includes(r.total) && "틀리게 풀어도 같은 답") ||
        (String(count(slots).total) !== String(r.total) &&
          "늘어놓아 센 수와 다름") ||
        (echoes(`$${r.total}$`, slots.join(" ")) && "답이 발문에 보임") ||
        (steady(slots, solveSlots) && "바꾸어도 답이 같은 칸")
      );
    },
    // 오답마다 그 실수를 따라 함수를 다시 늘어놓아 센다(경우의 꼴을 쓰지 않고): 상한을 빠뜨림은 f(x) 를 n 보다 크게도 두고,
    // 모두 1 인 경우를 빠뜨림은 a_k ≥ 2 인 원소가 있는 것만, 곱은 꼴마다 센 수를 곱한다.
    audit: (n, low, T) => {
      const r = solve(n, LOWS[low]!, T);
      const { base } = r;
      const S = r.sum;
      let free = 0;
      let big = 0;
      const byKind = new Map<string, number>();
      const walk = (i: number, f: number[], top: number) => {
        if (i === n) {
          if (f.reduce((s, y) => s + y, 0) !== S) return;
          const ds = f.map((y, k) => y - base[k]!);
          if (top === Infinity) return void free++;
          if (ds.some((d) => d >= 2)) big++;
          const kind = ds.filter(Boolean).sort().join(",");
          byKind.set(kind, (byKind.get(kind) ?? 0) + 1);
          return;
        }
        for (let y = base[i]!; y <= Math.min(top, base[i]! + T); y++)
          walk(i + 1, [...f, y], top);
      };
      walk(0, [], Infinity);
      walk(0, [], n);
      const product = [...byKind.values()].reduce((s, c) => s * c, 1);
      const want = [free, big, product];
      return (
        (want.some((v, i) => v !== r.wrongs[i]) &&
          `오답을 다시 센 값이 다름 ${want} ${r.wrongs}`) ||
        (want.includes(r.total) && "오답이 정답과 같음")
      );
    },
    twin: (...a) => a.join("|"),
    // 하한을 뺀 값의 상한이 j 이상인 원소의 수(j = 1 … T)가 같으면 경우마다의 수가 모두 같아 같은 문항이다
    // («f(x) ≥ x» 를 원소 다섯에서 묻는 것과 «f(x) ≥ x−1» 을 원소 넷에서 묻는 것).
    same: (n, low, T) => {
      const { cap } = bounds(n, LOWS[low]!);
      const prof = range(T).map((j) => cap.filter((c) => c >= j).length);
      return [`h2f1:condsum:${T}|${prof.join(",")}`];
    },
    count: 8,
  },
  make(n, low, T) {
    const L = LOWS[low]!;
    const r = solve(n, L, T);
    const { xs, base, cap } = r;
    const baseSum = base.reduce((s, b) => s + b, 0);
    const names = ["(i)", "(ii)", "(iii)"];
    const caseText = (i: number) => {
      const part = r.parts[i]!;
      const got = r.cases[i]!;
      // 별책 높이: «나머지는 0» 은 합이 정해 주므로 머리에서 뺀다
      const head =
        part.length === 1
          ? `${names[i]} $a_k=${part[0]}$인 원소가 하나인 경우`
          : part.every((v) => v === 1)
            ? `${names[i]} $a_k=1$인 원소가 ${part.length === 2 ? "둘" : "셋"}인 경우`
            : `${names[i]} $a_k=2$, $a_k=1$인 원소가 하나씩인 경우`;
      const allow = (v: number) => xs.filter((_, k) => cap[k]! >= v);
      if (!got.length)
        return `${head}, 모든 $a_k$가 $${Math.max(...cap)}$ 이하이므로 $a_k=${part[0]}$인 원소가 없다.`;
      if (part.length === 1)
        return `${head}, $a_k=${part[0]}$일 수 있는 원소는 ${allow(part[0]!)
          .map((k) => `$${k}$`)
          .join(", ")}이므로 $${got.length}$가지이다.`;
      if (part.every((v) => v === 1))
        return `${head}, $a_k\\ge 1$일 수 있는 원소 ${allow(1)
          .map((k) => `$${k}$`)
          .join(
            ", ",
          )}에서 고른 모임은 ${got.map((ks) => `$${setText(ks.map((k) => xs[k]!))}$`).join(", ")}의 $${got.length}$가지이다.`;
      const two = allow(2);
      const each = two.map((j) => got.filter((g) => xs[g[0]!] === j).length);
      // 별책 높이: 원소마다의 수가 같으면 «각각 c가지씩» 으로 한 번만 적는다
      const per = each.every((c) => c === each[0])
        ? `각각 $${each[0]}$가지씩`
        : `차례로 ${each.map((c) => `$${c}$`).join(", ")}가지`;
      return `${head}, $a_k=2$일 수 있는 원소 ${two.map((k) => `$${k}$`).join(", ")}마다 $a_k=1$인 원소는 나머지 가운데 $a_k\\ge 1$일 수 있는 것이므로 ${per}, 모두 $${got.length}$가지이다.`;
    };
    const nonzero = r.counts.filter(Boolean);
    const total = r.total;
    // 양 끝이 같으면 등식으로 쓴다(«4≤f(4)≤4» 가 아니라 «f(4)=4»).
    const ranges = xs
      .map((x, k) => (cap[k] ? `$0\\le a_${x}\\le ${cap[k]}$` : `$a_${x}=0$`))
      .join(", ");
    const fRanges = xs
      .map((x, k) =>
        base[k] === n ? `$f(${x})=${n}$` : `$${base[k]}\\le f(${x})\\le ${n}$`,
      )
      .join(", ");
    return {
      branch: BRANCHES[low]!,
      slots: slotsOf(n, low, T),
      answer: `$${total}$`,
      steps: [
        `(가)의 하한과 공역 $X$에서 ${fRanges}이다.`,
        [
          `${xs.map((x, k) => `$a_${x}=f(${x})-${base[k]}$`).join(", ")}로 놓으면 ${ranges}이고, (나)에서 $${aSum(n)}=${r.sum}-${baseSum}=${T}$이다.`,
          `$a_k$의 합이 $${T}$임은 구했으나 공역에서 오는 $a_k$의 상한을 밝히지 않았다.`,
          `$a_k$를 두지 않고 $f(k)$의 값을 직접 늘어놓아 (나)의 합이 $${r.sum}$이 되는 것을 경우로 나누어 세어도 된다.`,
          `공역의 상한 $f(x)\\le ${n}$을 빠뜨려 $a_k$의 상한 없이 세었다. 끝까지 풀어 함수의 개수를 $${r.wrongs[0]}$으로 답했다.`,
          undefined,
          { evidence: "$a_k$의 범위와 $a_k$의 합" },
        ],
        [
          `$${aSum(n)}=${T}$를 만족시키는 $a_k$는 합 $${T}$를 나누는 꼴로 경우를 나눈다. ${r.parts.map((_, i) => caseText(i)).join(" ")}`,
          // 재검토 msg_66e1fd822b45 7: 0가지인 경우는 적지 않아도 되므로 부분 점수는 남은 경우 가운데 하나가 빠진 것으로 쓴다.
          (() => {
            const live = r.parts
              .map((_, i) => i)
              .filter((i) => r.cases[i]!.length);
            const dead = r.parts
              .map((_, i) => i)
              .filter((i) => !r.cases[i]!.length);
            const josa = ["은", "는", "은"];
            const which =
              live.length === r.parts.length
                ? `${r.parts.length === 2 ? "두" : "세"} 경우`
                : live.map((i) => names[i]).join(", ");
            const miss =
              live.length === 1
                ? `경우를 나누었으나 ${names[live[0]!]}의 경우를 세지 않았다.`
                : `경우를 나누어 세었으나 ${which} 가운데 하나가 빠졌다.`;
            return `${miss}${dead.length ? ` ${dead.map((i) => names[i]).join(", ")}${josa[dead.at(-1)!]} $0$가지이므로 적지 않아도 된다.` : ""}`;
          })(),
          `${xs.map((x) => `$f(${x})$`).join(", ")}의 값을 차례로 정해 빠짐없이 늘어놓아 세거나, $a_k$의 값을 원소 차례로 정해 나가는 나뭇가지 그림으로 세어도 된다.`,
          `$a_k=1$인 원소가 ${T === 2 ? "둘" : "셋"}인 경우를 빠뜨렸다. 끝까지 풀어 함수의 개수를 $${r.wrongs[1]}$로 답했다.`,
          undefined,
          { evidence: `합 $${T}$를 나누는 꼴마다의 수` },
        ],
        `$${aSum(n).replaceAll("+", "$, $")}$의 값이 정해지면 ${xs.map((x, k) => `$f(${x})=a_${x}+${base[k]}$`).join(", ")}로 함수 $f$가 하나씩 정해지고, $a_k$의 값이 다르면 함수도 다르다.`,
        [
          `따라서 구하는 함수 $f$의 개수는 $${nonzero.join("+")}=${total}$이다.`,
          `경우마다의 수를 구했으나 그 합을 구하지 않았다.`,
          `$X$에서 $X$로의 함수 가운데 (가)를 만족시키는 것을 모두 늘어놓고 (나)의 합으로 골라 세어도 된다.`,
          `경우마다의 수를 더하지 않고 곱해 $${nonzero.join("\\times ")}=${r.wrongs[2]}$로 답했다.`,
          undefined,
          { points: 1, evidence: "경우마다의 수의 합" },
        ],
      ],
    };
  },
  check(slots) {
    // 인쇄된 X · 하한 · 합을 읽어 함수를 모두 늘어놓고 센다. 중간값: a_k 의 합, 경우마다의 수의 합.
    const { total, byPattern, n, S, baseSum } = count(slots.map(String));
    need(total > 0, "조건을 만족시키는 함수가 없다");
    const T = S - baseSum;
    const order = (PARTS[T] ?? [])
      .map((p) => byPattern.get(p.join("+")) ?? 0)
      .filter(Boolean);
    need(
      order.reduce((s, c) => s + c, 0) === total,
      "하한을 뺀 값의 합이 2 · 3 이 아니다",
    );
    return res(
      num(total),
      [eq(aSum(n), num(T))],
      [eq("a_k", num(PARTS[T]![0]![0]!))],
      [eq(order.join("+"), num(total))],
    );
  },
});
