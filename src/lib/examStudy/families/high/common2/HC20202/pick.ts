/**
 * HC20202 의 <보기> ㄱ, ㄴ, ㄷ 객관식이 함께 쓰는 것 — 고르는 묶음과 오답 넷의 선택.
 * 보기는 짧은 것부터 놓이므로(`family.ts` arrange) 정답의 자리는 고른 오답 가운데 정답보다 앞에 놓이는 것의 수다.
 * 오답 넷을 고를 때 그 수가 `target` 이 되게 하여 정답 번호를 고르게 돌린다(설명이 되는 묶음 안에서만).
 */
export const L = ["ㄱ", "ㄴ", "ㄷ"] as const;
/** 보기에 놓이는 차례 그대로의 묶음 일곱 */
export const PICKS: readonly (readonly number[])[] = [
  [0],
  [1],
  [2],
  [0, 1],
  [0, 2],
  [1, 2],
  [0, 1, 2],
];
export const pickText = (p: readonly number[]) => p.map((i) => L[i]).join(", ");

export type Cand = { at: number; bad: number; text: string };
/** 설명이 되는 오답 후보에서 넷을 고른다 — 정답의 자리가 target 이고, 틀린 판단의 수가 적은 것부터. */
export function chooseFour(
  answerAt: number,
  cands: readonly Cand[],
  target: number,
): Cand[] {
  if (cands.length < 4) return [...cands];
  let best: { pick: Cand[]; score: number } | null = null;
  const n = cands.length;
  for (let a = 0; a < n; a += 1)
    for (let b = a + 1; b < n; b += 1)
      for (let c = b + 1; c < n; c += 1)
        for (let d = c + 1; d < n; d += 1) {
          const pick = [cands[a]!, cands[b]!, cands[c]!, cands[d]!];
          const rank = pick.filter((x) => x.at < answerAt).length;
          const score =
            Math.abs(rank - target) * 100 + pick.reduce((s, x) => s + x.bad, 0);
          if (!best || score < best.score) best = { pick, score };
        }
  return best!.pick.sort((x, y) => x.at - y.at);
}
/**
 * 수 보기의 오답 넷 — 수 보기는 작은 것부터 놓이므로 정답의 자리는 정답보다 작은 오답의 수다.
 * 서로 다른 후보 가운데 그 수가 `target` 에 가장 가까운 넷을 고른다(같으면 앞에 적힌 후보부터).
 */
export function rankedWrongs(
  answer: number,
  wrongs: readonly (readonly [number, string])[],
  target: number,
): [string, string][] {
  const seen = new Set([answer]);
  const pool: { v: number; why: string; i: number }[] = [];
  wrongs.forEach(([v, why], i) => {
    if (seen.has(v)) return;
    seen.add(v);
    pool.push({ v, why, i });
  });
  let best: { pick: typeof pool; score: number } | null = null;
  const n = pool.length;
  for (let a = 0; a < n; a += 1)
    for (let b = a + 1; b < n; b += 1)
      for (let d = b + 1; d < n; d += 1)
        for (let e = d + 1; e < n; e += 1) {
          const pick = [pool[a]!, pool[b]!, pool[d]!, pool[e]!];
          const rank = pick.filter((x) => x.v < answer).length;
          const score =
            Math.abs(rank - target) * 100 + pick.reduce((s, x) => s + x.i, 0);
          if (!best || score < best.score) best = { pick, score };
        }
  return (best?.pick ?? pool).map((x): [string, string] => [`$${x.v}$`, x.why]);
}
/** 앞 글의 끝맺음을 이어 쓰는 꼴로 바꾸어 이유 여럿을 한 문장으로 잇는다 */
export const joinReasons = (texts: readonly string[]) =>
  `${texts
    .map((t, j) =>
      j < texts.length - 1
        ? t.replace(/보았다$/, "보았고").replace(/뺐다$/, "뺐고")
        : t,
    )
    .join(", ")}.`;
