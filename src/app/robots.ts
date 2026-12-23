import type { MetadataRoute } from "next";

/**
 * 모든 수집기에 전부 막는다 (원장님 2026-12-23 — 외부 수집 차단, src/lib/crawlerBlock.ts).
 * 오늘의 수학 · 오늘의 영어는 학원 안에서만 쓰는 서비스라 검색에 나올 화면이 없다. sitemap 도 내지 않는다.
 */
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", disallow: "/" }] };
}
