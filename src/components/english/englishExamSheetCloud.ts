/**
 * 오늘 영어 «시험지 만들기»(메뉴 `english-questions`)의 계정 저장(원장님 2026-12-09 «저장되게 만든다»).
 *
 * 영어 «문제 추출» ④ 와 같은 종류(`englishDraft` — 영어 «내 시험지»의 «시험지»)에, 수학 «시험지 만들기»의 시험지와 같은
 * 진행 기록(`workflow.source = "bank"` · `step`)으로 담는다 — 그래서 DB 의 종류 CHECK 를 넓히지 않는다. 열 때는 이 표지로
 * 가른다: `source = "bank"` 면 이 화면, `"extraction"` 이면 «문제 추출» ④(`englishDraftCloud.ts`).
 *
 * 본문은 담은 문항을 **골랐을 때의 모습 그대로**(`EnglishBankQuestion` — 세트 · 판 · 원본 번호 · 지문 · 문항) 둔다. 원본 세트가
 * 바뀌어도 시험지는 그대로 열리고, 출력 전 확인(`resolveEnglishExam`)이 지금처럼 판을 다시 견준다.
 *  - `problems` — 수학 시험지와 같은 칸 이름이라 서버의 문항 수 · 정보 창(`libraryDocumentInfo`)이 그대로 읽는다.
 *  - `builder` — 이 화면의 본문이라는 표지. 없거나 다르면 열지 않는다(«문제 추출» ④ 시험지가 들어오지 않는다).
 *  - `tag` — «시험 종류»(2026-12-26 — 수학 시험지와 같은 칸 · 같은 목록 `sheetTag.contract.ts`). 고르지 않으면 칸이 없다.
 *
 * 문항의 출처는 둘이고 한 시험지는 한 출처에서만 담는다(2026-12-26).
 *  - `"englishExam"` — 저장된 문제 세트. 위의 꼴 그대로다.
 *  - `"englishBankExam"` — 지문 문항 은행. 문항의 이름(지문 · 판 · 번호)과 뽑은 범위만 둔다. 은행은 판을 고치지 않으므로 열 때
 *    그 이름으로 고른 때의 글을 되읽는다(`openBankSheet`).
 * 🔴 되돌림의 하한 — `"englishBankExam"` 을 모르는 배포판은 그 시험지를 열지 않고 까닭을 알린다. 저장본은 다치지 않는다.
 */
import type {
  DocumentSharing,
  DocumentVisibility,
} from "@/contracts/privateWorkspace.contract";
import {
  englishBankQuestionSchema,
  type EnglishBankQuestion,
} from "@/contracts/englishQuestionBank.contract";
import {
  ENGLISH_BANK_SHEET_BUILDER,
  englishBankSheetItemSchema,
  type EnglishBankSheetItem,
} from "@/contracts/englishBankSheet.contract";
import { readSheetTag, type SheetTag } from "@/contracts/sheetTag.contract";
import type { WorkspaceWorkflowStep } from "@/contracts/workspaceWorkflow.contract";
import { PrivateCloudClient } from "@/components/unified/privateCloudClient";
import {
  DEFAULT_PRINT_META,
  DEFAULT_PRINT_OPTIONS,
  type PrintMeta,
  type PrintOptions,
} from "@/components/unified/print/types";

import { openBankSheet } from "./englishBankExamSource";
import {
  bankSheetSaved,
  type EnglishBankSheetQuestion,
} from "./englishBankSheet";

export const ENGLISH_EXAM_SHEET_BUILDER = "englishExam";
export const ENGLISH_EXAM_SHEET_TITLE = "영어 시험지";

/** 이 화면의 기본 서식 — 수학 기본에 과목만 영어(지금 화면의 첫 값과 같다). */
export const ENGLISH_EXAM_SHEET_DEFAULT = {
  title: ENGLISH_EXAM_SHEET_TITLE,
  options: { ...DEFAULT_PRINT_OPTIONS } as PrintOptions,
  meta: { ...DEFAULT_PRINT_META, subject: "영어" } as PrintMeta,
};

/** 문항의 출처 — 지문 문항 은행 · 저장된 문제 세트 */
export type EnglishExamSheetSource = "bank" | "sets";
interface SheetFrame {
  title: string;
  options: PrintOptions;
  meta: PrintMeta;
  /** «시험 종류» — 없으면 «없음» */
  tag?: SheetTag;
  step: WorkspaceWorkflowStep;
}
export type EnglishExamSheetContent = SheetFrame &
  (
    | { source: "sets"; questions: EnglishBankQuestion[] }
    | { source: "bank"; questions: EnglishBankSheetQuestion[] }
  );
/** 저장본에서 읽은 것 — 은행 시험지의 문항은 아직 이름뿐이다 */
export type EnglishExamSheetStored = SheetFrame &
  (
    | { source: "sets"; questions: EnglishBankQuestion[] }
    | { source: "bank"; questions: EnglishBankSheetItem[] }
  );

export interface EnglishExamSheetSaved {
  revision: number;
  visibility: DocumentVisibility;
  sharedBranchId: string | null;
}

const record = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

export function englishExamSheetPayload(
  id: string,
  content: EnglishExamSheetContent,
): Record<string, unknown> {
  return {
    version: 1,
    id,
    builder:
      content.source === "bank"
        ? ENGLISH_BANK_SHEET_BUILDER
        : ENGLISH_EXAM_SHEET_BUILDER,
    title: content.title,
    problems:
      content.source === "bank"
        ? bankSheetSaved(content.questions)
        : content.questions,
    columns: content.options.columns === 1 ? 1 : 2,
    answers: content.options.showAnswers === true,
    printOptions: content.options,
    printMeta: content.meta,
    ...(content.tag ? { tag: content.tag } : {}),
    workflow: { source: "bank", step: content.step },
  };
}

/** 저장본을 읽는다 — 이 화면의 본문이 아니거나 문항 꼴이 틀리면 까닭을 던진다. 빠진 서식 칸은 기본값으로. */
export function readEnglishExamSheet(
  title: string,
  payload: Record<string, unknown>,
): EnglishExamSheetStored {
  const workflow = record(payload.workflow);
  const bank = payload.builder === ENGLISH_BANK_SHEET_BUILDER;
  if (
    (!bank && payload.builder !== ENGLISH_EXAM_SHEET_BUILDER) ||
    workflow.source !== "bank"
  )
    throw new Error(
      "시험지 만들기에서 만든 시험지가 아닙니다. 영어 문제 추출에서 열어 주세요.",
    );
  if (!Array.isArray(payload.problems))
    throw new Error("시험지의 문항 목록을 읽지 못했습니다.");
  const schema = bank ? englishBankSheetItemSchema : englishBankQuestionSchema;
  if (!payload.problems.every((item) => schema.safeParse(item).success))
    throw new Error("시험지의 문항 목록을 읽지 못했습니다.");
  const step =
    workflow.step === "scope" ||
    workflow.step === "review" ||
    workflow.step === "output"
      ? workflow.step
      : "review";
  const frame: SheetFrame = {
    title,
    options: {
      ...ENGLISH_EXAM_SHEET_DEFAULT.options,
      ...(record(payload.printOptions) as Partial<PrintOptions>),
    },
    meta: {
      ...ENGLISH_EXAM_SHEET_DEFAULT.meta,
      ...(record(payload.printMeta) as Partial<PrintMeta>),
    },
    tag: readSheetTag(payload.tag),
    step,
  };
  // 계약을 통과한 원래 값 그대로(읽기가 글자를 고치지 않는다)
  return bank
    ? {
        ...frame,
        source: "bank",
        questions: payload.problems as EnglishBankSheetItem[],
      }
    : {
        ...frame,
        source: "sets",
        questions: payload.problems as EnglishBankQuestion[],
      };
}

/** 시험지 만들기의 한 장을 계정에 쓰고 읽는다. */
export class EnglishExamSheetCloud {
  constructor(
    readonly scope: string,
    readonly client = new PrivateCloudClient(scope),
  ) {}

  async open(id: string): Promise<
    EnglishExamSheetSaved & {
      content: EnglishExamSheetContent;
    }
  > {
    const document = await this.client.get<"englishDraft">(id);
    if (document.kind !== "englishDraft")
      throw new Error(
        "영어 시험지가 아닙니다. 영어 내 시험지에서 열어 주세요.",
      );
    const stored = readEnglishExamSheet(document.title, document.payload);
    return {
      content:
        stored.source === "bank"
          ? { ...stored, questions: await openBankSheet(stored.questions) }
          : stored,
      revision: document.revision,
      visibility: document.visibility ?? "private",
      sharedBranchId: document.sharedBranchId ?? null,
    };
  }

  async save(
    id: string,
    content: EnglishExamSheetContent,
    revision: number | null,
    sharing?: DocumentSharing,
  ): Promise<EnglishExamSheetSaved> {
    const saved = await this.client.save(
      id,
      "englishDraft",
      content.title.trim() || ENGLISH_EXAM_SHEET_TITLE,
      englishExamSheetPayload(id, content),
      revision,
      sharing,
    );
    return {
      revision: saved.revision,
      visibility: saved.visibility ?? "private",
      sharedBranchId: saved.sharedBranchId ?? null,
    };
  }
}
