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
