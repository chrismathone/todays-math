/** 저장된 보강 행이 처음 엔진이 지금 만드는 행과 글자까지 같은가. 다른 칸의 이름을 낸다. */
import type { ProblemMetadata } from "../../../../src/contracts/problemMetadata.contract";
import { stableJson } from "../../../import/protected-question-maintenance";
import type { Body } from "../adoption/manifest";

export type ExtractRow = Record<string, unknown> & {
  id: string;
  externalId: string;
  questionGroupKey: string | null;
  metadata: Record<string, unknown> | null;
};
/** `../extract.ts` 의 출력 */
export type Extract = {
  grade: string;
  units: { id: string; chapter: string; section: string }[];
  rows: ExtractRow[];
  others: { externalId: string | null; section: string; content: string }[];
};

const FIELDS = [
  "familyKey",
  "unitId",
  "grade",
  "chapter",
  "section",
  "difficulty",
  "problemType",
  "questionType",
  "content",
  "answer",
  "solution",
  "figureSvg",
] as const;

export function storedFaults(
  made: Body & { chapter: string; metadata: ProblemMetadata },
  stored: ExtractRow,
): string[] {
  const out: string[] = FIELDS.filter((key) => made[key] !== stored[key]);
  const { metadata: a } = made;
  const b = stored.metadata;
  if (
    stableJson(
      JSON.parse(
        JSON.stringify([
          a.schemaVersion,
          a.contentDomain,
          a.abilityDomain,
          a.typeKey,
          a.provenance,
          a.details,
        ]),
      ),
    ) !==
    stableJson([
      b?.schema_version ?? null,
      b?.content_domain ?? null,
      b?.ability_domain ?? null,
      b?.type_key ?? null,
      b?.provenance ?? null,
      b?.details ?? null,
    ])
  )
    out.push("메타데이터");
  return out;
}
