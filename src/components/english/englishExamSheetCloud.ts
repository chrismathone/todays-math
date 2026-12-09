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
 *  - `builder: "englishExam"` — 이 화면의 본문이라는 표지. 없거나 다르면 열지 않는다(«문제 추출» ④ 시험지가 들어오지 않는다).
 */
import type {
  DocumentSharing,
  DocumentVisibility,
} from "@/contracts/privateWorkspace.contract";
import {
  englishBankQuestionSchema,
  type EnglishBankQuestion,
} from "@/contracts/englishQuestionBank.contract";
import type { WorkspaceWorkflowStep } from "@/contracts/workspaceWorkflow.contract";
import { PrivateCloudClient } from "@/components/unified/privateCloudClient";
import {
  DEFAULT_PRINT_META,
  DEFAULT_PRINT_OPTIONS,
  type PrintMeta,
  type PrintOptions,
} from "@/components/unified/print/types";

export const ENGLISH_EXAM_SHEET_BUILDER = "englishExam";
export const ENGLISH_EXAM_SHEET_TITLE = "영어 시험지";

/** 이 화면의 기본 서식 — 수학 기본에 과목만 영어(지금 화면의 첫 값과 같다). */
export const ENGLISH_EXAM_SHEET_DEFAULT = {
  title: ENGLISH_EXAM_SHEET_TITLE,
  options: { ...DEFAULT_PRINT_OPTIONS } as PrintOptions,
  meta: { ...DEFAULT_PRINT_META, subject: "영어" } as PrintMeta,
};

export interface EnglishExamSheetContent {
  questions: EnglishBankQuestion[];
  title: string;
  options: PrintOptions;
  meta: PrintMeta;
  step: WorkspaceWorkflowStep;
}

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
    builder: ENGLISH_EXAM_SHEET_BUILDER,
    title: content.title,
    problems: content.questions,
    columns: content.options.columns === 1 ? 1 : 2,
    answers: content.options.showAnswers === true,
    printOptions: content.options,
    printMeta: content.meta,
    workflow: { source: "bank", step: content.step },
  };
}

/** 저장본을 읽는다 — 이 화면의 본문이 아니거나 문항 꼴이 틀리면 까닭을 던진다. 빠진 서식 칸은 기본값으로. */
export function readEnglishExamSheet(
  title: string,
  payload: Record<string, unknown>,
): EnglishExamSheetContent {
  const workflow = record(payload.workflow);
  if (
    payload.builder !== ENGLISH_EXAM_SHEET_BUILDER ||
    workflow.source !== "bank"
  )
    throw new Error(
      "시험지 만들기에서 만든 시험지가 아닙니다. 영어 문제 추출에서 열어 주세요.",
    );
  if (!Array.isArray(payload.problems))
    throw new Error("시험지의 문항 목록을 읽지 못했습니다.");
  const questions: EnglishBankQuestion[] = [];
  for (const item of payload.problems) {
    const parsed = englishBankQuestionSchema.safeParse(item);
    if (!parsed.success)
      throw new Error("시험지의 문항 목록을 읽지 못했습니다.");
    // 계약을 통과한 원래 값 그대로(읽기가 글자를 고치지 않는다)
    questions.push(item as EnglishBankQuestion);
  }
  const step =
    workflow.step === "scope" ||
    workflow.step === "review" ||
    workflow.step === "output"
      ? workflow.step
      : "review";
  return {
    questions,
    title,
    options: {
      ...ENGLISH_EXAM_SHEET_DEFAULT.options,
      ...(record(payload.printOptions) as Partial<PrintOptions>),
    },
    meta: {
      ...ENGLISH_EXAM_SHEET_DEFAULT.meta,
      ...(record(payload.printMeta) as Partial<PrintMeta>),
    },
    step,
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
    return {
      content: readEnglishExamSheet(document.title, document.payload),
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
