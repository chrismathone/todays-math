import "server-only";
/**
 * 수학 학습실 과제의 DB 일 — 교사의 반 목록 · 과제 만들기 · 취소 · 목록, 학생의 그날 몫, 과제 몫으로 남기는 판의 검증.
 * 라우트(`routes.ts`)와 서버 컴포넌트(`studentHome.ts`)가 같이 쓴다 — 같은 값을 두 벌로 세지 않는다.
 * 날짜 셈은 순수 함수 `plan.ts` 하나다. 날짜는 학원 시간(KST)의 달력 날 `YYYY-MM-DD`.
 */
import type { Prisma } from "@prisma/client";
import type { AccountAccess } from "@/contracts/accountAccess.contract";
import { isoDateSchema, uuidSchema } from "@/contracts/common.contract";
import {
  MATH_STUDY_LATE_DAYS,
  mathStudyHomeworkSettingsSchema,
  type ArcadeRoundHomework,
  type MathStudyClassOption,
  type MathStudyDay,
  type MathStudyHomework,
  type MathStudyHomeworkCreate,
  type MathStudyHomeworkSettings,
} from "@/contracts/mathStudyHomework.contract";
import {
  accessibleClassesWhere,
  studentsInClassScopeWhere,
  studentsInClassWhere,
} from "@/lib/classAccess";
import { operationalClassListWhere } from "@/lib/class/operationalClass";
import { db } from "@/lib/db";
import { kstDateOf } from "@/lib/kstDate";
import { arcadeChapters } from "@/lib/math-arcade/pool";
import { BANK_DRILL_CODES } from "@/lib/math-arcade/bankDrillCodes";
import { buildArcadeDrillPool } from "@/lib/math-arcade/drillStandard";
import { ARCADE_EXAMPLES } from "@/lib/math-arcade/examples";
import { ARCADE_GAMES } from "@/lib/math-arcade/types";
import {
  addDays,
  chapterOfDay,
  dayProgress,
  homeworkDates,
  homeworkDayOf,
} from "./plan";

/** 교사 목록에 보이는 과제 수 — 최근 것부터. */
const HOMEWORKS_LIST_MAX = 100;

/** `@db.Date` 칸 ↔ `YYYY-MM-DD` */
export const dateColumn = (date: string) => new Date(`${date}T00:00:00Z`);
const dateOfColumn = (value: Date) => value.toISOString().slice(0, 10);

/** 학습실의 학년(단원 목록이 있는 학년 — 초3 ~ 중3). */
const STUDY_GRADES: ReadonlySet<string> = new Set(
  arcadeChapters().map((grade) => grade.grade),
);
const CHAPTERS = new Map(
  arcadeChapters().flatMap((grade) =>
    grade.chapters.map((chapter) => [chapter.key, chapter] as const),
  ),
);

/** 저장된 설정 — 은행에서 단원이 빠지는 등으로 지금 계약에 안 맞으면 null(그 과제는 목록 · 학생 홈에서 빠진다). */
function settingsOf(value: unknown): MathStudyHomeworkSettings | null {
  const parsed = mathStudyHomeworkSettingsSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

/** 과제를 만들 · 볼 수 없는 까닭 — 라우트가 상태 코드로 바꾼다. */
export class MathStudyRefusal extends Error {
  constructor(
    readonly status: 403 | 404 | 409 | 422,
    message: string,
  ) {
    super(message);
  }
}

// ─────────────────────────────────────────────
// 교사
// ─────────────────────────────────────────────

/** 대상 고르기의 반 · 학생 — 운영 중(종강 전)인 학습실 학년의 반만, 학생은 지금 반에 있는 사람(탈퇴 제외). */
export async function listMathStudyClasses(
  account: AccountAccess,
): Promise<MathStudyClassOption[]> {
  const classes = (
    await db.class.findMany({
      where: operationalClassListWhere(
        await accessibleClassesWhere(account, "student:read"),
      ),
      select: { id: true, name: true, grade: true },
      orderBy: { name: "asc" },
    })
  ).filter((cls) => STUDY_GRADES.has(cls.grade));
  return Promise.all(
    classes.map(async (cls) => ({
      ...cls,
      students: (
        await db.student.findMany({
          where: {
            AND: [
              studentsInClassWhere(cls.id, false),
              { eywaWithdrawnAt: null },
            ],
          },
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        })
      ).map(({ id, name }) => ({ id, name })),
    })),
  );
}

const homeworkInclude = {
  targets: { include: { student: { select: { name: true } } } },
} satisfies Prisma.MathStudyHomeworkInclude;
type HomeworkWithTargets = Prisma.MathStudyHomeworkGetPayload<{
  include: typeof homeworkInclude;
}>;

async function viewsOf(
  rows: readonly HomeworkWithTargets[],
): Promise<MathStudyHomework[]> {
  const classIds = [
    ...new Set(
      rows.flatMap((row) =>
        row.targets.flatMap((t) => (t.classId ? [t.classId] : [])),
      ),
    ),
  ];
  const classNames = new Map(
    classIds.length
      ? (
          await db.class.findMany({
            where: { id: { in: classIds } },
            select: { id: true, name: true },
          })
        ).map((cls) => [cls.id, cls.name] as const)
      : [],
  );
  return rows.flatMap((row) => {
    const settings = settingsOf(row.settings);
    if (!settings) return [];
    return [
      {
        id: row.id,
        settings,
        startDate: dateOfColumn(row.startDate),
        endDate: dateOfColumn(row.endDate),
        cancelledAt: row.cancelledAt?.toISOString() ?? null,
        createdAt: row.createdAt.toISOString(),
        targets: row.targets.map((t) => ({
          studentId: t.studentId,
          name: t.student.name,
          classId: t.classId,
          className: t.classId ? (classNames.get(t.classId) ?? null) : null,
          revoked: t.revokedAt !== null,
        })),
      },
    ];
  });
}

async function viewOf(
  where: { id: string } | { requestId: string },
): Promise<MathStudyHomework | null> {
  const row = await db.mathStudyHomework.findUnique({
    where,
    include: homeworkInclude,
  });
  return row ? ((await viewsOf([row]))[0] ?? null) : null;
}

/** 내가 낸 과제 — 취소한 것까지, 최근 것부터. */
export async function listMathStudyHomeworks(
  account: AccountAccess,
): Promise<MathStudyHomework[]> {
  const rows = await db.mathStudyHomework.findMany({
    where: { userId: account.id },
    orderBy: { createdAt: "desc" },
    take: HOMEWORKS_LIST_MAX,
    include: homeworkInclude,
  });
  return viewsOf(rows);
}

/** 같은 requestId 로 이미 만든 것 — 내 것이면 그대로, 남의 것이면 거절. */
async function existingByRequest(account: AccountAccess, requestId: string) {
  const row = await db.mathStudyHomework.findUnique({ where: { requestId } });
  if (!row) return null;
  if (row.userId !== account.id)
    throw new MathStudyRefusal(409, "이미 쓰인 요청 번호입니다.");
  return viewOf({ id: row.id });
}

/**
 * 과제를 만든다. 같은 `requestId` 면 그 과제를 그대로 돌려준다(다시 눌러도 한 벌).
 * 반으로 내면 그 반의 지금 학생 전부(반 표시 `classId`), 학생으로 내면 그 학생(반 표시 없음). 반과 겹친 학생은 반 쪽 한 줄.
 * 대상이 내 범위 밖이거나 없으면 아무것도 남기지 않고 거절한다.
 */
/**
 * 재료가 단원에 매인 게임(유형 계산 · 예·반례 쓰기)은 재료가 없는 단원에서 닫힌다 — 그런 단원에 내면 그날 몫을 끝낼 수 없다.
 * 학생 화면의 닫힘 판정(`ArcadeApp` 의 `closed` · `homeworkArcade.ts`)과 같은 원천으로 본다. 유형 계산은 중등 단원만, 문제은행 몫이 있어도 열린다.
 */
export function missingMaterial(
  settings: Pick<MathStudyHomeworkSettings, "chapterKeys" | "games">,
): { chapter: string; game: "drill" | "example" } | null {
  const titles = new Map(
    arcadeChapters().flatMap((grade) =>
      grade.chapters.map(
        (chapter) => [chapter.key, `${grade.grade} ${chapter.title}`] as const,
      ),
    ),
  );
  for (const key of settings.chapterKeys) {
    if (
      settings.games.includes("drill") &&
      // 초등 답 꼴은 아직 판정하지 않아 학생 화면이 초등 단원의 유형 계산을 닫는다(`homeworkArcade.ts`)
      (!key.startsWith("중") ||
        (!BANK_DRILL_CODES[key] && !buildArcadeDrillPool(key).length))
    )
      return { chapter: titles.get(key) ?? key, game: "drill" };
    if (settings.games.includes("example") && !ARCADE_EXAMPLES[key]?.length)
      return { chapter: titles.get(key) ?? key, game: "example" };
  }
  return null;
}

export async function createMathStudyHomework(
  account: AccountAccess,
  input: MathStudyHomeworkCreate,
): Promise<MathStudyHomework> {
  const again = await existingByRequest(account, input.requestId);
  if (again) return again;
  const missing = missingMaterial(input.settings);
  if (missing)
    throw new MathStudyRefusal(
      422,
      `«${missing.chapter}» 단원에는 «${ARCADE_GAMES[missing.game].name}» 재료가 없습니다. 그 게임을 빼거나 단원을 바꾸세요.`,
    );

  // 쓰기 — 듣기 숙제의 대상 확인과 같은 권한(`test:write`)
  const scope = await accessibleClassesWhere(account, "test:write", {
    forceRefresh: true,
  });
  const classIds = [...new Set(input.classIds)];
  const classes = classIds.length
    ? await db.class.findMany({
        where: operationalClassListWhere({
          AND: [scope, { id: { in: classIds } }],
        }),
        select: { id: true, name: true, grade: true },
      })
    : [];
  if (classes.length !== classIds.length)
    throw new MathStudyRefusal(404, "반을 찾을 수 없습니다.");

  const targets = new Map<string, string | null>();
  for (const cls of classes) {
    const students = await db.student.findMany({
      where: {
        AND: [studentsInClassWhere(cls.id, false), { eywaWithdrawnAt: null }],
      },
      select: { id: true },
    });
    for (const { id } of students)
      if (!targets.has(id)) targets.set(id, cls.id);
  }
  const studentIds = [...new Set(input.studentIds)];
  if (studentIds.length) {
    const owned = await db.student.findMany({
      where: {
        AND: [
          { id: { in: studentIds } },
          studentsInClassScopeWhere(scope, "test:write"),
          { eywaWithdrawnAt: null },
        ],
      },
      select: { id: true },
    });
    if (owned.length !== studentIds.length)
      throw new MathStudyRefusal(404, "학생을 찾을 수 없습니다.");
    for (const { id } of owned) if (!targets.has(id)) targets.set(id, null);
  }
  if (!targets.size)
    throw new MathStudyRefusal(422, "과제를 받을 학생이 없습니다.");

  try {
    const id = await db.$transaction(async (tx) => {
      const homework = await tx.mathStudyHomework.create({
        data: {
          userId: account.id,
          branchId: account.branchId ?? null,
          settings: input.settings,
          startDate: dateColumn(input.startDate),
          endDate: dateColumn(input.endDate),
          requestId: input.requestId,
        },
      });
      await tx.mathStudyHomeworkTarget.createMany({
        data: [...targets].map(([studentId, classId]) => ({
          homeworkId: homework.id,
          studentId,
          classId,
        })),
      });
      return homework.id;
    });
    return (await viewOf({ id }))!;
  } catch (error) {
    // 같은 요청이 동시에 두 번 들어와 한쪽이 먼저 만들었다 — 그것을 돌려준다
    if ((error as { code?: string } | null)?.code === "P2002") {
      const raced = await existingByRequest(account, input.requestId);
      if (raced) return raced;
    }
    throw error;
  }
}

/** 과제를 거둔다 — 처음 찍은 때가 남는다(멱등). 내가 낸 과제만. */
export async function cancelMathStudyHomework(
  account: AccountAccess,
  id: string,
): Promise<MathStudyHomework> {
  const row = await db.mathStudyHomework.findUnique({ where: { id } });
  if (!row || row.userId !== account.id)
    throw new MathStudyRefusal(404, "과제를 찾을 수 없습니다.");
  if (!row.cancelledAt)
    await db.mathStudyHomework.update({
      where: { id },
      data: { cancelledAt: new Date() },
    });
  const view = await viewOf({ id });
  if (!view) throw new MathStudyRefusal(404, "과제를 찾을 수 없습니다.");
  return view;
}

// ─────────────────────────────────────────────
// 학생
// ─────────────────────────────────────────────

type LiveHomework = {
  id: string;
  createdAt: Date;
  startDate: string;
  endDate: string;
  settings: MathStudyHomeworkSettings;
};

/** 학생이 받을 수 있는 날의 범위 — 오늘과 그 앞 `MATH_STUDY_LATE_DAYS` 일. */
const openRange = (today: string) => ({
  from: addDays(today, -MATH_STUDY_LATE_DAYS),
  to: today,
});

const liveOf = (row: {
  id: string;
  createdAt: Date;
  startDate: Date;
  endDate: Date;
  settings: unknown;
}): LiveHomework | null => {
  const settings = settingsOf(row.settings);
  return settings
    ? {
        id: row.id,
        createdAt: row.createdAt,
        startDate: dateOfColumn(row.startDate),
        endDate: dateOfColumn(row.endDate),
        settings,
      }
    : null;
};

/** 그 학생에게 살아 있는 과제(빠지지 않음 · 취소 안 됨 · 열린 범위와 기간이 겹침). */
async function liveHomeworks(
  studentId: string,
  today: string,
  homeworkId?: string,
): Promise<LiveHomework[]> {
  const { from, to } = openRange(today);
  const rows = await db.mathStudyHomeworkTarget.findMany({
    where: {
      studentId,
      revokedAt: null,
      ...(homeworkId ? { homeworkId } : {}),
      homework: {
        cancelledAt: null,
        startDate: { lte: dateColumn(to) },
        endDate: { gte: dateColumn(from) },
      },
    },
    include: { homework: true },
  });
  return rows
    .flatMap((row) => {
      const live = liveOf(row.homework);
      return live ? [live] : [];
    })
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
}

/** 과제 날 하나의 몫 — `played` 는 그날 · 그 과제로 남긴 판의 게임들. */
function dayOf(
  homework: LiveHomework,
  date: string,
  played: readonly string[],
): MathStudyDay | null {
  const at = homeworkDayOf(homework, date);
  if (!at) return null;
  const chapterKey = chapterOfDay(homework.settings, at.day);
  const chapter = CHAPTERS.get(chapterKey);
  const progress = dayProgress(homework.settings, played);
  return {
    homeworkId: homework.id,
    date,
    day: at.day,
    days: at.days,
    chapterKey,
    chapterTitle: chapter?.title ?? chapterKey,
    grade: chapter?.grade ?? chapterKey.split("::")[0]!,
    games: progress.games,
    complete: progress.complete,
  };
}

/** 그 과제들의 열린 범위 안 판 — 과제 · 날짜마다 게임 목록. */
async function playedBy(
  studentId: string,
  homeworkIds: readonly string[],
  today: string,
): Promise<Map<string, string[]>> {
  const out = new Map<string, string[]>();
  if (!homeworkIds.length) return out;
  const { from, to } = openRange(today);
  const rows = await db.mathArcadeRound.findMany({
    where: {
      studentId,
      homeworkId: { in: [...homeworkIds] },
      homeworkDate: { gte: dateColumn(from), lte: dateColumn(to) },
    },
    select: { homeworkId: true, homeworkDate: true, game: true },
  });
  for (const row of rows) {
    if (!row.homeworkId || !row.homeworkDate) continue;
    const key = `${row.homeworkId}|${dateOfColumn(row.homeworkDate)}`;
    out.set(key, [...(out.get(key) ?? []), row.game]);
  }
  return out;
}

/**
 * 학생의 오늘 몫과 밀린 몫(최근 `MATH_STUDY_LATE_DAYS` 일 안의 과제 날 가운데 안 끝난 것, 오늘 제외 · 옛날부터).
 * 오늘 몫은 끝났어도 보인다(«다 했음»을 보여 준다).
 */
export async function mathStudyTodayOf(
  studentId: string,
  now: Date,
): Promise<{ today: string; days: MathStudyDay[]; late: MathStudyDay[] }> {
  const today = kstDateOf(now);
  const homeworks = await liveHomeworks(studentId, today);
  const played = await playedBy(
    studentId,
    homeworks.map((h) => h.id),
    today,
  );
  const { from } = openRange(today);
  const days: MathStudyDay[] = [];
  const late: MathStudyDay[] = [];
  for (const homework of homeworks) {
    for (const date of homeworkDates({
      startDate: homework.startDate < from ? from : homework.startDate,
      endDate: homework.endDate > today ? today : homework.endDate,
      weekdays: homework.settings.weekdays,
    })) {
      const day = dayOf(
        homework,
        date,
        played.get(`${homework.id}|${date}`) ?? [],
      );
      if (!day) continue;
      if (date === today) days.push(day);
      else if (!day.complete) late.push(day);
    }
  }
  late.sort((a, b) => a.date.localeCompare(b.date));
  return { today, days, late };
}

/** 그 학생에게 배정된 그 날의 몫 하나 — 오늘이거나 밀린 범위 안의 과제 날만. 아니면 null. */
export async function mathStudyDayOf(
  studentId: string,
  homeworkId: string,
  date: string,
  now: Date,
): Promise<MathStudyDay | null> {
  // 주소에서 온 값일 수 있다 — 꼴이 틀리면 DB 에 묻지 않는다(uuid 칸에 아무 글이나 넣으면 Prisma 가 던진다)
  if (
    !uuidSchema.safeParse(homeworkId).success ||
    !isoDateSchema.safeParse(date).success
  )
    return null;
  const today = kstDateOf(now);
  const { from, to } = openRange(today);
  if (date < from || date > to) return null;
  const [homework] = await liveHomeworks(studentId, today, homeworkId);
  if (!homework) return null;
  const played = await playedBy(studentId, [homework.id], today);
  return dayOf(homework, date, played.get(`${homework.id}|${date}`) ?? []);
}

/**
 * 과제 몫으로 보낸 판의 검증 — 그 학생의 살아 있는 과제 날(오늘 · 밀린 범위)이고, 게임이 과제에 있고, 범위가 그날의 단원인가.
 * 맞지 않으면 까닭(문장), 맞으면 null.
 */
export async function mathStudyRoundRefusal(
  studentId: string,
  homework: ArcadeRoundHomework,
  round: { game: string; scope: string },
  now: Date,
): Promise<string | null> {
  const day = await mathStudyDayOf(studentId, homework.id, homework.date, now);
  if (!day) return "지금 할 수 있는 과제가 아닙니다.";
  if (!day.games.some((g) => g.game === round.game))
    return "과제에 없는 게임입니다.";
  if (round.scope !== day.chapterKey) return "그날 과제의 단원이 아닙니다.";
  return null;
}
