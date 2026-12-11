/**
 * 씨앗 난수 — 같은 씨앗이면 같은 판(시험 · 다시 보기).
 * 단계별 풀이의 `rng`(`src/lib/stepwise/generate.ts`)와 같은 섞기지만, 그 파일(문항 생성기)을 A · B · C · D 의
 * 화면 묶음에 끌고 오지 않으려고 따로 둔다.
 */
export function arcadeRng(seed: number) {
  let s = seed >>> 0 || 0x9e3779b9;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  /** lo 이상 hi 이하의 정수. */
  const int = (lo: number, hi: number) =>
    lo + Math.floor(next() * (hi - lo + 1));
  function shuffle<T>(xs: readonly T[]): T[] {
    const a = [...xs];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [a[i], a[j]] = [a[j]!, a[i]!];
    }
    return a;
  }
  return {
    next,
    int,
    shuffle,
    pick: <T>(xs: readonly T[]) => xs[Math.floor(next() * xs.length)]!,
  };
}
export type ArcadeRng = ReturnType<typeof arcadeRng>;
