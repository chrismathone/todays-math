/**
 * 교재 그림 풀기 전수(10차) — 문제은행 그림 가운데 «확정본에는 담기지만 교재 조판기가 못 쓰는» 것을 센다.
 *
 * 문항 채움은 후보마다 그림을 조판 자산 검사에 대 보고(`loadTextbookAssets`), 못 쓰는 그림이 붙은 후보만 뺀다.
 * 후보는 자기 쪽에서 불러오기만 하고(풀기 예산을 쓰지 않는다) 못 불러온 묶음만 빠지며, 고를 때는 그 쪽과
 * 해설 별책의 풀기 예산(`OPTIONAL_FIGURE_PAGE_BYTES`)을 넘지 않게 고른다. 이 도구는 같은 판정을 은행 전체에
 * 대 «몇 개가 깨졌나»를 센다. 판정은 제품 함수 그대로다.
 *   ① 담기: `freezeFigureBytes` (`captureProblemSnapshot` 과 같은 SVG 판정)
 *   ② 조판 자산 검사: `loadTextbookAssets` (해시 · 형식 · `assertSafeSvg`)
 *   ③ 브라우저 풀기: `screenTextbookFigures` — 같은 가로채기 · `image.decode()` · 자연 치수. 운영 Chromium 149 는
 *      한 쪽이 푼 서로 다른 그림의 합이 풀기 작업 묶음(128 MiB · 4 GiB 이상 256 MiB)을 넘으면 그 뒤 그림을
 *      `EncodingError` 로 거절한다 — 그래서 묶음마다 새 쪽을 쓰고 묶음을 예산 안에 둔다. 그림 하나가 예산보다
 *      크면 «Decoded size exceeds the page budget» 로 센다(그 그림을 싣는 쪽은 어디서도 못 푼다).
 *   운영과 같은 판으로 재려면 `PDF_CHROMIUM_EXECUTABLE` 에 chrome-headless-shell 149 를 준다
 *   (`npx @puppeteer/browsers install chrome-headless-shell@149`).
 *
 * 파일 그림(공유 그림 목록 전체, 로컬 public 사본 — 목록의 sha256 과 대조한다):
 *   node --conditions=react-server --import tsx scripts/qa/textbook-page-fill/figure-decode-census.ts --files
 * 은행 인라인 SVG(`problem.figure_svg`, 승인 · 바로 쓰기 · 공용 · 교재가 고르는 행 `TEXTBOOK_BANK_ROW_SQL` — 강의 확인 제외 ·
 * 엔진 문항만, 2026-12-17). SELECT 만, READ ONLY 거래:
 *   node --env-file=<.env> --conditions=react-server --import tsx scripts/qa/textbook-page-fill/figure-decode-census.ts --db
 * 결과는 output/qa/textbook-figure-decode-census/ 에 JSON 으로 남고, 화면에는 개수만 찍는다.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import type { AssetRef } from "@/contracts/textbookExchange.contract";
import { launchExportBrowser } from "@/lib/export/pdfServer";
import { sha256 } from "@/lib/textbook/hash.server";
import { screenTextbookFigures } from "@/lib/textbook/render/server";
import {
  freezeFigureBytes,
  type FrozenAsset,
} from "@/lib/textbook/snapshotFromProblem";
import { TEXTBOOK_BANK_ROW_SQL } from "@/lib/textbook/server/bankSource";
import { readOnly, safeCode } from "../../db/problem-actual-format";

type Entry = { key: string; bytes: Uint8Array; isSvg: boolean };
type Verdict =
  | { key: string; stage: "capture" | "render"; reason: string }
  | { key: string; stage: "ok" };

const output = path.resolve("output/qa/textbook-figure-decode-census");
const manifestPath = path.resolve("src/config/shared-figures.manifest.json");

async function fileEntries(): Promise<{
  entries: Entry[];
  mismatched: string[];
}> {
  const manifest = JSON.parse(await readFile(manifestPath, "utf8")) as {
    entries: Record<string, { sha256: string }>;
  };
  const entries: Entry[] = [];
  const mismatched: string[] = [];
  for (const [url, { sha256: expected }] of Object.entries(manifest.entries)) {
    const bytes = new Uint8Array(
      await readFile(path.join(process.cwd(), "public", url)),
    );
    if (sha256(bytes) !== expected) mismatched.push(url);
    entries.push({
      key: url,
      bytes,
      // captureProblemSnapshot 과 같은 판정 — 경로가 SVG 를 정한다
      isSvg:
        url.startsWith("/figures-svg/") || url.toLowerCase().endsWith(".svg"),
    });
  }
  return { entries, mismatched };
}

async function dbEntries(): Promise<Entry[]> {
  const db = new PrismaClient({ log: [] });
  try {
    const rows = await readOnly(db, (tx) =>
      tx.$queryRawUnsafe<{ code: string; svg: string }[]>(
        `SELECT p."problem_code" AS "code", p."figure_svg" AS "svg" FROM "problem" p
          WHERE p."figure_svg" IS NOT NULL AND p."figure_svg" <> '' AND p."review_status"::text = 'approved'
            AND p."direct_use_allowed" = true AND p."pool"::text = 'shared' AND ${TEXTBOOK_BANK_ROW_SQL}
          ORDER BY p."problem_code"`,
      ),
    );
    return rows.map(({ code, svg }) => ({
      key: code,
      bytes: new Uint8Array(Buffer.from(svg, "utf8")),
      isSvg: true,
    }));
  } finally {
    await db.$disconnect();
  }
}

async function census(entries: Entry[]): Promise<Verdict[]> {
  const verdicts: Verdict[] = [];
  const frozen = new Map<string, { asset: FrozenAsset; keys: string[] }>();
  for (const { key, bytes, isSvg } of entries) {
    const result = freezeFigureBytes(bytes, key.split("/").at(-1)!, isSvg);
    if ("reason" in result) {
      verdicts.push({ key, stage: "capture", reason: result.reason });
      continue;
    }
    const seen = frozen.get(result.asset.assetId);
    if (seen) seen.keys.push(key);
    else frozen.set(result.asset.assetId, { asset: result.asset, keys: [key] });
  }
  const refs: AssetRef[] = [...frozen.values()].map(({ asset }) => ({
    assetId: asset.assetId,
    sha256: asset.assetId,
    mimeType: asset.mimeType,
    packagePath: `assets/${asset.assetId}`,
    widthPx: asset.widthPx,
    heightPx: asset.heightPx,
  }));
  const browser = await launchExportBrowser();
  try {
    const rejected = new Map<string, string>();
    for (let at = 0; at < refs.length; at += 400) {
      const batch = await screenTextbookFigures({
        browser,
        assets: refs.slice(at, at + 400),
        readAsset: async (id) => frozen.get(id)!.asset.bytes,
      });
      for (const [id, reason] of batch) rejected.set(id, reason);
      process.stdout.write(
        `\r${Math.min(at + 400, refs.length)}/${refs.length} 풀어 봄 · 못 씀 ${rejected.size}`,
      );
    }
    process.stdout.write("\n");
    for (const [id, { keys }] of frozen) {
      const reason = rejected.get(id);
      for (const key of keys)
        verdicts.push(
          reason ? { key, stage: "render", reason } : { key, stage: "ok" },
        );
    }
  } finally {
    await browser.close();
  }
  return verdicts;
}

/** 사유 글은 자산마다 다르게 붙는 이름 · 해시를 지워 묶는다 */
const reasonKind = (reason: string) =>
  reason
    .replace(/\([^)]*\)$/, "")
    .replace(/[0-9a-f]{64}/g, "<sha256>")
    .trim();

async function main() {
  const mode = process.argv.includes("--db") ? "db" : "files";
  const started = performance.now();
  let mismatched: string[] = [];
  let entries: Entry[];
  if (mode === "files") ({ entries, mismatched } = await fileEntries());
  else entries = await dbEntries();
  const verdicts = await census(entries);
  const byStage: Record<string, number> = {};
  const byReason: Record<string, number> = {};
  const byFolder: Record<string, number> = {};
  for (const verdict of verdicts) {
    byStage[verdict.stage] = (byStage[verdict.stage] ?? 0) + 1;
    if (verdict.stage === "ok") continue;
    const kind = `${verdict.stage}: ${reasonKind(verdict.reason)}`;
    byReason[kind] = (byReason[kind] ?? 0) + 1;
    const folder =
      mode === "files"
        ? verdict.key.split("/").slice(0, 2).join("/")
        : verdict.key.slice(0, 2);
    byFolder[folder] = (byFolder[folder] ?? 0) + 1;
  }
  const summary = {
    measuredAt: new Date().toISOString(),
    mode,
    total: verdicts.length,
    manifestShaMismatch: mismatched.length,
    byStage,
    byReason,
    byFolder,
    seconds: Number(((performance.now() - started) / 1000).toFixed(1)),
  };
  await mkdir(output, { recursive: true });
  await writeFile(
    path.join(output, `${mode}.json`),
    JSON.stringify(
      {
        ...summary,
        failures: verdicts.filter(({ stage }) => stage !== "ok"),
        mismatched,
      },
      null,
      2,
    ),
  );
  console.log(JSON.stringify(summary, null, 2));
}

main().catch((error) => {
  console.error(`CENSUS_FAILED ${safeCode(error)}`);
  process.exitCode = 1;
});
