/**
 * 듣기평가 연습 인쇄 — 가림 규칙은 이 화면이 인쇄할 때만 걸린다(검토 B1 · 2026-12-11).
 *
 * 연습 A4 의 인쇄 CSS 가 `body > :not(.printRoot) { display: none }` 를 늘 걸어, 영어듣기를 한 번 연 작업실에서는 다른 기능의
 * 인쇄(수학 시험지 편집기 · Ctrl+P)가 빈 종이가 됐다. 가림은 인쇄 작업이 있는 동안 몸에 다는 표지(`data-practice-printing`)
 * 아래에서만 건다. jsdom 은 CSS 를 계산하지 않으니(`css: false`) 두 가지를 잰다 — 표지가 인쇄하는 동안만 붙는가,
 * 모듈 CSS 의 `body` 규칙이 모두 그 표지 아래에 있는가. 실제 계산된 스타일은 `scripts/qa/listening-practice-teacher/shots.mjs`
 * 가 3005 에서 print 매체로 잰다(인쇄 작업이 없을 때 앱 뿌리가 보이는가).
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  PRINTING_FLAG,
  usePrinter,
} from "@/components/english/listening/practice-teacher/print";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function Harness() {
  const { print, portal } = usePrinter();
  return (
    <>
      <button type="button" onClick={() => print([<p key="a">지면</p>])}>
        찍기
      </button>
      {portal}
    </>
  );
}

const dir = path.join(
  process.cwd(),
  "src/components/english/listening/practice-teacher",
);

describe("인쇄 가림의 범위", () => {
  it("몸의 표지는 인쇄하는 동안만 붙고, 끝나면(afterprint) 걷힌다", async () => {
    const printSpy = vi.spyOn(window, "print").mockImplementation(() => {});
    render(<Harness />);
    expect(document.body.hasAttribute(PRINTING_FLAG)).toBe(false);
    await act(async () => {
      screen.getByRole("button", { name: "찍기" }).click();
    });
    expect(document.body.hasAttribute(PRINTING_FLAG)).toBe(true);
    await vi.waitFor(() => expect(printSpy).toHaveBeenCalledTimes(1));
    act(() => {
      window.dispatchEvent(new Event("afterprint"));
    });
    expect(document.body.hasAttribute(PRINTING_FLAG)).toBe(false);
    expect(document.querySelector("[data-print-root]")).toBeNull();
  });

  it("화면이 사라져도(작업실이 영역을 닫음) 표지가 남지 않는다", async () => {
    vi.spyOn(window, "print").mockImplementation(() => {});
    const { unmount } = render(<Harness />);
    await act(async () => {
      screen.getByRole("button", { name: "찍기" }).click();
    });
    expect(document.body.hasAttribute(PRINTING_FLAG)).toBe(true);
    unmount();
    expect(document.body.hasAttribute(PRINTING_FLAG)).toBe(false);
  });

  it("모듈 CSS 의 body 규칙은 모두 인쇄 표지 아래에 있다(다른 인쇄를 가리지 않는다)", () => {
    for (const file of [
      "reportPaper.module.css",
      "../../../check-sheet/checkSheet.module.css",
    ]) {
      const css = readFileSync(path.join(dir, file), "utf8").replace(
        /\/\*[\s\S]*?\*\//g,
        "",
      );
      // `{` 앞의 글(선택자 · @media)만 — 규칙 몸의 글은 `;` 와 `}` 로 끊긴다
      const selectors = [...css.matchAll(/([^{};]+)\{/g)]
        .flatMap((m) => m[1]!.split(","))
        .map((sel) => sel.trim())
        .filter((sel) => /\bbody\b/.test(sel));
      if (file === "reportPaper.module.css")
        expect(selectors.length, "가림 규칙이 사라졌다").toBeGreaterThan(0);
      for (const sel of selectors)
        expect(sel, `${file}: ${sel}`).toContain(`[${PRINTING_FLAG}]`);
    }
  });
});
