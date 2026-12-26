/**
 * HC20203 B5 — 양의 약수의 집합의 부분집합 가운데 몇 원소는 반드시 넣고 몇 원소는 넣지 않는 것의 개수를 서술한다
 * (기본 서술형 · 묶음 S1). 고정한 원소를 모두 덜고 남은 원소로만 고른다 — 2^(n−k).
 *
 * 같은 문항: 넣는 원소와 넣지 않는 원소를 맞바꾼 것(넣고 빼기를 뒤집으면 하나씩 대응한다), N 만 바꾼 것은 한 문항이다
 * — 열쇠는 «원소의 개수 n · 고정 원소 수의 짝(정렬)». 흔한 오류는 기준마다 끝까지 이어 정답과 다른 수가 된다(`audit`).
 */
import { int, need, range, res } from "../../check";
import { spec } from "../../spec";
import { DIVISORS } from "./pre";
import { divisors, listMath, rosterTex } from "./sets";

/** [N, 넣는 원소의 차례(약수 목록에서), 넣지 않는 원소의 차례] — 차례는 «12» 꼴의 자리 글 */
type A = [number, string, string];
const pick = (n: number, at: string) =>
  [...at].map((c) => divisors(n)[Number(c)]);
/** 기준마다의 흔한 오류를 끝까지 이어 간 수 */
export function errorsB5(n: number, inc: string, exc: string) {
  const m = divisors(n).length;
  const [k1, k2] = [inc.length, exc.length];
  return {
    // 기준 1: 1 또는 N 자신을 약수에서 빠뜨렸다
    roster: 2 ** (m - 1 - k1 - k2),
    // 기준 2: 반드시 넣는 원소의 수를 부분집합의 개수에서 뺐다
    include: 2 ** (m - k2) - k1,
    // 기준 3: 넣지 않는 원소를 덜지 않았다
    exclude: 2 ** (m - k1),
    // 기준 4: 남은 원소의 수에 2 를 곱했다
    power: 2 * (m - k1 - k2),
  };
}
const FORMS = ["1:1", "2:1", "2:2"];

export const includeExcludeExplain = spec<A>({
  key: "include-exclude-explain",
  format: "서술형",
  difficulty: "기본",
  title: "특정한 원소를 넣고 빼는 부분집합의 개수",
  ability: "reasoning",
  plan: "반드시 넣는 원소와 넣지 않는 원소는 정해져 있으므로 나머지 원소만 넣거나 뺀다.",
  why: "원소를 나열하고, 고정된 원소를 덜어 남은 원소로만 부분집합을 센다.",
  concepts: [1, 6, 7],
  pre: [DIVISORS],
  bundle: "S1",
  idle: { slots: [1, 2, 3, 4], why: "넣거나 빼는 원소를 A 의 다른 원소로 바꾸어도 자유로운 원소의 수는 같다." },
  prompt: [
    "집합 $A=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$의 부분집합 가운데 $@$를 반드시 원소로 갖고 $@$를 원소로 갖지 않는 집합의 개수를 구하는 과정을 서술하시오.",
    "집합 $A=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$의 부분집합 가운데 $@$, $@$를 반드시 원소로 갖고 $@$를 원소로 갖지 않는 집합의 개수를 구하는 과정을 서술하시오.",
    "집합 $A=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$의 부분집합 가운데 $@$, $@$를 반드시 원소로 갖고 $@$, $@$를 원소로 갖지 않는 집합의 개수를 구하는 과정을 서술하시오.",
  ],
  args: [],
  more: {
    domain: "N 은 약수가 다섯 ~ 아홉인 수(16 · 12 · 18 · 64 · 24 · 30 · 36), 고정 원소는 넣는 것 하나 · 둘, 넣지 않는 것 하나 · 둘",
    when: "남은 원소가 셋 이상(2×3 ≠ 2³ — 기준 4 의 오류가 다른 수가 되게). 고정 원소는 서로 다르다.",
    branch: "고정 원소 둘 / 셋 / 넷",
    load: "2⁶ = 64 이하",
    each: () => {
      const out: A[] = [];
      for (const [n, ats] of [
        [16, [["2", "3"], ["13", "2"], ["13", "24"]]],
        [12, [["2", "4"], ["23", "1"], ["14", "25"]]],
        [64, [["3", "1"], ["24", "3"], ["15", "36"]]],
        [24, [["3", "5"], ["25", "4"], ["36", "14"]]],
        [36, [["4", "2"], ["35", "6"], ["26", "37"]]],
        [18, [["1", "3"], ["24", "5"], ["13", "24"]]],
        [30, [["5", "2"], ["14", "6"], ["25", "36"]]],
      ] as [number, [string, string][]][])
        for (const [inc, exc] of ats) out.push([n, inc, exc]);
      return out;
    },
    test: (n, inc, exc) => {
      const m = divisors(n).length;
      const all = [...inc, ...exc];
      if (new Set(all).size !== all.length) return "고정 원소가 겹침";
      if (all.some((c) => Number(c) >= m)) return "차례가 범위 밖";
      return m - all.length < 3 && "남은 원소가 셋보다 적음";
    },
    count: 10,
    twin: (n, inc, exc) =>
      `${divisors(n).length}:${[inc.length, exc.length].sort().join(",")}`,
    same: (n, inc, exc) => [
      `fixed:${divisors(n).length}:${[inc.length, exc.length].sort().join(",")}`,
    ],
    // 고정 원소를 덜지 않은 풀이(바탕 판단만)
    drop: (n) => 2 ** divisors(n).length,
    audit: (n, inc, exc) => {
      const right = 2 ** (divisors(n).length - inc.length - exc.length);
      for (const [name, v] of Object.entries(errorsB5(n, inc, exc)))
        if (v === right) return `오류 «${name}»의 수가 정답과 같다`;
      return false;
    },
  },
  make(n, inc, exc) {
    const ds = divisors(n);
    const m = ds.length;
    const [p, q] = [pick(n, inc), pick(n, exc)];
    const k = p.length + q.length;
    const rest = ds.filter((d) => !p.includes(d) && !q.includes(d));
    const value = 2 ** (m - k);
    const e = errorsB5(n, inc, exc);
    // 빼는 풀이: 넣을 원소를 갖는 부분집합에서 넣지 않을 원소(하나)도 갖는 것을 뺀다
    const sub =
      q.length === 1
        ? ` ${listMath(p)}를 원소로 갖는 부분집합 $2^{${m - p.length}}$개에서 ${listMath(q)}도 원소로 갖는 것 $2^{${m - k}}$개를 빼는 풀이도 이 기준을 만족한다.`
        : "";
    return {
      branch: `고정 원소 ${["", "", "둘", "셋", "넷"][k]}`,
      form: FORMS.indexOf(`${p.length}:${q.length}`),
      slots: [n, ...p, ...q],
      answer: `$${value}$`,
      steps: [
        [
          `$${n}$의 양의 약수는 $${ds.join(", ")}$이므로 $A=${rosterTex(ds)}$이고, 원소는 $${m}$개이다.`,
          "약수를 나열했으나 하나를 빠뜨리거나 더 넣었다.",
          `$${n}$을 소인수분해하여 약수의 개수 $${m}$을 구해도 된다.`,
          `$1$ 또는 $${n}$ 자신을 약수에서 빠뜨려 원소를 $${m - 1}$개로 보았다(답 $${e.roster}$).`,
          undefined,
          { points: 2, evidence: `$A=${rosterTex(ds)}$, 원소 $${m}$개` },
        ],
        [
          `구하는 집합은 ${listMath(p)}를 반드시 원소로 가지므로 이 ${p.length === 1 ? "원소는" : "원소들은"} 넣는 것으로 정해져 있다.`,
          p.length > 1
            ? "반드시 넣는 원소 가운데 일부만 넣는 것으로 정했다. 남은 원소에서 덜었는지는 다음 기준에서만 본다."
            : "넣는 것으로 정해진다고 썼으나 어느 원소인지 적지 않았다. 남은 원소에서 덜었는지는 다음 기준에서만 본다.",
          `${listMath(p)}를 뺀 집합의 부분집합마다 ${listMath(p)}를 더하면 구하는 집합과 하나씩 대응한다고 보여도 된다.`,
          `${listMath(q)}를 원소로 갖지 않는 부분집합의 개수 $2^{${m - q.length}}$에서 반드시 넣는 원소의 수 $${p.length}$을 뺐다(답 $${e.include}$).`,
          undefined,
          { points: 2, evidence: `${listMath(p)}는 넣는 것으로 정해짐` },
        ],
        [
          `또 ${listMath(q)}는 원소로 갖지 않으므로 넣지 않는 것으로 정해져 있고, 넣거나 뺄 수 있는 원소는 ${listMath(rest)}의 $${m - k}$개이다.`,
          "넣지 않는 원소를 덜었으나 남은 원소의 개수를 잘못 셌다.",
          `넣지 않는 원소를 먼저 $A$에서 지운 집합 $${rosterTex(ds.filter((d) => !q.includes(d)))}$에서 생각해도 된다. 나열하지 않고 $${m}-${p.length}-${q.length}=${m - k}$처럼 개수만 구한 것도 이 기준을 만족한다.${sub}`,
          `넣지 않는 원소를 덜지 않아 남은 원소를 $${m - p.length}$개로 보았다(답 $${e.exclude}$).`,
          undefined,
          { points: 2, evidence: `남은 원소 ${listMath(rest)}, $${m - k}$개` },
        ],
        [
          `남은 $${m - k}$개의 원소는 각각 넣거나 넣지 않는 두 가지가 있으므로 구하는 개수는 $2^{${m - k}}=${value}$이다.`,
          "",
          `남은 원소로 만든 부분집합을 빠짐없이 나열해 세어도 된다.${sub}`,
          `남은 원소의 개수 $${m - k}$에 $2$를 곱했다(답 $${e.power}$).`,
          undefined,
          { points: 1, evidence: `$2^{${m - k}}=${value}$` },
        ],
        `따라서 구하는 집합의 개수는 $${value}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const v = slots.map(int);
    const [k1, k2] = [
      [1, 2, 2][form],
      [1, 1, 2][form],
    ];
    need(v.length === 1 + k1 + k2);
    const n = v[0];
    const ds = range(1, n).filter((d) => n % d === 0);
    const fixed = v.slice(1);
    need(
      fixed.every((d) => ds.includes(d)) &&
        new Set(fixed).size === fixed.length,
    );
    const rest = ds.length - fixed.length;
    const value = 2 ** rest;
    return res(value, [ds.length], fixed.slice(0, k1), [rest], [value]);
  },
});
