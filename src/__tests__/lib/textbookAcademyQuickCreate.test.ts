// @vitest-environment node
/**
 * 교재 만들기 · 구성 미리보기가 지점의 학원 이름을 판본에 얼린다(PGlite · 실제 마이그레이션 사슬).
 * 계획: docs/planning/tracks/reports/textbook-academy-name-impl-20261221.md §2.3
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { previewQuickCreateLessonReadOnly } from "@/lib/textbook/server/quickCreate/preview";
import { prepareQuickCreateVisuals } from "@/lib/textbook/server/quickCreate/visuals";
import { controlCases } from "../../../scripts/qa/textbook-page-fill/auditCases";
import { localFixture } from "../../../scripts/qa/textbook-page-fill/fixtures";

let fixture: Awaited<ReturnType<typeof localFixture>>;
const practice = controlCases.find((spec) => spec.id === "practice-2")!;

beforeAll(async () => {
  fixture = await localFixture();
}, 180_000);
afterAll(async () => {
  await fixture?.close();
});

async function teacherWith(academy: {
  name: string | null;
  latin: string | null;
}) {
  const { pilot } = await fixture.teacherPair();
  await fixture.db.execute(
    `UPDATE "branch" SET "textbook_academy_name" = $2, "textbook_academy_latin" = $3 WHERE "id" = $1::uuid`,
    [pilot.branchId, academy.name, academy.latin],
  );
  return pilot;
}

describe("교재 만들기 — 지점의 학원 이름을 얼린다", () => {
  it("지점 값이 있으면 그 이름 — 초안과 미리보기가 같다", async () => {
    const actor = await teacherWith({ name: "모멘텀 수학", latin: "MOMENTUM" });
    const made = await fixture.assemble(practice, undefined, { actor });
    expect(made.exchange.config.academy).toEqual({
      name: "모멘텀 수학",
      latin: "MOMENTUM",
    });
    const preview = await previewQuickCreateLessonReadOnly(
      fixture.db,
      actor,
      { ...made.input, requestId: crypto.randomUUID() },
      {
        prepareVisuals: prepareQuickCreateVisuals,
        loadFigure: async () => {
          throw new Error("그림 없음");
        },
      },
    );
    expect(preview.exchange.config.academy).toEqual({
      name: "모멘텀 수학",
      latin: "MOMENTUM",
    });
  }, 120_000);

  it("값이 없는 지점은 지점 이름 · 영문 없음", async () => {
    const actor = await teacherWith({ name: null, latin: null });
    const made = await fixture.assemble(practice, undefined, { actor });
    expect(made.exchange.config.academy?.name).toMatch(/^지점-/);
    expect(made.exchange.config.academy?.latin).toBeNull();
  }, 120_000);

  it("기본 이름(침산) · 지점 없는 계정은 키를 적지 않는다 — 지금 설정 그대로", async () => {
    const chimsan = await teacherWith({
      name: "인재원 수학",
      latin: "INJAEWON",
    });
    expect(
      "academy" in
        (await fixture.assemble(practice, undefined, { actor: chimsan }))
          .exchange.config,
    ).toBe(false);
    expect(
      "academy" in (await fixture.assemble(practice)).exchange.config,
    ).toBe(false);
  }, 120_000);
});
