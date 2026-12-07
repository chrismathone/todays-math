/**
 * V3 총평 "섹션 이미지" 생성기 (서버 전용) — 네이버 블로그 복사용.
 *
 * 파이프라인: satori(JSX → SVG, 폰트 임베드 X) → @resvg/resvg-js(SVG → PNG, 폰트 파일).
 * 네이버 SmartEditor가 매거진 HTML(div배경/flex/table)을 뭉개는 한계를 이미지로 우회.
 *
 * - 브라우저 불필요(Vercel 친화) — html2canvas는 Tailwind v4 oklch로 깨지므로 미사용.
 * - 폰트: Noto Sans KR(본문) + Noto Serif KR(헤드라인) OTF. resvg는 woff2 미지원 → OTF.
 * - 순수 블록/요약 로직은 section-blocks.ts(클라이언트-세이프)에 분리.
 *
 * ⚠️ satori는 KaTeX 렌더 불가 → 이미지 텍스트는 koImg()로 평문화(+난이도 영문→단계).
 *
 * 오늘의수학 이식: mathlab 그대로 — 바꾼 것은 글꼴(저장소 파일 · 시스템 글꼴 없음)뿐이다.
 */

import React from "react";
import satori from "satori";
import {
  koImg,
  type SectionMeta,
  SECTION_IMAGE_VERSION,
  RENDERABLE_SECTION_KEYS,
} from "./section-blocks";
import { RESVG_FAMILY, SECTION_FONTS, loadImageFonts } from "./image-fonts";
export { SECTION_IMAGE_VERSION, RENDERABLE_SECTION_KEYS };
export type { SectionMeta };
// Turbopack 네이티브 모듈 정적 import 회피 → 런타임 require (chart-image-generator 패턴)
/* eslint-disable @typescript-eslint/no-require-imports -- 네이티브 모듈(serverExternalPackages)은 실행 때 require */
const getResvg = () =>
  require("@resvg/resvg-js").Resvg as typeof import("@resvg/resvg-js").Resvg;
/* eslint-enable @typescript-eslint/no-require-imports */

// 오늘의수학 이식: mathlab 은 jsdelivr 의 Noto Sans/Serif CJK KR OTF 를 tmpdir 로 받아 썼다.
// 저장소의 Noto Sans KR TTF · Noto Serif KR OTF 를 읽는다(`image-fonts.ts`) — 하나라도 없으면 던진다.
async function ensureSectionFonts() {
  const loaded = await loadImageFonts(SECTION_FONTS);
  return {
    satoriFonts: loaded.map((f) => ({
      name: f.family,
      data: f.data,
      weight: f.weight,
      style: "normal" as const,
    })),
    fontFiles: loaded.map((f) => f.absPath),
  };
}

const SECTION_IMG_WIDTH = 720;

/**
 * satori 가 적은 글꼴 이름 → resvg 가 찾는 파일 안 이름(오늘의수학 이식에서 더함).
 * satori 는 이름을 소문자로 적고(`noto serif kr`), 이름 없는 글은 `serif` 로 적는다(배치는 첫 글꼴 = 고딕으로 쟀다).
 * resvg 는 대소문자까지 맞아야 찾는다 — 안 맞으면 «글자가 있는 아무 글꼴»로 그려 명조 머리글이 고딕으로 나온다.
 */
function toResvgFamilies(svg: string): string {
  const sans = RESVG_FAMILY["Noto Sans KR"];
  const serif = RESVG_FAMILY["Noto Serif KR"];
  return svg.replace(/font-family="([^"]*)"/g, (_m, fam: string) => {
    const f = fam.trim().toLowerCase();
    if (f === "noto serif kr") return `font-family="${serif}"`;
    return `font-family="${sans}"`; // 'noto sans kr' · 'serif'(이름 없는 글) · 그 밖
  });
}

/** satori React 트리 → SVG(글꼴 임베드 없음 · 이름은 resvg 가 찾는 이름) */
export async function renderNodeToSvg(
  node: React.ReactNode,
  width = SECTION_IMG_WIDTH,
): Promise<string> {
  const { satoriFonts } = await ensureSectionFonts();
  const svg = await satori(node as React.ReactElement, {
    width,
    fonts: satoriFonts.map((f) => ({
      name: f.name,
      data: f.data,
      weight: f.weight,
      style: f.style,
    })),
    embedFont: false, // resvg가 fontFiles로 렌더 (SVG 경량화)
  });
  return toResvgFamilies(svg);
}

/** satori React 트리 → PNG Buffer (resvg 래스터, 2x 크기) */
export async function renderNodeToPng(
  node: React.ReactNode,
  width = SECTION_IMG_WIDTH,
): Promise<Buffer> {
  const { fontFiles } = await ensureSectionFonts();
  const svg = await renderNodeToSvg(node, width);
  const Resvg = getResvg();
  const resvg = new Resvg(svg, {
    fitTo: { mode: "width", value: width * 2 },
    // 시스템 글꼴을 섞지 않는다 — 로컬과 운영의 그림이 같게.
    font: {
      fontFiles,
      loadSystemFonts: false,
      defaultFontFamily: RESVG_FAMILY["Noto Sans KR"],
    },
  });
  return Buffer.from(resvg.render().asPng());
}

// ── 색상 토큰 (V3 NYT 톤) ──
const C = {
  ink: "#121212",
  red: "#BF1722",
  amber: "#FFA940",
  green: "#2F7B3A",
};

function s(v: unknown): string {
  return typeof v === "string" ? v : "";
}

// ── 섹션: 인트로 (헤드라인 + dek + KPI 바) ──
function HeadlineKpiSection(props: {
  kicker: string;
  headline: string;
  dek: string;
  avgDifficulty: string;
  killerPct: number;
  essayCount: number;
  totalPoints: number;
}): React.ReactElement {
  const {
    kicker,
    headline,
    dek,
    avgDifficulty,
    killerPct,
    essayCount,
    totalPoints,
  } = props;
  const kpi = (
    label: string,
    value: string,
    unit: string,
    color: string,
    border: boolean,
  ) => (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        flex: 1,
        padding: "22px 8px",
        borderRight: border ? "1px solid #333" : "none",
      }}
    >
      <div
        style={{
          display: "flex",
          fontSize: 11,
          letterSpacing: 1.4,
          color: "#888",
          fontWeight: 700,
          marginBottom: 6,
        }}
      >
        {label}
      </div>
      <div style={{ display: "flex", alignItems: "flex-end" }}>
        <span
          style={{
            fontFamily: "Noto Serif KR",
            fontSize: 34,
            fontWeight: 700,
            color,
            lineHeight: 1,
          }}
        >
          {value}
        </span>
        <span
          style={{
            fontSize: 13,
            color: "#888",
            marginLeft: 2,
            marginBottom: 3,
          }}
        >
          {unit}
        </span>
      </div>
    </div>
  );
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: SECTION_IMG_WIDTH,
        backgroundColor: "#fff",
        padding: "34px 36px 28px",
      }}
    >
      <div
        style={{
          display: "flex",
          fontSize: 12,
          letterSpacing: 1.6,
          color: C.red,
          fontWeight: 700,
          marginBottom: 14,
        }}
      >
        {koImg(kicker)}
      </div>
      <div
        style={{
          display: "flex",
          fontFamily: "Noto Serif KR",
          fontSize: 40,
          fontWeight: 700,
          color: C.ink,
          lineHeight: 1.25,
          letterSpacing: -1,
          marginBottom: 18,
        }}
      >
        {koImg(headline)}
      </div>
      <div
        style={{
          display: "flex",
          fontSize: 17,
          color: "#333",
          lineHeight: 1.7,
          marginBottom: 26,
        }}
      >
        {koImg(dek)}
      </div>
      <div
        style={{ display: "flex", backgroundColor: "#121212", borderRadius: 2 }}
      >
        {kpi("평균 난이도", avgDifficulty, "/5", C.amber, true)}
        {kpi("킬러 비중", String(killerPct), "%", "#fff", true)}
        {kpi("서술형", String(essayCount), "문항", "#fff", true)}
        {kpi("총 배점", String(totalPoints), "점", C.green, false)}
      </div>
    </div>
  );
}

type SectionKpi = {
  avgDifficulty: string;
  killerPct: number;
  essayCount: number;
};

/** 섹션 key → satori PNG. (section-image 엔드포인트가 호출) */
export async function renderSectionImage(
  key: string,
  c: Record<string, unknown>,
  meta: SectionMeta,
  kpi: SectionKpi,
): Promise<Buffer | null> {
  const node = sectionNode(key, c, meta, kpi);
  return node ? renderNodeToPng(node) : null;
}

/** 섹션 key → SVG(글꼴 이름 확인 · 시험용). 그릴 수 없는 key 는 null */
export async function renderSectionSvg(
  key: string,
  c: Record<string, unknown>,
  meta: SectionMeta,
  kpi: SectionKpi,
): Promise<string | null> {
  const node = sectionNode(key, c, meta, kpi);
  return node ? renderNodeToSvg(node) : null;
}

function sectionNode(
  key: string,
  c: Record<string, unknown>,
  meta: SectionMeta,
  kpi: SectionKpi,
): React.ReactElement | null {
  switch (key) {
    case "intro":
      return HeadlineKpiSection({
        kicker: s(c.blog_kicker) || "시험 분석",
        headline: s(c.blog_headline) || "시험 총평",
        dek: s(c.blog_dek),
        avgDifficulty: kpi.avgDifficulty,
        killerPct: kpi.killerPct,
        essayCount: kpi.essayCount,
        totalPoints: meta.totalPoints,
      });
    default:
      return null;
  }
}
