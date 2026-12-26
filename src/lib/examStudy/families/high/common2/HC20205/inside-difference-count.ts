/**
 * HC20205 H1 — A={x | x 는 m 의 약수}, B={x | x 는 k 의 배수} 에서 X−A=∅, B−X=B 인 집합 X(또는 공집합이 아닌 X)의
 * 개수(응용 객관식 · 묶음 X1 — fix205a 12 로 심화하에서 내림).
 *
 * 판단 둘 이상(심화하): ① X−A=∅ 를 X⊂A 로, ② B−X=B 를 X∩B=∅ 로 따로 바꾸고, 둘을 합쳐 X⊂A−B 로 모은 뒤 A−B 를
 * 약수 가운데 k 의 배수가 아닌 것으로 구한다 — A 와 B 가 겹치므로 A−B 를 따로 구해야 한다. ③ 공집합을 넣는지의 갈래.
 * 같은 문항: n(A) · n(A∩B) · 갈래가 같은 것. 오답은 모두 그 설명대로 계산한 값이다.
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { DIVISORS, SUBSET_COUNT } from "./pre";
import { divisors, listMath, pickAt, rosterTex } from "./sets";

/** [m, k, 갈래(0 모든 X · 1 공집합이 아닌 X)] */
type A = [number, number, number];
export function partsH1(m: number, k: number, form: number) {
  const a = divisors(m);
  const ab = a.filter((x) => x % k === 0);
  const d = a.filter((x) => x % k !== 0);
  const value = 2 ** d.length - form;
  return { a, ab, d, value };
}
export function wrongsH1(
  m: number,
  k: number,
  form: number,
): [number, string][] {
  const t = partsH1(m, k, form);
  const [na, nab, nd] = [t.a.length, t.ab.length, t.d.length];
  return [
    [2 ** na - form, "$B-X=B$인 조건을 보지 않고 $A$의 부분집합을 모두 셌다."],
    [
      2 ** nd - (1 - form),
      form ? "공집합도 넣어 셌다." : "공집합을 빼고 셌다.",
    ],
    [
      2 ** nab - form,
      "$B-X=B$를 $X\\subset B$로 보아 $A\\cap B$의 부분집합을 셌다.",
    ],
    [2 ** na - 2 ** nd, "$B$의 원소를 적어도 하나 갖는 $A$의 부분집합을 셌다."],
    [
      2 ** (nd + 1) - form,
      `$A-B$의 원소의 개수를 하나 많게 $${nd + 1}$로 셌다.`,
    ],
    // fix205a 21: 까닭이 있는 실수 — 부분집합의 개수를 2ⁿ 대신 n² 으로 셈
    [
      nd * nd - form,
      `$A-B$의 부분집합의 개수를 $2^{${nd}}$ 대신 $${nd}^2$으로 셌다.`,
    ],
    [
      2 ** (nd - 1) - form,
      `$A-B$의 원소의 개수를 하나 적게 $${nd - 1}$로 셌다.`,
    ],
    [nd, "부분집합의 개수 대신 $A-B$의 원소의 개수를 구했다."],
    [
      2 ** nd - 2,
      form
        ? "공집합과 함께 $A-B$ 자신도 뺐다."
        : "공집합과 $A-B$ 자신을 빼고 셌다.",
    ],
  ];
}

export const insideDifferenceCount = spec<A>({
  key: "inside-difference-count",
  format: "객관식",
  difficulty: "응용",
  title: "두 차집합의 조건을 만족시키는 집합의 개수",
  ability: "reasoning",
  plan: "X−A=∅ 를 X⊂A 로, B−X=B 를 X∩B=∅ 로 바꾸어 X⊂A−B 로 모으고, A−B 의 부분집합의 개수를 센다.",
  why: "두 차집합의 조건은 하나는 포함, 하나는 서로소를 뜻한다 — 합치면 X 는 A−B 의 부분집합이 된다.",
  concepts: [3, 6, 7, 8],
  pre: [DIVISORS, SUBSET_COUNT],
  bundle: "X1",
  prompt: [
    "두 집합 $A=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$, $B=\\{x\\mid x\\text{는 }@\\text{의 양의 배수}\\}$에 대하여 $X-A=\\varnothing$, $B-X=B$를 만족시키는 집합 $X$의 개수는?",
    "두 집합 $A=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$, $B=\\{x\\mid x\\text{는 }@\\text{의 양의 배수}\\}$에 대하여 $X-A=\\varnothing$, $B-X=B$를 만족시키는 공집합이 아닌 집합 $X$의 개수는?",
  ],
  args: [],
  more: {
    domain:
      "검토를 지난 여섯(m 은 약수가 여섯 ~ 열인 12 ~ 90, k 는 2 ~ 7) · 새 넷(m 16 · 36 · 48 · 64, k 8 · 12)",
    when: "A∩B 의 원소 둘 이상 · A−B 의 원소 둘 이상 · 오답 넷 이상이 모두 정답과 다르다 · 수 하나를 1 키우면 개수가 달라진다.",
    branch: "모든 X / 공집합이 아닌 X",
    load: "약수 열둘 이하",
    // 재검토(HC20205b) 6: 짝마다 하나(69·76, 70·71, 75·78, 72·77)만 바꾼다.
    // 남는 여섯(69, 70, 72, 73, 74, 75)은 m 12 ~ 90 · k 2 ~ 7 에서 test 를 지나는 n(A) · n(A∩B) 여섯 가지를 다 쓴다.
    // 그래서 바꾼 넷(71 · 76 · 77 · 78 자리)은 k 를 8 · 12 로 넓혀 다른 n(A) · n(A∩B) 에서 골랐다 — 답이 남긴 여섯 · 서로와 다르고(n(A−B) 가 같은 것끼리는 겹친다) 발문의 수가 아닌 것. 60 만 약수가 열둘이다.
    // 정답 번호 한 가지는 셋까지라(공용 고르기) 같은 답 7 가운데 번호가 ① 인 [64, 8, 1] 을 쓴다.
    // [48, 12, 1] 은 남긴 [24, 6, 1] 을 두 배 한 발문이라 공용 거름(scaledKey)이 뺀다 — 갈래를 바꾸어 [48, 12, 0] · [36, 12, 1].
    // [16, 8, 0] 은 답 8 이 발문의 8 과 같아 공용 거름(echoes)이 뺀다.
    each: (): A[] => [
      [24, 6, 1],
      [36, 3, 0],
      [78, 6, 0],
      [48, 6, 1],
      [36, 6, 0],
      [36, 4, 1],
      [48, 12, 0],
      [60, 4, 0],
      [36, 12, 1],
      [64, 8, 1],
    ],
    test: (m, k, form) => {
      const t = partsH1(m, k, form);
      if (t.ab.length < 2 || t.d.length < 2) return "겹침";
      // fix205a 7: 틀려도 정답이 되는 조건을 거른다 — 부분집합의 개수를 n² · 2n 으로 셈(n(A−B)=2, 4 이면 같다),
      // B−X=B 를 X⊂B 로 거꾸로 읽음(n(A∩B)=n(A−B) 이면 같다).
      const nd = t.d.length;
      if (
        [nd * nd - form, 2 * nd - form, 2 ** t.ab.length - form].includes(
          t.value,
        )
      )
        return "틀려도 정답";
      const w = new Set(
        wrongsH1(m, k, form)
          .map(([v]) => v)
          .filter((v) => v !== t.value && v > 0),
      );
      if (w.size < 4) return "오답이 모자람";
      if (
        partsH1(m + 1, k, form).value === t.value ||
        partsH1(m, k + 1, form).value === t.value
      )
        return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (m, k, form) => {
      const t = partsH1(m, k, form);
      return `${form}:${t.a.length}:${t.ab.length}`;
    },
    same: (m, k, form) => {
      const t = partsH1(m, k, form);
      // 재검토(HC20205b) 6: «공집합이 아닌»만 다른 짝(같은 두 집합) · 약수 하나만 바꾼 짝(n(A) · n(A∩B) 가 같음)은 갈래가 달라도 하나만
      return [
        `H1:${form}:${t.a.length}:${t.ab.length}`,
        `H1c:${t.a.length}:${t.ab.length}`,
      ];
    },
    // 묶음 X1 의 바탕(포함관계로 바꾸어 세기)만 하고 B−X=B 를 안 본 답
    drop: (m, k, form) => 2 ** partsH1(m, k, form).a.length - form,
    audit: (m, k, form) => {
      const t = partsH1(m, k, form);
      return (
        wrongsH1(m, k, form)[0][0] === t.value &&
        "B−X=B 를 안 본 오답이 정답과 같다"
      );
    },
  },
  make(m, k, form) {
    const t = partsH1(m, k, form);
    const wrong = pickAt(
      wrongsH1(m, k, form).filter(([v]) => v > 0),
      t.value,
      m + k * 3 + form * 2,
    );
    return {
      branch: form ? "공집합이 아닌 X" : "모든 X",
      form,
      slots: [m, k],
      answer: `$${t.value}$`,
      wrong,
      steps: [
        `$A=${rosterTex(t.a)}$이고, $B$는 $${k}$의 배수의 집합이다.`,
        `$X-A=\\varnothing$이면 $X$의 원소가 모두 $A$에 속하므로 $X\\subset A$이다. $B-X=B$이면 $B$의 원소가 하나도 $X$에 속하지 않으므로 $X\\cap B=\\varnothing$이다.`,
        `따라서 $X$는 $A$의 원소 가운데 $${k}$의 배수가 아닌 것만 가진다. $A$의 원소 가운데 $${k}$의 배수는 ${listMath(t.ab)}이므로 $X\\subset A-B=${rosterTex(t.d)}$이다.`,
        form
          ? `$A-B$의 부분집합은 $2^{${t.d.length}}$개이고, 공집합을 빼면 $2^{${t.d.length}}-1=${t.value}$개이다.`
          : `$A-B$의 부분집합은 $2^{${t.d.length}}=${t.value}$개이다.`,
        `따라서 구하는 집합 $X$의 개수는 $${t.value}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [m, k] = slots.map(int);
    need(m >= 1 && m <= 500 && k >= 1);
    // A 의 부분집합을 모두 보아 정의대로 센다(X−A=∅ 이면 X⊂A 이므로 A 의 부분집합만 보면 된다)
    const a = divisors(m);
    need(a.length <= 16);
    let n = 0;
    for (let mask = 0; mask < 1 << a.length; mask += 1) {
      const X = a.filter((_, i) => mask & (1 << i));
      if (form && !X.length) continue;
      if (X.some((x) => x % k === 0)) continue;
      n += 1;
    }
    return res(n);
  },
});
