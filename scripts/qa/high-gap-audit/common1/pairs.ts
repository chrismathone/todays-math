import { parseHighExternalId } from "../../../../src/lib/high/loadKey";
import {
  proveQuestionPair,
  type QuestionPairRow,
} from "../../../../src/lib/problem/questionPairProof";
import type { replayStored } from "../adoption/stored";

/** 같은 발문의 두 형식이 짝임을 엔진 출력만으로 증명한다. 이 열쇠도 형식 지문에 들어간다. */
export function pairedRows(
  made: Awaited<ReturnType<typeof replayStored>>,
  ids: ReadonlyMap<string, string>,
) {
  const pairs = new Map<string, QuestionPairRow[]>();
  for (const row of made.values()) {
    const at = parseHighExternalId(row.externalId)!;
    const key = JSON.stringify([at.typeKey, at.seed, at.variant]);
    const pair = pairs.get(key) ?? [];
    pair.push({
      ...row,
      id: ids.get(row.externalId)!,
      source: "manual",
      originProblemId: null,
      sourceMaterialId: null,
      figureUrls: [],
      figureDims: [],
      figureSourceMm: [],
      choiceFigureIndex: [],
      figureSource: row.figureSvg ? "engine" : null,
    });
    pairs.set(key, pair);
  }
  return [...pairs.values()].flatMap((pair) => {
    const proof = proveQuestionPair(pair);
    if (!proof.ok)
      throw new Error(`${pair[0]!.externalId}: 짝 증명 실패 — ${proof.reason}`);
    return pair.map((r) => ({
      ...made.get(r.externalId!)!,
      id: r.id,
      groupKey: proof.key,
    }));
  });
}
