/**
 * 리드가 «스캔 그림 때문에» 잠근 문항 — 다시 그린 그림을 싣는 도구가 **여는** 모집단(재작도 4 독립 검수 [막음] 2).
 *
 * 2026-12-17 리드가 스캔(래스터) 그림이 남은 교과서 문항 3,560 을 출제에서 잠그며 그 id 를 남겼다
 * (`/Users/bagsoseon/orca/artifacts/scan-figure-lock-20261217/locked-ids.txt` · 백업 `before.jsonl`).
 * 래스터 그림이 붙은 잠긴 문항은 그보다 많다(출처 무관 3,878 — 적재기가 해설 없음 · 지면 검토 안 받음 · 기출 출제 금지 …
 * 로 잠근 것). 그것들은 그림을 다시 그려도 **열지 않는다** — 잠근 까닭이 그림이 아니다.
 * 그래서 묶음 만들기 · 갈래 가르기 · 싣기가 모두 이 목록으로 좁힌다.
 *
 * 목록 밖 경로는 `--locked <파일>` 또는 환경변수 `SCAN_FIGURE_LOCK_LIST` 로 준다.
 */
import { existsSync, readFileSync } from "node:fs";

export const LOCK_LIST_FILE =
  "/Users/bagsoseon/orca/artifacts/scan-figure-lock-20261217/locked-ids.txt";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** 한 줄에 id 하나 — 빈 줄은 건너뛰고, id 가 아닌 줄 · 겹친 id · 빈 목록은 거절한다(반쯤 읽은 목록으로 열지 않는다). */
export function parseLockList(text: string): Set<string> {
  const ids = new Set<string>();
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  for (const [index, line] of lines.entries()) {
    if (!UUID.test(line))
      throw new Error(`잠금 목록 ${index + 1}째 줄이 문항 id 가 아니다`);
    if (ids.has(line))
      throw new Error(`잠금 목록에 같은 id 가 두 번 있다(${index + 1}째 줄)`);
    ids.add(line);
  }
  if (ids.size === 0) throw new Error("잠금 목록이 비었다");
  return ids;
}

/** `--locked <파일>` → 환경변수 → 기본 경로. 없으면 멈춘다(목록 없이 열지 않는다). */
export function lockListPath(args: readonly string[]): string {
  const at = args.indexOf("--locked");
  if (at >= 0) {
    const file = args[at + 1];
    if (!file || file.startsWith("--"))
      throw new Error("--locked 뒤에 잠금 목록 파일을 준다");
    return file;
  }
  return process.env.SCAN_FIGURE_LOCK_LIST || LOCK_LIST_FILE;
}

export function readLockList(file: string): Set<string> {
  if (!existsSync(file))
    throw new Error(
      `잠금 목록이 없다: ${file} — 리드가 스캔 그림으로 잠근 문항 id 목록(--locked <파일>)`,
    );
  return parseLockList(readFileSync(file, "utf8"));
}
