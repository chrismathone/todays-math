/**
 * 공통수학1 밖 다섯 과목의 고등 보강 문항 가운데 «그대로 열 것»의 명부. 본문은 싣지 않고 지문만 싣는다.
 *
 * 공통수학1 회복 명부와 다른 점: 개념표(`HIGH_CONCEPTS`)가 공통수학1에만 있어 개념 연결을 요구하지 않는다.
 * 행은 고치지 않는다. 적재한 그대로의 글 · 그림 · 메타데이터에 «실제 형식»만 채워 승인한다.
 */
import type { Difficulty } from "../../../../src/contracts/difficulty";
import {
  highFamilyKey,
  parseHighExternalId,
} from "../../../../src/lib/high/loadKey";
import type { HighEngineEntry } from "../../../../src/lib/problem/engineProvenance";
import {
  FORMATS,
  rowDigest,
  type Stored,
} from "../../high-items/adoption/manifest";

export const OPEN_VERSION = "high-gap-open-v1";
export const OPEN_PATH = "scripts/qa/reports/high-gap-open/manifest.json.gz";
export const GRADES = [
  "공통수학2",
  "대수",
  "미적분1",
  "확률과 통계",
  "기하",
] as const;

export type OpenRow = {
  externalId: string;
  familyKey: string;
  unitId: string;
  grade: string;
  difficulty: Difficulty;
  questionType: "객관식" | "단답형";
  actualFormat: string;
  /** 형식을 채운 뒤의 행 전체(글 · 그림 · 형식 · 메타데이터)의 지문 */
  rowDigest: string;
};
export type OpenManifest = {
  version: typeof OPEN_VERSION;
  /** 형식을 판정한 규칙의 판. 운영이 쓰는 판과 같아야 형식을 채운다. */
  formatVersion: string;
  rows: OpenRow[];
};

export const digestOf = (r: Stored) => rowDigest(r, OPEN_VERSION);

export const openEntry = (r: OpenRow): HighEngineEntry => ({
  externalId: r.externalId,
  familyKey: r.familyKey,
  unitId: r.unitId,
  difficulty: r.difficulty,
  questionType: r.questionType,
});

/** 명부 안의 앞뒤가 맞는가. DB 도 생성 코드도 부르지 않는다. */
export function openFaults(
  m: OpenManifest,
  grades: readonly string[] = GRADES,
): string[] {
  const out: string[] = [];
  if (m.version !== OPEN_VERSION) out.push("명부의 판이 다르다");
  if (!m.rows.length) out.push("빈 명부");
  if (new Set(m.rows.map((r) => r.externalId)).size !== m.rows.length)
    out.push("외부 ID 중복");
  for (const r of m.rows) {
    const at = parseHighExternalId(r.externalId);
    if (
      !at ||
      !at.typeKey.startsWith("high-gap-") ||
      highFamilyKey(at.typeKey) !== r.familyKey ||
      at.questionType !== r.questionType
    )
      out.push(`${r.externalId}: 열쇠와 다르다`);
    if (!grades.includes(r.grade))
      out.push(`${r.externalId}: 여는 과목이 아니다`);
    if (r.actualFormat !== FORMATS[r.questionType])
      out.push(`${r.externalId}: 실제 형식`);
    if (!/^[0-9a-f]{64}$/.test(r.rowDigest))
      out.push(`${r.externalId}: 행 지문`);
  }
  return out;
}
