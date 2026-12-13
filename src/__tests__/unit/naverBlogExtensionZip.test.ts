// @vitest-environment node
/**
 * 총평 «확장 설치»가 주는 zip 이 `extensions/naver-blog/` 와 같은가 — 확장을 고치고 zip 을 안 다시 만들면 운다.
 * 고치는 법: `npx tsx scripts/extensions/build-naver-blog-zip.mts` 후 zip 도 커밋.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { unzipSync } from "fflate";
import { describe, expect, it } from "vitest";

import {
  NAVER_BLOG_EXTENSION_VERSION,
  NAVER_BLOG_EXTENSION_ZIP_URL,
} from "@/lib/exam-analysis/naverBlogBridge";

const root = process.cwd();
const dir = join(root, "extensions/naver-blog");

describe("네이버 블로그 확장 zip", () => {
  it("public 의 zip 이 확장 폴더와 파일 · 내용이 같다", () => {
    const zip = unzipSync(
      readFileSync(join(root, "public", NAVER_BLOG_EXTENSION_ZIP_URL)),
    );
    const want = readdirSync(dir)
      .filter((n) => !n.startsWith("."))
      .sort();
    expect(Object.keys(zip).sort()).toEqual(want.map((n) => `naver-blog/${n}`));
    for (const name of want)
      expect(
        Buffer.from(zip[`naver-blog/${name}`]).equals(
          readFileSync(join(dir, name)),
        ),
        name,
      ).toBe(true);
  });

  it("zip 안에 manifest.json 이 있고 붙는 곳은 오늘 수학 · 네이버 블로그뿐", () => {
    const manifest = JSON.parse(
      readFileSync(join(dir, "manifest.json"), "utf8"),
    );
    expect(manifest.manifest_version).toBe(3);
    // 화면이 바라는 판과 같아야 한다 — 다르면 새로 받은 확장도 «옛 판»으로 알린다
    expect(manifest.version).toBe(NAVER_BLOG_EXTENSION_VERSION);
    expect(manifest.host_permissions).toEqual(["https://blog.naver.com/*"]);
    expect(manifest.content_scripts[0].matches).toEqual([
      "https://today.aywa.co.kr/*",
      "http://localhost:3000/*",
    ]);
  });
});
