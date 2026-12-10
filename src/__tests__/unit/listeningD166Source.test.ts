// @vitest-environment node
/** D-166 원본 출처 · 문항 메타 만들기 — 만든 값이 계약을 지나고 막음 판정을 지나는지(합성 값). */
import { describe, expect, it } from "vitest";
import {
  d166NationalSource,
  d166QuestionMetadata,
  d166SourceRecordId,
  isD166Round,
} from "@/lib/english/listening/d166Source";
import { listeningAssessmentSourceSchema } from "@/contracts/englishListeningSource.contract";
import { listeningQuestionMetadataSchema } from "@/contracts/englishListeningMetadata.contract";
import { isKnownExternalListeningDocument } from "@/lib/english/listening/externalSourcePolicy";

describe("D-166 원본 출처 만들기", () => {
  it("출처 ID 는 해 · 학교급 · 학년 · 회차로 짓는다", () => {
    expect(d166SourceRecordId("중2", 2026, 2)).toBe("d166-2026-middle2-2");
    expect(d166SourceRecordId("고3", 2025, 1)).toBe("d166-2025-high3-1");
  });
  it("범위를 가른다", () => {
    expect(isD166Round("중1", 2025, 1)).toBe(true);
    expect(isD166Round("고3", 2026, 2)).toBe(true);
    expect(isD166Round("초6", 2026, 2)).toBe(false);
    expect(isD166Round("중2", 2024, 2)).toBe(false);
    expect(isD166Round("중2", 2026, 3)).toBe(false);
    expect(() => d166SourceRecordId("중2", 2027, 1)).toThrow(/D-166/);
  });
  it("문서 출처와 문항 메타가 계약을 지나고 막음에 걸리지 않는다", () => {
    const source = d166NationalSource({
      level: "중2",
      year: 2026,
      round: 2,
      month: 9,
      originalFilename: "question.pdf",
    });
    expect(listeningAssessmentSourceSchema.parse(source)).toEqual(source);
    expect(source).toMatchObject({
      kind: "national_listening",
      provider: "시·도교육청",
      approval: { decision: "D-166" },
    });
    const metadata = d166QuestionMetadata({
      level: "중2",
      year: 2026,
      round: 2,
      month: 9,
      sourceNumber: 7,
    });
    expect(listeningQuestionMetadataSchema.parse(metadata)).toEqual(metadata);
    expect(
      isKnownExternalListeningDocument({
        level: "중2",
        source,
        groups: [{ questions: [{ metadata }] }],
      }),
    ).toBe(false);
    // 같은 값이라도 문서의 학년이 범위 밖이면 막힌다.
    expect(isKnownExternalListeningDocument({ level: "초6", source })).toBe(
      true,
    );
  });
  it("시행월을 모르면 비워 두고, 회차와 맞지 않는 달은 받지 않는다", () => {
    expect(
      d166NationalSource({
        level: "고1",
        year: 2025,
        round: 1,
        month: null,
        originalFilename: "q.pdf",
      }).month,
    ).toBeNull();
    expect(() =>
      d166QuestionMetadata({
        level: "고1",
        year: 2025,
        round: 1,
        month: 9,
        sourceNumber: 1,
      }),
    ).toThrow(/D-166/);
  });
});
