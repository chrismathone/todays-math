/**
 * 듣기평가 연습 학생 화면 — 누름 뒤에 남는 hover 판(2차 검토 S2-2). 폰은 누른 자리에 `:hover` 가 남아, 화면이 바뀐 뒤
 * 그 자리에 온 보기가 «골랐다»처럼 밝게 남았다(실기 — 실전 안내 «시작» 아래의 ⑤). hover 바탕은 마우스가 있는 기기에서만.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import postcss, { type AtRule, type Node, type Rule } from "postcss";
import { describe, expect, it } from "vitest";

const CSS = path.join(
  process.cwd(),
  "src/components/learn/english-listening/practice/practice.module.css",
);

const insideHoverMedia = (rule: Rule) => {
  for (let at: Node | undefined = rule.parent; at; at = at.parent) {
    if (
      at.type === "atrule" &&
      (at as AtRule).name === "media" &&
      /\(hover:\s*hover\)/.test((at as AtRule).params)
    )
      return true;
  }
  return false;
};

describe("practice.module.css 의 :hover", () => {
  it("hover 판은 모두 @media (hover: hover) 안에 — 폰에서 누른 자리에 남지 않게", () => {
    const root = postcss.parse(readFileSync(CSS, "utf8"));
    const hovers: Rule[] = [];
    root.walkRules((rule) => {
      if (rule.selector.includes(":hover")) hovers.push(rule);
    });
    // 모집단이 비면 시험이 헛돈다
    expect(hovers.length).toBeGreaterThanOrEqual(11);
    const outside = hovers
      .filter((rule) => !insideHoverMedia(rule))
      .map((rule) => rule.selector.replace(/\s+/g, " "));
    expect(outside).toEqual([]);
  });
});
