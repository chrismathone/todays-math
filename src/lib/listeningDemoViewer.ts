/**
 * 듣기평가 연습 시연(`/dev/listening-practice` · `/dev/listening-practice-teacher`)만 여는 계정(원장님 2026-12-14).
 *
 * 시연은 운영 세트(비공개 음원 · 대본)를 읽어 운영에서는 최고관리자만 연다. 이 목록의 계정은 그 두 화면과 그 화면의
 * 세트 · 음원 · 그림 길만 더 연다 — 다른 `/dev` 화면 · 관리 콘솔은 그대로 닫힌다.
 * 목록은 서버 변수 `LISTENING_DEMO_VIEWER_IDS`(계정 id, 쉼표로)다 — 저장소에 계정을 적지 않는다.
 *
 * 🔴 이 계정을 들이는 문은 셋이다 — 관문(`accountRouteAllowed` · 프록시) · 화면과 preview 길 안의 문(`devPageVisible` 의
 * `listeningDemo`) · «개발 화면» 목록(`DevLauncherGate`). 셋 다 아래 `LISTENING_DEMO_DEV_PAGES` 를 읽는다.
 * 2026-12-14 에는 화면 안의 문만 열고 관문을 안 열어, 운영에서 눌러도 첫 화면으로 돌아갔다(2026-12-22 고침).
 */
export const LISTENING_DEMO_DEV_PAGES = [
  "/dev/listening-practice",
  "/dev/listening-practice-teacher",
] as const;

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
