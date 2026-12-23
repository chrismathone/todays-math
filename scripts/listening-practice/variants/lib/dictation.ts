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
  /** 1 이면 한 낱말의 어긋남까지 모두(흠이 아니라 «귀로 들어 볼 것»). */
  minRun = MIN_RUN,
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
    if (
      Math.max(lost.length, more.length) < minRun ||
      (minRun > 1 && alike >= ALIKE)
    )
      continue;
    // 한쪽이 한 낱말뿐이고 다른 쪽이 둘이면 이름 · 줄임말을 나눠 적은 것이 많다.
    if (
      minRun > 1 &&
      lost.length &&
      more.length &&
      lost.length + more.length < 4
    )
      continue;
    out.push({
      kind: !more.length ? "빠짐" : !lost.length ? "더함" : "다름",
      script: lost.join(" "),
      heard: more.join(" "),
    });
  }
  return out;
}

/** 받아쓰기가 원래 흘려 적는 짧은 말 — 들어 볼 까닭이 되지 않는다. */
const FUNCTION_WORDS = new Set(
  "want will with would your their them they they're there there's here have that that's this these those then than when were where what we'll we're you'll you're from into been being could should does don't gonna wanna just some it's i'll i've they'll kilometers centimeters meters percent okay minus plus degrees dollars".split(
    " ",
  ),
);
/** «asked ↔ ask» · «residents ↔ residence» 처럼 끝만 다른 것. */
const sameStem = (a: string, b: string) => {
  let n = 0;
  while (n < a.length && a[n] === b[n]) n++;
  return n >= 3 && n >= a.length - 3 && Math.abs(a.length - b.length) <= 3;
};

/**
 * 내용 낱말 하나가 다르게 들린 자리 — «running» 이 «rying» 으로 뭉개진 조각(2026-12-22 Astra 표본 20개 가운데 2)은 두 낱말
 * 이상의 어긋남에 안 걸린다. 흠이라고 단정하지는 않는다: 다시 녹음해도 같은 낱말이 다르게 들리면 받아쓰기의 버릇이다.
 */
export function slurredWords(script: string, heard: string): string[] {
  // 이름은 늘 다르게 적힌다 — 문장 가운데에서 큰 글자로 시작하는 낱말과 앞머리의 부르는 말.
  const names = new Set(
    [...script.matchAll(/(?<=[a-z,;] )[A-Z][a-z]+|^[A-Z][a-z]+(?=,)/g)].flatMap(
      (m) => werTokens(m[0]),
    ),
  );
  return dictationBlocks(script, heard, 1).flatMap((block) => {
    const words = block.script.split(" ").filter(Boolean);
    const other = block.heard.replace(/[^a-z0-9]/g, "");
    if (words.length !== 1) return [];
    const [word] = words;
    const plain = word.replace(/[^a-z0-9]/g, "");
    return /^[a-z]{4,}$/.test(plain) &&
      !FUNCTION_WORDS.has(word) &&
      !names.has(word) &&
      plain !== other &&
      !sameStem(plain, other)
      ? [word]
      : [];
  });
}
