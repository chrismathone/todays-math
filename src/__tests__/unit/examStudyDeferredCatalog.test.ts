import { expect, it, vi } from "vitest";
import {
  confirmLegacyRegistration,
  deferredLegacyIds,
  deferredLegacyRegistration,
  type LegacyRegistration,
} from "@/lib/examStudy/deferredLegacyCatalog";
import { legacyStudyFamilies } from "@/lib/examStudy/adapters";
import { draftErrors } from "@/lib/examStudy/evidence";

it("등록을 미룬 문형도 실제 표본을 생성해 제공 형식·그림과 대조한다", () => {
  const all = new Map(legacyStudyFamilies().map((f) => [f.id, f]));
  expect(new Set(deferredLegacyIds).size).toBe(deferredLegacyIds.length);
  expect(deferredLegacyIds.length).toBeGreaterThan(0);
  for (const id of deferredLegacyIds) {
    const f = all.get(id)!;
    const metadata = deferredLegacyRegistration(id)!;
    expect(f, id).toMatchObject(metadata);
    // This first call must pass the original live sample validation,
    // including choice derivation and draft errors, before returning a question.
    const first = f.generate(20261018, 0);
    expect(draftErrors(first), id).toEqual([]);
    expect(first.questionType, id).toBe("단답형");
    expect(first.figureSpec?.kind ? [first.figureSpec.kind] : [], id).toEqual(
      metadata.figureKinds,
    );
    expect(f.generate(20261018, 0), id).toEqual(first);
  }
}, 45000);

it("같은 학년이나 이름으로 끝나도 선언하지 않은 문형의 자격은 유추하지 않는다", () => {
  expect(
    deferredLegacyRegistration("legacy:elem:초5|2-4-99|12"),
  ).toBeUndefined();
  expect(
    deferredLegacyRegistration("legacy:mid:3-2|삼각비|131X "),
  ).toBeUndefined();
});

it("검사 실패는 저장하지 않고 일치한 등록만 그 생성기에서 재사용한다", () => {
  const record: LegacyRegistration = {
    formats: ["단답형"],
    representation: "figure-optional",
    figureKinds: [],
  };
  const probe = vi
    .fn<() => LegacyRegistration | undefined>()
    .mockReturnValueOnce(undefined)
    .mockReturnValueOnce({ ...record, formats: ["단답형", "객관식"] })
    .mockReturnValueOnce({ ...record, representation: "figure-required" })
    .mockReturnValueOnce({ ...record, figureKinds: ["table"] })
    .mockReturnValue(record);
  const confirm = confirmLegacyRegistration("test-only", record, probe);
  expect(probe).not.toHaveBeenCalled();
  for (let i = 0; i < 4; i++) expect(confirm).toThrow("test-only");
  confirm();
  confirm();
  expect(probe).toHaveBeenCalledTimes(5);
  const other = confirmLegacyRegistration("test-only", record, probe);
  other();
  expect(probe).toHaveBeenCalledTimes(6);
});
