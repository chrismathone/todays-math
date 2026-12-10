/**
 * 원본 연습 세트(D-166) 검수 표지(`review.json`)의 `files` — 싣기가 세트 폴더에서 읽는 파일의 지문.
 *
 * 리드 결정(세트 저장소 2차 검토 2F2 · 2026-12-11): 열쇠는 세트 폴더 기준 상대 경로(POSIX `/`), 값은 소문자 hex sha256.
 * 싣기는 자기가 읽는 파일만 견주고 남는 열쇠는 무시한다. `audio.mp3` 의 뜻은 «이 세트를 실을 때 싣기가 읽는 음원» —
 * 원본은 세트 폴더 밖 `listening-originals/{학년}/{해-회}/audio.mp3` 의 지문이다(복사하지 않는다 · 리드 답 2026-12-11).
 * 표지 자신(`review.json`)은 넣지 않는다. 만드는 도구가 세트를 쓸 때마다 새로 쓴다.
 */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const sha256 = (file: string) =>
  createHash("sha256").update(readFileSync(file)).digest("hex");

function filesUnder(folder: string, prefix = ""): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory())
      return filesUnder(path.join(folder, entry.name), relative);
    return entry.isFile() ? [relative] : [];
  });
}

export function originalReviewFiles(
  folder: string,
  audioPath: string,
): Record<string, string> {
  const files: Record<string, string> = { "audio.mp3": sha256(audioPath) };
  for (const relative of filesUnder(folder))
    if (relative !== "review.json" && relative !== "audio.mp3")
      files[relative] = sha256(path.join(folder, ...relative.split("/")));
  return Object.fromEntries(
    Object.entries(files).toSorted(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  );
}
