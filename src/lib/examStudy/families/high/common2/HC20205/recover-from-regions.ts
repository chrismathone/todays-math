/**
 * HC20205 H2 — U={1, …, n} 에서 여집합 · 차집합 몇 개가 원소나열로 주어질 때 다른 집합을 되찾아 그 원소의 합(심화하 단답형).
 *
 * 갈래 셋(주는 집합의 조합):
 * 0 Aᶜ · A−B · B−A → B 의 원소의 합: A=U−Aᶜ, A∩B=A−(A−B), B=(A∩B)∪(B−A).
 * 1 (A∪B)ᶜ · A−B · B−A → A∩B 의 원소의 합: A∩B 는 U 에서 세 집합의 원소를 뺀 것.
 *   (재검토 HC20205b 5: A 를 물으면 A−B 없이 U−(A∪B)ᶜ−(B−A) 로 끝나고, B 를 물으면 B−A 가 쓸모없다 — A∩B 는 셋이 다 필요하다.)
 * 2 Aᶜ · Bᶜ → A−B 의 원소의 합: A=U−Aᶜ, A−B 는 A 의 원소 가운데 Bᶜ 에 속하는 것.
 * 판단 둘 이상(심화하): 주어진 여집합에서 집합을 되찾는 것과, 차집합에서 빠진 칸(A∩B)을 되찾는 것을 잇는다.
 *
 * 같은 문항: 갈래 · 네 칸(A 에만 · A∩B · B 에만 · 밖)의 원소 수가 같은 것 — 원소의 이름만 바꾼 것.
 * 흔한 잘못: A∩B 칸을 빠뜨림(B−A 만 더함) · 갈래 2 에서 B−A 를 구함 — 모두 정답과 다르다.
 */
import { E, int, need, res } from "../../check";
import { spec } from "../../spec";
import { cap, minus, norm, rosterTex, span, sum, sumTex } from "./sets";

/** [갈래, n, A 에만, A∩B, B 에만] — 칸은 «1,4» 꼴, 밖은 나머지 */
type A = [number, number, string, string, string];
const nums = (s: string) =>
  s ? s.split(",").map((x) => Number(x.trim())) : [];
const plain = (xs: readonly number[]) => norm(xs).join(", ");

function cells(n: number, oa: string, ab: string, ob: string) {
  const U = span(1, n);
  const [a, c, b] = [nums(oa), nums(ab), nums(ob)];
  const out = minus(minus(minus(U, a), c), b);
  return { U, a, c, b, out };
}
/** 발문에 적는 집합들(갈래마다) */
function given(form: number, n: number, oa: string, ab: string, ob: string) {
  const t = cells(n, oa, ab, ob);
  if (form === 0) return [n, plain([...t.b, ...t.out]), plain(t.a), plain(t.b)];
  if (form === 1) return [n, plain(t.out), plain(t.a), plain(t.b)];
  return [n, plain([...t.b, ...t.out]), plain([...t.a, ...t.out])];
}
/** 발문의 수들에서 정의대로 되찾은 답 */
export function solveH2(form: number, slots: readonly string[]) {
  const n = int(slots[0]);
  need(n >= 1 && n <= 30);
  const U = span(1, n);
  const sets = slots.slice(1).map((s) => nums(s));
  need(
    sets.every(
      (s) => s.every((x) => U.includes(x)) && new Set(s).size === s.length,
    ),
  );
  if (form === 2) {
    const [Ac, Bc] = sets;
    const A = minus(U, Ac);
    return { value: sum(cap(A, Bc)), mid: cap(A, Bc) };
  }
  const [first, AmB, BmA] = sets;
  need(!cap(AmB, BmA).length);
  let AB: number[];
  if (form === 0) {
    const A = minus(U, first);
    need(
      AmB.every((x) => A.includes(x)) && BmA.every((x) => first.includes(x)),
    );
    AB = minus(A, AmB);
  } else {
    need(!cap(first, [...AmB, ...BmA]).length);
    AB = minus(minus(minus(U, first), AmB), BmA);
  }
  // 재검토(HC20205b) 5: 갈래 1 은 A∩B 를 묻는다
  const X = form === 0 ? norm([...AB, ...BmA]) : norm(AB);
  return { value: sum(X), mid: X };
}

export const recoverFromRegions = spec<A>({
  key: "recover-from-regions",
  format: "단답형",
  difficulty: "심화하",
  title: "여집합과 차집합에서 집합을 되찾기",
  ability: "reasoning",
  plan: "주어진 여집합에서 집합을 되찾고, 차집합에 빠진 A∩B 의 원소를 찾아 묻는 집합을 원소나열로 나타낸다.",
  why: "차집합은 A∩B 의 원소를 빼고 보여 준다 — 여집합에서 되찾은 집합과 견주어 빠진 원소를 다시 채워야 한다.",
  concepts: [1, 2, 3, 4],
  pre: [],
  prompt: [
    "전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 두 부분집합 $A$, $B$에 대하여 $A^{C}=\\{@\\}$, $A-B=\\{@\\}$, $B-A=\\{@\\}$일 때, 집합 $B$의 모든 원소의 합을 구하시오.",
    "전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 두 부분집합 $A$, $B$에 대하여 $(A\\cup B)^{C}=\\{@\\}$, $A-B=\\{@\\}$, $B-A=\\{@\\}$일 때, 집합 $A\\cap B$의 모든 원소의 합을 구하시오.",
    "전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 두 부분집합 $A$, $B$에 대하여 $A^{C}=\\{@\\}$, $B^{C}=\\{@\\}$일 때, 집합 $A-B$의 모든 원소의 합을 구하시오.",
  ],
  args: [],
  more: {
    domain: "n 8 ~ 11, 네 칸의 원소 둘 ~ 넷",
    when: "흔한 잘못이 정답과 다르다 · 원소 하나를 1 키우면 답이 달라지거나 조건이 깨진다.",
    branch: "Aᶜ · A−B · B−A / (A∪B)ᶜ · A−B · B−A / Aᶜ · Bᶜ",
    load: "원소 열하나 이하",
    each: () => {
      // 재검토(HC20205b) 5 는 갈래 1 만 고친다 — 검토를 지난 갈래 0 의 다섯(158 · 160 · 162 · 164 · 166)을 앞에 둔다
      const out: A[] = [
        [0, 8, "5,8", "3,6", "1,4"],
        [0, 9, "4,9", "1,5", "2,6,7"],
        [0, 9, "4,5,9", "1,6", "2,7"],
        [0, 9, "4,9", "1,5,6", "2,7"],
        [0, 9, "4,9", "1,5", "2,6"],
      ];
      for (let n = 8; n <= 11; n += 1)
        for (let s = 1; s <= 12; s += 1) {
          // 1 ~ n 을 씨앗으로 섞고 네 칸으로 나눈다(결정적)
          const order = span(1, n).sort(
            (x, y) =>
              ((x * (2 * s + 1) + s) % 13) - ((y * (2 * s + 1) + s) % 13) ||
              x - y,
          );
          for (const [p, q, r] of [
            [2, 2, 3],
            [3, 2, 2],
            [2, 3, 2],
            [3, 3, 2],
            [2, 2, 2],
          ]) {
            if (p + q + r > n - 2) continue;
            const cut = (i: number, j: number) =>
              norm(order.slice(i, j)).join(",");
            for (const f of [0, 1, 2])
              out.push([f, n, cut(0, p), cut(p, p + q), cut(p + q, p + q + r)]);
          }
        }
      // 남긴 다섯과 네 칸이 같은 다른 꼴(같은 U · A · B)은 «같은 수» 열쇠로 남긴 것을 밀어내므로 미리 뺀다
      const cellKey = (x: A) => `${x[1]}:${x[2]}|${x[3]}|${x[4]}`;
      const kept = new Set(out.slice(0, 5).map(cellKey));
      return [
        ...out.slice(0, 5),
        ...out.slice(5).filter((x) => !kept.has(cellKey(x))),
      ];
    },
    test: (form, n, oa, ab, ob) => {
      const t = cells(n, oa, ab, ob);
      if (t.out.length < 2 || t.out.length > 4) return "칸의 원소 수";
      const g = given(form, n, oa, ab, ob).map(String);
      const v = solveH2(form, g).value;
      // 갈래 0 · 1: A∩B 를 빠뜨리고 B−A 만 · 갈래 2: Aᶜ 의 원소 가운데 Bᶜ 에 없는 것(B−A)을 구함 — 둘 다 B−A 의 합
      if (sum(t.b) === v) return "A∩B 를 빠뜨려도 같음";
      // fix205a 7: A−B 와 B−A 를 바꾸어 읽거나 묻는 집합 대신 다른 집합(A 와 B)을 더해도 같으면 거른다
      if (form === 0 && sum([...t.a, ...t.c]) === v)
        return "A 와 B 를 바꾸어도 같음";
      // 갈래 1(A∩B): 세 집합 가운데 하나를 빼지 않거나 A−B · B−A 의 합을 답해도 같으면 거른다
      if (
        form === 1 &&
        [
          sum(t.a),
          sum(t.b),
          sum([...t.c, ...t.a]),
          sum([...t.c, ...t.b]),
          sum([...t.c, ...t.out]),
        ].includes(v)
      )
        return "빼는 집합 하나를 빠뜨려도 같음";
      // 변조 시험과 같은 바꿈: 칸 하나의 수 하나를 1 키움 — 답이 같고 조건도 성립하면 그 수가 답을 가르지 않는다
      for (let i = 0; i < g.length; i += 1) {
        const parts = g[i].split(", ");
        for (let j = 0; j < parts.length; j += 1) {
          const bumped = parts
            .map((x, k) => (k === j ? String(Number(x) + 1) : x))
            .join(", ");
          const next = g.map((x, k) => (k === i ? bumped : x));
          try {
            if (solveH2(form, next).value === v)
              return "수 하나를 바꾸어도 같음";
          } catch {
            /* 조건이 깨지면 다른 답 */
          }
        }
      }
      return false;
    },
    count: 10,
    twin: (form, n, oa, ab, ob) => {
      const t = cells(n, oa, ab, ob);
      return `${form}:${t.a.length}:${t.c.length}:${t.b.length}:${t.out.length}`;
    },
    same: (form, n, oa, ab, ob) => {
      const t = cells(n, oa, ab, ob);
      // fix205a 8: 같은 U · A · B 를 주는 꼴만 바꾼 짝(157·158 …)은 하나만 — 둘째 열쇠는 네 칸의 원소 그대로
      return [
        `H2:${form}:${t.a.length}:${t.c.length}:${t.b.length}:${t.out.length}`,
        `H2d:${n}:${oa}|${ab}|${ob}`,
        // 재검토(HC20205b) 5: 갈래 1 은 A∩B 가 같은 것(157 · 161), (A∪B)ᶜ 과 B−A 가 같은 것(163 · 165)을 하나만
        ...(form === 1 ? [`H2i:${ab}`, `H2o:${n}:${plain(t.out)}|${ob}`] : []),
      ];
    },
  },
  make(form, n, oa, ab, ob) {
    const t = cells(n, oa, ab, ob);
    const g = given(form, n, oa, ab, ob);
    const A = norm([...t.a, ...t.c]);
    const B = norm([...t.c, ...t.b]);
    const Ac = norm([...t.b, ...t.out]);
    const Bc = norm([...t.a, ...t.out]);
    const head = `$U=${rosterTex(t.U)}$이다.`;
    const steps =
      form === 2
        ? [
            `${head} $A^{C}=${rosterTex(Ac)}$이므로 $A$는 $U$의 원소 가운데 $A^{C}$에 속하지 않는 것, 곧 $A=${rosterTex(A)}$이다.`,
            `$A-B$는 $A$의 원소 가운데 $B$에 속하지 않는 것, 곧 $B^{C}$에 속하는 것이다.`,
            `$A$의 원소 가운데 $B^{C}=${rosterTex(Bc)}$에 속하는 것은 $A-B=${rosterTex(t.a)}$이다.`,
            `따라서 $A-B$의 모든 원소의 합은 $${sumTex(t.a)}=${sum(t.a)}$이다.`,
          ]
        : [
            form === 0
              ? `${head} $A^{C}=${rosterTex(Ac)}$이므로 $A$는 $U$의 원소 가운데 $A^{C}$에 속하지 않는 것, 곧 $A=${rosterTex(A)}$이다.`
              : `${head} $(A\\cup B)^{C}=${rosterTex(t.out)}$의 원소는 $A$에도 $B$에도 속하지 않는다.`,
            form === 0
              ? `$A$의 원소 가운데 $B$에 속하지 않는 것이 $A-B=${rosterTex(t.a)}$의 원소이므로, $A$의 나머지 원소는 $B$에도 속한다. 곧 $A\\cap B=${rosterTex(t.c)}$이다.`
              : `$U$의 원소 가운데 $(A\\cup B)^{C}$, $A-B$, $B-A$의 어디에도 들지 않는 것은 $A$와 $B$에 모두 속한다. 곧 $A\\cap B=${rosterTex(t.c)}$이다.`,
            ...(form === 0
              ? [
                  `$B$의 원소는 $A\\cap B$의 원소와 $B-A=${rosterTex(t.b)}$의 원소이므로 $B=${rosterTex(B)}$이다.`,
                  `따라서 $B$의 모든 원소의 합은 $${sumTex(B)}=${sum(B)}$이다.`,
                ]
              : [
                  `따라서 $A\\cap B$의 모든 원소의 합은 $${sumTex(t.c)}=${sum(t.c)}$이다.`,
                ]),
          ];
    return {
      branch: ["Aᶜ · A−B · B−A", "(A∪B)ᶜ · A−B · B−A", "Aᶜ · Bᶜ"][form],
      form,
      slots: g,
      answer: `$${solveH2(form, g.map(String)).value}$`,
      steps,
    };
  },
  check(slots, form) {
    const { value, mid } = solveH2(form, slots);
    // 합의 식은 해설의 마지막 줄 «…+…» 에서 찾는다
    return res(value, [E(mid.join("+"))]);
  },
});
