/**
 * 듣기 문항 은행의 그림을 싣는 규격으로 줄인다 — `_shared/images/raw/{이름}.png` → `_shared/images/{이름}.webp`.
 * 보기 그림(1:1) 400×400 · 25KB 까지, 한 장 그림(8:5) 800×500 · 60KB 까지, WebP 품질 75(원장님 2026-12-22).
 * 🔴 눈으로 본 그림의 이름만 적는다 — `raw` 에는 아직 보지 않은 그림도 있고, 싣기 도구는 이 자리의 그림을 그대로 싣는다.
 * 비율이 다르거나 상한을 넘는 그림은 만들지 않고 까닭을 적는다.
 *
 *   npx tsx --conditions=react-server scripts/listening-practice/shrink-bank-pictures.mts \
 *     [--images /Users/bagsoseon/todays-math-data/listening-bank/_shared/images] scene-001 set-001-1 …
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";

const loaded =
  (await import("@/lib/english/listening/practice/bankImport")) as typeof import("@/lib/english/listening/practice/bankImport") & {
    default?: typeof import("@/lib/english/listening/practice/bankImport");
  };
const { shrinkBankPicture } = loaded.default ?? loaded;

const { values, positionals } = parseArgs({
  options: { images: { type: "string" } },
  allowPositionals: true,
});
if (!positionals.length)
  throw new Error(
    "쓰는 법: [--images <그림 폴더>] <그림 이름> [<그림 이름> …]",
  );
const root =
  values.images ??
  "/Users/bagsoseon/todays-math-data/listening-bank/_shared/images";

const made: number[] = [];
for (const name of positionals) {
  try {
    if (!/^[a-z0-9-]+$/.test(name))
      throw new Error("확장자 없는 그림 이름을 적습니다.");
    const bytes = await shrinkBankPicture(
      await readFile(path.join(root, "raw", `${name}.png`)),
    );
    await writeFile(path.join(root, `${name}.webp`), bytes);
    made.push(bytes.length);
  } catch (error) {
    console.log(
      `  ✗ ${name} — ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}
const kb = made.reduce((sum, bytes) => sum + bytes, 0) / 1024;
console.log(
  `줄임 ${made.length} · 못 줄임 ${positionals.length - made.length} · 모두 ${kb.toFixed(0)}KB → ${root}`,
);
if (made.length < positionals.length) process.exitCode = 1;
