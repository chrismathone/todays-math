/**
 * «블로그용 총평지» — mathlab `AnalysisDetail.tsx::handleCopyNaverImages`(598–739)의 차례 그대로.
 *
 * 펼친 총평지(`.v3`)의 최상위 블록을 하나씩 PNG 로 떠서(`modern-screenshot`, 누를 때만 싣는다)
 * 공개 버킷에 올리고, [그림 + 그 아래 요약 글] 을 되풀이한 HTML 을 클립보드에 넣는다. 끝에 복사 셈을 한 번 남긴다.
 * 같은 내용 · 같은 짜임이면 3일 동안 이 브라우저에 둔 주소를 다시 쓴다(서버 정리 주기와 같다).
 *
 * 화면(DOM · 클립보드 · 저장소)은 바깥에서 넣어 준다 — 그래야 차례와 문구를 시험으로 지킨다.
 * mathlab 의 데모 계정 분기(미리 구운 그림)는 오늘수학에 데모 계정이 없어 옮기지 않았다.
 */
import { readExamRound } from "@/lib/exam-analysis/shared/exam-round";
import { koImg } from "@/lib/exam-analysis/section-blocks";

import { clipCaption } from "./v3/blocks/registry";

/** 클라 캐시 유효기간 — 서버 정리(3일)와 같다. 지나면 다시 뜬다(서버가 이미 지웠을 수 있다) */
export const BLOG_SHEET_CACHE_TTL_MS = 3 * 24 * 60 * 60 * 1000;
/** 네이버 문서 너비 표시 폭 */
export const BLOG_SHEET_DISPLAY_W = 720;

export interface BlogSheetBlock {
  url: string;
  summary: string;
}

/** 이 시험지의 캡처 캐시 열쇠(브라우저 저장소) */
export const blogSheetCacheKey = (paperId: string) =>
  `todaysmath_naver_sec_${paperId}_std`;

/**
 * 그림 아래 요약 글 — 블록이 스스로 정한 요약(`data-block-summary`)이 1순위,
 * 없으면 머리글 + 첫 문장(별도 컴포넌트가 뿌리를 만드는 블록용).
 */
export function blogSheetCaption(input: {
  declared?: string | null;
  heading: string;
  para: string;
}): string {
  const declared = input.declared?.trim();
  if (declared) return clipCaption(koImg(declared));
  const firstSentence = input.para.split(/(?<=[.?!。])\s/)[0] || "";
  const merged = [input.heading, firstSentence].filter(Boolean).join(" — ");
  return clipCaption(koImg(merged));
}

/** 첫 그림 요약 앞에 붙는 «학교 연도 학기 시험종류»(검색 노출) — 회차는 examScope → 제목 순 */
export function blogSheetExamLabel(paper: {
  schoolName: string | null;
  title?: string | null;
  examScope?: unknown;
}): string {
  const parts: string[] = [];
  if (paper.schoolName?.trim()) parts.push(paper.schoolName.trim());
  const round = readExamRound(paper);
  const tail: string[] = [];
  if (round.year) tail.push(`${round.year}년`);
  if (round.semester) tail.push(`${round.semester}학기`);
  if (round.categoryKo) tail.push(`${round.categoryKo}고사`);
  if (tail.length) parts.push(tail.join(" "));
  return koImg(parts.join(" ")).trim();
}

const esc = (t: string) =>
  t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** 네이버 블로그에 붙여 넣을 본문 HTML — [가운데 그림][아래 요약] 되풀이 */
export function blogSheetHtml(
  blocks: readonly BlogSheetBlock[],
  examLabel: string,
): string {
  const W = BLOG_SHEET_DISPLAY_W;
  return `<div style="width:${W}px;max-width:100%;">${blocks
    .map((b, idx) => {
      const cap =
        idx === 0 && examLabel
          ? b.summary
            ? `${examLabel} — ${b.summary}`
            : examLabel
          : b.summary;
      return (
        `<p style="text-align:center;margin:0 0 6px;"><img src="${esc(b.url)}" style="width:${W}px;max-width:100%;" /></p>` +
        (cap
          ? `<p style="font-size:14px;color:#555;line-height:1.75;margin:0 0 30px;word-break:keep-all;">${esc(cap)}</p>`
          : "")
      );
    })
    .join("")}</div>`;
}

export const blogSheetPlain = (blocks: readonly BlogSheetBlock[]) =>
  blocks
    .map((b) => b.summary)
    .filter(Boolean)
    .join("\n\n");

/** 저장된 캡처 — 서명이 같고 3일 안일 때만. 깨진 값은 없는 것으로 */
export function readBlogSheetCache(
  raw: string | null,
  sig: string,
  now: number,
): BlogSheetBlock[] {
  try {
    const cached = JSON.parse(raw || "null") as {
      sig?: unknown;
      savedAt?: unknown;
      blocks?: unknown;
    } | null;
    if (!cached || cached.sig !== sig) return [];
    if (typeof cached.savedAt !== "number") return [];
    if (now - cached.savedAt >= BLOG_SHEET_CACHE_TTL_MS) return [];
    if (!Array.isArray(cached.blocks)) return [];
    return cached.blocks.filter(
      (b): b is BlogSheetBlock =>
        !!b &&
        typeof (b as BlogSheetBlock).url === "string" &&
        typeof (b as BlogSheetBlock).summary === "string",
    );
  } catch {
    return [];
  }
}

/**
 * 저장된 캡처가 있어 [블로그 총평 복사]로 바로 쓸 수 있나 — 단추 이름을 정한다(원장님 2026-12-14
 * «생성인지 복사인지 버튼 구분»). 총평지가 접혀 있어 짜임 서명(서명의 넷째 칸)을 모르면 그 칸만 빼고 견준다.
 */
export function hasBlogSheetCache(
  raw: string | null,
  sig: string,
  now: number,
  layoutKnown: boolean,
): boolean {
  if (layoutKnown) return readBlogSheetCache(raw, sig, now).length > 0;
  try {
    const cachedSig = (JSON.parse(raw || "null") as { sig?: unknown } | null)
      ?.sig;
    if (typeof cachedSig !== "string") return false;
    const drop = (x: string) =>
      x
        .split("|")
        .filter((_, i) => i !== 3)
        .join("|");
    if (drop(cachedSig) !== drop(sig)) return false;
    return readBlogSheetCache(raw, cachedSig, now).length > 0;
  } catch {
    return false;
  }
}

export interface BlogSheetNode {
  /** 블록 요약 · 머리 · 첫 문단 — 요약 글을 짓는 데 쓴다 */
  caption: { declared?: string | null; heading: string; para: string };
}

export interface BlogSheetDeps<N extends BlogSheetNode> {
  paperId: string;
  /** 캡처할 최상위 블록들(바닥글 · 너무 작은 것은 이미 걸렀다) */
  nodes: readonly N[];
  /** 내용 · 짜임 서명(naver-capture-sig) */
  sig: string;
  examLabel: string;
  now: () => number;
  storage: {
    get(key: string): string | null;
    set(key: string, value: string): void;
    remove(key: string): void;
  } | null;
  /** 블록 하나 → PNG dataURL */
  capture(node: N): Promise<string>;
  /** 공개 버킷에 올린 주소 — 실패하면 null */
  upload(section: string, dataUrl: string): Promise<string | null>;
  writeClipboard(html: string, plain: string): Promise<boolean>;
  countCopy(): void;
  onProgress(current: number, total: number, reused: boolean): void;
}

export type BlogSheetOutcome = {
  tone: "done" | "warning" | "error";
  message: string;
  copied: number;
};

/** 차례: 캐시 → (없으면) 뜨기 · 올리기 → 캐시 → 클립보드 → 복사 셈. 문구는 mathlab 그대로 */
export async function copyBlogSheet<N extends BlogSheetNode>(
  d: BlogSheetDeps<N>,
): Promise<BlogSheetOutcome> {
  const cacheKey = blogSheetCacheKey(d.paperId);
  const blocks = readBlogSheetCache(
    d.storage?.get(cacheKey) ?? null,
    d.sig,
    d.now(),
  );
  const reused = blocks.length > 0;
  let captureComplete = true;
  let failedSections = 0;
  d.onProgress(0, reused ? blocks.length : d.nodes.length, reused);

  if (!reused) {
    let i = 0;
    for (const node of d.nodes) {
      i += 1;
      d.onProgress(i, d.nodes.length, false);
      let dataUrl: string;
      try {
        dataUrl = await d.capture(node);
      } catch {
        failedSections += 1;
        continue;
      }
      try {
        const url = await d.upload(`std_s${i}`, dataUrl);
        if (url) blocks.push({ url, summary: blogSheetCaption(node.caption) });
        else failedSections += 1;
      } catch {
        failedSections += 1;
      }
    }
    // 빠짐없이 잡혔을 때만 둔다 — 도중에 화면이 바뀌어 일부만 잡히면 다음 복사가 전체를 다시 뜬다
    captureComplete = d.nodes.length > 0 && blocks.length === d.nodes.length;
    try {
      if (captureComplete)
        d.storage?.set(
          cacheKey,
          JSON.stringify({ sig: d.sig, blocks, savedAt: d.now() }),
        );
      else d.storage?.remove(cacheKey);
    } catch {
      /* 용량 초과 등 — 다음에 다시 뜬다 */
    }
  }

  if (!blocks.length)
    return {
      tone: "error",
      copied: 0,
      message:
        failedSections > 0
          ? `${failedSections}개 구간을 이미지로 만들지 못했습니다. 다시 시도해 주세요.`
          : "캡처/업로드된 섹션이 없습니다",
    };

  const copied = await d.writeClipboard(
    blogSheetHtml(blocks, d.examLabel),
    blogSheetPlain(blocks),
  );
  if (!copied)
    return {
      tone: "error",
      copied: 0,
      message:
        "블로그 총평 복사 실패: 클립보드 복사 실패 — 창을 클릭해 포커스를 둔 뒤 다시 시도하세요",
    };

  d.countCopy();
  if (failedSections > 0)
    return {
      tone: "warning",
      copied: blocks.length,
      message: `${failedSections}개 구간을 이미지로 만들지 못했습니다. 다시 시도해 주세요.`,
    };
  if (captureComplete)
    return {
      tone: "done",
      copied: blocks.length,
      message: `${blocks.length}개 섹션 이미지 + 요약이 복사되었습니다.${reused ? " (저장된 캡처 재사용)" : ""} 네이버 블로그에 붙여넣으세요.`,
    };
  return {
    tone: "error",
    copied: blocks.length,
    message: `일부 섹션만 캡처됐습니다(화면 전환 감지) — ${blocks.length}개만 복사됨. 화면을 그대로 둔 채 [블로그 총평 만들기]를 다시 누르면 전체가 캡처됩니다.`,
  };
}
