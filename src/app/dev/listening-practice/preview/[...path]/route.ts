import {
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

export const GET = preview;
export const HEAD = preview;
