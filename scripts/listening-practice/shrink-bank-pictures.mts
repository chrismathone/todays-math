/**
 * 듣기 문항 은행의 그림을 싣는 규격으로 줄인다 — `_shared/images/raw/{이름}.png` → `_shared/images/webp/{이름}.webp`.
 * 보기 그림(1:1) 400×400 · 25KB 까지, 한 장 그림(8:5) 800×500 · 60KB 까지, WebP 품질 75(원장님 2026-12-22).
 * 원본보다 새것이 이미 있으면 그대로 둔다. 비율이 다르거나 상한을 넘는 그림은 만들지 않고 까닭을 적는다.
 *
 *   npx tsx --conditions=react-server scripts/listening-practice/shrink-bank-pictures.mts \
 *     [--images /Users/bagsoseon/todays-math-data/listening-bank/_shared/images]
 */
import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";

const loaded =
  (await import("@/lib/english/listening/practice/bankImport")) as typeof import("@/lib/english/listening/practice/bankImport") & {
    default?: typeof import("@/lib/english/listening/practice/bankImport");
  };
const { shrinkBankPicture } = loaded.default ?? loaded;

const args = process.argv.slice(2);
if (args.length && (args.length !== 2 || args[0] !== "--images"))
  throw new Error("쓰는 법: [--images <그림 폴더>]");
const root =
  args[1] ?? "/Users/bagsoseon/todays-math-data/listening-bank/_shared/images";
const out = path.join(root, "webp");
await mkdir(out, { recursive: true });

const count = { made: 0, kept: 0, refused: 0, bytes: 0 };
for (const name of (await readdir(path.join(root, "raw"))).sort()) {
  if (!name.endsWith(".png")) continue;
  const from = path.join(root, "raw", name);
  const to = path.join(out, name.replace(/\.png$/, ".webp"));
  const made = await stat(to).catch(() => null);
  if (made && made.mtimeMs >= (await stat(from)).mtimeMs) {
    count.kept++;
    count.bytes += made.size;
    continue;
  }
  try {
    const bytes = await shrinkBankPicture(await readFile(from));
    await writeFile(to, bytes);
    count.made++;
    count.bytes += bytes.length;
  } catch (error) {
    count.refused++;
    console.log(
      `  ✗ ${name} — ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}
console.log(
  `줄임 ${count.made} · 그대로 ${count.kept} · 못 줄임 ${count.refused} · 모두 ${(count.bytes / 1024).toFixed(0)}KB → ${out}`,
);
if (count.refused) process.exit(1);
