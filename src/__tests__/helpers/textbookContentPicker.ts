import { fireEvent, screen, within } from "@testing-library/react";
import { afterAll, beforeAll } from "vitest";

/** jsdom 에는 모달 API 가 없다 — 창을 여는 시험 파일이 머리에서 한 번 부른다. 실제 초점 잠금은 브라우저 시험이 본다. */
export function installDialogPolyfill() {
  const names = ["showModal", "close"] as const;
  const originals = names.map((name) =>
    Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, name),
  );
  beforeAll(() => {
    Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
      configurable: true,
      value: function (this: HTMLDialogElement) {
        this.setAttribute("open", "");
      },
    });
    Object.defineProperty(HTMLDialogElement.prototype, "close", {
      configurable: true,
      value: function (this: HTMLDialogElement) {
        this.removeAttribute("open");
      },
    });
  });
  afterAll(() =>
    names.forEach((name, i) => {
      const original = originals[i];
      if (original)
        Object.defineProperty(HTMLDialogElement.prototype, name, original);
      else
        delete (HTMLDialogElement.prototype as Partial<HTMLDialogElement>)[
          name
        ];
    }),
  );
}

/** 세부 편집 원고 열의 도구(검토 2026-12-10 — 도구마다 한 줄 + 공용 고르기 창) */
export type TextbookTool =
  "개념 백지" | "개념 원고" | "개념 준비 강의" | "종이 활동 기록" | "문항";

const TOOL_TITLES: Record<TextbookTool, string> = {
  "개념 백지": "개념 백지 고르기",
  "개념 원고": "개념 원고",
  "개념 준비 강의": "개념 준비 강의",
  "종이 활동 기록": "종이 활동 기록",
  문항: "문항 가져오기",
};

/**
 * 도구 창을 연다 — 사람이 하듯 열린 다른 도구 창은 먼저 닫는다(모달은 하나). 이미 열려 있으면 그 창을 돌려준다.
 * 창 안의 일은 지금까지와 같다 — 시험은 창을 연 뒤 같은 단정을 한다.
 */
export async function openTextbookTool(tool: TextbookTool) {
  const title = TOOL_TITLES[tool];
  const already = screen.queryByRole("dialog", { name: title });
  if (already) return already;
  for (const other of Object.values(TOOL_TITLES)) {
    const open = screen.queryByRole("dialog", { name: other });
    if (open)
      fireEvent.click(within(open).getByRole("button", { name: "닫기" }));
  }
  fireEvent.click(await screen.findByRole("button", { name: `${tool} 열기` }));
  return screen.findByRole("dialog", { name: title });
}

/** 도구 창 안의 «고급»(항목 ID · 개념 키)을 편다 */
export function openAdvanced(dialog: HTMLElement) {
  const toggle = within(dialog).getByRole("button", { name: "고급" });
  if (toggle.getAttribute("aria-expanded") !== "true") fireEvent.click(toggle);
}
