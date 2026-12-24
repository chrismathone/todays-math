/** 은행 지문의 번호와 내용의 지문(sha256) — 싣는 도구와 표 읽기가 같이 쓴다. */
import { createHash } from "node:crypto";

import { canonicalJson } from "../listening/practice/setStore";
import { bankPassageKey, type ReadingBankUnit } from "./unit";

const sha256 = (text: string) =>
  createHash("sha256").update(text).digest("hex");

/** 이름이 같으면 늘 같은 번호 — 두 번 실어도 하나다. 판(버전)은 내용이 다를 때 오른다 */
export function readingUnitId(name: string): string {
  const hex = sha256(`english-reading-bank:${name}`);
  const variant = ((parseInt(hex[16]!, 16) & 0x3) | 0x8).toString(16);
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    `8${hex.slice(13, 16)}`,
    `${variant}${hex.slice(17, 20)}`,
    hex.slice(20, 32),
  ].join("-");
}

export const readingUnitSha256 = (unit: ReadingBankUnit) =>
  sha256(canonicalJson(unit));

/** 같은 글인가 — 표시를 원문으로 되돌린 글의 지문 */
export const readingPassageSha256 = (unit: Pick<ReadingBankUnit, "draft">) =>
  sha256(bankPassageKey(unit));

/** 문항의 내용 — 바뀌면 분류를 다시 한다 */
export const readingContentSha256 = (value: unknown) =>
  sha256(canonicalJson(value));
