import { fireEvent, screen } from "@testing-library/react";
import { vi } from "vitest";

/** 지면 띠를 넘겨 지정한 구획을 맨 앞에 놓는다. jsdom에는 실제 페이지 좌표가 없다. */
export function scrollToTextbookSection(title: string) {
  const strip = screen.getByRole("region", { name: "교재 지면" });
  const page = [
    ...strip.querySelectorAll<HTMLElement>("[data-strip-key]"),
  ].find(
    (entry) =>
      entry.querySelector(":scope > figcaption strong")?.textContent === title,
  );
  if (!page) throw new Error(`지면 띠에 없는 구획: ${title}`);
  const original = HTMLElement.prototype.getBoundingClientRect;
  const spy = vi
    .spyOn(HTMLElement.prototype, "getBoundingClientRect")
    .mockImplementation(function (this: HTMLElement) {
      if (this === strip) return new DOMRect(0, 0, 300, 140);
      if (this.dataset.stripKey)
        return new DOMRect(this === page ? 10 : -500, 0, 100, 140);
      return original.call(this);
    });
  try {
    fireEvent.scroll(strip);
  } finally {
    spy.mockRestore();
  }
}
