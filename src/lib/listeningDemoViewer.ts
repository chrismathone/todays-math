/**
 * 듣기평가 연습 시연(`/dev/listening-practice` · `/dev/listening-practice-teacher`)만 여는 계정(원장님 2026-12-14).
 *
 * 시연은 운영 세트(비공개 음원 · 대본)를 읽어 운영에서는 최고관리자만 연다. 이 목록의 계정은 그 두 화면과 그 화면의
 * 세트 · 음원 · 그림 길만 더 연다 — 다른 `/dev` 화면 · 관리 콘솔 · «개발 화면» 단추는 그대로 닫힌다.
 * 목록은 서버 변수 `LISTENING_DEMO_VIEWER_IDS`(계정 id, 쉼표로)다 — 저장소에 계정을 적지 않는다.
 */
export function isListeningDemoViewer(
  userId: string | null | undefined,
  env: Readonly<Record<string, string | undefined>> = process.env,
): boolean {
  if (!userId) return false;
  return (env.LISTENING_DEMO_VIEWER_IDS ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean)
    .includes(userId);
}
