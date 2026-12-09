import { mkdirSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { inflateSync } from "node:zlib";
import { expect, test } from "@playwright/test";

/** PDF 에 실린 글꼴 이름(/BaseFont · 글꼴 설명의 /FontName) — 압축 안 된 사전과 FlateDecode 개체 흐름 둘 다에서. */
function pdfFontNames(pdf: Buffer) {
  const texts = [pdf.toString("latin1")];
  const stream = /stream\r?\n/g;
  for (let m; (m = stream.exec(texts[0]));) {
    const start = m.index + m[0].length;
    const end = texts[0].indexOf("endstream", start);
    try {
      texts.push(inflateSync(pdf.subarray(start, end)).toString("latin1"));
    } catch {
      /* 압축이 아니거나 글꼴 자료 */
    }
  }
  const names = new Set<string>();
  for (const text of texts)
    for (const [, name] of text.matchAll(
      /\/(?:BaseFont|FontName)\s*\/([^\s/<>[\]()]+)/g,
    ))
      names.add(name.replace(/^[A-Z]{6}\+/, ""));
  return [...names].sort();
}

/**
 * 서버 PDF 경로 그대로(쿠키 없는 렌더러 · 빈 문서 출처 · 출입 규칙 · CORS — 교훈 2026-10-18) 한마디의 글 기호가
 * 실은 글꼴로 찍히는지 본다. 운영(Sparticuz)에는 대체 글꼴이 없으니 PDF 에 실린 글꼴이 우리 글꼴뿐이어야 한다.
 */
test.setTimeout(180_000);
test("서버 PDF — 한마디의 ✔ ☺ ❤ 가 실은 글꼴로 찍히고 다른 글꼴이 섞이지 않는다", async () => {
  const note =
    "이번 달 정말 잘했어요 ♥ 서술형을 끝까지 풀어 낸 점이 좋았습니다 ✔\n숙제는 빠짐없이 ★★★ 다음 달도 힘내요 ☺ ❤ ∠ ∴";
  const out = path.join(process.cwd(), "test-results", "exam-report-v2-note");
  mkdirSync(out, { recursive: true });
  const file = path.join(out, "symbols.pdf");
  execFileSync(
    "npx",
    [
      "tsx",
      "--require",
      "./e2e/exam-report-v2-note/server-only-stub.cjs",
      "e2e/exam-report-v2-note/symbols-pdf.ts",
      test.info().project.use.baseURL!,
      file,
      note,
    ],
    { stdio: "inherit", timeout: 120_000 },
  );
  const pdf = readFileSync(file);
  const fonts = pdfFontNames(pdf);
  console.log("PDF 글꼴", fonts);
  expect(fonts.some((f) => /ReportSymbols/.test(f))).toBe(true);
  expect(fonts.some((f) => /Pretendard/.test(f))).toBe(true);
  expect(
    fonts.filter(
      (f) => !/^(Pretendard|ReportSymbols|NotoSerifKR|KaTeX)/.test(f),
    ),
  ).toEqual([]);
});
