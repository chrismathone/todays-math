import type { TextbookExchange } from "@/contracts/textbookExchange.contract";
import type { TextbookLectureCheck } from "@/contracts/textbookLectureCheck.contract";
import { semanticFragmentAssetIds } from "./semanticAssets";

/** 첫 소단원 미리보기와 초안에서 같은 차시별 경고 문구를 쓴다. */
export function lectureJobWarning(section: string) {
  return `«${section}» 게시 강의의 일감이 확인 문제 원천과 달라 담지 않았습니다.`;
}

/** 학생 렌더러는 학생 지면이 참조하는 자산만 받는다. 같은 바이트의 다른 이름도 답이면 제외한다. */
export function studentRenderAssets(exchange: TextbookExchange) {
  if (!exchange.snapshots.some((s) => s.payload.lectureCheck))
    return exchange.assets;
  const allow = new Set<string>();
  const privateHashes = new Set<string>();
  for (const { payload } of exchange.snapshots) {
    for (const figure of payload.figures) allow.add(figure.assetId);
    for (const figure of lecturePrivateFigures(payload.lectureCheck))
      privateHashes.add(figure.sha256);
  }
  for (const unit of exchange.units)
    for (const section of unit.sections)
      for (const block of section.blocks) {
        if (block.kind === "image") allow.add(block.assetId);
        if (block.kind === "dialogue")
          for (const turn of block.turns) allow.add(turn.portraitAssetId);
        for (const id of semanticFragmentAssetIds(block.semantic))
          allow.add(id);
      }
  for (const concept of exchange.conceptIntegration?.concepts ?? [])
    for (const asset of concept.frozen?.assetHashes ?? [])
      allow.add(asset.assetId);
  return exchange.assets.filter(
    (asset) =>
      !privateHashes.has(asset.sha256) &&
      (allow.has(asset.assetId) || asset.mimeType.startsWith("font/")),
  );
}

/** 학생용 그림과 다른 경로로 보관하는 완성 답 그림과 교사용 겹침층. */
export function lecturePrivateFigures(check?: TextbookLectureCheck) {
  if (!check) return [];
  return check.teacherOverlay
    ? [...check.answerFigures, check.teacherOverlay]
    : check.answerFigures;
}

/** 묶음 첫 문제의 코드 한 개를 강의에 쓴다. 같은 영상이 처음 열리는 개념만 거둔다. */
export function lectureQrPolicy(exchange: TextbookExchange) {
  const checks = new Map(
    exchange.snapshots.map((s) => [s.snapshotId, s.payload.lectureCheck]),
  );
  const skipItems = new Set<string>();
  const skipConcepts = new Set<string>();
  const videos = new Map<string, Set<string>>();
  for (const item of exchange.items) {
    const check = checks.get(item.snapshotId);
    if (!check) continue;
    if (check.ordinal !== 1) skipItems.add(item.itemId);
    const ids = videos.get(item.unitKey) ?? new Set<string>();
    ids.add(check.video.conceptLectureId);
    videos.set(item.unitKey, ids);
  }
  for (const unit of exchange.units) {
    const ids = videos.get(unit.unitKey);
    if (!ids) continue;
    const first = new Set<string>();
    for (const { conceptKey, lectureId } of unit.conceptLectureRefs) {
      if (!first.has(conceptKey) && ids.has(lectureId))
        skipConcepts.add(conceptKey);
      first.add(conceptKey);
    }
  }
  return { skipItems, skipConcepts };
}
