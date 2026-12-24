/**
 * 다섯 과목에서 막혔던 1,743행을 대신하는 명부. 행은 두 가지다.
 *
 *   그대로  저장된 행을 고치지 않고 연다. 본문을 싣지 않고 지문만 싣는다(`../open/manifest.ts` 와 같다).
 *   새 행   고친 판의 행을 넣는다. 본문 · 메타데이터 · 묶음 열쇠를 싣는다. 막힌 옛 행은 승인하지 않은 채 남는다.
 */
import type { ProblemMetadata } from "../../../../src/contracts/problemMetadata.contract";
import { FIVE_REVISION_BOOK } from "../../../../src/lib/high/gapRevision/five/shared";
import { HIGH_GAP_BOOK } from "../../../../src/lib/high/gap/shared";
import { stableId } from "../../bank/double/keys";
import type { Body } from "../adoption/manifest";
import {
  digestOf,
  openFaults,
  OPEN_VERSION,
  type OpenRow,
} from "../open/manifest";

export const FIVE_VERSION = "high-gap-five-v1";
export const FIVE_PATH = "scripts/qa/reports/high-gap-five/manifest.json.gz";

export type FiveBody = Body & { chapter: string };
export type KeptRow = OpenRow & { action: "그대로" };
export type NewRow = OpenRow & {
  action: "새 행";
  id: string;
  /** 같은 발문의 두 형식을 잇는 열쇠. 한 형식만 있으면 null 이다. */
  groupKey: string | null;
  actualFormatDigest: string;
  body: FiveBody;
  metadata: ProblemMetadata;
};
export type FiveRow = KeptRow | NewRow;
export type FiveManifest = {
  version: typeof FIVE_VERSION;
  formatVersion: string;
  rows: FiveRow[];
};

export const isNew = (r: FiveRow): r is NewRow => r.action === "새 행";

/** 명부 안의 앞뒤가 맞는가. DB 도 생성 코드도 부르지 않는다. */
export function fiveFaults(m: FiveManifest): string[] {
  const out = openFaults({
    version: OPEN_VERSION,
    formatVersion: m.formatVersion,
    rows: m.rows,
  });
  if (m.version !== FIVE_VERSION) out.push("명부의 판이 다르다");
  const pairs = new Set<string>();
  for (const r of m.rows) {
    const book = isNew(r) ? FIVE_REVISION_BOOK : HIGH_GAP_BOOK;
    if (!r.familyKey.startsWith(`high:${book}|`))
      out.push(`${r.externalId}: ${r.action}의 묶음 이름이 아니다`);
    if (!isNew(r)) {
      if ("body" in r) out.push(`${r.externalId}: 그대로 여는 행에 글이 있다`);
      continue;
    }
    const b = r.body;
    if (r.id !== stableId(r.externalId)) out.push(`${r.externalId}: 문항 ID`);
    for (const key of [
      "externalId",
      "familyKey",
      "unitId",
      "grade",
      "difficulty",
      "questionType",
    ] as const)
      if (b[key] !== r[key]) out.push(`${r.externalId}: 본문의 ${key}`);
    if (
      digestOf({
        ...b,
        actualFormat: r.actualFormat,
        actualFormatDigest: r.actualFormatDigest,
        metadata: r.metadata,
      }) !== r.rowDigest
    )
      out.push(`${r.externalId}: 행 지문이 본문과 다르다`);
    if (r.groupKey) {
      const pair = `${r.groupKey}|${r.questionType}`;
      if (pairs.has(pair)) out.push(`${r.externalId}: 묶음과 형식 겹침`);
      pairs.add(pair);
    }
    // 오답의 까닭은 «③ $값$ 까닭». 보기에 있는 그 자리 · 그 값이어야 하고 정답이면 안 된다.
    const choices = b.content.split("\n");
    for (const mark of r.metadata.details.distractorMarks ?? [])
      if (
        mark[0] === b.answer ||
        !choices.some((c) => /^[①②③④⑤]/.test(c) && mark.startsWith(`${c} `))
      )
        out.push(`${r.externalId}: 오답의 까닭이 보기와 다르다`);
  }
  return out;
}
