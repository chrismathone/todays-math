/**
 * 듣기평가 연습(D-166) 수동 도구의 인자 읽기 — 부작용이 없어 시험에서 부른다(`common.mts` 는 시험에서 부르지 않는다).
 */

/** `--이름 값` · 값 없는 `--이름` 은 `true`. */
export function parseArgs(argv: readonly string[]) {
  const out: Record<string, string | true> = {};
  for (let i = 0; i < argv.length; i += 1) {
    const key = argv[i];
    if (!key.startsWith("--")) continue;
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("--")) out[key.slice(2)] = true;
    else {
      out[key.slice(2)] = next;
      i += 1;
    }
  }
  return out;
}

/**
 * 값 상한(달러) — 없으면 기본값. 숫자가 아니거나 음수거나 **값 없이 준 `--cap`**(`true`)이면 `null`(거절).
 * `Number("abc")` 는 NaN 이고 `total > NaN` 은 늘 거짓이라 상한 없이 부르게 된다(검토 S3). `Number(true)` 는 1 이라
 * 값 없이 주면 상한이 $1 로 바뀌었다(2차 검토 2S6).
 */
export function parseCap(
  value: string | true | undefined,
  fallback: number,
): number | null {
  if (value === undefined) return fallback;
  if (value === true) return null;
  const cap = Number(value);
  return Number.isFinite(cap) && cap >= 0 ? cap : null;
}
