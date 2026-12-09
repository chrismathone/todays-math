// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { v2ReportOverflow } from "@/lib/examReport/v2/overflowDom";

/** jsdom 에는 배치가 없다 — 잰 값을 박아 판정만 본다. 실제 Chromium 은 pdfServer 와 화면이 같은 함수를 부른다. */
function box(el: Element, top: number, height: number) {
  el.getBoundingClientRect = () =>
    ({
      top,
      bottom: top + height,
      height,
      left: 0,
      right: 600,
      width: 600,
    }) as DOMRect;
  Object.defineProperty(el, "clientHeight", { value: height });
  Object.defineProperty(el, "scrollHeight", {
    value: height,
    configurable: true,
  });
  Object.defineProperty(el, "clientWidth", { value: 600 });
  Object.defineProperty(el, "scrollWidth", { value: 600 });
}
function sheet(blocks: [number, number][]) {
  const page = document.createElement("div");
  page.dataset.examReportPage = "V2";
  const s = document.createElement("div");
  s.className = "v2-sheet";
  page.append(s);
  box(s, 0, 1123);
  for (const [top, height] of blocks) {
    const b = document.createElement("div");
    s.append(b);
    box(b, top, height);
  }
  const foot = document.createElement("footer");
  foot.className = "v2-foot";
  s.append(foot);
  box(foot, 1073, 20);
  return page;
}

describe("성적표 v2 넘침 검사", () => {
  it("바닥글 위에서 끝나면 넘침이 아니다", () => {
    const root = document.createElement("div");
    root.append(
      sheet([
        [53, 100],
        [170, 800],
      ]),
      sheet([[53, 900]]),
    );
    expect(v2ReportOverflow(root)).toBe(0);
  });

  it("바닥글을 덮는 쪽의 번호를 돌려준다", () => {
    const root = document.createElement("div");
    root.append(
      sheet([[53, 100]]),
      sheet([
        [53, 900],
        [960, 140],
      ]),
    );
    expect(v2ReportOverflow(root)).toBe(2);
  });

  it("블록 안에서 넘쳐 숨은 글도 넘침이다", () => {
    const root = document.createElement("div");
    const page = sheet([[53, 100]]);
    const block = page.querySelector(".v2-sheet > div")!;
    Object.defineProperty(block, "scrollHeight", { value: 160 });
    root.append(page);
    expect(v2ReportOverflow(root)).toBe(1);
  });

  it("v2 가 아닌 지면은 보지 않는다", () => {
    const root = document.createElement("div");
    const page = sheet([[53, 1100]]);
    page.dataset.examReportPage = "S1";
    root.append(page);
    expect(v2ReportOverflow(root)).toBe(0);
  });
});
