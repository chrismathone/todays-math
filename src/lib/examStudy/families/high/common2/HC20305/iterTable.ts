/**
 * 응용 · 객관식 — 표로 준 함수 f: X→X 의 거듭 합성 fᵐ(s)+fⁿ(s).
 * 결정적인 판단: s 에서 함숫값을 따라가면 몇 번 뒤부터 같은 값들이 되풀이된다. 되풀이가 시작되기 전의 t 번을 빼고
 * 남은 횟수를 되풀이의 길이 L 로 나눈 나머지로 fᵐ(s), fⁿ(s)를 정한다.
 * 묶음 «거듭 합성»에 더하는 판단: 되풀이가 처음부터 시작되지 않는다(유형 6 의 −x+a 는 두 번마다 제자리).
 * X 의 원소는 모두 s 에서 따라가는 길 위에 있다 — 표의 칸이 모두 답에 쓰인다. 묻는 것을 두 값의 합으로 둔 것은 답이
 * 표의 원소(발문에 다 보인다)가 되지 않게 하려는 것이다.
 * 오답(모두 실제 오해로 끝까지 푼 값): 앞의 t 번을 다시 더하지 않음 · 앞의 t 번을 빼지 않고 나눔 · 처음 되풀이될 때까지의
 * 원소 전부를 길이로 봄 · s 를 첫째로 세어 한 번 덜 따라감 · 한 번 더 따라감 · 나머지를 표의 x 에 넣음.
 */
import { eq, int, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import { spread } from "../../common1/grid";
import { pickFour, picksByMark, realValues } from "./kit";

const VALUE = "m2-04-01-c3";
const DEF = "$f^1=f$, $f^{n+1}=f\\circ f^n$ ($n$은 자연수)";
const promptOf = (N: number) => {
  const xs = Array.from({ length: N }, (_, i) => i + 1);
  return `집합 $X=\\{${xs.join(", ")}\\}$에서 $X$로의 함수 $f$가 다음 표와 같다.\n\n$\\begin{array}{c|${"c".repeat(N)}}x&${xs.join("&")}\\\\ \\hline f(x)&${xs.map(() => "@").join("&")}\\end{array}$\n\n${DEF}이라 할 때, $f^{@}(@)+f^{@}(@)$의 값은?`;
};
const SIZES = [5, 6] as const;

/** X 의 원소 수 N, 되풀이 앞의 횟수 t, 합성 횟수 m<n, 길의 차례(자릿수로 쓴 순열), 보일 오답의 차례 o */
type A = [N: number, t: number, m: number, n: number, perm: number, o: number];
type Base = [N: number, t: number, m: number, n: number, perm: number];

const digits = (perm: number) => String(perm).split("").map(Number);
/** 길 p₀=s → p₁ → … → p_{N−1} → p_t 의 표 */
function tableOf(N: number, t: number, perm: number) {
  const p = digits(perm);
  const f = new Map<number, number>();
  p.forEach((v, i) => f.set(v, i < N - 1 ? p[i + 1] : p[t]));
  return { p, f, cells: Array.from({ length: N }, (_, i) => f.get(i + 1)!) };
}
/** s 에서 k 번 따라간 값 */
const walk = (f: ReadonlyMap<number, number>, s: number, k: number) => {
  let v = s;
  for (let i = 0; i < k; i++) v = f.get(v)!;
  return v;
};
function build(...[N, t, m, n, perm]: Base) {
  const { p, f, cells } = tableOf(N, t, perm);
  const L = N - t;
  const s = p[0];
  return { p, f, cells, L, s, ans: walk(f, s, m) + walk(f, s, n) };
}
function misreads(...[N, t, m, n, perm]: Base): [number, string][] {
  const { f, L, s } = build(N, t, m, n, perm);
  const two = (g: (k: number) => number) => walk(f, s, g(m)) + walk(f, s, g(n));
  const [rm, rn] = [(m - t) % L, (n - t) % L];
  return [
    [
      two((k) => (k - t) % L),
      `$${m}-${t}$, $${n}-${t}$을 $${L}$로 나눈 나머지 $${rm}$, $${rn}$만큼만 $${s}$에서 따라가, 앞의 $${t}$번을 다시 더하지 않은 값이다.`,
    ],
    [
      two((k) => k % L),
      `앞의 $${t}$번을 빼지 않고 $${m}$, $${n}$을 $${L}$로 나눈 나머지 $${m % L}$, $${n % L}$만큼 $${s}$에서 따라간 값이다.`,
    ],
    [
      two((k) => k % N),
      `$${s}$에서 처음 되풀이될 때까지의 원소 $${N}$개가 통째로 되풀이된다고 보아, $${m}$, $${n}$을 $${N}$으로 나눈 나머지 $${m % N}$, $${n % N}$만큼 따라간 값이다.`,
    ],
    [
      two((k) => k - 1),
      `$${s}$를 첫째 값으로 세어 $f$를 $${m - 1}$번, $${n - 1}$번만 적용한 값이다.`,
    ],
    [
      two((k) => k + 1),
      `되풀이되는 $${L}$개에서 나머지가 가리키는 자리의 다음 값을 골라 $f$를 $${m + 1}$번, $${n + 1}$번 적용한 값이다.`,
    ],
    ...(rm >= 1 && rn >= 1
      ? ([
          [
            f.get(rm)! + f.get(rn)!,
            `나머지 $${rm}$, $${rn}$을 표의 $x$에 넣어 $f(${rm})+f(${rn})$을 답으로 본 값이다.`,
          ],
        ] as [number, string][])
      : []),
    // fix305a 8(31): 나머지가 0 인 쪽은 바르게 구했으나 다른 쪽의 나머지 r 을 되풀이되는 값의 r 째 자리로 읽음
    ...((rm === 0) !== (rn === 0)
      ? ([
          [
            two((k) => ((k - t) % L === 0 ? k : k - 1)),
            (() => {
              const [ok, bad, r] = rm === 0 ? [m, n, rn] : [n, m, rm];
              const cyc = Array.from({ length: L }, (_, j) =>
                walk(f, s, t + j),
              );
              return `$f^{${ok}}(${s})$는 바르게 구했으나 $f^{${bad}}(${s})$에서 나머지 $${r}$을 되풀이되는 값 $${cyc.join(", ")}$의 $${r}$번째 자리로 읽은 값이다.`;
            })(),
          ],
        ] as [number, string][])
      : []),
  ];
}
const valuesOf = (...base: Base) =>
  realValues(build(...base).ans, misreads(...base));

/**
 * 인쇄된 표에서 s, f(s), f²(s), … 을 직접 따라가 적고, 되풀이가 시작되는 자리와 길이를 그 목록에서 찾아 오해마다의 값을
 * 다시 구한다. 오답 설명의 값과 차례대로 같아야 하고, 줄이지 않고 그대로 따라간 값은 정답과 같아야 한다.
 */
function auditOf(...base: Base): string | false {
  const [N, , m, n] = base;
  const { cells, ans } = build(...base);
  const s = digits(base[4])[0];
  const seq = [s];
  while (seq.length < 120) seq.push(cells[seq[seq.length - 1] - 1]);
  const t = firstRepeat(seq);
  const L = seq.slice(t + 1).indexOf(seq[t]) + 1;
  const both = (g: (k: number) => number) => seq[g(m)] + seq[g(n)];
  const [rm, rn] = [(m - t) % L, (n - t) % L];
  const found = [
    both((k) => (k - t) % L),
    both((k) => k % L),
    both((k) => k % N),
    both((k) => k - 1),
    both((k) => k + 1),
    ...(rm >= 1 && rn >= 1 ? [cells[rm - 1] + cells[rn - 1]] : []),
    ...((rm === 0) !== (rn === 0)
      ? [both((k) => ((k - t) % L === 0 ? k : k - 1))]
      : []),
  ];
  if (seq[m] + seq[n] !== ans) return "그대로 따라간 값이 정답과 다름";
  if (found.includes(ans)) return "오해가 정답을 냄";
  const said = misreads(...base);
  if (said.length !== found.length || said.some(([v], i) => v !== found[i]))
    return "오답 설명과 값이 다름";
  return false;
}
/** 목록에서 처음으로 다시 나오는 값이 처음 나온 자리 */
function firstRepeat(seq: readonly number[]) {
  for (let i = 1; i < seq.length; i++) {
    const j = seq.indexOf(seq[i]);
    if (j < i) return j;
  }
  return -1;
}

/** 순열을 사전 차례로 */
function perms(xs: readonly number[]): number[][] {
  if (xs.length <= 1) return [xs.slice()];
  return xs.flatMap((x, i) =>
    perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((rest) => [x, ...rest]),
  );
}
const MS = [31, 38, 45, 50, 57];
const NS = [64, 72, 89, 100];
/** 표 · 횟수 · 보일 오답의 차례 — X 의 크기 N 에서 섞은 앞의 1500 개에서 */
function* candidates(size: number): Generator<A> {
  for (const N of [size]) {
    const xs = Array.from({ length: N }, (_, i) => i + 1);
    const bases: Base[] = [];
    for (const p of perms(xs))
      for (let t = 1; t <= N - 3; t++)
        for (const m of MS)
          for (const n of NS)
            if ((m - t) % (N - t) !== (n - t) % (N - t))
              bases.push([N, t, m, n, Number(p.join(""))]);
    for (const base of spread(bases, `h2-0305-iter-table-${N}`).slice(
      0,
      1500,
    )) {
      const { ans } = build(...base);
      if (ans <= N) continue;
      const vs = valuesOf(...base);
      if (vs.length < 4) continue;
      for (const o of picksByMark(
        vs.map(([v]) => v),
        ans,
      ))
        yield [...base, o] as A;
    }
  }
}

export const iterTable = spec<A>({
  key: "iterate-table-function",
  format: "객관식",
  difficulty: "응용",
  title: "표로 준 함수의 거듭 합성",
  ability: "reasoning",
  plan: "s 에서 함숫값을 따라가 되풀이가 시작되는 자리와 되풀이의 길이를 찾고, 앞의 횟수를 뺀 나머지로 fᵐ(s), fⁿ(s)를 정한다.",
  why: "fⁿ(s)를 n 번 다 따라갈 수는 없다 — 되풀이가 처음부터 시작되지 않으므로 앞의 횟수를 빼고 길이로 나누어야 한다.",
  concepts: [3],
  pre: [VALUE],
  bundle: "거듭 합성",
  prompt: SIZES.map(promptOf),
  args: [],
  more: {
    domain:
      "X 는 5 · 6 이하의 자연수 전체, 표는 X 의 원소가 모두 s 에서 따라가는 길 위에 있는 것, 되풀이 앞의 횟수 t 는 1 ~ N−3, m 은 31 ~ 57 의 다섯 수, n 은 64 ~ 100 의 네 수",
    when: "m−t, n−t 를 L 로 나눈 나머지가 서로 다르다. 답이 N 보다 크다(표의 원소가 아니다). 오해로 끝까지 푼 값 가운데 정답과 다른 정수가 넷 이상. 앞의 t 번을 빼지 않은 값이 정답과 다르다.",
    branch: "X 의 원소가 다섯 / 여섯",
    load: "합성 횟수 100 이하",
    each: () => {
      // 답이 두 원소의 합(N 보다 큼)이라 정답 번호가 뒤로 쏠린다 — 번호마다 줄을 세워 돌아가며 낸다(고르는 단계는 앞의
      // 후보 몇 개 가운데서 덜 쓰인 번호를 고른다).
      // 갈래(X 의 크기)마다 따로 줄을 세운다 — 고르는 단계의 줄이 갈래마다 따로다.
      const out: A[] = [];
      for (const size of SIZES) {
        const byMark = new Map<number, A[]>();
        for (const args of candidates(size)) {
          const [N, t, m, n, perm, o] = args;
          const { ans } = build(N, t, m, n, perm);
          const mark =
            1 +
            pickFour(valuesOf(N, t, m, n, perm), o).filter(([v]) => v < ans)
              .length;
          byMark.set(mark, [...(byMark.get(mark) ?? []), args]);
        }
        const lines = [...byMark.keys()].sort().map((k) => byMark.get(k)!);
        for (let i = 0; lines.some((l) => i < l.length); i++)
          for (const l of lines) if (i < l.length) out.push(l[i]);
      }
      return out;
    },
    test: (N, t, m, n, perm, o) => {
      const base: Base = [N, t, m, n, perm];
      const { ans, f, L, s, cells } = build(...base);
      const shown = pickFour(valuesOf(...base), o);
      // 두 함숫값의 합은 표의 함숫값 둘의 합을 넘지 못한다 — 그 밖의 보기가 둘이면 계산 없이 지워진다(fix305a 8 — 31)
      const [lo, hi] = [2 * Math.min(...cells), 2 * Math.max(...cells)];
      const outside = shown.filter(([v]) => v < lo || v > hi).length;
      return (
        (ans <= N && "답이 표의 원소") ||
        (outside > 1 && "치역만 보고 지워지는 보기가 둘") ||
        (shown.length < 4 && "오답이 모자람") ||
        (walk(f, s, m % L) + walk(f, s, n % L) === ans &&
          "앞의 횟수를 빼지 않아도 같은 답")
      );
    },
    audit: (N, t, m, n, perm) => auditOf(N, t, m, n, perm),
    twin: (N, t, m, n, perm) => `${N}|${t}|${m}|${n}|${perm}`,
    // 원소의 이름만 바꾼 표는 같은 문항이다 — 길의 모양(N, t)과 두 나머지가 같으면 하나만.
    same: (N, t, m, n) => [
      `h2f5:table:${N}|${t}|${(m - t) % (N - t)}|${(n - t) % (N - t)}`,
    ],
    count: 8,
    // 묶음에 더하는 판단: 되풀이 앞의 t 번을 빼고 나눈다. 빼면 처음부터 되풀이된다고 보아 m, n 을 L 로 바로 나눈다.
    drop: (N, t, m, n, perm) => {
      const { f, L, s } = build(N, t, m, n, perm);
      return `$${walk(f, s, m % L) + walk(f, s, n % L)}$`;
    },
  },
  make(N, t, m, n, perm, o) {
    const base: Base = [N, t, m, n, perm];
    const { p, f, cells, L, s, ans } = build(...base);
    const steps = p.map((v, i) => `$f(${v})=${i < N - 1 ? p[i + 1] : p[t]}$`);
    const fe = (e: number) => (e === 1 ? "f" : `f^{${e}}`);
    const line = (k: number) => {
      const r = (k - t) % L;
      const q = (k - t - r) / L;
      const v = walk(f, s, k);
      return r === 0
        ? `$${k}-${t}=${k - t}=${L}\\times ${q}$이므로 $f^{${k}}(${s})=${fe(t)}(${s})=${v}$`
        : `$${k}-${t}=${k - t}=${L}\\times ${q}+${r}$이므로 $f^{${k}}(${s})=${fe(t + r)}(${s})=${v}$`;
    };
    return {
      branch: N === 5 ? "X 의 원소가 다섯" : "X 의 원소가 여섯",
      form: SIZES.indexOf(N as 5 | 6),
      slots: [...cells.map(String), String(m), String(s), String(n), String(s)],
      answer: `$${ans}$`,
      steps: [
        `$${s}$에서 함숫값을 따라가면 ${steps.join(", ")}이다.`,
        `따라서 $${fe(t)}(${s})=${p[t]}$부터 $${p.slice(t).join("$, $")}$의 $${L}$개가 차례로 되풀이되고, ${t === 1 ? "모든" : `$${t}$ 이상의`} 자연수 $k$에 대하여 $f^{k+${L}}(${s})=f^{k}(${s})$이다.`,
        `${line(m)}이고, ${line(n)}이다.`,
        `그러므로 $f^{${m}}(${s})+f^{${n}}(${s})=${walk(f, s, m)}+${walk(f, s, n)}=${ans}$이다.`,
      ],
      wrong: pickFour(valuesOf(...base), o).map(
        ([v, why]) => [`$${v}$`, why] as const,
      ),
    };
  },
  check(slots, form) {
    // 인쇄된 표로 두 시작 원소에서 각각 직접 따라가고, 따라간 길의 함숫값과 «m−t», «n−t»를 해설과 견준다.
    const N = SIZES[form ?? 0];
    const cells = slots.slice(0, N).map((v) => int(String(v)));
    need(
      cells.every((v) => v >= 1 && v <= N),
      "함숫값이 X 밖",
    );
    const [m, s1, n, s2] = slots.slice(N).map((v) => int(String(v)));
    need(
      [s1, s2].every((s) => s >= 1 && s <= N),
      "시작 원소",
    );
    need(m >= 1 && n >= 1 && m <= 200 && n <= 200, "합성 횟수");
    const f = new Map(cells.map((v, i) => [i + 1, v] as const));
    const path = [s1];
    while (!path.includes(f.get(path[path.length - 1])!))
      path.push(f.get(path[path.length - 1])!);
    need(path.length === N, "X 의 원소가 모두 길 위에 있지 않다");
    const t = path.indexOf(f.get(path[N - 1])!);
    const [vm, vn] = [walk(f, s1, m), walk(f, s2, n)];
    return res(num(vm + vn), [
      ...path.map((v) => eq(`f(${v})`, num(f.get(v)!))),
      eq(`${m}-${t}`, num(m - t)),
      eq(`${n}-${t}`, num(n - t)),
      eq(`f^{${m}}(${s1})`, num(vm)),
      eq(`f^{${n}}(${s2})`, num(vn)),
    ]);
  },
});
