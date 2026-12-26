/** 두 과목의 «오늘 수업»이 같이 쓰는 반 한 줄 — 읽는 칸 · 머리 · 차례 */
import type { Prisma } from "@prisma/client";

import type { HomeClass } from "@/contracts/home.contract";
import {
  CLASS_OWNER_NAME,
  mineRank,
  showsClassOwner,
  toClassOwner,
} from "@/lib/class/classOwner";
import type { ScopeViewer } from "@/lib/ownerScope";

import { lessonTimesOn } from "./lessonTimes";

export const HOME_CLASS_SELECT = {
  id: true,
  name: true,
  grade: true,
  userId: true,
  eywaSchedules: true,
  ...CLASS_OWNER_NAME,
} satisfies Prisma.ClassSelect;
export type HomeClassRow = Prisma.ClassGetPayload<{
  select: typeof HOME_CLASS_SELECT;
}>;

export const homeClassHead = (
  viewer: ScopeViewer,
  row: HomeClassRow,
  day: string,
): Pick<HomeClass, "classId" | "name" | "grade" | "owner" | "times"> => ({
  classId: row.id,
  name: row.name,
  grade: row.grade,
  ...(showsClassOwner(viewer) ? { owner: toClassOwner(viewer, row) } : {}),
  times: lessonTimesOn(row.eywaSchedules, day) ?? [],
});

/** 시작 시각 차례 — 시간이 없는 반은 아래, 반 없이 낸 과제는 맨 아래 */
export const byLessonTime = (a: HomeClass, b: HomeClass): number =>
  Number(a.classId === null) - Number(b.classId === null) ||
  (a.times[0]?.start ?? "99").localeCompare(b.times[0]?.start ?? "99") ||
  mineRank(a.owner) - mineRank(b.owner) ||
  a.name.localeCompare(b.name, "ko");

/** 이름 차례 — 이름 끝의 번호는 수로 센다(«학생 2»가 «학생 10»보다 앞) */
export const byName = (a: { name: string }, b: { name: string }): number =>
  a.name.localeCompare(b.name, "ko", { numeric: true });
