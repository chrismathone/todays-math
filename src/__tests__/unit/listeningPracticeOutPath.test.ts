// @vitest-environment node
/**
 * 듣기평가 연습 수동 도구의 `--out` 문지기(검토 R3) — 결과에는 원본 대본 · 발문 · 정답이 들어 있어 저장소 안에 쓰면
 * `git add .` 한 번에 원본이 실린다. 원본 폴더 안이면 원본(음원 · PDF)을 덮어쓴다. 둘 다 쓰기 전에 거절한다.
 * 임시 폴더만 쓴다 — 저장소 · 원본 폴더를 건드리지 않는다.
 */
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import {
  checkedOutPath,
  listeningRepoRoots,
} from "../../../scripts/listening-practice/outPath.mts";

const sandbox = mkdtempSync(path.join(os.tmpdir(), "listening-out-"));
const repo = path.join(sandbox, "repo");
const originals = path.join(
  sandbox,
  "data",
  "listening-originals",
  "중2",
  "2026-2",
);
const work = path.join(sandbox, "data", "listening-practice-work");
mkdirSync(path.join(repo, "docs"), { recursive: true });
mkdirSync(originals, { recursive: true });
mkdirSync(work, { recursive: true });
writeFileSync(path.join(originals, "audio.mp3"), "원본");
symlinkSync(path.join(repo, "docs"), path.join(work, "link-into-repo"));
afterAll(() => rmSync(sandbox, { recursive: true, force: true }));

describe("수동 도구의 --out", () => {
  const check = (target: string) =>
    checkedOutPath(target, { repoRoots: [repo] });
  it("저장소 밖 작업 폴더는 받는다(아직 없는 하위 폴더 · 파일도)", () => {
    expect(check(path.join(work, "align", "중2-2026-2"))).toBe(
      path.join(check(work), "align", "중2-2026-2"),
    );
    expect(check(path.join(work, "asr", "a.json"))).toMatch(/asr\/a\.json$/);
  });
  it.each([
    ["저장소 뿌리", () => repo],
    ["저장소 안의 아직 없는 폴더", () => path.join(repo, "align", "x")],
    [
      "`..` 로 저장소에 돌아 들어감",
      () => path.join(work, "..", "..", "repo", "out"),
    ],
    [
      "저장소를 가리키는 심볼릭 링크 아래",
      () => path.join(work, "link-into-repo", "out"),
    ],
  ])("%s 이면 거절한다", (_label, target) => {
    expect(() => check(target())).toThrow(/저장소 안/);
  });
  it.each([
    ["원본 음원 파일", () => path.join(originals, "audio.mp3")],
    ["원본 회차 폴더 안의 새 폴더", () => path.join(originals, "align")],
    ["원본 폴더 뿌리", () => path.dirname(path.dirname(originals))],
  ])("%s 이면 거절한다", (_label, target) => {
    expect(() => check(target())).toThrow(/원본 폴더/);
  });
  it("저장소 뿌리 목록에는 이 작업 트리와 git 이 아는 모든 작업 트리가 든다", () => {
    const roots = listeningRepoRoots();
    expect(roots).toContain(process.cwd());
    expect(roots.length).toBeGreaterThanOrEqual(1);
    expect(() =>
      checkedOutPath(path.join(process.cwd(), "tmp-out"), { repoRoots: roots }),
    ).toThrow(/저장소 안/);
  });
});
