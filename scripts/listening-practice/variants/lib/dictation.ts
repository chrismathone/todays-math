/**
 * 기기 안 받아쓰기와 대본의 견줌(은행 음원의 1차 검사 · 값 0). 받아쓰기는 이름 · 숫자 · 비슷한 소리를 자주 다르게 적으므로
 * 한 낱말의 바뀜은 흠으로 보지 않는다. 잡으려는 것은 셋 — 말이 빠짐 · 되풀이하거나 더 말함 · 통째로 다른 말.
 */
import { werTokens } from "./textMetrics";

export interface DictationBlock {
  kind: "빠짐" | "더함" | "다름";
  script: string;
  heard: string;
}

/** 이만큼 이어진 낱말이 어긋나야 흠이다. */
const MIN_RUN = 2;
/** 글자가 이만큼 닮으면 받아쓰기의 표기 차이다(«Minjun's» ↔ «men June's»). */
const ALIKE = 0.5;

function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(
        row[j] + 1,
        next[j - 1] + 1,
        row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    row = next;
  }
  return row[b.length];
}

export function dictationBlocks(
  script: string,
  heard: string,
): DictationBlock[] {
  const a = werTokens(script);
  const b = werTokens(heard);
  const best = Array.from({ length: a.length + 1 }, () =>
    new Array<number>(b.length + 1).fill(0),
  );
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      best[i][j] =
        a[i] === b[j]
          ? best[i + 1][j + 1] + 1
          : Math.max(best[i + 1][j], best[i][j + 1]);
  const out: DictationBlock[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    const [i0, j0] = [i, j];
    while (
      (i < a.length || j < b.length) &&
      !(i < a.length && j < b.length && a[i] === b[j])
    ) {
      if (j >= b.length || (i < a.length && best[i + 1][j] >= best[i][j + 1]))
        i++;
      else j++;
    }
    const [lost, more] = [a.slice(i0, i), b.slice(j0, j)];
    const [x, y] = [lost.join(""), more.join("")];
    const alike = 1 - distance(x, y) / Math.max(x.length, y.length);
    if (Math.max(lost.length, more.length) < MIN_RUN || alike >= ALIKE)
      continue;
    // 한쪽이 한 낱말뿐이고 다른 쪽이 둘이면 이름 · 줄임말을 나눠 적은 것이 많다.
    if (lost.length && more.length && lost.length + more.length < 4) continue;
    out.push({
      kind: !more.length ? "빠짐" : !lost.length ? "더함" : "다름",
      script: lost.join(" "),
      heard: more.join(" "),
    });
  }
  return out;
}
