/**
 * 총평 · 블로그 · 그림 라우트의 순수한 속(`commentary-routes.ts`) — mathlab 라우트 아홉에서 떼어 냈다.
 * 라우트는 B 걸음에서 바탕(ea-core)의 인증 · DB · 저장소를 잇고, 판단은 여기 것을 부른다.
 */
import { describe, expect, it, vi } from "vitest";

import { FIXTURE_QUESTIONS } from "../helpers/examAnalysisFixture";
import { DEFAULT_TEMPLATE } from "@/lib/exam-analysis/blocks/default-template";
import { CHART_VERSION } from "@/lib/exam-analysis/chart-image-generator";
import {
  EXAM_ANALYSIS_PUBLIC_BUCKET,
  articleErrorMessage,
  SECTION_UPLOAD_MAX_BYTES,
  cachedV4,
  chartImageKey,
  decodePngDataUrl,
  isCommentaryReady,
  isMetadataReady,
  isPublicImagePaperId,
  mergeArticleEdit,
  mergeChartCache,
  mergeSectionCache,
  mergeV4IntoCommentary,
  naverSectionKey,
  pickCachedChart,
  pickCachedSection,
  pngHeaders,
  publicBaseUrl,
  readArticleVariables,
  readExamScopeMeta,
  readTemplatePut,
  replaceChartTokens,
  resolveTemplate,
  runArticleStream,
  sanitizeSectionName,
  sectionInputs,
  toBasicAnalysis,
  type ArticleStreamEvent,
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

  it("시험 범위 메타 — 숫자 · 알려진 종류만", () => {
    expect(
      readExamScopeMeta({
        examYear: 2026,
        examSemester: 2,
        examCategory: "final",
      }),
    ).toEqual({ examYear: 2026, examSemester: 2, examCategory: "FINAL" });
    expect(
      readExamScopeMeta({ examYear: "2026", examCategory: "QUIZ" }),
    ).toEqual({
      examYear: null,
      examSemester: null,
      examCategory: null,
    });
    expect(readExamScopeMeta(null).examYear).toBeNull();
  });
});

describe("V4 · 메타", () => {
  it("V4 는 기존 총평에 머지 — 새 v4_* 가 이기고 V3 칸은 남는다", () => {
    const now = new Date("2026-12-07T00:00:00Z");
    const out = mergeV4IntoCommentary(
      { blog_headline: "h", v4_intro: "옛" },
      { v4_intro: "새" },
      now,
    );
    expect(out.blog_headline).toBe("h");
    expect(out.v4_intro).toBe("새");
    expect(out._v4_meta).toMatchObject({ generatedAt: now.toISOString() });
  });

  it("이미 V4 가 있으면 force 없이는 다시 부르지 않는다", () => {
    expect(cachedV4({ v4_exam_overview: {} }, false)).not.toBeNull();
    expect(cachedV4({ v4_exam_overview: {} }, true)).toBeNull();
    expect(cachedV4({ blog_headline: "h" }, false)).toBeNull();
  });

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

  it("블로그 글의 바탕 총평 — 총평 글과 주목 문항 목록이 있어야 준비됨", () => {
    const ok = { overall_comment: "총평", notable_questions: [] };
    expect(isCommentaryReady(ok)).toBe(true);
    // 실패한 총평은 {} 로 저장된다(오케스트레이터) · V4 만 머지된 것도 총평이 아니다
    expect(isCommentaryReady({})).toBe(false);
    expect(isCommentaryReady({ v4_exam_overview: {}, _v4_meta: {} })).toBe(
      false,
    );
    expect(
      isCommentaryReady({ overall_comment: " ", notable_questions: [] }),
    ).toBe(false);
    expect(isCommentaryReady({ overall_comment: "총평" })).toBe(false);
    expect(isCommentaryReady(null)).toBe(false);
    expect(isCommentaryReady([ok])).toBe(false);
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

describe("블로그 글", () => {
  it("변수는 빈 값을 버리고 100자로 자른다", () => {
    expect(
      readArticleVariables({
        academyName: "  한빛 ",
        teacherName: "",
        branchTag: 3,
      }),
    ).toEqual({
      academyName: "한빛",
      teacherName: undefined,
      branchTag: undefined,
    });
    expect(readArticleVariables(null)).toEqual({});
    expect(
      readArticleVariables({ academyName: "가".repeat(200) }).academyName,
    ).toHaveLength(100);
  });

  it("바깥 주소는 설정된 공개 주소가 이긴다", () => {
    expect(
      publicBaseUrl("http://localhost:3000/api/x", "https://app.test/login"),
    ).toBe("https://app.test");
    expect(publicBaseUrl("https://req.test/api/x", undefined)).toBe(
      "https://req.test",
    );
    expect(publicBaseUrl("https://req.test/api/x", "not a url")).toBe(
      "https://req.test",
    );
  });

  it("차트 토큰 넷은 공개 차트 주소의 img 로, 폐지 토큰은 흔적 없이", () => {
    const html = replaceChartTokens(
      "<p>{{CHART:difficulty}}</p>{{CHART:type_radar}}{{CHART:topic_bar}}",
      "https://app.test",
      PAPER,
      6,
    );
    expect(html).toContain(
      `src="https://app.test/api/exam-analysis/${PAPER}/chart/difficulty?v=v2"`,
    );
    expect(html).toContain("▲ 6문항 난이도 분포");
    expect(html).toContain("/chart/topic-bar?v=v2");
    expect(html).not.toContain("{{CHART");
  });

  it("고친 글은 준 칸만 덮는다 — 꼴이 틀린 칸은 무시", () => {
    const now = new Date("2026-12-07T00:00:00Z");
    expect(
      mergeArticleEdit(
        { title: "옛", content: "옛 본문", chartImages: { a: "x" } },
        { title: "새", tags: ["a", 1], content: 5 },
        now,
      ),
    ).toEqual({
      title: "새",
      content: "옛 본문",
      tags: ["a"],
      chartImages: { a: "x" },
      updatedAt: now.toISOString(),
    });
  });
});

describe("블로그 글 NDJSON 차례", () => {
  function deps(
    overrides: Partial<Parameters<typeof runArticleStream>[0]> = {},
  ) {
    const save = vi.fn(async () => {});
    return {
      save,
      d: {
        baseUrl: "https://app.test",
        paperId: PAPER,
        totalQuestions: 6,
        generateCharts: async () => ({ difficulty: "QQ==" }),
        generateArticle: async (cb: {
          onDelta(d: string): void;
          onBlueprint(i: unknown): void;
        }) => {
          cb.onBlueprint({ archetype: "a" });
          cb.onDelta("가나");
          cb.onDelta("다");
          return {
            title: "제목",
            content: "<p>{{CHART:difficulty}}</p>",
            tags: ["t"],
            metaDescription: "m",
            generatedAt: "2026-12-07T00:00:00.000Z",
          };
        },
        save,
        ...overrides,
      },
    };
  }

  it("progress1 → progress1 끝 → chart-urls → progress2 → blueprint → stream… → progress3 → result", async () => {
    const { d, save } = deps();
    const events: ArticleStreamEvent[] = [];
    await runArticleStream(d, (e) => events.push(e));
    expect(
      events.map((e) => (e.type === "progress" ? `progress${e.step}` : e.type)),
    ).toEqual([
      "progress1",
      "progress1",
      "chart-urls",
      "progress2",
      "blueprint-info",
      "stream",
      "stream",
      "progress3",
      "result",
    ]);
    const result = events.at(-1) as Record<string, unknown>;
    expect(String(result.content)).toContain("/chart/difficulty?v=v2");
    expect(result.chartVersion).toBe(CHART_VERSION);
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "제목",
        chartImages: { difficulty: "QQ==" },
      }),
    );
  });

  it("실패는 error 하나로 끝나고 AI 응답 원문 · 기술 문구를 내지 않는다", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const { d, save } = deps({
      generateArticle: async () => {
        throw new Error(
          '블로그 글 JSON 파싱 실패 (응답 길이 9자): {"title":"비밀',
        );
      },
    });
    const events: ArticleStreamEvent[] = [];
    await runArticleStream(d, (e) => events.push(e));
    err.mockRestore();
    const last = events.at(-1)!;
    expect(last.type).toBe("error");
    expect(JSON.stringify(last)).not.toContain("비밀");
    expect(last).toEqual({
      type: "error",
      error: "블로그 글을 만들지 못했습니다. 다시 시도해 주세요.",
    });
    expect(articleErrorMessage(new Error("AI 응답을 받지 못했습니다"))).toBe(
      "AI 응답을 받지 못했습니다",
    );
    expect(articleErrorMessage("x")).toBe(
      "블로그 글을 만들지 못했습니다. 다시 시도해 주세요.",
    );
    expect(save).not.toHaveBeenCalled();
    expect(events.filter((e) => e.type === "result")).toEqual([]);
  });
});
