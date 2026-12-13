import { loadClassOverview } from "@/lib/class/recentClasses";
import { authorizeStudio } from "@/lib/studio-ai/guard";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";

const headers = { "Cache-Control": "private, no-store" };

/** 조회 권한이 있는 운영 반과 소속 학생을 집계한다. */
async function handleGet(request: Request) {
  try {
    const access = await authorizeStudio(request);
    if (access.response) return access.response;
    const user = access.user!;

    const [classCount, studentCount, classes] = await loadClassOverview(user);

    return Response.json(
      {
        data: {
          user: { id: user.id, name: user.name },
          classCount,
          studentCount,
          classes,
        },
      },
      { headers },
    );
  } catch {
    return Response.json(
      { error: "수업 현황을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요." },
      { status: 503, headers },
    );
  }
}

export const GET = withErrorLog("/api/studio/overview", handleGet);
