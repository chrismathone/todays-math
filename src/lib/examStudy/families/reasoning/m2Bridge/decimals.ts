/** The prefix and the repeating block are digit strings, including their leading zeroes. */
export function decimal(prefix: string, block: string) {
  return (
    "0." +
    prefix +
    (block.length === 1
      ? `\\dot{${block}}`
      : `\\dot{${block[0]}}${block.slice(1, -1)}\\dot{${block.at(-1)}}`)
  );
}

export function digits(text: string) {
  const match = /^0\.(\d{0,3})\\dot\{(\d)\}(?:(\d?)\\dot\{(\d)\})?$/.exec(text);
  if (!match) throw Error("순환마디의 점을 확인하세요.");
  const prefix = match[1],
    block = match[2] + (match[3] ?? "") + (match[4] ?? "");
  if (
    /^0+$|^9+$/.test(block) ||
    (block.length > 1 && new Set(block).size === 1) ||
    prefix.at(-1) === block.at(-1)
  )
    throw Error("처음부터 가장 짧은 순환마디를 표시해야 합니다.");
  return { prefix, block };
}

// Long division for independent checking. A repeated remainder at the same
// position in the printed block certifies equality of the *entire* suffix.
export function compareDecimal(
  n: number,
  d: number,
  { prefix, block }: ReturnType<typeof digits>,
) {
  if (n >= d) return 1;
  if (n < 0) return -1;
  let r = n;
  const seen = new Set<number>();
  for (let i = 0; ; i++) {
    const j = (i - prefix.length) % block.length;
    if (i >= prefix.length) {
      const state = r * block.length + j;
      if (seen.has(state)) return 0;
      seen.add(state);
    }
    const next = Math.floor((10 * r) / d);
    const other = Number(i < prefix.length ? prefix[i] : block[j]);
    if (next !== other) return Math.sign(next - other);
    r = (10 * r) % d;
  }
}
