/**
 * «수학 시연반»(student11~20)에 **수업보고서가 온 것처럼** 진도를 적고, 그 반만 자동 초안 회차를 돌린다.
 *
 *   npx tsx --conditions=react-server scripts/qa/report-autodraft/simulate-demo-reports.ts [--day YYYY-MM-DD] [--advance] [--write]
 *
 *   --write    없으면 드라이런(무엇을 적을지만 찍는다 — DB 무변경)
 *   --day      보고서 날짜(기본: 오늘 KST)
 *   --advance  각 학생을 지난 진도의 **다음 차시**로 한 칸 옮긴다(다음 수업 흉내). 없으면 처음 자리.
 *
 * eywa 동기화가 실제 보고서로 하는 일과 같은 칸만 쓴다(`managedRelations.ts`):
 *   학생 `useIndividualProgress = true` · `eywaLastReportDate` · `eywaLastReportText = "수학 <차시>"` ·
 *   그날의 개별 진도 행 하나. 다만 `eywaReportId` 는 비운다 — 진짜 보고서가 아니다.
 * 🔴 시연반 하나만 건드린다(반 이름 · 소유자 이메일로 고정). 다른 반 · 다른 계정은 읽지도 않는다.
 */
import { db } from "@/lib/db";
import { kstDateOf } from "@/lib/kstDate";
import { runAutoDraft } from "@/lib/tests/runAutoDraft";

const CLASS_NAME = "수학 시연반";
const OWNER_EMAIL = "st2000423@gmail.com";
/** 학생 번호 → 처음 차시(중3 orderIndex). 둘씩 같은 차시 — 묶음이 갈리는 것을 보이려고. */
const START: Record<number, number> = {
  11: 471,
  12: 471,
  13: 472,
  14: 472,
  15: 475,
  16: 475,
  17: 478,
  18: 478,
  19: 484,
  20: 484,
};

const argv = process.argv.slice(2);
const write = argv.includes("--write");
const advance = argv.includes("--advance");
const dayArg = argv[argv.indexOf("--day") + 1];
const day =
  argv.includes("--day") && /^\d{4}-\d{2}-\d{2}$/.test(dayArg ?? "")
    ? dayArg!
    : kstDateOf(new Date());
const dayDate = new Date(`${day}T00:00:00.000Z`);

async function main() {
  const owner = await db.user.findUniqueOrThrow({
    where: { email: OWNER_EMAIL },
    select: {
      id: true,
      email: true,
      name: true,
      isAdmin: true,
      isSuperAdmin: true,
      branchId: true,
      branchRole: true,
    },
  });
  const cls = await db.class.findFirstOrThrow({
    where: { name: CLASS_NAME, userId: owner.id },
    select: { id: true, grade: true },
  });
  const units = await db.unit.findMany({
    where: { grade: cls.grade },
    orderBy: { orderIndex: "asc" },
    select: { id: true, orderIndex: true, section: true },
  });
  const students = await db.student.findMany({
    where: { classId: cls.id },
    select: { id: true, name: true },
  });

  console.log(
    `${write ? "적용" : "드라이런"} · ${day} · ${CLASS_NAME} ${students.length}명`,
  );
  for (const st of students) {
    const no = Number(st.name.match(/(\d+)$/)?.[1]);
    if (!START[no]) continue;
    let unit = units.find((u) => u.orderIndex === START[no])!;
    if (advance) {
      const last = await db.progress.findFirst({
        where: { classId: cls.id, studentId: st.id, retiredAt: null },
        orderBy: [{ recordedAt: "desc" }, { createdAt: "desc" }],
        select: { unit: { select: { orderIndex: true } } },
      });
      if (last) {
        const next = units.find((u) => u.orderIndex > last.unit.orderIndex);
        unit =
          next ?? units.find((u) => u.orderIndex === last.unit.orderIndex)!;
      }
    }
    const text = `수학 ${unit.section}`;
    console.log(`  ${st.name} → ${unit.orderIndex} ${unit.section}`);
    if (!write) continue;
    await db.student.update({
      where: { id: st.id },
      data: {
        useIndividualProgress: true,
        eywaLastReportDate: dayDate,
        eywaLastReportText: text,
      },
    });
    const exists = await db.progress.findFirst({
      where: {
        classId: cls.id,
        studentId: st.id,
        unitId: unit.id,
        recordedAt: dayDate,
        retiredAt: null,
      },
      select: { id: true },
    });
    if (!exists)
      await db.progress.create({
        data: {
          classId: cls.id,
          studentId: st.id,
          unitId: unit.id,
          recordedAt: dayDate,
        },
      });
  }
  if (!write) return;

  const summary = await runAutoDraft({
    day,
    owner: {
      ...owner,
      isAdmin: owner.isAdmin === true,
      isSuperAdmin: owner.isSuperAdmin === true,
    },
    classIds: [cls.id],
  });
  console.log(
    `자동 초안: 대상 ${summary.targets} · 만듦 ${summary.created} · 건너뜀 ${summary.skipped}`,
  );
  const names = new Map(students.map((s) => [s.id, s.name]));
  for (const s of summary.skips)
    console.log(
      `  건너뜀 ${names.get(s.studentId)} ${s.testType ?? ""} ${s.reason}`,
    );
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
