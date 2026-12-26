/**
 * HC20203 검산 쪽의 집합 읽기(유형이 아니다). 인쇄된 TeX(«\{1, \{2\}, \varnothing\}»)를 다시 읽어 집합으로 만든다.
 * 저작 쪽(`sets.ts`)을 쓰지 않는다 — 같은 실수가 두 쪽에 함께 들지 않게 따로 짰다.
 */

/** 읽은 원소: 수 또는 원소 열쇠의 정렬된 목록(집합) */
export type R = number | { s: string[] };
const key = (e: R): string =>
  typeof e === "number" ? `${e}` : `{${e.s.join(",")}}`;
const norm = (list: R[]): { s: string[] } => ({
  s: [...new Set(list.map(key))].sort(),
});

/** «\{…\}» 또는 «\varnothing» 하나를 읽는다 */
export function readSet(tex: string): { s: string[]; items: R[] } {
  const t = tex.replace(/\s+/g, "");
  let i = 0;
  const el = (): R => {
    if (t.startsWith("\\varnothing", i)) {
      i += "\\varnothing".length;
      return { s: [] };
    }
    if (t.startsWith("\\{", i)) {
      i += 2;
      const inner: R[] = [];
      if (t.startsWith("\\}", i)) {
        i += 2;
        return { s: [] };
      }
      for (;;) {
        inner.push(el());
        if (t.startsWith(",", i)) i += 1;
        else if (t.startsWith("\\}", i)) {
          i += 2;
          break;
        } else throw Error(`집합을 읽을 수 없습니다. ${tex}`);
      }
      return { ...norm(inner), items: inner } as unknown as R;
    }
    const m = /^-?\d+/.exec(t.slice(i));
    if (!m) throw Error(`원소를 읽을 수 없습니다. ${tex}`);
    i += m[0].length;
    return Number(m[0]);
  };
  const out = el();
  if (i !== t.length || typeof out === "number")
    throw Error(`집합이 아닙니다. ${tex}`);
  const items = (out as unknown as { items?: R[] }).items ?? [];
  return { s: out.s, items };
}
export const elKey = (tex: string): string => {
  const t = tex.replace(/\s+/g, "");
  if (/^-?\d+$/.test(t)) return t;
  return `{${readSet(t).s.join(",")}}`;
};
/** 원소 열쇠 e 가 A 의 원소인가 */
export const isIn = (e: string, a: { s: string[] }) => a.s.includes(e);
/** 집합 b(TeX) 가 A 의 부분집합인가 — b 의 원소마다 A 의 원소 */
export const isSub = (b: string, a: { s: string[] }) =>
  readSet(b).s.every((x) => a.s.includes(x));
