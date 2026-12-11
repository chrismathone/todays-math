import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import {
  isPracticeOffResponse,
  listeningPracticeEnabled,
  listeningServiceEnabled,
  practiceOffResponse,
} from "@/lib/listeningPilot";

type Context = { params: Promise<{ path: string[] }> };

/** 원장 시연에서 고른 한 회차의 판 · 비공개 음원 · 그림을 읽는다. */
async function preview(request: Request, { params }: Context) {
  if (!listeningPracticeEnabled() || !listeningServiceEnabled())
    return practiceOffResponse();
  const path = (await params).path;
  if (!path[1]) return practiceOffResponse();
  const [{ handlePracticePreviewHttp }, { practiceDirectorPreview }] =
    await Promise.all([
      import("@/lib/english/listening/practice/mediaHttp"),
      import("@/lib/english/listening/practice/media.server"),
    ]);
  return handlePracticePreviewHttp(request, path, undefined, {
    media: practiceDirectorPreview,
    enabled: listeningServiceEnabled,
  });
}

// 운영에 실리는 길이라 저장소 · 스토리지 오류의 500 은 error_log 에 남긴다(검토 F1) · 꺼짐 404 는 남기지 않는다.
export const GET = withErrorLog(
  "/dev/listening-practice/preview/[...path]",
  preview,
  {
    unlogged: isPracticeOffResponse,
  },
);
export const HEAD = withErrorLog(
  "/dev/listening-practice/preview/[...path]",
  preview,
  {
    unlogged: isPracticeOffResponse,
  },
);
