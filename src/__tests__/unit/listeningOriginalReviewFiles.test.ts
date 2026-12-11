// @vitest-environment node
/**
 * 원본 세트 검수 표지(review.json)의 `files` — 싣기가 세트 폴더에서 읽는 파일의 지문(리드 결정 · 세트 저장소 2차 검토 2F2).
 * 열쇠는 세트 폴더 기준 상대 경로(POSIX `/`) · 값은 소문자 hex sha256. `audio.mp3` 는 «이 세트를 실을 때 싣기가 읽는
 * 음원» — 원본은 세트 폴더 밖 원본 폴더의 음원 지문이다(복사하지 않는다).
 * 임시 폴더만 쓴다. 내용은 지어낸 바이트다.
 */
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { originalReviewFiles } from "@/lib/english/listening/originalReviewFiles";

const root = mkdtempSync(path.join(os.tmpdir(), "listening-review-files-"));
afterAll(() => rmSync(root, { recursive: true, force: true }));
const sha = (text: string) => createHash("sha256").update(text).digest("hex");

describe("검수 표지의 files", () => {
  it("세트 폴더의 파일(review.json 은 빼고) · 그림은 images/… · 음원은 audio.mp3 열쇠로 원본 음원 지문", () => {
    const folder = path.join(root, "set");
    mkdirSync(path.join(folder, "images"), { recursive: true });
    writeFileSync(path.join(folder, "set.json"), '{"items":[]}');
    writeFileSync(path.join(folder, "review.json"), "{}");
    writeFileSync(path.join(folder, "images", "q01-c1.png"), "그림 하나");
    writeFileSync(path.join(folder, "images", "q02-stem.png"), "그림 둘");
    const audio = path.join(root, "originals", "audio.mp3");
    mkdirSync(path.dirname(audio), { recursive: true });
    writeFileSync(audio, "소리");
    const files = originalReviewFiles(folder, audio);
    expect(files).toEqual({
      "audio.mp3": sha("소리"),
      "images/q01-c1.png": sha("그림 하나"),
      "images/q02-stem.png": sha("그림 둘"),
      "set.json": sha('{"items":[]}'),
    });
    expect(Object.keys(files)).toEqual(Object.keys(files).toSorted());
    for (const value of Object.values(files))
      expect(value).toMatch(/^[0-9a-f]{64}$/);
  });
  it("세트 폴더 안에 audio.mp3 가 있어도 열쇠는 싣기가 읽는 음원의 지문이다", () => {
    const folder = path.join(root, "set2");
    mkdirSync(folder, { recursive: true });
    writeFileSync(path.join(folder, "set.pending.json"), "{}");
    writeFileSync(path.join(folder, "audio.mp3"), "폴더 안 소리");
    const audio = path.join(root, "other.mp3");
    writeFileSync(audio, "싣기가 읽는 소리");
    expect(originalReviewFiles(folder, audio)).toEqual({
      "audio.mp3": sha("싣기가 읽는 소리"),
      "set.pending.json": sha("{}"),
    });
  });
});
