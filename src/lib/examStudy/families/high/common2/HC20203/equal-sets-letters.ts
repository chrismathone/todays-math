/**
 * HC20203 B4 — 원소가 셋인 두 집합이 서로 같을 때 문자의 값(기본 단답형 · 묶음 없음). 한쪽에만 있는 수가 다른 쪽의
 * 문자 원소와 같아야 하므로 짝이 하나로 정해진다(경우 나누기 · 되넣기가 드는 심화하 H4 와 가른다).
 *
 * 갈래: 문자가 원소마다 하나씩(일차식 둘을 따로 푼다) / 한 원소에 두 문자(연립일차방정식). 같은 문항: 수만 바꾼 것 —
 * 열쇠는 «식의 꼴 · 묻는 식».
 */
import { E, int, need, put, range, res } from "../../check";
import { spec } from "../../spec";
import { sumTex } from "./sets";

/** [A 의 원소(글), B 의 원소(글), 묻는 식] — 원소는 정수 또는 a · b 의 일차식 */
type A = [string, string, string];
const PLAN: readonly (readonly [string, string, string, number])[] = [
  ["1, 4, a+3", "b-2, 7, 1", "a+b", 0],
  ["2, 9, 2a+1", "b+4, 5, 2", "ab", 0],
  ["0, 7, a-2", "2b+3, 6, 0", "a+b", 0],
  ["4, -2, 3a+1", "b+2, 7, 4", "a-b", 0],
  ["1, 3, 2a+5", "2b-1, -1, 1", "ab", 0],
  ["1, a+b, 2", "a-b, 1, 8", "ab", 1],
  ["0, a+2b, -2", "a-b, 0, 7", "a+b", 1],
  ["3, 2a+b, 1", "a+b, 3, 5", "ab", 1],
  ["-1, a+b, -3", "a-2b, -1, 6", "ab", 1],
  ["4, 2a-b, 5", "a+b, 4, -2", "a+b", 1],
];
const parts = (s: string) => s.split(",").map((t) => t.trim());
const value = (t: string, a: number, b: number) => int(put(put(E(t), "a", a), "b", b));
/** 두 집합이 같아지는 정수 (a, b) 전부 */
function solutions(sa: string, sb: string): [number, number][] {
  // 원소는 일차식이라 세 점의 값으로 계수를 얻어 둔다(식을 a, b 마다 다시 읽지 않는다)
  const lin = (t: string) => {
    const c0 = value(t, 0, 0);
    return [c0, value(t, 1, 0) - c0, value(t, 0, 1) - c0] as const;
  };
  const [la, lb] = [parts(sa).map(lin), parts(sb).map(lin)];
  const at = ([c, p, q]: readonly [number, number, number], a: number, b: number) => c + p * a + q * b;
  const out: [number, number][] = [];
  for (const a of range(-30, 30))
    for (const b of range(-30, 30)) {
      const ka = [...new Set(la.map((l) => at(l, a, b)))].sort((p, q) => p - q);
      const kb = [...new Set(lb.map((l) => at(l, a, b)))].sort((p, q) => p - q);
      if (ka.join() === kb.join()) out.push([a, b]);
    }
  return out;
}
/** 식의 꼴(수를 지운 것) */
const shape = (s: string) => parts(s).filter((t) => /[ab]/.test(t)).map((t) => t.replace(/\d+$/, "")).join("|");

export const equalSetsLetters = spec<A>({
  key: "equal-sets-letters",
  format: "단답형",
  difficulty: "기본",
  title: "서로 같은 두 집합의 문자의 값",
  ability: "calculation",
  plan: "한 집합에만 보이는 수는 다른 집합의 문자 원소와 같아야 하므로, 그 짝으로 방정식을 세워 푼다.",
  why: "서로 같은 집합은 원소가 모두 같다는 것으로 짝을 정하고 방정식을 푼다.",
  concepts: [3],
  pre: [],
  prompt: "두 상수 $a$, $b$와 두 집합 $A=\\{@\\}$, $B=\\{@\\}$에 대하여 $A=B$일 때, $@$의 값을 구하시오.",
  args: [],
  more: {
    domain: "원소가 셋인 두 집합, 문자 원소는 a · b 의 일차식",
    when: "두 집합이 같아지는 정수 (a, b) 가 하나뿐이다.",
    branch: "문자가 원소마다 하나씩 / 한 원소에 두 문자",
    load: "일차방정식 둘",
    each: () => PLAN.map(([x, y, z]) => [x, y, z] as A),
    test: (x, y) => solutions(x, y).length !== 1 && "해가 하나가 아님",
    count: 10,
    twin: (x, y, z) => `${shape(x)}/${shape(y)}/${z}`,
    same: (x, y, z) => [`eqset:${shape(x)}/${shape(y)}/${z}`],
  },
  make(x, y, z) {
    const [[a, b]] = solutions(x, y);
    const [xa, xb] = [parts(x), parts(y)];
    const onlyA = xa.filter((t) => !/[ab]/.test(t) && !xb.includes(t));
    const onlyB = xb.filter((t) => !/[ab]/.test(t) && !xa.includes(t));
    const ea = xa.find((t) => /[ab]/.test(t))!;
    const eb = xb.find((t) => /[ab]/.test(t))!;
    const two = /a/.test(ea) && /b/.test(ea);
    const ans = value(z, a, b);
    const zTex = z === "ab" ? `${a < 0 ? `(${a})` : a}\\times ${b < 0 ? `(${b})` : b}` : sumTex([value(z.replace(/b.*$/, "").replace(/[+-]$/, "") || "0", a, b), value(z.replace(/^[^+-]*/, "") || "0", a, b)]);
    return {
      branch: two ? "한 원소에 두 문자" : "문자가 원소마다 하나씩",
      slots: [x, y, z],
      answer: `$${ans}$`,
      steps: [
        `$A=B$이므로 $A$의 원소 $${onlyA[0]}$는 $B$의 원소이고, $B$의 원소 $${onlyB[0]}$는 $A$의 원소이다.`,
        `$${onlyA[0]}$는 $B$의 다른 원소와 같지 않으므로 $${eb}=${onlyA[0]}$이고, $${onlyB[0]}$도 같은 까닭으로 $${ea}=${onlyB[0]}$이다.`,
        two
          ? `두 식을 연립하면 $a=${a}$, $b=${b}$이다.`
          : `따라서 $a=${a}$, $b=${b}$이다.`,
        `구하는 값은 $${zTex}=${ans}$이다.`,
      ],
    };
  },
  check(slots) {
    const [x, y, z] = slots;
    const sol: [number, number][] = [];
    const [xa, xb] = [parts(x), parts(y)];
    need(xa.length === 3 && xb.length === 3);
    // 원소는 a · b 의 일차식이다 — 네 점에서 값을 구해 계수를 얻고(일차인지도 확인), 정수 a, b 를 모두 넣어 본다
    const at = (t: string, a: number, b: number) => int(put(put(E(t), "a", a), "b", b));
    const lin = (t: string) => {
      const [c0, c1, c2, c3] = [at(t, 0, 0), at(t, 1, 0), at(t, 0, 1), at(t, 1, 1)];
      need(c3 === c1 + c2 - c0, "일차식이 아니다");
      return [c0, c1 - c0, c2 - c0] as const;
    };
    const [la, lb] = [xa.map(lin), xb.map(lin)];
    const val = ([c, p, q]: readonly [number, number, number], a: number, b: number) => c + p * a + q * b;
    for (const a of range(-40, 40))
      for (const b of range(-40, 40)) {
        const ka = new Set(la.map((l) => val(l, a, b)));
        const kb = new Set(lb.map((l) => val(l, a, b)));
        if (ka.size === kb.size && [...ka].every((v) => kb.has(v))) sol.push([a, b]);
      }
    need(sol.length === 1, "해가 하나가 아니다");
    const [a, b] = sol[0];
    return res(int(put(put(E(z), "a", a), "b", b)), [a, b]);
  },
});
