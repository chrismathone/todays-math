/** 자동 교재의 고등 범위는 공통수학1 하나다. 초 · 중의 요청 계약은 그대로다. */
import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";
import {
  availableQuickCreateComponents,
  DEFAULT_QUICK_CREATE_COMPONENTS,
  QUICK_CREATE_HIGH_UNAVAILABLE,
  quickCreateInputSchema,
  quickCreateScopeLabel,
  quickCreateScopeSchema,
  type QuickCreateComponents,
} from "@/contracts/textbookQuickCreate.contract";
import { SUPPORTED_GRADES } from "@/contracts/supportedGrades";

const all = Object.fromEntries(
  Object.keys(DEFAULT_QUICK_CREATE_COMPONENTS).map((key) => [key, true]),
) as QuickCreateComponents;
const request = (extra: Record<string, unknown> = {}) => ({
  requestId: randomUUID(),
  schoolLevel: "high",
  grade: 1,
  semester: 1,
  startUnitId: randomUUID(),
  endUnitId: randomUUID(),
  difficulty: "standard",
  problemCountPerUnit: 8,
  includeConcepts: false,
  components: availableQuickCreateComponents("high", all),
  ...extra,
});
const ok = (value: unknown) => quickCreateInputSchema.safeParse(value).success;

it("고등은 고1 1학기만 받고, 이름은 과목이다", () => {
  const accepted = (["elementary", "middle", "high"] as const).flatMap(
    (schoolLevel) =>
      [1, 2, 3, 4, 5, 6].flatMap((grade) =>
        ([1, 2] as const).flatMap((semester) => {
          const scope = { schoolLevel, grade, semester };
          return quickCreateScopeSchema.safeParse(scope).success
            ? [quickCreateScopeLabel(scope)]
            : [];
        }),
      ),
  );
  expect(accepted).toEqual([
    ...["초3", "초4", "초5", "초6", "중1", "중2", "중3"].flatMap((g) => [
      `${g} 1학기`,
      `${g} 2학기`,
    ]),
    "공통수학1",
  ]);
  // 수업 · 학생 학년은 넓히지 않는다.
  expect(SUPPORTED_GRADES as readonly string[]).not.toContain("공통수학1");
});

it("준비되지 않은 구성은 하나라도 켜져 있으면 거절한다", () => {
  expect(ok(request())).toBe(true);
  for (const key of QUICK_CREATE_HIGH_UNAVAILABLE)
    expect(
      ok(
        request({
          // 이 값이 꺼져 있으면 개념 구성은 켜도 꺼진 것으로 읽힌다.
          includeConcepts: true,
          components: {
            ...availableQuickCreateComponents("high", all),
            [key]: true,
          },
        }),
      ),
      key,
    ).toBe(false);
  expect(ok(request({ insertLectureQr: true }))).toBe(false);
  expect(ok(request({ conceptFormat: "book" }))).toBe(false);
});

it("초 · 중은 모든 구성을 그대로 켤 수 있다", () => {
  expect(availableQuickCreateComponents("middle", all)).toBe(all);
  expect(
    ok(
      request({
        schoolLevel: "middle",
        grade: 2,
        includeConcepts: true,
        components: all,
      }),
    ),
  ).toBe(true);
});
