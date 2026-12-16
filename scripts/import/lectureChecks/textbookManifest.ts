import { readFileSync, writeFileSync } from "node:fs";
import { isDirectScript } from "../isDirectScript";
import { requireApproval } from "./figures";
import { buildLectureBatch, parseReviews, type LectureBatch } from "./source";

/** 정본 재추출과 그림 재생성을 통과한 원천만 차시 코드로 찾는다. 발행 함수는 원천 전체 바이트를 대조한다. */
export function textbookManifest(batch: LectureBatch) {
  requireApproval(batch);
  const entries = batch.lectures.map(({ id, unitCode, rows, presentation }) => {
    const source = batch.sources.get(rows[0].source_file);
    if (!source || source.id !== id)
      throw new Error("원천 경로가 일치하지 않습니다.");
    return [
      unitCode,
      { id, sha256: source.digest, ...(presentation ? { presentation } : {}) },
    ] as const;
  });
  const manifest = Object.fromEntries(entries);
  if (Object.keys(manifest).length !== entries.length)
    throw new Error("중복된 강의 차시 코드입니다.");
  return manifest;
}

if (isDirectScript(import.meta.url)) {
  const reviews = parseReviews(
    JSON.parse(
      readFileSync(new URL("./reviews-20261213.json", import.meta.url), "utf8"),
    ),
  );
  const checked = textbookManifest(buildLectureBatch(reviews));
  writeFileSync(
    new URL("./textbook-manifest.json", import.meta.url),
    JSON.stringify(checked, null, 2) + "\n",
  );
}
