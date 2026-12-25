/**
 * 수식 밖에 남은 TeX 명령 — `$…$` 를 걷어 낸 뒤 역슬래시가 남으면 지면에 글자로 찍힌다
 * (중등 보강 1차 재검토 fix-mid1c: 서술형 해설의 «$…=3$\,\mathrm{cm}이다»).
 * 돌려주는 것은 걸린 자리 앞뒤 글 — 없으면 빈 배열.
 */
export function strayTex(text: string): string[] {
  const outside = text.replace(/\$[^$]*\$/g, "◇");
  return [...outside.matchAll(/.{0,12}\\.{0,12}/g)].map((m) => m[0]);
}
