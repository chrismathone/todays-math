// @vitest-environment node
/**
 * 기출분석 차트 · 섹션 PNG 의 글꼴 — 저장소의 파일에서 읽고, 운영 함수 묶음에 실려 가는가.
 *
 * mathlab 은 실행 때마다 jsdelivr 에서 Noto CJK OTF 를 tmpdir 로 받아 썼다. 그 원천이 죽으면 그림의
 * 글자가 조용히 사라진다(20-lessons 2026-10-08 · 10-18). 여기서는 저장소에 둔 파일만 읽는다
 * (리드 2026-12-07 — 고딕은 `public/textbook/editorial/fonts` 의 Noto Sans KR, 명조는 Noto Serif KR 을 통째로).
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import nextConfig from "../../../next.config";
import {
  CHART_FONTS,
  RESVG_FAMILY,
  SECTION_FONTS,
  loadImageFonts,
} from "@/lib/exam-analysis/image-fonts";

const ROOT = resolve(import.meta.dirname, "..", "..", "..");

/** 글꼴 cmap(형식 4 · 12)에서 한글 음절 AC00–D7A3 몇 자를 품는지 센다 — 부분 글꼴이면 줄어든다. */
function hangulCoverage(file: string): number {
  const b = readFileSync(file);
  const tables = b.readUInt16BE(4);
  let cmap = 0;
  for (let i = 0; i < tables; i++) {
    const r = 12 + i * 16;
    if (b.toString("ascii", r, r + 4) === "cmap") cmap = b.readUInt32BE(r + 8);
  }
  const codes = new Set<number>();
  const n = b.readUInt16BE(cmap + 2);
  for (let i = 0; i < n; i++) {
    const off = cmap + b.readUInt32BE(cmap + 4 + i * 8 + 4);
    const fmt = b.readUInt16BE(off);
    if (fmt === 12) {
      const groups = b.readUInt32BE(off + 12);
      for (let j = 0; j < groups; j++) {
        const s = b.readUInt32BE(off + 16 + j * 12);
        const e = b.readUInt32BE(off + 20 + j * 12);
        for (let c = Math.max(s, 0xac00); c <= Math.min(e, 0xd7a3); c++)
          codes.add(c);
      }
    } else if (fmt === 4) {
      const seg = b.readUInt16BE(off + 6) / 2;
      for (let j = 0; j < seg; j++) {
        const e = b.readUInt16BE(off + 14 + j * 2);
        const s = b.readUInt16BE(off + 16 + seg * 2 + j * 2);
        for (let c = Math.max(s, 0xac00); c <= Math.min(e, 0xd7a3); c++)
          codes.add(c);
      }
    }
  }
  return codes.size;
}

/** name 표에서 resvg(fontdb)가 쓰는 가족 이름 — 타이포그래피 가족(16)이 있으면 그것, 없으면 가족(1) */
function familyName(file: string): string {
  const b = readFileSync(file);
  const tables = b.readUInt16BE(4);
  let name = 0;
  for (let i = 0; i < tables; i++) {
    const r = 12 + i * 16;
    if (b.toString("ascii", r, r + 4) === "name") name = b.readUInt32BE(r + 8);
  }
  const count = b.readUInt16BE(name + 2);
  const strings = name + b.readUInt16BE(name + 4);
  const found = new Map<number, string>();
  for (let i = 0; i < count; i++) {
    const r = name + 6 + i * 12;
    const [platform, , lang, id, len, off] = [0, 2, 4, 6, 8, 10].map((k) =>
      b.readUInt16BE(r + k),
    );
    if (platform !== 3 || lang !== 0x409) continue;
    const raw = b.subarray(strings + off, strings + off + len);
    found.set(id, Buffer.from(raw).swap16().toString("utf16le"));
  }
  return found.get(16) ?? found.get(1) ?? "";
}

afterEach(() => vi.unstubAllGlobals());

describe("기출분석 그림 글꼴", () => {
  it("차트는 고딕 둘, 섹션은 고딕 둘 + 명조 둘", () => {
    expect(CHART_FONTS.map((f) => `${f.family}:${f.weight}`)).toEqual([
      "Noto Sans KR:400",
      "Noto Sans KR:700",
    ]);
    expect(SECTION_FONTS.map((f) => `${f.family}:${f.weight}`)).toEqual([
      "Noto Sans KR:400",
      "Noto Sans KR:700",
      "Noto Serif KR:500",
      "Noto Serif KR:700",
    ]);
  });

  it.each(SECTION_FONTS.map((f) => [f.file, f.internalFamily]))(
    "%s 안의 가족 이름은 %s — resvg 가 이 이름으로만 찾는다",
    (file, internal) => {
      expect(familyName(resolve(ROOT, file))).toBe(internal);
    },
  );

  it("그림 코드의 이름 → 파일 안 이름", () => {
    expect(RESVG_FAMILY).toEqual({
      "Noto Sans KR": "Noto Sans KR Thin",
      "Noto Serif KR": "Noto Serif KR",
    });
  });

  it.each(SECTION_FONTS.map((f) => [f.file]))(
    "%s 는 저장소에 있고 한글 음절 11,172자를 다 품는다(부분 글꼴 아님)",
    (file) => {
      const abs = resolve(ROOT, file);
      expect(existsSync(abs)).toBe(true);
      expect(statSync(abs).size).toBeGreaterThan(1_000_000);
      expect(hangulCoverage(abs)).toBe(11_172);
    },
  );

  it("실행 때 바깥에서 받지 않는다 — fetch 가 막혀도 다 읽힌다", async () => {
    const fetchSpy = vi.fn(() => {
      throw new Error("network");
    });
    vi.stubGlobal("fetch", fetchSpy);
    const fonts = await loadImageFonts(SECTION_FONTS);
    expect(fonts).toHaveLength(4);
    for (const f of fonts) expect(f.data.length).toBeGreaterThan(1_000_000);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("차트 · 섹션 · 블로그 글 라우트의 운영 묶음에 글꼴이 실린다(outputFileTracingIncludes)", () => {
    const table = nextConfig.outputFileTracingIncludes ?? {};
    const need: Record<string, readonly { file: string }[]> = {
      "/api/exam-analysis/*/chart/**": CHART_FONTS,
      "/api/exam-analysis/*/generate-article/**": CHART_FONTS,
      "/api/exam-analysis/*/section-image/**": SECTION_FONTS,
    };
    for (const [route, fonts] of Object.entries(need)) {
      const listed = table[route] ?? [];
      for (const f of fonts) expect(listed).toContain(`./${f.file}`);
    }
  });

  it("resvg 는 묶지 않는다(serverExternalPackages — 네이티브 바이너리)", () => {
    expect(nextConfig.serverExternalPackages).toContain("@resvg/resvg-js");
  });
});
