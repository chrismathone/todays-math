import { describe, expect, it } from "vitest";
import { legacyStudyFamilies } from "@/lib/examStudy/adapters";
import { generateExamStudy } from "@/lib/examStudy/generate";
import { isLaterStudyBook } from "../helpers/laterStudyBooks";

const families = legacyStudyFamilies();
const book = (id: string) => id.replace("legacy:mid:", "").split("|")[0]!;

describe("뒤에 들어온 중등 묶음과 이미 나간 연습지", () => {
  it("옛 묶음 밖의 중등 유형은 모두 고를 수 있는 연습지의 판에만 든다", () => {
    const middle = families.filter(({ id }) => id.startsWith("legacy:mid:"));
    const old = middle.filter(({ id }) =>
      /^(?:\d-\d|manual-20261018|textbook-20261125)$/.test(book(id)),
    );
    expect(old.every((family) => !family.recipeScopedVersion)).toBe(true);
    const later = middle.filter((family) => !old.includes(family));
    // 12월 22일 첫 130개(고르는 형식 57 · 보강 73)에 101번부터의 보강이 이어졌다.
    // 보강은 계속 늘어난다 — 전체 수는 줄어든 것만 잡는다(12월 26일 M3-154까지 262개).
    const added = later.filter(({ id }) => isLaterStudyBook(id));
    expect(
      added.filter(
        ({ id }) =>
          book(id) === "choose-20261222" || /\|M[123]-0\d\d$/.test(id),
      ),
    ).toHaveLength(130);
    expect(added.length).toBeGreaterThanOrEqual(262);
    expect(
      later.filter((family) => !family.recipeScopedVersion).map(({ id }) => id),
    ).toEqual([]);
  });

  it("그 유형을 고르지 않은 연습지는 묶음이 없던 때와 같은 판 · 같은 지면이다", async () => {
    const request = {
      course: "중1" as const,
      format: "혼합" as const,
      familyIds: ["legacy:mid:1-1|정수와 유리수의 계산|14"],
      seed: 18,
      count: 3,
      maxPerFamily: 3,
    };
    const now = await generateExamStudy(request, { families });
    const before = await generateExamStudy(request, {
      families: families.filter(({ id }) => !isLaterStudyBook(id)),
    });
    expect(now.deliveredCount).toBeGreaterThan(0);
    expect(now.manifestVersion).toBe(before.manifestVersion);
    expect(now).toEqual(before);
  });
});
