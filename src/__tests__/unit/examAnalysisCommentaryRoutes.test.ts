/**
 * 총평 · 블로그 · 그림 라우트의 순수한 속(`commentary-routes.ts`) — mathlab 라우트 아홉에서 떼어 냈다.
 * 라우트는 B 걸음에서 바탕(ea-core)의 인증 · DB · 저장소를 잇고, 판단은 여기 것을 부른다.
 */
import { describe, expect, it } from "vitest";

import { FIXTURE_QUESTIONS } from "../helpers/examAnalysisFixture";
import { DEFAULT_TEMPLATE } from "@/lib/exam-analysis/blocks/default-template";
import { CHART_VERSION } from "@/lib/exam-analysis/chart-image-generator";
import {
  EXAM_ANALYSIS_PUBLIC_BUCKET,
  SECTION_UPLOAD_MAX_BYTES,
  chartImageKey,
  decodePngDataUrl,
  isMetadataReady,
  isPublicImagePaperId,
  mergeChartCache,
  mergeSectionCache,
  naverSectionKey,
  pickCachedChart,
  pickCachedSection,
  pngHeaders,
  readTemplatePut,
  resolveTemplate,
  sanitizeSectionName,
  sectionInputs,
  toBasicAnalysis,
} from "@/lib/exam-analysis/commentary-routes";
import { SECTION_IMAGE_VERSION } from "@/lib/exam-analysis/section-blocks";

const PAPER = "cl9z8x7w6v5u4t3s2r1q0p9o8";
const PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3,
]);

describe("기본 분석 → 에이전트 입력", () => {
  it("형식 분포를 문항에서 다시 센다 · 요약이 없으면 빈 분포", () => {
    const b = toBasicAnalysis(
      {
        questions: FIXTURE_QUESTIONS,
        summary: null,
        totalQuestions: null,
        totalPoints: null,
      },
      { schoolName: null },
    );
    expect(b.exam_info.total_questions).toBe(6);
    expect(b.exam_info.total_points).toBe(100);
    expect(b.exam_info.format_distribution).toEqual({
      objective: 4,
      short_answer: 0,
      essay: 2,
    });
    expect(b.summary.dominant_type).toBe("change_relation");
  });

  it("Json 이 배열이 아니면 문항 0", () => {
    const b = toBasicAnalysis(
      { questions: { x: 1 }, summary: [], totalQuestions: 0, totalPoints: 0 },
      { schoolName: "가람중" },
    );
    expect(b.questions).toEqual([]);
  });
});

describe("메타", () => {
  it("메타는 isReady 이고 실패 사유가 없을 때만 준비됨", () => {
    expect(
      isMetadataReady({ result: { isReady: true }, errorMessage: null }),
    ).toBe(true);
    expect(
      isMetadataReady({ result: { isReady: true }, errorMessage: "x" }),
    ).toBe(false);
    expect(
      isMetadataReady({ result: { isReady: false }, errorMessage: null }),
    ).toBe(false);
    expect(isMetadataReady(null)).toBe(false);
  });
});

describe("공개 그림 두 라우트", () => {
  it("차트 이름은 알려진 여섯만 — 프로토타입 키도 막는다", () => {
    expect(chartImageKey("ability-radar")).toBe("abilityRadar");
    expect(chartImageKey("constructor")).toBeNull();
    expect(chartImageKey("__proto__")).toBeNull();
    expect(chartImageKey("x")).toBeNull();
  });

  it("시험지 id 는 cuid 꼴만 받는다", () => {
    expect(isPublicImagePaperId(PAPER)).toBe(true);
    for (const bad of [
      "1",
      "abc",
      "../etc",
      `${PAPER}x`,
      "C" + PAPER.slice(1),
      "00000000-0000-0000-0000-000000000000",
    ])
      expect(isPublicImagePaperId(bad)).toBe(false);
  });

  it("차트 캐시는 같은 판일 때만 · regen 이면 버린다 · 글은 지킨다", () => {
    const art = {
      title: "글",
      chartImages: { difficulty: "QUJD" },
      chartVersion: CHART_VERSION,
    };
    expect(pickCachedChart(art, "difficulty", false)).toBe("QUJD");
    expect(pickCachedChart(art, "difficulty", true)).toBeUndefined();
    expect(
      pickCachedChart({ ...art, chartVersion: "v1" }, "difficulty", false),
    ).toBeUndefined();
    const merged = mergeChartCache(art, { difficulty: "TkVX" });
    expect(merged).toMatchObject({
      title: "글",
      chartVersion: CHART_VERSION,
      chartImages: { difficulty: "TkVX" },
    });
  });

  it("섹션 캐시도 같은 판일 때만 · 판이 다르면 갈아엎는다", () => {
    const c = { images: { intro: "QQ==" }, version: SECTION_IMAGE_VERSION };
    expect(pickCachedSection(c, "intro", false)).toBe("QQ==");
    expect(
      pickCachedSection({ ...c, version: "v1" }, "intro", false),
    ).toBeUndefined();
    expect(
      mergeSectionCache(
        { images: { old: "x" }, version: "v1" },
        "intro",
        "Qg==",
      ),
    ).toEqual({
      images: { intro: "Qg==" },
      version: SECTION_IMAGE_VERSION,
    });
  });

  it("섹션 KPI — 킬러(4 · 5단계) 비중 · 서술형 수 · 배점 합", () => {
    const { meta, kpi } = sectionInputs(
      { title: "t", grade: "중2", schoolName: null },
      FIXTURE_QUESTIONS,
    );
    expect(meta.totalPoints).toBe(100);
    expect(kpi.killerPct).toBe(50);
    expect(kpi.essayCount).toBe(2);
  });

  it("응답 머리 — 공유 캐시에 섞지 않고 형식을 못 박는다", () => {
    expect(pngHeaders(10, { name: "X-Chart-Version", value: "v3" })).toEqual({
      "Content-Type": "image/png",
      "Content-Length": "10",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Chart-Version": "v3",
    });
  });
});

describe("섹션 그림 올리기", () => {
  it("버킷 · 열쇠는 mathlab 꼴(naver-sections/{id}/{섹션}.png) · 섹션 이름은 걸러 40자", () => {
    expect(EXAM_ANALYSIS_PUBLIC_BUCKET).toBe("exam-analysis-public");
    expect(naverSectionKey(PAPER, "intro")).toBe(
      `naver-sections/${PAPER}/intro.png`,
    );
    expect(sanitizeSectionName("../in tro<>")).toBe("intro");
    expect(sanitizeSectionName("a".repeat(60))).toHaveLength(40);
  });

  it("PNG dataURL 만 · 0 바이트 · 5MiB(공개 버킷 상한) 초과 · PNG 가 아닌 바이트는 거절", () => {
    const ok = decodePngDataUrl(
      `data:image/png;base64,${PNG.toString("base64")}`,
    );
    expect(ok.ok).toBe(true);
    expect(decodePngDataUrl("data:image/jpeg;base64,AAAA").ok).toBe(false);
    expect(decodePngDataUrl("data:image/png;base64,").ok).toBe(false);
    const html = Buffer.from("<html><script>").toString("base64");
    expect(decodePngDataUrl(`data:image/png;base64,${html}`)).toEqual({
      ok: false,
      message: "PNG 이미지가 아닙니다",
    });
    const big = Buffer.concat([PNG, Buffer.alloc(SECTION_UPLOAD_MAX_BYTES)]);
    expect(
      decodePngDataUrl(`data:image/png;base64,${big.toString("base64")}`).ok,
    ).toBe(false);
  });
});

describe("총평 템플릿 — 분석본 → 코드 기본(지점 기본값 없음 · 리드 2026-12-07)", () => {
  it("분석본 설정이 있으면 그것, 없으면 코드 기본", () => {
    const cfg = { ...DEFAULT_TEMPLATE, themeId: "nyt" };
    expect(resolveTemplate(cfg).source).toBe("analysis");
    expect(resolveTemplate(null)).toEqual({
      config: DEFAULT_TEMPLATE,
      source: "default",
    });
  });

  it("저장 요청 — config 는 정규화해 받는다 · 지점 기본값 저장은 true 일 때만 400(옮겨 온 화면이 false 를 실어 보낸다)", () => {
    const ok = readTemplatePut({
      config: { ...DEFAULT_TEMPLATE, blocks: [{ id: "없는블록" }] },
    });
    expect(ok.ok).toBe(true);
    if (ok.ok)
      expect(ok.config.blocks.map((b) => b.id)).not.toContain("없는블록");
    // 칸 없음 통과 · false 통과 · true 400
    expect(readTemplatePut({ config: DEFAULT_TEMPLATE }).ok).toBe(true);
    expect(
      readTemplatePut({ config: DEFAULT_TEMPLATE, saveAsTenantDefault: false })
        .ok,
    ).toBe(true);
    expect(
      readTemplatePut({ config: DEFAULT_TEMPLATE, saveAsTenantDefault: true }),
    ).toEqual({
      ok: false,
      message: "지점 기본 템플릿 저장은 지원하지 않습니다",
    });
    for (const bad of [null, "x", {}, { config: "x" }, { config: null }]) {
      expect(readTemplatePut(bad)).toEqual({
        ok: false,
        message: "config 가 필요합니다",
      });
    }
  });
});
