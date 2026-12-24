/**
 * 공개했던 원작 명부의 보관함. DB를 부르지 않는다.
 *
 * 문항을 고쳐 바꾸면 지금 명부(`manifest.json.gz`)에서 옛 행이 빠진다. 옛 행은 운영에 남아(시험지 · 교재가
 * 가리킨다) 되돌릴 수도 있으므로, 그 행을 적었던 명부를 지문 이름으로 여기 둔다. 지금 명부와 견주어 옛 행을
 * 찾는다 — 수나 지문을 코드에 적지 않는다.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { sha256 } from "../../../db/problem-actual-format";
import { manifestFaults, type Batch, type ItemManifest } from "./manifest";

export const PUBLISHED_DIR = "scripts/qa/reports/high-common1-items/published";
export const publishedPath = (sha: string) =>
  path.join(PUBLISHED_DIR, `${sha}.json.gz`);

export function readPublished(sha: string): string {
  if (!/^[0-9a-f]{64}$/.test(sha))
    throw new Error(`명부 지문이 아니다: ${sha}`);
  const json = gunzipSync(readFileSync(publishedPath(sha))).toString("utf8");
  if (sha256(json) !== sha)
    throw new Error(`보관한 명부의 지문이 다르다: ${sha}`);
  return json;
}
/** 지금 명부를 보관한다. 이미 있으면 그대로 둔다. */
export function archivePublished(json: string): string {
  const sha = sha256(json);
  if (!existsSync(publishedPath(sha)))
    writeFileSync(publishedPath(sha), gzipSync(json, { level: 9 }));
  if (readPublished(sha) !== json) throw new Error("보관한 명부가 다르다");
  return sha;
}
export const publishedShas = (dir = PUBLISHED_DIR) =>
  existsSync(dir)
    ? readdirSync(dir)
        .filter((f) => /^[0-9a-f]{64}\.json\.gz$/.test(f))
        .map((f) => f.slice(0, 64))
        .sort()
    : [];

export const parseManifest = (json: string) => {
  const m = JSON.parse(json) as ItemManifest;
  const faults = manifestFaults(m);
  if (faults.length) throw new Error(faults.join("\n"));
  return m;
};
export const idsOf = (m: ItemManifest) =>
  new Set(m.batches.flatMap((b) => b.rows.map((r) => r.externalId)));

/**
 * 보관한 명부에 있었는데 지금 명부(`json`)에는 없는 행을, 처음 적힌 명부의 묶음 꼴로 모은다.
 * `published`를 주면 그 지문들만 본다(시험용).
 */
export function retiredBatches(
  json: string,
  published: readonly string[] = publishedShas().map(readPublished),
): Batch[] {
  const now = idsOf(parseManifest(json));
  const seen = new Set<string>();
  return published.flatMap((old) =>
    parseManifest(old).batches.flatMap((b) => {
      const rows = b.rows.filter(
        (r) => !now.has(r.externalId) && !seen.has(r.externalId),
      );
      for (const r of rows) seen.add(r.externalId);
      return rows.length ? [{ ...b, rows }] : [];
    }),
  );
}
/**
 * 옛 행 → 유형 열쇠. 겹침 검사가 «같은 유형의 옛 행»과 같은 발문을 겹침으로 세지 않게 한다(`store.ts`).
 */
export const retiredOf = (json: string, published?: readonly string[]) =>
  new Map(
    retiredBatches(json, published).flatMap((b) =>
      b.rows.map((r) => [r.externalId, r.familyKey] as const),
    ),
  );
