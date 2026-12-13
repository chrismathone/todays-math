import "server-only";
import {
  productionReceiptSchema,
  PRODUCTION_MAX_BYTES,
} from "@/contracts/conceptProduction.contract";
import { jsonError, jsonOk } from "@/lib/apiResponse";
import { readStrictJson, StrictJsonError } from "@/lib/textbook/strictJson";
import { receiveProduction } from "./productionService";

export async function readProductionBody(request: Request) {
  try {
    const data = await readStrictJson(request, {
      maxBytes: PRODUCTION_MAX_BYTES,
      maxDepth: 8,
    });
    return { data };
  } catch (error) {
    // 파서가 문자열로 바꾸기 전에 센 실제 바이트 위치다. 다른 형식 오류와 서명 오류는 구분한다.
    if (error instanceof StrictJsonError && error.offset > PRODUCTION_MAX_BYTES)
      return {
        response: jsonError(
          "PAYLOAD_TOO_LARGE",
          "제작 목록 본문이 1MiB를 넘습니다.",
          413,
        ),
      };
    return { response: invalidProductionBody() };
  }
}
export function invalidProductionBody() {
  return jsonError(
    "VALIDATION_ERROR",
    "제작 목록이나 선택 내용을 확인하세요.",
    400,
  );
}
export async function acceptProduction(document: unknown) {
  const result = await receiveProduction(document, new Date());
  if (!result.ok) return jsonError(result.code, result.message, result.status);
  return jsonOk(productionReceiptSchema, { data: result.data });
}
