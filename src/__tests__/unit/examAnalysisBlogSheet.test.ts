// @vitest-environment node
/**
 * «블로그용 총평지» 차례 — mathlab `handleCopyNaverImages` 그대로(캡처 · 업로드 · 캐시 · 클립보드 · 복사 셈).
 * 화면 · 클립보드 · 저장소는 가짜로 넣는다 — 차례와 문구만 본다.
 */
import { describe, expect, it, vi } from "vitest";
import { koImg } from "@/lib/exam-analysis/section-blocks";

import {
  BLOG_SHEET_CACHE_TTL_MS,
  blogSheetCacheKey,
  blogSheetCaption,
  blogSheetExamLabel,
  blogSheetHtml,
  copyBlogSheet,
  readBlogSheetCache,
  type BlogSheetDeps,
  type BlogSheetNode,
  hasBlogSheetCache,
} from "@/components/exam-analysis/commentary/blogSheet";

const node = (declared: string): BlogSheetNode => ({
  caption: { declared, heading: "", para: "" },
});

function memoryStorage(seed: Record<string, string> = {}) {
  const m = new Map(Object.entries(seed));
  return {
    map: m,
    get: (k: string) => m.get(k) ?? null,
    set: (k: string, v: string) => void m.set(k, v),
    remove: (k: string) => void m.delete(k),
  };
}

function deps(
  over: Partial<BlogSheetDeps<BlogSheetNode>> = {},
): BlogSheetDeps<BlogSheetNode> & {
  clip: ReturnType<typeof vi.fn>;
  count: ReturnType<typeof vi.fn>;
  up: ReturnType<typeof vi.fn>;
} {
  const clip = vi.fn(async () => true);
  const count = vi.fn();
  const up = vi.fn(
    async (section: string) => `https://cdn.test/naver/${section}.png`,
  );
  return {
    paperId: "p1",
    nodes: [node("머리 요약"), node("지표 요약")],
    sig: "sig-1",
    examLabel: "한빛중 2026년 1학기 중간고사",
    now: () => 1_000_000,
    storage: memoryStorage(),
    capture: async () => "data:image/png;base64,AAAA",
    upload: up,
    writeClipboard: clip,
    countCopy: count,
    onProgress: () => {},
    clip,
    count,
    up,
    ...over,
  };
}

describe("블로그용 총평지 — 글 조각", () => {
  it("요약은 블록이 정한 문장이 먼저 · 없으면 머리 — 첫 문장 · Lv 는 «단계»로", () => {
    expect(
      blogSheetCaption({
        declared: "킬러 Lv4 두 문항",
        heading: "h",
        para: "p",
      }),
    ).toBe("킬러 4단계 두 문항");
    expect(
      blogSheetCaption({
        heading: "출제 특징",
        para: "함수가 늘었다. 둘째 문장은 빠진다.",
      }),
    ).toBe("출제 특징 — 함수가 늘었다.");
  });

  it("캡션의 수식은 평문으로 · 난이도 영문은 한글로(네이버는 KaTeX 를 못 그린다)", () => {
    expect(koImg("$\\frac{1}{2}$ 와 Lv3 · Level 5")).toBe(
      "1/2 와 3단계 · 5단계",
    );
  });

  it("시험 이름은 학교 · 연도 · 학기 · 시험 종류(examScope)", () => {
    expect(
      blogSheetExamLabel({
        schoolName: " 한빛중 ",
        title: "중2 수학",
        examScope: { examYear: 2026, examSemester: 1, examCategory: "MIDTERM" },
      }),
    ).toBe("한빛중 2026년 1학기 중간고사");
    expect(blogSheetExamLabel({ schoolName: null, title: "" })).toBe("");
  });

  it("본문 HTML — 첫 그림 요약 앞에만 시험 이름 · 글은 이스케이프", () => {
    const html = blogSheetHtml(
      [
        { url: "https://a/1.png", summary: "첫 <요약>" },
        { url: "https://a/2.png", summary: "" },
      ],
      "한빛중",
    );
    expect(html).toContain("한빛중 — 첫 &lt;요약&gt;");
    expect(html.match(/<img /g)).toHaveLength(2);
    // 요약이 빈 둘째 그림에는 요약 줄이 없다
    expect(html.match(/font-size:14px/g)).toHaveLength(1);
  });

  it("캐시는 서명이 같고 3일 안일 때만 · 깨진 값은 없는 것", () => {
    const raw = JSON.stringify({
      sig: "s",
      savedAt: 0,
      blocks: [{ url: "u", summary: "x" }, { url: 3 }],
    });
    expect(readBlogSheetCache(raw, "s", 10)).toEqual([
      { url: "u", summary: "x" },
    ]);
    expect(readBlogSheetCache(raw, "다른", 10)).toEqual([]);
    expect(readBlogSheetCache(raw, "s", BLOG_SHEET_CACHE_TTL_MS)).toEqual([]);
    expect(readBlogSheetCache("{깨짐", "s", 0)).toEqual([]);
  });
});

describe("블로그용 총평지 — 차례", () => {
  it("블록마다 뜨고 std_s{번호} 로 올린다 → 캐시 → 클립보드 → 복사 셈 한 번", async () => {
    const d = deps();
    const out = await copyBlogSheet(d);
    expect(d.up.mock.calls.map((c) => c[0])).toEqual(["std_s1", "std_s2"]);
    expect(d.clip).toHaveBeenCalledTimes(1);
    expect(d.clip.mock.calls[0]![0]).toContain(
      "한빛중 2026년 1학기 중간고사 — 머리 요약",
    );
    expect(d.count).toHaveBeenCalledTimes(1);
    expect(out).toEqual({
      tone: "done",
      copied: 2,
      message:
        "2개 섹션 이미지 + 요약이 복사되었습니다. 네이버 블로그에 붙여넣으세요.",
    });
    const saved = JSON.parse(
      (d.storage as ReturnType<typeof memoryStorage>).map.get(
        blogSheetCacheKey("p1"),
      )!,
    );
    expect(saved).toMatchObject({ sig: "sig-1", savedAt: 1_000_000 });
  });

  it("같은 서명이면 다시 뜨지 않고 저장된 주소를 쓴다", async () => {
    const storage = memoryStorage({
      [blogSheetCacheKey("p1")]: JSON.stringify({
        sig: "sig-1",
        savedAt: 999_000,
        blocks: [{ url: "https://cdn.test/old.png", summary: "옛 요약" }],
      }),
    });
    const capture = vi.fn();
    const d = deps({ storage, capture });
    const out = await copyBlogSheet(d);
    expect(capture).not.toHaveBeenCalled();
    expect(d.up).not.toHaveBeenCalled();
    expect(out.message).toBe(
      "1개 섹션 이미지 + 요약이 복사되었습니다. (저장된 캡처 재사용) 네이버 블로그에 붙여넣으세요.",
    );
  });

  it("한 구간이 실패하면 나머지는 복사하되 알리고, 캐시는 지운다", async () => {
    const storage = memoryStorage({ [blogSheetCacheKey("p1")]: "옛것" });
    let n = 0;
    const d = deps({
      storage,
      capture: async () => {
        n += 1;
        if (n === 1) throw new Error("캡처 실패");
        return "data:image/png;base64,AAAA";
      },
    });
    const out = await copyBlogSheet(d);
    // 실패한 구간의 번호는 건너뛴다(mathlab 그대로 — 이름이 차례를 따른다)
    expect(d.up.mock.calls.map((c) => c[0])).toEqual(["std_s2"]);
    expect(out).toEqual({
      tone: "warning",
      copied: 1,
      message: "1개 구간을 이미지로 만들지 못했습니다. 다시 시도해 주세요.",
    });
    expect(storage.map.has(blogSheetCacheKey("p1"))).toBe(false);
    expect(d.count).toHaveBeenCalledTimes(1);
  });

  it("하나도 못 올리면 복사하지 않고 셈도 남기지 않는다", async () => {
    const d = deps({ upload: async () => null });
    const out = await copyBlogSheet(d);
    expect(out.tone).toBe("error");
    expect(out.message).toBe(
      "2개 구간을 이미지로 만들지 못했습니다. 다시 시도해 주세요.",
    );
    expect(d.clip).not.toHaveBeenCalled();
    expect(d.count).not.toHaveBeenCalled();
  });

  it("클립보드가 거절하면 셈을 남기지 않는다", async () => {
    const d = deps({ writeClipboard: async () => false });
    const out = await copyBlogSheet(d);
    expect(out.tone).toBe("error");
    expect(out.message).toContain("클립보드 복사 실패");
    expect(d.count).not.toHaveBeenCalled();
  });
});

describe("블로그 총평 — 만들기 / 복사 단추를 가르는 저장 캡처 판정", () => {
  const sig = "v6|a|b|LAYOUT|m|r";
  const raw = (over: Record<string, unknown> = {}) =>
    JSON.stringify({
      sig,
      savedAt: 1_000,
      blocks: [{ url: "https://x/1.png", summary: "요약" }],
      ...over,
    });
  it("짜임까지 알면 서명이 같아야 «복사»", () => {
    expect(hasBlogSheetCache(raw(), sig, 2_000, true)).toBe(true);
    expect(hasBlogSheetCache(raw(), "v6|a|b|OTHER|m|r", 2_000, true)).toBe(
      false,
    );
  });
  it("접혀 있어 짜임을 모르면 짜임 칸만 빼고 견준다", () => {
    expect(hasBlogSheetCache(raw(), "v6|a|b|x|m|r", 2_000, false)).toBe(true);
    expect(hasBlogSheetCache(raw(), "v6|CHANGED|b|x|m|r", 2_000, false)).toBe(
      false,
    );
  });
  it("저장이 없거나 · 깨졌거나 · 오래됐거나 · 비었으면 «만들기»", () => {
    expect(hasBlogSheetCache(null, sig, 2_000, false)).toBe(false);
    expect(hasBlogSheetCache("{", sig, 2_000, false)).toBe(false);
    expect(
      hasBlogSheetCache(raw(), sig, 1_000 + 4 * 24 * 3600 * 1000, true),
    ).toBe(false);
    expect(hasBlogSheetCache(raw({ blocks: [] }), sig, 2_000, true)).toBe(
      false,
    );
  });
});
