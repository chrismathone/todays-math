/**
 * 페이지를 통째로 새로 여는 이동 — 학생 로그아웃(원장님 2026-12-23 «로그아웃을 눌러도 제대로 안 된다»).
 * `router.replace` 뒤 `router.refresh` 를 이어 부르면 운영에서 새로고침이 이동을 이겨, 세션 없이 지금 화면만 다시 그려
 * 윗줄 · 메뉴만 사라진 채 남았다. 로그아웃은 화면에 든 학생 자료까지 비워야 하니 클라이언트 이동이 아니라 새로 연다.
 */
export function hardNavigate(url: string): void {
  window.location.replace(url);
}
