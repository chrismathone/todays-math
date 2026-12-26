import { afterEach, describe, expect, it, vi } from "vitest";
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
import type { EnglishBankSheetUnit } from "@/contracts/englishBankSheet.contract";
import { documentWorkflow } from "@/contracts/workspaceWorkflow.contract";
import { pickDevUnit } from "@/app/dev/english-reading/bankUnits";
import { createBankSheetDevApi } from "@/app/dev/english-reading/bankSheetApi";
import { bankUiItem } from "../fixtures/englishBankUi";
import { privateServer } from "../fixtures/privateCloud";

/**
 * 영어 «시험지 만들기»의 계정 저장(원장님 2026-12-09 «저장되게 만든다»).
 * «문제 추출» ④ 와 같은 종류(`englishDraft`)에 수학 «시험지 만들기»와 같은 진행 기록(`source = "bank"`)으로 담는다 —
 * DB 종류 CHECK 를 넓히지 않는다. 두 화면은 본문 표지로 갈려 서로의 시험지를 열지 않는다.
 */
type SetSheet = Extract<EnglishExamSheetContent, { source: "sets" }>;
const content = (patch: Partial<SetSheet> = {}): SetSheet => ({
  source: "sets",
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

  it("«시험 종류»를 담고 다시 읽는다 — 고르지 않으면 칸이 없고, 칸이 없는 옛 시험지는 «없음»이다", () => {
    const tagged = content({ tag: "단원TEST" });
    const payload = englishExamSheetPayload("x", tagged);
    expect(payload.tag).toBe("단원TEST");
    expect(readEnglishExamSheet(tagged.title, payload)).toEqual(tagged);
    // 서식 묶음에는 섞지 않는다 — 내 양식 · 수학 시험지와 같은 자리다
    expect(payload.printMeta).not.toHaveProperty("sheetTag");
    const plain = englishExamSheetPayload("x", content());
    expect(plain).not.toHaveProperty("tag");
    expect(readEnglishExamSheet("옛 시험지", plain).tag).toBeUndefined();
    // 모르는 값은 «없음»으로 — 여는 일을 막지 않는다
    expect(
      readEnglishExamSheet("x", { ...plain, tag: "기말" }).tag,
    ).toBeUndefined();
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
    expect(opened.content.questions).toEqual(content().questions);
    // «문제 추출» ④ 쪽 열기는 이 시험지를 거절한다
    await expect(
      new EnglishDraftCloud(
        "owner-a",
        new PrivateCloudClient("owner-a", server.transport),
      ).open("sheet-1"),
    ).rejects.toThrow("시험지 만들기에서 만든 시험지입니다");
  });
});

describe("지문 문항 은행의 시험지(2026-12-26)", () => {
  afterEach(() => vi.unstubAllGlobals());
  const refs = [
    {
      unitId: pickDevUnit("고1-5-15").id,
      version: 1,
      q: 1,
      scopeId: "고1:도표",
    },
    // 같은 지문에서 더 담은 문항 — 유형은 어법이지만 어휘 범위에 묶여 있다
    {
      unitId: pickDevUnit("고1-5-37").id,
      version: 1,
      q: 2,
      scopeId: "고1:어휘",
    },
  ];
  const stub = () => {
    const api = createBankSheetDevApi();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) =>
        Response.json(api.handle(url, JSON.parse(String(init?.body)))),
      ),
    );
    return api;
  };

  it("문항의 이름만 저장하고, 열 때 고른 때의 글과 범위로 되읽는다", async () => {
    stub();
    const server = privateServer();
    const cloud = new EnglishExamSheetCloud(
      "owner-a",
      new PrivateCloudClient("owner-a", server.transport),
    );
    const api = createBankSheetDevApi();
    const answer = api.handle("/api/english/questions/bank/resolve", {
      items: refs.map(({ unitId, version, q }) => ({ unitId, version, q })),
    }) as { data: { units: EnglishBankSheetUnit[] } };
    const questions = refs.map((ref) => ({
      ...ref,
      source: answer.data.units.find(({ id }) => id === ref.unitId)!,
    }));
    await cloud.save(
      "bank-1",
      {
        ...ENGLISH_EXAM_SHEET_DEFAULT,
        source: "bank",
        questions,
        step: "output",
      },
      null,
    );
    const stored = server.documents.get("owner-a:bank-1")!;
    expect(stored.kind).toBe("englishDraft");
    expect(stored.payload).toMatchObject({
      builder: "englishBankExam",
      problems: refs,
    });
    // 지문의 글은 저장본에 없다
    expect(JSON.stringify(stored.payload).length).toBeLessThan(2000);
    // 목록은 저장된 세트의 시험지와 가른다
    expect(documentWorkflow("englishDraft", stored.payload)).toEqual({
      source: "bank",
      step: "output",
      englishBank: true,
    });
    const { content: opened } = await cloud.open("bank-1");
    expect(opened.source).toBe("bank");
    expect(opened.questions).toEqual(questions);
  });

  it("문항의 꼴이 틀린 저장본은 까닭을 말하고 열지 않는다", () => {
    expect(() =>
      readEnglishExamSheet("깨짐", {
        builder: "englishBankExam",
        problems: [{ ...refs[0], scopeId: "고1:없는 유형" }],
        workflow: { source: "bank", step: "review" },
      }),
    ).toThrow("문항 목록을 읽지 못했습니다");
  });
});
