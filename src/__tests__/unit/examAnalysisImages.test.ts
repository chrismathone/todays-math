// @vitest-environment node
/**
 * 기출분석 차트 PNG · 섹션 PNG(네이버 붙여넣기용) — mathlab `chart-image-generator.ts` ·
 * `section-image-generator.tsx` · `section-blocks.ts`.
 *
 * 바꾼 것은 글꼴뿐이다 — 실행 때 jsdelivr 에서 받던 것을 저장소 파일에서 읽는다(`image-fonts.ts`),
 * 그리고 시스템 글꼴을 섞지 않는다(로컬과 운영의 그림이 같게). 그림 자체는 mathlab 그대로다.
 * 🔴 «PNG 가 나왔다»로 끝내지 않는다 — 글자가 실제로 그려졌는지(글자 없는 판과 픽셀이 다른지)를 본다.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  FIXTURE_QUESTIONS,
  FIXTURE_SUMMARY,
} from "../helpers/examAnalysisFixture";
import {
  CHART_VERSION,
  generateAllChartImages,
  generateDifficultyDonutSvg,
  svgToPng,
} from "@/lib/exam-analysis/chart-image-generator";
import {
  RENDERABLE_SECTION_KEYS,
  SECTION_IMAGE_VERSION,
  buildNaverImageHtml,
  buildSectionBlocks,
  koImg,
  sectionBlockImageUrl,
} from "@/lib/exam-analysis/section-blocks";
import {
  renderSectionImage,
  renderSectionSvg,
} from "@/lib/exam-analysis/section-image-generator";

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function pngWidth(buf: Buffer): number {
  return buf.readUInt32BE(16);
}

function textSvg(text: string, family: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="60" viewBox="0 0 200 60"><rect width="200" height="60" fill="#fff"/><text x="10" y="40" font-size="28" font-family="${family}">${text}</text></svg>`;
}

let fetchSpy: ReturnType<typeof vi.fn>;
beforeEach(() => {
  fetchSpy = vi.fn(() => {
    throw new Error("그림 글꼴은 바깥에서 받지 않는다");
  });
  vi.stubGlobal("fetch", fetchSpy);
});
afterEach(() => {
  vi.unstubAllGlobals();
  expect(fetchSpy).not.toHaveBeenCalled();
});

describe("차트 PNG", () => {
  it("판 번호는 mathlab 그대로(v3)", () => {
    expect(CHART_VERSION).toBe("v3");
  });

  it("한글이 실제로 그려진다 — 저장소 Noto Sans KR · 시스템 글꼴 없이", async () => {
    const withText = await svgToPng(
      textSvg("난이도 분포", "Noto Sans KR"),
      200,
    );
    const blank = await svgToPng(textSvg("", "Noto Sans KR"), 200);
    expect(withText.subarray(0, 8).equals(PNG_MAGIC)).toBe(true);
    expect(pngWidth(withText)).toBe(400); // 2배 해상도
    expect(withText.equals(blank)).toBe(false);
  });

  it("차트의 'Noto Sans KR' 은 저장소 고딕 파일 그대로 — 시스템 글꼴을 섞지 않는다", async () => {
    const internal = await svgToPng(
      textSvg("가나다", "Noto Sans KR Thin"),
      200,
    );
    const named = await svgToPng(textSvg("가나다", "Noto Sans KR"), 200);
    const other = await svgToPng(textSvg("가나다", "Apple SD Gothic Neo"), 200);
    expect(named.equals(internal)).toBe(true);
    expect(other.equals(internal)).toBe(true);
  });

  it("도넛 SVG 는 문항 분포를 담는다", () => {
    const svg = generateDifficultyDonutSvg(
      FIXTURE_SUMMARY.difficulty_distribution as Record<string, number>,
    );
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain("Noto Sans KR");
  });

  it("네 장(난이도 · 능력 · 단원 · 변별력)을 base64 PNG 로", async () => {
    const out = await generateAllChartImages(
      FIXTURE_SUMMARY as unknown as {
        difficulty_distribution: Record<string, number>;
        type_distribution: Record<string, number>;
      },
      FIXTURE_QUESTIONS,
      "MATH",
    );
    expect(Object.keys(out).sort()).toEqual([
      "abilityRadar",
      "difficulty",
      "discrimination",
      "topicBar",
    ]);
    for (const b64 of Object.values(out)) {
      const buf = Buffer.from(b64, "base64");
      expect(buf.subarray(0, 8).equals(PNG_MAGIC)).toBe(true);
    }
  }, 30_000);
});

describe("섹션 PNG", () => {
  const meta = {
    examTitle: "2학기 중간",
    grade: "중2",
    schoolName: null,
    totalQuestions: 6,
    totalPoints: 100,
  };

  it("판 번호 v2 · 그릴 수 있는 섹션은 intro 하나(mathlab 그대로)", () => {
    expect(SECTION_IMAGE_VERSION).toBe("v2");
    expect(RENDERABLE_SECTION_KEYS).toEqual(["intro"]);
  });

  it("intro 는 PNG(폭 720 의 2배) · 모르는 섹션은 null", async () => {
    const png = await renderSectionImage(
      "intro",
      {
        blog_kicker: "시험 분석",
        blog_headline: "연결을 묻는 시험",
        blog_dek: "부연 $x^2$",
      },
      meta,
      { avgDifficulty: "3.2", killerPct: 17, essayCount: 2 },
    );
    expect(png).not.toBeNull();
    expect(png!.subarray(0, 8).equals(PNG_MAGIC)).toBe(true);
    expect(pngWidth(png!)).toBe(1440);
    expect(
      await renderSectionImage("difficulty", {}, meta, {
        avgDifficulty: "3",
        killerPct: 0,
        essayCount: 0,
      }),
    ).toBeNull();
  }, 30_000);

  it("머리글 · 숫자는 명조, 나머지는 고딕 — resvg 가 찾는 파일 안 이름으로 적힌다", async () => {
    const svg = (await renderSectionSvg(
      "intro",
      { blog_kicker: "시험 분석", blog_headline: "연결", blog_dek: "부연" },
      meta,
      { avgDifficulty: "3.2", killerPct: 17, essayCount: 2 },
    ))!;
    const families = new Set(
      [...svg.matchAll(/font-family="([^"]*)"/g)].map((m) => m[1]),
    );
    // satori 는 이름을 소문자로 적고, 이름 없는 글은 «serif» 로 적는다 — resvg 는 대소문자까지 맞아야 찾는다.
    expect([...families].sort()).toEqual([
      "Noto Sans KR Thin",
      "Noto Serif KR",
    ]);
    const headline = svg.match(
      /<text[^>]*font-family="([^"]*)"[^>]*>연<\/text>/,
    );
    expect(headline?.[1]).toBe("Noto Serif KR");
    const dek = svg.match(/<text[^>]*font-family="([^"]*)"[^>]*>부<\/text>/);
    expect(dek?.[1]).toBe("Noto Sans KR Thin");
  }, 30_000);

  it("머리글이 바뀌면 그림이 바뀐다(명조 글자가 실제로 그려진다)", async () => {
    const kpi = { avgDifficulty: "3.2", killerPct: 17, essayCount: 2 };
    const a = await renderSectionImage(
      "intro",
      { blog_headline: "가" },
      meta,
      kpi,
    );
    const b = await renderSectionImage(
      "intro",
      { blog_headline: "나" },
      meta,
      kpi,
    );
    expect(a!.equals(b!)).toBe(false);
  }, 30_000);
});

describe("섹션 블록(클라이언트에서도 쓰는 순수 함수)", () => {
  const meta = {
    examTitle: "t",
    grade: "중2",
    schoolName: null,
    totalQuestions: 6,
    totalPoints: 100,
  };

  it("이미지 글은 수식 · 난이도 영문을 한글로", () => {
    expect(koImg("$\\frac{1}{2}$ 와 Lv3 · Level 5")).toBe(
      "1/2 와 3단계 · 5단계",
    );
  });

  it("차례: 인트로 → 차트 넷", () => {
    const blocks = buildSectionBlocks(
      { blog_dek: "첫 문장. 둘째. 셋째." },
      meta,
    );
    expect(blocks.map((b) => `${b.kind}:${b.key}`)).toEqual([
      "section:intro",
      "chart:difficulty",
      "chart:ability-radar",
      "chart:topic-bar",
      "chart:discrimination",
    ]);
    expect(blocks[0]!.summary).toBe("첫 문장. 둘째.");
  });

  it("이미지 주소는 공개 PNG 두 라우트뿐이다", () => {
    const blocks = buildSectionBlocks({}, meta);
    const urls = blocks.map((b) =>
      sectionBlockImageUrl(b, "https://x.test", "paper-1"),
    );
    for (const u of urls) {
      expect(u).toMatch(
        /^https:\/\/x\.test\/api\/exam-analysis\/paper-1\/(chart|section-image)\/[a-z-]+\?v=v\d$/,
      );
    }
    const html = buildNaverImageHtml(blocks, {
      baseUrl: "https://x.test",
      examPaperId: "paper-1",
    });
    expect(html).toContain("<img src=");
    expect(html).not.toContain("<script");
  });
});
