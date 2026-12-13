/**
 * 인라인 SVG 에 실행되거나 바깥을 부르는 것이 있는가. 있으면 **고치지 않고 거절한다** —
 * 지운 뒤의 그림이 원래 그림과 같다고 보장할 수 없고, 확정본은 원문이어야 한다.
 */
export function unsafeSvgReason(svg: string): string | null {
  if (!/<svg[\s>]/i.test(svg)) return "SVG 가 아닙니다.";
  if (/<\s*script[\s>]/i.test(svg)) return "스크립트가 들어 있습니다.";
  if (/<\s*foreignObject[\s>]/i.test(svg))
    return "foreignObject 가 들어 있습니다.";
  if (/\son[a-z]+\s*=/i.test(svg)) return "이벤트 속성이 들어 있습니다.";
  if (/javascript\s*:/i.test(svg)) return "javascript: 주소가 들어 있습니다.";
  if (/<\s*(?:iframe|embed|object|link|meta|style\s[^>]*@import)/i.test(svg))
    return "허용되지 않는 요소가 들어 있습니다.";
  if (/@import/i.test(svg)) return "바깥 스타일을 부릅니다.";
  // 안쪽 조각(#id)과 data: 그림만 허용한다
  for (const match of svg.matchAll(
    /\b(?:xlink:href|href|src)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi,
  )) {
    const target = (match[1] ?? match[2] ?? "").trim();
    if (
      !target.startsWith("#") &&
      !/^data:image\/(?:png|jpeg|webp);base64,/i.test(target)
    )
      return "바깥 자원을 부릅니다.";
  }
  if (/url\(\s*["']?(?!#)/i.test(svg)) return "바깥 자원을 부릅니다.";
  return null;
}
