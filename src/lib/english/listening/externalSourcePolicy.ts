import { ENGLISH_GRADES } from "@/contracts/english.contract";
import {
  LISTENING_D166_PROVIDER,
  LISTENING_D166_ROUND_MONTHS,
  LISTENING_D166_YEARS,
  LISTENING_SOURCE_APPROVAL_D166,
} from "@/contracts/englishListeningSource.contract";

/** Retired assessment provenance only; filenames, uploads and authored text are not evidence. */
export const RETIRED_LISTENING_ASSESSMENT_KINDS = [
  "national_listening",
  "mock_exam",
] as const;
export const RETIRED_LISTENING_PROVIDERS = [
  "ebs",
  "ebs 중학",
  "ebsi",
  "시·도교육청",
] as const;
/** Catalog assessment IDs and the separately imported September mock assessment. */
export const RETIRED_LISTENING_SOURCE_ID_PATTERN =
  "^(ebs-middle|ebsi-high)-[123]-[0-9]{4}-([12]|09-mock)$";
/**
 * D-166(원장님 2026-12-10)으로 다시 들이는 원본의 출처 ID — `d166-{해}-{middle|high}{학년}-{회차}`.
 * 10-06 에 지운 옛 ID(`RETIRED_LISTENING_SOURCE_ID_PATTERN`)는 승인 기록이 있어도 막힌다.
 */
export const D166_LISTENING_SOURCE_ID_PATTERN =
  "^d166-(2025|2026)-(middle|high)[123]-[12]$";
const sourceId = new RegExp(RETIRED_LISTENING_SOURCE_ID_PATTERN);
const d166SourceId = new RegExp(D166_LISTENING_SOURCE_ID_PATTERN);
const record = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
/**
 * JS `trim()` 이 지우는 글자 전부(ECMAScript 공백 · 줄 끝) — SQL 은 `btrim(값, 이 글자들)` 로 같게 지운다.
 * main 부터 TS 는 탭 · NBSP 까지, SQL `btrim(값)` 은 빈칸만 지워 «\tEBS» 에서 둘이 갈렸다(검토 S6).
 */
export const LISTENING_TRIM_CHARACTERS =
  "\t\n\v\f\r \u00a0\u1680\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u2028\u2029\u202f\u205f\u3000\ufeff";
const retiredKind = (value: unknown) =>
  RETIRED_LISTENING_ASSESSMENT_KINDS.some((kind) => kind === value);
const retiredProvider = (value: unknown) =>
  typeof value === "string" &&
  RETIRED_LISTENING_PROVIDERS.some(
    (provider) => provider === value.trim().toLowerCase(),
  );
const absent = (value: unknown) => value === undefined || value === null;

/** 승인 기록은 글자 그대로 D-166 의 세 값이어야 한다 — 칸이 더 있거나 모자라도 아니다. */
function d166Approval(value: unknown): boolean {
  const approval = record(value);
  if (!approval) return false;
  const expected = Object.entries(LISTENING_SOURCE_APPROVAL_D166);
  return (
    Object.keys(approval).length === expected.length &&
    expected.every(([key, text]) => approval[key] === text)
  );
}

/**
 * D-166 범위 안의 출처 한 줄인가 — 문서의 `source`(학년은 문서의 `level`)이든 문항의 `metadata` 든 같은 규칙.
 * 🔴 `availableListeningDocument`(SQL)와 한 글자씩 같은 판정이어야 한다 — 시험이 둘을 같은 표로 견준다.
 */
function d166Approved(metadata: Record<string, unknown>): boolean {
  const kinds = [metadata.kind, metadata.assessmentKind].filter(
    (value) => !absent(value),
  );
  const round = metadata.round;
  const months: readonly number[] | undefined =
    round === 1 || round === 2 ? LISTENING_D166_ROUND_MONTHS[round] : undefined;
  return (
    d166Approval(metadata.approval) &&
    kinds.length > 0 &&
    kinds.every((kind) => kind === "national_listening") &&
    metadata.provider === LISTENING_D166_PROVIDER &&
    LISTENING_D166_YEARS.some((year) => year === metadata.year) &&
    months !== undefined &&
    (absent(metadata.month) ||
      months.some((month) => month === metadata.month)) &&
    ENGLISH_GRADES.some((grade) => grade === metadata.level) &&
    (absent(metadata.sourceRecordId) ||
      (typeof metadata.sourceRecordId === "string" &&
        d166SourceId.test(metadata.sourceRecordId)))
  );
}

function retiredMetadata(value: unknown): boolean {
  const metadata = record(value);
  if (!metadata) return false;
  // 10-06 에 지운 옛 ID 는 어떤 기록으로도 풀지 않는다.
  if (
    typeof metadata.sourceRecordId === "string" &&
    sourceId.test(metadata.sourceRecordId)
  )
    return true;
  return (
    (retiredKind(metadata.kind) ||
      retiredKind(metadata.assessmentKind) ||
      retiredProvider(metadata.provider)) &&
    !d166Approved(metadata)
  );
}

/** A single externally sourced question retires its assembled set, including shared audio. */
export function isKnownExternalListeningDocument(value: unknown): boolean {
  const document = record(value);
  if (!document) return false;
  const source = record(document.source);
  // 문서 출처의 학년은 문서의 `level` 이다(출처 칸에는 학년이 없다).
  if (source && retiredMetadata({ ...source, level: document.level }))
    return true;
  return Boolean(
    Array.isArray(document.groups) &&
    document.groups.some((value) => {
      const group = record(value);
      return (
        Array.isArray(group?.questions) &&
        group.questions.some((question) =>
          retiredMetadata(record(question)?.metadata),
        )
      );
    }),
  );
}
