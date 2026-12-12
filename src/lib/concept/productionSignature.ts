import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import {
  PRODUCTION_MAX_BYTES,
  productionListSchema,
  signedProductionSchema,
  type SignedProduction,
  type ProductionList,
} from "@/contracts/conceptProduction.contract";
import { parseStrictJson } from "@/lib/textbook/strictJson";

const lifetime = 15 * 60 * 1000;
const sign = (payload: string, key: string) =>
  createHmac("sha256", key)
    .update("concept-production/v1\n")
    .update(payload, "utf8")
    .digest();
export function signProduction(
  input: ProductionList,
  key: string | undefined,
): SignedProduction {
  if (!key || Buffer.byteLength(key.trim()) < 32)
    throw new Error("제작 목록 서명 키를 확인하세요.");
  const payload = JSON.stringify(productionListSchema.parse(input));
  const document = { payload, signature: sign(payload, key).toString("hex") };
  if (Buffer.byteLength(JSON.stringify(document)) > PRODUCTION_MAX_BYTES - 64)
    throw new Error("제작 목록 파일이 너무 큽니다.");
  return document;
}
export function verifyProduction(
  value: unknown,
  key: string | undefined,
  now: Date,
): ProductionList | null {
  if (!key || Buffer.byteLength(key.trim()) < 32) return null;
  const parsed = signedProductionSchema.safeParse(value);
  if (!parsed.success) return null;
  const { payload, signature } = parsed.data;
  if (!timingSafeEqual(Buffer.from(signature, "hex"), sign(payload, key)))
    return null;
  try {
    const list = productionListSchema.parse(
      parseStrictJson(payload, { maxBytes: PRODUCTION_MAX_BYTES, maxDepth: 8 }),
    );
    const age = now.getTime() - Date.parse(list.generatedAt);
    return age >= -60_000 && age <= lifetime ? list : null;
  } catch {
    return null;
  }
}
export function digest(value: unknown) {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}
