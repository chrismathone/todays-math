/**
 * 성적표 v2 의 넘침 검사 — 넘친 첫 쪽의 번호(1부터), 없으면 0.
 * `.v2-sheet` 는 넘친 글을 숨기므로(시안 그대로 `overflow: hidden`) 검사가 없으면 잘린 PDF 가 나간다.
 * 화면(`usePaperOverflow`)과 서버(`pdfServer` 의 `page.evaluate`)가 같은 함수를 부른다 —
 * 그래서 바깥 이름을 쓰지 않는다(직렬화되어 브라우저 안에서 돈다).
 */
export function v2ReportOverflow(suppliedRoot: ParentNode | null = null) {
  const root = suppliedRoot ?? document;
  const sheets = [
    ...root.querySelectorAll<HTMLElement>(
      '[data-exam-report-page="V2"] .v2-sheet',
    ),
  ];
  for (let i = 0; i < sheets.length; i++) {
    const sheet = sheets[i];
    if (!sheet.clientHeight) continue;
    const rect = sheet.getBoundingClientRect();
    const scale = rect.height / sheet.clientHeight || 1;
    const children = [...sheet.children] as HTMLElement[];
    const foot = children.find((node) => node.classList.contains("v2-foot"));
    const limit = foot ? foot.getBoundingClientRect().top : rect.bottom;
    if (
      sheet.scrollWidth > sheet.clientWidth + 1 ||
      children.some(
        (node) =>
          node !== foot &&
          (node.getBoundingClientRect().bottom > limit + scale ||
            node.scrollHeight > node.clientHeight + 2),
      )
    )
      return i + 1;
  }
  return 0;
}
