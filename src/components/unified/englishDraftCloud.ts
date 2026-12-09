/**
 * 오늘 영어 «문제 추출» ④ 시험지의 계정 저장(2026-12-08 원장님 승인 «영어 작업도 계정에»).
 *
 * 수학 «시험지»(`draft`)와 같은 꼴의 영어 자료(`englishDraft`)다 — `problems` · `removed` · `printOptions` · `printMeta` ·
 * `workflow`(이 시험지의 문항을 담은 영어 작업). 그래서 내 시험지의 정보 창 · 진행 단계 · 문항 수가 수학과 같은 규칙으로 읽는다.
 *  - 크롭 그림(data URL)은 수학처럼 자산으로 따로 올리고 본문에는 주소만 둔다(`PrivateCloudClient.externalize`).
 *  - 영어 자료가 아니면 열지 않는다 — 수학 시험지가 영어 ④ 에 들어오지 않고, 그 반대도 없다(종류가 다르다).
 *
 * 영어 모듈을 부르지 않는다 — 셸(`useEnglishExtractCart`)이 이 파일을 부른다.
 */
import type {
  DocumentSharing,
  DocumentVisibility,
} from "@/contracts/privateWorkspace.contract";
import { PrivateCloudClient } from "./privateCloudClient";
import {
  DEFAULT_PRINT_META,
  DEFAULT_PRINT_OPTIONS,
  type PrintMeta,
  type PrintOptions,
} from "./print/types";
import type { StudioCartRemoval } from "./studioCart";
import type { StudioProblem } from "./types";

/** ④ 의 제목 · 서식 · 시험지 정보 — 셸이 갖고 있어 작업실을 오가도 남는다. */
export interface EnglishExtractPrint {
  title: string;
  options: PrintOptions;
  meta: PrintMeta;
}

export const ENGLISH_EXTRACT_PRINT_DEFAULT: EnglishExtractPrint = {
  title: "영어 시험지",
  // 정답 · 해설지는 원장님이 켠다(수학 ④ 기본과 같다) — 해설을 만든 문항이 있을 때만 칸이 선다
  options: { ...DEFAULT_PRINT_OPTIONS, showAnswers: false },
  meta: { ...DEFAULT_PRINT_META, subject: "영어" },
};

/** 계정에 두는 영어 ④ 한 장 — 담은 목록 · 뺀 기억 · 제목 · 서식 · 이 문항을 담은 영어 작업. */
export interface EnglishDraftContent {
  picked: StudioProblem[];
  removed: StudioCartRemoval[];
  title: string;
  options: PrintOptions;
  meta: PrintMeta;
  /** 이 시험지의 문항을 담은 영어 작업(`englishExtraction`) — 수학 시험지의 `workflow.sourceDocumentId` 와 같다. */
  sourceDocumentId?: string;
}

export interface EnglishDraftSaved {
  revision: number;
  visibility: DocumentVisibility;
  sharedBranchId: string | null;
}

const record = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

/** 수학 시험지와 같은 칸 이름 — 정보 창(`libraryDocumentInfo`) · 진행 단계(`documentWorkflow`)가 그대로 읽는다. */
export function englishDraftPayload(
  id: string,
  content: EnglishDraftContent,
): Record<string, unknown> {
  return {
    version: 1,
    id,
    title: content.title,
    problems: content.picked,
    removed: content.removed,
    columns: content.options.columns === 1 ? 1 : 2,
    // 수학 시험지와 같은 칸 — «정답 · 해설지 포함»(2026-12-08 해설 생성 전에는 늘 false 였다)
    answers: content.options.showAnswers === true,
    printOptions: content.options,
    printMeta: content.meta,
    workflow: {
      source: "extraction",
      step: "output",
      ...(content.sourceDocumentId
        ? { sourceDocumentId: content.sourceDocumentId }
        : {}),
    },
  };
}

/** 저장본을 읽는다 — 빠진 서식 칸은 영어 ④ 기본값으로(옛 저장본 · 다음 판의 칸이 없어도 연다). */
export function readEnglishDraft(
  title: string,
  payload: Record<string, unknown>,
): EnglishDraftContent {
  // 영어 «시험지 만들기»의 시험지(2026-12-09 — 같은 종류 · `builder: "englishExam"`)는 그 화면이 연다 — ④ 에 들이지 않는다
  if (payload.builder === "englishExam")
    throw new Error(
      "시험지 만들기에서 만든 시험지입니다. 영어 내 시험지에서 다시 열어 주세요.",
    );
  if (!Array.isArray(payload.problems))
    throw new Error("영어 시험지의 문항 목록을 읽지 못했습니다.");
  const workflow = record(payload.workflow);
  const source =
    typeof workflow.sourceDocumentId === "string" &&
    /^[A-Za-z0-9_-]{1,100}$/.test(workflow.sourceDocumentId)
      ? workflow.sourceDocumentId
      : undefined;
  return {
    picked: payload.problems as StudioProblem[],
    removed: Array.isArray(payload.removed)
      ? (payload.removed as StudioCartRemoval[])
      : [],
    title,
    options: {
      ...ENGLISH_EXTRACT_PRINT_DEFAULT.options,
      // 저장한 «정답 · 해설지 포함»을 그대로 연다(2026-12-08 해설 생성 — 해설이 없는 지면은 정답 쪽을 만들지 않는다)
      ...(record(payload.printOptions) as Partial<PrintOptions>),
    },
    meta: {
      ...ENGLISH_EXTRACT_PRINT_DEFAULT.meta,
      ...(record(payload.printMeta) as Partial<PrintMeta>),
    },
    ...(source ? { sourceDocumentId: source } : {}),
  };
}

/** 영어 ④ 한 장을 계정에 쓰고 읽는다. 같은 클라이언트가 열고 저장해야 내려받은 그림을 다시 올리지 않는다. */
export class EnglishDraftCloud {
  constructor(
    readonly scope: string,
    readonly client = new PrivateCloudClient(scope),
  ) {}

  async open(id: string): Promise<
    EnglishDraftSaved & {
      content: EnglishDraftContent;
    }
  > {
    const document = await this.client.get<"englishDraft">(id);
    if (document.kind !== "englishDraft")
      throw new Error(
        "영어 시험지가 아닙니다. 영어 내 시험지에서 열어 주세요.",
      );
    const content = readEnglishDraft(
      document.title,
      await this.client.materialize(document.payload),
    );
    return {
      content,
      revision: document.revision,
      visibility: document.visibility ?? "private",
      sharedBranchId: document.sharedBranchId ?? null,
    };
  }

  async save(
    id: string,
    content: EnglishDraftContent,
    revision: number | null,
    sharing?: DocumentSharing,
  ): Promise<EnglishDraftSaved> {
    const payload = await this.client.externalize(
      englishDraftPayload(id, content),
    );
    const saved = await this.client.save(
      id,
      "englishDraft",
      content.title,
      payload,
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
