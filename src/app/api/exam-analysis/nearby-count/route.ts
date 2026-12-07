import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import {
  examAnalysisActor,
  examNotFound,
} from "@/lib/exam-analysis/access.server";
import { readExamRound } from "@/lib/exam-analysis/shared/exam-round";

export const runtime = "nodejs";

/**
 * GET /api/exam-analysis/nearby-count?schoolId=…&grade=중3&examPaperId=… — mathlab 그대로(요금제 관문만 뺐다).
 *  - yearCount: 같은 학교 · 같은 학년 · 같은 학기/시험 종류 · 다른 연도
 *  - nearbyCount: 주변 학교(묶음, 없으면 같은 시군구) · 같은 학년 · 같은 연도 · 같은 학기/시험 종류
 * 회차는 `shared/exam-round` 하나로 읽는다(총평에 들어가는 자료와 건수가 어긋나지 않게). 보이는 범위 안의 시험지만 센다.
 */
async function handleGet(request: Request) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  const params = new URL(request.url).searchParams;
  const schoolId = (params.get("schoolId") ?? "").slice(0, 50);
  const grade = (params.get("grade") ?? "").slice(0, 30);
  const examPaperId = (params.get("examPaperId") ?? "").slice(0, 40);
  const empty = {
    nearbyCount: 0,
    yearCount: 0,
    nearbySchools: [] as string[],
    years: [] as string[],
  };
  if (!actor.scope || (!schoolId && !examPaperId))
    return NextResponse.json({ data: empty });
  const scope = { ...actor.scope, subject: "MATH" as const };

  let examYear: string | null = null;
  let examSemester: string | null = null;
  let examKind: string | null = null;
  let currentSchoolName: string | null = null;
  if (examPaperId) {
    const current = await db.mathlabExamPaper.findFirst({
      where: { id: examPaperId, ...scope },
      select: { title: true, examScope: true, schoolName: true },
    });
    if (!current) return examNotFound();
    currentSchoolName = current.schoolName;
    const round = readExamRound(current);
    examYear = round.year;
    examSemester = round.semester;
    examKind = round.categoryKo;
  }
  const meta = (p: { title: string | null; examScope: unknown }) => {
    const r = readExamRound(p);
    return { y: r.year, s: r.semester, t: r.categoryKo };
  };

  let yearCount = 0;
  const yearSet = new Set<string>();
  const orSchool: Prisma.MathlabExamPaperWhereInput[] = [];
  if (schoolId) orSchool.push({ schoolId });
  if (currentSchoolName) orSchool.push({ schoolName: currentSchoolName });
  if (orSchool.length) {
    const same = await db.mathlabExamPaper.findMany({
      where: {
        ...scope,
        OR: orSchool,
        ...(grade ? { grade } : {}),
        ...(examPaperId ? { id: { not: examPaperId } } : {}),
        status: "COMPLETED",
      },
      select: { title: true, examScope: true },
    });
    for (const p of same) {
      const m = meta(p);
      if (
        examSemester &&
        examKind &&
        (m.s !== examSemester || m.t !== examKind)
      )
        continue;
      if (examYear && m.y === examYear) continue;
      yearCount++;
      if (m.y) yearSet.add(m.y);
    }
  }

  let nearbyCount = 0;
  let nearbySchools: string[] = [];
  if (schoolId) {
    const school = await db.mathlabSchool.findUnique({
      where: { id: schoolId },
      select: { nearbyGroupId: true, city: true, district: true },
    });
    const group = school?.nearbyGroupId
      ? await db.mathlabSchool.findMany({
          where: { nearbyGroupId: school.nearbyGroupId, id: { not: schoolId } },
          select: { id: true, name: true },
        })
      : school?.city && school.district
        ? await db.mathlabSchool.findMany({
            where: {
              city: school.city,
              district: school.district,
              id: { not: schoolId },
            },
            select: { id: true, name: true },
          })
        : [];
    const names = new Map(group.map((s) => [s.id, s.name]));
    if (group.length) {
      const candidates = await db.mathlabExamPaper.findMany({
        where: {
          ...scope,
          schoolId: { in: group.map((s) => s.id) },
          ...(grade ? { grade } : {}),
          status: "COMPLETED",
        },
        select: { schoolId: true, title: true, examScope: true },
      });
      const matched = new Set<string>();
      for (const p of candidates) {
        if (!p.schoolId) continue;
        const m = meta(p);
        if (examYear && m.y !== examYear) continue;
        if (
          examSemester &&
          examKind &&
          (m.s !== examSemester || m.t !== examKind)
        )
          continue;
        matched.add(p.schoolId);
      }
      nearbyCount = matched.size;
      nearbySchools = [...matched]
        .map((id) => names.get(id))
        .filter((n): n is string => !!n)
        .sort();
    }
  }
  return NextResponse.json(
    {
      data: {
        nearbyCount,
        yearCount,
        nearbySchools,
        years: [...yearSet].sort(),
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export const GET = withErrorLog("/api/exam-analysis/nearby-count", handleGet);
