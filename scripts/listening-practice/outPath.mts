/**
 * 듣기평가 연습 수동 도구의 `--out` 문지기(검토 R3).
 *
 * 결과(`questions.json` · `verify.json` · 전사 JSON)에는 원본 대본 문장 · 한국어 발문 · 정답이 들어 있다. 저장소 안에
 * 쓰면 `git add .` 한 번에 원본이 실리고, 원본 폴더(`listening-originals/`) 안에 쓰면 원본 음원 · PDF 를 덮어쓴다.
 * 그래서 쓰기 전에 실경로(심볼릭 링크 · `..` 를 푼 것)로 견줘 둘 다 거절한다. 부작용이 없어 시험에서 부른다.
 */
import { execFileSync } from "node:child_process";
import { existsSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const LISTENING_ORIGINALS_DIR = "listening-originals";

/** 아직 없는 경로는 있는 가장 가까운 조상의 실경로에 나머지를 붙인다. */
function realPath(target: string): string {
  let current = path.resolve(target);
  const rest: string[] = [];
  while (!existsSync(current)) {
    const parent = path.dirname(current);
    if (parent === current) break;
    rest.unshift(path.basename(current));
    current = parent;
  }
  return path.join(realpathSync.native(current), ...rest);
}

const inside = (child: string, parent: string) => {
  const relative = path.relative(parent, child);
  return (
    relative === "" ||
    (!relative.startsWith(`..${path.sep}`) &&
      relative !== ".." &&
      !path.isAbsolute(relative))
  );
};

/** 이 도구가 든 작업 트리와, git 이 아는 같은 저장소의 모든 작업 트리(main 체크아웃 포함). */
export function listeningRepoRoots(
  from = path.dirname(fileURLToPath(import.meta.url)),
): string[] {
  const git = (...argv: string[]) =>
    execFileSync("git", argv, { cwd: from, encoding: "utf8" });
  const roots = new Set<string>([git("rev-parse", "--show-toplevel").trim()]);
  for (const line of git("worktree", "list", "--porcelain").split("\n"))
    if (line.startsWith("worktree ")) roots.add(line.slice("worktree ".length));
  return [...roots];
}

/** `--out` 의 실경로를 돌려준다. 저장소 안이거나 원본 폴더 안이면 던진다. */
export function checkedOutPath(
  target: string,
  { repoRoots = listeningRepoRoots() }: { repoRoots?: readonly string[] } = {},
): string {
  const real = realPath(target);
  for (const root of repoRoots)
    if (inside(real, realPath(root)))
      throw new Error(
        `--out 이 저장소 안입니다(${real}). 결과에는 원본 대본 · 발문 · 정답이 들어 있어 저장소 밖에만 씁니다.`,
      );
  if (real.split(path.sep).includes(LISTENING_ORIGINALS_DIR))
    throw new Error(
      `--out 이 원본 폴더(${LISTENING_ORIGINALS_DIR}/) 안입니다(${real}). 원본을 덮어쓰지 않습니다.`,
    );
  return real;
}
