/**
 * 심화중 · 서술형 (통합 — HC10303 조합 · HC10301 합의 법칙) — (가) f(1)<f(2)<f(3), (나) f(3)+f(4)=s (또는 f(1)+f(4)=s)인
 * X={1, 2, 3, 4} 에서 Y 로의 함수의 개수.
 * 결정적인 판단(둘): ① (나)의 f(4)=s−t 가 Y 의 원소여야 하므로 사슬 끝의 값 t 의 범위가 (가)만의 범위보다 좁아진다.
 * ② 사슬 끝의 값을 t 로 정하면 나머지 두 값은 t 의 한쪽(작은 쪽 또는 큰 쪽)에서 서로 다른 둘을 고르는 조합이다.
 * t 마다 더한다(합의 법칙).
 * 꼴 0(사슬의 위 끝 f(3))과 꼴 1(아래 끝 f(1))은 값을 m+1−y 로 뒤집고 1 · 3 을 맞바꾸면 s ↔ 2(m+1)−s 로 같아진다 —
 * 같은 문항 열쇠가 이것을 묶는다.
 * 흔한 오해 «f(4)가 Y 안이어야 함을 보지 않음» · «고른 두 값을 순열로 셈» · «t 까지 넣어 고름»은 모든 문항에서 다른 답을
 * 낸다(test · audit).
 */
import { eq, n as num, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { C, cT, countFunctions, sumT, upTo } from "./kit";

const COMB = "h1-03-03-c1";
const SUM = "h1-03-01-c1";

const PROMPT = [0, 1].map(
  (form) =>
    `$@$ 이하의 자연수 전체의 집합을 $Y$라 할 때, 집합 $X=\\{1, 2, 3, 4\\}$에서 $Y$로의 함수 $f$ 가운데 다음 조건을 만족시키는 것의 개수를 구하고, 그 과정을 서술하시오.\n\n(가) $f(1)<f(2)<f(3)$\n(나) $f(${form === 0 ? 3 : 1})+f(4)=@$`,
);
/** Y 의 원소 수 m, 합 s, 꼴(0 위 끝 f(3) · 1 아래 끝 f(1)) */
type A = [m: number, s: number, form: number];

/** 사슬 끝의 값 t 의 (가)만의 범위와 (나)까지의 범위, t 마다의 수 */
function plan(m: number, s: number, form: number) {
  const [lo0, hi0] = form === 0 ? [3, m] : [1, m - 2];
  const lo = Math.max(lo0, s - m);
  const hi = Math.min(hi0, s - 1);
  const ts: number[] = [];
  for (let t = lo; t <= hi; t++) ts.push(t);
  /** t 의 한쪽에 있는 값의 수 */
  const side = (t: number) => (form === 0 ? t - 1 : m - t);
  const parts = ts.map((t) => C(side(t), 2));
  const ans = parts.reduce((a, b) => a + b, 0);
  return { lo0, hi0, lo, hi, ts, side, parts, ans };
}
/** 오해로 끝까지 센 값 */
function errorsOf(m: number, s: number, form: number) {
  const p = plan(m, s, form);
  // ① f(4)가 Y 안이어야 함을 보지 않음: (가)만의 범위 가운데 f(4)≥1 은 지킨 것(s−t≥1)
  const loose: number[] = [];
  for (let t = p.lo0; t <= Math.min(p.hi0, s - 1); t++) loose.push(t);
  const range = loose.reduce((a, t) => a + C(p.side(t), 2), 0);
  // ② 두 값을 순열로 셈
  const perm = 2 * p.ans;
  // ③ t 까지 넣어 고름
  const include = p.ts.reduce((a, t) => a + C(p.side(t) + 1, 2), 0);
  return { loose, range, perm, include };
}

export const sumChain = spec<A>({
  key: "count-functions-with-chain-and-sum",
  format: "서술형",
  difficulty: "심화중",
  title: "대소 조건과 함숫값의 합 조건을 함께 만족시키는 함수의 개수",
  ability: "reasoning",
  plan: "합의 조건에서 f(4)가 Y 의 원소가 되는 사슬 끝의 값 t 의 범위를 먼저 정하고, t 마다 나머지 두 값을 t 의 한쪽에서 고르는 조합의 수를 더한다.",
  why: "f(4)=s−t 도 Y 의 원소여야 하므로 t 가 좁아지고, 대소가 정해진 세 값은 서로 다른 값을 고르기만 하면 차례가 정해진다.",
  concepts: [1],
  pre: [COMB, SUM],
  bundle: "대소 조합",
  prompt: PROMPT,
  args: [],
  more: {
    domain: "Y 는 5 ~ 8 이하의 자연수, s 는 4 ~ 2m",
    when: "(나)가 t 의 범위를 (가)만의 범위보다 좁힌다(f(4)≤m 이 묶는다). t 의 값이 둘 이상. 세 오해의 답이 정답과 다르다.",
    branch: "꼴 0 위 끝 / 꼴 1 아래 끝",
    load: "답 80 이하",
    each: function* () {
      const list: A[] = [];
      for (let m = 5; m <= 8; m++)
        for (let s = 4; s <= 2 * m; s++)
          for (const form of [0, 1]) list.push([m, s, form]);
      // 고르게 섞되 같은 m 이 몰리지 않게 m 을 바깥에 두고 번갈아 낸다.
      const by = new Map<number, A[]>();
      for (const a of list) by.set(a[0], [...(by.get(a[0]) ?? []), a]);
      const queues = [...by.values()].map((q) =>
        q.sort(
          (x, y) => ((x[1] * 7 + x[2] * 3) % 11) - ((y[1] * 7 + y[2] * 3) % 11),
        ),
      );
      for (let i = 0; queues.some((q) => i < q.length); i++)
        for (const q of queues) if (i < q.length) yield q[i];
    },
    test: (m, s, form) => {
      const p = plan(m, s, form);
      const w = errorsOf(m, s, form);
      const slots = [String(m), String(s)];
      return (
        (p.ts.length < 2 && "t 의 값이 하나 이하") ||
        (s - m <= p.lo0 && "f(4)≤m 이 t 를 묶지 않음") ||
        (p.parts.some((x) => !x) && "0 인 경우가 섞임") ||
        (p.ans > 80 && "답이 큼") ||
        ([w.range, w.perm, w.include].includes(p.ans) && "오해가 정답을 냄") ||
        (echoes(`$${p.ans}$`, slots.join(" ")) && "답이 발문에 보임")
      );
    },
    audit: (m, s, form) => {
      const p = plan(m, s, form);
      const want = countFunctions(
        upTo(4),
        upTo(m),
        (f) => f[0] < f[1] && f[1] < f[2] && f[form === 0 ? 2 : 0] + f[3] === s,
      );
      if (want !== p.ans) return `직접 센 값 ${want} ≠ ${p.ans}`;
      const w = errorsOf(m, s, form);
      if ([w.range, w.perm, w.include].includes(want))
        return "오해가 정답을 냄";
      // 대안: 작은 값(또는 큰 값)마다 다른 값을 세어 더한 수가 같은지
      const alt = p.ts.reduce((a, t) => {
        let k = 0;
        for (let u = 1; u <= p.side(t); u++) k += p.side(t) - u;
        return a + k;
      }, 0);
      if (alt !== want) return "대안의 수가 다름";
      return false;
    },
    twin: (m, s, form) => `${m}|${s}|${form}`,
    same: (m, s, form) => [
      `h2f3:sum-chain:${m}|${form === 0 ? s : 2 * (m + 1) - s}`,
    ],
    count: 8,
    // 묶음 «대소 조합»에 더하는 판단: (나)가 사슬 끝의 범위를 좁힌다. 빼면 (가)만의 범위에서 더한다(오해 ①).
    drop: (m, s, form) => `$${errorsOf(m, s, form).range}$`,
  },
  make(m, s, form) {
    const p = plan(m, s, form);
    const w = errorsOf(m, s, form);
    const end = form === 0 ? 3 : 1;
    const others = form === 0 ? "$f(1)$, $f(2)$" : "$f(2)$, $f(3)$";
    const sideWord = form === 0 ? "작은" : "큰";
    const tList = p.ts.map((t) => `$${t}$`).join(", ");
    const perT = p.ts
      .map((t, i) => `$t=${t}$이면 $${cT(p.side(t), 2)}=${p.parts[i]}$`)
      .join(", ");
    return {
      branch: form === 0 ? "꼴 0 위 끝" : "꼴 1 아래 끝",
      form,
      slots: [String(m), String(s)],
      answer: `$${p.ans}$`,
      steps: [
        `$f(${end})=t$로 놓고, (나)로 $t$의 범위를 정한 뒤 $t$마다 (가)를 만족시키는 ${others}의 값을 센다.`,
        [
          `(나)에서 $f(4)=${s}-t$이고 $f(4)$는 $Y$의 원소이므로 $1\\le ${s}-t\\le ${m}$, 곧 $${s - m}\\le t\\le ${s - 1}$이다. (가)에서 $${p.lo0}\\le t\\le ${p.hi0}$이므로 $t$는 ${tList}이다.`,
          `$f(4)=${s}-t$로 놓았으나 $f(4)$가 $Y$의 원소가 되는 $t$의 범위를 정하지 않았다.`,
          `$t$의 값을 (가)의 범위에서 하나씩 넣어 $f(4)=${s}-t$가 $${m}$ 이하의 자연수인지 확인해 ${tList}를 골라도 된다.`,
          `$f(4)\\le ${m}$을 보지 않고 $t$를 ${w.loose.map((t) => `$${t}$`).join(", ")}로 잡아 끝까지 풀어 $${w.range}$를 얻었다.`,
          undefined,
          {
            points: 2,
            evidence: `$1\\le ${s}-t\\le ${m}$과 (가)의 범위를 함께 써서 얻은 $t$의 값`,
          },
        ],
        [
          `$f(${end})=t$이면 (가)에서 ${others}는 $t$보다 ${sideWord} $Y$의 원소 가운데 서로 다른 두 수를 골라 작은 것부터 차례로 놓는 한 가지로 정해진다. $t$보다 ${sideWord} $Y$의 원소는 $${form === 0 ? "t-1" : `${m}-t`}$개이므로 그 수는 $${cT(form === 0 ? "t-1" : `${m}-t`, 2)}$이다. 따라서 ${perT}이다.`,
          `${others}가 $t$보다 ${sideWord} 수임을 밝혔으나 고르는 방법의 수를 세지 못했다.`,
          `${form === 0 ? "$f(1)$" : "$f(2)$"}의 값을 정할 때마다 ${form === 0 ? "$f(2)$" : "$f(3)$"}의 값의 수를 세어 더해도 같은 수가 나온다.`,
          `고른 두 수를 늘어놓는 순열로 세어 $${w.perm}$을 얻었다. 대소가 정해져 있으므로 놓는 방법은 한 가지뿐이다.`,
          undefined,
          {
            points: 2,
            evidence: `${others}를 $t$의 한쪽에서 고르는 조합의 수`,
          },
        ],
        `$t$의 값마다 나오는 함수는 서로 겹치지 않으므로 합의 법칙에 따라 더하면 $${sumT(p.parts)}$이다.`,
        `따라서 구하는 함수의 개수는 $${p.ans}$이다.`,
      ],
    };
  },
  check(slots, form) {
    // 인쇄된 m, s 로 X 에서 Y 로의 함수를 모두 돌려 (가) · (나)를 만족하는 것을 센다.
    const [m, s] = slots.map(Number);
    need(m >= 3 && m <= 10 && s >= 2, "범위 밖");
    const count = countFunctions(
      upTo(4),
      upTo(m),
      (f) => f[0] < f[1] && f[1] < f[2] && f[form === 0 ? 2 : 0] + f[3] === s,
    );
    need(count > 0, "함수가 없다");
    // t 의 범위: (나)에서 f(4)=s−t 가 1 ~ m
    const lo = Math.max(form === 0 ? 3 : 1, s - m);
    const hi = Math.min(form === 0 ? m : m - 2, s - 1);
    const ts: number[] = [];
    for (let t = lo; t <= hi; t++) ts.push(t);
    // 둘째 줄의 중간값: t 마다 한쪽에 있는 Y 의 원소에서 둘을 고르는 조합의 수
    const side = (t: number) => (form === 0 ? t - 1 : m - t);
    return res(
      num(count),
      ts.map((t) => num(t)),
      ts.map((t) => eq(cT(side(t), 2), num(C(side(t), 2)))),
    );
  },
});
