import type { Metadata } from "next";
import { Suspense } from "react";
import AccountActivity from "@/components/account/AccountActivity";
import DevLauncherGate from "@/components/dev-launcher/DevLauncherGate";
import ClientErrorLog from "@/components/errorLog/ClientErrorLog";
import { DEV_RANDOM_UUID_POLYFILL } from "@/lib/devRandomUuidPolyfill";
// sumaek: KaTeX CSS 는 루트에서 한 번만. 일부 라우트만 로드하면 MathML 이 이중으로 보인다.
import "katex/dist/katex.min.css";
import "./globals.css";
import { notoSerifKR, pretendard } from "./fonts";

export const metadata: Metadata = {
  title: "오늘 수학",
  description: "진도 기반 수학 시험지 자동 출제",
  // 외부 수집 차단(원장님 2026-12-23) — 검색 · AI 수집에 안 남긴다. next.config 의 X-Robots-Tag 와 한 벌.
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true },
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="ko"
      className={`h-full antialiased ${pretendard.variable} ${notoSerifKR.variable}`}
    >
      {process.env.NODE_ENV === "development" ? (
        <head>
          {/* 개발 서버를 HTTP · IP(테일스케일)로 열 때만 — src/lib/devRandomUuidPolyfill.ts */}
          <script
            dangerouslySetInnerHTML={{ __html: DEV_RANDOM_UUID_POLYFILL }}
          />
        </head>
      ) : null}
      <body className="flex min-h-full flex-col">
        <Suspense fallback={null}>
          <AccountActivity />
        </Suspense>
        {/* 브라우저 오류 보고 — 그리는 것 없음(src/lib/errorLog/clientReporter.ts) */}
        <ClientErrorLog />
        {children}
        {/* 개발 화면 바로가기 — 승인된 최고관리자에게만 서는 떠 있는 단추(2026-12-11). 다른 요청에는 아무것도 안 내린다 */}
        <Suspense fallback={null}>
          <DevLauncherGate />
        </Suspense>
      </body>
    </html>
  );
}
