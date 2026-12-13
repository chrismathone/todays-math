import type {
  ProductionEntry,
  ProductionList,
} from "@/contracts/conceptProduction.contract";
import type { AdminLectureRowLike } from "@/lib/concept/adminBoard";

export const generatedAt = "2026-12-13T01:00:00.000Z";
export const fakeUnit = {
  id: "20000000-0000-4000-8000-000000000001",
  grade: "중2",
  chapter: "7. 닮음의 활용",
  section: "각의 이등분선",
  problemCodePrefix: "J20702",
};
export const fakeEntry = (
  id = "m2-7-2",
  patch: Partial<ProductionEntry> = {},
): ProductionEntry => ({
  lectureId: id,
  unitCode: fakeUnit.problemCodePrefix,
  title: "삼각형의 각의 이등분선",
  seconds: 410,
  disclosure: "AI 음성으로 만든 보충 강의입니다.",
  videoSha256: "a".repeat(64),
  upload: {
    sha256: "a".repeat(64),
    url: "https://www.youtube.com/watch?v=MOCKVIDEO01",
    privacyStatus: "unlisted",
  },
  ...patch,
});
export const fakeList = (entries = [fakeEntry()]): ProductionList => ({
  version: 1,
  generatedAt,
  entries,
});
export const fakeLecture = (
  patch: Partial<AdminLectureRowLike> = {},
): AdminLectureRowLike => ({
  id: "20000000-0000-4000-8000-000000000002",
  unitId: fakeUnit.id,
  title: fakeEntry().title,
  seconds: 410,
  disclosure: fakeEntry().disclosure,
  sourceJobId: "lecture-pilot:m2-7-2",
  videoUrl: null,
  sortOrder: 0,
  status: "draft",
  reviewedAt: null,
  publishedAt: null,
  ...patch,
});
