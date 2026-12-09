import { describe, expect, it } from "vitest";
import { PrivateCloudClient } from "@/components/unified/privateCloudClient";
import {
  ENGLISH_EXAM_SHEET_DEFAULT,
  EnglishExamSheetCloud,
  englishExamSheetPayload,
  readEnglishExamSheet,
  type EnglishExamSheetContent,
} from "@/components/english/englishExamSheetCloud";
import {
  EnglishDraftCloud,
  readEnglishDraft,
} from "@/components/unified/englishDraftCloud";
import { documentWorkflow } from "@/contracts/workspaceWorkflow.contract";
import { bankUiItem } from "../fixtures/englishBankUi";
import { privateServer } from "../fixtures/privateCloud";

/**
 * 영어 «시험지 만들기»의 계정 저장(원장님 2026-12-09 «저장되게 만든다»).
 * «문제 추출» ④ 와 같은 종류(`englishDraft`)에 수학 «시험지 만들기»와 같은 진행 기록(`source = "bank"`)으로 담는다 —
 * DB 종류 CHECK 를 넓히지 않는다. 두 화면은 본문 표지로 갈려 서로의 시험지를 열지 않는다.
 */
const content = (
  patch: Partial<EnglishExamSheetContent> = {},
): EnglishExamSheetContent => ({
  questions: [bankUiItem(0), bankUiItem(1)],
  title: "중3 2학기 중간 대비",
  options: { ...ENGLISH_EXAM_SHEET_DEFAULT.options, columns: 1 },
  meta: { ...ENGLISH_EXAM_SHEET_DEFAULT.meta, schoolName: "침산중" },
  step: "review",
  ...patch,
});

describe("englishExamSheetPayload · readEnglishExamSheet", () => {
  it("수학 시험지와 같은 칸 이름 — 문항 수 · 진행 단계 · 정보 창이 그대로 읽는다", () => {
    const payload = englishExamSheetPayload("sheet-1", content());
    expect(payload).toMatchObject({
      version: 1,
      id: "sheet-1",
      builder: "englishExam",
      title: "중3 2학기 중간 대비",
      columns: 1,
      answers: false,
      workflow: { source: "bank", step: "review" },
    });
    expect((payload.problems as unknown[]).length).toBe(2);
    expect(documentWorkflow("englishDraft", payload)).toEqual({
      source: "bank",
      step: "review",
    });
  });

  it("저장한 그대로 다시 읽는다 — 빠진 서식 칸은 기본값", () => {
    const saved = content();
    expect(
      readEnglishExamSheet(saved.title, englishExamSheetPayload("x", saved)),
    ).toEqual(saved);
    const legacy = readEnglishExamSheet("옛 시험지", {
      builder: "englishExam",
      problems: [bankUiItem(0)],
      workflow: { source: "bank", step: "nope" },
    });
    expect(legacy.options).toEqual(ENGLISH_EXAM_SHEET_DEFAULT.options);
    expect(legacy.meta.subject).toBe("영어");
    expect(legacy.step).toBe("review");
  });

  it("«문제 추출» ④ 의 시험지 · 꼴이 틀린 문항은 열지 않는다", () => {
    expect(() =>
      readEnglishExamSheet("④", {
        problems: [{ id: "crop-1" }],
        workflow: { source: "extraction", step: "output" },
      }),
    ).toThrow("시험지 만들기에서 만든 시험지가 아닙니다");
    expect(() =>
      readEnglishExamSheet("깨짐", {
        builder: "englishExam",
        problems: [{ key: "x" }],
        workflow: { source: "bank", step: "output" },
      }),
    ).toThrow("문항 목록을 읽지 못했습니다");
  });

  it("거꾸로 — «문제 추출» ④ 는 시험지 만들기의 시험지를 들이지 않는다", () => {
    expect(() =>
      readEnglishDraft("x", englishExamSheetPayload("x", content())),
    ).toThrow("시험지 만들기에서 만든 시험지입니다");
  });
});

describe("EnglishExamSheetCloud", () => {
  it("영어 시험지(englishDraft)로 저장하고 판 · 공개 범위와 함께 다시 연다", async () => {
    const server = privateServer();
    const cloud = new EnglishExamSheetCloud(
      "owner-a",
      new PrivateCloudClient("owner-a", server.transport),
    );
    const first = await cloud.save("sheet-1", content(), null);
    expect(first).toEqual({
      revision: 1,
      visibility: "private",
      sharedBranchId: null,
    });
    const stored = server.documents.get("owner-a:sheet-1")!;
    expect(stored.kind).toBe("englishDraft");
    expect(stored.title).toBe("중3 2학기 중간 대비");
    const second = await cloud.save(
      "sheet-1",
      content({ step: "output", title: "  " }),
      first.revision,
    );
    expect(second.revision).toBe(2);
    // 빈 이름은 기본 이름으로 저장한다(서버는 빈 이름을 받지 않는다)
    expect(server.documents.get("owner-a:sheet-1")!.title).toBe("영어 시험지");
    const opened = await cloud.open("sheet-1");
    expect(opened.revision).toBe(2);
    expect(opened.content.step).toBe("output");
    expect(opened.content.questions.map((item) => item.key)).toEqual(
      content().questions.map((item) => item.key),
    );
    // «문제 추출» ④ 쪽 열기는 이 시험지를 거절한다
    await expect(
      new EnglishDraftCloud(
        "owner-a",
        new PrivateCloudClient("owner-a", server.transport),
      ).open("sheet-1"),
    ).rejects.toThrow("시험지 만들기에서 만든 시험지입니다");
  });
});
