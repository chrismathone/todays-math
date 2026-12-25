/**
 * 은행 시험지 API — `/api/english/questions/bank/{scopes|candidates|compose|resolve}`(계약 `englishBankSheet.contract.ts`).
 *
 * 교사만 부른다. 문제 보관함 메뉴(`english-library`)가 있어야 한다 — 관문은 `englishRouteAllowed`.
 */
import "server-only";
import type { z } from "zod";

import {
  ENGLISH_BANK_SHEET_BODY_MAX_BYTES,
  englishBankSheetCandidatesSchema,
  englishBankSheetComposeSchema,
  englishBankSheetItemsResponseSchema,
  englishBankSheetResolveSchema,
  englishBankSheetScopesQuerySchema,
  englishBankSheetScopesResponseSchema,
  type EnglishBankSheetItems,
} from "@/contracts/englishBankSheet.contract";
import { jsonError, validationError } from "@/lib/apiResponse";

import { bankJsonResponse } from "../bankJsonResponse";
import { practiceDatabase } from "../listening/practice/runtime.server";
import { PracticeUnavailableError } from "../listening/practice/store";
import {
  EnglishQuestionBankError,
  questionBankErrorResponse,
  readQuestionBankBody,
} from "../questionBank";
import { requireEnglishSession } from "../routeSupport";
import {
  BankSheetMissing,
  composeBankSheetItems,
  countBankSheetScopes,
  listBankSheetCandidates,
  resolveBankSheetItems,
} from "./sheetStore";

async function answer(run: () => Promise<Response>): Promise<Response> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof PracticeUnavailableError)
      return jsonError(
        "INTERNAL_ERROR",
        "지문 문항 은행이 아직 준비되지 않았습니다. DB 적용 후 다시 이용해 주세요.",
        503,
      );
    if (error instanceof BankSheetMissing)
      return jsonError("NOT_FOUND", error.message, 404);
    if (error instanceof EnglishQuestionBankError)
      return questionBankErrorResponse(error);
    throw error;
  }
}

export async function getBankSheetScopes(request: Request): Promise<Response> {
  const gate = await requireEnglishSession(request);
  if (gate.response) return gate.response;
  const params = new URL(request.url).searchParams;
  const query = englishBankSheetScopesQuerySchema.safeParse({
    recent: params.get("recent") === "1",
    sheetId: params.get("sheetId"),
  });
  if (!query.success) return validationError(query.error);
  return answer(async () =>
    bankJsonResponse(englishBankSheetScopesResponseSchema, {
      data: {
        items: await countBankSheetScopes(
          practiceDatabase,
          gate.session.id,
          query.data,
        ),
      },
    }),
  );
}

const post =
  <S extends z.ZodType>(
    schema: S,
    run: (
      input: z.output<S>,
      viewerId: string,
    ) => Promise<EnglishBankSheetItems>,
  ) =>
  async (request: Request): Promise<Response> => {
    const gate = await requireEnglishSession(request, { mutation: true });
    if (gate.response) return gate.response;
    return answer(async () => {
      const input = schema.safeParse(
        await readQuestionBankBody(request, ENGLISH_BANK_SHEET_BODY_MAX_BYTES),
      );
      if (!input.success) return validationError(input.error);
      return bankJsonResponse(englishBankSheetItemsResponseSchema, {
        data: await run(input.data, gate.session.id),
      });
    });
  };

export const postBankSheetCandidates = post(
  englishBankSheetCandidatesSchema,
  (input, viewerId) =>
    listBankSheetCandidates(practiceDatabase, viewerId, input),
);
export const postBankSheetCompose = post(
  englishBankSheetComposeSchema,
  (input, viewerId) => composeBankSheetItems(practiceDatabase, viewerId, input),
);
export const postBankSheetResolve = post(
  englishBankSheetResolveSchema,
  (input) => resolveBankSheetItems(practiceDatabase, input),
);
