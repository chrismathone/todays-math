/** Optional progress metadata. Missing legacy progress is deliberately unknown. */
export type WorkspaceWorkflowStep = "scope" | "review" | "output";
export type WorkspaceWorkflow = {
  source: "bank" | "extraction";
  step: WorkspaceWorkflowStep;
  sourceDocumentId?: string;
};
export type DocumentWorkflow = {
  source: WorkspaceWorkflow["source"] | "arithmetic";
  step: WorkspaceWorkflowStep | "import" | "order" | "crop";
  sourceDocumentId?: string;
  /** 영어 «시험지 만들기»가 지문 문항 은행에서 담았다 — 없으면 저장된 문제 세트 */
  englishBank?: true;
};

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function parseWorkspaceWorkflow(
  value: unknown,
): WorkspaceWorkflow | undefined {
  if (
    !record(value) ||
    (value.source !== "bank" && value.source !== "extraction") ||
    (value.step !== "scope" &&
      value.step !== "review" &&
      value.step !== "output")
  )
    return undefined;
  const sourceDocumentId =
    value.source === "extraction" &&
    typeof value.sourceDocumentId === "string" &&
    /^[A-Za-z0-9_-]{1,100}$/.test(value.sourceDocumentId)
      ? value.sourceDocumentId
      : undefined;
  return {
    source: value.source,
    step: value.step,
    ...(sourceDocumentId ? { sourceDocumentId } : {}),
  };
}

/** Works with either a full document or the server's bounded scalar projection. */
export function documentWorkflow(
  stored: string,
  payload: unknown,
): DocumentWorkflow | undefined {
  if (!record(payload)) return undefined;
  // 영어 자료(2026-12-08)는 수학 짝과 같은 꼴이다 — 진행 단계도 짝의 규칙으로 읽는다.
  const kind =
    stored === "englishDraft"
      ? "draft"
      : stored === "englishExtraction"
        ? "extraction"
        : stored;
  if (kind === "draft") {
    const workflow = parseWorkspaceWorkflow(payload.workflow);
    // 표지의 정본은 `englishBankSheet.contract.ts` 의 `ENGLISH_BANK_SHEET_BUILDER` — 이 계약은 영어를 부르지 않는다
    return workflow?.source === "bank" &&
      stored === "englishDraft" &&
      payload.builder === "englishBankExam"
      ? { ...workflow, englishBank: true }
      : workflow;
  }
  if (
    kind === "arithmeticSheet" &&
    record(payload.presentation) &&
    payload.presentation.version === 1
  ) {
    const step = payload.presentation.step;
    if (step === "scope" || step === "review" || step === "output")
      return { source: "arithmetic", step };
  }
  if (kind !== "extraction" || !record(payload.data)) return undefined;
  const step = payload.data.step;
  if (step === "upload") return { source: "extraction", step: "import" };
  if (
    step === "import" ||
    step === "order" ||
    step === "crop" ||
    step === "review"
  )
    return { source: "extraction", step };
  if (step === "export") return { source: "extraction", step: "output" };
  return undefined;
}
