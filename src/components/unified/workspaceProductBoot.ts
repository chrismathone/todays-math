/**
 * 작업실의 «지금 제품» 표지를 문서 맨 위(html)에 단다 — 영어 색과 «아직 주소를 안 읽은 수학 틀 가리기»가 이것을 본다
 * (`src/app/globals.css` 영어 블록 · `Workroom.module.css`).
 *
 * 원장님 2026-12-08 «새로고침 눌렀더니 잠깐 수학이 보였다가 오늘 영어로 바뀌는데 · 간혹 파란색이 나도 모르게».
 * 제품은 주소의 `#english…` 로 정해지는데(`UnifiedWorkspace` 의 `productOf`) 서버는 `#` 뒤를 받지 못한다. 그래서 서버와 첫
 * 화면은 계정의 첫 메뉴(수학)로 그려지고, 브라우저가 주소를 읽은 뒤에야 영어가 된다. 그 사이를 막으려고 그리기 전에
 * 도는 작은 스크립트가 주소를 읽어 표지를 단다. 주소를 읽은 뒤에는 작업실이 표지를 제 제품으로 고쳐 단다
 * (영어 권한이 없어 수학에 남는 계정도 그때 수학 표지가 된다).
 */

/** 문서 맨 위(html)의 제품 표지 이름 */
export const WORKSPACE_PRODUCT_ATTRIBUTE = "data-workspace-product";

/**
 * 영어 제품의 주소 — 영어 뷰 이름은 전부 `english` 로 시작한다(`english/views.ts` 의 다섯 · 영어듣기 · 영어 자료은행).
 * 수학 뷰 가운데 `english` 로 시작하는 것은 없다(시험이 두 목록을 대어 본다).
 */
export const ENGLISH_WORKSPACE_HASH = /^#english(?:-|$)/;

/** 그리기 전에 도는 스크립트 — 작업실 페이지(`WorkspacePage`)가 작업실보다 먼저 싣는다. 실패해도 조용히 지나간다. */
export const WORKSPACE_PRODUCT_BOOT_SCRIPT = `try{if(${String(
  ENGLISH_WORKSPACE_HASH,
)}.test(location.hash))document.documentElement.setAttribute(${JSON.stringify(
  WORKSPACE_PRODUCT_ATTRIBUTE,
)},"english")}catch(e){}`;
