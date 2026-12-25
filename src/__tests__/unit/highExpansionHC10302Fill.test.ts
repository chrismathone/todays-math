// @vitest-environment node
/**
 * HC10302 마지막 채우기(`counting/xk02fill.ts`)의 세 유형을 엔진의 글 · 검산과 따로 센다. 발문의 틀 번호와 수만 읽어 모두
 * 늘어놓고 세어 정답과 견주고, 고치기 유형은 풀이의 방법이 세는 줄이 정답과 다른지 본다.
 */
import { describe, expect, it } from "vitest";
import { highExpansionFamilies } from "@/lib/examStudy/families/high";
import { xk02Fill } from "@/lib/examStudy/families/high/common1/counting/xk02fill";

const wide = highExpansionFamilies().filter((f) => f.high.lesson === "HC10302");
const itemsOf = (key: string) => {
  const f = wide.find((x) => x.high.spec.key === key);
  if (!f) throw Error(`없는 유형 ${key}`);
  const size = f.paramDomain.kind === "finite" ? f.paramDomain.size : 0;
  return Array.from({ length: size }, (_, v) => {
    const d = f.generate(0, v);
    const { form, slots } = d.parameters as { form: number; slots: string[] };
    return {
      d,
      form,
      slots: slots.map(Number),
      value: Number(d.answer.replace(/[^0-9]/g, "")),
      content: d.content,
    };
  });
};
/** 0 ~ n-1 을 한 줄로 늘어놓은 것 전부 */
const orders = (n: number): number[][] => {
  const out: number[][] = [];
  const cur: number[] = [];
  const used = Array<boolean>(n).fill(false);
  const go = () => {
    if (cur.length === n) {
      out.push([...cur]);
      return;
    }
    for (let i = 0; i < n; i++) {
      if (used[i]) continue;
      used[i] = true;
      cur.push(i);
      go();
      cur.pop();
      used[i] = false;
    }
  };
  go();
  return out;
};
/** n개에서 r개를 택하는 순열의 수(n < r 이면 뜻이 없다) */
const perm = (n: number, r: number) => {
  if (r > n) return null;
  let v = 1;
  for (let i = 0; i < r; i++) v *= n - i;
  return v;
};
/** 객관식의 정답 보기 값 */
const picked = (content: string, mark: string) => {
  const m = new RegExp(`${mark}\\s*\\$(\\d+)\\$`).exec(content);
  return m ? Number(m[1]) : NaN;
};

describe("HC10302 마지막 채우기 — 모두 늘어놓아 센다", () => {
  it("유형은 셋이고 열 · 열 · 여섯 문항이다", () => {
    expect(xk02Fill.map((s) => s.key)).toEqual([
      "permutation-inequality-for-n",
      "fix-not-adjacent-solution",
      "height-ordered-side-lineup",
    ]);
    // 2026-12-25 검토: 키 차례 유형의 산 모양 셋은 심화중이라 뺐고, 갈래 절반 규칙으로 하나를 더 뺐다.
    const want: Record<string, number> = {
      "permutation-inequality-for-n": 10,
      "fix-not-adjacent-solution": 10,
      "height-ordered-side-lineup": 6,
    };
    for (const s of xk02Fill)
      expect(itemsOf(s.key).length, s.key).toBe(want[s.key]);
  });

  it("순열의 수에 대한 부등식: 뜻을 가지는 n 만 대어 본 합이 정답이고, 뜻이 없는 n 을 넣으면 답이 달라진다", () => {
    const forms = new Set<number>();
    for (const { form, slots, value } of itemsOf(
      "permutation-inequality-for-n",
    )) {
      forms.add(form);
      const [a, b = 0] = slots;
      const holds = (n: number) => {
        const [p3, p2, p1] = [perm(n, 3), perm(n, 2), perm(n, 1)];
        if (form === 0) return p3 !== null && p2 !== null && p3 < a! * p2;
        if (form === 1) return p2 !== null && p2 < a!;
        return (
          p3 !== null && p2 !== null && p1 !== null && p3 <= a! * p2 + b * p1
        );
      };
      const ns = Array.from({ length: 40 }, (_, i) => i + 1).filter(holds);
      expect(ns.length, `${form} ${slots}`).toBeGreaterThanOrEqual(2);
      expect(ns.at(-1)!, `${form} ${slots}`).toBeLessThan(40);
      expect(value, `${form} ${slots}`).toBe(ns.reduce((s, n) => s + n, 0));
      // 아래 끝이 답을 바꾼다: 순열의 수가 뜻을 갖는 첫 n 이 정답에 든다.
      expect(ns[0], `${form} ${slots}`).toBe(form === 1 ? 2 : 3);
    }
    expect(forms.size).toBe(3);
  });

  it("이웃하지 않게 서기 고치기: 정답은 모두 늘어놓아 센 수이고, 풀이의 방법이 세는 줄의 수와 다르다", () => {
    const forms = new Set<number>();
    for (const { form, slots, value } of itemsOf("fix-not-adjacent-solution")) {
      forms.add(form);
      const [a, b] = slots as [number, number];
      const all = orders(a + b);
      const kid = (p: number) => p >= a;
      const apart = (s: number[]) =>
        s.every((p, i) => i === 0 || !(kid(p) && kid(s[i - 1]!)));
      const ends = (s: number[]) => !kid(s[0]!) && !kid(s.at(-1)!);
      const together = (s: number[]) => {
        const at = s.flatMap((p, i) => (kid(p) ? [i] : []));
        return at.at(-1)! - at[0]! === b - 1;
      };
      const right = [
        apart,
        (s: number[]) => !together(s),
        (s: number[]) => apart(s) && ends(s),
      ][form]!;
      // 풀이의 방법이 세는 줄: 첫째 틀은 어른 사이에만(양 끝 없음), 둘째 · 셋째 틀은 사이와 양 끝(서로 이웃하지 않음)
      const student = [(s: number[]) => apart(s) && ends(s), apart, apart][
        form
      ]!;
      const v = all.filter(right).length;
      expect(value, `${form} ${a} ${b}`).toBe(v);
      expect(all.filter(student).length, `${form} ${a} ${b}`).not.toBe(v);
    }
    expect(forms.size).toBe(3);
  });

  it("키 차례가 정해진 줄: 정답 보기는 모두 늘어놓아 센 수이다", () => {
    const forms = new Set<number>();
    for (const { d, form, slots, content } of itemsOf(
      "height-ordered-side-lineup",
    )) {
      forms.add(form);
      const [n, k = 0] = slots as [number, number?];
      const c = orders(n).filter((s) => {
        // 키는 0 ~ n-1, n-1 이 가장 크다.
        const p = s.indexOf(n - 1);
        for (let i = 1; i < p; i++) if (s[i - 1]! > s[i]!) return false;
        if (form === 0) return n - p <= k!;
        if (form === 1) return p + 1 <= k!;
        for (let i = p + 1; i < n - 1; i++) if (s[i]! < s[i + 1]!) return false;
        return p > 0 && p < n - 1;
      }).length;
      expect(picked(content, d.answer.trim()), `${form} ${slots}`).toBe(c);
      // 2026-12-25 검토: «학생은 … 자리이거나»는 주어와 서술어가 맞지 않는다.
      expect(content, `${form} ${slots}`).not.toMatch(/자리이거나/);
      expect(content, `${form} ${slots}`).toMatch(/번째 자리 또는 그보다/);
    }
    // 산 모양(셋째 틀)은 심화중이라 이 유형(심화상)에 넣지 않는다.
    expect([...forms].sort()).toEqual([0, 1]);
  });

  it("고친 채점 기준: 부등식의 기준 2 는 n 의 값에서 끝나고, 고치기의 기준 2 는 마지막 계산만 틀린 답안을 깎지 않는다", () => {
    const text = (key: string) =>
      itemsOf(key).map(({ d }) => JSON.stringify(d));
    for (const t of text("permutation-inequality-for-n")) {
      expect(t).toMatch(/의 값을 바르게 정하지 못했다/);
      expect(t).not.toMatch(/의 값의 합을 바르게 구하지 못했다/);
    }
    for (const t of text("fix-not-adjacent-solution"))
      expect(t).toMatch(/마지막 계산만 틀리면 이 기준은 만점으로/);
  });
});
