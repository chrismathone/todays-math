import { z } from "zod";
import {
  textbookAcademyResponseSchema,
  type TextbookAcademyConfig,
} from "@/contracts/textbookAcademy.contract";
import {
  quickCreateCatalogSchema,
  quickCreateInputSchema,
  quickCreateResultSchema,
  quickCreateScopeSchema,
  type QuickCreateCatalog,
  type QuickCreateInput,
  type QuickCreateResult,
  type QuickCreateScope,
} from "@/contracts/textbookQuickCreate.contract";
import {
  quickCreatePreviewSchema,
  type QuickCreatePreview,
} from "@/contracts/textbookQuickCreatePreview.contract";

export type { QuickCreatePreview } from "@/contracts/textbookQuickCreatePreview.contract";
export type {
  QuickCreateCatalog,
  QuickCreateInput,
  QuickCreateResult,
  QuickCreateScope,
} from "@/contracts/textbookQuickCreate.contract";
export interface QuickCreateApi {
  listUnits(scope: QuickCreateScope): Promise<QuickCreateCatalog>;
  create(input: QuickCreateInput): Promise<QuickCreateResult>;
  /** 구성 확인의 크게 보기 — 첫 소단원의 마른 실행(저장하지 않는다). 없으면 화면이 크게 보기를 비워 둔다. */
  preview?(input: QuickCreateInput): Promise<QuickCreatePreview>;
  /** 이 계정이 지금 만들면 표지에 찍힐 학원 이름(지점관리 «교재 표지»). 없으면 안내 줄을 비워 둔다. */
  academy?(): Promise<TextbookAcademyConfig>;
}
export class QuickCreateApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
    this.name = "QuickCreateApiError";
  }
}
async function readResponse<T extends z.ZodType>(
  response: Response,
  schema: T,
  failure = "교재를 만들지 못했습니다.",
): Promise<z.output<T>> {
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new QuickCreateApiError(
      "교재 응답을 읽지 못했습니다.",
      response.status,
    );
  }
  if (!response.ok) {
    const error = (
      body as { error?: { message?: string; code?: string } } | null
    )?.error;
    throw new QuickCreateApiError(
      error?.message ?? failure,
      response.status,
      error?.code,
    );
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success)
    throw new QuickCreateApiError(
      "교재 응답 형식이 올바르지 않습니다.",
      response.status,
    );
  return parsed.data;
}
export const httpQuickCreateApi: QuickCreateApi = {
  async listUnits(scope) {
    const parsed = quickCreateScopeSchema.parse(scope);
    const query = new URLSearchParams({
      schoolLevel: parsed.schoolLevel,
      grade: String(parsed.grade),
      semester: String(parsed.semester),
    });
    return readResponse(
      await fetch(`/api/textbook/quick-create?${query}`, {
        credentials: "same-origin",
        cache: "no-store",
      }),
      quickCreateCatalogSchema,
    );
  },
  async create(input) {
    const body = quickCreateInputSchema.parse(input);
    return readResponse(
      await fetch("/api/textbook/quick-create", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
      quickCreateResultSchema,
    );
  },
  async preview(input) {
    const body = quickCreateInputSchema.parse(input);
    return readResponse(
      await fetch("/api/textbook/quick-create/preview", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
      quickCreatePreviewSchema,
      "구성 미리보기를 불러오지 못했습니다.",
    );
  },
  async academy() {
    return readResponse(
      await fetch("/api/textbook/academy", {
        credentials: "same-origin",
        cache: "no-store",
      }),
      z.strictObject({ data: textbookAcademyResponseSchema }),
      "표지 학원 이름을 불러오지 못했습니다.",
    ).then((body) => body.data);
  },
};
