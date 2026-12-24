/**
 * 두 집합 A, B 와 전체집합 U 의 식을 벤다이어그램의 칸으로 읽는다. 칸은 넷: a(A 에만) · c(A∩B) · b(B 에만) · o(두 원 밖).
 * 식의 표기는 보기에 쓰는 TeX 그대로다(`A-B`, `A\cap B^{C}`, `(A\cup B)^{C}`, `U-A` …). 읽지 못하면 null.
 * 아무것도 부르지 않는다.
 */
export type Cell = "a" | "c" | "b" | "o";
export const CELLS: readonly Cell[] = ["a", "c", "b", "o"];
const BASE: Record<string, readonly Cell[]> = { A: ["a", "c"], B: ["c", "b"], U: CELLS };

export const cellKey = (xs: Iterable<Cell>) => CELLS.filter((c) => [...xs].includes(c)).join("");

/** 식 → 칸의 모임(칸 이름을 CELLS 차례로 이은 글) */
export function regionOf(tex: string): string | null {
  const src = tex.replace(/^\$|\$$/g, "").replace(/\\left|\\right/g, "").replace(/\s+/g, "");
  let i = 0;
  const peek = (s: string) => src.startsWith(s, i);
  function atom(): Set<Cell> | null {
    let base: Set<Cell> | null;
    if (peek("(")) {
      i += 1;
      base = expr();
      if (!base || !peek(")")) return null;
      i += 1;
    } else if (/[ABU]/.test(src[i] ?? "")) {
      base = new Set(BASE[src[i]]);
      i += 1;
    } else return null;
    while (peek("^{C}")) {
      i += 4;
      base = new Set(CELLS.filter((c) => !base!.has(c)));
    }
    return base;
  }
  function expr(): Set<Cell> | null {
    let left = atom();
    while (left) {
      if (peek("-")) {
        i += 1;
        const r = atom();
        if (!r) return null;
        left = new Set([...left].filter((c) => !r.has(c)));
      } else if (peek("\\cap")) {
        i += 4;
        const r = atom();
        if (!r) return null;
        left = new Set([...left].filter((c) => r.has(c)));
      } else if (peek("\\cup")) {
        i += 4;
        const r = atom();
        if (!r) return null;
        left = new Set([...left, ...r]);
      } else break;
    }
    return left;
  }
  const out = expr();
  return out && i === src.length ? cellKey(out) : null;
}

/** 칸 모임을 말로 — 해설에 쓴다 */
export function cellWords(key: string): string {
  const name: Record<Cell, string> = {
    a: "$A$에만 있는 부분",
    c: "$A$와 $B$에 모두 있는 부분",
    b: "$B$에만 있는 부분",
    o: "두 원의 바깥 부분",
  };
  const parts = CELLS.filter((c) => key.includes(c)).map((c) => name[c]);
  if (!parts.length) return "빈 부분";
  return parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(", ")}과 ${parts[parts.length - 1]}`;
}
