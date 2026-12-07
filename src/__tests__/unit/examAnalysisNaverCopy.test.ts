/**
 * 네이버 블로그 복사 HTML(V3 · V4) · 총평 템플릿(테마 · 레이아웃 · 문구 · 프리셋) — mathlab 그대로.
 * AI 글이 HTML 로 들어가는 자리라 «글은 글로만 들어간다»(꺾쇠 · 따옴표 이스케이프)를 지킨다.
 */
import { describe, expect, it } from "vitest";

import { FIXTURE_QUESTIONS } from "../helpers/examAnalysisFixture";
import type { CommentaryResult } from "@/lib/exam-analysis/agents/commentary-agent";
import {
  DEFAULT_TEMPLATE,
  parseTemplateConfig,
} from "@/lib/exam-analysis/blocks/default-template";
import { BLOCK_IDS } from "@/lib/exam-analysis/blocks/types";
import {
  COMMENTARY_PRESETS,
  getPreset,
  presetToConfig,
} from "@/lib/exam-analysis/commentary-presets";
import { buildNaverCaptureSig } from "@/lib/exam-analysis/naver-capture-sig";
import { buildNaverV3Html } from "@/lib/exam-analysis/naver-v3-renderer";
import { buildNaverV4Html } from "@/lib/exam-analysis/naver-v4-renderer";
import { readCommentaryOutcome } from "@/lib/exam-analysis/shared/commentary-outcome";

const EVIL = `<script>alert("x")</script><img src=x onerror=alert(1)>`;

function commentary(extra: Partial<CommentaryResult> = {}): CommentaryResult {
  return {
    overall_comment: "전체",
    strength_areas: [],
    improvement_areas: [],
    notable_questions: [],
    blog_kicker: "시험 분석",
    blog_headline: `연결을 묻는다 ${EVIL}`,
    blog_dek: "부연 Lv3",
    blog_qa: [
      {
        question: `왜 어려웠나 ${EVIL}`,
        answer: "**서술형**이 갈랐다",
      },
    ] as unknown as CommentaryResult["blog_qa"],
    ...extra,
  };
}

const meta = {
  examTitle: "2학기 중간",
  schoolName: "가람중",
  grade: "중2",
  analyzedAt: null,
};

describe("buildNaverV3Html", () => {
  it("AI 글의 꺾쇠는 글자로만 — 스크립트 · 이벤트 속성이 HTML 로 살아나지 않는다", () => {
    const html = buildNaverV3Html({
      commentary: commentary(),
      meta,
      questions: FIXTURE_QUESTIONS,
    });
    expect(html).not.toContain("<script");
    expect(html).not.toMatch(/<img[^>]*onerror/i);
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("<strong");
    // 난이도 영문 → 단계(mathlab escapeHtml)
    expect(html).toContain("3단계");
  });

  it("차트 주소가 있으면 그 주소를 img 로(단원 · 변별력 — mathlab 그대로)", () => {
    const html = buildNaverV3Html({
      commentary: commentary(),
      meta,
      questions: FIXTURE_QUESTIONS,
      chartUrls: {
        topicBar: "https://x.test/api/exam-analysis/p1/chart/topic-bar?v=v3",
      },
    });
    expect(html).toContain(
      'src="https://x.test/api/exam-analysis/p1/chart/topic-bar?v=v3"',
    );
  });
});

describe("buildNaverV4Html", () => {
  it("V4 도 AI 글을 이스케이프한다", () => {
    const html = buildNaverV4Html({
      commentary: commentary({
        v4_exam_overview: {
          title: `제목 ${EVIL}`,
          grade: "중2",
          school: null,
          range: "범위",
          total_questions: 6,
          total_points: 100,
          avg_difficulty_label: "보통",
          peak_difficulty: "5",
          one_liner: "한 줄",
        },
      } as Partial<CommentaryResult>),
      meta: {
        examTitle: "2학기 중간",
        schoolName: null,
        grade: "중2",
        analyzedAt: null,
      } as never,
    } as never);
    expect(html).not.toContain("<script");
    expect(html).not.toMatch(/<img[^>]*onerror/i);
  });
});

describe("총평 템플릿", () => {
  it("기본 템플릿은 알려진 블록만 담는다 · 깨진 값은 기본으로", () => {
    for (const b of DEFAULT_TEMPLATE.blocks) {
      expect(BLOCK_IDS).toContain(b.id);
    }
    expect(parseTemplateConfig(null)).toEqual(DEFAULT_TEMPLATE);
    expect(
      parseTemplateConfig({ blocks: [{ id: "없는블록" }] }).blocks.map(
        (b) => b.id,
      ),
    ).not.toContain("없는블록");
  });

  it("프리셋은 모두 템플릿으로 바뀐다", () => {
    expect(COMMENTARY_PRESETS.length).toBeGreaterThan(0);
    for (const p of COMMENTARY_PRESETS) {
      const cfg = presetToConfig(p);
      expect(cfg.blocks.length).toBeGreaterThan(0);
      expect(getPreset(p.id)).toBe(p);
    }
    expect(getPreset("없는프리셋")).toBeNull();
  });
});

describe("네이버 캡처 서명 · 총평 결과 읽기", () => {
  it("같은 입력은 같은 서명 · 문항이 바뀌면 다른 서명", () => {
    const base = {
      commentary: commentary() as unknown as Record<string, unknown>,
      questions: FIXTURE_QUESTIONS,
      meta: {
        examTitle: "t",
        grade: "중2",
        schoolName: null,
        totalQuestions: 6,
        totalPoints: 100,
      },
      layoutSig: "magazine",
      registryBlocks: [{ id: "intro", variants: [{ id: "a" }] }],
    };
    const a = buildNaverCaptureSig(base as never);
    expect(buildNaverCaptureSig(base as never)).toBe(a);
    const changed = {
      ...base,
      questions: FIXTURE_QUESTIONS.map((q, i) =>
        i === 0 ? { ...q, difficulty: "5" } : q,
      ),
    };
    expect(buildNaverCaptureSig(changed as never)).not.toBe(a);
  });

  it("총평 결과 읽기 — 실패 사유는 사용자 문구로", () => {
    expect(
      readCommentaryOutcome({
        data: [
          {
            agentType: "commentary",
            status: "completed",
            result: { overall_comment: "x" },
          },
        ],
      }).completed,
    ).toBe(true);
    // 결과가 빈 객체면 «완료»가 아니다(HTTP 성공 ≠ 총평 성공)
    expect(
      readCommentaryOutcome({
        data: [{ agentType: "commentary", status: "completed", result: {} }],
      }).completed,
    ).toBe(false);
    const failed = readCommentaryOutcome({
      data: [
        {
          agentType: "commentary",
          status: "failed",
          error: "AI 응답을 받지 못했습니다",
        },
      ],
    });
    expect(failed.completed).toBe(false);
    expect(failed.error).toBeTruthy();
  });
});
