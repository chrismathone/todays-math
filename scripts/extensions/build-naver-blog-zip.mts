/**
 * 네이버 블로그 확장을 내려받을 zip 으로 묶는다 — 총평 띠 «확장 설치» 창의 [확장 내려받기]가 이 파일을 준다.
 *
 *   npx tsx scripts/extensions/build-naver-blog-zip.mts
 *
 * `extensions/naver-blog/` 를 고치면 이것을 다시 돌려 `public/downloads/todays-math-naver-blog.zip` 을 같이 커밋한다
 * (`naverBlogExtensionZip.test.ts` 가 둘이 어긋나면 운다). 풀면 `naver-blog/` 폴더 하나가 나온다.
 * 시각은 고정해 같은 내용이면 같은 바이트가 나온다.
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { zipSync, type Zippable } from "fflate";

export const EXTENSION_DIR = "extensions/naver-blog";
export const EXTENSION_ZIP = "public/downloads/todays-math-naver-blog.zip";
const FIXED_TIME = new Date("2026-01-01T00:00:00Z");

const root = process.cwd();
const files: Zippable = {};
for (const name of readdirSync(join(root, EXTENSION_DIR)).sort()) {
  if (name.startsWith(".")) continue;
  files[`naver-blog/${name}`] = [
    readFileSync(join(root, EXTENSION_DIR, name)),
    { mtime: FIXED_TIME },
  ];
}
mkdirSync(join(root, "public/downloads"), { recursive: true });
writeFileSync(join(root, EXTENSION_ZIP), zipSync(files, { level: 9 }));
console.log(`${EXTENSION_ZIP} — ${Object.keys(files).length}개 파일`);
